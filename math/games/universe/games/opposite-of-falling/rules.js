// The Opposite of Falling — the simulation rules. No DOM, deterministic (sim.js).
//
// The student sets an act on the stage; "Let go" hands the whole setting over as one
// action. From then on the act runs by itself: the exact numbers decide who is caught,
// what rings and who is lit, and `run.t` counts the ticks the picture is drawn from.

import { IN } from "../../runtime/sim.js";
import { CAUGHT, NET, passes, TOP, WIND } from "./geo.js";
import { diagnose } from "./diagnose.js";
import { endOf, freshAct, outside, slots, spotOk, touched } from "./levels.js";
import { abs, cmp, eq, fr, neg, num } from "./math.js";

const T = (s) => Math.round(s * 60);
/** The turn at the far end of a there-and-back swing. */
export const TURN = 0.34;
/** From one far end to the next, when nobody is meant to be there yet. */
export const LAP = TURN + TOP - WIND;
/** Seconds the ladder takes to roll out on its rope. */
export const ROLL = 1.1;
/** The light's walk from the left edge to the right one, in seconds. */
export const WALK = 6.2;
export const LEAD = 0.9;
/** When the light is over place v. */
export const litAt = (v, range) => LEAD + (WALK * (num(v) + range + 1)) / (2 * range + 2);

/** Settings come from the page: keep only what an act can use, as exact numbers. */
export function clean(act, set) {
  const out = { at: {}, chalk: 1, rope: null, side: set.side > 0 ? 1 : -1, cue: [] };
  if (act.chalk) out.chalk = Math.max(1, Math.min(12, Math.round(set.chalk) || 1));
  for (const s of slots(act)) {
    const v = set.at?.[s.id];
    if (!v || !Number.isInteger(v.n) || !(v.d > 0) || out.chalk % fr(v.n, v.d).d) return null;
    out.at[s.id] = fr(v.n, v.d);
  }
  if (act.type === "rope") {
    if (!set.rope || !Number.isInteger(set.rope.n)) return null;
    out.rope = fr(set.rope.n, set.rope.d);
    if (act.target) out.side = act.target.n > 0 ? 1 : -1;
    else if (act.side) out.side = act.side;
  }
  if (act.type === "cue") {
    if (set.cue?.length !== 4 || set.cue.some((v) => !v)) return null;
    out.cue = set.cue.map((v) => fr(v.n, v.d));
  }
  return out;
}

/** What the mathematics makes of a setting: who starts where, who is caught, what is touched. */
export function judge(act, set, lit = [], swings = 0) {
  const r = { ok: true, flyers: [], touched: [], lit: null, order: null, last: true };
  if (act.type === "fly") {
    for (const f of act.flyers) {
      const start = set.at[`bar-${f.who}`] || fr(f.start.n, f.start.d);
      // Swings after the first: a hoop act comes back once, a sign with brackets says how often.
      const back = f.call === "back" ? 1 : (f.turns || 1) - 1;
      // Someone the student does not place is already standing at the right spot for the call.
      const cat = set.at[`cat-${f.who}`] || endOf(f);
      const far = neg(start);
      const caught = eq(cat, back % 2 ? start : far) && !(act.traps || []).some((t) => eq(t, cat));
      const o = { who: f.who, start, cat, caught: caught ? 1 : 0, back };
      if (f.call === "back") {
        o.hoop = set.at.hoop;
        o.burst = eq(o.hoop, far) ? 1 : 0;
      }
      r.flyers.push(o);
      if (!caught || o.burst === 0) r.ok = false;
    }
    const [a, b, c] = r.flyers;
    if (act.key === "trap") {
      a.sink = act.traps.some((t) => eq(t, a.start)) ? 1 : 0;
      a.hole = act.traps.some((t) => eq(t, a.cat)) ? 1 : 0;
      a.short = cmp(abs(a.start), act.reach) < 0 ? 1 : 0;
      if (a.sink || a.short) r.ok = false;
    } else if (act.key === "plan") {
      // Arrivals: Brasa left of Rana, Luz right of Rana; nobody starts right of the limit.
      r.order = [cmp(neg(b.start), neg(a.start)) < 0, cmp(neg(c.start), neg(a.start)) > 0].map(Number);
      r.over = [b, c].map((f) => (cmp(f.start, act.limit) > 0 ? 1 : 0));
      if (r.order.includes(0) || r.over.includes(1)) r.ok = false;
    } else if (act.key === "middle") {
      r.order = [cmp(c.start, a.start) > 0 && cmp(c.start, b.start) < 0 ? 1 : 0];
      if (!r.order[0]) r.ok = false;
    }
  } else if (act.type === "rope") {
    const L = set.rope;
    r.back = L.n < 0 ? 1 : 0;
    r.none = L.n === 0 ? 1 : 0;
    const start = fr(set.side * L.n, L.d);
    const cat = act.target ? neg(act.target) : neg(start);
    r.flyers.push({ who: "brasa", start: r.back ? fr(0) : start, cat, caught: !r.back && eq(cat, neg(start)) ? 1 : 0, back: 0 });
    if (act.target) r.ok = !r.back && eq(L, abs(act.target));
    else if (act.ring) {
      r.touched = touched([...act.ring, act.spare], r.back ? fr(-1) : L).map(Number);
      r.ok = !r.back && r.touched[0] === 1 && r.touched[1] === 1 && !r.touched[2];
    } else {
      r.touched = touched(act.lamps, r.back ? fr(-1) : L).map(Number);
      r.lit = act.lamps.map((_, i) => (lit[i] ? 1 : 0) ^ r.touched[i]);
      r.last = swings === 1;
      r.ok = r.lit.every((on, i) => !!on === act.goal.includes(i));
    }
  } else {
    const all = act.cast.map((c) => ({ who: c.who, at: c.at }));
    if (act.type === "spot") {
      r.at = set.at.tejo;
      r.ok = spotOk(act, r.at);
      r.out = outside(act, r.at) ? 1 : 0;
      all.push({ who: "tejo", at: r.at });
    } else {
      const right = act.cast.map((c) => c.at).sort(cmp);
      r.ok = set.cue.every((v, i) => eq(v, right[i]));
      r.wrote = set.cue.map((v) => act.cast.find((c) => eq(c.at, v))?.who || "");
    }
    r.order = all.sort((a, b) => cmp(a.at, b.at)).map((c) => c.who);
  }
  return r;
}

const passed = (run, type) => (run ? run.cues.slice(0, run.k).filter((c) => c.type === type) : []);
/** Is lamp i burning at this moment? The sign and the ring both ask here. */
export const lampOn = (w, i) => !!w.lit[i] !== passed(w.run, "touch").some((c) => c.i === i);
/** How many times 0 has been crossed. */
export const swung = (run) => passed(run, "zero").length;

/** The act as a list of moments: [tick, type, extra]. */
function script(w, act, set, res) {
  const out = [];
  // A rope act first rolls the ladder out as far as the drum allows.
  const lead = act.type === "rope" && !res.back ? ROLL : 0;
  const at = (s, type, more) => out.push({ at: T(s + lead), type, ...more });
  let decide;
  let end;
  if (act.type === "fly" || act.type === "rope") {
    const go = act.type === "rope" ? act.ring || act.lamps : null;
    if (res.back) {
      // Less than no rope: the drum turns the wrong way and shrugs.
      at(0.5, "clunk");
      return { cues: out, decide: T(1.1), end: T(2.6) };
    }
    const still = res.flyers.every((f) => f.start.n === 0);
    if (lead) at(0.05 - lead, "roll");
    at(0.05, "pull");
    if (!still) {
      at(WIND, "drop");
      at(passes(0), "zero");
    }
    if (go) {
      const L = num(set.rope);
      const list = act.lamps || [...act.ring, act.spare];
      list.forEach((v, i) => res.touched[i] && L > 0 && at(passes((-set.side * num(v)) / L), "touch", { i }));
    }
    at(TOP, "top");
    const f = res.flyers;
    if (f[0].back) {
      if (f[0].burst) at(TOP - 0.02, "burst");
      for (let k = 1; k <= f[0].back; k++) {
        at(TOP + (k - 1) * LAP + TURN + (TOP - WIND) / 2, "zero");
        at(TOP + k * LAP, "top");
      }
      const home = TOP + f[0].back * LAP;
      if (f[0].caught) at(home + CAUGHT - TOP, "catch", { who: f[0].who });
      else at(home + NET - TOP, "net", { who: f[0].who });
      decide = home + (f[0].caught ? CAUGHT - TOP : 0.5);
      end = home + (f[0].caught ? CAUGHT - TOP + 1.9 : NET - TOP + 1.3);
    } else {
      for (const x of f) {
        if (x.caught) at(CAUGHT, "catch", { who: x.who });
        else at(NET, "net", { who: x.who });
      }
      const all = f.every((x) => x.caught);
      decide = all ? CAUGHT : TOP + 0.5;
      end = all ? CAUGHT + 1.9 : NET + 1.3;
    }
  } else {
    res.order.forEach((who, i) => {
      const v = act.cast.find((c) => c.who === who)?.at || res.at;
      if (!res.out || who !== "tejo") at(litAt(v, act.range), "lit", { who, i, band: res.wrote ? res.wrote[i] : who });
    });
    at(LEAD - 0.5, "spot");
    decide = LEAD + WALK + 0.1;
    end = decide + 2.4;
  }
  out.sort((a, b) => a.at - b.at);
  return { cues: out, decide: T(decide + lead), end: T(end + lead) };
}

const FINALE = T(CAUGHT + 5.4);

function start(w, kind, set, res, plan) {
  w.phase = "run";
  w.run = { kind, t: 0, k: 0, set, res, cues: plan.cues, decide: plan.decide, end: res.ok ? plan.end : Math.max(plan.end, plan.decide + T(3.2)), judged: 0, tuck: 0 };
}

function finish(w, events) {
  const act = w.acts[w.i];
  const { res, kind } = w.run;
  if (kind === "finale") {
    w.over = 1;
    w.phase = "over";
    events.push({ type: "complete" });
    return;
  }
  if (!res.last) {
    // First of two swings: the lamps stay as they are, and there is one swing left.
    w.lit = res.lit;
    w.swings = 1;
    w.phase = "set";
    w.run = null;
    events.push({ type: "ready", again: 1 });
    return;
  }
  w.lit = [];
  w.swings = 0;
  if (!res.ok) {
    // The same idea from a different ladder.
    w.misses++;
    w.acts[w.i] = freshAct(w, w.level, w.i, act);
    w.phase = "set";
    w.run = null;
    events.push({ type: "ready", missed: 1 });
    return;
  }
  w.misses = 0;
  if (w.i < w.acts.length - 1) {
    w.i++;
    w.phase = "set";
    w.run = null;
    events.push({ type: "ready", next: 1 });
    events.push({ type: "checkpoint", id: `act${w.i}` });
    return;
  }
  if (w.level === 11) {
    // Everyone lets go at once, from the numbers the student has just put in order.
    const flyers = w.acts[0].cast.map((c) => ({ who: c.who, start: fr(c.at.n, c.at.d), cat: neg(c.at), caught: 1, back: 0 }));
    const cues = [{ at: 3, type: "pull" }, { at: T(WIND), type: "drop" }, { at: T(passes(0)), type: "zero" }, { at: T(TOP), type: "top" }, ...flyers.map((f) => ({ at: T(CAUGHT), type: "catch", who: f.who })), { at: T(CAUGHT) + 20, type: "finale" }];
    start(w, "finale", { at: {}, chalk: 1 }, { ok: true, flyers, last: true, touched: [] }, { cues, decide: FINALE + 9, end: FINALE });
    events.push({ type: "ready", finale: 1 });
    return;
  }
  w.over = 1;
  w.phase = "over";
  events.push({ type: "complete" });
}

export const rules = {
  step(w, mask, prev, events) {
    const r = w.run;
    if (!r || w.phase !== "run") return;
    // Holding makes the flyer tuck and spin. It earns nothing and changes nothing.
    const s = r.t / 60 - (w.acts[w.i].type === "rope" && r.kind === "fly" ? ROLL : 0);
    if (r.kind !== "spot") {
      const inAir = s > WIND + 0.15 && s < TOP - 0.1;
      r.tuck = Math.max(0, Math.min(6, r.tuck + (inAir && mask & (IN.JUMP | IN.ACT) ? 1 : -1)));
    }
    r.t++;
    while (r.k < r.cues.length && r.cues[r.k].at <= r.t) {
      const { at, type, ...more } = r.cues[r.k++];
      events.push({ type, ...more });
    }
    if (!r.judged && r.t >= r.decide) {
      r.judged = 1;
      if (r.res.last) {
        const act = w.acts[w.i];
        const why = r.res.ok ? { key: `ok-${act.key}` } : diagnose(act, r.set, r.res);
        events.push({ type: "outcome", ok: r.res.ok, key: why.key, vars: why.vars || {}, misconception: why.tag, detail: { act: act.key, why: why.key } });
      }
    }
    // Once it is decided, a press moves on.
    const skip = r.judged && r.t > r.decide + 40 && mask & (IN.JUMP | IN.ACT) && !(prev & (IN.JUMP | IN.ACT));
    if (r.t >= r.end || skip) finish(w, events);
  },

  apply(w, a, events) {
    if (a.type === "go" && w.phase === "set") {
      const act = w.acts[w.i];
      const set = clean(act, a.set || {});
      if (!set) return;
      const res = judge(act, set, w.lit, w.swings);
      start(w, act.type === "fly" || act.type === "rope" ? "fly" : "spot", set, res, script(w, act, set, res));
      events.push({ type: "go" });
    } else if (a.type === "renumber") {
      // A rewind meets new numbers, so an old landing answers nothing.
      w.rng = (w.rng + (a.salt || 1) * 7919) >>> 0;
      w.acts[w.i] = freshAct(w, w.level, w.i, w.acts[w.i], a.avoid);
      w.lit = [];
      w.swings = 0;
      w.phase = "set";
      w.run = null;
    }
  },
};
