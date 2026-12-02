// Registry validation, the compiled module, and the interface-language logic. Spanish is the only live language.
//   node --test tools/language-registry.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  LANGUAGES,
  LIVE_LANGUAGES,
  languageByCode,
  SOURCE_LANGUAGE,
} from "../functions/_lib/language-registry.js";
import {
  alternates,
  dirOf,
  documentState,
  nextLang,
  parseLanguages,
  resolveLang,
} from "../lp/assets/lang.js";
import { compile } from "./generate-language-registry.mjs";
import { ES_LIVE, registryWith, XX_TEST } from "./language-test-kit.mjs";
import {
  liveLanguages,
  loadRegistry,
  pickerEntries,
  validateRegistry,
} from "./lib/language-registry.mjs";

const real = loadRegistry();
const bad = (mutate, expected) => {
  const reg = structuredClone(registryWith(ES_LIVE, XX_TEST));
  mutate(reg);
  const errs = validateRegistry(reg);
  assert.ok(
    errs.some((e) => expected.test(e)),
    `expected ${expected}, got ${JSON.stringify(errs)}`,
  );
};

test("the shipped registry is valid and Spanish is the only live language", () => {
  assert.deepEqual(validateRegistry(real), []);
  assert.deepEqual(
    liveLanguages(real).map((l) => l.code),
    ["es"],
  );
  assert.ok(
    !real.languages.some((l) => /^xx/.test(l.code)),
    "the fixture language must never ship",
  );
});

test("the fixture right-to-left language is a valid draft entry", () => {
  assert.deepEqual(validateRegistry(registryWith(ES_LIVE, XX_TEST)), []);
});

test("registry defects are refused", () => {
  bad((r) => r.languages.push({ ...XX_TEST }), /duplicate code/);
  bad((r) => (r.languages[1].direction = "ltr"), /ltr direction with right-to-left script/);
  bad((r) => (r.languages[1].script = "Latn"), /rtl direction with left-to-right script/);
  bad((r) => (r.languages[1].direction = "sideways"), /direction must be/);
  bad((r) => (r.languages[1].status = "beta"), /status must be/);
  bad((r) => (r.languages[1].code = "Xx-test"), /BCP-47/);
  bad((r) => (r.languages[1].code = "english language"), /BCP-47/);
  bad((r) => (r.languages[0].evidence = ""), /live language needs evidence/);
  bad((r) => (r.languages[0].surfaces = ["directions"]), /must cover the lp-ui surface/);
  bad((r) => (r.languages[1].plural.categories = ["one"]), /plural\.categories/);
  bad((r) => (r.languages[1].review.reviewerRole = "pedagogy"), /reviewerRole/);
  bad((r) => (r.languages[1].review.dimension = "pedagogy"), /review\.dimension/);
  bad((r) => (r.languages[1].fontStack = []), /fontStack/);
  bad((r) => (r.languages[1].reviewed = true), /unknown field "reviewed"/);
  bad((r) => (r.languages[1].evidence = "Reviewed by a native speaker"), /must not claim review/);
  bad((r) => r.languages.push({ ...XX_TEST, code: "en" }), /English is the source language/);
  bad((r) => (r.source.code = "fr"), /source\.code/);
});

test("the compiled module matches the registry and is what Functions read", () => {
  assert.equal(
    readFileSync(new URL("../functions/_lib/language-registry.js", import.meta.url), "utf8"),
    compile(real),
  );
  assert.deepEqual(
    LANGUAGES.map((l) => l.code),
    real.languages.map((l) => l.code),
  );
  assert.deepEqual(
    LIVE_LANGUAGES.map((l) => l.code),
    ["es"],
  );
  assert.equal(SOURCE_LANGUAGE.code, "en");
  assert.equal(languageByCode("ES").code, "es");
  assert.equal(languageByCode("xx-test"), null);
  assert.ok(Object.isFrozen(LANGUAGES));
});

test("the picker data carries live languages only", () => {
  const reg = registryWith(ES_LIVE, XX_TEST);
  assert.deepEqual(
    pickerEntries(liveLanguages(reg)).map((l) => l.code),
    ["es"],
  );
});

test("resolveLang: only live languages resolve; everything else is English", () => {
  const live = parseLanguages(pickerEntries(liveLanguages(registryWith(ES_LIVE, XX_TEST))));
  assert.equal(resolveLang("es", live), "es");
  assert.equal(resolveLang("ES", live), "es");
  assert.equal(resolveLang("es-MX", live), "es");
  assert.equal(resolveLang("xx-test", live), "en", "a draft language is not reachable by ?lang=");
  assert.equal(resolveLang("ar", live), "en");
  assert.equal(resolveLang("", live), "en");
  assert.equal(resolveLang(null, live), "en");
  assert.equal(resolveLang("en", live), "en");
});

test("direction, document state and the picker cycle follow the list", () => {
  const live = parseLanguages(pickerEntries([ES_LIVE, { ...XX_TEST, status: "live" }]));
  assert.equal(dirOf("xx-test", live), "rtl");
  assert.equal(dirOf("es", live), "ltr");
  assert.equal(dirOf("en", live), "ltr");
  assert.deepEqual(documentState("xx-test", live), {
    lang: "xx-test",
    dir: "rtl",
    uiLang: "xx-test",
  });
  assert.deepEqual(documentState("nope", live), { lang: "en", dir: "ltr", uiLang: "" });
  assert.deepEqual(
    [nextLang("en", live), nextLang("es", live), nextLang("xx-test", live)],
    ["es", "xx-test", "en"],
  );
  assert.equal(nextLang("en", live.slice(0, 1)), "es");
  assert.equal(nextLang("es", live.slice(0, 1)), "en");
});

test("parseLanguages drops malformed entries instead of guessing", () => {
  assert.deepEqual(parseLanguages(null), []);
  assert.deepEqual(
    parseLanguages([{ code: "es" }, { code: "bad code", direction: "ltr", endonym: "x" }, null]),
    [],
  );
});

test("hreflang alternates: none without a live language, live ones and x-default otherwise", () => {
  assert.deepEqual(alternates([], "/about/", "https://example.org"), []);
  const alts = alternates([{ code: "es" }], "/about/", "https://example.org");
  assert.deepEqual(
    alts.map((a) => a.hreflang),
    ["en", "es", "x-default"],
  );
  assert.equal(alts[1].href, "https://example.org/about/?lang=es");
});
