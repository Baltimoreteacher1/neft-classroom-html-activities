// Rate Works — deterministic game logic. Pure: no DOM, no Math.random, no time.
// Every challenge is generated from (level, index, seed, regen), so a resumed
// game rebuilds exactly the same numbers. Correctness is decided here and only
// here; the 3D world and the effects only show what this module decided.

import { CELLS_PER_CHALLENGE, LEVELS, MACHINES, MACHINE_BY_ID, VOCAB } from "./content.js";

/* ------------------------------------------------------------------ RNG -- */

export function mulberry32(a) {
  let s = a >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rngFor(seed, level, index, regen, salt = 0) {
  // Mix the inputs into one 32-bit seed.
  let h = 2166136261 >>> 0;
  for (const v of [seed, level, index, regen, salt]) {
    h ^= v >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return mulberry32(h);
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const intIn = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------- exact numbers -- */

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

/** A fraction {n, d} in lowest terms, d > 0. */
export function frac(n, d = 1) {
  if (d === 0) return null;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export const fracEq = (a, b) => !!a && !!b && a.n === b.n && a.d === b.d;

/** Decimal number (up to 4 places) to an exact fraction. */
export function fromDecimal(x) {
  const scaled = Math.round(x * 10000);
  return frac(scaled, 10000);
}

/**
 * Parse what a student typed: "12", "2.5", ".5", "5/2", "2 1/2", "$1,000".
 * Returns an exact fraction or null. Never evaluates code.
 */
export function parseNumber(raw) {
  if (raw == null) return null;
  let s = String(raw).trim().replace(/[$,\s]+/g, " ").trim();
  if (!s) return null;
  let m = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/); // mixed number
  if (m) {
    const w = +m[1];
    const n = +m[2];
    const d = +m[3];
    if (d === 0) return null;
    return frac(w * d + n, d);
  }
  s = s.replace(/\s+/g, "");
  m = s.match(/^(\d+)\/(\d+)$/);
  if (m) return +m[2] === 0 ? null : frac(+m[1], +m[2]);
  m = s.match(/^(\d*)\.(\d{1,4})$/);
  if (m) {
    const whole = m[1] ? +m[1] : 0;
    const dec = m[2];
    const d = 10 ** dec.length;
    return frac(whole * d + +dec, d);
  }
  m = s.match(/^\d+$/);
  if (m) return frac(+s, 1);
  return null;
}

export function fmt(x) {
  // Plain decimal for display; values here have at most 2 decimal places.
  const r = Math.round(x * 100) / 100;
  return Number.isInteger(r) ? r.toLocaleString("en-US") : r.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/* --------------------------------------------------------- challenges -- */

/**
 * Build the challenge for a level slot.
 * @param {number} level 0..4
 * @param {number} index challenge index inside the level
 * @param {number} seed save-game seed
 * @param {number} regen how many times this slot has been rebuilt after a power-out
 */
export function makeChallenge(level, index, seed, regen = 0, variant = 0) {
  const rng = rngFor(seed, level, index, regen);
  switch (level) {
    case 0:
      return makeWord(index);
    case 1:
      return makeWire(rng, index);
    case 2:
      return makeOrder(rng, index, variant);
    case 3:
      return makeCrane(rng, index);
    case 4:
      return makeContract(rng, index);
    default:
      throw new Error(`no level ${level}`);
  }
}

function makeWord(index) {
  const v = VOCAB[index];
  return { level: 0, index, type: "word", vocab: v.id, answer: v.part };
}

/* Level 1 — Wire It: two machines, four cables, four sockets. */
function makeWire(rng, index) {
  const pair = shuffle(rng, MACHINES).slice(0, 2);
  const cables = shuffle(
    rng,
    pair.flatMap((m) => [
      { id: `${m.id}:x`, machine: m.id, role: "x", label: m.x.noun },
      { id: `${m.id}:y`, machine: m.id, role: "y", label: m.y.noun },
    ]),
  );
  const sockets = pair.flatMap((m) => [
    { id: `${m.id}:in`, machine: m.id, role: "x", label: `${m.name} INPUT` },
    { id: `${m.id}:out`, machine: m.id, role: "y", label: `${m.name} OUTPUT` },
  ]);
  return { level: 1, index, type: "wire", machines: pair.map((m) => m.id), cables, sockets };
}

/**
 * Grade a wiring. placement maps socket id -> cable id.
 * Returns per-machine verdicts so the world can jam only the machine that is wrong.
 */
export function gradeWire(ch, placement) {
  const result = { ok: true, complete: true, machines: {} };
  for (const s of ch.sockets) {
    if (!placement[s.id]) result.complete = false;
  }
  if (!result.complete) return { ...result, ok: false };
  for (const mid of ch.machines) {
    const inCable = parseCable(placement[`${mid}:in`]);
    const outCable = parseCable(placement[`${mid}:out`]);
    let verdict = "ok";
    if (inCable.machine !== mid || outCable.machine !== mid) verdict = "foreign";
    else if (inCable.role === "y" && outCable.role === "x") verdict = "reversed";
    else if (inCable.role !== "x" || outCable.role !== "y") verdict = "reversed";
    result.machines[mid] = verdict;
    if (verdict !== "ok") result.ok = false;
  }
  return result;
}

function parseCable(id) {
  const [machine, role] = String(id || ":").split(":");
  return { machine, role };
}

/* Level 2 — Fill the Order. */
function makeOrder(rng, index, variant) {
  const m = pick(rng, MACHINES);
  const k = pick(rng, m.ks);
  const known = shuffle(rng, [1, 2, 3, 4, 5]).slice(0, 2).sort((a, b) => a - b);
  // The order uses an input that is not already in the logbook.
  // Challenge 0 and 2 ask for the input; challenge 1 asks for the output.
  const mode = index === 1 ? "predict" : "fill";
  // A missed prediction moves to the next unused input (variant), so a run never hands over the answer.
  const choices = [6, 7, 8, 9, 10, 11, 12].filter((v) => !known.includes(v));
  const base = Math.floor(rng() * choices.length);
  const n = choices[(base + (mode === "predict" ? variant : 0)) % choices.length];
  return {
    level: 2,
    index,
    type: "order",
    mode,
    machine: m.id,
    k,
    rows: known.map((x) => [x, k * x]),
    n,
    target: k * n, // fill: the crate size; predict: the hidden answer
    maxInput: 20,
  };
}

/** fill: value is the input x the student set. predict: value is the output they predicted. */
export function gradeOrder(ch, raw) {
  const v = parseNumber(raw);
  if (!v || v.d !== 1) return { ok: false, invalid: true };
  if (ch.mode === "fill") {
    const x = v.n;
    if (x < 1 || x > ch.maxInput) return { ok: false, invalid: true };
    const made = ch.k * x;
    if (made === ch.target) return { ok: true, made, x };
    return { ok: false, made, x, over: made > ch.target, newRow: [x, made] };
  }
  const y = v.n;
  if (y === ch.target) return { ok: true, made: ch.target, x: ch.n };
  return { ok: false, predicted: y, overflow: y < ch.target, newRow: [ch.n, ch.k * ch.n] };
}

/* Level 3 — Program the Crane. */
function makeCrane(rng, index) {
  const m = pick(rng, MACHINES);
  const k = pick(rng, m.ks);
  // The first crane shows x = 1 in the table; later ones make the student divide.
  const xs =
    index === 0
      ? [1, 2, 3]
      : shuffle(rng, [2, 3, 4, 5, 6, 7]).slice(0, 3).sort((a, b) => a - b);
  const show = index === 1 ? "graph" : "table";
  const shift = shuffle(rng, [8, 9, 10, 11, 13, 14, 15]).slice(0, 4);
  return { level: 3, index, type: "crane", machine: m.id, k, rows: xs.map((x) => [x, k * x]), show, shift };
}

/**
 * Grade an equation built as  [left] = [coef] × [right].
 * left/right are variable letters; coef is typed text.
 */
export function gradeCrane(ch, { left, coef, right }) {
  const m = MACHINE_BY_ID[ch.machine];
  const c = parseNumber(coef);
  if (!c || !left || !right) return { ok: false, invalid: true };
  const swapped = left === m.x.letter && right === m.y.letter;
  const sameSide = left === right;
  const kOk = fracEq(c, frac(ch.k));
  const ok = left === m.y.letter && right === m.x.letter && kOk;
  // Run the shift with the student's rule so the crane shows what it would do.
  const val = c.n / c.d;
  const runs = ch.shift.map((x) => {
    const need = ch.k * x;
    let made;
    if (swapped) made = x / val; // the rule computes the input from the output: wrong way round
    else made = val * x;
    return { x, need, made, ok: Math.abs(made - need) < 1e-9 };
  });
  return {
    ok,
    swapped,
    sameSide,
    kOk,
    reciprocal: !kOk && fracEq(c, frac(1, ch.k)),
    runs,
  };
}

/* Level 4 — Take the Contract. */
function makeContract(rng, index) {
  if (index === 0) {
    // Capacity: rate per hour, hours available, decide accept or decline.
    const k = pick(rng, [1.5, 2.5, 3.5]);
    const shifts = intIn(rng, 10, 20);
    const hours = shifts * 8;
    const cap = k * hours;
    const factor = pick(rng, [0.8, 0.9, 1.1, 1.2]);
    let order = Math.round((cap * factor) / 10) * 10;
    if (order === cap) order += 10;
    return {
      level: 4,
      index,
      type: "contract",
      kind: "capacity",
      k,
      shifts,
      hoursPerShift: 8,
      hours,
      order,
      answer: cap,
      accept: cap >= order,
    };
  }
  if (index === 1) {
    // Goal: rate from last year's data, round UP to reach a goal.
    const r = pick(rng, [6, 8, 12, 15]);
    const last = intIn(rng, 20, 40);
    const earned = r * last;
    let goal = pick(rng, [300, 400, 500, 600, 700]);
    if (goal % r === 0) goal += 50;
    if (goal % r === 0) goal += 20;
    return {
      level: 4,
      index,
      type: "contract",
      kind: "goal",
      lastItems: last,
      lastEarned: earned,
      rate: r,
      goal,
      answer: Math.ceil(goal / r),
      accept: null,
    };
  }
  // Time: hours needed vs. hours before the boat sails.
  const k = pick(rng, [4, 5, 6]);
  const h = intIn(rng, 6, 15);
  const order = k * h;
  let deadline = h + pick(rng, [-3, -2, 2, 3]);
  if (deadline < 2) deadline = h + 2;
  return {
    level: 4,
    index,
    type: "contract",
    kind: "time",
    k,
    order,
    deadline,
    answer: h,
    accept: h <= deadline,
  };
}

/** value: the number the student computed. decision: "accept" | "decline" (not used for goal). */
export function gradeContract(ch, value, decision) {
  const v = parseNumber(value);
  if (!v) return { ok: false, invalid: true };
  const numOk = fracEq(v, fromDecimal(ch.answer));
  let decisionOk = true;
  if (ch.kind !== "goal") decisionOk = decision === (ch.accept ? "accept" : "decline");
  // A typical slip on the goal contract: dividing and rounding down.
  const roundedDown = ch.kind === "goal" && fracEq(v, frac(Math.floor(ch.goal / ch.rate)));
  return { ok: numOk && decisionOk, numOk, decisionOk, roundedDown, decided: ch.kind === "goal" || !!decision };
}

/* --------------------------------------------------------------- hints -- */

/**
 * Three hint tiers. None of them states the answer to THIS challenge.
 * Tier 3 is a worked twin: the same steps on a different machine and numbers.
 */
export function hintsFor(ch, seed = 1) {
  const m = ch.machine ? MACHINE_BY_ID[ch.machine] : null;
  switch (ch.type) {
    case "word": {
      const v = VOCAB.find((x) => x.id === ch.vocab);
      return [
        `Read the meaning again: "${v.definition}"`,
        "Look at the machine diagram. Each part has a name label.",
        "Try a part, read what Inés says about it, and compare it with the meaning.",
      ];
    }
    case "wire": {
      const twin = twinMachine(ch.machines, seed);
      return [
        "For each machine, ask: which of these two quantities could I choose before the machine runs?",
        'Try the sentence "The ___ depends on the ___." The quantity after "depends on" goes to INPUT.',
        `Worked twin: on the ${twin.name}, you choose the ${twin.x.noun}, and the ${twin.y.noun} respond. So "${twin.x.noun}" goes to INPUT and "${twin.y.noun}" goes to OUTPUT.`,
      ];
    }
    case "order": {
      const t = twinNumbers(ch, seed);
      if (ch.mode === "fill") {
        return [
          `Each ${m.x.one} always makes the same number of ${m.y.short}. Find that number in the logbook first.`,
          `Divide a ${m.y.short} value in the logbook by its ${m.x.short} value. Then ask: how many of those make ${fmt(ch.target)}?`,
          `Worked twin: a machine logs (2, ${2 * t.k}). That is ${t.k} per input. To make ${t.k * t.n}, set ${t.k * t.n} ÷ ${t.k} = ${t.n}.`,
        ];
      }
      return [
        `Find how many ${m.y.short} one ${m.x.one} makes. The logbook pairs can tell you.`,
        `Divide a ${m.y.short} value by its ${m.x.short} value to find the rate, then multiply by ${ch.n}.`,
        `Worked twin: a machine logs (3, ${3 * t.k}), so its rate is ${t.k}. For ${t.n} inputs it makes ${t.k} × ${t.n} = ${t.k * t.n}.`,
      ];
    }
    case "crane": {
      const t = twinNumbers(ch, seed);
      return [
        `The crane needs a rule that starts with the quantity it must compute: the ${m.y.noun}.`,
        `Find the rate: divide any ${m.y.short} value by its ${m.x.short} value. Check that every pair gives the same rate.`,
        `Worked twin: a pump logs (2, ${2 * t.k}) and (5, ${5 * t.k}). ${2 * t.k} ÷ 2 = ${t.k} and ${5 * t.k} ÷ 5 = ${t.k}, so the rule is y = ${t.k}x, with y the output and x the input.`,
      ];
    }
    case "contract": {
      if (ch.kind === "capacity") {
        return [
          "Find the total number of hours first. Then use the rate for each hour.",
          "Equation: items = rate × hours. Substitute the rate and the total hours.",
          "Worked twin: 4.5 parts per hour for 10 shifts of 8 hours is 4.5 × 80 = 360 parts. An order of 400 is more than 360, so decline.",
        ];
      }
      if (ch.kind === "goal") {
        return [
          "Last year's numbers hide a rate: dollars for each item.",
          "Divide last year's dollars by last year's items to get the rate. Then ask how many items reach the goal. Can the island sell part of a float?",
          "Worked twin: $280 from 20 bikes is $14 per bike. To raise at least $100: 100 ÷ 14 ≈ 7.14. Seven bikes is only $98, so you need 8 bikes.",
        ];
      }
      return [
        "Write the rule: items = rate × hours. You know the items, so work backward.",
        "Divide the items needed by the rate per hour. Compare that with the hours before the boat sails.",
        "Worked twin: 84 crates at 7 per hour needs 84 ÷ 7 = 12 hours. With 10 hours left, decline.",
      ];
    }
    default:
      return [];
  }
}

function twinMachine(exclude, seed) {
  const rest = MACHINES.filter((m) => !exclude.includes(m.id));
  return rest[seed % rest.length];
}

/** Numbers for a worked twin that never equal the challenge's own. */
function twinNumbers(ch, seed) {
  // The twin's rate, input and product must all differ from this job's, so
  // the worked example never prints this job's answer.
  const ks = [3, 4, 6, 7, 9, 11].filter((v) => v !== ch.k);
  const ns = [13, 14, 16, 17].filter((v) => v !== ch.n);
  const own = new Set([ch.target, ch.n, ch.k, ch.target / ch.k].filter((v) => Number.isFinite(v)));
  for (let i = 0; i < ks.length * ns.length; i++) {
    const k = ks[(seed + i) % ks.length];
    const n = ns[(seed + Math.floor(i / ks.length)) % ns.length];
    if (!own.has(k * n) && !own.has(2 * k) && !own.has(3 * k) && !own.has(5 * k)) return { k, n };
  }
  return { k: ks[0], n: ns[0] };
}

/* ---------------------------------------------------------- game state -- */

export const SAVE_KEY = "ewl_u9_rate_works_v1";

export function newGame(seed) {
  return {
    v: 1,
    seed: seed >>> 0,
    level: 0,
    index: 0,
    regen: 0,
    cells: CELLS_PER_CHALLENGE,
    hintTier: 0,
    misses: 0,
    extraRows: [], // level 2: rows the student's own runs added to the logbook
    stars: { 0: [], 1: [], 2: [], 3: [], 4: [] },
    unlocked: 0,
    done: false,
    explanation: "",
  };
}

export function starsFor(misses, hintsUsed) {
  if (misses === 0 && hintsUsed === 0) return 3;
  if (misses <= 1) return 2;
  return 1;
}

/** Apply a graded attempt. Returns { state, event } where event names what the world should show. */
export function applyResult(state, result) {
  const s = structuredClone(state);
  if (result.ok) {
    s.stars[s.level][s.index] = starsFor(s.misses, s.hintTier);
    const lv = LEVELS[s.level];
    const nextIndex = s.index + 1;
    s.regen = 0;
    s.cells = CELLS_PER_CHALLENGE;
    s.hintTier = 0;
    s.misses = 0;
    s.extraRows = [];
    if (nextIndex >= lv.count) {
      if (s.level === LEVELS.length - 1) {
        s.done = true;
        s.unlocked = s.level;
        return { state: s, event: "finale" };
      }
      s.level += 1;
      s.index = 0;
      s.unlocked = Math.max(s.unlocked, s.level);
      return { state: s, event: "level-up" };
    }
    s.index = nextIndex;
    return { state: s, event: "solved" };
  }
  if (result.invalid) return { state: s, event: "invalid" };
  if (s.level === 0) {
    s.misses += 1; // the Word Bench costs no power
    return { state: s, event: "nudge" };
  }
  s.misses += 1;
  s.cells -= 1;
  if (result.newRow && s.level === 2) {
    const has = s.extraRows.some((r) => r[0] === result.newRow[0]);
    if (!has) s.extraRows.push(result.newRow);
  }
  if (s.cells <= 0) {
    s.regen += 1;
    s.cells = CELLS_PER_CHALLENGE;
    s.hintTier = 0;
    s.extraRows = [];
    return { state: s, event: "power-out" };
  }
  return { state: s, event: "miss" };
}

/** Level 2 predict orders are rebuilt with a new input after a miss, so a run can't hand over the answer. */
export function needsFreshOrder(ch, event) {
  return ch.type === "order" && ch.mode === "predict" && event === "miss";
}

export function validateSave(obj) {
  if (!obj || obj.v !== 1) return null;
  if (!Number.isInteger(obj.level) || obj.level < 0 || obj.level >= LEVELS.length) return null;
  if (!Number.isInteger(obj.index) || obj.index < 0 || obj.index >= LEVELS[obj.level].count) return null;
  if (!Number.isInteger(obj.cells) || obj.cells < 1 || obj.cells > CELLS_PER_CHALLENGE) return null;
  return obj;
}

export function totalStars(state) {
  return Object.values(state.stars).flat().reduce((a, b) => a + (b || 0), 0);
}

/** Lamps on the island: one for every solved challenge after the Word Bench. */
export function lampsLit(state) {
  let n = 0;
  for (let l = 1; l < LEVELS.length; l++) n += state.stars[l].filter(Boolean).length;
  return n;
}
