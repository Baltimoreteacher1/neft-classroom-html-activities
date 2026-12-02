import assert from "node:assert/strict";
import { test } from "node:test";
import {
  keyMaterial,
  normalizeTtsText,
  splitForSynthesis,
  TTS_MAX_CHARS,
  ttsKey,
  voiceFor,
} from "../../assets/tts/tts-key.js";
import {
  applyTransforms,
  buildManifest,
  classifyUnresolved,
  compactManifest,
  decodeEntities,
  extractAttrs,
  extractCalls,
  extractContent,
  PRIVACY_EXCLUDE,
  pluck,
  SCOPE_EXCLUDE,
  slideSpokenText,
  totals,
} from "./extract-tts-manifest.mjs";

// Golden vectors (hashes recomputed with node:crypto from the key material, standard Joanna / Lupe).
// The Language Studio repo (neft-language-studio, lib/tts-key.ts) mirrors this file and still pins the old
// neural-voice keys: it must adopt these four vectors before it can use clips from this repo.
export const GOLDEN = [
  ["Hello world.", "en-US", "07b09ef35267cf2ef308455e6a3d5b13"],
  [
    "  The boat   should wait\nbecause the gauge is below the 1.8-meter line. ",
    "en-US",
    "e3a10b676ca0bba5a03628b63827a9f2",
  ],
  ["¿Dónde está la biblioteca?", "es-MX", "570077b4697c4e648831fe3228cd7973"],
  ["gauge", "en", "a74658c1a0501dac411a123c58ecfaef"],
];

test("a dialogue voice is part of the key; the default voice keeps the plain key", () => {
  const matthew = ttsKey("Hello world.", "en-US", "Matthew");
  assert.equal(matthew, "bb620134641551fe187c9373568571a1");
  assert.equal(ttsKey("Hello world.", "en-US", "Joanna"), ttsKey("Hello world.", "en-US"));
  assert.equal(ttsKey("Hello world.", "en-US", "NotAVoice"), ttsKey("Hello world.", "en-US"));
  assert.notEqual(ttsKey("Hola.", "es", "Miguel"), ttsKey("Hola.", "es"));
  // A Spanish line cannot be keyed with an English voice name.
  assert.equal(ttsKey("Hola.", "es", "Matthew"), ttsKey("Hola.", "es"));
});

test("keys are stable (golden vectors shared with the studio repo)", async () => {
  for (const [text, lang, key] of GOLDEN) assert.equal(await ttsKey(text, lang), key, text);
});

test("normalization: trim, collapse all whitespace kinds, NFC", () => {
  assert.equal(normalizeTtsText("  a \n\t b  "), "a b");
  assert.equal(normalizeTtsText("é"), "é");
  assert.equal(normalizeTtsText(null), "");
});

test("whitespace-only differences share a key; lang and wording do not", async () => {
  assert.equal(await ttsKey("Read  this.", "en-US"), await ttsKey("Read this.\n", "en"));
  assert.notEqual(await ttsKey("Read this.", "en-US"), await ttsKey("Read this.", "es-US"));
  assert.notEqual(await ttsKey("Read this.", "en-US"), await ttsKey("Read this!", "en-US"));
  assert.equal(await ttsKey("   ", "en-US"), "");
});

test("voices: any Spanish tag maps to the Spanish voice", () => {
  assert.equal(voiceFor("es_MX").lang, "es-US");
  assert.equal(voiceFor("fr").lang, "en-US");
  assert.match(keyMaterial("x", "en"), /^Joanna\|standard\|en-US\|1\|x$/);
});

test("long text splits on sentence boundaries and rejoins to the exact text", () => {
  const sentence = "The gauge read 1.4 meters at the reach. ";
  const long = sentence.repeat(200);
  const parts = splitForSynthesis(long);
  assert.ok(parts.length > 1);
  assert.ok(parts.every((p) => p.length <= TTS_MAX_CHARS && /\.$/.test(p)));
  assert.equal(parts.join(" "), normalizeTtsText(long));
  const oneWord = "a".repeat(10) + " " + "b ".repeat(4000);
  assert.equal(splitForSynthesis(oneWord, 50).join(" "), normalizeTtsText(oneWord));
});

test("attrs: data-speak / data-say / data-say-es with their own lang; templates skipped", () => {
  const html = `<button data-say="Kite. Tree.">x</button>
<button data-speak="Hola &amp; adi&oacute;s" data-lang="es-US"></button>
<b data-say-es="Escucha"></b><i data-say="\${esc(t)}"></i>`;
  const got = extractAttrs(html, "x.html");
  assert.deepEqual(
    got.map((r) => [r.text, r.lang, r.source]),
    [
      ["Kite. Tree.", "en-US", "x.html:1"],
      ["Hola & adi&oacute;s", "es-US", "x.html:2"],
      ["Escucha", "es-US", "x.html:3"],
    ],
  );
});

test("slides: the deck's symbol strip is applied, as the deck's speakText does", () => {
  const got = extractAttrs(
    '<button data-speak="🎯 Goal: find the rate">',
    "deck-fixture/slides.html",
  );
  assert.equal(got[0].text, "Goal: find the rate");
  assert.equal(slideSpokenText("✓ done"), "done");
});

test("calls: literals collected; definitions skipped; runtime text listed with file:line", () => {
  const src = `function speak(text) { speechSynthesis.speak(u); }
speak("Sound check.");
speak(\`Hi \${name}\`);
speak(el.textContent);
  speak(text, opts = {}) {
speak(btn.getAttribute('data-say'));`;
  const { found, unresolved } = extractCalls(src, "a.js");
  assert.deepEqual(
    found.map((f) => f.text),
    ["Sound check."],
  );
  assert.deepEqual(
    unresolved.map((u) => u.source),
    ["a.js:3", "a.js:4"],
  );
});

test("classifyUnresolved: helpers, dispatchers and comments are not gaps", () => {
  assert.equal(classifyUnresolved("u);", "  speechSynthesis."), null);
  assert.equal(classifyUnresolved("btn.dataset.say)", ""), null);
  assert.equal(classifyUnresolved("x)", "  // "), null);
  assert.equal(classifyUnresolved("node.textContent)", "  "), "runtime");
});

test("content: field paths pluck arrays and object maps", () => {
  const doc = { pages: [{ en: "One." }, { en: "Two. Three." }], turns: { a: { en: "A" } } };
  assert.deepEqual(pluck(doc, "pages[].en"), ["One.", "Two. Three."]);
  assert.deepEqual(pluck(doc, "turns[].en"), ["A"]);
  const got = extractContent(
    ["c/b.json"],
    [{ glob: "c/*.json", fields: ["pages[].en"], transforms: ["sentences"] }],
    () => JSON.stringify(doc),
  );
  assert.deepEqual(
    got.map((g) => g.text),
    ["One.", "Two.", "Three."],
  );
});

test("manifest dedupes identical text across sources and reports totals", async () => {
  const clips = await buildManifest([
    { text: "Same  text.", lang: "en-US", source: "a:1" },
    { text: "Same text.", lang: "en", source: "b:2" },
    { text: "Otro.", lang: "es-US", source: "c:3" },
    { text: "🎯", lang: "en-US", source: "d:4" },
  ]);
  assert.equal(clips.length, 2);
  const same = clips.find((c) => c.text === "Same text.");
  assert.deepEqual(same.sources, ["a:1", "b:2"]);
  assert.deepEqual(Object.keys(same).sort(), [
    "engine",
    "key",
    "lang",
    "marks",
    "sources",
    "text",
    "tier",
    "voice",
  ]);
  const t = totals(clips);
  assert.equal(t.uniqueClips, 2);
  assert.equal(t.characters, "Same text.".length + "Otro.".length);
});

test("privacy and scope exclusions are on record", () => {
  for (const p of [
    "data/roster.json",
    "x/student-work/a.html",
    "grades.csv",
    "backup/x",
    "a/export/b",
    "teacher-tools/canvas-grades/index.html",
    "x/grades/term.json",
  ])
    assert.match(p, PRIVACY_EXCLUDE);
  // Grade-band folders are authored practice content, not grade records.
  for (const p of [
    "lp/practice/grades-2-3/speaking/a/index.html",
    "lp/practice/grades-6-8/x",
    "g/grades-k-1/y",
  ])
    assert.doesNotMatch(p, PRIVACY_EXCLUDE);
  assert.match("personal/first-grade-math/index.html", SCOPE_EXCLUDE);
  assert.doesNotMatch("deck-fixture/slides.html", SCOPE_EXCLUDE);
  assert.ok(decodeEntities("&#39;&#x41;") === "'A");
});

test("transforms mirror the speech code: blank, beforeColon, join, both", () => {
  assert.deepEqual(applyTransforms("I ___ it.", ["blank"]), ["I blank it."]);
  assert.deepEqual(applyTransforms("regla: una norma", ["beforeColon"]), ["regla"]);
  assert.deepEqual(applyTransforms(["A b.", "C d."], ["join"]), ["A b. C d."]);
  assert.deepEqual(applyTransforms(["A b.", "C d."], ["join", "both"]), [
    "A b. C d.",
    "A b.",
    "C d.",
  ]);
});

test("content sources that match nothing fail loudly", () => {
  assert.throws(
    () => extractContent([], [{ glob: "nope/*.json", fields: ["x"] }], () => "{}"),
    /matches no tracked file/,
  );
});

test("compact manifest: one clip per line, sources reduced to files", () => {
  const out = compactManifest({
    totals: { uniqueClips: 1 },
    unresolved: [],
    clips: [
      {
        key: "k",
        text: "T",
        lang: "en-US",
        voice: "Joanna",
        engine: "standard",
        tier: "core",
        sources: ["a.json#x", "a.json#y", "b.html:3"],
      },
    ],
  });
  const lines = out.trim().split("\n");
  assert.ok(lines.some((l) => l.startsWith('{"key":"k"')));
  assert.deepEqual(JSON.parse(out).clips[0].sources, ["a.json", "b.html"]);
});
