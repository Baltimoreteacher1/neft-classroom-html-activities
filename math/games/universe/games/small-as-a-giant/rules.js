// Small as a Giant — the simulation rules. No DOM, deterministic (sim.js).
//
// Tuck's size is one exact fraction, w.size. Everything about moving comes from
// it: how fast, how high, how heavy, what holds the weight, what fits.

import { stepBody } from "../../runtime/physics.js";
import { IN, q, rand } from "../../runtime/sim.js";
import { BODY_H, BODY_W, CEIL, fitWall, HOME, openTo, renumber, setTarget, U } from "./levels.js";
import { cmp, diagnose, diagnosePart, frac, num, parseEntry, parsePart, percentOf, within } from "./math.js";

/** The change, in ticks: the stalk grows or the door bar slides, then wrap, count, wind up, whoosh, settle. */
export const MORPH = { grow: 84, wrap: 30, count: 30, wind: 14, whoosh: 15, settle: 32 };
const GO = MORPH.wrap + MORPH.count + MORPH.wind;
const DROOP = 60;
/** Smaller than this and Tuck is a speck that the draft blows straight back. */
export const SPECK = 1.5;
/** The plank comes to rest, then the lamp decides. */
export const HOLD = { rest: 34, slide: 78 };
export const DIVE = { fall: 18, stay: 118, out: 150 };
export const END = { home: 80, wake: 250 };

export const tall = (w) => num(w.size);

// ---------- how a Tuck of height h moves ----------
export const jumpHeight = (h) => 4.5 * h ** 0.6; // cm
export const runSpeed = (h) => 22 * h ** 0.55; // cm per second
/** 0 at 3 cm, 1 at 300 cm: fluff to furniture. */
export const bigness = (h) => Math.min(1, Math.max(0, Math.log(h / 3) / Math.log(100)));
const FEEL = { jumpCut: 0.45, coyote: 7, buffer: 8, dash: 0, dashTicks: 0, dashCooldown: 9e9 };
export function feelFor(h) {
  const big = bigness(h);
  const up = 12 + 15 * big; // ticks to the top of a jump: a hop, or a heave
  const H = jumpHeight(h) * U;
  FEEL.gravity = (2 * H) / (up * up);
  FEEL.jump = (-2 * H) / up;
  FEEL.maxFall = (45 * (h / 3) ** 0.68 * U) / 60; // a small Tuck drifts down like fluff
  FEEL.run = (runSpeed(h) * U) / 60;
  FEEL.accel = FEEL.run / (4 + 24 * big);
  FEEL.airAccel = FEEL.accel * (0.85 - 0.4 * big);
  FEEL.friction = 0.55 + 0.33 * big; // a big one takes a few steps to stop
  return FEEL;
}

// ---------- where things are, in cm ----------
export function roomAt(w, cm) {
  let r = w.rooms[0];
  for (let i = 1; i < w.rooms.length; i++) if (cm >= w.rooms[i].x0) r = w.rooms[i];
  return r;
}
export const centerCm = (w) => (w.p.x + w.p.w / 2) / U;
export const feetCm = (w) => -(w.p.y + w.p.h) / U;
export const currentRoom = (w) => roomAt(w, centerCm(w));
/** The arch a borrowing in this room is really for: past a looking-glass doorway, the next one. */
export const goalGate = (w, r) => (r.gate.type === "mirror" ? w.rooms[r.i + 1].gate : r.gate);
/** Where Tuck stands to carry the near end of Bo's plank, and where Bo stands, in cm. */
export const plankAt = (g) => g.x + g.thick * 0.24;
export const boAt = (g) => g.x + g.thick - 2 - Math.min(g.thick * 0.2, num(g.hi) * 0.3);
/** How far under the boards the little rooms are. */
export const nookDepth = (n) => Math.max(12, n.gap * 3.4);

// ---------- the change of size ----------
/** Name and 0..1 progress of a change, written into a caller-owned object. */
export function phase(m, out) {
  let k = m.t;
  const at = (name, len) => {
    out.name = name;
    out.u = Math.min(1, k / len);
  };
  if (m.lead) {
    if (k < MORPH.grow) return at("grow", MORPH.grow);
    k -= MORPH.grow;
    if (m.fit === "stalk" || m.fit === "bar") return at("droop", DROOP);
  }
  for (const name of PHASES) {
    if (k < MORPH[name]) return at(name, MORPH[name]);
    k -= MORPH[name];
  }
  out.name = "settle";
  out.u = 1;
}
const PHASES = ["wrap", "count", "wind", "whoosh", "settle"];

function setSize(w, size) {
  const p = w.p;
  const h = num(size);
  const cx = p.x + p.w / 2;
  const feet = p.y + p.h;
  w.size = size;
  p.w = q(h * U * BODY_W);
  p.h = q(h * U * BODY_H);
  p.x = q(cx - p.w / 2);
  p.y = q(feet - p.h);
  p.vx = p.vy = 0;
  // Growing beside a wall moves Tuck off it, never into it.
  const r = roomAt(w, cx / U);
  const right = r.gate.x * U;
  const left = r.x0 * U;
  if (cx < right && p.x + p.w > right - 1) p.x = q(right - p.w - 1);
  if (cx > left && p.x < left + 1) p.x = q(left + 1);
}

/** Where Tuck ends up beside a thing on the floor, so neither hides the other. */
const WIDE = {
  thimble: 0.38, mug: 0.4, bottle: 0.21, jug: 0.27, matchbox: 0.3, teapot: 0.5, pot: 0,
  ladder: 0.2, broom: 0.17, candle: 0.26, boot: 0.42, clock: 0.42,
};
function aside(w, o, h) {
  const cx = centerCm(w);
  const t = o.thing >= 0 ? w.rooms[o.room].things[o.thing] : null;
  if (!t || t.up || t.kind === "mirror") return cx;
  const gap = (t.cm ? num(t.cm) * WIDE[t.kind] : 7) + h * 0.32;
  if (Math.abs(cx - t.x) >= gap) return cx;
  const r = w.rooms[o.room];
  const left = t.x - gap;
  const right = t.x + gap;
  const side = cx > t.x && right + h * 0.24 < r.gate.x ? right : left;
  return q(side - h * 0.24 > r.x0 ? side : right + h * 0.24 < r.gate.x ? right : cx);
}

/** Begin a change. Decided here, shown over the next ticks. */
function beginMorph(w, o, ev) {
  const top = CEIL - Math.max(0, feetCm(w));
  const h = num(o.to);
  const stalk = o.stalk ? 1 : 0;
  const bar = o.bar ? 1 : 0;
  w.morph = {
    t: 0,
    from: w.size,
    to: o.to,
    p: o.p,
    whole: o.whole,
    room: o.room,
    thing: o.thing,
    stalk,
    bar,
    lead: stalk | bar, // something else happens before the tail wraps
    barFrom: o.barFrom || 1,
    fit: bar && num(o.bar) > CEIL ? "bar" : stalk && num(o.whole) > CEIL ? "stalk" : h > top ? "roof" : h < SPECK ? "speck" : "ok",
    top,
    aside: aside(w, o, Math.min(top, h)),
  };
  w.p.vx = w.p.vy = 0;
  ev.push({ type: bar ? "slide" : stalk ? "grow" : "wrap", room: o.room, thing: o.thing });
}

function stepMorph(w, ev) {
  const m = w.morph;
  const base = m.lead ? MORPH.grow : 0;
  const k = ++m.t - base;
  if (m.fit === "stalk" || m.fit === "bar") {
    const r = w.rooms[m.room];
    if (k === (m.bar ? -MORPH.grow / 2 : 0)) {
      if (m.bar) r.hole = 1;
      ev.push({ type: "roofhit", x: m.bar ? r.gate.x + r.gate.thick / 2 : r.things[m.thing].x });
    }
    if (k === DROOP) {
      w.morph = null;
      if (m.bar) {
        setTarget(w, r, r.pick);
      }
      fail(w, r, m.bar ? "barRoof" : "stalkRoof", ev);
      w.borrow.void = 1;
    }
    return;
  }
  const up = cmp(m.to, m.from);
  if (m.lead && k === 0) ev.push({ type: "wrap", room: m.room, thing: m.thing });
  if (k === MORPH.wrap) ev.push({ type: "count" });
  if (k === MORPH.wrap + MORPH.count) ev.push({ type: "wind", up });
  if (k === GO) ev.push({ type: "whoosh", up, h: num(m.to) });
  if (k > GO && k <= GO + MORPH.whoosh) w.p.x = q(w.p.x + (m.aside - centerCm(w)) * U / (GO + MORPH.whoosh - k + 1));
  if (k === GO + MORPH.whoosh) {
    if (m.fit === "ok") setSize(w, m.to);
    else ev.push({ type: m.fit === "roof" ? "roofhit" : "puff" });
    ev.push({ type: "settle", h: tall(w), up });
  }
  if (k >= GO + MORPH.whoosh + MORPH.settle) {
    w.morph = null;
    if (m.fit !== "ok") {
      // Tuck is still the old size, so there is nothing here to try at the arch.
      fail(w, currentRoom(w), m.fit, ev);
      if (w.borrow) w.borrow.void = 1;
    }
  }
}

// ---------- what the world says about a size ----------
const mechanicOf = (b) =>
  b.kind === "part" ? "set-part" : b.label ? "match-form" : b.kind === "pot" ? "grow-whole" : b.kind === "mirror" ? "mirror-percent" : "borrow-percent";

const NONE = { key: "" };
/** The world stopped a right-sized Tuck for another reason: no idea about percents to name. */
const PLAIN = ["beam", "handle"];
/** What Tuck can say again about a size that has already been counted. */
const AGAIN = ["tall", "short", "barLow", "barHigh", "beam", "handle", "tiltBo", "tiltTuck"];
/** Is Tuck's size one that was borrowed for this arch? Not left over, and not a change that failed. */
export const fresh = (w, r) => !!w.borrow && !w.borrow.void && w.borrow.used !== r.i;
/** A wrong size, met by the world: one miss for each thing borrowed, however often it is met. */
function fail(w, r, where, ev) {
  const b = w.borrow;
  if (!b) return;
  if (b.missed) {
    if (AGAIN.includes(where)) ev.push({ type: "say", who: "wren", key: where });
    return;
  }
  b.missed = 1;
  r.misses++;
  w.rooms[b.room].misses = Math.max(w.rooms[b.room].misses, 1);
  const why = PLAIN.includes(where) ? NONE : b.kind === "part" ? diagnosePart(b.bar, b.p, b.whole) : diagnose(b);
  ev.push({
    type: "outcome",
    ok: false,
    key: why.key || where,
    where,
    vars: b.vars,
    mechanic: mechanicOf(b),
    misconception: why.tag,
    detail: b.detail,
  });
}

function pass(w, r, key, ev) {
  r.solved = 1;
  ev.push({ type: "opened", room: r.i });
  const b = w.borrow;
  if (b) ev.push({ type: "outcome", ok: true, key, vars: b.vars, mechanic: mechanicOf(b), detail: b.detail });
  if (w.wakes && r.i === w.rooms.length - 1) {
    w.woke = 1;
    ev.push({ type: "wake" });
  }
}

/** The arch, meeting whoever is standing in it or pushing against it. */
function judge(w, mask, ev) {
  const p = w.p;
  const r = currentRoom(w);
  const g = r.gate;
  const gx = g.x * U;
  const right = p.x + p.w;
  if (r.solved || right < gx - U) return;
  // A size left over from an earlier room is not an answer to this one.
  const mine = fresh(w, r);
  const seen = `${r.i}|${w.size.n}/${w.size.d}|${r.pick}|${g.bar ? num(g.bar) : 0}`;
  const open = openTo(g);
  if (tall(w) > open + 1e-9) {
    if (w.judged === seen || (!(mask & IN.RIGHT) && !w.guided && right <= gx)) return;
    w.judged = seen;
    ev.push({ type: "bump", x: g.x, up: open });
    if (g.type === "bar" && !g.bar) ev.push({ type: "say", who: "wren", key: "barDown" });
    else if (mine) fail(w, r, g.type !== "bar" ? "tall" : cmp(w.size, g.bar) > 0 ? "barLow" : "beam", ev);
    else ev.push({ type: "say", who: "wren", key: "needSize" });
    return;
  }
  if (g.type === "mirror") {
    if (!mine) {
      // The glass lets nobody through by accident: first a size has to be chosen in this room.
      if (right <= gx) return;
      p.x = q(gx - p.w);
      p.vx = 0;
      if (w.judged !== seen) ev.push({ type: "say", who: "wren", key: "needSize" });
      w.judged = seen;
      return;
    }
    if (p.x + p.w / 2 < gx + g.thick * U * 0.5) return;
    r.solved = 1;
    ev.push({ type: "opened", room: r.i });
    p.x = q(gx + (g.thick + 6) * U - p.w / 2);
    beginMorph(w, { to: percentOf(g.pct, w.size), p: g.pct, whole: w.size, room: r.i, thing: -1 }, ev);
    return;
  }
  if (g.type === "plank") {
    if (!p.ground || Math.abs(feetCm(w)) > 0.1 || w.judged === seen) return;
    if (centerCm(w) < plankAt(g) - 0.5 && right < (g.x + g.thick - 2.6) * U) return;
    w.judged = seen;
    if (!mine) return ev.push({ type: "say", who: "wren", key: "needSize" });
    w.hold = { t: 0, room: r.i, from: q(p.x) };
    p.vx = p.vy = 0;
    ev.push({ type: "plank" });
    return;
  }
  // Feet on the plate AND head at the bell, both at once: a jump never closes the circuit.
  if (!p.ground || Math.abs(feetCm(w)) > 0.1 || right < (g.x + g.thick - 2.6) * U) return;
  const bar = g.type === "bar";
  const met = bar ? cmp(w.size, g.bar) === 0 : within(w.size, g.lo, g.hi);
  const reach = !g.handle || cmp(w.size, g.handle) >= 0;
  if (met && reach && mine) {
    w.solids[g.door].open = 1;
    pass(w, r, bar ? "barOk" : w.borrow?.kind === "pot" ? "potOk" : g.type === "span" ? "spanOk" : "latchOk", ev);
    return;
  }
  if (w.judged === seen) return;
  w.judged = seen;
  if (mine) fail(w, r, bar ? (met ? "handle" : "barHigh") : "short", ev);
  else ev.push({ type: "say", who: "wren", key: "needSize" });
}

/** Tuck under the near end of the plank, Bo under the far one: level, or not. */
function stepHold(w, ev) {
  const o = w.hold;
  const r = w.rooms[o.room];
  const g = r.gate;
  const to = plankAt(g) * U - w.p.w / 2;
  o.t++;
  w.p.x = q(o.from + (to - o.from) * Math.min(1, o.t / 12));
  if (o.t === HOLD.rest) ev.push({ type: "rest", ok: cmp(w.size, g.hi) === 0 });
  if (o.t < HOLD.slide) return;
  w.hold = null;
  const side = cmp(w.size, g.hi);
  if (side) r.tipped = 1;
  if (side) return fail(w, r, side > 0 ? "tiltBo" : "tiltTuck", ev);
  w.solids[g.door].open = 1;
  pass(w, r, "plankOk", ev);
}

// ---------- discoveries a wrong size makes: a light goes on, nothing is scored ----------
function explore(w, ev) {
  const n = currentRoom(w).nook;
  if (!n || n.found) return;
  const h = tall(w);
  const off = Math.abs(centerCm(w) - n.x);
  if (n.type === "high") {
    if (h < n.min || off > h * 0.4) return;
    n.found = 1;
    ev.push({ type: "found", what: n.what, x: n.x, up: n.min });
  } else if (h * 0.6 < n.gap && w.p.ground && feetCm(w) < 0.1 && off < n.gap * 0.4 + runSpeed(h) / 60) {
    n.found = 1;
    w.dive = { t: 0, room: currentRoom(w).i, face: w.p.face || 1 };
    w.p.vx = w.p.vy = 0;
    ev.push({ type: "dive" });
  }
}

/** Under the boards and out again, on rails: no jump to miss, no way to get stuck. */
function stepDive(w, ev) {
  const d = w.dive;
  const n = w.rooms[d.room].nook;
  const p = w.p;
  const deep = nookDepth(n) * U;
  let cx = n.x * U;
  let y = deep;
  d.t++;
  if (d.t <= DIVE.fall) y = deep * (d.t / DIVE.fall) ** 2;
  else if (d.t > DIVE.stay) {
    // Off the sofa spring, up through the boards and over to the far side.
    const u = (d.t - DIVE.stay) / (DIVE.out - DIVE.stay);
    y = deep * (1 - u) - Math.sin(u * Math.PI) * (n.gap * 2.4 + tall(w)) * U;
    cx += u * u * (n.gap * 1.6 + tall(w)) * U * d.face;
  }
  if (d.t === DIVE.fall) ev.push({ type: "found", what: n.what, x: n.x, up: -nookDepth(n) });
  if (d.t === DIVE.stay) ev.push({ type: "spring" });
  p.x = q(cx - p.w / 2);
  p.y = q((d.t >= DIVE.out ? 0 : y) - p.h);
  p.ground = d.t > DIVE.fall && d.t < DIVE.stay ? 1 : 0;
  if (d.t >= DIVE.out) w.dive = null;
}

// ---------- climbing ----------
/** On the thread: hold up (or jump) to climb, down to slide, sideways to let go. */
function stepClimb(w, mask, prev, ev) {
  const p = w.p;
  const h = tall(w);
  const up = mask & (IN.UP | IN.JUMP);
  if (w.climb < 0) {
    if (!up) return false;
    for (let i = 0; i < w.ropes.length && w.climb < 0; i++) {
      const o = w.ropes[i];
      if (h <= o.max && Math.abs(centerCm(w) - o.x) < Math.max(1.6, h * 0.5) && feetCm(w) < o.up - 0.5)
        w.climb = i;
    }
    if (w.climb < 0) return false;
  }
  const o = w.ropes[w.climb];
  const side = mask & (IN.LEFT | IN.RIGHT) & ~prev;
  const v = (runSpeed(h) * 0.5 * U) / 60;
  p.vx = 0;
  p.ground = 0;
  p.x = q(p.x + (o.x * U - p.w / 2 - p.x) * 0.35);
  p.vy = q(up ? -v : mask & IN.DOWN ? v : 0);
  p.y = q(p.y + p.vy);
  if (p.vy) w.stride = q((w.stride + v / (h * U * 0.8)) % 1000);
  if (feetCm(w) >= o.up) {
    p.y = q(-o.up * U - p.h);
    p.x = q(p.x + h * 0.4 * U);
    p.vy = 0;
    p.ground = 1;
    w.climb = -1;
  } else if (feetCm(w) <= 0) {
    p.y = -p.h;
    w.climb = -1;
  } else if (side) {
    p.face = side & IN.RIGHT ? 1 : -1;
    p.vx = p.face * v;
    w.climb = -1;
  }
  if (w.climb < 0) ev.push({ type: "letgo" });
  return true;
}

function step(w, mask, prev, ev) {
  if (w.end) {
    mask = 0;
    if (++w.end >= (w.wakes ? END.wake : END.home) && !w.done) {
      w.done = 1;
      ev.push({ type: "complete" });
    }
  }
  for (const r of w.rooms) if (r.solved && r.lit < 60) r.lit++;
  if (w.morph) return stepMorph(w, ev);
  if (w.dive) return stepDive(w, ev);
  if (w.hold) return stepHold(w, ev);
  if (stepClimb(w, mask, prev, ev)) return;
  const p = w.p;
  const h = tall(w);

  // A big body has to gather itself: the jump leaves the floor a beat after the press.
  let m = mask & ~IN.DASH;
  let pm = prev;
  if (h > 90 && !w.crouch && m & IN.JUMP && !(prev & IN.JUMP) && p.ground)
    w.crouch = 4 + Math.round(Math.min(6, h / 50));
  if (w.crouch > 0) {
    w.crouch--;
    m = w.crouch ? m & ~IN.JUMP : m | IN.JUMP;
    pm = prev & ~IN.JUMP;
  }
  stepBody(p, w.solids, m, pm, ev, feelFor(h));
  if (p.ground && Math.abs(p.vx) > 0.01) {
    const before = Math.floor(w.stride * 2);
    w.stride = q((w.stride + Math.abs(p.vx) / (h * U * 0.62)) % 1000);
    if (before !== Math.floor(w.stride * 2)) ev.push({ type: "step", h, x: centerCm(w) });
  }

  const r = currentRoom(w);
  if (w.at !== r.i) {
    w.at = r.i;
    if (r.things.length && w.borrow) w.borrow.used = w.borrow.room === r.i ? -1 : r.i;
    if (r.i > 0) ev.push({ type: "checkpoint", id: `room${r.i}` });
  }
  judge(w, mask, ev);
  w.guided = 0;
  if (!w.morph) explore(w, ev);
  if (!w.end && centerCm(w) > w.exit && w.rooms.every((x) => x.solved)) {
    w.end = 1;
    ev.push({ type: "home" });
  }
}

// ---------- decisions ----------
/** Back to the doormat: Tuck's own size, every loan returned, every arch in the group shut again. */
function doormat(w, r) {
  const rooms = w.rooms.filter((x) => x.group === r.group);
  const first = rooms[0];
  const spent = rooms.some((x) => x.things.some((t) => t.spent));
  for (const x of rooms) {
    for (const t of x.things) {
      t.spent = 0;
      t.grown = null;
    }
    x.solved = x.lit = x.tipped = 0;
    if (x.gate.door >= 0) w.solids[x.gate.door].open = 0;
    if (x.gate.bar) setTarget(w, x, x.pick);
  }
  w.borrow = w.claim = null;
  w.judged = "";
  w.climb = -1;
  w.at = first.i;
  setSize(w, frac(HOME));
  w.p.x = q((first.rug + 16) * U - w.p.w / 2);
  w.p.y = q(-w.p.h);
  w.p.face = 1;
  w.p.ground = 1;
  if (!spent || ++first.resets % 2) return 0;
  // Two tries at these numbers. The idea stays; the numbers do not.
  renumber(w, rooms);
  return 1;
}

function apply(w, a, ev) {
  const r = w.rooms[a.room ?? w.at];
  if (w.morph || w.dive || w.hold) return;
  switch (a.type) {
    case "borrow": {
      const t = r.things[a.thing];
      const v = t?.dial === "one" ? parsePart(a.value) : parseEntry(a.value);
      if (!t || t.spent || !v) return;
      const part = t.carved === 1;
      const pot = t.kind === "pot";
      const mirror = t.kind === "mirror";
      const p = pot || part ? t.pct : v;
      const whole = pot ? v : mirror ? w.size : t.cm;
      const g = goalGate(w, r);
      // Before a looking-glass doorway, the size to leave with is the one BEFORE the glass.
      const glass = r.gate.type === "mirror" ? r.gate.pct : null;
      const before = (x) => (glass ? { n: x.n * 100 * glass.d, d: x.d * glass.n } : x);
      const last = w.borrow;
      const claim = a.claim ? parseEntry(a.claim) : null;
      t.spent = 1;
      if (pot) t.grown = v;
      const rest = r.gate.bar ? num(r.gate.bar) : 1;
      if (part) {
        r.gate.bar = r.gate.lo = r.gate.hi = v;
        fitWall(w, r);
      }
      w.claim = claim && { cm: num(claim), room: r.i };
      w.judged = "";
      r.tipped = 0;
      w.p.face = t.x * U >= w.p.x + w.p.w / 2 ? 1 : -1;
      w.borrow = {
        room: r.i,
        kind: part ? "part" : pot ? "pot" : mirror ? "mirror" : "thing",
        p,
        whole,
        prev: last ? (last.kind === "mirror" ? last.prev : last.whole) : null,
        lo: before(g.lo),
        hi: before(g.hi),
        back: mirror && last?.kind === "mirror" ? last.p : null,
        label: g.tag && { ...g.tag, same: t.kind === g.of ? 1 : 0 },
        rung: g.rung && t.kind === g.rungOf ? g.rung : null,
        dial: t.dial,
        bar: part ? v : null,
        used: -1,
        vars: { p: num(p), w: mirror ? 0 : num(whole), t: num(g.hi), what: t.kind, glass: glass ? 1 : 0, x: a.value },
        detail: { thing: t.kind, typed: num(v), target: [num(g.lo), num(g.hi)], claim: claim && num(claim) },
      };
      beginMorph(
        w,
        { to: percentOf(p, whole), p, whole, room: r.i, thing: a.thing, stalk: pot, bar: part ? v : null, barFrom: rest },
        ev,
      );
      return;
    }
    case "doormat":
      ev.push({ type: "doormat", changed: doormat(w, r) });
      return;
    case "renumber":
      for (let i = 0; i < (a.salt | 0); i++) rand(w);
      renumber(w, a.all ? w.rooms : w.rooms.filter((x) => x.group === r.group));
      return;
    case "travel":
      w.p.x = q(a.x - w.p.w / 2);
      w.p.y = q(a.y - w.p.h);
      w.p.vx = w.p.vy = 0;
      w.p.ground = 1;
      w.p.face = 1;
      w.climb = -1;
      w.guided = 1;
      return;
  }
}

export const rules = { step, apply };
