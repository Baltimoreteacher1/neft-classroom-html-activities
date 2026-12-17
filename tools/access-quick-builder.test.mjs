// Quick Builder: the list reader, the sharing rules, the link and file readers, and every game built from a set and
// run through that game's own engine.
import assert from "node:assert/strict";
import { test } from "node:test";
import { rng } from "../access-practice-lab/src/games/engine.js";
import mystery from "../access-practice-lab/src/games/mystery-word.js";
import jeopardy from "../access-practice-lab/src/games/word-jeopardy.js";
import search from "../access-practice-lab/src/games/word-search-adventure.js";
import {
  codeInHash,
  decodeSet,
  encodeSet,
  fileText,
  readFile,
} from "../access-practice-lab/src/quick-builder/codec.js";
import {
  GAMES,
  gameContent,
  gameFit,
  playBand,
  tilesContent,
} from "../access-practice-lab/src/quick-builder/content.js";
import { liveItemsFromSet } from "../access-practice-lab/src/quick-builder/live.js";
import { parseWordList } from "../access-practice-lab/src/quick-builder/parse.js";
import {
  blank,
  fold,
  LIMITS,
  publishSet,
  readSet,
  reviewDraft,
} from "../access-practice-lab/src/quick-builder/set.js";
import { rightFromStart } from "../access-practice-lab/src/quick-builder/tiles.js";

const SCIENCE = [
  ["habitat", "the place where an animal or plant lives", "A pond is a good habitat for a frog."],
  [
    "erosion",
    "the slow wearing away of rock or soil by wind or water",
    "Erosion made the river bank smaller.",
  ],
  ["predator", "an animal that hunts other animals for food", "The hawk is a predator."],
  [
    "orbit",
    "the path one object takes around another in space",
    "Earth makes one orbit each year.",
  ],
  ["shelter", "a safe place that covers and protects", "The fox found shelter under a log."],
  [
    "food chain",
    "the order in which living things eat each other",
    "Grass is the first part of a food chain.",
  ],
];
const draft = (rows, patch = {}) => ({
  title: "Week 14",
  band: "3-5",
  lang: "en",
  ...patch,
  words: rows.map(([w, d, x = ""]) => ({ w, d, x, ok: true })),
});
const set = publishSet(draft(SCIENCE));

test("the list reader takes every format the page names", () => {
  const cell = (raw) => parseWordList(raw).rows.map((r) => [r.w, r.d, r.x]);
  assert.deepEqual(cell("habitat\nerosion"), [
    ["habitat", "", ""],
    ["erosion", "", ""],
  ]);
  assert.deepEqual(cell("habitat - where an animal lives"), [
    ["habitat", "where an animal lives", ""],
  ]);
  assert.deepEqual(cell("habitat – where it lives"), [["habitat", "where it lives", ""]]);
  assert.deepEqual(cell("habitat: where it lives | A pond is a habitat."), [
    ["habitat", "where it lives", "A pond is a habitat."],
  ]);
  assert.deepEqual(cell("habitat | where it lives | A pond."), [
    ["habitat", "where it lives", "A pond."],
  ]);
  assert.deepEqual(cell("habitat\twhere it lives\tA pond."), [
    ["habitat", "where it lives", "A pond."],
  ]);
  assert.deepEqual(
    cell('word,definition,example\nhabitat,"where it lives, eats and sleeps","A ""good"" pond."'),
    [["habitat", "where it lives, eats and sleeps", 'A "good" pond.']],
  );
  assert.deepEqual(
    cell("1. habitat\n2) erosion\n• orbit").map((r) => r[0]),
    ["habitat", "erosion", "orbit"],
  );
  assert.deepEqual(
    cell("habitat, erosion, orbit").map((r) => r[0]),
    ["habitat", "erosion", "orbit"],
  );
  assert.deepEqual(cell("well-known - known by many people"), [
    ["well-known", "known by many people", ""],
  ]);
  assert.deepEqual(cell(" \n\n"), []);
});
test("a word that comes twice is kept once and named, and an overlong list says how much was cut", () => {
  const r = parseWordList("Orbit\norbit - a path");
  assert.deepEqual(r.rows, [{ w: "Orbit", d: "a path", x: "" }]);
  assert.deepEqual(r.repeated, ["orbit"]);
  assert.equal(parseWordList(Array.from({ length: 70 }, (_, i) => `word${i}`).join("\n")).cut, 10);
});

test("nothing is published while a definition is empty or not checked by the teacher", () => {
  const d = draft(SCIENCE);
  assert.ok(reviewDraft(d).ready);
  d.words[2].ok = false;
  assert.deepEqual(reviewDraft(d).rows[2], { confirm: true });
  assert.equal(publishSet(d), null);
  Object.assign(d.words[2], { d: "", ok: true });
  assert.equal(reviewDraft(d).rows[2].d, "empty");
  assert.equal(publishSet(d), null);
});
test("the review names each problem", () => {
  const code = (rows, i, f) => reviewDraft(draft([...SCIENCE, ...rows])).rows[6 + i][f];
  assert.equal(code([["Orbit", "again"]], 0, "w"), "twice");
  assert.equal(code([["a+b", "sum"]], 0, "w"), "letters");
  assert.equal(code([["x".repeat(31), "long"]], 0, "w"), "long");
  assert.equal(code([["moon", SCIENCE[0][1]]], 0, "d"), "twice");
  assert.equal(code([["moon", "moon"]], 0, "d"), "same");
  assert.equal(code([["moon", "see www.example.com now"]], 0, "d"), "unsafe");
  assert.equal(code([["moon", "write to a@b.co"]], 0, "d"), "unsafe");
  assert.equal(code([["shit", "a word"]], 0, "w"), "unsafe");
  assert.equal(
    code([["Civil War", "a war in the United States, 1861-1865"]], 0, "d"),
    undefined,
    "a date range is not a phone number",
  );
  assert.equal(reviewDraft(draft(SCIENCE.slice(0, 3))).count, "few");
  assert.equal(
    reviewDraft(
      draft(
        Array.from({ length: 31 }, (_, i) => [
          `w${"abcdefghijklmnopqrstuvwxyzabcde"[i]}${i}`,
          `meaning ${i}`,
        ]),
      ),
    ).count,
    "many",
  );
});

test("link and file round trips give the same set; anything else is refused", async () => {
  const code = await encodeSet(set);
  assert.deepEqual(await decodeSet(code), set);
  assert.equal(codeInHash(`#s=${code}`), code);
  assert.equal(codeInHash("#s=<b>"), "");
  assert.deepEqual(await readFile(new Blob([fileText(set)])), set);
  for (const bad of [
    "",
    "z",
    "zzzz",
    "p!!",
    `x${code.slice(1)}`,
    code.slice(0, -9),
    "z".repeat(30_000),
  ])
    assert.equal(await decodeSet(bad), null);
  for (const bad of ["{", "[]", '{"kind":"other"}', JSON.stringify({ ...set })])
    assert.equal(await readFile(new Blob([bad])), null);
  assert.equal(await readFile(new Blob(["x".repeat(LIMITS.chars * 4 + 1)])), null);
});
test("a plain code works where the browser has no CompressionStream", async () => {
  const keep = globalThis.CompressionStream;
  try {
    globalThis.CompressionStream = undefined;
    const code = await encodeSet(set);
    assert.equal(code[0], "p");
    assert.deepEqual(await decodeSet(code), set);
  } finally {
    globalThis.CompressionStream = keep;
  }
});
test("a small code cannot unpack into a huge text", async () => {
  const big = new Blob([new Uint8Array(40_000_000)])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(big).arrayBuffer()).slice(0, 12_000);
  assert.equal(await decodeSet(`z${Buffer.from(bytes).toString("base64url")}`), null);
});
test("the strict reader refuses wrong shapes, caps and controls, and copies only the known fields", () => {
  const bad = (patch) =>
    assert.equal(
      readSet({ ...structuredClone(set), ...patch }),
      null,
      JSON.stringify(patch).slice(0, 80),
    );
  bad({ v: 2 });
  bad({ band: "9-12" });
  bad({ lang: "fr" });
  bad({ title: "" });
  bad({ title: "x".repeat(61) });
  bad({ words: "x" });
  bad({ words: set.words.slice(0, 3) });
  bad({ words: Array(31).fill(set.words[0]) });
  bad({ words: [...set.words, null] });
  bad({ words: [...set.words, { w: "moon", d: "", x: "" }] });
  bad({ words: [...set.words, { w: "moon", d: "a‮b", x: "" }] });
  bad({ words: [...set.words, { w: "<b>", d: "bold", x: "" }] });
  bad({ words: [...set.words, { w: "moon", d: 5, x: "" }] });
  const extra = readSet({
    ...structuredClone(set),
    evil: 1,
    id: "other",
    words: set.words.map((r) => ({ ...r, html: "<i>" })),
  });
  assert.deepEqual(extra, set, "unknown fields are dropped and the id is worked out again");
});

const SETS = {
  science: set,
  older: publishSet(draft(SCIENCE, { band: "6-8" })),
  small: publishSet(
    draft(
      SCIENCE.slice(0, 4).map(([w, d]) => [w, d]),
      { band: "2-3" },
    ),
  ),
  spanish: publishSet(
    draft(
      [
        ["árbol", "planta grande con tronco", "El árbol da sombra."],
        ["niño", "persona de poca edad", "El niño lee."],
        ["montaña", "tierra muy alta", "Subimos la montaña."],
        ["canción", "música con palabras", "Cantamos una canción."],
        ["río", "agua que corre hacia el mar", "El río es largo."],
      ],
      { lang: "es" },
    ),
  ),
  nested: publishSet(
    draft([
      ["plan", "an idea of what to do"],
      ["plant", "a living thing that grows"],
      ["planet", "a large round object in space"],
      ["net", "a tool to catch fish"],
      ["ten", "one more than nine"],
    ]),
  ),
  large: publishSet(
    draft(
      Array.from({ length: 30 }, (_, i) => [
        `${"bcdfghjklmnprstvwz"[i % 18]}${"aeiou"[i % 5]}${"bdgklmnprt"[(i * 3) % 10]}${"aeiou"[(i + 2) % 5]}${"lmnrst"[i % 6]}${"aeiou"[(i + 1) % 5]}`,
        `meaning number ${i + 1}`,
        `I can say a sentence with word ${i + 1} here.`,
      ]),
    ),
  ),
};
const envOf = (game, s, seed = 1) => {
  const c = gameContent(game, s, {});
  return {
    content: c.bands[playBand(s)],
    rng: rng(seed),
    random: rng(seed),
    seed,
    band: playBand(s),
    support: "guided",
    count: (full) => full,
    use() {},
  };
};
test("the fixtures are all real sets", () => {
  for (const [name, s] of Object.entries(SETS)) assert.ok(s, name);
});
for (const [name, s] of Object.entries(SETS)) {
  test(`${name}: Word Jeopardy content is complete and never gives the answer away`, () => {
    const band = gameContent("word-jeopardy", s).bands[playBand(s)];
    assert.ok(
      band.categories.length >= 3 && band.categories.length <= 5,
      `${band.categories.length} columns`,
    );
    const rows = band.categories[0].clues.length;
    for (const cat of band.categories) {
      assert.equal(cat.clues.length, rows, "every column has the same rows");
      for (const q of [...cat.clues]) {
        const texts = q.choices.map((c) => c.en);
        assert.equal(new Set(texts).size, texts.length, `${q.id} has no repeated choice`);
        assert.ok(texts.length >= 3);
        if (["word", "gap", "count", "end"].some((k) => q.id.includes(`-${k}-`)))
          assert.ok(
            !new RegExp(`(?<!\\p{L})${texts[q.answer]}(?!\\p{L})`, "iu").test(q.clue.en),
            `${q.id} clue hides the word`,
          );
      }
    }
    assert.ok(band.final.choices.length >= 2 && band.final.why.choices.length >= 3);
  });
  test(`${name}: every game starts in its own engine`, () => {
    if (gameFit("mystery-word", s).ready) assert.ok(mystery.init(envOf("mystery-word", s)));
    if (gameFit("word-search-adventure", s).ready)
      for (let seed = 1; seed <= 40; seed += 1)
        assert.ok(search.init(envOf("word-search-adventure", s, seed)));
    assert.ok(jeopardy.init(envOf("word-jeopardy", s)));
    for (const r of tilesContent(s)) {
      assert.deepEqual([...r.words].sort(), [...r.answer].sort());
      assert.notEqual(r.words.join(" "), r.answer.join(" "));
    }
  });
  test(`${name}: every word is either in a game or named with a reason`, () => {
    for (const g of GAMES) {
      const f = gameFit(g, s);
      assert.equal(f.used.length + f.out.length, s.words.length);
      assert.ok(f.out.every((o) => o.why));
    }
  });
}
test("accents fold to the letter keyboard, ñ does not", () => {
  assert.equal(fold("canción"), "cancion");
  assert.equal(fold("niño"), "niño");
  const c = gameContent("mystery-word", SETS.spanish).bands["3-5"];
  assert.ok(c.words.some((w) => w.word === "CANCION" && w.show === "canción"));
  assert.deepEqual(gameFit("mystery-word", SETS.spanish).out, [
    { w: "niño", why: "letters" },
    { w: "montaña", why: "letters" },
  ]);
  assert.deepEqual(gameFit("word-search-adventure", set).out, [{ w: "food chain", why: "space" }]);
});
test("blanks cover each use and simple endings", () => {
  assert.equal(blank("Plants need sun. A plant grows.", "plant"), "___ need sun. A ___ grows.");
  assert.equal(blank("The planet", "plan"), "The planet");
});
test("live items: same set, same items; the answer is an option; no word leaks into its prompt", () => {
  const items = liveItemsFromSet(set);
  assert.deepEqual(items, liveItemsFromSet(structuredClone(set)));
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  for (const i of items) {
    for (const k of [
      "id",
      "kind",
      "prompt",
      "options",
      "answer",
      "why",
      "domain",
      "level",
      "band",
      "skill",
      "href",
    ])
      assert.ok(k in i);
    if (i.kind === "choice") {
      assert.ok(i.options.some((o) => o.id === i.answer));
      assert.equal(i.options.length, 4);
    } else assert.ok(!i.prompt.toLowerCase().includes(` ${i.answer.toLowerCase()} `));
  }
});
test("Word Tiles counts the right words from the start", () => {
  assert.equal(rightFromStart(["A", "c", "b"], ["A", "b", "c"]), 1);
  assert.equal(rightFromStart([], ["A"]), 0);
});
test("a full set passes Word Jeopardy's own content check", () => {
  const c = gameContent("word-jeopardy", set);
  const errors = jeopardy.validate({ bands: { "3-5": c.bands["3-5"], "6-8": c.bands["3-5"] } });
  assert.deepEqual(errors, []);
});
