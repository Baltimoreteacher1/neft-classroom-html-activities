// Expression Factory — the rules. The world is plain JSON; nothing here draws.
//
// set     the student packs, slides, sorts and writes; nothing is judged
// show    the crate is on its way: boxes open for one x after another, trays fill,
//         the bridge tilts. What happened is fixed when they commit.
// judged  right: go on. Not yet: the scene stays as it is until they change something.

import { IN } from "../../runtime/sim.js";
import { enter, groupsOf, LEVELS, shelfOf } from "./levels.js";
import { asTrays, at, gcd, isFlat, isShortest, oneX, parse, same } from "./math.js";

export const MAX = { box: 12, one: 24, cup: 12, tray: 8, x: 10, room: 60 };
const KEY = { box: "a", one: "b", cup: "c", tray: "k" };
/** Ticks one opening takes, and one dealing of trays. */
export const OPEN = 132;
export const DEAL = 170;

export const round = (w) => w.rounds[w.at];
/** The crate as a·x + b. */
export const cartPoly = (c) => ({ a: c.k * c.a, b: c.k * (c.b - c.c) });
const empty = (c) => !(c.a || c.b || c.c);

/** What the order asks for, as a·x + b. */
export function wanted(r) {
  switch (r.kind) {
    case "pack":
      return parse(r.want);
    case "eval":
    case "sort":
      return parse(r.load);
    case "twin":
      return parse(r.left);
    case "fill":
      return { a: r.k * r.a, b: r.k * r.b };
    default:
      return { a: r.a, b: r.b };
  }
}

const form = (r, e) => {
  if (r.form === "first") return !isFlat(e) || e.terms[0].a ? "formFirst" : isShortest(e) ? "" : "notShort";
  if (r.form === "one") return oneX(e) && isShortest(e) ? "" : "formOne";
  if (r.form === "trays") return asTrays(e)?.k === r.n ? "" : "formTrays";
  return isFlat(e) ? "" : "formFlat";
};

/**
 * Why this cannot go out yet, or "". Only what the student can see for themselves:
 * a blank, a label that says something else than the crate, a form that was not asked for.
 * Never whether it is right.
 * @param {any} w @param {any} c { label } | { n } | { claim, a, b, l, r }
 */
export function refuse(w, c) {
  const r = round(w);
  const whole = (v, top) => Number.isInteger(v) && v >= 0 && v <= top;
  if (r.kind === "eval") return whole(c.n, 999) ? "" : "noCount";
  if (r.kind === "weigh") {
    if (c.claim === "same") return whole(c.a, 99) && whole(c.b, 99) ? "" : "noProof";
    if (c.claim !== "differ") return "noClaim";
    if (w.x === null) return "noX";
    return whole(c.l, 999) && whole(c.r, 999) ? "" : "noWeights";
  }
  if (r.kind !== "sort" && empty(w.cart)) return "emptyCart";
  if (!String(c.label || "").trim()) return "noLabel";
  const e = parse(c.label);
  if (!e) return "badLabel";
  if (r.kind === "sort") return isShortest(e) ? "" : "notShort";
  if (!same(e, cartPoly(w.cart))) return "disagree";
  if (r.kind === "twin") return form(r, e);
  if (r.kind === "fill") return isFlat(e) ? "" : "formFlat";
  if (r.kind === "share") {
    if (w.cart.k < 2) return "needTrays";
    const t = asTrays(e);
    return t && t.k === w.cart.k ? "" : "formShare";
  }
  return "";
}

/** Which well-known slip this answer looks like, or "". */
function slip(want, got, r) {
  const src = r.kind === "pack" ? r.want : r.kind === "sort" ? r.load : r.kind === "twin" ? r.left : "";
  const tray = src && parse(src).terms.find((p) => p.br && p.br.k > 1);
  if (tray) {
    // Only the first thing on each tray was multiplied.
    const { k, a, b } = tray.br;
    const short = { a: want.a, b: want.b - k * b + b };
    if (same(got, short) || same(got, { a: want.a - k * a + a, b: want.b })) return "partial";
  }
  if (want.a !== want.b && got.a === want.b && got.b === want.a) return "swapped";
  if (got.b === 0 && want.b && (got.a === want.a + want.b || got.a === want.a + Math.abs(want.b))) return "merged";
  return "";
}
const TAG = { partial: "algebra-distributive-partial" };

/**
 * What the world will answer. `upto` is the last opening it takes to see it.
 * @returns {{ ok: boolean, key: string, vars: any, upto: number, tag?: string, got?: any }}
 */
export function judge(w, c) {
  const r = round(w);
  const want = wanted(r);
  switch (r.kind) {
    case "eval": {
      const v = at(want, r.x);
      const vars = { x: r.x, n: c.n, v, d: Math.abs(c.n - v) };
      if (c.n === v) return { ok: true, key: "okEval", vars, upto: 0 };
      const br = want.terms.length === 1 && want.terms[0].br;
      if (br && c.n === br.k * br.a * r.x + br.b) return { ok: false, key: "missPartial", vars: { ...vars, k: br.k }, upto: 0, tag: TAG.partial };
      if (!br && c.n === want.a + r.x + want.b)
        return { ok: false, key: "missAdded", vars: { ...vars, a: want.a }, upto: 0, tag: "op-added-instead-of-multiplied" };
      return { ok: false, key: c.n < v ? "roomFew" : "roomMany", vars, upto: 0 };
    }
    case "weigh": {
      const L = parse(r.left);
      const R = parse(r.right);
      const equal = same(L, R);
      if (c.claim === "same") {
        // Shown at an x where the loads disagree, if there is one.
        const x = equal ? 4 : [3, 5, 1].find((v) => at(L, v) !== at(R, v));
        const vars = { x, l: at(L, x), r: at(R, x), a: L.a, b: L.b };
        if (!equal) return { ok: false, key: "notSame", vars, upto: 0, x };
        const ok = c.a === L.a && c.b === L.b;
        return { ok, key: ok ? "okSame" : "sameButNot", vars, upto: 0, x };
      }
      const x = w.x;
      const vars = { x, l: at(L, x), r: at(R, x) };
      if (vars.l === vars.r) return { ok: false, key: equal ? "noTilt" : "luckyTilt", vars, upto: 0, x };
      const ok = c.l === vars.l && c.r === vars.r;
      return { ok, key: ok ? "okDiffer" : "wrongWeights", vars, upto: 0, x };
    }
    case "fill": {
      const got = cartPoly(w.cart);
      const vars = { k: r.k, a: r.a, b: r.b, ga: got.a, gb: got.b };
      if (same(got, want)) return { ok: true, key: "okFill", vars, upto: 0, got };
      if ((got.a === want.a && got.b === r.b) || (got.b === want.b && got.a === r.a))
        return { ok: false, key: got.b === r.b ? "fillOnes" : "fillBoxes", vars, upto: 0, got, tag: TAG.partial };
      return { ok: false, key: got.a < want.a || got.b < want.b ? "fillShort" : "fillOver", vars, upto: 0, got };
    }
    case "share": {
      const got = cartPoly(w.cart);
      const vars = { k: w.cart.k, n: r.n, a: r.a, b: r.b, ga: got.a, gb: got.b };
      if (!same(got, want)) {
        const key = got.a > want.a || got.b > want.b ? "shareShort" : "shareLeft";
        return { ok: false, key, vars, upto: 0, got, tag: got.a === want.a && w.cart.b === r.b ? TAG.partial : undefined };
      }
      if (r.n && w.cart.k !== r.n) return { ok: false, key: "shareWrongN", vars, upto: 0, got };
      if (!r.n && w.cart.k !== gcd(r.a, r.b)) return { ok: false, key: "shareMore", vars, upto: 0, got, tag: "factorization-stopped-early" };
      return { ok: true, key: "okShare", vars, upto: 0, got };
    }
    default: {
      // pack, sort, twin: x takes one value after another until they part.
      const got = r.kind === "sort" ? parse(c.label) : cartPoly(w.cart);
      let i = r.xs.findIndex((x) => at(got, x) !== at(want, x));
      const ok = i < 0;
      if (ok) i = r.xs.length - 1;
      const x = r.xs[i];
      const vars = { x, n: Math.max(0, at(got, x)), v: at(want, x) };
      vars.d = Math.abs(vars.n - vars.v);
      if (ok) return { ok, key: { pack: "okPack", sort: "okSort", twin: "okTwin" }[r.kind], vars, upto: i, got: { a: got.a, b: got.b } };
      const s = slip(want, got, r);
      const base = r.kind === "twin" ? (vars.n < vars.v ? "light" : "heavy") : vars.n < vars.v ? "few" : "many";
      return { ok, key: s ? `${s}${r.kind === "twin" ? "Twin" : ""}` : base, vars, upto: i, tag: TAG[s], got: { a: got.a, b: got.b } };
    }
  }
}

/** The value of x on show, or null while the boxes are shut. */
export function shownX(w) {
  const r = round(w);
  if (r.kind === "eval") return r.x;
  if (w.phase === "set") return w.x;
  if (!w.res) return null;
  if (w.res.x !== undefined) return w.res.x;
  return r.xs ? r.xs[stageOf(w)] : null;
}
/** Which opening the show has reached, and how far into it (0 to 1). */
export const stageOf = (w) => (w.phase === "judged" ? w.res.upto : Math.min(w.res.upto, Math.floor(w.t / OPEN)));
export const lengthOf = (w) => {
  const k = round(w).kind;
  return k === "fill" || k === "share" ? DEAL : OPEN * (w.res.upto + 1);
};
export const mechanicOf = (r) => ({ pack: "pack-order", eval: "make-room", weigh: "weigh-loads", twin: "relabel-load", fill: "fill-trays", share: "share-pile", sort: "sort-belt" })[r.kind];

/** The student touched something: a miss on show is put away, the packing stays. */
function reopen(w) {
  if (w.phase === "judged" && !w.res.ok) {
    w.phase = "set";
    w.res = null;
    w.t = 0;
  }
  return w.phase === "set";
}

const editable = (w) => w.phase === "set" || (w.phase === "judged" && !w.res.ok);

function setCart(w, item, v, events) {
  const r = round(w);
  if (!KEY[item] || !shelfOf(w).includes(item) || !editable(w)) return;
  const low = item === "tray" ? 1 : 0;
  const next = Math.max(low, Math.min(MAX[item], v));
  if (!["pack", "twin", "fill", "share"].includes(r.kind) || next === w.cart[KEY[item]] || !reopen(w)) return;
  const up = next > w.cart[KEY[item]];
  w.cart[KEY[item]] = next;
  events.push({ type: "packed", item, up });
}

function joinGroups(w, i, j, events) {
  if (i === j || !w.groups[i] || !w.groups[j] || !editable(w)) return;
  reopen(w);
  const p = w.groups[i];
  const q = w.groups[j];
  const kind = (g) => (g.k > 1 ? "tray" : g.a ? "box" : "one");
  if (kind(p) !== kind(q) || p.k > 1) {
    events.push({ type: "bounce", i, j, tray: p.k > 1 || q.k > 1 });
    return;
  }
  q.a += p.a;
  q.b += p.b;
  w.groups.splice(i, 1);
  const k = i < j ? j - 1 : j;
  if (!q.a && !q.b) w.groups.splice(k, 1);
  w.sel = Math.max(0, Math.min(k, w.groups.length - 1));
  events.push({ type: "joined", i, to: k });
}

function pour(w, i, events) {
  const g = w.groups[i];
  if (!g || g.k < 2 || !editable(w)) return;
  reopen(w);
  w.groups.splice(i, 1, { k: 1, a: g.k * g.a, b: 0 }, { k: 1, a: 0, b: g.k * g.b });
  w.sel = i;
  events.push({ type: "poured", i });
}

/** One press of an arrow key. */
function nudge(w, bit, events) {
  const r = round(w);
  const side = bit === IN.RIGHT ? 1 : bit === IN.LEFT ? -1 : 0;
  const rise = bit === IN.UP ? 1 : bit === IN.DOWN ? -1 : 0;
  if (r.kind === "weigh") return slide(w, (w.x ?? 0) + side + rise, events);
  if (r.kind === "eval") return room(w, (w.n ?? 0) + side + rise * 10, events);
  const list = r.kind === "sort" ? w.groups : shelfOf(w);
  if (side) {
    const s = Math.max(0, Math.min(list.length - 1, w.sel + side));
    if (s !== w.sel) {
      w.sel = s;
      events.push({ type: "select" });
    }
  } else if (rise && r.kind !== "sort") setCart(w, list[w.sel], w.cart[KEY[list[w.sel]]] + rise, events);
}
function slide(w, x, events) {
  const v = Math.max(0, Math.min(MAX.x, x));
  if (round(w).kind !== "weigh" || !editable(w) || (v === w.x && w.phase === "set") || !reopen(w)) return;
  w.x = v;
  events.push({ type: "slid", x: v });
}
function room(w, n, events) {
  const v = Math.max(0, Math.min(MAX.room, n));
  if (round(w).kind !== "eval" || !editable(w) || v === w.n || !reopen(w)) return;
  w.n = v;
  events.push({ type: "room", n: v });
}

const ARROWS = [IN.LEFT, IN.RIGHT, IN.UP, IN.DOWN];

export const rules = {
  step(w, mask, prev, events) {
    if (w.phase === "show") {
      if (w.t % OPEN === 0 && w.t < lengthOf(w)) events.push({ type: "open", i: w.t / OPEN, x: shownX(w) });
      w.t++;
      if (w.t < lengthOf(w)) return;
      const { ok, key, vars, tag } = w.res;
      w.phase = "judged";
      if (ok) w.solved++;
      else w.misses++;
      events.push({ type: "outcome", ok, key, vars, misconception: tag, detail: { order: w.at } });
      return;
    }
    if (w.over) return;
    for (const bit of ARROWS) {
      if (!(mask & bit)) continue;
      w.hold = prev & bit ? w.hold + 1 : 0;
      if (w.hold === 0 || (w.hold > 20 && w.hold % 6 === 0)) nudge(w, bit, events);
    }
  },

  apply(w, a, events) {
    switch (a.type) {
      case "cart":
        setCart(w, a.item, a.v, events);
        break;
      case "slide":
        slide(w, a.x, events);
        break;
      case "room":
        room(w, a.n, events);
        break;
      case "join":
        joinGroups(w, a.i, a.j, events);
        break;
      case "pour":
        pour(w, a.i, events);
        break;
      case "commit": {
        if (!editable(w) || refuse(w, a.c)) return;
        w.phase = "set";
        w.label = a.c.label || "";
        if (a.c.n !== undefined) w.n = a.c.n;
        w.res = judge(w, a.c);
        w.phase = "show";
        w.t = 0;
        events.push({ type: "sent" });
        break;
      }
      case "skip":
        if (w.phase === "show") w.t = Math.max(w.t, lengthOf(w) - 1);
        break;
      case "next":
        if (w.phase !== "judged" || !w.res.ok || w.over) return;
        if (w.at + 1 >= w.rounds.length) {
          w.over = 1;
          events.push({ type: "complete" });
          return;
        }
        w.at++;
        enter(w);
        events.push({ type: "round" });
        break;
      default:
    }
  },
};
export { groupsOf, LEVELS };
