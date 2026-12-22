// Fraction Food Truck — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result:
//   type "4 bowls" for 3 cups of soup in 3/4-cup bowls and serve -> the machine takes
//   3/4 cup from the pot for each bowl -> every bowl full, the pot empty. With 5 bowls
//   the same soup is spread over all five and each is under its line; with 3, soup stays.
//
// A miss loses the order. The next customer brings new numbers of the same kind, and it
// takes two right orders in a row to go on, so trying numbers one by one gets nowhere.
// An order is used, and saved as used, when the pour starts and not when it ends.

import { stepBody } from "../../runtime/physics.js";
import { FLOOR, fresh, LEVELS } from "./levels.js";
import { F, text } from "./math.js";
import { ASKS, plan, slipIn, tooMany } from "./orders.js";

/** The street's cheer after the last order, before the level ends (2.8 s). */
export const BOW = 168;
/** After the last order of the last level the whole street has a party (8 s). */
export const FINALE = 480;
export const isFinale = (w) => w.level === LEVELS.length - 1 && !order(w);
/** Ticks for the cooler to fill. */
export const FILL = 110;

export const order = (w) => w.orders[w.current] || null;
/** Misses on this slot: help opens only after one. */
export const missesOn = (w) => w.misses;
/** Ticks for one serving: a long line of bowls is served faster. */
const pace = (n) => (n > 9 ? 22 : n > 6 ? 27 : 34);

const MECH = { share: "share-division", model: "share-division", full: "division-remainder", top: "division-remainder" };
export const mechanicOf = (o) => MECH[o.kind] || (o.kind === "ladle" || o.kind === "mix" ? "choose-size" : o.kind === "note" || o.kind === "setup" ? "write-division" : "measurement-division");

function step(w, mask, prevMask, ev) {
  const s = w.serving;
  if (s) {
    s.t++;
    if (s.fill) {
      if (s.t > FILL + 26) finish(w, ev);
    } else {
      const n = s.got.length;
      const i = Math.floor(s.t / s.tk);
      if (s.t % s.tk === 0 && i <= n) ev.push({ type: "ladle", i: i - 1 });
      if (s.t > (n + 1.4) * s.tk) finish(w, ev);
    }
  }
  if (w.bow > 0 && --w.bow === 0 && !w.done) {
    w.done = 1;
    ev.push({ type: "complete" });
  }
  stepBody(w.p, w.solids, mask, prevMask, ev);
}

function finish(w, ev) {
  const s = w.serving;
  const o = order(w);
  const ok = s.ok;
  ev.push({
    type: "outcome",
    ok,
    key: s.key,
    vars: s.vars,
    mechanic: mechanicOf(o),
    lesson: LEVELS[w.level].lesson,
    misconception: ok ? undefined : slipIn(o, s.answer),
    detail: { kind: o.kind, total: text(o.total), portion: o.portion && text(o.portion), plates: o.plates, answer: s.say },
  });
  w.last = { ok, o, got: s.got, fulls: s.fulls, rest: s.rest, total: s.total, fill: s.fill || null, had: s.had };
  w.serving = null;
  if (ok) {
    w.need--;
    if (w.need <= 0) {
      w.current++;
      w.need = 1;
      w.misses = 0;
    } else w.orders[w.current] = fresh(w, w.level, w.current);
    w.slip++;
    ev.push({ type: "nextOrder" });
    if (!order(w)) w.bow = isFinale(w) ? FINALE : BOW;
  } else {
    w.need = 2;
    w.misses++;
    w.lost = 1;
  }
  // Every order is a place to come back to: a missed one comes back with new numbers.
  save(w, ev);
}
const save = (w, ev, quiet) => ev.push({ type: "checkpoint", quiet, id: `${w.serving ? "s" : "o"}${w.current}.${w.slip}.${w.misses}.${w.rng}` });

const spin = (w, salt) => {
  w.rng = (w.rng ^ Math.imul((salt | 0) + 1, 2654435761)) >>> 0 || 1;
};

function apply(w, a, ev) {
  const o = order(w);
  switch (a.type) {
    case "serve": {
      if (!o || w.serving || w.lost) return;
      const answer = {};
      for (const [key] of ASKS[o.kind]) {
        const x = a.answer?.[key];
        if (!(x?.n > 0 && x?.d > 0)) return;
        answer[key] = F(x.n, x.d);
      }
      if (tooMany(o, answer)) return;
      const r = plan(o, answer);
      const tk = pace(r.got.length);
      w.serving = {
        t: (r.had || 0) * tk,
        tk,
        answer,
        say: ASKS[o.kind].map(([key]) => text(answer[key])).join(", "),
        ...r,
      };
      w.last = null;
      ev.push({ type: "serve" });
      // Used from this moment: whoever comes back, comes back to this pour.
      save(w, ev, true);
      return;
    }
    // The missed order is gone; somebody else steps up to the window.
    case "next":
      if (!w.lost || !o || w.serving) return;
      w.lost = 0;
      w.last = null;
      w.orders[w.current] = fresh(w, w.level, w.current);
      w.slip++;
      ev.push({ type: "customer" });
      save(w, ev, true);
      return;
    // Going back in time to before a serve does not bring back numbers already tried.
    case "renumber":
      if (!o || w.serving) return;
      spin(w, a.salt);
      w.lost = 0;
      w.last = null;
      if (a.missed) {
        w.need = 2;
        w.misses = Math.max(w.misses, a.missed);
      }
      for (const k of a.used || []) if (!w.used.includes(k)) w.used.push(k);
      // The customers further down the line may have been met already too.
      for (let i = w.current; i < w.orders.length; i++) w.orders[i] = fresh(w, w.level, i);
      w.slip++;
      save(w, ev, true);
      return;
    case "travel":
      w.p.x = a.x - w.p.w / 2;
      w.p.y = FLOOR - w.p.h;
      w.p.vx = w.p.vy = 0;
      return;
  }
}

export const rules = { step, apply };
