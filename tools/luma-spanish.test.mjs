// Luma's Spanish review: every string is in the queue, nothing reads as reviewed without a named reviewer's dated
// decision on the current wording, and the interface makes no review claim it cannot back.
//   node --test tools/luma-spanish.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { LANGUAGES } from "../lp/assets/luma/contract.js";
import { esTextKey } from "../lp/assets/luma/es-key.js";
import {
  approvedModuleText,
  collectLumaSpanish,
  isApproved,
  LUMA_APPROVED_FILE,
  LUMA_QUEUE_FILE,
  riskOf,
  scanLumaSpanish,
} from "../scripts/lib/luma-spanish.mjs";
import { renderLumaSheetHtml, sourceFor } from "../scripts/lib/luma-spanish-sheet.mjs";
import { syncQueue } from "../scripts/lib/spanish-review-queue.mjs";
import { applyDecisions, renderSheetCsv } from "../scripts/spanish-review-sheet.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (f) => readFileSync(new URL(f, new URL("../", import.meta.url)), "utf8");
const queue = JSON.parse(read(LUMA_QUEUE_FILE)).entries;
const RESYNC = "run `node scripts/spanish-review-sheet.mjs --set luma --sync`";

test("the queue holds every Spanish string as it stands, and the browser list matches it", () => {
  assert.deepEqual(syncQueue(ROOT, queue, collectLumaSpanish), queue, `queue is stale: ${RESYNC}`);
  assert.equal(
    read(LUMA_APPROVED_FILE),
    approvedModuleText(queue),
    `approved list is stale: ${RESYNC}`,
  );
  assert.ok(queue.length > 1500, "the collector found the content banks");
  for (const e of queue) assert.ok(e.es.trim() && e.en.trim(), `${e.file} ${e.key}`);
});

test("accented text outside the collected shapes is English that quotes Spanish, listed here", () => {
  const known = [
    /^lp\/assets\/luma\/activities\.js ACTIVITIES\[read-a-label\]\.child\[0\]\.en$/,
    /^lp\/assets\/luma\/contract\.js LANGUAGES\.native$/,
    /^lp\/assets\/luma\/lessons\.js LESSONS\[cognates\]\./,
    /^lp\/assets\/luma\/school\.js openSchool\.text$/,
    /^lp\/assets\/luma\/settings\.js actionLabel$/, // a template whose two labels are collected as ternaries
  ];
  for (const l of scanLumaSpanish(ROOT).loose) {
    const at = `${l.file} ${l.path}`;
    assert.ok(
      known.some((k) => k.test(at)),
      `uncollected Spanish? ${at}:${l.line} "${l.text.slice(0, 60)}"`,
    );
  }
});

test("only a named reviewer's dated decision on the same wording counts", () => {
  const base = { file: "a.js", key: "k", en: "Hi", es: "Hola" };
  const ok = { ...base, status: "approved", reviewer: "A. Reviewer", reviewedOn: "2027-01-05" };
  assert.equal(isApproved(ok), true);
  assert.equal(isApproved({ ...ok, reviewer: " " }), false);
  assert.equal(isApproved({ ...ok, reviewedOn: undefined }), false);
  assert.equal(isApproved({ ...ok, status: "changes-requested" }), false);
  const key = esTextKey("Hi", "Hola");
  assert.ok(approvedModuleText([ok]).includes(key));
  // The same words elsewhere, unread, keep that wording a draft.
  const other = { ...base, key: "k2", status: "needs-native-review" };
  assert.ok(!approvedModuleText([ok, other]).includes(`"${key}"`));
  // Editing the Spanish drops the decision.
  const edited = syncQueue(ROOT, [ok], () => [{ ...base, es: "Buenas" }]);
  assert.equal(edited[0].status, "needs-native-review");
  assert.equal(edited[0].reviewer, undefined);
});

test("importing a decision needs the reviewer's name and records the day", () => {
  const entries = () => [
    { file: "a.js", key: "k", en: "Hi", es: "Hola", status: "needs-native-review" },
  ];
  const csv = (reviewer) =>
    renderSheetCsv(entries()).replace(
      '"needs-native-review","","",""',
      `"needs-native-review","approve","","${reviewer}"`,
    );
  assert.throws(() => applyDecisions(entries(), csv(""), { requireReviewer: true }), /reviewer/);
  const done = applyDecisions(entries(), csv("A. Reviewer"), {
    requireReviewer: true,
    today: "2027-01-05",
  });
  assert.equal(done.applied, 1);
  assert.equal(isApproved(done.entries[0]), true);
});

test("Spanish is labeled draft, and no Spanish text calls an answer reviewed", () => {
  if (!queue.every(isApproved)) assert.equal(LANGUAGES.es.review, "draft");
  for (const e of queue)
    assert.doesNotMatch(
      e.es,
      /respuestas? revisadas?|traducci[oó]n revisada|validad[oa]/i,
      `${e.file} ${e.key}`,
    );
  assert.doesNotMatch(read("lp/assets/luma/ui.js"), /Reviewed answer|Respuesta revisada/);
});

test("the review sheet puts safety wording first, with sources and no invented ones", () => {
  const safety = queue.filter((e) => riskOf(e) === "safety");
  assert.ok(safety.some((e) => /988/.test(e.es)));
  assert.ok(safety.some((e) => e.key === "SENSITIVE"));
  const html = renderLumaSheetHtml(ROOT, queue, { generated: "2026-12-07" });
  assert.ok(html.indexOf("1. Safety and crisis wording") < html.indexOf("2. Claims"));
  assert.match(html, /Status: draft/);
  assert.equal(
    sourceFor({ file: "lp/assets/luma/phrases.js", key: "PHRASES[0]" }),
    "No source recorded",
  );
});

test("a decision made on different English is refused", () => {
  const entry = {
    file: "a.js",
    key: "k",
    en: "We keep nothing.",
    es: "No guardamos nada.",
    status: "needs-native-review",
  };
  const csv = renderSheetCsv([{ ...entry }]).replace(
    '"needs-native-review","","",""',
    '"needs-native-review","approve","","A. Reviewer"',
  );
  const edited = { ...entry, en: "We keep a copy." };
  const result = applyDecisions([edited], csv, { requireReviewer: true });
  assert.equal(result.stale, 1);
  assert.equal(isApproved(edited), false);
});

test("Luma text outside its own folder is in the queue too", () => {
  assert.ok(
    queue.some(
      (e) =>
        e.file.endsWith("views/privacy.js") &&
        /^Luma, the family guide: .*Google Gemini/.test(e.en),
    ),
  );
  assert.ok(queue.some((e) => e.file.endsWith("pathfinder.mjs") && e.en === "Not sure? Ask Luma"));
});
