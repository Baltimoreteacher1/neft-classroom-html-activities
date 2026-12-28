// Balance Breakout — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result:
//   use the Twin Crane to lift a 3 off BOTH pans -> x + 3 = 8 becomes x = 5
//   -> both pans lose the same weight -> the beam stays level, the crate now
//   stands alone, and the door listens for x.
//   Take a 3 off ONE pan -> the sides are no longer equal -> the beam tips
//   toward the heavier pan and the door's lock jams until balance returns.

import { FEEL, stepBody } from "../../runtime/physics.js";
import { q } from "../../runtime/sim.js";
import {
  balanced,
  beamText,
  boltFits,
  cancelAll,
  cancelPairs,
  compare,
  copies,
  crateFraction,
  equationText,
  exprItems,
  freshRoom,
  groupProblem,
  isolated,
  known,
  oneGroup,
  readEquation,
  saysClue,
  units,
  weight,
} from "./math.js";
import { FLOOR, LEVELS, PAN_DX } from "./levels.js";

/** The crane's heaviest block. */
export const CRANE_MAX = 20;
/** Groups or copies a machine can make. */
export const TIMES_MAX = 12;
/** More than this and the beam could not carry it: most crates, heaviest pan. */
const CRATES_MAX = 6;
/** A room built to be overloaded takes this many before the machine refuses. */
const CRATES_BIG = 24;
const WEIGHT_MAX = 200;
/** Wrong numbers of one kind before the room takes new ones: working it out pays, counting does not. */
const SLIPS = 2;
const TILT_PER_UNIT = 0.035;
const TILT_MAX = 0.32;

export const roomAt = (w, i) => w.rooms[i];
export const isLevel = (r) => balanced(r.left, r.right, r.x);
export const panOf = (r, pan) => (pan === "left" ? r.left : r.right);

/** The equation as the room writes it (a forged one keeps the student's own words and order). */
export const roomText = (r, sign = "=") =>
  r.text ? `${r.text} ${sign} ${r.tail || (r.right[0]?.v ?? 0)}` : equationText(r.left, r.right, sign);
/** What the beam is showing right now: the same sentence with =, < or >. */
export const roomShows = (r) => roomText(r, "<=>"[compare(r.left, r.right, r.x) + 1]);

/** The room the player is in. */
export function currentRoom(w) {
  const px = w.p.x + w.p.w / 2;
  let best = w.rooms[0];
  for (const r of w.rooms) if (px >= r.x0) best = r;
  return best;
}

/** A carried block weighs the player down: a lower jump and a slower run. */
function feelFor(w) {
  if (!w.carry) return FEEL;
  const v = Math.abs(w.carry.v || 0);
  const k = Math.max(0.72, 1 - 0.035 * v);
  return { ...FEEL, jump: FEEL.jump * k, run: FEEL.run * Math.max(0.8, k) };
}

function stepBeams(w) {
  for (const r of w.rooms) {
    // The beam tips toward the heavier pan, in proportion to the difference.
    const diff = weight(r.left, r.x) - weight(r.right, r.x);
    const target = Math.max(-TILT_MAX, Math.min(TILT_MAX, diff * TILT_PER_UNIT));
    r.av = q((r.av + (target - r.angle) * 0.02) * 0.9);
    r.angle = q(r.angle + r.av);
  }
}

/** Pan height (top of its plate) given the beam's angle: left goes down when heavier. */
export function panY(r, pan) {
  const lift = Math.sin(r.angle) * PAN_DX;
  return FLOOR - 70 + (pan === "left" ? lift : -lift);
}

function settleRoom(w, r, ev, before) {
  // A balloon and a block of the same size on one pan cancel out: they pop together.
  for (const pan of ["left", "right"]) {
    const items = panOf(r, pan);
    const kept = r.mode === "isolate" ? cancelAll(items) : cancelPairs(items);
    if (kept.length !== items.length) {
      items.length = 0;
      items.push(...kept);
      ev.push({ type: "pop", room: r.i, pan });
    }
  }
  const level = isLevel(r);
  const gate = w.solids[r.gate];
  if (before && !level) ev.push({ type: "tilt", room: r.i });
  if (!before && level) ev.push({ type: "level", room: r.i });
  const alone = level && isolated(r.left, r.right) ? 1 : 0;
  if (r.mode === "isolate" && !r.solved && alone && !r.alone)
    ev.push({
      type: "outcome",
      ok: true,
      key: "isolated",
      vars: {},
      mechanic: "isolate-x",
      lesson: lesson(w),
      detail: { eq: equationText(r.left, r.right) },
    });
  r.alone = alone;
}

/** Put a room back as it was built (with the crate it holds now) and drop any carried block. */
function resetRoom(w, r) {
  const L = r.init || LEVELS[w.level].rooms[r.i];
  const copy = (items) => items.map((it) => ({ ...it }));
  r.left = copy(L.left);
  r.right = copy(L.right);
  r.racks = L.racks.map((k) => ({ x: k.x, y: k.y, items: copy(k.items) }));
  r.tools = LEVELS[w.level].rooms[r.i].tools.slice();
  r.alone = 0;
  r.built = 0;
  r.text = r.tail = "";
  if (r.mode !== "make") r.trail = [];
  w.carry = null;
}

function step(w, mask, prevMask, ev) {
  stepBeams(w);
  const p = w.p;
  stepBody(p, w.solids, mask, prevMask, ev, feelFor(w));
  if (p.x < 0) p.x = 0;
  if (p.x > w.w - p.w) p.x = w.w - p.w;
  if (p.ground && w.tick % 20 === 0) {
    w.safe.x = p.x;
    w.safe.y = p.y;
  }
  if (p.y > w.h + 80) {
    p.x = w.safe.x;
    p.y = w.safe.y - 2;
    p.vx = p.vy = 0;
    ev.push({ type: "respawn" });
  }
  for (const c of w.checkpoints) {
    if (!c.hit && Math.abs(p.x + p.w / 2 - c.x) < 40) {
      c.hit = 1;
      ev.push({ type: "checkpoint", id: c.id });
    }
  }
  const e = w.exit;
  if (!w.done && w.rooms.every((r) => r.solved) && p.x + p.w > e.x && p.x < e.x + e.w) {
    w.done = 1;
    ev.push({ type: "complete" });
  }
}

const lesson = (w) => LEVELS[w.level].lesson;
const mech = (w) => (lesson(w) === "8-1" ? "equation-solution" : "equality-transform");

/** A change to ONE pan in a room that must stay level: the beam tips, and that is the outcome. */
function oneSided(w, r, ev, before, what) {
  if (r.mode === "isolate" && before && !isLevel(r)) {
    r.misses = (r.misses || 0) + 1;
    ev.push({
      type: "outcome",
      ok: false,
      key: "tilted",
      vars: { what, eq: beamText(r.left, r.right, r.x) },
      mechanic: mech(w),
      lesson: lesson(w),
      detail: { oneSided: what },
    });
  }
}

/** A move that did not work: nothing on the pans changes, and the hints open. */
function miss(w, r, ev, key, vars, detail, extra) {
  r.misses = (r.misses || 0) + 1;
  ev.push({
    type: "outcome",
    ok: false,
    key,
    vars,
    mechanic: "equality-transform",
    lesson: lesson(w),
    detail,
    ...extra,
  });
}

/** A machine move as it is stamped over the door: the student's own operation. */
function stamp(d) {
  return d.remove ? `−${d.remove}` : d.add ? `+${d.add}` : d.balloon ? `−${d.balloon}` : d.divide ? `÷${d.divide}` : `×${d.multiply}`;
}

/** Something true that is not a right or wrong answer: told, never counted. It opens the hints. */
function note(r, ev, key, vars) {
  r.tried = (r.tried || 0) + 1;
  ev.push({ type: "note", room: r.i, key, vars });
}

/** A legal move on both pans: `useful` when it brings x closer. One that does not is still legal, so it is no miss. */
function moved(w, r, ev, useful, key, away, vars, detail) {
  // On a tipped beam nothing is "still level": the same change twice keeps it tipped.
  if (!isLevel(r)) return note(r, ev, "stillTipped", { eq: beamText(r.left, r.right, r.x) });
  if (r.trail) r.trail.push(stamp(detail));
  if (r.trail?.length > 6) r.trail.shift();
  if (!useful) return note(r, ev, away, vars);
  ev.push({
    type: "outcome",
    ok: true,
    key,
    vars,
    mechanic: "equality-transform",
    lesson: lesson(w),
    detail,
  });
}

const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
/** Crates on both pans, counted in halves. */
const crates = (r) => (units(r.left) + units(r.right)) / 360;
function solveRoom(w, r, ev) {
  r.solved = 1;
  w.solids[r.gate].open = 1;
  ev.push({ type: "solved", room: r.i });
}

/** Count a wrong number of this kind. True when it is one too many for these numbers. */
function slip(r, kind) {
  r.slips ||= {};
  r.slips[kind] = (r.slips[kind] || 0) + 1;
  return r.slips[kind] >= SLIPS;
}

/** Give a room its next numbers: the same idea with another crate. */
function renumber(w, r) {
  const plan = LEVELS[w.level].rooms[r.i];
  const f = freshRoom(LEVELS[w.level].id, w.run | 0, r.i, r.crate, r.x);
  r.x = f.x;
  r.init = {
    left: f.left,
    right: f.right,
    racks: f.rackItems ? plan.racks.map((k, j) => ({ x: k.x, y: k.y, items: f.rackItems[j] })) : plan.racks,
  };
  if (f.clue) r.clue = f.clue;
  // The bolts already drawn stay drawn: only what the next one asks for moves with the crate.
  if (f.bolts) r.bolts = r.bolts ? r.bolts.map((b) => f.bolts.find((o) => o.k === b.k)) : f.bolts;
  r.slips = {};
  resetRoom(w, r);
}

function swap(w, r, ev) {
  r.crate = (r.crate || 0) + 1;
  renumber(w, r);
  ev.push({ type: "swap", room: r.i });
}

/** The wrong numbers tried in a room, as something that can be kept when time runs back. */
export const tallyOf = (r) => ({ crate: r.crate || 0, slips: { ...r.slips } });
/** The larger of two tallies: more changes of numbers, or more slips with the same ones. */
export function laterTally(a, b) {
  if (!a || !b) return a || b;
  if (a.crate !== b.crate) return a.crate > b.crate ? a : b;
  const slips = { ...a.slips };
  for (const [k, n] of Object.entries(b.slips)) slips[k] = Math.max(slips[k] || 0, n);
  return { crate: a.crate, slips };
}

/** A checkpoint saved by an older build: give its rooms what this one expects. */
export function upgradeWorld(w) {
  for (const r of w.rooms) {
    r.slips ||= {};
    r.crate ||= 0;
    r.used ||= [];
    r.drawn ||= 0;
    if (r.mode === "make" && !r.solved && !r.bolts) renumber(w, r);
  }
  return w;
}

function apply(w, a, ev) {
  const r = a.room !== undefined ? roomAt(w, a.room) : null;
  const before = r ? isLevel(r) : false;
  switch (a.type) {
    // After a rewind or a restart: the tries already spent in this room stay spent.
    case "recall": {
      const now = tallyOf(r);
      const t = laterTally(now, a.tally);
      if (r.solved) return;
      if (t.crate > now.crate) {
        r.crate = t.crate;
        renumber(w, r);
      }
      r.slips = { ...t.slips };
      return;
    }
    case "rackTake": {
      const rack = r.racks[a.rack];
      if (w.carry || !rack.items[a.index]) return;
      w.carry = rack.items.splice(a.index, 1)[0];
      ev.push({ type: "pickup" });
      return;
    }
    case "rackPut": {
      if (!w.carry) return;
      r.racks[a.rack].items.push(w.carry);
      w.carry = null;
      ev.push({ type: "putdown" });
      return;
    }
    case "take": {
      const items = panOf(r, a.pan);
      const it = items[a.index];
      if (w.carry || !it || it.k === "x" || it.k === "half" || it.k === "b") return;
      items.splice(a.index, 1);
      w.carry = it;
      ev.push({ type: "pickup" });
      oneSided(w, r, ev, before, `−${it.v}`);
      break;
    }
    case "put": {
      if (!w.carry) return;
      panOf(r, a.pan).push(w.carry);
      const v = w.carry.v;
      w.carry = null;
      ev.push({ type: "putdown" });
      oneSided(w, r, ev, before, `+${v}`);
      break;
    }
    case "craneRemove": {
      const li = r.left.findIndex((it) => it.k === "w" && it.v === a.v);
      const ri = r.right.findIndex((it) => it.k === "w" && it.v === a.v);
      if (li < 0 || ri < 0) {
        miss(w, r, ev, "craneNeedsBoth", { v: a.v }, { remove: a.v });
        return;
      }
      r.left.splice(li, 1);
      r.right.splice(ri, 1);
      ev.push({ type: "crane", room: r.i, v: a.v, dir: -1 });
      moved(w, r, ev, true, "craneRemoved", "", { v: a.v }, { remove: a.v });
      break;
    }
    case "craneAdd": {
      if (!whole(a.v, 1, CRANE_MAX)) return;
      if (Math.max(weight(r.left, r.x), weight(r.right, r.x)) + a.v > WEIGHT_MAX) {
        miss(w, r, ev, "tooHeavy", {}, { add: a.v });
        return;
      }
      // Adding moves toward x alone only when it cancels a balloon on x's side.
      // Several small blocks do as well as one: each takes part of its pull away.
      const pull = -known(units(r.left) ? r.left : r.right);
      const useful = a.v <= pull;
      r.left.push({ k: "w", v: a.v });
      r.right.push({ k: "w", v: a.v });
      ev.push({ type: "crane", room: r.i, v: a.v, dir: 1 });
      moved(w, r, ev, useful, a.v === pull ? "craneAdded" : "craneAddedPart", "craneAddedAway", { v: a.v }, { add: a.v });
      break;
    }
    case "craneBalloon": {
      if (!r.balloons || !whole(a.v, 1, CRANE_MAX)) return;
      if (Math.min(weight(r.left, r.x), weight(r.right, r.x)) - a.v < -WEIGHT_MAX) {
        miss(w, r, ev, "tooHeavy", {}, { balloon: a.v });
        return;
      }
      // Taking away moves toward x alone only when it cancels a block beside x.
      const useful = a.v <= known(units(r.left) ? r.left : r.right);
      r.left.push({ k: "b", v: a.v });
      r.right.push({ k: "b", v: a.v });
      ev.push({ type: "crane", room: r.i, v: a.v, dir: 1, balloon: 1 });
      moved(w, r, ev, useful, "balloonAdded", "balloonAddedAway", { v: a.v }, { balloon: a.v });
      break;
    }
    case "make": {
      if (r.mode !== "make" || r.solved || !r.ops.includes(a.op) || r.used?.includes(a.op)) return;
      const times = a.op === "*" || a.op === "/";
      if (!whole(a.n, times ? 2 : 1, times ? TIMES_MAX : CRANE_MAX) || !whole(a.total, 1, WEIGHT_MAX)) return;
      r.left = exprItems(a.op, "x", a.n);
      r.right = [{ k: "w", v: a.total }];
      r.alone = 0;
      const truth = isLevel(r);
      const bolt = r.bolts?.[r.drawn];
      const ok = truth && (!bolt || boltFits(bolt, a.total));
      const eq = roomShows(r);
      ev.push({ type: "build", room: r.i });
      let key = "makeOk";
      if (ok) {
        r.drawn = (r.drawn || 0) + 1;
        (r.used ||= []).push(a.op);
        (r.trail ||= []).push(eq);
        if (r.bolts && r.drawn < r.bolts.length) key = "makeNext";
      } else {
        r.misses = (r.misses || 0) + 1;
        // A true lock that does not suit the bolt is not a wrong number.
        key = truth ? "makeOther" : slip(r, "make") ? "makeSwap" : "makeWrong";
      }
      ev.push({
        type: "outcome",
        ok,
        key,
        vars: { eq, x: r.x },
        mechanic: "equation-solution",
        lesson: lesson(w),
        detail: { op: a.op, n: a.n, total: a.total, eq },
      });
      if (key === "makeSwap") swap(w, r, ev);
      if (key === "makeOk") solveRoom(w, r, ev);
      return;
    }
    case "forge": {
      if (r.mode !== "forge" || r.solved || r.built) return;
      const said = readEquation(a.text);
      if (said.error) return;
      const clue = r.clue;
      r.left = said.left.items;
      r.right = said.right.items;
      [r.text, r.tail] = said.text;
      const ok = saysClue(clue, said);
      const eq = roomShows(r);
      ev.push({ type: "build", room: r.i });
      // True for this crate, in words the clue did not use: nothing was got wrong.
      if (!ok && isLevel(r)) return note(r, ev, "forgeTrue", { eq });
      let key = "forgeOk";
      let misconception;
      if (!ok) {
        r.misses = (r.misses || 0) + 1;
        const [side, plain] = said.left.x ? [said.left, said.right] : [said.right, said.left];
        const placed = side.n === clue.n && plain.total === clue.total;
        const turned = placed && side.op === clue.op;
        if (turned) misconception = side.op === "/" ? "op-reversed-division" : "op-reversed-subtraction";
        key = slip(r, "forge") ? "forgeSwap" : turned ? "forgeOrder" : placed ? "forgeOp" : "forgeNumbers";
      }
      ev.push({
        type: "outcome",
        ok,
        key,
        vars: { eq },
        mechanic: "equation-solution",
        lesson: lesson(w),
        misconception,
        detail: { eq },
      });
      if (ok) r.built = 1;
      else if (key === "forgeSwap") swap(w, r, ev);
      return;
    }
    case "change": {
      const items = panOf(r, a.pan);
      const it = items[a.index];
      if (!it || it.k !== "w" || !whole(a.a, 1, WEIGHT_MAX) || !whole(a.b, 1, WEIGHT_MAX)) return;
      if (a.a + a.b !== it.v) {
        const vars = { a: a.a, b: a.b, sum: a.a + a.b, v: it.v };
        const again = slip(r, "split");
        miss(w, r, ev, again ? "splitSwap" : "splitWrong", vars, { split: it.v, into: [a.a, a.b] });
        if (again) swap(w, r, ev);
        return;
      }
      items.splice(a.index, 1, { k: "w", v: a.a }, { k: "w", v: a.b });
      r.trail?.push(`${a.a}|${a.b}`);
      if (r.trail?.length > 6) r.trail.shift();
      ev.push({ type: "change", room: r.i, pan: a.pan });
      break;
    }
    // Both machines work on the whole equation. The student says how many groups
    // or copies AND what the known weight on each pan becomes; the machine runs
    // only if that is what the pans really make.
    case "divide":
    case "double": {
      const divide = a.type === "divide";
      if (!whole(a.k, 2, TIMES_MAX)) return;
      const detail = { [divide ? "divide" : "multiply"]: a.k, left: a.left, right: a.right };
      if (divide) {
        const halves = r.tools.includes("doubler");
        for (const pan of ["left", "right"]) {
          const why = groupProblem(panOf(r, pan), a.k, halves, !!r.fine);
          if (!why) continue;
          const vars = { k: a.k, c: Math.abs(known(panOf(r, pan))) };
          miss(w, r, ev, why === "crates" ? "cannotCut" : "cannotShare", vars, detail);
          return;
        }
      } else {
        const heaviest = Math.max(weight(r.left, r.x), weight(r.right, r.x)) * a.k;
        if (crates(r) * a.k > (r.big ? CRATES_BIG : CRATES_MAX) * 2 || heaviest > WEIGHT_MAX) {
          miss(w, r, ev, "tooHeavy", {}, detail);
          return;
        }
      }
      for (const pan of ["left", "right"]) {
        const c = Math.abs(known(panOf(r, pan)));
        if (!c) continue;
        const n = a[pan] | 0;
        if (divide ? n * a.k === c : n === c * a.k) continue;
        const vars = { k: a.k, n, c, total: n * a.k };
        const again = slip(r, a.type);
        miss(w, r, ev, (divide ? "groups" : "copies") + (again ? "Swap" : "Wrong"), vars, detail);
        if (again) swap(w, r, ev);
        return;
      }
      const was = crateFraction(r.left, r.right);
      const make = divide ? oneGroup : copies;
      r.left = make(r.left, a.k);
      r.right = make(r.right, a.k);
      ev.push({ type: a.type, room: r.i, k: a.k });
      // Fewer crates or bigger pieces, and nothing traded for it: closer, in one press or in several.
      const now = crateFraction(r.left, r.right);
      const useful = now.n <= was.n && now.d <= was.d && now.n + now.d < was.n + was.d;
      const key = divide ? "divided" : now.d > 1 ? "multipliedPart" : "multiplied";
      const away = divide ? "dividedAway" : "multipliedAway";
      const vars = { k: a.k, eq: equationText(r.left, r.right) };
      moved(w, r, ev, useful, key, away, vars, detail);
      break;
    }
    case "reset":
      if (r.solved) return;
      resetRoom(w, r);
      ev.push({ type: "reset", room: r.i });
      break;
    case "keypad": {
      if (r.solved) return;
      if (r.mode === "make") return;
      const forge = r.mode === "forge";
      const level = isLevel(r);
      const ready = forge ? !!r.built : level && (r.mode === "keypad" || isolated(r.left, r.right));
      const ok = ready && a.value === r.x;
      const eq = roomText(r);
      const vars = { value: a.value, eq };
      let key = ok ? "keypadOk" : forge && !r.built ? "keypadNotBuilt" : !level ? "keypadTilted" : !ready ? "keypadNotAlone" : "keypadWrong";
      let misconception;
      let again = false;
      if (!ok && ready) {
        const given = [...r.left, ...r.right]
          .filter((it) => it.k === "w")
          .reduce((s, it) => s + it.v, 0);
        const plain = units(r.left) || r.left.some((it) => it.k === "nx" || it.k === "inv") ? r.right : r.left;
        if (a.value === weight(plain, r.x) || a.value === given)
          misconception = "equation-answered-with-given-number";
        // First the method, then other numbers. What a side comes to is never said: it can be x itself.
        again = slip(r, "door");
        if (again) key = forge ? "keypadSwapClue" : "keypadSwap";
      }
      if (!ok) r.misses = (r.misses || 0) + 1;
      ev.push({
        type: "outcome",
        ok,
        key,
        vars,
        mechanic: "equation-solution",
        lesson: lesson(w),
        misconception,
        detail: { value: a.value, eq },
      });
      if (again) swap(w, r, ev);
      if (ok) solveRoom(w, r, ev);
      return;
    }
    case "travel": {
      w.p.x = a.x - w.p.w / 2;
      w.p.y = FLOOR - w.p.h;
      w.p.vx = w.p.vy = 0;
      w.safe.x = w.p.x;
      w.safe.y = w.p.y;
      return;
    }
  }
  if (r) settleRoom(w, r, ev, before);
}

export const rules = { step, apply };
