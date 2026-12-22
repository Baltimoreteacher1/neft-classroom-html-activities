// Expression Factory — every order over many seeds and deals, mathematics
// recomputed here by an independent evaluator; the rules played through;
// shortcuts measured; layouts checked for overlap at the supported sizes.
import assert from "node:assert/strict";
import { KEYPAD, sceneLayout } from "../../math/games/universe/games/expression-factory/layout.js";
import {
  createWorld,
  FAMILIES,
  LEVELS,
  lessonOf,
  makeOrder,
  platesOf,
} from "../../math/games/universe/games/expression-factory/levels.js";
import {
  machineText,
  parseExpr,
  readMachine,
  write,
} from "../../math/games/universe/games/expression-factory/math.js";
import { judge, refuse, rules } from "../../math/games/universe/games/expression-factory/rules.js";
import { STRINGS } from "../../math/games/universe/games/expression-factory/strings.js";
import { CHROME } from "../../math/games/universe/runtime/chrome.js";
import { stageLayout } from "../../math/games/universe/runtime/layout.js";
import { IN, Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

/** The independent evaluator: JavaScript's own arithmetic on the written text. */
function js(text, letter, x) {
  const s = text
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(new RegExp(`(\\d|\\))\\s*(?=${letter}|\\()`, "g"), "$1*")
    .replace(new RegExp(letter, "g"), `(${x})`);
  return Function(`return ${s}`)();
}
/** What a chain of machines does, by the same independent road. */
const chain = (line, x) =>
  line.reduce((v, m) => js(`${v} ${m.op[0]} ${m.op.length > 1 ? x : m.k}`, "§", 0), x);
const typed = (m, letter) => machineText(m, letter).replaceAll(" ", "");
const right = (o) =>
  platesOf(o).map((p) => {
    if (p.type === "fixed") return "";
    if (p.type === "machine") return typed(o.alt[p.slot], o.letter);
    if (p.id === "predict") return String(o.predicted);
    if (p.id === "value") return String(o.value);
    return o.ans;
  });

// Strings: same keys in both languages, and only the prediction verdicts replace a shell string.
assert.deepEqual(
  Object.keys(STRINGS.en)
    .filter((k) => k in CHROME.en)
    .sort(),
  ["predictHeld", "predictOff"],
);
assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
for (const lang of ["en", "es"])
  for (const [k, s] of Object.entries(STRINGS[lang])) {
    assert.ok(
      s.split(/[.!?](?:\s|$)/).filter(Boolean).length <= 2,
      `${lang}.${k} is longer than two sentences`,
    );
  }

assert.deepEqual(
  LEVELS.map((l) => l.id),
  ["word-crates", "assembly-line", "twin-lines", "streamline"],
);
assert.equal(lessonOf(LEVELS[2], "6-8"), "6-8");
assert.equal(lessonOf(LEVELS[3], "6-15"), "6-15");
assert.equal(lessonOf(LEVELS[0], "6-8"), "6-5");

// Every choice of every family is true and solvable.
for (const [key, f] of Object.entries(FAMILIES)) {
  assert.ok(f.pick.length >= 2, key);
  for (const choice of f.pick) {
    const o = { key, ...f.make(choice) };
    if (o.predict !== undefined) o.predicted = chain(o.target, o.predict);
    const v = right(o);
    assert.equal(refuse(o, v), null, `${key} ${choice}: ${v}`);
    const r = judge(o, v);
    assert.ok(r.ok, `${key} ${choice}: the right stamp is refused (${v})`);
    for (const row of r.rows) assert.equal(row.got, row.want, `${key} ${choice}`);
    if (o.kind === "words") {
      for (const x of o.xs) {
        const n = js(o.ans, o.letter, x);
        assert.ok(Number.isInteger(n) && n >= 0, `${key} ${choice}: crate ${x} weighs ${n}`);
      }
    }
    if (o.kind === "evaluate") assert.equal(js(o.ans, o.letter, o.n), o.value, `${key} ${choice}`);
    if (o.target) {
      for (const x of [...o.xs, 0, 11, 40])
        assert.equal(chain(o.alt, x), chain(o.target, x), `${key} ${choice}`);
      for (const x of o.xs) assert.ok(chain(o.target, x) >= 0, `${key} ${choice}: negative crate`);
      assert.equal(
        js(write(o.target), "x", 7),
        chain(o.target, 7),
        `${key}: written form ${write(o.target)}`,
      );
    }
  }
}

// Over many seeds: a new deal is always new numbers.
for (let seed = 1; seed <= 300; seed++)
  LEVELS.forEach((level, l) =>
    level.orders.forEach((_, at) => {
      let last = "";
      for (let deal = 0; deal < 6; deal++) {
        const o = makeOrder(l, at, seed, deal);
        const id = JSON.stringify({ ...o, deal: 0 });
        assert.notEqual(id, last, `${level.id} ${at} seed ${seed} deal ${deal} repeats`);
        last = id;
      }
    }),
  );

// Readings: equivalent forms pass, reversed ones fail and are named.
const words = (key, choice) => ({ key, ...FAMILIES[key].make(choice) });
const fewer = words("fewer", [12, "w", 0]); // 4 fewer than w
assert.ok(judge(fewer, ["w − 4"]).ok);
assert.ok(!judge(fewer, ["4 − w"]).ok);
assert.equal(judge(fewer, ["4 − w"]).slip, "op-reversed-subtraction");
assert.ok(judge(words("more", [3, "y"]), ["3+y"]).ok);
assert.ok(judge(words("times", [6, "k"]), ["k×6"]).ok);
assert.equal(judge(words("quotient", [3, "h"]), ["3÷h"]).slip, "op-reversed-division");
const evalPlus = words("evalPlus", [3, 4, 5, "n"]);
assert.ok(judge(evalPlus, ["3×4+5", "17"]).ok);
assert.ok(!judge(evalPlus, ["34+5", "17"]).ok, "side by side is not substitution");
assert.ok(!judge(evalPlus, ["17+0", "17"]).ok, "the numbers must be shown");
assert.equal(judge(evalPlus, ["3×4+5", "27"]).slip, "order-of-operations-left-to-right");
assert.equal(refuse(evalPlus, ["3n+5", "17"]).key, "putNumber");
assert.equal(refuse(evalPlus, ["17", "17"]).key, "showSteps");
assert.equal(refuse(fewer, [""]).key, "needAll");
assert.equal(refuse(fewer, ["4−"]).key, "badExpr");
assert.equal(parseExpr("2 3"), null);
assert.equal(parseExpr("x3"), null);
assert.equal(readMachine("÷0"), null);
const spread = words("spread", [3, 4]);
assert.equal(judge(spread, ["×3", "+4"]).slip, "algebra-distributive-partial");
assert.ok(!judge(spread, ["+4", "×3"]).ok, "the old line again is not a different line");
assert.ok(judge(spread, ["×3", "+12"]).ok);

// A wrong line always shows a crate it gets wrong.
for (let seed = 1; seed <= 200; seed++)
  LEVELS.forEach((level, l) =>
    level.orders.forEach((_, at) => {
      const o = makeOrder(l, at, seed, 0);
      const bad = platesOf(o).map((p) =>
        p.type === "machine"
          ? "+1"
          : p.type === "number"
            ? "1"
            : p.type === "fixed"
              ? ""
              : o.kind === "evaluate"
                ? "1+1"
                : `${o.letter}+1`,
      );
      const r = judge(o, bad);
      if (!r.ok && !r.copy)
        assert.ok(
          r.rows.some((row) => row.weight !== "ok"),
          `${o.key} seed ${seed}`,
        );
    }),
  );

// The rules play a whole level; a miss deals again; the run replays the same.
for (let l = 0; l < LEVELS.length; l++) {
  const sim = new Simulation(rules, createWorld(l, 4242));
  const line = new Timeline(sim);
  const events = [];
  const go = (a) => {
    line.mark("x", { en: "x", es: "x" }, a);
    sim.drain(events);
  };
  const run = () => {
    for (let i = 0; i < 400 && sim.world.phase === "run"; i++) line.step(0);
    sim.drain(events);
  };
  const first = sim.world.order;
  go({
    type: "commit",
    v: platesOf(first).map((p) =>
      p.type === "machine"
        ? "+99"
        : p.type === "number"
          ? "0"
          : p.type === "fixed"
            ? ""
            : first.kind === "evaluate"
              ? "1+1"
              : `${first.letter}+99`,
    ),
  });
  run();
  assert.equal(sim.world.phase, "judged");
  assert.ok(!sim.world.ok);
  go({ type: "next", deal: 1 });
  assert.equal(sim.world.at, 0);
  assert.equal(sim.world.miss, 1);
  assert.notDeepEqual({ ...sim.world.order, deal: 0 }, first);
  while (sim.world.phase !== "done") {
    go({ type: "commit", v: right(sim.world.order) });
    run();
    assert.ok(sim.world.ok, `${LEVELS[l].id} ${sim.world.order.key}`);
    go({ type: "next", deal: 0 });
  }
  assert.ok(events.some((e) => e.type === "complete"));
  const outcomes = events.filter((e) => e.type === "outcome");
  assert.equal(outcomes.length, LEVELS[l].orders.length + 1);
  const replay = line.replay();
  while (replay.pump());
  assert.ok(replay.verify(), "replay drifted");
  replay.end();
}
// Arrows only ask for another plate; they never touch the world.
{
  const sim = new Simulation(rules, createWorld(0, 1));
  sim.step(IN.RIGHT);
  const events = [];
  sim.drain(events);
  assert.deepEqual(events, [{ type: "nudge", d: 1 }]);
}

// Shortcuts that skip the mathematics, over many seeds: how often do they ship?
const shortcuts = {
  // The numbers in the order they are read, joined by one sign (the letter last or first).
  "number + letter": (o) => `${o.nums[0]}+${o.letter}`,
  "letter + number": (o) => `${o.letter}+${o.nums[0]}`,
  "letter − number": (o) => `${o.letter}−${o.nums[0]}`,
  "number × letter": (o) => `${o.nums[0]}${o.letter}`,
  "read order, plus": (o) => `${o.nums[0]}${o.letter}+${o.nums[1] ?? 1}`,
};
const rates = {};
for (const [name, guess] of Object.entries(shortcuts)) {
  let won = 0;
  let all = 0;
  for (let seed = 1; seed <= 500; seed++)
    for (let at = 0; at < 6; at++) {
      const o = makeOrder(0, at, seed, 0);
      o.nums = o.phrase.en.match(/\d+/g) || [];
      if (!o.nums.length) continue;
      all++;
      const v = [guess(o)];
      if (!refuse(o, v) && judge(o, v).ok) won++;
    }
  rates[name] = won / all;
  assert.ok(won / all < 0.35, `${name} ships ${(100 * won) / all}% of word orders`);
}
// Constant guesses: the same stamp every time.
let best = 0;
for (let k = 1; k <= 12; k++)
  for (const op of ["+", "×", "−"]) {
    let won = 0;
    let all = 0;
    for (let seed = 1; seed <= 200; seed++)
      for (const l of [1, 2, 3])
        LEVELS[l].orders.forEach((_, at) => {
          const o = makeOrder(l, at, seed, 0);
          const v = platesOf(o).map((p) =>
            p.type === "machine"
              ? `${op}${k}`
              : p.type === "number"
                ? String(k)
                : p.type === "fixed"
                  ? ""
                  : `x${op}${k}`,
          );
          all++;
          if (!refuse(o, v) && judge(o, v).ok) won++;
        });
    best = Math.max(best, won / all);
  }
assert.ok(best < 0.03, `a constant guess ships ${best}`);
console.log(
  "shortcut win rates:",
  Object.entries(rates)
    .map(([k, v]) => `${k} ${(v * 100).toFixed(1)}%`)
    .join(", "),
  `| best constant ${(best * 100).toFixed(1)}%`,
);

// Nothing lies on anything else, at every supported size.
const hit = (a, b) =>
  a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
for (const [vw, vh, touch] of [
  [1366, 768, false],
  [390, 844, true],
  [360, 640, true],
  [844, 390, true],
  [844, 390, false],
]) {
  const v = stageLayout({ vw, vh, touch });
  // As the game places it: one unit a pixel on touch layouts.
  const W = v.mode === "wide" ? v.W : v.mode === "side" ? vw - 214 : vw;
  const H = v.mode === "wide" ? v.H : v.mode === "stack" ? vh - v.bar : vh;
  const scale = v.mode === "wide" ? v.scale : 1;
  for (let n = 1; n <= 3; n++) {
    const L = sceneLayout(W, H, v.mode, n);
    const parts = [
      ["board", L.board],
      ["say", L.say],
      ["keys", L.keys],
      ["dock", L.dock],
      ...L.heads.map((h, i) => [`plate${i}`, h]),
    ];
    for (const [a, r] of parts) {
      assert.ok(
        r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 0.5 && r.y + r.h <= H + 0.5,
        `${vw}x${vh} ${a} off stage ${JSON.stringify(r)}`,
      );
      for (const [b, s] of parts)
        if (a < b) assert.ok(!hit(r, s), `${vw}x${vh} n=${n}: ${a} over ${b}`);
    }
    for (const h of L.heads)
      assert.ok(
        h.w * scale >= 44 && h.h * scale >= 36 && h.y + h.h < L.belt.y,
        `${vw}x${vh} plate size ${JSON.stringify(h)}`,
      );
    const rows =
      KEYPAD[L.cols].length === 19
        ? Math.ceil((19 + (L.tall && L.cols === 6 ? 5 : 1)) / L.cols)
        : 0;
    assert.ok(
      (L.keys.w / L.cols) * scale >= 44 && (L.keys.h / rows) * scale >= 40,
      `${vw}x${vh} keys too small`,
    );
  }
}
console.log("expression-factory: ok");
