import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runPack } from "../../bedrock/run.mjs";
import { parseCsv } from "../lib/csv.mjs";
import { createMockAws, testGuard } from "../lib/mock-bedrock.mjs";
import { buildRequests, DISPOSITIONS, PACK } from "./build-input.mjs";
import { readQueue } from "./load-context.mjs";
import { parseResults } from "./parse-results.mjs";
import { assessReply, normalizeForQuote, quoteAppears } from "./verify-evidence.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

test("one request per queue row, in queue order, with the activity and every shown lesson in the prompt", async () => {
  const { rows, header } = readQueue(REPO);
  const reqs = await buildRequests({ root: REPO });
  assert.equal(reqs.length, rows.length, "every queue row has an activity to triage");
  assert.equal(new Set(reqs.map((r) => r.id)).size, rows.length);
  assert.deepEqual(Object.keys(reqs[0].meta.row), header);
  const r = reqs[5];
  assert.ok(r.user.includes(r.meta.row.activityTitle));
  for (const id of r.meta.lessonIds) assert.ok(r.user.includes(id));
  assert.ok(r.system.includes("transfer test"));
  assert.ok(!/roster|student-work|grades|submissions/i.test(r.user.slice(0, 300)));
});

test("quotes are checked against the source text", () => {
  const src = normalizeForQuote('Match 9 words, from "ten" to "twenty", to their picture clues.');
  assert.ok(quoteAppears("from “ten” to “twenty”", src));
  assert.ok(!quoteAppears("sort the shapes by color", src));
  assert.ok(!quoteAppears("ten", src), "too short to count");
});

test("a disposition with no verifiable quote is downgraded; fabricated quotes are dropped", () => {
  const src = "The activity asks students to match nine teen number words to picture clues.";
  const fake = assessReply(
    {
      disposition: "lesson_specific_supported",
      transfer_test: "lesson_dependent",
      evidence: [{ claim: "x", quote: "this sentence is not in the source at all" }],
      lesson_specific_features: [
        { lesson_id: "L1", feature: "f", quote: "invented words nowhere" },
      ],
      ratings: { content_accuracy: "supported" },
    },
    src,
    ["L1"],
  );
  assert.equal(fake.disposition, "insufficient_evidence");
  assert.equal(fake.downgraded, true);
  assert.equal(fake.ratings.content_accuracy, "insufficient_evidence");
  const ok = assessReply(
    {
      disposition: "lesson_specific_supported",
      transfer_test: "lesson_dependent",
      lesson_specific_features: [
        { lesson_id: "L1", feature: "teen numbers", quote: "match nine teen number words" },
      ],
    },
    src,
    ["L1"],
  );
  assert.equal(ok.disposition, "lesson_specific_supported");
  const wrongLesson = assessReply(
    {
      disposition: "lesson_specific_supported",
      lesson_specific_features: [
        { lesson_id: "NOT_LINKED", feature: "f", quote: "match nine teen number words" },
      ],
    },
    src,
    ["L1"],
  );
  assert.equal(
    wrongLesson.disposition,
    "insufficient_evidence",
    "a feature cited for a lesson that is not linked does not count",
  );
  const bogus = assessReply({ disposition: "totally_new_value" }, src, []);
  assert.equal(bogus.disposition, "insufficient_evidence");
  assert.equal(assessReply(null, src, []).valid, false);
});

test("mocked end to end: output keeps the queue's columns and is labelled ai_triage, never human_verified", async () => {
  const requests = await buildRequests({ root: REPO, limit: 120 });
  const { guard } = testGuard(PACK.workload, 60);
  let n = 0;
  const respond = (text) => {
    const i = n++;
    if (i % 5 === 4) return "I am unable to answer.";
    const title = /"title": "([^"]+)"/.exec(text)?.[1] || "unknown";
    const lessonId = /"id":"([^"]+)"/.exec(text)?.[1];
    const quote = i % 5 === 2 ? "words that are nowhere in the source zzz" : title;
    const disposition = i % 2 ? "transferable_supplemental" : "lesson_specific_supported";
    return JSON.stringify({
      movable_unchanged: i % 2 === 1,
      transfer_test: i % 2 ? "transferable" : "lesson_dependent",
      disposition,
      ratings: { content_accuracy: "supported", lesson_specificity: "concern" },
      evidence: [{ claim: "title", quote }],
      lesson_specific_features: lessonId ? [{ lesson_id: lessonId, feature: "title", quote }] : [],
      per_lesson: lessonId
        ? [{ lesson_id: lessonId, fits: "partly", reason: "shares the title" }]
        : [],
      needed_correction: "",
      confidence: 4,
    });
  };
  const outDir = mkdtempSync(join(tmpdir(), "ttt-"));
  const aws = createMockAws({ respond });
  const out = await runPack({
    meta: PACK,
    requests,
    modelKey: PACK.model,
    aws,
    guard,
    runDir: mkdtempSync(join(tmpdir(), "ttt-run-")),
    sleep: async () => {},
    pollMs: 1,
    parseResults: (a) => parseResults({ ...a, outDir, options: { date: "2026-12-02" } }),
  });
  assert.equal(out.summary.activities, 120);
  const file = readdirSync(outDir).find((f) => f.startsWith("bcpss-activity-ai-triage-"));
  const text = readFileSync(join(outDir, file), "utf8");
  const header = text
    .split("\n")[0]
    .split(",")
    .map((h) => h.replace(/^"|"$/g, ""));
  assert.deepEqual(header, readQueue(REPO).header, "same columns, same order as the queue");
  const rows = parseCsv(text);
  assert.equal(rows.length, 120);
  const queue = readQueue(REPO).rows;
  for (const [i, r] of rows.entries()) {
    assert.equal(r.unitId, queue[i].unitId);
    assert.equal(r.activityNumber, queue[i].activityNumber);
    assert.equal(r.activityTitle, queue[i].activityTitle, "identity columns untouched");
    assert.equal(r.reviewer, "ai_triage");
    assert.ok(DISPOSITIONS.includes(r.disposition));
    assert.match(r.evidenceOrNotes, /^\[ai_triage, not human verified/);
    assert.match(r.contentAccuracy, /^ai_triage_/);
  }
  assert.ok(!/human_verified|human-reviewed/i.test(text.replace(/not human verified/g, "")));
  assert.ok(rows.some((r) => r.disposition === "lesson_specific_supported"));
  assert.ok(
    rows.some(
      (r) =>
        r.disposition === "insufficient_evidence" &&
        /no usable model reply|without a verifiable quote/.test(r.evidenceOrNotes),
    ),
  );
  assert.ok(out.summary.downgradedForMissingQuotes > 0 && out.summary.noUsableReply > 0);
});
