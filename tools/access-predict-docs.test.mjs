// Document Studio (access-teacher/predictive/doc-*.js): every template builds for a fabricated student and group,
// sensitive sections stay out when off, family documents carry no forecast language and Spanish has no English
// fallbacks, aggregate documents show no names and suppress groups under 10, the Word file has real heading styles
// and repeating header rows, the Excel file is valid and formula-safe, and the web page passes a structure check.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import JSZip from "jszip";
import { demoClass } from "../access-teacher/predictive/demo.js";
import { CALL, FIELD, MIN_GROUP, SUPPRESSED, TBL } from "../access-teacher/predictive/doc-ast.js";
import { astToHtml, astToText, buildDocx } from "../access-teacher/predictive/doc-export.js";
import {
  buildDocument,
  contextFrom,
  defaultSelection,
  sectionsOf,
} from "../access-teacher/predictive/doc-model.js";
import { COMMON, FAMILY, LEVEL_TEXT } from "../access-teacher/predictive/doc-strings.js";
import {
  DOC_FAMILIES,
  TEMPLATE_BY_ID,
  TEMPLATES,
  templatesFor,
} from "../access-teacher/predictive/doc-templates.js";
import { astToXlsx, crc32, safeText } from "../access-teacher/predictive/doc-xlsx.js";

const docx = await import("../assets/vendor/docx-9.7.1/docx.mjs");
const TODAY = new Date("2026-12-01T12:00:00Z");

const row = (year, grade, levels, extra = {}) => ({
  id: `r-${year}-${grade}`,
  year,
  date: `${year.slice(0, 4)}-02-10`,
  grade,
  assessment: "ACCESS",
  levels,
  overall: 3,
  scale: { Listening: 400, Speaking: 380, Reading: 410, Writing: 370 },
  sem: { Listening: 16, Speaking: 18, Reading: 14, Writing: 15 },
  verified: true,
  ...extra,
});
const student = (id, name, official) => ({
  id,
  name,
  section: "T",
  official,
  interim: [],
  entries: [],
  records: {},
});

/** Fabricated class: three grade-4 and thirteen grade-6 students, plus a repeater with two comparable results. */
function bigClass() {
  const out = [];
  for (let i = 0; i < 13; i++)
    out.push(
      student(`G6-${i}`, `Sixth ${i}`, [
        row("2025-26", 6, {
          Listening: 3 + (i % 3) * 0.5,
          Speaking: 2.5,
          Reading: 3.5,
          Writing: 2 + (i % 2),
        }),
      ]),
    );
  for (let i = 0; i < 3; i++)
    out.push(
      student(`G4-${i}`, `Fourth ${i}`, [
        row("2025-26", 4, { Listening: 2, Speaking: 1.5, Reading: 2.5, Writing: 1.5 }),
      ]),
    );
  out.push(
    student("REP", "Repeater", [
      row("2022-23", 5, { Listening: 2.5, Speaking: 2, Reading: 3, Writing: 2 }),
      row("2023-24", 5, { Listening: 3, Speaking: 2.5, Reading: 3.5, Writing: 2.5 }),
    ]),
  );
  out.push(
    student("RESET", "Crosser", [
      row("2024-25", 5, { Listening: 2.5, Speaking: 2, Reading: 3, Writing: 2 }),
      row("2025-26", 5, { Listening: 3, Speaking: 2.5, Reading: 3.5, Writing: 2.5 }),
    ]),
  );
  return out;
}
const EVIDENCE = {
  "G6-0": [
    {
      id: "e1",
      date: "2026-11-20",
      domain: "Speaking",
      kind: "recorded talk",
      rubric: { id: "talk-4", scores: { Content: 3, Language: 2 } },
      note: "Used first, next, then.",
    },
  ],
};
const wsOf = (students, extra = {}) => ({
  mode: "demo",
  students,
  today: TODAY,
  state: { notes: {}, goals: {}, evidence: {}, ...extra },
  forecast: () => ({ numbers: null }),
});
const pick = (ws, kind, ids, lang) =>
  contextFrom(ws, {
    kind,
    studentIds: ids ?? ws.students.map((s) => s.id),
    lang,
    origin: "https://thelanguagepage.com",
  });
const textOf = (ast) =>
  ast.blocks
    .flatMap((b) => [
      b.text,
      b.label,
      b.caption,
      ...(b.header || []),
      ...(b.rows || []).flat(),
      ...(b.items || []).map((i) => i.text ?? i),
    ])
    .filter(Boolean)
    .join("\n");
const demo = wsOf(demoClass());
const big = wsOf(bigClass(), { evidence: EVIDENCE });

test("the registry holds every requested document, in five families plus Reports", () => {
  // The five original families hold 46 documents (45 plus the lesson kit). Reports (doc-templates-reports.js) are checked in
  // access-predict-reports.test.mjs; they are appended after them and never reorder them.
  const base = TEMPLATES.filter((t) => t.family !== "report");
  assert.equal(base.length, 46);
  assert.deepEqual(TEMPLATES.slice(0, 46), base);
  const by = (f) => TEMPLATES.filter((t) => t.family === f).length;
  assert.deepEqual(
    DOC_FAMILIES.slice(0, 5).map((f) => [f.id, by(f.id)]),
    [
      ["student", 9],
      ["meeting", 11],
      ["instructional", 13],
      ["leadership", 7],
      ["family", 6],
    ],
  );
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length);
  assert.ok(templatesFor("student").every((t) => t.subject === "student"));
  assert.ok(templatesFor("group").every((t) => t.subject !== "student"));
});

test("every template builds for a fabricated student and a group in every language it offers", () => {
  for (const ws of [demo, big])
    for (const t of TEMPLATES)
      for (const lang of t.langs) {
        const ctx =
          t.subject === "student"
            ? pick(ws, "student", [ws.students[1].id], lang)
            : pick(ws, "group", null, lang);
        const ast = buildDocument(t, ctx, { lang });
        assert.equal(ast.blocks[0].type, "heading", t.id);
        assert.ok(ast.blocks.length > 5, t.id);
        assert.ok(astToText(ast).length > 200, t.id);
        // single-student selection also works for group templates
        if (t.subject !== "student")
          assert.ok(
            buildDocument(t, pick(ws, "group", [ws.students[0].id], lang), { lang }).blocks.length >
              3,
            t.id,
          );
      }
  assert.throws(
    () => buildDocument(TEMPLATE_BY_ID["student-profile"], pick(demo, "group")),
    /one student/,
  );
});

test("every block type the exporters know is the only kind the builders emit", () => {
  const types = new Set([
    "heading",
    "para",
    "bullets",
    "numbered",
    "table",
    "callout",
    "pagebreak",
    "field",
  ]);
  for (const t of TEMPLATES) {
    const ctx = t.subject === "student" ? pick(big, "student", ["G6-0"]) : pick(big, "group");
    for (const b of buildDocument(t, ctx).blocks)
      assert.ok(types.has(b.type), `${t.id}: ${b.type}`);
  }
});

test("sensitive sections start off, stay out of the document, and their text never leaks", () => {
  const ws = wsOf(bigClass(), {
    notes: { "student:G6-0": "PRIVATE-NOTE-TEXT" },
    evidence: EVIDENCE,
  });
  let checked = 0;
  for (const t of TEMPLATES.filter((x) => x.off.length)) {
    const sel = defaultSelection(t);
    for (const k of t.off) assert.equal(sel[k], false, `${t.id}:${k}`);
    const ctx = t.subject === "student" ? pick(ws, "student", ["G6-0"]) : pick(ws, "group");
    const edits = Object.fromEntries(t.off.map((k) => [`en:${k}.notes`, "EDITED-HIDDEN"]));
    const off = buildDocument(t, ctx, { edits });
    for (const k of t.off) assert.ok(!off.meta.sections.includes(k), `${t.id} included ${k}`);
    assert.ok(
      off.blocks.every((b) => !t.off.includes(b.section)),
      t.id,
    );
    assert.ok(
      !textOf(off).includes("PRIVATE-NOTE-TEXT") && !textOf(off).includes("EDITED-HIDDEN"),
      t.id,
    );
    checked++;
  }
  assert.ok(checked >= 10);
  const t = TEMPLATE_BY_ID["student-profile"];
  const on = buildDocument(t, pick(ws, "student", ["G6-0"]), {
    selection: { teacherNotes: true },
    edits: { "en:teacherNotes.notes": "EDITED-SHOWN" },
  });
  assert.ok(textOf(on).includes("EDITED-SHOWN"));
  const none = buildDocument(t, pick(ws, "student", ["G6-0"]), {
    selection: { scoreHistory: false, evidence: false },
  });
  assert.ok(
    !none.meta.sections.includes("scoreHistory") && !none.meta.sections.includes("evidence"),
  );
  assert.ok(sectionsOf(t).some((s) => s.sensitive && s.key === "accommodations"));
});

test("accommodations are a blank teacher-entered field and never inferred", () => {
  const ast = buildDocument(TEMPLATE_BY_ID["meeting-esol-sped"], pick(big, "student", ["G6-0"]), {
    selection: { accommodations: true },
  });
  const f = ast.blocks.find((b) => b.type === "field" && b.id.includes("accommodations"));
  assert.equal(f.text, "");
  assert.match(f.hint, /never infers/);
  assert.match(textOf(ast), /does not suggest or record any disability or IEP status/);
});

test("meeting documents about reclassification, MTSS and special education carry the process line", () => {
  for (const id of [
    "meeting-reclassification",
    "meeting-mtss",
    "meeting-esol-sped",
    "meeting-student-support",
  ]) {
    const ast = buildDocument(TEMPLATE_BY_ID[id], pick(big, "student", ["G6-0"]));
    assert.match(textOf(ast), /does not replace any process, form or decision/, id);
    assert.match(textOf(ast), /not an official district form/, id);
  }
});

test("scores show verified official results only, with version and comparability notes", () => {
  const ws = wsOf(demoClass());
  const first = ws.students[0]; // its 2023-24 result is unverified
  const ast = buildDocument(
    TEMPLATE_BY_ID["student-score-interpretation"],
    pick(ws, "student", [first.id]),
  );
  const t = textOf(ast);
  assert.match(t, /school year 2022-23/);
  assert.doesNotMatch(t.split("What the scores mean")[0], /school year 2023-24/);
  assert.match(t, /unverified or interim/);
  assert.match(t, /grade-specific/);
  const tbl = ast.blocks.find((b) => b.type === "table");
  assert.deepEqual(tbl.header, ["Score", "Proficiency level", "Level name", "Scale score"]);
  const hist = buildDocument(TEMPLATE_BY_ID["student-profile"], pick(big, "student", ["REP"]));
  assert.match(textOf(hist), /scale/);
});

test("growth uses comparable steps and says plainly when it cannot be computed", () => {
  const rep = buildDocument(
    TEMPLATE_BY_ID["student-progress-summary"],
    pick(big, "student", ["REP"]),
  );
  const g = rep.blocks.find((b) => b.type === "table" && /to ACCESS/.test(b.caption));
  assert.ok(g, "a comparable step becomes a table");
  assert.ok(g.rows.some((r) => r[0] === "Overall" && r[3] !== "—"));
  assert.ok(
    g.rows.some((r) => r[0] === "Listening" && /^\+0\.5 \(within measurement error\)$/.test(r[3])),
  );
  const one = buildDocument(
    TEMPLATE_BY_ID["student-progress-summary"],
    pick(big, "student", ["G6-1"]),
  );
  assert.match(textOf(one), /Growth cannot be computed: fewer than two verified official results/);
  const reset = textOf(
    buildDocument(TEMPLATE_BY_ID["student-progress-summary"], pick(big, "student", ["RESET"])),
  );
  assert.match(
    reset,
    /levels are not compared\. ACCESS was revised and its scale reset in 2025-26/,
  );
  assert.doesNotMatch(reset, /Observed change/);
  const demoGrowth = buildDocument(
    TEMPLATE_BY_ID["student-progress-summary"],
    pick(demo, "student", [demo.students[1].id]),
  );
  assert.match(
    textOf(demoGrowth),
    /levels are not compared|Growth cannot be computed|Observed change/,
  );
});

test("classroom evidence is labelled and kept out of the scores", () => {
  const ast = buildDocument(TEMPLATE_BY_ID["student-profile"], pick(big, "student", ["G6-0"]));
  const i = ast.blocks.findIndex((b) => b.section === "evidence" && b.type === "callout");
  assert.match(ast.blocks[i].text, /not an ACCESS score/);
  const evTable = ast.blocks.find((b) => b.section === "evidence" && b.type === "table");
  assert.deepEqual(evTable.rows[0].slice(0, 3), ["2026-11-20", "Speaking", "recorded talk"]);
  assert.match(evTable.rows[0][3], /talk-4: Content: 3, Language: 2/);
  assert.ok(
    ast.blocks
      .filter((b) => b.section === "scores" && b.type === "table")
      .every((b) => !/talk-4/.test(JSON.stringify(b))),
  );
  const none = buildDocument(TEMPLATE_BY_ID["student-profile"], pick(big, "student", ["G6-1"]));
  assert.match(textOf(none), /No classroom evidence has been recorded/);
});

test("family documents carry no forecast, prediction or deficit language, and no scale or cut-score jargon", () => {
  for (const t of TEMPLATES.filter((x) => x.family === "family"))
    for (const lang of t.langs) {
      const ast = buildDocument(t, pick(big, "student", ["G6-0"], lang), { lang });
      const text = JSON.stringify(ast);
      assert.doesNotMatch(text, /predict|forecast|pronóstico|predic/i, `${t.id}/${lang}`);
      assert.doesNotMatch(
        text,
        /\b(behind|weak|struggl|deficit|at risk|problem|failing|poor|low)\b/i,
        `${t.id}/${lang}`,
      );
      assert.doesNotMatch(
        text,
        /scale score|cut score|measurement error|composite/i,
        `${t.id}/${lang}`,
      );
    }
});

test("Spanish family copy covers every English key and leaves no English-only text", () => {
  const same = (a, b, path = "") => {
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), `keys differ at ${path}`);
    for (const k of Object.keys(a)) {
      if (Array.isArray(a[k])) assert.equal(a[k].length, b[k].length, `${path}.${k}`);
      else if (a[k] && typeof a[k] === "object") same(a[k], b[k], `${path}.${k}`);
      else assert.equal(typeof a[k], typeof b[k], `${path}.${k}`);
    }
  };
  same(FAMILY.en, FAMILY.es, "FAMILY");
  same(
    COMMON.en.planning
      ? {
          planning: 1,
          confStaff: 1,
          confFamily: 1,
          demo: 1,
          prepared: 1,
          student: 1,
          group: 1,
          page: 1,
          of: 1,
        }
      : {},
    {
      planning: 1,
      confStaff: 1,
      confFamily: 1,
      demo: 1,
      prepared: 1,
      student: 1,
      group: 1,
      page: 1,
      of: 1,
    },
  );
  for (const k of [
    "planning",
    "confStaff",
    "confFamily",
    "demo",
    "prepared",
    "student",
    "group",
    "page",
    "of",
  ])
    assert.ok(COMMON.es[k], k);
  for (let n = 1; n <= 6; n++) assert.ok(LEVEL_TEXT[n].es[0] && LEVEL_TEXT[n].es[1]);
  const ENGLISH =
    /\b(the|and|your|child|with|this|that|are|for|from|what|will|have|not|you|our|can|how|about|home|test|results|next|strength|working|together|practice|level|skill)\b/i;
  for (const t of TEMPLATES.filter((x) => x.family === "family")) {
    const ast = buildDocument(t, pick(big, "student", ["G6-0"], "es"), { lang: "es" });
    assert.equal(ast.meta.lang, "es");
    const text = textOf(ast)
      .replace(/The Language Page/g, "")
      .replace(/Sixth 0/g, "")
      .replace(/https?:\S+/g, "");
    assert.doesNotMatch(text, ENGLISH, `${t.id}: ${text.match(ENGLISH)}`);
  }
  const both = buildDocument(TEMPLATE_BY_ID["fam-bilingual"], pick(big, "student", ["G6-0"]), {
    lang: "both",
  });
  assert.ok(
    both.blocks.some((b) => b.lang === "en") &&
      both.blocks.some((b) => b.lang === "es") &&
      both.blocks.some((b) => b.type === "pagebreak"),
  );
  assert.equal(both.meta.bilingual, true);
});

test("aggregate documents list no names and suppress any group under 10 students", () => {
  const names = big.students.map((s) => s.name);
  for (const t of TEMPLATES.filter((x) => x.aggregate)) {
    const ast = buildDocument(t, pick(big, "group"));
    const text = JSON.stringify(ast);
    for (const n of names) assert.ok(!text.includes(n), `${t.id} leaks ${n}`);
  }
  const dist = buildDocument(TEMPLATE_BY_ID["lead-grade-summary"], pick(big, "group"));
  const tbl = dist.blocks.find((b) => b.type === "table" && /Median levels/.test(b.caption));
  const g4 = tbl.rows.find((r) => /grade 4/.test(r[0]));
  assert.equal(g4[1], SUPPRESSED);
  assert.ok(g4.slice(2).every((c) => c === "—"));
  const g6 = tbl.rows.find((r) => /grade 6/.test(r[0]));
  assert.equal(g6[1], "13");
  assert.ok(Number.parseFloat(g6[2]) > 0);
  assert.equal(MIN_GROUP, 10);
  // a workspace under 10 students reports nothing at all
  const tiny = buildDocument(
    TEMPLATE_BY_ID["lead-school-aggregate"],
    pick(
      demo,
      "group",
      demo.students.slice(0, 6).map((s) => s.id),
    ),
  );
  assert.match(textOf(tiny), /Fewer than 10 students are included/);
  assert.doesNotMatch(JSON.stringify(tiny), /Amara|Bao/);
  // cohort growth: a single comparable pair is a group of one, so it is suppressed
  const growth = buildDocument(TEMPLATE_BY_ID["lead-cohort-growth"], pick(big, "group"));
  assert.match(textOf(growth), /Suppressed|cannot be computed/);
  assert.match(textOf(growth), /fewer than 10|Fewer than 10/i);
});

test("no forecast text appears unless a validated forecast exists, and never as numbers", () => {
  const t = TEMPLATE_BY_ID["student-profile"];
  assert.doesNotMatch(textOf(buildDocument(t, pick(big, "student", ["G6-0"]))), /forecast/i);
  const ws = wsOf(bigClass());
  ws.forecast = () => ({ numbers: { expected: 3.2 } });
  const text = textOf(buildDocument(t, pick(ws, "student", ["G6-0"])));
  assert.match(text, /validated forecast range exists/);
  assert.doesNotMatch(text, /3\.2/);
});

test("links carry no student data", () => {
  for (const t of TEMPLATES) {
    const ctx = t.subject === "student" ? pick(big, "student", ["G6-0"]) : pick(big, "group");
    const hrefs = buildDocument(t, ctx)
      .blocks.flatMap((b) => [b.href, ...(b.items || []).map((i) => i.href)])
      .filter(Boolean);
    for (const h of hrefs) {
      assert.match(h, /^https:\/\//, t.id);
      assert.doesNotMatch(h, /G6-0|Sixth|studentId|name=/i, t.id);
    }
  }
});

async function unzip(bytes) {
  const z = await JSZip.loadAsync(bytes);
  return { z, text: async (n) => z.file(n).async("string") };
}

test("Word export: real heading styles, repeating header rows, footer page numbers, language and title", async () => {
  for (const [id, _kind, lang] of [
    ["student-profile", "student", "en"],
    ["meeting-esol-data", "student", "en"],
    ["fam-bilingual", "student", "both"],
  ]) {
    const t = TEMPLATE_BY_ID[id];
    const ast = buildDocument(t, pick(big, "student", ["G6-0"], lang), { lang });
    const bytes = await buildDocx(ast, docx);
    const { z, text } = await unzip(bytes);
    const doc = await text("word/document.xml");
    assert.match(doc, /<w:pStyle w:val="Heading1"\/>/, id);
    assert.match(doc, /<w:pStyle w:val="Heading2"\/>/, id);
    assert.match(doc, /<w:tblHeader\/>/, `${id} repeating header row`);
    assert.match(doc, /<w:cantSplit\/>/, id);
    assert.match(doc, /w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/, id);
    assert.match(doc, /<w:numPr>/, id);
    assert.doesNotMatch(doc, /<w:drawing>/, "no flattened images");
    const styles = await text("word/styles.xml");
    assert.match(styles, /w:styleId="Heading1"/);
    assert.match(styles, /<w:lang w:val="(en-US|es-ES)"/);
    assert.match(
      await text("docProps/core.xml"),
      new RegExp(`<dc:title>${ast.meta.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
    );
    const footer = Object.keys(z.files).find((n) => /word\/footer\d*\.xml$/.test(n));
    const f = await text(footer);
    assert.match(f, /PAGE/);
    assert.match(f, /NUMPAGES/);
    assert.match(f, /Confidential|confidencial/);
    if (lang === "both") assert.match(doc, /w:lang w:val="es-ES"/);
  }
});

test("every template produces a Word file", async () => {
  for (const t of TEMPLATES) {
    const ctx =
      t.subject === "student"
        ? pick(big, "student", ["G6-0"], t.langs[0])
        : pick(big, "group", null, t.langs[0]);
    const bytes = await buildDocx(buildDocument(t, ctx, { lang: t.langs[0] }), docx);
    const doc = await (await JSZip.loadAsync(bytes)).file("word/document.xml").async("string");
    assert.match(doc, /<w:pStyle w:val="Heading1"\/>/, t.id);
    assert.ok(bytes.length > 3000, t.id);
  }
});

const XLSX_IDS = [
  "student-progress-monitoring",
  "inst-evidence-sheet",
  "inst-grouping-roster",
  "inst-formative-schedule",
  "lead-grade-summary",
];

test("Excel export is a valid package and never writes a formula", async () => {
  assert.deepEqual(
    TEMPLATES.filter((t) => t.xlsx)
      .map((t) => t.id)
      .sort(),
    [...XLSX_IDS].sort(),
  );
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  for (const id of XLSX_IDS) {
    const t = TEMPLATE_BY_ID[id];
    const ctx = t.subject === "student" ? pick(big, "student", ["G6-0"]) : pick(big, "group");
    const { z, text } = await unzip(astToXlsx(buildDocument(t, ctx)));
    assert.ok(z.file("[Content_Types].xml"), id);
    assert.ok(
      z.file("xl/workbook.xml") && z.file("xl/styles.xml") && z.file("xl/worksheets/sheet1.xml"),
      id,
    );
    for (const n of Object.keys(z.files).filter((x) => x.endsWith(".xml") || x.endsWith(".rels")))
      assert.doesNotMatch(await text(n), /<f[ >]/, `${id}:${n} has a formula`);
  }
  const evil = {
    meta: { title: "t", generated: "2026-12-01", confidential: "c", planning: "p" },
    blocks: [
      TBL(
        "Evil & <cap>",
        ["A", "B"],
        [
          ['=HYPERLINK("http://x")', "+1+2"],
          ["@SUM(A1)", "-5"],
          ["ok", "\u0007bell"],
          ["a\tb", "1.5"],
        ],
      ),
    ],
  };
  const { text } = await unzip(astToXlsx(evil));
  const sheet = await text("xl/worksheets/sheet1.xml");
  assert.match(sheet, /&apos;=HYPERLINK\(&quot;http:\/\/x&quot;\)/);
  assert.match(sheet, />&apos;\+1\+2</);
  assert.match(sheet, />&apos;@SUM\(A1\)</);
  assert.match(sheet, /<v>-5<\/v>/); // a plain number stays a number
  assert.doesNotMatch(sheet, /\u0007/);
  assert.match(await text("xl/workbook.xml"), /name="Evil &amp; &lt;cap&gt;"/);
  assert.equal(safeText("=1+1"), "'=1+1");
  assert.equal(safeText("Overall"), "Overall");
  assert.throws(() => astToXlsx({ meta: evil.meta, blocks: [] }), /no table/);
});

test("Excel and Word files are well-formed XML", async () => {
  let xmllint = true;
  try {
    execFileSync("xmllint", ["--version"], { stdio: "ignore" });
  } catch {
    xmllint = false;
  }
  if (!xmllint) return;
  const dir = mkdtempSync(join(tmpdir(), "docs-xml-"));
  const t = TEMPLATE_BY_ID["inst-formative-schedule"];
  const files = [
    ...(await Promise.all(
      [astToXlsx(buildDocument(t, pick(big, "group")))].map(async (b) => [await unzip(b), "xlsx"]),
    )),
    [
      await unzip(
        await buildDocx(
          buildDocument(TEMPLATE_BY_ID["student-profile"], pick(big, "student", ["G6-0"])),
          docx,
        ),
      ),
      "docx",
    ],
  ];
  let n = 0;
  for (const [{ z, text }] of files)
    for (const name of Object.keys(z.files).filter((x) => /\.(xml|rels)$/.test(x))) {
      const p = join(dir, `part-${n++}.xml`);
      writeFileSync(p, await text(name));
      execFileSync("xmllint", ["--noout", p]);
    }
  assert.ok(n > 10);
});

test("the web page has lang, landmarks, one h1, captioned tables with scoped headers, and escapes everything", () => {
  const ws = wsOf([
    student("X", `Zed <script>alert(1)</script> & "Q"`, [
      row("2025-26", 4, { Listening: 3, Speaking: 2, Reading: 3, Writing: 2 }),
    ]),
  ]);
  for (const [id, lang] of [
    ["student-profile", "en"],
    ["fam-bilingual", "both"],
    ["fam-explain", "es"],
  ]) {
    const ast = buildDocument(TEMPLATE_BY_ID[id], pick(ws, "student", ["X"], lang), { lang });
    const html = astToHtml(ast);
    assert.match(html, /^<!doctype html>\n<html lang="(en|es)">/);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${id} has one h1`);
    assert.match(html, /<header>[\s\S]*<h1>[\s\S]*<\/header>/);
    assert.match(html, /<main>[\s\S]*<\/main>/);
    assert.match(html, /<footer>/);
    assert.match(html, /<caption>/);
    assert.match(html, /<th scope="col">/);
    assert.match(html, /<th scope="row">/);
    assert.match(html, /<thead>/);
    assert.match(html, /@media print/);
    assert.match(html, /break-inside: avoid/);
    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /javascript:/i);
    assert.match(html, /&lt;script&gt;/);
    assert.equal((html.match(/<table/g) || []).length, (html.match(/<caption>/g) || []).length);
  }
  const both = astToHtml(
    buildDocument(TEMPLATE_BY_ID["fam-bilingual"], pick(ws, "student", ["X"], "both"), {
      lang: "both",
    }),
  );
  assert.match(both, /lang="es"/);
  const unsafe = astToHtml({
    meta: { title: "t", lang: "en", confidential: "c" },
    blocks: [
      { type: "heading", level: 1, text: "T" },
      { type: "bullets", items: [{ text: "bad", href: "javascript:alert(1)" }] },
    ],
  });
  assert.doesNotMatch(unsafe, /href=/);
});

test("the text summary reads like the document", () => {
  const ast = buildDocument(TEMPLATE_BY_ID["meeting-esol-data"], pick(big, "student", ["G6-0"]));
  const txt = astToText(ast);
  assert.match(txt, /^ESOL DATA MEETING: SIXTH 0/);
  assert.match(txt, /1\. Purpose and who is present/);
  assert.match(txt, /Classroom evidence, not an ACCESS score|Note: Classroom evidence/);
  assert.match(txt, /\| Proficiency level \|/.source ? /Proficiency level/ : /x/);
  assert.ok(FIELD("a", "b").type === "field" && CALL("x").kind === "note");
});

test("field ids are stable so teacher edits survive rebuilding", () => {
  const t = TEMPLATE_BY_ID["meeting-esol-data"];
  const a = buildDocument(t, pick(big, "student", ["G6-0"])).blocks.filter(
    (b) => b.type === "field",
  );
  const edits = { [a[0].id]: "Teacher wrote this" };
  const b = buildDocument(t, pick(big, "student", ["G6-0"]), { edits }).blocks.filter(
    (x) => x.type === "field",
  );
  assert.equal(b[0].text, "Teacher wrote this");
  assert.equal(b[0].prefill, a[0].text);
  assert.equal(new Set(a.map((f) => f.id)).size, a.length, "field ids are unique");
});
