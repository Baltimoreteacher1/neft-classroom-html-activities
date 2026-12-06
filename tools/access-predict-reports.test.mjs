// Document Studio Reports family (access-teacher/predictive/doc-templates-reports.js, doc-sections-report.js,
// doc-pdf.js): the four sheets build for a fabricated 25-student class, state their data source and date, carry the
// teacher's notes field, say plainly when growth was not tested against a margin of error, never convert a scale
// score or imply a placement decision, and export to a valid Word file and a real PDF whose layout holds (no heading
// left at the foot of a page, no text outside the margins). Family text exists in English and Spanish; the Spanish is
// tagged as unreviewed. The PDF layout checks need poppler (pdfinfo, pdftotext); without it they are skipped, not passed.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";
import JSZip from "jszip";
import { astToHtml, buildDocx } from "../access-teacher/predictive/doc-export.js";
import { buildDocument, contextFrom } from "../access-teacher/predictive/doc-model.js";
import { astToPdfDefinition, buildPdf } from "../access-teacher/predictive/doc-pdf.js";
import { ES_REVIEW, REPORT_FAMILY } from "../access-teacher/predictive/doc-strings-report.js";
import { TEMPLATE_BY_ID, TEMPLATES } from "../access-teacher/predictive/doc-templates.js";

const docx = await import("../assets/vendor/docx-9.7.1/docx.mjs");
const TODAY = new Date("2026-12-01T12:00:00Z");
const REPORT_IDS = [
  "report-student-progress",
  "report-class-summary",
  "report-family-conference",
  "report-el-committee",
];

// ---- synthetic 25-student class (built here; no fixture file) ------------------------------------------------------
const SCALE = { Listening: 400, Speaking: 380, Reading: 410, Writing: 370, Overall: 390 };
const SEM = { Listening: 15, Speaking: 15, Reading: 15, Writing: 15, Overall: 15 };
const bump = (n) => Object.fromEntries(Object.entries(SCALE).map(([k, v]) => [k, v + n]));
const row = (year, grade, levels, overall, extra = {}) => ({
  id: `r-${year}-${grade}`,
  year,
  date: `${year.slice(0, 4)}-02-10`,
  grade,
  assessment: "ACCESS",
  levels,
  overall,
  scale: SCALE,
  sem: SEM,
  verified: true,
  ...extra,
});
const L = (a, b, c, d) => ({ Listening: a, Speaking: b, Reading: c, Writing: d });
const student = (id, name, official) => ({
  id,
  name,
  section: "T",
  official,
  interim: [],
  entries: [],
  records: {},
});
function classOf25() {
  const out = [];
  for (let i = 0; i < 16; i++)
    out.push(
      student(`S${i}`, `Learner ${i}`, [
        row("2025-26", 6, L(3 + (i % 3) * 0.5, 2.5, 3.5, 2 + (i % 2)), 2.5 + (i % 4) * 0.5),
      ]),
    );
  // Comparable pairs (same assessment, grade, scale and cut version) with margins of error supplied.
  out.push(
    student("BIG", "Big change", [
      row("2023-24", 5, L(2.5, 2, 3, 2), 2.4),
      row("2024-25", 5, L(3, 2.5, 3.5, 2.5), 2.9, { scale: bump(60) }),
    ]),
  );
  out.push(
    student("SMALL", "Small change", [
      row("2023-24", 5, L(3, 2.5, 3.5, 2.5), 2.9),
      row("2024-25", 5, L(3, 2.5, 3.5, 2.5), 2.9, { scale: bump(2) }),
    ]),
  );
  // Comparable pairs with NO margin of error supplied: growth must be reported as not tested.
  for (const id of ["NOSEM1", "NOSEM2"])
    out.push(
      student(id, `No margin ${id}`, [
        row("2023-24", 5, L(2.5, 2, 3, 2), 2.4, { sem: {} }),
        row("2024-25", 5, L(3, 2.5, 3.5, 2.5), 2.9, { sem: {} }),
      ]),
    );
  // Crosses the 2025-26 scale reset: levels compare, scale scores do not.
  out.push(
    student("RESET", "Crosser", [
      row("2024-25", 5, L(2.5, 2, 3, 2), 2.4),
      row("2025-26", 5, L(3, 2.5, 3.5, 2.5), 2.9),
    ]),
  );
  // Different grades: nothing comparable.
  out.push(
    student("GRADES", "Moved up", [
      row("2024-25", 4, L(3, 2.5, 3.5, 2.5), 2.9),
      row("2025-26", 5, L(3, 3, 3.5, 3), 3.1),
    ]),
  );
  // No verified result at all.
  out.push(student("NONE1", "No result 1", []));
  out.push(
    student("NONE2", "No result 2", [row("2025-26", 6, L(3, 3, 3, 3), 3, { verified: false })]),
  );
  out.push(student("NONE3", "No result 3", []));
  return out;
}
const ws = {
  mode: "demo",
  students: classOf25(),
  today: TODAY,
  state: { notes: { "student:S0": "PRIVATE-NOTE" }, goals: {}, evidence: {} },
  forecast: () => ({ numbers: null }),
};
assert.equal(ws.students.length, 25);
const pick = (kind, ids, lang) =>
  contextFrom(ws, {
    kind,
    studentIds: ids ?? ws.students.map((s) => s.id),
    lang,
    origin: "https://thelanguagepage.com",
  });
const build = (id, ids, lang, opts = {}) => {
  const t = TEMPLATE_BY_ID[id];
  const l = lang || t.langs[0];
  const ctx = t.subject === "student" ? pick("student", ids || ["S1"], l) : pick("group", ids, l);
  return buildDocument(t, ctx, { lang: l, ...opts });
};
const textOf = (ast) =>
  ast.blocks
    .flatMap((b) => [
      b.text,
      b.label,
      b.caption,
      b.hint,
      ...(b.header || []),
      ...(b.rows || []).flat(),
      ...(b.items || []).map((i) => i.text ?? i),
    ])
    .filter(Boolean)
    .join("\n");
const fieldLabels = (ast) => ast.blocks.filter((b) => b.type === "field").map((b) => b.label);
const headings = (ast) => ast.blocks.filter((b) => b.type === "heading").map((b) => b.text);
const every = (fn) => {
  for (const id of REPORT_IDS) fn(id, TEMPLATE_BY_ID[id]);
};

// ---- registry ------------------------------------------------------------------------------------------------------
test("the Reports family adds four templates after the original 46 (45 plus the lesson kit), in a family of its own", () => {
  assert.deepEqual(
    TEMPLATES.filter((t) => t.family === "report").map((t) => t.id),
    REPORT_IDS,
  );
  assert.ok(TEMPLATES.slice(46).every((t) => t.family === "report"));
  const fam = TEMPLATE_BY_ID["report-family-conference"];
  assert.deepEqual(fam.langs, ["en", "es", "both"]);
  assert.equal(fam.facing, "family");
  for (const id of REPORT_IDS.filter((x) => x !== "report-family-conference"))
    assert.deepEqual(TEMPLATE_BY_ID[id].langs, ["en"], `${id} stays English only`);
  assert.equal(TEMPLATE_BY_ID["report-class-summary"].subject, "class");
  assert.ok(TEMPLATE_BY_ID["report-el-committee"].process.includes("process"));
});

// ---- content -------------------------------------------------------------------------------------------------------
test("every report builds for a student with a result, a student with none, and the 25-student class", () => {
  for (const id of REPORT_IDS)
    for (const lang of TEMPLATE_BY_ID[id].langs)
      for (const ids of [["S1"], ["NONE1"], ["BIG"], ["GRADES"], null]) {
        const t = TEMPLATE_BY_ID[id];
        const ast = buildDocument(
          t,
          t.subject === "student" ? pick("student", ids || ["S1"], lang) : pick("group", ids, lang),
          { lang },
        );
        assert.equal(ast.blocks[0].type, "heading", id);
        assert.ok(ast.blocks.length > 8, id);
        assert.ok(textOf(ast).length > 300, id);
      }
});

test("every report names its data source and date and carries a teacher's note field", () => {
  every((id, t) => {
    const ast = build(id);
    const hs = headings(ast).join("|");
    assert.match(hs, /Data source and date|Where these numbers come from/, id);
    assert.match(textOf(ast), /2025-26/, `${id} names the school year`);
    const labels = fieldLabels(ast).join("|");
    assert.match(
      labels,
      t.facing === "family" ? /A message for the family/ : /Teacher's notes/,
      `${id} notes field`,
    );
  });
  const text = textOf(build("report-student-progress", ["S1"]));
  assert.match(text, /2025-02-10|2026-02-10/);
  assert.match(text, /does not check them against a WIDA score report/);
  assert.match(text, /Most recent result/);
});

test("the teacher's notes field starts blank and never pulls in notes saved elsewhere", () => {
  const ast = build("report-student-progress", ["S0"]);
  const f = ast.blocks.find((b) => b.type === "field" && b.label === "Teacher's notes");
  assert.equal(f.text, "");
  assert.doesNotMatch(JSON.stringify(ast), /PRIVATE-NOTE/);
  const edited = build("report-student-progress", ["S0"], "en", {
    edits: { [f.id]: "Talked with Ms. Ruiz." },
  });
  assert.match(textOf(edited), /Talked with Ms\. Ruiz\./);
});

test("class summary: source counts, level distribution and growth counts match the data", () => {
  const ast = build("report-class-summary");
  const tables = Object.fromEntries(
    ast.blocks.filter((b) => b.type === "table").map((b) => [b.caption, b]),
  );
  const src = tables["Results used in this sheet"];
  assert.equal(src.rows.find((r) => /^Students on this sheet/.test(r[0]))[1], "25");
  assert.equal(src.rows.find((r) => /^Students with a verified/.test(r[0]))[1], "22");
  assert.match(src.rows.find((r) => /no verified result/.test(r[0]))[0], /left out/);
  assert.equal(src.rows.find((r) => /^Students with no verified/.test(r[0]))[1], "3");
  const dist = tables["Number of students at each Overall level"];
  const g6 = dist.rows.find((r) => /grade 6/.test(r[0]));
  assert.equal(
    g6
      .slice(1, 7)
      .map(Number)
      .reduce((a, b) => a + b, 0) + Number(g6[7]),
    16,
  );
  const growth = tables["Observed change in Overall level"];
  const r = growth.rows.find((x) => /2023-24 to 2024-25, grade 5/.test(x[0]));
  assert.deepEqual(
    [r[1], r[2], r[3], r[4], r[6]],
    ["4", "3", "1", "0", "1 of 2"],
    "4 compared (BIG, SMALL, 2 without SEM); 1 of the 2 with a margin of error is beyond it",
  );
  assert.match(textOf(ast), /not tested, not "within" it/);
  // Names are off by default and a class of any size is still summarized.
  assert.doesNotMatch(textOf(ast), /Learner 3/);
  assert.match(textOf(build("report-class-summary", ["S1", "S2"])), /Students on this sheet/);
});

test("growth says whether a change beat the margin of error, and says 'not tested' when none was supplied", () => {
  const big = textOf(build("report-student-progress", ["BIG"]));
  assert.match(big, /Yes: larger than the margin of error/);
  const small = textOf(build("report-student-progress", ["SMALL"]));
  assert.match(small, /No: within the margin of error/);
  const none = textOf(build("report-student-progress", ["NOSEM1"]));
  assert.match(none, /Not tested: no margin of error \(SEM\) was supplied/);
  assert.doesNotMatch(none, /Yes: larger|No: within/);
  const reset = textOf(build("report-student-progress", ["RESET"]));
  assert.match(reset, /not compared\. ACCESS was revised and its scale reset/);
  const moved = textOf(build("report-student-progress", ["GRADES"]));
  assert.match(moved, /not compared|Growth cannot be computed/);
  assert.match(big, /standard error of measurement/);
});

test("reports never convert a scale score to a level and never make or imply a decision", () => {
  const ALL = TEMPLATES.filter((t) => t.family === "report");
  for (const t of ALL)
    for (const lang of t.langs) {
      const text = textOf(build(t.id, null, lang));
      assert.doesNotMatch(
        text,
        /converted|equivalent level|corresponds to level|cut score of/i,
        t.id,
      );
      assert.doesNotMatch(
        text,
        /is (eligible|compliant|ready to exit)|meets (the )?(exit )?criteria|should be (placed|reclassified|exited)|recommend(s|ed)? (placement|reclassification|exit)|in compliance/i,
        t.id,
      );
    }
  const limits = textOf(build("report-student-progress"));
  assert.match(limits, /never turns a scale score into a proficiency level/);
  assert.match(limits, /does not decide placement, services or reclassification/);
  assert.match(limits, /no legal or compliance determination/);
});

test("EL committee sheet: process notice, team record fields, accommodations off until chosen", () => {
  const ast = build("report-el-committee", ["BIG"]);
  const text = textOf(ast);
  assert.match(text, /does not replace any process, form or decision/);
  assert.match(text, /not an official form/);
  assert.match(text, /this sheet does not supply them/);
  assert.match(text, /What the team decided and who recorded it/);
  assert.ok(!fieldLabels(ast).includes("Documented accommodations"));
  const on = build("report-el-committee", ["BIG"], "en", { selection: { accommodations: true } });
  assert.ok(fieldLabels(on).includes("Documented accommodations"));
  assert.doesNotMatch(text, /disabilit|IEP status/i, "records no disability or IEP status");
});

// ---- family sheet: English and Spanish ----------------------------------------------------------------------------
test("family conference sheet: plain English, no forecast or deficit words, no scale-score jargon", () => {
  for (const ids of [["S1"], ["BIG"], ["RESET"], ["GRADES"], ["NONE1"]]) {
    const text = JSON.stringify(build("report-family-conference", ids, "en"));
    assert.doesNotMatch(text, /predict|forecast|pronóstico/i);
    assert.doesNotMatch(
      text,
      /\b(behind|weak|struggl|deficit|at risk|problem|failing|poor|low)\b/i,
    );
    assert.doesNotMatch(text, /scale score|cut score|measurement error|composite|SEM\b/i);
  }
  const grown = textOf(build("report-family-conference", ["BIG"], "en"));
  assert.match(grown, /We compared two results from the same test: 2023-24 and 2024-25/);
  assert.match(grown, /bigger than the usual ups and downs/);
  assert.match(textOf(build("report-family-conference", ["SMALL"], "en")), /could be chance/);
  assert.match(
    textOf(build("report-family-conference", ["S1"], "en")),
    /To show growth we need two results/,
  );
  assert.match(
    textOf(build("report-family-conference", ["RESET"], "en")),
    /cannot be compared directly/,
  );
});

test("Spanish copy has the same keys as English, no English left over, ustedes register, and an unreviewed tag", () => {
  const same = (a, b, path) => {
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), path);
    for (const k of Object.keys(a)) assert.equal(typeof a[k], typeof b[k], `${path}.${k}`);
  };
  same(REPORT_FAMILY.en, REPORT_FAMILY.es, "REPORT_FAMILY");
  const ENGLISH =
    /\b(the|and|your|child|with|this|that|are|for|from|what|will|have|not|you|our|can|how|about|home|test|results|next|strength|working|together|practice|level|skill)\b/i;
  for (const ids of [["S1"], ["BIG"], ["RESET"], ["SMALL"], ["NONE1"]]) {
    const ast = build("report-family-conference", ids, "es");
    assert.equal(ast.meta.lang, "es");
    assert.equal(ast.meta.esReview, ES_REVIEW);
    const text = textOf(ast)
      .replace(/The Language Page/g, "")
      .replace(/https?:\S+/g, "");
    assert.doesNotMatch(text, ENGLISH, `${ids}: ${text.match(ENGLISH)}`);
    assert.doesNotMatch(text, /\busted\b|\btenés\b|\bmirá\b|\bvosotros\b|Compártala/i);
    assert.doesNotMatch(JSON.stringify(ast), /predic|pronóstico/i);
  }
  assert.equal(build("report-family-conference", ["S1"], "en").meta.esReview, undefined);
  assert.equal(build("report-student-progress").meta.esReview, undefined);
  const grown = textOf(build("report-family-conference", ["BIG"], "es"));
  assert.match(grown, /Comparamos dos resultados de la misma prueba/);
  assert.match(grown, /Antes/);
  const both = build("report-family-conference", ["BIG"], "both");
  assert.equal(both.meta.esReview, ES_REVIEW);
  assert.ok(both.blocks.some((b) => b.lang === "en") && both.blocks.some((b) => b.lang === "es"));
  assert.ok(both.blocks.some((b) => b.type === "pagebreak"));
  assert.match(
    textOf(build("report-family-conference", ["S1"], "es")),
    /Hoja de reunión con la familia|Prueba: ACCESS de WIDA/,
  );
});

// ---- Word ----------------------------------------------------------------------------------------------------------
test("every report exports a valid Word file with real headings, header rows, language, title and 11 pt text", async () => {
  for (const id of REPORT_IDS)
    for (const lang of TEMPLATE_BY_ID[id].langs) {
      const ast = build(id, id === "report-class-summary" ? null : ["BIG"], lang);
      const z = await JSZip.loadAsync(await buildDocx(ast, docx));
      const doc = await z.file("word/document.xml").async("string");
      assert.match(doc, /<w:pStyle w:val="Heading1"\/>/, id);
      assert.match(doc, /<w:pStyle w:val="Heading2"\/>/, id);
      assert.match(doc, /<w:tblHeader\/>/, `${id}/${lang} repeating header row`);
      assert.match(doc, /w:pgMar w:top="1440"/, id);
      const styles = await z.file("word/styles.xml").async("string");
      assert.match(styles, /<w:lang w:val="(en-US|es-ES)"/, id);
      assert.match(styles, /<w:sz w:val="22"\/>/, `${id} body is 11 pt`);
      assert.match(
        await z.file("docProps/core.xml").async("string"),
        /<dc:title>.+<\/dc:title>/,
        id,
      );
      const footer = Object.keys(z.files).find((n) => /word\/footer\d*\.xml$/.test(n));
      assert.match(await z.file(footer).async("string"), /NUMPAGES/, id);
      // Every XML part is well formed enough to open: no unescaped ampersand or stray angle bracket in text.
      assert.doesNotMatch(doc, /&(?!amp;|lt;|gt;|quot;|apos;|#)/, id);
    }
});

// ---- HTML print view -----------------------------------------------------------------------------------------------
test("the web page export sets language, captions tables, scopes headers and keeps headings with their content", () => {
  for (const id of REPORT_IDS) {
    const lang = TEMPLATE_BY_ID[id].langs[0];
    const html = astToHtml(build(id, null, lang));
    assert.match(html, new RegExp(`<html lang="${lang}">`));
    assert.match(html, /<h1>/);
    assert.match(html, /<caption>/);
    assert.match(html, /<th scope="col">/);
    assert.match(html, /font: 11pt\/1\.5/);
    assert.match(html, /break-after: avoid/);
    assert.match(html, /thead \{ display: table-header-group; \}/);
  }
});

// ---- PDF ----------------------------------------------------------------------------------------------------------
const VENDOR = new URL("../assets/vendor/pdfmake-0.2.20/", import.meta.url);
function loadPdfMake() {
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    TextEncoder,
    TextDecoder,
    URL,
    Uint8Array,
    navigator: { userAgent: "node", platform: "node" },
  };
  sandbox.self = sandbox;
  sandbox.window = sandbox;
  sandbox.global = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(new URL("pdfmake.min.js", VENDOR), "utf8"), sandbox);
  vm.runInContext(readFileSync(new URL("vfs_fonts.js", VENDOR), "utf8"), sandbox);
  return sandbox.pdfMake;
}
const pdfMake = loadPdfMake();
const poppler = (() => {
  try {
    execFileSync("pdftotext", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();
const dir = mkdtempSync(join(tmpdir(), "wida-reports-"));
const run = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" });

test("the PDF definition uses 11 pt text, Letter pages with 1 inch margins and the document language", () => {
  for (const id of REPORT_IDS) {
    const lang = TEMPLATE_BY_ID[id].langs.at(-1) === "both" ? "es" : TEMPLATE_BY_ID[id].langs[0];
    const ast = build(id, ["BIG"], lang);
    const def = astToPdfDefinition(ast);
    assert.equal(def.language, lang);
    assert.equal(def.pageSize, "LETTER");
    assert.deepEqual(def.pageMargins, [72, 72, 72, 72]);
    assert.equal(def.defaultStyle.fontSize, 11);
    assert.equal(def.info.title, ast.meta.title);
    assert.equal(def.displayTitle, true);
    const flat = (ns) => ns.flatMap((n) => (n.stack ? flat(n.stack) : [n]));
    const tables = flat(def.content).filter((n) => n.table && n.table.headerRows === 1);
    assert.ok(tables.length, `${id} has tables with a repeating header row`);
    for (const n of tables) {
      const sizes = n.table.body.flat().map((c) => c.fontSize);
      assert.ok(Math.min(...sizes) >= 9, `${id} table text is at least 9 pt`);
      if (n.table.body[0].length <= 4)
        assert.ok(Math.min(...sizes) >= 11, `${id} narrow tables are 11 pt`);
    }
  }
});

test("PDF export is a real file: pages, title, language, selectable text, no heading at the foot of a page, nothing outside the margins", async (t) => {
  if (!poppler)
    return t.skip("poppler (pdfinfo, pdftotext) is not installed: PDF layout is NOT checked");
  const cases = [];
  for (const id of REPORT_IDS)
    for (const lang of TEMPLATE_BY_ID[id].langs) cases.push([id, lang, {}]);
  // Every section switched on: the long roster table splits across pages, which is where headings get orphaned.
  cases.push([
    "report-class-summary",
    "en",
    { selection: { groupFocus: true, groupRoster: true } },
  ]);
  cases.push(["report-el-committee", "en", { selection: { accommodations: true } }]);
  for (const [i, [id, lang, opts]] of cases.entries()) {
    const ids = id === "report-class-summary" ? null : ["BIG"];
    const ast = build(id, ids, lang, opts);
    const buf = await buildPdf(ast, pdfMake);
    assert.equal(Buffer.from(buf.slice(0, 5)).toString("latin1"), "%PDF-", id);
    const file = join(dir, `${id}-${lang}-${i}.pdf`);
    writeFileSync(file, buf);
    const info = run("pdfinfo", [file]);
    const pages = Number(info.match(/Pages:\s+(\d+)/)[1]);
    assert.ok(pages >= 1 && pages <= 8, `${id}/${lang}: ${pages} pages`);
    assert.match(info, /Page size:\s+612 x 792 pts/);
    assert.ok(info.includes(`Title:           ${ast.meta.title}`), `${id} title`);
    assert.match(readFileSync(file).toString("latin1"), new RegExp(`/Lang \\(${ast.meta.lang}\\)`));
    const all = run("pdftotext", ["-layout", file, "-"]);
    assert.ok(all.includes(headings(ast)[0].slice(0, 20)), `${id} text is selectable`);
    assert.ok(
      /(Page|Página)( \/ Página)? 1 (of|de|of \/ de) \d+/.test(all),
      `${id} footer page numbers`,
    );
    // Headings and captions must not be the last thing on a page.
    const lead = new Set(
      ast.blocks
        .filter((b) => b.type === "heading" || b.type === "table")
        .map((b) => (b.text || b.caption).replace(/\s+/g, " ").trim()),
    );
    for (let p = 1; p <= pages; p++) {
      const lines = run("pdftotext", ["-f", String(p), "-l", String(p), file, "-"])
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      while (
        lines.length &&
        (/^(Page|Página)( \/ Página)? \d+ (of|de|of \/ de) \d+$/.test(lines.at(-1)) ||
          ast.meta.confidential.includes(lines.at(-1)))
      )
        lines.pop();
      assert.ok(lines.length, `${id}/${lang} page ${p} has content`);
      assert.ok(
        !lead.has(lines.at(-1)),
        `${id}/${lang} page ${p} ends on a heading: "${lines.at(-1)}"`,
      );
    }
    // No word may sit outside the 1 inch margins (2 pt tolerance).
    const boxes = run("pdftotext", ["-bbox", file, "-"]);
    for (const m of boxes.matchAll(/xMin="([\d.]+)" yMin="[\d.]+" xMax="([\d.]+)"/g)) {
      assert.ok(
        Number(m[1]) >= 70 && Number(m[2]) <= 542,
        `${id}/${lang}: text outside margins (${m[1]}-${m[2]})`,
      );
    }
  }
});

test("Spanish PDF keeps accents, inverted marks and the family title", async (t) => {
  if (!poppler) return t.skip("poppler is not installed");
  const ast = build("report-family-conference", ["BIG"], "es");
  const file = join(dir, "es.pdf");
  writeFileSync(file, await buildPdf(ast, pdfMake));
  const text = run("pdftotext", [file, "-"]);
  assert.match(text, /Hoja de reunión con la familia/);
  assert.match(text, /¿|Qué|qué/);
  assert.match(text, /Cómo ha avanzado su hijo o hija/);
  assert.doesNotMatch(text, /\u0000|�/);
});

// ---- privacy and wiring -------------------------------------------------------------------------------------------
test("report and PDF code sends nothing anywhere and loads only the self-hosted library", () => {
  for (const f of [
    "doc-pdf.js",
    "doc-sections-report.js",
    "doc-strings-report.js",
    "doc-templates-reports.js",
  ]) {
    const src = readFileSync(new URL(`../access-teacher/predictive/${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage/, f);
    assert.doesNotMatch(src, /https?:\/\/(?!thelanguagepage\.com)/, `${f} has no external URL`);
  }
  const pdf = readFileSync(
    new URL("../access-teacher/predictive/doc-pdf.js", import.meta.url),
    "utf8",
  );
  assert.match(pdf, /assets\/vendor\/pdfmake-0\.2\.20\//);
});

test("the Document Studio offers the PDF file, the print route and the Spanish review notice", () => {
  const src = readFileSync(
    new URL("../access-teacher/predictive/view-documents.js", import.meta.url),
    "utf8",
  );
  assert.match(src, /exportPdf\(ast\)/);
  assert.match(src, /data-export|"pdf"/);
  assert.match(src, /"print"/);
  assert.match(src, /ES_REVIEW_NOTE/);
  assert.match(src, /no accessibility tags/);
});
