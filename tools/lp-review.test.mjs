// LP review: the registry and its hashes, hash invalidation on a content edit, the offline CSV round trip and its
// validation, the public label rule, and the gate's detectors (each against a seeded defect).
import assert from "node:assert/strict";
import { test } from "node:test";
import { descriptorOf } from "../functions/_lib/review/lp-blocks.js";
import { contentHash } from "../shared/content-schema/v2.mjs";
import { parseTable, toCsv } from "../shared/lp-review/csv-table.mjs";
import { exportSheet, SHEET_COLUMNS, validateSheet } from "../shared/lp-review/offline.mjs";
import { bucketOf, collectPairs, countSpanishSlots } from "../shared/lp-review/pairs.mjs";
import { LP_REVIEW_BLOCKS as REGISTRY } from "../shared/lp-review/registry.generated.js";
import { claimFor, footerParts, markText, tally } from "../shared/lp-review/status.mjs";
import { diskIo, staleness } from "./generate-lp-review-registry.mjs";
import { buildAll, collectBlocks, sealBlock } from "./lib/lp-review-build.mjs";
import {
  claimsReviewed,
  dataStatusClaims,
  lessonClaims,
  scanSurfaceClaims,
  tallyTargets,
} from "./lib/lp-review-gate.mjs";
import { buildSnapshot } from "./snapshot-lp-review.mjs";

const lesson = REGISTRY.find((e) => e.group === "cycle" && e.targets.length > 1);
const small = REGISTRY.find((e) => e.id === "lp:cycle:demo-journey");
const packOf = (id) => JSON.parse(diskIo.read(REGISTRY.find((e) => e.id === id).pack.slice(1)));

test("pairs: Spanish is found beside English, alone, nested and as a <name>Es string, and every slot is counted", () => {
  const tree = {
    title: { en: "Hello", es: "Hola" },
    match: { es: ["uno", "dos"] },
    deep: { items: [{ prompt: { en: "A", es: "B" } }] },
    word: "dog",
    wordEs: "perro",
    notSpanish: { name: "es", en: "x" },
  };
  const pairs = collectPairs(tree);
  assert.deepEqual(
    pairs.map((p) => [p.p, p.en, p.es]),
    [
      ["/title", "Hello", "Hola"],
      ["/match/0", "", "uno"],
      ["/match/1", "", "dos"],
      ["/deep/items/0/prompt", "A", "B"],
      ["/wordEs", "dog", "perro"],
    ],
  );
  assert.equal(countSpanishSlots(tree), pairs.length);
});

test("buckets are stable: adding a key never moves another", () => {
  const keys = Array.from({ length: 500 }, (_, i) => `key ${i}`);
  const before = keys.map((k) => bucketOf(k, 16));
  assert.deepEqual(
    keys.map((k) => bucketOf(k, 16)),
    before,
  );
  assert.ok(new Set(before).size === 16);
});

test("registry: committed files equal a fresh build, and every Spanish string in the sources is in a block", async () => {
  const { issues } = await staleness();
  assert.deepEqual(issues, []);
  const total = REGISTRY.reduce((n, e) => n + e.count, 0);
  assert.ok(total > 9000);
  for (const e of REGISTRY) assert.equal(await contentHash(descriptorOf(e)), e.hash, e.id);
});

test("hash invalidation: editing one Spanish or English string, or the rest of a lesson, changes the block hash", async () => {
  const io = { read: diskIo.read, list: diskIo.list };
  const baseline = new Map((await buildAll(io)).registry.map((e) => [e.id, e.hash]));
  const edit = (needle, change) => ({
    ...io,
    read: (p) => (p.endsWith(needle) ? change(io.read(p)) : io.read(p)),
  });
  const hashes = async (i) => new Map((await buildAll(i)).registry.map((e) => [e.id, e.hash]));
  const changed = (a, b) => [...a].filter(([id, h]) => b.get(id) !== h).map(([id]) => id);

  const spanish = await hashes(
    edit("m6-equivalent-expressions.json", (t) => t.replace(/("es": ")/, "$1X")),
  );
  assert.deepEqual(
    changed(baseline, spanish),
    ["lp:cycle:m6-equivalent-expressions"],
    "a Spanish edit touches only its own block",
  );
  const english = await hashes(
    edit("m6-equivalent-expressions.json", (t) => t.replace(/("en": ")/, "$1X")),
  );
  assert.deepEqual(
    changed(baseline, english),
    ["lp:cycle:m6-equivalent-expressions"],
    "an English edit counts: the reviewer judged the pair",
  );
  const rest = await hashes(
    edit("m6-equivalent-expressions.json", (t) => t.replace(/"minutes": \d+/, '"minutes": 99')),
  );
  assert.deepEqual(
    changed(baseline, rest),
    ["lp:cycle:m6-equivalent-expressions"],
    "a non-text lesson change (keys, minutes) also counts for the lesson-level checks",
  );
  const meta = await hashes(
    edit("m6-equivalent-expressions.json", (t) =>
      t.replace(/"reviewers": \[\]/, '"reviewers": [{"x":1}]'),
    ),
  );
  assert.deepEqual(
    changed(baseline, meta),
    [],
    "recording reviewers in the file does not change the text hash",
  );
  const strings = await hashes(
    edit("es-strings.json", (t) => t.replace(/("strings": \{[\s\S]*?": ")/, "$1Z")),
  );
  const moved = changed(baseline, strings);
  assert.equal(moved.length, 1, "one es-strings edit invalidates one bucket, not all sixteen");
  assert.match(moved[0], /^lp:es-strings:/);
});

test("the label rule: reviewed only for a human record at this block's hash with a role and a date", () => {
  const rec = {
    state: "reviewed",
    reviewedHash: lesson.hash,
    role: "language",
    date: "2026-12-02",
    stale: false,
  };
  assert.equal(claimFor(rec, lesson.hash).reviewed, true);
  for (const bad of [
    undefined,
    null,
    { ...rec, state: "in_review" },
    { ...rec, reviewedHash: "0".repeat(64) },
    { ...rec, role: "model" },
    { ...rec, date: "yesterday" },
    { ...rec, role: "" },
  ]) {
    assert.equal(claimFor(bad, lesson.hash).reviewed, false, JSON.stringify(bad));
  }
  assert.equal(claimFor({ ...rec, reviewedHash: "0".repeat(64) }, lesson.hash).stale, true);
  assert.equal(markText("translation", claimFor(undefined, "x"), "en"), "Spanish: pending review");
  assert.equal(
    markText("translation", claimFor(rec, lesson.hash), "en"),
    "Spanish: reviewed by language reviewer, 2026-12-02",
  );
  assert.equal(
    markText("translation", claimFor(rec, lesson.hash), "es"),
    "Español: revisado por revisor de lenguaje, 2026-12-02",
  );
  assert.match(
    markText("translation", claimFor({ ...rec, reviewedHash: "0".repeat(64) }, lesson.hash), "bi"),
    /text changed.*·.*texto cambió/,
  );
  assert.equal(footerParts(tally(REGISTRY, {}), "en")[0].text.includes("pending review"), true);
  const t = tally(REGISTRY, {
    [lesson.id]: { targets: [{ dimension: "translation", lang: "es", ...rec }] },
  });
  assert.equal(t.reviewed, 1);
  assert.match(footerParts(t, "en")[0].text, /1 of \d+ sets reviewed by a person/);
});

test("CSV table: quoting, CRLF, and the formula guard round trip", () => {
  const rows = [
    { a: "=SUM(1,2)", b: 'say "hi"\nthere', c: "-x" },
    { a: "plain", b: "", c: "'quoted" },
  ];
  const text = toCsv(["a", "b", "c"], rows, new Set(["a", "b", "c"]));
  assert.ok(text.includes("'=SUM"), "a formula-looking cell is guarded on export");
  assert.deepEqual(parseTable(text, new Set(["a", "b", "c"])), rows);
  assert.deepEqual(
    parseTable(
      text.replace(/\n/g, "\r\n").replace(/\r\n(?=there)/, "\n"),
      new Set(["a", "b", "c"]),
    )[1],
    rows[1],
  );
});

function sheetFor(
  entry,
  { over = {}, who = { reviewer_name: "Marta Ruiz", reviewer_role: "language" }, mutate } = {},
) {
  const pack = packOf(entry.id);
  const rows = parseTable(
    exportSheet([pack]),
    new Set(["english", "spanish", "suggested_spanish", "note", "reviewer_name"]),
  ).map((r, i) => ({ ...r, flag: "ok", ...who, ...(over[i] || {}) }));
  return {
    text: toCsv(
      SHEET_COLUMNS,
      mutate ? mutate(rows) : rows,
      new Set(["english", "spanish", "suggested_spanish", "note", "reviewer_name"]),
    ),
    pack,
  };
}
const check = ({ text, pack }) => validateSheet(text, REGISTRY, new Map([[pack.id, pack]]));

test("import: a fully marked sheet becomes one human decision bound to the current hash", () => {
  const out = check(sheetFor(small));
  assert.deepEqual(out.problems, []);
  assert.equal(out.decisions.length, 1);
  assert.deepEqual(out.decisions[0], {
    blockId: small.id,
    dimension: "translation",
    lang: "es",
    state: "reviewed",
    comment: `Read all ${small.count} lines in an offline sheet.`,
    contentHash: small.hash,
    reviewer: { name: "Marta Ruiz", role: "language", actor: "human" },
  });
});

test("import: a fix row makes needs_changes and needs a suggestion or a note", () => {
  const fixed = check(
    sheetFor(small, { over: { 1: { flag: "fix", suggested_spanish: "otra forma" } } }),
  );
  assert.equal(fixed.decisions[0].state, "needs_changes");
  assert.match(fixed.decisions[0].comment, /^1 of \d+ lines need a fix/);
  const bare = check(sheetFor(small, { over: { 1: { flag: "fix" } } }));
  assert.equal(bare.decisions.length, 0);
  assert.match(bare.problems[0].message, /suggested_spanish or a note/);
});

test("import: every way a sheet can be wrong is refused and named, and refused blocks yield no decision", () => {
  const cases = {
    "a row left unmarked": [sheetFor(small, { over: { 0: { flag: "" } } }), /Mark every row/],
    "an invalid flag": [sheetFor(small, { over: { 0: { flag: "maybe" } } }), /Mark every row/],
    "an edited Spanish column": [
      sheetFor(small, { over: { 0: { spanish: "otro" } } }),
      /was edited/,
    ],
    "an edited English column": [
      sheetFor(small, { over: { 0: { english: "changed" } } }),
      /was edited/,
    ],
    "a stale hash": [
      sheetFor(small, { over: { 0: { content_hash: "0".repeat(64) } } }),
      /changed since this sheet was exported/,
    ],
    "a missing row": [sheetFor(small, { mutate: (r) => r.slice(1) }), /Row missing/],
    "a duplicated row": [sheetFor(small, { mutate: (r) => [...r, r[0]] }), /appears twice/],
    "an unknown item": [sheetFor(small, { over: { 0: { item: "/nowhere" } } }), /Unknown item/],
    "no reviewer name": [
      sheetFor(small, { who: { reviewer_name: "", reviewer_role: "language" } }),
      /reviewer_name/,
    ],
    "two reviewer names": [
      sheetFor(small, { over: { 0: { reviewer_name: "Someone Else" } } }),
      /same reviewer_name/,
    ],
    "a model as reviewer": [
      sheetFor(small, { who: { reviewer_name: "Claude", reviewer_role: "language" } }),
      /not a model or tool/,
    ],
    "an AI name": [
      sheetFor(small, { who: { reviewer_name: "GPT Reviewer", reviewer_role: "language" } }),
      /not a model or tool/,
    ],
    "a role that does not exist": [
      sheetFor(small, { who: { reviewer_name: "Marta", reviewer_role: "robot" } }),
      /reviewer_role/,
    ],
    "no role": [
      sheetFor(small, { who: { reviewer_name: "Marta", reviewer_role: "" } }),
      /reviewer_role/,
    ],
  };
  for (const [name, [sheet, pattern]] of Object.entries(cases)) {
    const out = check(sheet);
    assert.equal(out.decisions.length, 0, `${name}: no decision`);
    assert.ok(
      out.problems.some((p) => pattern.test(p.message)),
      `${name}: ${out.problems.map((p) => p.message).join(" / ")}`,
    );
  }
  assert.match(validateSheet("", REGISTRY, new Map()).problems[0].message, /no rows/);
  assert.match(
    validateSheet("a,b\n1,2\n", REGISTRY, new Map()).problems[0].message,
    /missing these columns/,
  );
  assert.match(
    validateSheet(
      `${SHEET_COLUMNS.join(",")}\nlp:nope:x,h,i,e,s,ok,,,N,language\n`,
      REGISTRY,
      new Map(),
    ).problems[0].message,
    /not in the site's review list/,
  );
});

test("import: a good block is accepted even when another block in the same file is refused", () => {
  const other = REGISTRY.find((e) => e.id === "lp:scaffold:pilot");
  const a = sheetFor(small);
  const b = sheetFor(other, { over: { 0: { flag: "" } } });
  const out = validateSheet(
    `${a.text}${b.text.split("\n").slice(1).join("\n")}`,
    REGISTRY,
    new Map([
      [small.id, a.pack],
      [other.id, b.pack],
    ]),
  );
  assert.deepEqual(
    out.decisions.map((d) => d.blockId),
    [small.id],
  );
  assert.ok(out.problems.every((p) => p.block === other.id));
});

test("gate detectors: claims, lesson files, data statuses, snapshot counts", () => {
  assert.equal(claimsReviewed("Spanish reviewed by a native speaker."), true);
  assert.equal(claimsReviewed("Revisado por una maestra bilingüe."), true);
  assert.equal(claimsReviewed("Not yet reviewed by a native speaker."), false);
  assert.equal(
    claimsReviewed("Reviewed by the teacher."),
    false,
    "not about the Spanish: out of scope for this scan",
  );
  assert.equal(
    scanSurfaceClaims([
      { file: "a.js", text: "x\n// and has not\n// been reviewed by a human translator.\ny" },
    ]).length,
    0,
  );
  assert.equal(
    scanSurfaceClaims([{ file: "a.js", text: "<p>Spanish reviewed by a bilingual teacher</p>" }])
      .length,
    1,
  );
  assert.equal(
    scanSurfaceClaims([
      { file: "access-practice-lab/src/scaffold/review.js", text: "Native-reviewed" },
    ]).length,
    0,
    "a data-driven label is held by dataStatusClaims",
  );
  const snap = {
    blocks: {
      [lesson.id]: {
        targets: [
          {
            dimension: "translation",
            lang: "es",
            state: "reviewed",
            reviewedHash: lesson.hash,
            role: "language",
            date: "2026-12-02",
          },
        ],
      },
    },
  };
  const n = tallyTargets(REGISTRY, snap);
  assert.equal(n.reviewed, 1);
  const stale = tallyTargets(REGISTRY, {
    blocks: {
      [lesson.id]: {
        targets: [{ ...snap.blocks[lesson.id].targets[0], reviewedHash: "0".repeat(64) }],
      },
    },
  });
  assert.deepEqual([stale.reviewed, stale.stale], [0, 1]);
  assert.equal(
    dataStatusClaims([{ blockId: "lp:scaffold:pilot", status: "draft", where: "x" }], REGISTRY, {
      blocks: {},
    }).length,
    0,
  );
  assert.equal(
    dataStatusClaims([{ blockId: "lp:scaffold:pilot", status: "approved", where: "x" }], REGISTRY, {
      blocks: {},
    }).length,
    1,
  );
  assert.equal(
    lessonClaims(
      [
        {
          file: "f",
          json: {
            id: lesson.id.slice(9),
            review: { reviewers: [], spanish: "machine-drafted-needs-review" },
          },
        },
      ],
      REGISTRY,
      { blocks: {} },
    ).length,
    0,
  );
});

test("snapshot keeps only reviewed targets, with no reviewer names", () => {
  const payload = {
    ok: true,
    blocks: {
      [lesson.id]: {
        hash: lesson.hash,
        targets: [
          {
            dimension: "translation",
            lang: "es",
            state: "reviewed",
            stale: false,
            reviewedHash: lesson.hash,
            role: "language",
            date: "2026-12-02",
          },
          {
            dimension: "pedagogy",
            lang: "",
            state: "draft",
            stale: false,
            reviewedHash: null,
            role: "",
            date: "",
          },
        ],
      },
      [small.id]: {
        hash: small.hash,
        targets: [{ dimension: "translation", lang: "es", state: "draft" }],
      },
    },
  };
  const snap = buildSnapshot(payload, "https://example.test", new Date("2026-12-02T00:00:00Z"));
  assert.deepEqual(Object.keys(snap.blocks), [lesson.id]);
  assert.equal(snap.blocks[lesson.id].targets.length, 1);
  assert.throws(() => buildSnapshot({ ok: false }, "x"));
  assert.equal(JSON.stringify(snap).includes("name"), false);
});

test("collectBlocks seals every block the same way the generator does", async () => {
  const blocks = await collectBlocks(diskIo);
  const sealed = await sealBlock(blocks.find((b) => b.id === small.id));
  assert.equal(sealed.hash, small.hash);
});
