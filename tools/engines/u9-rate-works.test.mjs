// Rate Works (Unit 9 3D game) — every generated job checked independently of
// the game's own graders. 400 seeds x every job x several power-out rebuilds.
// Answers are recomputed here from the job's own numbers; graders must accept
// exactly the true answer and reject each typical slip; a miss must never put
// the answer on screen; hints never state the job's answer; saves round-trip.
// Run: node tools/engines/u9-rate-works.test.mjs
import assert from "node:assert/strict";
import {
  CELLS_PER_CHALLENGE,
  LEVELS,
  MACHINE_BY_ID,
  MACHINES,
  VOCAB,
} from "../../math/games/engines/u9-rate-works/content.js";
import {
  applyResult,
  gradeContract,
  gradeCrane,
  gradeOrder,
  gradeWire,
  hintsFor,
  makeChallenge,
  newGame,
  parseNumber,
  validateSave,
} from "../../math/games/engines/u9-rate-works/logic.js";
import { graphSVG, tableHTML } from "../../math/games/engines/u9-rate-works/mathvis.js";

let checks = 0;
const ok = (c, msg) => {
  checks++;
  assert.ok(c, msg);
};

// parseNumber: exact, never evaluates code
for (const [s, n, d] of [
  ["12", 12, 1],
  ["2.5", 5, 2],
  [".5", 1, 2],
  ["5/2", 5, 2],
  ["2 1/2", 5, 2],
  ["$1,000", 1000, 1],
  [" 7 ", 7, 1],
]) {
  const v = parseNumber(s);
  ok(v && v.n === n && v.d === d, `parse ${s}`);
}
for (const s of ["", "abc", "1/0", "2+2", "alert(1)", "-3", "1e3"])
  ok(parseNumber(s) === null, `reject ${s}`);

// Vocabulary comes from the lesson configs and each word maps to a distinct part.
ok(new Set(VOCAB.map((v) => v.part)).size === VOCAB.length, "one part per word");
ok(LEVELS[0].count === VOCAB.length, "word bench covers every word");

const SEEDS = 400;
for (let seed = 1; seed <= SEEDS; seed++) {
  for (const regen of [0, 1, 2]) {
    // Level 0
    for (let i = 0; i < LEVELS[0].count; i++) {
      const ch = makeChallenge(0, i, seed, regen);
      ok(ch.answer === VOCAB[i].part, "word answer");
    }
    // Level 1 — wiring
    for (let i = 0; i < LEVELS[1].count; i++) {
      const ch = makeChallenge(1, i, seed, regen);
      ok(ch.machines.length === 2 && ch.machines[0] !== ch.machines[1], "two machines");
      const right = {};
      for (const mid of ch.machines) {
        right[`${mid}:in`] = `${mid}:x`;
        right[`${mid}:out`] = `${mid}:y`;
      }
      ok(gradeWire(ch, right).ok, "true wiring accepted");
      const [a, b] = ch.machines;
      const reversed = { ...right, [`${a}:in`]: `${a}:y`, [`${a}:out`]: `${a}:x` };
      const g1 = gradeWire(ch, reversed);
      ok(
        !g1.ok && g1.machines[a] === "reversed" && g1.machines[b] === "ok",
        "reversed caught on one machine only",
      );
      const foreign = { ...right, [`${a}:in`]: `${b}:x`, [`${b}:in`]: `${a}:x` };
      const g2 = gradeWire(ch, foreign);
      ok(!g2.ok && g2.machines[a] === "foreign" && g2.machines[b] === "foreign", "foreign caught");
      ok(!gradeWire(ch, { [`${a}:in`]: `${a}:x` }).complete, "incomplete");
    }
    // Level 2 — orders
    for (let i = 0; i < LEVELS[2].count; i++) {
      for (let variant = 0; variant < 4; variant++) {
        const ch = makeChallenge(2, i, seed, regen, variant);
        const m = MACHINE_BY_ID[ch.machine];
        ok(m.ks.includes(ch.k), "k from machine");
        for (const [x, y] of ch.rows) ok(y === ch.k * x, "logbook rows are proportional");
        ok(new Set(ch.rows.map((r) => r[1] / r[0])).size === 1, "one rate in the logbook");
        ok(!ch.rows.some((r) => r[0] === ch.n), "order input is not already in the logbook");
        ok(ch.target === ch.k * ch.n, "target");
        if (ch.mode === "fill") {
          const x = ch.target / ch.k;
          ok(
            Number.isInteger(x) && x >= 1 && x <= ch.maxInput,
            "fill answer is a whole input in range",
          );
          ok(gradeOrder(ch, String(x)).ok, "fill accepts true input");
          const lo = gradeOrder(ch, String(x - 1));
          const hi = gradeOrder(ch, String(x + 1));
          ok(!lo.ok && !lo.over && lo.made === ch.k * (x - 1), "one too few");
          ok(!hi.ok && hi.over && hi.made === ch.k * (x + 1), "one too many");
          ok(!gradeOrder(ch, String(ch.target)).ok, "typing the order size as the input is wrong");
          ok(gradeOrder(ch, "2.5").invalid, "fractional input rejected");
        } else {
          ok(gradeOrder(ch, String(ch.k * ch.n)).ok, "predict accepts true output");
          ok(!gradeOrder(ch, String(ch.k + ch.n)).ok, "added instead of multiplied");
          ok(!gradeOrder(ch, String(ch.n)).ok, "echoed the input");
          // A missed prediction puts (n, k n) in the logbook; the next variant must ask a different n.
          const next = makeChallenge(2, i, seed, regen, variant + 1);
          ok(next.n !== ch.n, "fresh order after a miss");
          ok(next.k === ch.k && next.machine === ch.machine, "same machine and rate after a miss");
        }
      }
    }
    // Level 3 — crane
    for (let i = 0; i < LEVELS[3].count; i++) {
      const ch = makeChallenge(3, i, seed, regen);
      const m = MACHINE_BY_ID[ch.machine];
      for (const [x, y] of ch.rows) ok(y === ch.k * x, "crane rows proportional");
      ok(
        gradeCrane(ch, { left: m.y.letter, coef: String(ch.k), right: m.x.letter }).ok,
        "true equation",
      );
      ok(
        gradeCrane(ch, { left: m.y.letter, coef: `${ch.k}/1`, right: m.x.letter }).ok,
        "equivalent coefficient",
      );
      const sw = gradeCrane(ch, { left: m.x.letter, coef: String(ch.k), right: m.y.letter });
      ok(!sw.ok && sw.swapped && sw.runs.some((r) => !r.ok), "swapped rule fails visibly");
      const rec = gradeCrane(ch, { left: m.y.letter, coef: `1/${ch.k}`, right: m.x.letter });
      ok(!rec.ok && rec.reciprocal, "reciprocal caught");
      const add = gradeCrane(ch, { left: m.y.letter, coef: String(ch.k + 1), right: m.x.letter });
      ok(!add.ok && !add.kOk && add.runs.every((r) => !r.ok), "wrong rate wrong on every run");
      ok(
        !gradeCrane(ch, { left: m.y.letter, coef: String(ch.k), right: m.y.letter }).ok,
        "same letter both sides",
      );
      ok(
        gradeCrane(ch, { left: m.y.letter, coef: "", right: m.x.letter }).invalid,
        "blank coefficient",
      );
      if (i === 0) ok(ch.rows[0][0] === 1, "first crane shows x = 1");
    }
    // Level 4 — contracts
    const cap = makeContract(seed, regen, 0);
    ok(cap.answer === cap.k * cap.hours && cap.hours === cap.shifts * 8, "capacity = rate x hours");
    ok(cap.order !== cap.answer, "order never equals capacity");
    ok(cap.accept === cap.answer >= cap.order, "accept rule");
    ok(
      gradeContract(cap, String(cap.answer), cap.accept ? "accept" : "decline").ok,
      "capacity accepted",
    );
    ok(
      !gradeContract(cap, String(cap.answer), cap.accept ? "decline" : "accept").ok,
      "wrong decision",
    );
    ok(
      !gradeContract(cap, String(cap.k * cap.shifts), cap.accept ? "accept" : "decline").ok,
      "forgot hours per shift",
    );
    const goal = makeContract(seed, regen, 1);
    ok(goal.lastEarned === goal.rate * goal.lastItems, "goal data consistent");
    ok(goal.goal % goal.rate !== 0, "goal needs rounding up");
    ok(
      goal.answer * goal.rate >= goal.goal && (goal.answer - 1) * goal.rate < goal.goal,
      "fewest items reaching the goal",
    );
    ok(gradeContract(goal, String(goal.answer)).ok, "goal accepted");
    const down = gradeContract(goal, String(goal.answer - 1));
    ok(!down.ok && down.roundedDown, "rounded down caught");
    const time = makeContract(seed, regen, 2);
    ok(time.order === time.k * time.answer, "time data consistent");
    ok(time.deadline !== time.answer, "deadline is never the exact time");
    ok(time.accept === time.answer <= time.deadline, "time accept rule");
    ok(
      gradeContract(time, String(time.answer), time.accept ? "accept" : "decline").ok,
      "time accepted",
    );
    ok(
      !gradeContract(time, String(time.order * time.k), time.accept ? "accept" : "decline").ok,
      "multiplied instead of dividing",
    );
  }
}
function makeContract(seed, regen, i) {
  return makeChallenge(4, i, seed, regen);
}

// Hints never state the answer to the job they belong to.
for (let seed = 1; seed <= 200; seed++) {
  for (const level of [2, 3]) {
    for (let i = 0; i < LEVELS[level].count; i++) {
      const ch = makeChallenge(level, i, seed, 0);
      const ans = level === 2 ? (ch.mode === "fill" ? ch.target / ch.k : ch.target) : null;
      const hints = hintsFor(ch, seed);
      ok(hints.length === 3, "three hint tiers");
      if (level === 2) {
        const tier3 = hints[2];
        // The worked twin uses its own numbers, never this job's rate and answer together.
        ok(
          !new RegExp(`=\\s*${ans}(?!\\d)`).test(tier3),
          `twin hint does not end on this job's answer (${tier3})`,
        );
      }
      if (level === 3)
        ok(
          !hints.join(" ").includes(`= ${ch.k}${MACHINE_BY_ID[ch.machine].x.letter}`),
          "no equation for this job in hints",
        );
    }
  }
  for (let i = 0; i < 3; i++) {
    const ch = makeChallenge(4, i, seed, 0);
    const h = hintsFor(ch, seed).join(" ");
    // The worked twins use fixed numbers; the job's own answer may only appear if it is one of them by chance.
    const twinNums = new Set([4.5, 10, 8, 360, 400, 280, 20, 14, 100, 7.14, 7, 98, 84, 12]);
    const asToken = new RegExp(
      `(?<![\\d.])${String(ch.answer).replace(".", "\\.")}(?![\\d]|\\.\\d)`,
    );
    ok(
      !asToken.test(h) || twinNums.has(ch.answer),
      `contract hints avoid the answer ${ch.answer}: ${h}`,
    );
  }
}

// Power cells, power-out and recovery.
let s = { ...newGame(7), level: 1, index: 0, restored: [] };
for (let miss = 1; miss < CELLS_PER_CHALLENGE; miss++) {
  const r = applyResult(s, { ok: false });
  ok(r.event === "miss" && r.state.cells === CELLS_PER_CHALLENGE - miss, "a miss costs one cell");
  s = r.state;
}
const out = applyResult(s, { ok: false });
ok(
  out.event === "power-out" && out.state.regen === 1 && out.state.cells === CELLS_PER_CHALLENGE,
  "power-out rebuilds the job",
);
ok(out.state.restored, "extra save fields survive");
const w0 = applyResult({ ...newGame(1) }, { ok: false });
ok(w0.event === "nudge" && w0.state.cells === CELLS_PER_CHALLENGE, "word bench costs no power");
// Play the whole island with true answers.
let g = newGame(99);
let events = [];
let guard = 0;
while (!g.done && guard++ < 50) {
  const r = applyResult(g, { ok: true });
  events.push(r.event);
  g = r.state;
}
ok(
  g.done &&
    events.at(-1) === "finale" &&
    events.filter((e) => e === "level-up").length === LEVELS.length - 1,
  "full run reaches the finale",
);
ok(validateSave(JSON.parse(JSON.stringify(g))), "save round-trips");
ok(!validateSave({ v: 1, level: 9, index: 0, cells: 4 }), "bad save rejected");

// Math pictures are labelled and exact.
for (const m of MACHINES) {
  const rows = [
    [2, 2 * m.ks[0]],
    [5, 5 * m.ks[0], "run"],
  ];
  const t = tableHTML(m.id, rows);
  ok(
    t.includes(`${m.x.short} (${m.x.letter})`) &&
      t.includes(`${m.y.short} (${m.y.letter})`) &&
      t.includes("independent") &&
      t.includes("dependent"),
    "table headers",
  );
  ok(t.includes("your run"), "student runs are marked");
  const svg = graphSVG(m.id, rows, { target: 9 * m.ks[0], xMax: 12 });
  ok(svg.includes(`(2, ${2 * m.ks[0]})`) && svg.includes(`(5, ${5 * m.ks[0]})`), "points labelled");
  ok(
    svg.includes('role="img"') && svg.includes("aria-label="),
    "graph described for screen readers",
  );
  ok(svg.includes(`order: ${9 * m.ks[0]}`), "order line labelled");
}

console.log(`u9-rate-works: ${checks} checks passed over ${SEEDS} seeds`);
