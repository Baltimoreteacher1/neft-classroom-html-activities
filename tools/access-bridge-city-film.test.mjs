// Bridge City class film and print kit: the pure rules (timeline, caption timing, line choice, copy pairs).
//   node --test tools/access-bridge-city-film.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildTimeline,
  chooseLines,
  cuesFor,
  FADE_MS,
  FILM_MS,
  frameAt,
  MAX_LINES,
  sentences,
  wrapText,
} from "../access-practice-lab/src/bridge-city/film-model.js";
import { CAST } from "../access-practice-lab/src/bridge-city/names.js";

const dir = new URL("../access-practice-lab/content/city/", import.meta.url);
const kit = JSON.parse(readFileSync(new URL("kit.json", dir), "utf8"));
const calendar = JSON.parse(readFileSync(new URL("calendar.json", dir), "utf8"));
const district = (domain) => ({
  domain,
  name: [`${domain} district`, `Distrito ${domain}`],
  title: [`T ${domain}`, `Tí ${domain}`],
  sum: [`Sum ${domain}.`, `Res ${domain}.`],
  panel: {
    at: "bridge",
    time: "day",
    cast: [["tilo", "stand"]],
    props: [],
    alt: ["a", "b"],
    t: ["x", "y"],
  },
});
const make = (lines, over = {}) =>
  buildTimeline({
    band: "4-5",
    season: 1,
    seasonName: calendar.seasons[0].name,
    stageName: calendar.seasons[0].stage,
    districts: ["Writing", "Listening", "Reading", "Speaking"].map(district),
    lines: lines.map((text) => ({ text })),
    example: false,
    stones: 0,
    copy: kit.film.copy,
    ...over,
  });

test("the film is exactly 90 seconds for 0 to 4 sentences, scenes tile with no gap", () => {
  for (let n = 0; n <= 6; n++) {
    const tl = make(Array.from({ length: n }, (_, i) => `Line ${i}.`));
    assert.equal(tl.total, FILM_MS, `${n} lines`);
    assert.equal(tl.scenes[0].start, 0);
    assert.equal(tl.scenes.at(-1).end, FILM_MS);
    tl.scenes.forEach((s, i) => {
      assert.ok(s.end > s.start);
      if (i) assert.equal(s.start, tl.scenes[i - 1].end);
    });
    assert.equal(tl.scenes.filter((s) => s.kind === "line").length, Math.min(n, MAX_LINES));
  }
});

test("districts come out in the order Listening, Reading, Speaking, Writing and every scene has captions", () => {
  const tl = make(["I cut the rope."]);
  assert.deepEqual(
    tl.scenes.filter((s) => s.kind === "district").map((s) => s.domain),
    ["Listening", "Reading", "Speaking", "Writing"],
  );
  for (const s of tl.scenes) assert.ok(s.cues.length, `${s.kind} has captions`);
});

test("captions tile each scene exactly, never overlap, and stay on screen long enough to read", () => {
  const tl = make(["First, the storm came. Then the bridge broke.", "We fixed the sign."]);
  for (const s of tl.scenes) {
    assert.equal(s.cues[0].start, s.start);
    assert.equal(s.cues.at(-1).end, s.end);
    s.cues.forEach((c, i) => {
      if (i) assert.equal(c.start, s.cues[i - 1].end);
      assert.ok(
        c.end - c.start >= Math.min(1800, (s.end - s.start) / s.cues.length) - 1,
        `${s.kind} cue ${i} is ${c.end - c.start} ms`,
      );
    });
  }
});

test("cuesFor gives longer text more time and handles empty input", () => {
  assert.deepEqual(cuesFor([], 0, 1000), []);
  const [a, b] = cuesFor(
    [
      { en: "Hi", es: "Hola" },
      {
        en: "A much longer sentence that takes more time to read aloud.",
        es: "Una oración mucho más larga que toma más tiempo leer.",
      },
    ],
    1000,
    11000,
  );
  assert.ok(b.end - b.start > a.end - a.start);
  assert.equal(a.start, 1000);
  assert.equal(b.end, 11000);
});

test("frameAt picks the right scene, art step, cue and fade", () => {
  const tl = make(["One."]);
  assert.equal(frameAt(tl, 0).scene.kind, "title");
  assert.equal(frameAt(tl, 0).fade, 1);
  const bridge2 = tl.scenes[2];
  assert.equal(bridge2.art.length, 6);
  assert.equal(frameAt(tl, bridge2.start).step, 0);
  assert.equal(frameAt(tl, bridge2.end - 1).step, 5);
  assert.equal(frameAt(tl, bridge2.start + 100).fade < 1, true);
  assert.equal(frameAt(tl, bridge2.start + FADE_MS).fade, 1);
  assert.equal(frameAt(tl, FILM_MS + 5000).scene.kind, "close");
  assert.equal(frameAt(tl, -10).scene.kind, "title");
  for (let t = 0; t < FILM_MS; t += 777) assert.ok(frameAt(tl, t).cue, `a caption at ${t} ms`);
});

test("the bridge goes from the start of the season to its end stage", () => {
  for (const season of [1, 2, 3]) {
    const c = calendar.seasons[season - 1];
    const tl = make([], { season, seasonName: c.name, stageName: c.stage });
    const bridge = tl.scenes.filter((s) => s.kind === "bridge");
    assert.equal(bridge[0].art[0].stage, season - 1);
    assert.equal(bridge.at(-1).art[0].stage, season);
    assert.equal(bridge.at(-1).cues[0].en, c.stage[0]);
  }
});

test("only real counts are spoken: the stone count shows when the class counted stones", () => {
  assert.equal(make([]).scenes.at(-1).cues[0].en, kit.film.copy.close[0]);
  assert.equal(make([], { stones: 37 }).scenes.at(-1).cues[0].en, "Our class laid 37 stones.");
  assert.match(make([], { stones: 37 }).scenes.at(-1).cues[0].es, /37/);
});

test("example sentences are labelled as examples, a class's own are not", () => {
  assert.equal(
    make(["A."], { example: true }).scenes.find((s) => s.kind === "line").cues[0].en,
    kit.film.copy.exampleLead[0],
  );
  assert.equal(
    make(["A."]).scenes.find((s) => s.kind === "line").cues[0].en,
    kit.film.copy.lineLead[0],
  );
  const q = make(["A."]).scenes.find((s) => s.kind === "line").cues[1];
  assert.equal(q.quote, true);
  assert.equal(q.en, "A.");
});

test("chooseLines prefers the class's chosen sentences, then examples, and caps at four", () => {
  assert.deepEqual(chooseLines({ shown: ["a", " b "], examples: ["x"] }), {
    example: false,
    lines: [{ text: "a" }, { text: "b" }],
  });
  assert.deepEqual(chooseLines({ shown: [], examples: ["x", "y"] }).example, true);
  assert.equal(chooseLines({ shown: ["1", "2", "3", "4", "5", "6"] }).lines.length, MAX_LINES);
  assert.deepEqual(
    chooseLines({ shown: ["a", "b", "c"], picked: [2, 0] }).lines.map((l) => l.text),
    ["a", "c"],
  );
  assert.deepEqual(chooseLines({ shown: ["", "  "], examples: ["x"] }).lines, [{ text: "x" }]);
});

test("wrapText and sentences", () => {
  const m = (s) => s.length * 10;
  assert.deepEqual(wrapText("aa bb cc dd", 55, m), ["aa bb", "cc dd"]);
  assert.deepEqual(wrapText("supercalifragilistic", 50, m), ["supercalifragilistic"]);
  assert.deepEqual(wrapText("", 50, m), []);
  assert.deepEqual(sentences("One. Two? Three!"), ["One.", "Two?", "Three!"]);
});

test("kit.json: every line is a complete English and Spanish pair, every person has a card", () => {
  const pairs = [];
  (function walk(o, path) {
    if (Array.isArray(o) && o.length === 2 && o.every((x) => typeof x === "string"))
      return pairs.push([path, o]);
    if (o && typeof o === "object")
      for (const [k, v] of Object.entries(o)) if (!k.startsWith("$")) walk(v, `${path}.${k}`);
  })(kit, "kit");
  assert.ok(pairs.length > 60);
  for (const [path, [en, es]] of pairs) {
    assert.ok(en.trim() && es.trim(), `${path} has both languages`);
    if (en.includes(" ")) assert.notEqual(en, es, `${path} is not copied across`);
    assert.ok(!/purple|violet|indigo/i.test(en + es));
    assert.equal(/\{n\}/.test(en), /\{n\}/.test(es), `${path} keeps its placeholder in both`);
    assert.equal(
      (en.match(/_{3,}/g) || []).length,
      (es.match(/_{3,}/g) || []).length,
      `${path} keeps the same blanks`,
    );
    assert.ok(!/[¿¡]/.test(en), `${path}: Spanish marks in the English`);
  }
  assert.deepEqual(Object.keys(kit.cards.people).sort(), [...CAST].sort());
  assert.equal(
    kit.night.agenda.items.reduce((n, a) => n + a.min, 0),
    45,
  );
  assert.equal(kit.bridge.stage.length, 4);
});

test("kit copy makes no promises about results and uses no pressure words", () => {
  const text = JSON.stringify(kit).toLowerCase();
  for (const bad of [
    "will improve",
    "guarantee",
    "score",
    "streak",
    "leaderboard",
    "hurry",
    "countdown",
    "proficien",
  ])
    assert.ok(!text.includes(bad), bad);
});
