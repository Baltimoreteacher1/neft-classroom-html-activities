// Factory Run — the runner's rules (Lesson 6-5). Pure and deterministic: no DOM, no three.js.
//
// Wren runs down a three-lane factory line. Every question step is one
// segment: hazards, gears and power-ups, then a shut gate. The student stamps
// the answer on the console; a right stamp lifts the gate, a wrong one keeps it
// shut, gives a hint and brings other numbers. Wren waits at a shut gate for as
// long as the student likes. Hazards never end the run. The last stage is the
// Glitch Bot chase: every right stamp zaps the bot.

import { check, makeItem, mechanicOf, STAGE_KINDS } from "./questions.js";

export const LANES = [-2.6, 0, 2.6];
export const STAGES = [
  { id: "words-add", key: "stageWordsAdd" },
  { id: "words-mul", key: "stageWordsMul" },
  { id: "substitute", key: "stageSubstitute" },
  { id: "two-step", key: "stageTwoStep" },
  { id: "boss", key: "stageBoss", boss: true },
];

export const FEEL = {
  speed: { chill: 3, normal: 4.5 },
  boosts: [1, 1.5, 2], // in-run speed-up multipliers the player can pick
  stageBoost: 0.1,
  jumpV: 9.2,
  gravity: 24,
  slideT: 0.75,
  laneRate: 14, // lane changes per second of travel (eased)
  stumbleT: 0.9,
  gateGap: 38, // segment start to gate
  lead: 14, // first hazard after the segment start
  afterGate: 10, // next segment after a gate
  stop: 4, // Wren waits this far before a shut gate
};

/** Small deterministic generator (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `deals` is saved by the page: numbers already tried are not dealt again. */
export function newRun(stage, { pace = "chill", seed = 7, numbers = seed, deals = {} } = {}) {
  const s = {
    stage,
    total: STAGE_KINDS[stage].length,
    numbers,
    deals,
    item: null,
    held: 0,
    boss: !!STAGES[stage].boss,
    at: 0,
    step: 0,
    tries: 0, // misses on the current crate
    firstTry: 0,
    dist: 0,
    speed: FEEL.speed[pace] + stage * FEEL.stageBoost,
    pace,
    boost: 1,
    lane: 1,
    x: LANES[1],
    y: 0,
    vy: 0,
    slideT: 0,
    stumbleT: 0,
    gears: 0,
    combo: 0,
    best: 0,
    shield: 0,
    magnetT: 0,
    doubleT: 0,
    bossHp: 1,
    objs: [],
    seq: 0,
    rand: rng(seed + stage * 977),
    done: 0,
    hint: null,
    pending: [],
  };
  spawnSegment(s, 16);
  return s;
}

const keyOf = (s) => `${STAGES[s.stage].id}:${s.at}`;
const deal = (s) => makeItem(s.stage, s.at, s.numbers, s.deals[keyOf(s)] | 0);

/** The step the student is on: "expr" | "sub" | "mult" | "value". */
export const askOf = (s) => (s.done ? null : s.item.steps[s.step]);

/** Lay out one question segment starting at z0: hazards, gears, power-up, gate. */
function spawnSegment(s, z0) {
  if (s.done) return;
  s.item ||= deal(s);
  const r = s.rand;
  const seg = ++s.seq;
  const gateZ = z0 + FEEL.gateGap;
  s.objs.push({ kind: "gate", z: gateZ, seg });
  // Hazards between the sign and the gates; never two in one row that close every lane.
  // Chill keeps it simple: one crate or low bar at a time, no pipes, more room.
  const chill = s.pace === "chill";
  const types = chill ? ["barrier", "block"] : ["barrier", "pipe", "block"];
  for (let z = z0 + FEEL.lead; z < gateZ - 12; z += (chill ? 14 : 9) + Math.floor(r() * 5)) {
    const n = !chill && r() < 0.35 ? 2 : 1;
    const used = new Set();
    for (let k = 0; k < n; k++) {
      let lane = Math.floor(r() * 3);
      while (used.has(lane)) lane = (lane + 1) % 3;
      used.add(lane);
      const kind = types[Math.floor(r() * (n === 2 ? 2 : types.length))];
      s.objs.push({ kind: s.boss && r() < 0.4 ? "orb" : kind, z, lane, seg });
    }
    // A line of gears in a lane left free at this row.
    const open = [0, 1, 2].filter((l) => !used.has(l));
    const gl = open[Math.floor(r() * open.length)];
    for (let k = 0; k < 4; k++)
      s.objs.push({ kind: "gear", z: z + 2 + k * 1.6, lane: gl, y: 0.9, seg });
  }
  // A power-up every third segment, in the middle of the run-up.
  if (seg % 3 === 0) {
    const kinds = ["magnet", "shield", "double"];
    const z = z0 + FEEL.lead - 5;
    s.objs.push({
      kind: "power",
      power: kinds[(seg / 3) % 3],
      z,
      lane: Math.floor(r() * 3),
      y: 1,
      seg,
    });
  }
}

const hazard = (k) =>
  k === "barrier" || k === "pipe" || k === "block" || k === "orb";

/** Input: "left" | "right" | "jump" | "slide" | a lane 0-2 | { answer: text }. */
export function input(s, cmd) {
  if (s.done) return;
  if (cmd && typeof cmd === "object" && "answer" in cmd) return answer(s, cmd.answer);
  if (cmd === "left") s.lane = Math.max(0, s.lane - 1);
  else if (cmd === "right") s.lane = Math.min(2, s.lane + 1);
  else if (cmd === "jump" && s.y === 0) {
    s.vy = FEEL.jumpV;
    s.slideT = 0;
  } else if (cmd === "slide") {
    s.slideT = FEEL.slideT;
    if (s.y > 0) s.vy = -FEEL.jumpV;
  } else if (typeof cmd === "number" && cmd >= 0 && cmd <= 2) s.lane = cmd;
}

/** Set the in-run speed multiplier to one of FEEL.boosts. */
export function setBoost(s, boost) {
  if (FEEL.boosts.includes(boost)) s.boost = boost;
}

/** The shut gate ahead. */
export const nextGate = (s) => s.objs.find((o) => o.kind === "gate" && !o.passed);

/** A stamp on the console. Events wait for the next tick. */
function answer(s, text) {
  const gate = nextGate(s);
  if (!gate) return;
  const ev = s.pending;
  const item = s.item;
  const ask = askOf(s);
  const r = check(item, s.step, text);
  if (r.refuse) {
    ev.push({ type: "refuse", key: r.refuse });
    return;
  }
  // These numbers have been tried, right or wrong.
  s.deals[keyOf(s)] = item.deal + 1;
  const base = {
    type: "gate",
    ok: r.ok,
    ask,
    choice: String(text),
    lane: s.lane,
    z: gate.z,
    mechanic: mechanicOf(item),
    misconception: r.misconception,
    prompt: item.show || item.phrase.en,
  };
  if (!r.ok) {
    s.tries++;
    s.combo = 0;
    s.step = 0;
    s.item = deal(s);
    s.hint = { ask, kind: item.key, again: s.tries > 1 };
    ev.push(base);
    return;
  }
  s.hint = null;
  s.combo++;
  s.best = Math.max(s.best, s.combo);
  const mult = Math.min(4, 1 + Math.floor(s.combo / 3));
  s.gears += 5 * mult * (s.doubleT > 0 ? 2 : 1);
  gate.passed = 1;
  s.held = 0;
  ev.push({ type: "blast", lane: s.lane, z: gate.z }, { ...base, combo: s.combo, mult });
  if (s.step < item.steps.length - 1) s.step++;
  else {
    if (!s.tries) s.firstTry++;
    s.tries = 0;
    s.step = 0;
    s.at++;
    if (s.boss) s.bossHp = 1 - s.at / s.total;
    ev.push({ type: "crate", n: s.at, total: s.total, boss: s.boss });
    if (s.at === s.total) {
      s.done = 1;
      ev.push({ type: "stageDone", firstTry: s.firstTry, total: s.total, gears: s.gears, best: s.best });
      return;
    }
    s.item = null;
  }
  spawnSegment(s, gate.z + FEEL.afterGate);
}

/** Hit by a hazard: the shield takes it, otherwise a stumble and the combo is gone. */
function hit(s, o, ev) {
  if (s.shield) {
    s.shield = 0;
    o.gone = 1;
    ev.push({ type: "shieldPop", z: o.z, lane: o.lane });
    return;
  }
  s.stumbleT = FEEL.stumbleT;
  s.combo = 0;
  ev.push({ type: "stumble", kind: o.kind, z: o.z, lane: o.lane });
}

/** Advance the run by dt seconds; returns the events of this step. */
export function tick(s, dt) {
  const ev = s.pending.splice(0);
  if (s.done) return ev;
  const gate = nextGate(s);
  const speed = s.speed * s.boost * (s.stumbleT > 0 ? 0.45 : 1) * (gate && gate.z - s.dist < 12 ? 0.6 : 1);
  if (s.stumbleT > 0) s.stumbleT = Math.max(0, s.stumbleT - dt);
  if (s.slideT > 0) s.slideT = Math.max(0, s.slideT - dt);
  if (s.magnetT > 0) s.magnetT = Math.max(0, s.magnetT - dt);
  if (s.doubleT > 0) s.doubleT = Math.max(0, s.doubleT - dt);
  const before = s.dist;
  s.dist += speed * dt;
  // A shut gate is a wall with all the patience in the world.
  s.held = 0;
  if (gate && s.dist >= gate.z - FEEL.stop) {
    s.dist = Math.max(before, gate.z - FEEL.stop);
    s.held = 1;
  }
  // Lane easing and the jump arc.
  const tx = LANES[s.lane];
  s.x += (tx - s.x) * Math.min(1, dt * FEEL.laneRate);
  if (Math.abs(tx - s.x) < 0.01) s.x = tx;
  if (s.y > 0 || s.vy > 0) {
    s.vy -= FEEL.gravity * dt;
    s.y = Math.max(0, s.y + s.vy * dt);
    if (s.y === 0) {
      s.vy = 0;
      ev.push({ type: "land" });
    }
  }
  // The lane the player is mostly in decides what they meet.
  const lane = LANES.reduce(
    (best, lx, i) => (Math.abs(lx - s.x) < Math.abs(LANES[best] - s.x) ? i : best),
    0,
  );
  for (const o of s.objs) {
    if (o.gone || o.passed) continue;
    if (o.kind === "gear" && s.magnetT > 0 && o.z > before && o.z - s.dist < 6) o.lane = lane;
    if (!(o.z > before && o.z <= s.dist)) continue;
    if (o.lane !== lane) continue;
    if (o.kind === "gear") {
      o.gone = 1;
      s.gears += s.doubleT > 0 ? 2 : 1;
      ev.push({ type: "gear", z: o.z, lane });
    } else if (o.kind === "power") {
      o.gone = 1;
      if (o.power === "shield") s.shield = 1;
      if (o.power === "magnet") s.magnetT = 10;
      if (o.power === "double") s.doubleT = 10;
      ev.push({ type: "power", power: o.power });
    } else if (hazard(o.kind)) {
      const clear =
        (o.kind === "barrier" && s.y > 0.75) ||
        (o.kind === "pipe" && s.slideT > 0) ||
        (o.kind === "orb" && s.y > 0.9);
      if (!clear) hit(s, o, ev);
      else ev.push({ type: "dodge", kind: o.kind });
    }
  }
  // Forget what is well behind.
  if (s.objs.length > 80) s.objs = s.objs.filter((o) => o.z > s.dist - 20);
  return ev;
}

/** Stars for a finished stage: share of crates packed on the first try. */
export const stars = (firstTry, total) =>
  firstTry / total >= 0.9 ? 3 : firstTry / total >= 0.6 ? 2 : 1;
