// The engagement layer: tokens, feedback, fox, shell markup (access-practice-lab/src/engage/).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { countInARow, EVENTS, foxLine } from "../access-practice-lab/src/engage/feedback.js";
import { foxSVG, POSES } from "../access-practice-lab/src/engage/fox.js";
import { resultHTML, startHTML, toolbarHTML } from "../access-practice-lab/src/engage/shell.js";
import { soundOn } from "../access-practice-lab/src/engage/sound.js";
import { cssVars, TOKENS } from "../access-practice-lab/src/engage/tokens.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { rawText } from "../access-practice-lab/src/util.js";

const en = makeI18n("en");
const es = makeI18n("es");
const css = readFileSync(new URL("../access-practice-lab/engage.css", import.meta.url), "utf8");

const lum = (hex) => {
  const c = [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("every text pair in the tokens is 4.5:1 or better", () => {
  const c = TOKENS.color;
  for (const [fg, bg] of [
    [c.right, c.rightSoft],
    [c.hint, c.hintSoft],
    [c.play, c.playSoft],
    [c.paper, c.play],
    [c.ink, c.rightSoft],
    [c.ink, c.hintSoft],
    [c.stageInk, c.stage],
    [c.paper, c.hint],
    ...c.team.map((t) => [c.paper, t]),
  ])
    assert.ok(ratio(fg, bg) >= 4.5, `${fg} on ${bg} is ${ratio(fg, bg).toFixed(2)}`);
});

test("engage.css uses only tokens that exist, and no red for a miss", () => {
  const known = new Set(cssVars().map(([name]) => name));
  for (const [name] of css.matchAll(/--eg-[a-z0-9-]+/g))
    assert.ok(known.has(name), `${name} is not a token`);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /--wrong|\bred\b/);
});

test("every event has a fox line in both languages, and a miss never says wrong", () => {
  for (const type of EVENTS) {
    assert.ok(foxLine(type, en, { streak: 3 }));
    assert.notEqual(foxLine(type, en, { streak: 3 }), foxLine(type, es, { streak: 3 }));
  }
  assert.doesNotMatch(
    foxLine("incorrect", en) + foxLine("incorrect", es),
    /wrong|incorrect|mal\b/i,
  );
  assert.equal(foxLine("streak", en, { streak: 4 }), "4 in a row!");
});

test("every event has a sound, and sound starts off", () => {
  for (const type of [...EVENTS, "stamp", "tile"]) assert.ok(TOKENS.sound[type]?.length, type);
  assert.equal(soundOn(), false);
});

test("the fox draws each pose and is hidden from assistive technology", () => {
  const seen = new Set(POSES.map((pose) => foxSVG(pose)));
  assert.equal(seen.size, POSES.length);
  for (const svg of seen) assert.match(svg, /aria-hidden="true"/);
});

test("in a row: three first-try answers celebrate, the same item cannot add, a miss restarts without a message", () => {
  const box = new Map();
  globalThis.sessionStorage = {
    getItem: (k) => box.get(k) ?? null,
    setItem: (k, v) => box.set(k, v),
  };
  try {
    assert.equal(countInARow("a", true), 0);
    assert.equal(countInARow("a", true), 0);
    assert.equal(countInARow("b", true), 0);
    assert.equal(countInARow("c", true), 3);
    assert.equal(countInARow("d", false), 0);
    assert.equal(countInARow("e", true), 0);
  } finally {
    delete globalThis.sessionStorage;
  }
});

test("the first screen has one start action that fits the skill and the step", () => {
  const at = (extra) =>
    rawText(
      startHTML(en, {
        id: "x",
        domain: "Reading",
        listening: false,
        step: "start",
        nextHref: "/n",
        nextLabel: "Next activity",
        ...extra,
      }),
    );
  assert.match(at({}), /data-eg-go="source"[\s\S]*Start reading/);
  assert.match(at({ domain: "Listening", listening: true }), /data-listen="x"/);
  assert.match(at({ domain: "Writing" }), /data-eg-go="answer"[\s\S]*Start writing/);
  assert.match(at({ step: "next" }), /href="\/n"/);
  for (const step of ["start", "answer", "next"])
    assert.equal(at({ step }).match(/class="eg-start"/g).length, 1);
});

test("the level stays visible on the folded row; the passport link shows only when done", () => {
  assert.match(
    rawText(toolbarHTML(en, { body: "", levelName: "Core", open: false })),
    /<summary>[\s\S]*Core[\s\S]*<\/summary>/,
  );
  assert.equal(resultHTML(en, { result: null }), "");
  assert.doesNotMatch(
    rawText(resultHTML(en, { result: { ok: false, part: true }, done: false, passportHref: "/p" })),
    /href/,
  );
  assert.match(
    rawText(resultHTML(es, { result: { ok: true }, done: true, passportHref: "/p" })),
    /Sellado en Mi Pasaporte/,
  );
});
