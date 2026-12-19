import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runPack } from "../../bedrock/run.mjs";
import { parseCsv } from "../lib/csv.mjs";
import { createMockAws, testGuard } from "../lib/mock-bedrock.mjs";
import { buildRequests, loadPages, outline, PACK } from "./build-input.mjs";
import { issuePriority, parseResults, readReply } from "./parse-results.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
// One family note per lesson: the count follows the lesson set instead of a literal that breaks on every new lesson.
const NOTES = readdirSync(join(REPO, "data/family-homework-notes")).filter((f) =>
  f.endsWith(".json"),
).length;

test("outline picks one language and drops answer flags and comments", () => {
  const note = {
    _comment: "internal",
    a: { en: "Count the groups.", es: "Cuenten los grupos." },
    list: [{ en: "One", es: "Uno", correct: true, icon: "x" }],
    choices: [{ en: "Pick this", es: "Elige esto", correct: true }],
  };
  assert.deepEqual(
    outline(note, "en").map((l) => l.text),
    ["Count the groups.", "One", "Pick this"],
  );
  assert.deepEqual(
    outline(note, "es").map((l) => l.label),
    ["a", "list[0]", "choices[0]"],
  );
  assert.ok(!JSON.stringify(outline(note, "es")).includes("internal"));
});

test("every family page gets an English and a Spanish run; the Spanish run never contains the English", async () => {
  const reqs = await buildRequests({ root: REPO });
  const pages = loadPages(REPO);
  assert.equal(pages.length, NOTES);
  assert.equal(reqs.length, NOTES * 2);
  const en = reqs.find((r) => r.id === "1-1.en");
  const es = reqs.find((r) => r.id === "1-1.es");
  assert.ok(en.user.includes("[learningTonight]") && es.user.includes("[learningTonight]"));
  const note = pages.find((p) => p.page === "1-1").note;
  assert.ok(
    es.user.includes(note.learningTonight.es) && !es.user.includes(note.learningTonight.en),
  );
  assert.ok(
    en.user.includes(note.learningTonight.en) && !en.user.includes(note.learningTonight.es),
  );
  assert.match(es.system, /read Spanish/);
  assert.ok(
    reqs.every(
      (r) =>
        !/roster|student-work|grades|submissions/i.test(r.file || "") &&
        r.meta.file.startsWith("data/family-homework-notes/"),
    ),
  );
});

test("quotes the persona cites are verified against the page text; invented ones rank lower", () => {
  const outlineLines = [
    { label: "bigIdea", text: "To estimate, find a small group you can count." },
  ];
  const r = readReply(
    JSON.stringify({
      readiness: 2,
      jargon: [
        { term: "estimate", where: "bigIdea", why: "word", plain_instead: "make a good guess" },
        { term: "quotient", where: "bigIdea", why: "x", plain_instead: "" },
      ],
      unclear_steps: [],
      assumed_knowledge: [],
      missing: ["no answer key for adults"],
    }),
    outlineLines,
  );
  assert.equal(r.issues.find((i) => i.quote === "estimate").verified, true);
  assert.equal(r.issues.find((i) => i.quote === "quotient").verified, false);
  assert.ok(
    issuePriority({ type: "jargon", verified: true }, 2) >
      issuePriority({ type: "jargon", verified: false }, 2),
  );
  assert.ok(
    issuePriority({ type: "jargon", verified: true }, 1) >
      issuePriority({ type: "jargon", verified: true }, 5),
    "a lower readiness raises priority",
  );
  assert.equal(readReply("no json here", outlineLines), null);
});

test("mocked end to end: ranked fix list, page summary and repeated jargon", async () => {
  const requests = await buildRequests({ root: REPO });
  const { guard } = testGuard(PACK.workload, 20);
  const respond = (text) => {
    const first = /^\[([^\]]+)\] (.{12,40})/m.exec(text);
    const quote = first ? first[2].split(" ").slice(0, 3).join(" ") : "none";
    return JSON.stringify({
      readiness: (text.length % 5) + 1,
      would_stop_at: quote,
      jargon: [
        { term: "ratio", where: "bigIdea", why: "school word", plain_instead: "comparison" },
        { term: quote, where: first?.[1] || "", why: "unclear", plain_instead: "simpler" },
      ],
      assumed_knowledge: [
        { quote: "invented words that are not on the page", where: "x", missing: "something" },
      ],
      unclear_steps: [],
      missing: ["what to do if my child is stuck"],
      top_fixes: ["a", "b", "c"],
    });
  };
  const aws = createMockAws({ respond });
  const outDir = mkdtempSync(join(tmpdir(), "ccs-"));
  const out = await runPack({
    meta: PACK,
    requests,
    modelKey: PACK.model,
    aws,
    guard,
    runDir: mkdtempSync(join(tmpdir(), "ccs-run-")),
    sleep: async () => {},
    pollMs: 1,
    parseResults: (a) => parseResults({ ...a, outDir }),
  });
  assert.equal(out.summary.pages, NOTES);
  assert.equal(out.summary.unparsed, 0);
  assert.deepEqual(readdirSync(outDir).sort(), [
    "caregiver-fix-list.csv",
    "caregiver-page-summary.csv",
    "caregiver-sim-all.jsonl",
    "jargon-by-term.csv",
    "summary.json",
  ]);
  const fix = parseCsv(readFileSync(join(outDir, "caregiver-fix-list.csv"), "utf8"));
  const pr = fix.map((r) => Number(r.priority));
  assert.deepEqual(
    pr,
    [...pr].sort((a, b) => b - a),
  );
  assert.ok(
    fix.some((r) => r.quote_verified === "no") && fix.some((r) => r.quote_verified === "yes"),
  );
  assert.ok(fix.every((r) => r.origin === "ai_simulation" && r.review_state === "unreviewed"));
  const summ = parseCsv(readFileSync(join(outDir, "caregiver-page-summary.csv"), "utf8"));
  assert.equal(summ.length, NOTES);
  assert.equal(summ[0].rank, "1");
  const jargon = parseCsv(readFileSync(join(outDir, "jargon-by-term.csv"), "utf8"));
  assert.ok(
    jargon.length > 0 && jargon.every((r) => Number(r.pages) > 1),
    "only terms flagged on several pages are listed, once each",
  );
  const counts = jargon.map((r) => Number(r.pages));
  assert.deepEqual(
    counts,
    [...counts].sort((a, b) => b - a),
  );
});
