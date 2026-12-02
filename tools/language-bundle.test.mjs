// Translator workflow and the framework gate, against a fixture repo and the throwaway language 'xx-test'.
//   node --test tools/language-bundle.test.mjs
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { ES_LIVE, makeFixtureRoot, registryWith, XX_TEST } from "./language-test-kit.mjs";
import {
  checkTranslation,
  exportBundle,
  parseCsv,
  readBundle,
  toCsv,
  validateRows,
  writeImport,
} from "./lib/language-bundle.mjs";
import { catalog, DRAFT, importedStrings, placeholders, sha } from "./lib/language-catalog.mjs";
import { languageCoverage } from "./lib/language-coverage.mjs";
import { checkLiveCoverage, checkNoReviewedClaims } from "./validate-language-framework.mjs";

const fx = makeFixtureRoot();
after(fx.cleanup);
const { root } = fx;
const id = (corpus, key) => catalog(root, [corpus]).find((u) => u.id === key);

test("the catalog lists every corpus with context, a length limit and placeholders", () => {
  const units = catalog(root);
  assert.ok(units.length > 10);
  const count = units.find((u) => u.id === "ui:home.count");
  assert.deepEqual(count.placeholders, ["{n}"]);
  assert.ok(count.maxLen >= 24 && /Interface text|Home page/.test(count.context));
  assert.equal(units.find((u) => u.id === "glossary:absolute value:def").corpus, "glossary");
  assert.equal(new Set(units.map((u) => u.id)).size, units.length);
});

test("export carries every string with context, maximum length and placeholders", () => {
  const b = exportBundle(root, "xx-test");
  assert.equal(b.units.length, catalog(root).length);
  for (const u of b.units) {
    assert.ok(u.context && u.maxLen > 0 && Array.isArray(u.placeholders), u.id);
    assert.equal(u.translation, "");
  }
  const csv = toCsv(b);
  assert.match(
    csv.split("\n")[0],
    /^id,corpus,source,context,maxLen,placeholders,current,translation$/,
  );
  const rows = parseCsv(csv);
  assert.equal(rows.length, b.units.length);
  assert.equal(rows.find((r) => r.id === "ui:home.count").placeholders, "{n}");
});

test("CSV round-trips commas, quotes and newlines", () => {
  const rows = parseCsv('id,translation\n"a,1","say ""hi""\nthere"\nb,plain\n');
  assert.deepEqual(rows, [
    { id: "a,1", translation: 'say "hi"\nthere' },
    { id: "b", translation: "plain" },
  ]);
  assert.throws(() => parseCsv('id\n"open'), /unterminated/);
});

test("the export for Spanish shows what already exists as current text", () => {
  const b = exportBundle(root, "es", ["ui"]);
  assert.equal(b.units.find((u) => u.id === "ui:nav.practice").current, "Práctica");
});

const row = (key, translation, extra = {}) => ({ id: key, translation, ...extra });
const check = (key, translation, extra) =>
  validateRows(root, "xx-test", [row(key, translation, extra)]);
const reasons = (r) => r.rejected.flatMap((x) => x.errors).join(" | ");

test("import rejects broken placeholders", () => {
  assert.match(reasons(check("ui:home.count", "دروس اليوم")), /placeholders must match/);
  assert.match(reasons(check("ui:home.count", "{n} {n} دروس")), /placeholders must match/);
  assert.equal(check("ui:home.count", "{n} دروس اليوم").accepted.length, 1);
  assert.deepEqual(placeholders("a {x} {{y}} %s %1$d"), ["{x}", "{{y}}", "%s", "%1$d"]);
});

test("import rejects text over the length limit", () => {
  const u = id("ui", "ui:header.menu");
  assert.match(reasons(check("ui:header.menu", "ا".repeat(u.maxLen + 1))), /too long/);
  assert.equal(check("ui:header.menu", "ا".repeat(u.maxLen)).accepted.length, 1);
});

test("import rejects unsafe HTML and invisible tricks", () => {
  assert.match(reasons(check("ui:nav.practice", "<script>alert(1)</script>")), /HTML not allowed/);
  assert.match(reasons(check("ui:nav.practice", '<a href="x">تدريب</a>')), /HTML not allowed/);
  assert.match(reasons(check("ui:nav.practice", "<b>تدريب</b>")), /tags must match/);
  assert.match(reasons(check("ui:nav.practice", "تدريب‮")), /bidi-override/);
  assert.match(reasons(check("ui:nav.practice", "=HYPERLINK(1)")), /formula/);
  assert.match(reasons(check("ui:nav.practice", "javascript:alert")), /script-like/);
  assert.match(reasons(check("ui:nav.practice", "a < b")), /stray angle/);
  assert.match(reasons(check("ui:nav.practice", " تدريب")), /space/);
  assert.match(
    reasons(check("ui:nav.practice", "   ")),
    /^$/,
    "blank means untranslated, not an error",
  );
});

test("import checks glossary definitions and warns when a glossary term is missing", () => {
  assert.match(
    reasons(check("glossary:absolute value:def", "the absolute value is far")),
    /must not contain the term/,
  );
  assert.match(
    reasons(check("glossary:absolute value:def", Array(15).fill("كلمة").join(" "))),
    /over 14 words/,
  );
  const glossary = [
    row("glossary:absolute value:term", "القيمة المطلقة"),
    row("glossary:absolute value:def", "بعد العدد عن الصفر."),
  ];
  assert.equal(validateRows(root, "xx-test", glossary).accepted.length, 2);
});

test("import refuses to set a state, unknown ids, or a changed English source", () => {
  assert.match(
    reasons(check("ui:nav.practice", "تدريب", { state: "reviewed" })),
    /imports are always draft-unreviewed/,
  );
  assert.equal(check("ui:nav.practice", "تدريب", { state: DRAFT }).accepted.length, 1);
  assert.match(reasons(check("ui:nope", "x")), /unknown string id/);
  assert.match(
    reasons(check("ui:nav.practice", "تدريب", { source: "Old English" })),
    /English changed/,
  );
  assert.equal(check("ui:nav.practice", "").skipped, 1);
});

test("a JSON bundle and a CSV bundle read to the same rows", () => {
  const b = exportBundle(root, "xx-test", ["ui"]);
  b.units[0].translation = "تدريب";
  const fromJson = readBundle(JSON.stringify(b), "x.json");
  const fromCsv = readBundle(toCsv(b), "x.csv");
  assert.equal(fromJson.length, fromCsv.length);
  assert.equal(fromCsv[0].translation, "تدريب");
});

test("import writes draft-unreviewed records with a source hash, and merges a second import", () => {
  const first = validateRows(root, "xx-test", [
    row("ui:nav.practice", "تدريب"),
    row("ui:header.menu", "قائمة"),
  ]);
  assert.equal(first.rejected.length, 0);
  const written = writeImport(root, "xx-test", first.accepted, { importedOn: "2026-12-02" });
  assert.deepEqual(written, ["data/translations/xx-test/ui.json"]);
  const doc = JSON.parse(readFileSync(join(root, written[0]), "utf8"));
  assert.equal(doc.strings["ui:nav.practice"].state, DRAFT);
  assert.equal(doc.strings["ui:nav.practice"].sourceHash, sha("Practice", 12));
  const second = validateRows(root, "xx-test", [row("ui:home.count", "{n} دروس")]);
  writeImport(root, "xx-test", second.accepted, { importedOn: "2026-12-03" });
  assert.equal(importedStrings(root, "xx-test", "ui").size, 3);
  assert.throws(
    () => writeImport(root, "xx-test", second.accepted, { importedOn: "today" }),
    /YYYY-MM-DD/,
  );
});

test("Spanish keeps its existing files: importing into it is refused", () => {
  const r = validateRows(root, "es", [row("ui:nav.practice", "Práctica")]);
  assert.throws(
    () => writeImport(root, "es", r.accepted, { importedOn: "2026-12-02" }),
    /existing files/,
  );
});

test("coverage counts translated strings, states and stale text", () => {
  const c = languageCoverage(root, XX_TEST);
  assert.equal(c.corpora.ui.translated, 3);
  assert.equal(c.corpora.ui.total, 3);
  assert.deepEqual(c.corpora.ui.states, { [DRAFT]: 3 });
  assert.equal(c.corpora.directions.translated, 0);
  assert.equal(c.directionsByBand.gK.n, 2);
  const file = join(root, "data/translations/xx-test/ui.json");
  const doc = JSON.parse(readFileSync(file, "utf8"));
  doc.strings["ui:nav.practice"].sourceHash = "000000000000";
  writeFileSync(file, JSON.stringify(doc));
  assert.equal(languageCoverage(root, XX_TEST).corpora.ui.stale, 1);
  doc.strings["ui:nav.practice"].sourceHash = sha("Practice", 12);
  writeFileSync(file, JSON.stringify(doc));
});

test("Spanish in the fixture matches the parity pin on its own measure", () => {
  const c = languageCoverage(root, ES_LIVE);
  // s2 carries directionsEs inline; s1 comes from the guide; every fixture activity is covered.
  for (const band of ["gK", "g1", "g6-8"]) assert.equal(c.directionsByBand[band].pct, 100, band);
  assert.equal(c.legacyHome, true);
});

/* ---- the gate ---- */

test("gate L4: a stored 'reviewed' state or an extra field fails; draft passes", () => {
  const reg = registryWith(ES_LIVE, XX_TEST);
  assert.deepEqual(checkNoReviewedClaims(root, reg), []);
  const file = join(root, "data/translations/xx-test/ui.json");
  const doc = JSON.parse(readFileSync(file, "utf8"));
  doc.strings["ui:nav.practice"].state = "reviewed";
  writeFileSync(file, JSON.stringify(doc));
  assert.match(checkNoReviewedClaims(root, reg).join("\n"), /state "reviewed"/);
  doc.strings["ui:nav.practice"].state = DRAFT;
  doc.strings["ui:nav.practice"].reviewedBy = "A. Person";
  writeFileSync(file, JSON.stringify(doc));
  assert.match(checkNoReviewedClaims(root, reg).join("\n"), /unknown field "reviewedBy"/);
  delete doc.strings["ui:nav.practice"].reviewedBy;
  writeFileSync(file, JSON.stringify(doc));
  assert.deepEqual(checkNoReviewedClaims(root, reg), []);
});

test("gate L4: translation files for an unregistered language, or for Spanish, fail", () => {
  mkdirSync(join(root, "data/translations/zz"), { recursive: true });
  assert.match(
    checkNoReviewedClaims(root, registryWith(ES_LIVE, XX_TEST)).join("\n"),
    /zz: not in the registry/,
  );
  mkdirSync(join(root, "data/translations/es"), { recursive: true });
  assert.match(
    checkNoReviewedClaims(root, registryWith(ES_LIVE, XX_TEST)).join("\n"),
    /es: es keeps its text/,
  );
});

test("gate L3: a live language without full interface coverage fails; a draft language is not asked to", () => {
  const draft = registryWith(ES_LIVE, XX_TEST);
  assert.deepEqual(checkLiveCoverage(root, draft), []);
  const live = registryWith(ES_LIVE, { ...XX_TEST, status: "live", evidence: "Fixture only." });
  const errs = checkLiveCoverage(root, live).join("\n");
  assert.match(errs, /xx-test: directions in gK 0% is below the pinned 100%/);
  assert.doesNotMatch(errs, /interface strings/, "the fixture UI is fully translated");
});

test("gate L3: a live language that lists surfaces nothing reads yet fails", () => {
  const live = registryWith(ES_LIVE, {
    ...XX_TEST,
    status: "live",
    evidence: "Fixture only.",
    surfaces: ["lp-ui", "glossary"],
  });
  assert.match(checkLiveCoverage(root, live).join("\n"), /surfaces \[glossary\] are not wired/);
});

test("a glossary term missing from a translation is a warning, and an error in strict mode", () => {
  const u = {
    id: "ui:x",
    corpus: "ui",
    source: "Find the absolute value.",
    context: "",
    maxLen: 80,
    placeholders: [],
  };
  const glossary = new Map([["absolute value", "القيمة المطلقة"]]);
  const loose = checkTranslation(u, "جد العدد.", glossary);
  assert.deepEqual(loose.errors, []);
  assert.match(loose.warnings.join(), /absolute value/);
  assert.deepEqual(checkTranslation(u, "جد القيمة المطلقة.", glossary).warnings, []);
});

test("strict mode turns a missing glossary term into a rejection", () => {
  const strictFx = makeFixtureRoot({
    extraUi: {
      "practice.hint": { en: "Find the absolute value.", es: "Halla el valor absoluto." },
    },
  });
  try {
    const rows = [
      row("glossary:absolute value:term", "القيمة المطلقة"),
      row("ui:practice.hint", "جد العدد."),
    ];
    const loose = validateRows(strictFx.root, "xx-test", rows.slice(0, 1));
    writeImport(strictFx.root, "xx-test", loose.accepted, { importedOn: "2026-12-02" });
    const hint = [rows[1]];
    const warned = validateRows(strictFx.root, "xx-test", hint);
    assert.equal(warned.accepted.length, 1);
    assert.match(warned.warnings.join(), /absolute value/);
    const strict = validateRows(strictFx.root, "xx-test", hint, { strict: true });
    assert.equal(strict.accepted.length, 0);
    assert.match(reasons(strict), /glossary: English "absolute value"/);
  } finally {
    strictFx.cleanup();
  }
});
