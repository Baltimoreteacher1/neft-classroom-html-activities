#!/usr/bin/env node
// Learning Lab skill game: rules, words, sample questions, size and palette. No browser needed.
// The browser half is tools/verify-skill-game-browser.mjs.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  restoreDuel,
  restoreGameSession,
  restoreRun,
  saveGameSession,
  snapshotDuel,
  snapshotRun,
} from "../assets/math-studio/game-session.mjs";
import {
  cleanSave,
  createDuel,
  createRun,
  LEVELS,
  MODES,
  MOVES,
  recordRun,
  rng,
  SPECIALS,
  shuffle,
} from "../assets/math-studio/skill-game/run.mjs";
import {
  esc,
  mathHtml,
  minus,
  STRING_PAIRS,
  say,
  tr,
} from "../assets/math-studio/skill-game/strings.mjs";
import { THINGS, worldFor } from "../assets/math-studio/skill-game/worlds.mjs";
import { proves, value } from "./lib/math-facts.mjs";
import { LONG, SAMPLES } from "./verify-skill-game-browser.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "assets/math-studio/skill-game");
const seven = SAMPLES["7-4"].rounds;
const six = SAMPLES["6-1"].rounds;

const keyAt = (run) => run.current.opts.indexOf(0);
const missAt = (run) => run.current.opts.findIndex((opt, i) => opt > 0 && !run.tried.includes(i));

// ---- a clean run
{
  const run = createRun(seven, { seed: 5 });
  assert.deepEqual(
    run.order,
    [0, 1, 2, 3, 4, 5, 6, 7],
    "the first play keeps the easy-to-hard order",
  );
  for (let i = 0; i < 8; i += 1) {
    assert.equal(run.next(), false, "an unanswered question cannot be skipped");
    assert.deepEqual([...run.current.opts].sort(), [0, 1, 2, 3]);
    const out = run.answer(keyAt(run));
    assert.equal(out.correct, true);
    assert.equal(out.why, run.round.why);
    assert.equal(run.cleared, i + 1);
    assert.equal(run.answer(0), null, "a solved question takes no more answers");
    assert.equal(run.next(), i < 7);
  }
  assert.ok(run.done);
  assert.equal(run.stars(), 3);
  assert.equal(run.firstTry(), 8);
  assert.deepEqual(run.review(), []);
}

// ---- a miss: its own reason, another try at the same question, then exactly one return
{
  const run = createRun(seven, { seed: 9 });
  const before = [...run.current.opts];
  const place = missAt(run);
  const out = run.answer(place);
  assert.equal(out.correct, false);
  assert.equal(
    out.why,
    seven[0].wrong[before[place] - 1].why,
    "the reason belongs to the picked answer",
  );
  assert.equal(run.pos, 0, "a miss stays on the question");
  assert.deepEqual(run.current.opts, before, "answers do not move between tries");
  assert.equal(run.answer(place), null, "the same wrong answer cannot be picked twice");
  run.answer(missAt(run));
  assert.equal(run.queue.length, 9, "two misses still bring the question back once");
  const at = run.queue.findIndex((q) => q.again);
  assert.equal(at, 4, "it returns a few questions later");
  assert.notEqual(
    run.queue[at].opts.indexOf(0),
    before.indexOf(0),
    "its right answer sits somewhere new",
  );
  let left = 20;
  do {
    run.answer(keyAt(run));
  } while (run.next() && (left -= 1));
  assert.ok(run.done);
  assert.equal(run.results[0].misses, 2);
  assert.equal(run.results[0].back, true);
  assert.deepEqual(run.review(), [0]);
  assert.equal(run.stars(), 3, "one fixed question still earns three stars");
}

// ---- always wrong first: the run still ends, and the lowest result is one star
{
  const run = createRun(seven, { seed: 3 });
  let steps = 0;
  do {
    run.answer(missAt(run));
    run.answer(keyAt(run));
    steps += 1;
  } while (run.next() && steps < 50);
  assert.equal(steps, 16, "each question returns once and only once");
  assert.equal(run.stars(), 1);
  assert.equal(run.review().length, 8);
}

// ---- seeded order, positions and replays
{
  const shape = (seed, previous) => JSON.stringify(createRun(seven, { seed, previous }).queue);
  assert.equal(shape(42), shape(42), "one seed gives one run");
  assert.notEqual(shape(42), shape(43));
  const first = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let seed = 1; seed <= 200; seed += 1) {
    const run = createRun(seven, { seed, previous: first });
    assert.notDeepEqual(run.order, first, "a replay has a new order");
    assert.deepEqual([...run.order].sort(), first);
    assert.ok(
      run.order.slice(0, 4).every((i) => i < 4),
      "easier questions still come first",
    );
    const slots = [0, 0, 0, 0];
    run.queue.forEach((q) => {
      slots[q.opts.indexOf(0)] += 1;
    });
    assert.deepEqual(slots, [2, 2, 2, 2], "the right answer uses every position equally");
  }
  assert.deepEqual(shuffle([1, 2, 3], rng(1)).sort(), [1, 2, 3]);
}

// ---- a paused game resumes with its exact question order, choices and missed answers
{
  const original = createRun(seven, { seed: 18 });
  original.answer(missAt(original));
  const saved = snapshotRun(original);
  const resumed = restoreRun(seven, saved, 999);
  assert.deepEqual(
    snapshotRun(resumed),
    saved,
    "a checkpoint restores the same question and tried answers",
  );
  assert.equal(resumed.answer(keyAt(resumed)).correct, true);
  assert.equal(resumed.results[0].misses, 1);
  assert.ok(resumed.next());

  const session = saveGameSession({
    level: "regular",
    mode: "flight",
    seed: 18,
    phase: "card",
    move: "steady",
    removed: -1,
    clock: 12,
    lights: 0,
    grand: false,
    speedRun: false,
    run: original,
    duel: null,
    card: { place: original.tried[0], hit: 0, back: 0, shielded: false },
  });
  assert.equal(restoreGameSession(session, "regular", seven)?.phase, "card");
  assert.equal(
    restoreGameSession(session, "challenge", seven),
    null,
    "a checkpoint cannot cross levels",
  );

  const solved = createRun(seven, { seed: 7 });
  solved.answer(keyAt(solved));
  const solvedAgain = restoreRun(seven, snapshotRun(solved), 1);
  assert.equal(solvedAgain.solved, true, "a checkpoint after answering restores the feedback step");
  assert.ok(solvedAgain.next());

  assert.equal(restoreRun(seven, { pos: 200 }, 23), null, "invalid checkpoints are refused");
}

// ---- short sets (the Learning Lab uses five when time is short) and fewer choices
for (const n of [1, 2, 3, 5]) {
  const run = createRun(seven.slice(0, n), { seed: 4, previous: [...Array(n).keys()] });
  let steps = 0;
  do {
    run.answer(keyAt(run));
    steps += 1;
  } while (run.next());
  assert.equal(steps, n);
  assert.equal(run.stars(), 3);
}
{
  const run = createRun([{ ...seven[0], wrong: seven[0].wrong.slice(0, 2) }], { seed: 2 });
  assert.equal(run.current.opts.length, 3);
}

// ---- reveal never removes the right answer, and never leaves only the right answer
for (let seed = 1; seed < 60; seed += 1) {
  const run = createRun(seven, { seed });
  assert.ok(run.current.opts[run.hint()] > 0);
  run.answer(missAt(run));
  run.answer(missAt(run));
  assert.equal(run.hint(), -1);
}

// ---- the duel: every mix of moves and misses ends on the last question, never before it
for (const total of [5, 8]) {
  for (let seed = 1; seed <= 300; seed += 1) {
    const rand = rng(seed);
    const duel = createDuel(total);
    assert.equal(duel.power, duel.full);
    for (let i = 0; i < total; i += 1) {
      const last = i === total - 1;
      const move = rand() < 0.5 ? "charge" : "steady";
      if (duel.special && rand() < 0.5) assert.ok(SPECIALS.includes(duel.use()));
      let first = true;
      while (rand() < 0.3) {
        const { from, to, shielded } = duel.resolve({ correct: false, first, last }, move);
        assert.ok(to >= from && to <= duel.full && to - from <= MOVES[move].miss);
        if (shielded) assert.equal(to, from);
        first = false;
      }
      const { from, to } = duel.resolve({ correct: true, first, last }, move);
      assert.ok(to < from || from === 1, "a right answer always takes power");
      assert.equal(to === 0, last, "the rival runs out on the last question only");
      if (duel.choose) assert.ok(duel.pick(SPECIALS[Math.floor(rand() * 3)]));
    }
  }
}

// ---- a duel checkpoint keeps the power meter and earned special
{
  const duel = createDuel(8);
  duel.resolve({ correct: true, first: true, last: false }, "steady");
  duel.resolve({ correct: true, first: true, last: false }, "steady");
  assert.equal(duel.choose, true);
  duel.pick("shield");
  const resumed = restoreDuel(8, snapshotDuel(duel));
  assert.deepEqual(snapshotDuel(resumed), snapshotDuel(duel));
  assert.equal(resumed.use(), "shield");
  assert.equal(
    restoreDuel(8, { ...snapshotDuel(duel), power: 99 }),
    null,
    "invalid duel state is refused",
  );
}
{
  const duel = createDuel(8);
  assert.equal(duel.full, 20);
  assert.equal(createDuel(5).full, 13);
  const hit = (first = true) => duel.resolve({ correct: true, first, last: false }, "steady");
  hit();
  duel.resolve({ correct: false, first: true, last: false }, "steady");
  assert.equal(duel.meter, 1, "a miss never lowers the special meter");
  hit(false);
  hit();
  assert.ok(duel.choose);
  assert.equal(duel.pick("nope"), false);
  assert.ok(duel.pick("double"));
  assert.equal(duel.use(), "double");
  const { from, to } = duel.resolve({ correct: true, first: true, last: false }, "charge");
  assert.equal(from - to, 4);
}

// ---- saved data survives junk, keeps the best and holds nothing personal
{
  const empty = { v: 1, plays: 0, best: { regular: {}, challenge: {} }, time: {} };
  for (const junk of [
    null,
    undefined,
    7,
    "x",
    [],
    {},
    { best: 3, time: "a", plays: -2 },
    { best: { regular: { flight: 9 } }, time: { regular: NaN } },
  ]) {
    assert.deepEqual(cleanSave(junk), empty);
  }
  let save = recordRun(null, { level: "regular", mode: "flight", stars: 3, time: 84.4 });
  save = recordRun(save, { level: "regular", mode: "flight", stars: 1, time: 99 });
  save = recordRun(save, { level: "challenge", mode: "duel", stars: 2, time: 0 });
  assert.deepEqual(save, {
    v: 1,
    plays: 3,
    best: { regular: { flight: 3 }, challenge: { duel: 2 } },
    time: { regular: 84 },
  });
  assert.deepEqual(cleanSave(JSON.parse(JSON.stringify(save))), save);
  assert.deepEqual(LEVELS, ["regular", "challenge"]);
}

// ---- words
for (const [key, pair] of Object.entries(STRING_PAIRS)) {
  assert.equal(pair.length, 2, key);
  pair.forEach((text) => {
    assert.ok(text.trim(), `${key} has both languages`);
    assert.doesNotMatch(text, /[—–]/, `${key} has no long dash`);
  });
  const slots = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  assert.equal(slots(pair[0]), slots(pair[1]), `${key} fills the same blanks in both languages`);
}
for (const name of [...MODES, ...SPECIALS, ...Object.keys(MOVES)]) {
  assert.ok(STRING_PAIRS[name] && STRING_PAIRS[`${name}How`], `${name} has a name and a how-to`);
}
{
  const source = ["index.mjs", "view.mjs"]
    .map((f) => readFileSync(join(DIR, f), "utf8"))
    .join("\n");
  for (const [, key] of source.matchAll(/\bT\("(\w+)"/g))
    assert.ok(STRING_PAIRS[key], `string "${key}" exists`);
}
assert.equal(tr("es", "progress", { n: 2, t: 9 }), "Pregunta 2 de 9");
assert.equal(minus("-7 < -5, 3 - 4 and x-axis"), "−7 < −5, 3 - 4 and x-axis");
assert.equal(esc('<b a="1">'), "&lt;b a=&quot;1&quot;&gt;");
assert.ok(
  !mathHtml("<img src=x onerror=alert(1)>").includes("<img"),
  "lesson text cannot add markup",
);
assert.match(mathHtml("1 1/2"), /^1 <span class="hw-frac/);
assert.match(mathHtml("How many 1/4s"), /hw-frac-den">4<\/span><\/span>s$/, "1/4s stacks too");
assert.doesNotMatch(mathHtml("3/4/2026 and 5/x"), /hw-frac/);
assert.equal(say({ a: "Leo" }, "a", "es"), "Leo", "Spanish falls back when it is the same");

// ---- worlds
for (const unit of [2, 3, 4, 5, 6, 7, 8, 9]) {
  const world = worldFor(unit);
  assert.ok(
    world.craft && world.rival.name && THINGS[world.build]?.length === 2,
    `unit ${unit} has a full world`,
  );
}
assert.equal(
  new Set([2, 3, 4, 5, 6, 7, 8, 9].map((u) => worldFor(u).build)).size,
  8,
  "eight different builds",
);
assert.ok(worldFor(99).craft, "an unknown unit still gets a world");

// ---- sample questions: shape, then the mathematics
const FACTS = {
  "7-4": [
    ["-2 > -6", "-2 > -9"],
    ["-7 < -3"],
    ["-8 < -4", "-1 > -4", "0 > -4"],
    ["-5 < -1", "-1 < 3"],
    ["-10 > -12", "-15 < -12"],
    ["-6 < -4", "-4 < -2", "-7 < -6", "-1 > -2"],
    ["2 > 0", "0 > -3", "-3 > -8"],
    ["-14 < -11", "-11 < -9"],
  ],
  "6-1": [
    ["(3/4)/(1/4) = 3"],
    ["(1/2)/(1/8) = 4"],
    ["(2/3)/(4/5) = (2/3)*(5/4)"],
    ["(3/5)/(2/5) = 1+1/2"],
    ["(5/6)/(1/12) = 10"],
    ["4/(2/3) = 6"],
    ["(7/8)/(1/4) = 3+1/2"],
    ["(9/10)/(3/10) = 3"],
  ],
};
for (const [lesson, { rounds }] of Object.entries(SAMPLES)) {
  assert.equal(rounds.length, 8);
  FACTS[lesson].forEach((list, i) =>
    list.forEach((f) => assert.equal(proves(f), null, `${lesson} ${i + 1}: ${f}`)),
  );
}
for (const round of [...seven, ...six, ...LONG]) {
  assert.equal(round.wrong.length, 3, round.id);
  assert.ok(round.q.length <= 90, `${round.id}: question fits`);
  for (const lang of ["en", "es"]) {
    const all = [say(round, "a", lang), ...round.wrong.map((w) => say(w, "t", lang))];
    assert.equal(new Set(all).size, 4, `${round.id}: four different answers`);
    all.forEach((t) => assert.ok(t.length <= 22, `${round.id}: "${t}" fits its button`));
    assert.ok(
      say(round, "why", lang) && round.wrong.every((w) => say(w, "why", lang)),
      `${round.id}: every answer has a reason`,
    );
  }
}
// Numeric answers: the wrong ones are really different in value.
{
  const num = (t) => {
    const m = /^(\d+) (\d+\/\d+)$/.exec(t);
    return m ? value(`${m[1]}+${m[2]}`) : /^[\d/]+$/.test(t) ? value(t) : null;
  };
  for (const round of six) {
    const key = num(round.a);
    if (key !== null)
      round.wrong.forEach((w) => assert.notEqual(num(w.t), key, `${round.id}: ${w.t}`));
  }
}

// ---- every real lesson set in the repo plays to the end
let lessons = 0;
const plus = join(ROOT, "data/math-studio/plus");
if (existsSync(plus)) {
  for (const file of readdirSync(plus).filter((f) => f.endsWith(".json"))) {
    const game = JSON.parse(readFileSync(join(plus, file), "utf8")).game;
    for (const level of LEVELS) {
      const rounds = game?.[level];
      if (!rounds?.length) continue;
      lessons += 1;
      const run = createRun(rounds, { seed: 11 });
      let steps = 0;
      do {
        run.answer(missAt(run));
        run.answer(keyAt(run));
        steps += 1;
      } while (run.next() && steps < 99);
      assert.equal(steps, rounds.length * 2, `${file} ${level}`);
    }
  }
}

// ---- size, shape and palette of the source
let bytes = 0;
for (const file of readdirSync(DIR)) {
  const source = readFileSync(join(DIR, file), "utf8");
  bytes += statSync(join(DIR, file)).size;
  assert.ok(source.split("\n").length < 500, `${file} is under 500 lines`);
  assert.doesNotMatch(source, /—/, `${file} has no em dash`);
  assert.ok(!/purple|violet|magenta|indigo|https?:\/\//i.test(source), file);
  assert.doesNotMatch(
    source,
    /\beval\(|new Function|localStorage|\bfetch\(/,
    `${file} stays self-contained`,
  );
  for (const [, hex] of source.matchAll(/#([0-9a-f]{6})(?:[0-9a-f]{2})?\b/gi)) {
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const top = Math.max(r, g, b);
    const span = top - Math.min(r, g, b);
    if (span < 20) continue;
    const hue =
      ((top === r ? (g - b) / span : top === g ? 2 + (b - r) / span : 4 + (r - g) / span) * 60 +
        360) %
      360;
    assert.ok(hue < 225 || hue > 345, `${file}: #${hex} is not purple`);
  }
}
// The local checkpoint and resume card add a small game-state adapter; keep the complete game below 122 KB.
assert.ok(bytes < 122_000, `the game is ${bytes} bytes; the budget is 122,000`);

console.log(`skill-game: rules, words, samples and ${lessons} lesson sets pass; ${bytes} bytes`);
