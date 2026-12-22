// Skywritten — the simulation rules. No DOM, deterministic (sim.js).
//
// Nela walks: her post w is the independent quantity. A kite that answers her is
// always straight above her at rule(w), so its silk is the graph of its rule.
// Before a walk she sets things up; the walk only shows what was set.

import { IN, q, rand } from "../../runtime/sim.js";
import { at, chain, hits, parseRule, val } from "./math.js";
import { LEVELS, remember, setScene } from "./levels.js";

export const STAND = -0.9; // where the kites wait, a step before post 0
const REACH = 0.62; // how close, in steps, Nela has to be to a mast

/** Posts Nela covers in one tick: any stretch takes about five seconds to walk. */
export const pace = (sc) => sc.W / 300;
/** One stride, in posts: what "near" means on a long and on a short stretch. */
export const stride = (sc) => sc.W / 12;
export const pegs = (sc) => sc.masts.filter((m) => m.peg);

/** The lines the kites draw from Nela's walk, or none for a kite that nobody leads. */
export function lines(sc, set) {
  const out = {};
  const rule = (id) => set.rules[id] || (sc.write?.includes(id) ? null : sc.kites[id]);
  const find = (id, seen) => {
    const r = rule(id);
    if (!r || seen.includes(id)) return null;
    const lead = set.lead[id];
    if (lead === "nela") return { a: r.a, b: r.b };
    const up = lead && lead !== "vane" ? find(lead, [...seen, id]) : null;
    return up && chain(r, up);
  };
  for (const id in sc.kites) {
    if (sc.choose && set.pick !== id) continue;
    const l = find(id, []);
    if (l) out[id] = l;
  }
  return out;
}

/** Tied backward: a kite leads Nela. Meters she is dragged for each 1 the kite rises, or 0. */
export function dragged(sc, set) {
  let id = set.lead.nela;
  if (!id || id === "vane") return null;
  let k = 1;
  const seen = [];
  while (id && id !== "vane" && !seen.includes(id)) {
    seen.push(id);
    k *= val(sc.kites[id].a);
    id = set.lead[id];
  }
  return id ? null : { kite: set.lead.nela, k };
}

/** The first bell or peg still where the student found it, or -1. Starts are never right. */
export const untouched = (sc, set) => sc.masts.findIndex((m, i) => (m.mw || m.mh) && set.masts[i].w === m.w && set.masts[i].h === m.h);

/** What still has to be set before a walk: a string key, or "" when ready. */
export function missing(sc, set) {
  const need = unset(sc, set);
  if (need) return need;
  const i = untouched(sc, set);
  return i < 0 ? "" : sc.masts[i].peg ? "needPeg" : "needPlace";
}
function unset(sc, set) {
  if (sc.choose && !set.pick) return "needPick";
  if (sc.write && !sc.write.some((id) => set.rules[id])) return "needRule";
  if (sc.write && !sc.some && sc.write.some((id) => !set.rules[id])) return "needBoth";
  if (sc.tie && !Object.values(set.lead).some(Boolean)) return "needCord";
  if (sc.write && !Object.keys(lines(sc, set)).length) return "needNela";
  return "";
}

/** Does this bell belong to the kite, and does the kite's line go exactly through it? */
export const rings = (line, id, m, b) => (b.who === "any" || b.who === id) && hits(line, m.w, m.h + b.up);

/** The farthest whole post a kite may go to without passing the shelf. */
export const limit = (k, shelf) => Math.floor((shelf - val(k.b)) / val(k.a) + 1e-9);

/**
 * What the finished walk amounts to, from the set-up alone. Pure: the tests recompute it.
 * @returns {{ ok: boolean, key: string, vars?: any, tag?: string }}
 */
export function judge(sc, set) {
  const ls = lines(sc, set);
  const ids = Object.keys(ls);
  const d = sc.d;
  const M = set.masts;
  if (dragged(sc, set)) return { ok: false, key: "whyDragged" };
  if (!ids.length) return { ok: false, key: "whyStill" };
  if (sc.k === "shelf") {
    const id = set.pick;
    const peg = M[0].w;
    if (at(ls[id], peg) > sc.shelf + 1e-9) return { ok: false, key: "whyWhite", tag: peg === sc.shelf * val(ls[id].a) ? "op-multiplied-instead-of-divided" : undefined };
    const mine = limit(sc.kites[id], sc.shelf);
    const best = Math.max(...Object.values(sc.kites).map((k) => limit(k, sc.shelf)));
    if (peg < mine) return { ok: false, key: "whyRoom" };
    return mine === best ? { ok: true, key: "shelfOk" } : { ok: false, key: "whyOther" };
  }
  if (sc.k === "under" && at(ls[ids[0]], M[0].w) > sc.shelf + 1e-9) return { ok: false, key: "whyWhiteBell" };
  if (sc.k === "lantern") {
    const short = sc.masts.findIndex((m, i) => at(ls[m.peg], M[i].w) < m.reach);
    if (short < 0) return sc.masts.some((m, i) => at(ls[m.peg], M[i].w - 1) >= m.reach) ? { ok: false, key: "whyFar" } : { ok: true, key: "lanternOk" };
    return { ok: false, key: at(ls[sc.masts[short].peg], M[short].w + 1) >= sc.masts[short].reach ? "whyRail" : "whyLow" };
  }
  if (sc.k === "great") {
    const r = set.rules.long;
    if (val(r.a) !== d.r || r.b[0]) {
      const plus = val(r.a) === d.a + d.b && !r.b[0];
      return { ok: false, key: plus ? "whyRibbonAdd" : "whyRibbon", tag: plus ? "op-added-instead-of-multiplied" : undefined };
    }
    if (at(ls.long, M[0].w - 1) >= sc.masts[0].reach) return { ok: false, key: "whyFarOne" };
    return at(ls.long, M[0].w) >= sc.masts[0].reach ? { ok: true, key: "greatOk" } : { ok: false, key: at(ls.long, M[0].w + 1) >= sc.masts[0].reach ? "whyRail" : "whyLow" };
  }
  const need = [];
  sc.masts.forEach((m, i) => m.bells.forEach((b) => b.need && need.push({ m: { w: M[i].w, h: M[i].h }, b, i })));
  const silent = need.filter(({ m, b }) => !ids.some((id) => rings(ls[id], id, m, b)));
  if (sc.k === "cloud" && M.some((m) => m.w < sc.cloud[0] || m.w > sc.cloud[1])) return { ok: false, key: "whyOutside" };
  if (!silent.length) {
    // Two pairs, two bells: either bell may take either pair.
    const fits = (a, m) => (a.w === undefined || m.w === a.w) && (a.h === undefined || m.h === a.h);
    if (sc.asks && !(fits(sc.asks[0], M[0]) && fits(sc.asks[1], M[1])) && !(fits(sc.asks[0], M[1]) && fits(sc.asks[1], M[0]))) return { ok: false, key: "whyList" };
    // A bell can ring by luck; the rule still has to be this kite's own.
    if (sc.k === "solve" && (val(set.rules.heron.a) !== d.a || set.rules.heron.b[0])) return { ok: false, key: "whyRate" };
    const one = ids.find((id) => need.every(({ m, b, i }) => rings(ls[id], id, m, b, i)));
    if (sc.k === "pair" && !one) return { ok: false, key: "whyTwoSilks" };
    return { ok: true, key: `${sc.k}Ok`, vars: { chain: sc.k === "pair" && set.lead[one] !== "nela" } };
  }
  return { ok: false, ...why(sc, set, ls, ids, silent, need) };
}

/** Name the slip when the set-up shows it; otherwise say only where the kite went. */
function why(sc, set, ls, ids, silent, need) {
  const d = sc.d;
  const total = need.length;
  const { m, b } = silent[0];
  const h = m.h + b.up;
  if (sc.write) {
    const rs = sc.write.map((id) => set.rules[id]).filter(Boolean);
    const rates = sc.k === "four" ? [d.a, d.b] : [d.a];
    // h = w + 2 can ring one bell. Say "the first" only when it was the first.
    const first = need.reduce((p, n) => (n.m.w < p.m.w ? n : p));
    const some = silent.includes(first) ? "whyAddSome" : "whyAddFirst";
    if (rs.some((r) => val(r.a) === 1 && r.b[0] > 0)) return { key: silent.length < total ? some : "whyAdd", tag: "op-added-instead-of-multiplied" };
    if (rs.some((r) => !r.b[0] && r.a[0] && rates.some((a) => Math.abs(val(r.a) - 1 / a) < 1e-9))) return { key: "whyFlip", tag: "ratio-inverted" };
    if (sc.k === "solve" && rs.some((r) => val(r.a) === d.a && !r.b[0])) {
      const w = silent[0].m.w;
      if (w === d.h - d.a) return { key: "whyPostMinus" };
      return { key: over(ls, ids, b, m, h) ? "whyOver" : "whyUnder" };
    }
    if (sc.k === "solve" && rs.some((r) => val(r.a) !== d.a || r.b[0])) return { key: "whyRateMiss" };
    if (silent.length < total) return { key: "whySome" };
    return { key: over(ls, ids, b, m, h) ? "whyOver" : "whyUnder" };
  }
  const rate = val(sc.kites[ids[0]].a);
  // Swapped: the bell would ring if across and up changed places.
  if ((sc.k === "cloud" || sc.k === "list") && silent.some((x) => hits(ls[ids[0]], x.m.h + x.b.up, x.m.w))) return { key: "whySwap", tag: "coord-xy-swapped" };
  if (sc.k === "chain" || sc.k === "top") return { key: ids.length < 2 ? "whyOneKite" : silent.length < total ? "whyHalf" : "whyChain" };
  if (sc.k === "bar") return { key: silent.length < total ? "whyBarOne" : "whyBar" };
  if (silent.some((x) => x.m.h + x.b.up === x.m.w + rate)) return { key: "whyAddOnce", tag: "op-added-instead-of-multiplied" };
  return { key: over(ls, ids, b, m, h) ? "whyOver" : "whyUnder" };
}
const over = (ls, ids, b, m, h) => at(ls[ids.find((id) => b.who === id) || ids[0]], m.w) > h;

// ---------- the walk ----------
/** Where a walk is over: the last bell, the last peg, the end of the parapet. */
export function finish(sc, set) {
  let far = 0;
  for (const m of set.masts) far = Math.max(far, m.w);
  return Math.min(sc.W, far);
}

function launch(w, events) {
  const { sc, set } = w;
  const back = dragged(sc, set);
  w.silks = [];
  w.grab = -1;
  w.auto = null;
  w.p.v = 0;
  w.p.face = 1;
  w.flights++;
  w.old[w.si] = remember(w.old[w.si], sc);
  if (back) {
    // The gust picks the kite's height, and Nela answers it.
    const g = Math.max(2, Math.min(5, Math.floor(sc.W / back.k)));
    w.phase = "drag";
    w.fly = { t: 0, kite: back.kite, k: back.k, g, h: 0 };
    w.p.w = 0;
    events.push({ type: "gust" });
    return;
  }
  const ls = lines(sc, set);
  w.phase = "fly";
  w.p.w = 0;
  w.fly = { ls, max: 0, end: finish(sc, set), done: [], lost: 0 };
  events.push({ type: "launch", n: Object.keys(ls).length });
}

/** Bells and pegs between the last tick's place and this one. */
function pass(w, from, to, events) {
  const { sc, set, fly } = w;
  set.masts.forEach((m, i) => {
    if (!(from < m.w && m.w <= to) && !(to <= m.w && m.w < from)) return;
    sc.masts[i].bells.forEach((b, j) => {
      const id = Object.keys(fly.ls).find((k) => rings(fly.ls[k], k, m, b));
      const name = `${i}.${j}`;
      const first = !fly.done.includes(name);
      if (first) fly.done.push(name);
      if (id) {
        events.push({ type: "ring", mast: i, bell: j, h: m.h + b.up, who: id, first });
        if (first && !b.need) events.push({ type: "lamp", mast: i, bell: j });
      } else if (first && b.need) events.push({ type: "pass", mast: i, bell: j });
    });
    if (sc.masts[i].peg && !fly.done.includes(`p${i}`) && sc.k === "lantern") {
      fly.done.push(`p${i}`);
      events.push({ type: "float", mast: i, ok: at(fly.ls[sc.masts[i].peg], m.w) >= sc.masts[i].reach });
    }
  });
}

function settle(w, events, res = judge(w.sc, w.set)) {
  const last = w.si === LEVELS[w.level].scenes.length - 1;
  w.phase = res.ok ? "won" : "over";
  if (res.ok) {
    // At a peg the string is reeled in: the way onward is not part of the flight.
    if (w.sc.shelf || pegs(w.sc).length) w.fly.landed = 1;
    w.rung.push(w.si);
    w.misses = 0;
  } else {
    w.misses++;
    w.all++;
  }
  events.push({ type: "outcome", ok: res.ok, key: res.key, vars: res.vars || {}, misconception: res.tag, detail: { set: summary(w), d: w.sc.d } });
  if (res.ok && last) w.end = 1;
}
/** What the teacher's report keeps: the typed rules, ties, posts and heights. */
const summary = (w) => ({ lead: { ...w.set.lead }, rules: { ...w.set.text }, masts: w.set.masts.map((m) => [m.w, m.h]), pick: w.set.pick });

/** How far right Nela may go now. */
export function rightEdge(w) {
  const { sc, set } = w;
  if (w.phase === "won") return sc.W + stride(sc) * 1.4;
  if (w.phase === "fly" || w.phase === "over") {
    const p = pegs(sc);
    if (p.length) return Math.max(...set.masts.map((m) => m.w));
    if (sc.k === "free") return sc.W + stride(sc) * 1.4;
  }
  return sc.W + stride(sc) * 0.4;
}

function step(w, mask, prev, events) {
  const p = w.p;
  const { sc } = w;
  const s = stride(sc);
  const from = p.w;
  if (w.phase === "drag") return drag(w, events);
  // The first flight of a level is unhurried. After that she runs the way she already
  // knows, and she always runs when nothing is flying.
  const known = w.phase === "fly" && w.flights > 1;
  let dir = (mask & IN.RIGHT ? 1 : 0) - (mask & IN.LEFT ? 1 : 0);
  if (w.grab >= 0) return push(w, mask, prev, events);
  let fast = w.phase === "set" ? 2 : w.phase === "won" ? 2.6 : known ? 1.6 : 1;
  if (w.auto !== null) {
    if (dir) w.auto = null;
    else {
      const d = w.auto - p.w;
      if (Math.abs(d) < pace(sc) * 6) {
        p.w = q(w.auto);
        w.auto = null;
        p.v = 0;
        // The last stride of a launched walk still goes through the bells below.
        events.push({ type: "there" });
      } else {
        dir = Math.sign(d);
        fast = w.phase === "fly" ? 3 : 6;
      }
    }
  }
  const top = pace(sc) * fast;
  p.v = q(p.v + Math.max(-top * 0.16, Math.min(top * 0.16, dir * top - p.v)));
  if (dir) p.face = dir;
  const flying = w.phase === "fly" || w.phase === "over" || w.phase === "won";
  const left = flying ? 0 : STAND * s;
  let to = Math.max(left, Math.min(rightEdge(w), p.w + p.v));
  // A walk to a peg or a bell ends exactly there, so the last bell is never half passed.
  if (w.phase === "fly" && sc.k !== "free" && from < w.fly.end) to = Math.min(to, w.fly.end);
  to = q(to);
  if (to === from) p.v = 0;
  p.w = to;
  p.vx = q((to - from) / (pace(sc) || 1));
  if (!flying || w.fly?.landed || to === from) return onOut(w, to, events);
  const f = w.fly || (w.fly = { ls: lines(sc, w.set), max: 0, end: finish(sc, w.set), done: [], lost: 0 });
  pass(w, from, to, events);
  f.max = Math.max(f.max, to);
  if (w.phase === "fly") {
    if (sc.shelf && at(f.ls[w.set.pick], to) > sc.shelf + 1e-6) {
      f.lost = 1;
      events.push({ type: "lost" });
      settle(w, events);
    } else if (sc.k === "free") {
      if (w.fly.done.length && !w.rung.includes(w.si)) {
        w.rung.push(w.si);
        events.push({ type: "example" });
      }
    } else if (to >= f.end - 1e-9) settle(w, events);
  }
  onOut(w, to, events);
}
function onOut(w, to, events) {
  if ((w.phase === "won" || (w.phase === "fly" && w.sc.k === "free")) && to >= w.sc.W + stride(w.sc)) onward(w, events);
}

function onward(w, events) {
  if (w.si + 1 >= LEVELS[w.level].scenes.length) {
    if (w.end < 2) {
      w.end = 2;
      events.push({ type: "complete" });
    }
    return;
  }
  // The silk of this stretch stays in the far sky.
  for (const id in w.fly.ls) w.sky.push({ id, a: val(w.fly.ls[id].a), b: val(w.fly.ls[id].b), W: w.sc.W, top: w.sc.top });
  setScene(w, w.si + 1, w.fresh);
  w.misses = 0;
  w.p.w = STAND * stride(w.sc);
  w.p.v = 0;
  events.push({ type: "stretch", i: w.si });
  events.push({ type: "checkpoint", id: `s${w.si}` });
}

/** The gust has the kite, and the kite has Nela. */
function drag(w, events) {
  const f = w.fly;
  const p = w.p;
  f.t++;
  const rise = Math.min(1, f.t / 130);
  const e = rise * rise * (3 - 2 * rise);
  f.h = q(f.g * e);
  p.w = q(Math.min(w.sc.W, f.h * f.k));
  p.v = 0;
  p.face = -1;
  p.vx = 0;
  if (f.t === 131) events.push({ type: "sit" });
  if (f.t === 190) settle(w, events);
}

// ---------- pushing a mast, hoisting a bell ----------
const snapW = (sc) => sc.snapW || 0.5;
const snapH = (sc) => sc.snapH || 0.5;
/** Put mast i at (x, h), on the notches, inside the stretch, never on top of another. */
export function place(w, i, x, h) {
  const { sc, set } = w;
  const spec = sc.masts[i];
  const m = set.masts[i];
  const was = [m.w, m.h];
  if (spec.mw) {
    const g = snapW(sc);
    let t = Math.max(g, Math.min(sc.W, Math.round(x / g) * g));
    if (spec.peg || !set.masts.some((o, j) => j !== i && o.w === t)) m.w = t;
  }
  if (spec.mh) {
    const g = snapH(sc);
    m.h = Math.max(g, Math.min(sc.top - Math.max(0, ...spec.bells.map((b) => b.up)), Math.round(h / g) * g));
  }
  return was[0] !== m.w || was[1] !== m.h;
}

/** One notch over or up. A mast hops over the one beside it. */
function nudge(w, i, dx, dy) {
  const { sc, set } = w;
  const m = set.masts[i];
  let x = m.w + dx * snapW(sc);
  if (dx && sc.masts[i].mw && !sc.masts[i].peg) while (set.masts.some((o, j) => j !== i && o.w === x)) x += dx * snapW(sc);
  return place(w, i, x, m.h + dy * snapH(sc));
}

function push(w, mask, prev, events) {
  const { sc, set, p } = w;
  const i = w.grab;
  const m = set.masts[i];
  const pressed = mask & ~prev;
  const held = mask & (IN.LEFT | IN.RIGHT | IN.UP | IN.DOWN);
  w.hold = held && held === (prev & 15) ? w.hold + 1 : 0;
  const again = w.hold > 16 && w.hold % 6 === 0;
  const go = (bit) => pressed & bit || (again && mask & bit);
  const dx = (go(IN.RIGHT) ? 1 : 0) - (go(IN.LEFT) ? 1 : 0);
  const dy = (go(IN.UP) ? 1 : 0) - (go(IN.DOWN) ? 1 : 0);
  if (dx || dy) {
    const moved = nudge(w, i, dx, dy * (w.hold > 54 ? 4 : 1));
    if (dx) p.face = dx;
    events.push({ type: moved ? (dx ? "shove" : "hoist") : "stuck" });
  }
  const goal = m.w - p.side * stride(sc) * 0.42;
  p.w = q(p.w + (goal - p.w) * 0.3);
  p.v = 0;
  p.vx = 0;
}

/** The mast in reach, or -1. */
export function nearMast(w) {
  let best = -1;
  let d = REACH * stride(w.sc);
  w.sc.masts.forEach((m, i) => {
    const x = Math.abs(w.set.masts[i].w - w.p.w);
    if ((m.mw || m.mh) && x < d) {
      d = x;
      best = i;
    }
  });
  return best;
}

// ---------- decisions ----------
export function tie(sc, set, lead, foll) {
  if (lead === foll || foll === "vane") return false;
  if (set.lead[lead] === foll) set.lead[lead] = "";
  set.lead[foll] = lead;
  return true;
}

function apply(w, a, events) {
  const { sc, set } = w;
  switch (a.type) {
    case "grab":
      w.grab = a.mast;
      w.hold = 0;
      w.auto = null;
      w.p.side = w.p.w <= set.masts[a.mast].w ? 1 : -1;
      w.p.face = w.p.side;
      events.push({ type: "grab" });
      break;
    case "drop":
      w.grab = -1;
      events.push({ type: "drop" });
      break;
    case "place":
      if (w.phase === "set") events.push({ type: place(w, a.mast, a.w, a.h) ? "shove" : "stuck" });
      break;
    case "nudge":
      if (w.phase === "set") events.push({ type: nudge(w, a.mast, a.dx, a.dy) ? (a.dx ? "shove" : "hoist") : "stuck" });
      break;
    case "tie":
      if (w.phase === "set" && tie(sc, set, a.lead, a.foll)) events.push({ type: "tied" });
      break;
    case "untie":
      for (const k in set.lead) set.lead[k] = sc.tie ? "" : set.lead[k];
      break;
    case "rule": {
      const own = { heron: "h", swift: "s", long: "s" }[a.kite];
      if (w.phase !== "set") break;
      const r = parseRule(a.text, own, sc.letters);
      if (r.error) {
        delete set.rules[a.kite];
        delete set.text[a.kite];
        break;
      }
      set.rules[a.kite] = r.rule;
      set.text[a.kite] = a.text;
      set.lead[a.kite] = { w: "nela", h: "heron", s: "swift" }[r.lead];
      break;
    }
    case "pick":
      set.pick = a.kite;
      break;
    case "stand":
      w.auto = STAND * stride(sc);
      w.grab = -1;
      break;
    case "goto":
      w.auto = q(Math.max(STAND * stride(sc), set.masts[a.mast].w - stride(sc) * 0.42));
      break;
    case "draft":
      // What is on the ribbons when the stand closes is still there when it opens.
      set.draft = { ...a.text };
      break;
    case "travel":
      w.p.w = q(a.x);
      w.p.v = 0;
      w.auto = null;
      break;
    case "fly":
      for (const r of a.rules || []) apply(w, { type: "rule", ...r }, events);
      if (a.pick) set.pick = a.pick;
      if (w.phase === "set" && !missing(sc, set)) launch(w, events);
      break;
    case "down":
      if (w.phase === "over") {
        const { lead } = set;
        const ls = Object.values(w.fly?.ls || {});
        const reads = sc.k === "list";
        setScene(w, w.si, true, reads ? sc.d : undefined);
        // The cord stays where the student tied it. Only the torn list keeps its silk too:
        // there, reading new pairs off a graph is the lesson. Anywhere else it would be the answer.
        if (sc.tie) w.set.lead = lead;
        if (reads) w.silks = ls;
        events.push({ type: "down", graph: reads ? 1 : 0 });
        w.p.w = Math.min(w.p.w, w.sc.W);
        w.auto = STAND * stride(w.sc);
      }
      break;
    case "walk":
      if (w.fly || sc.k === "free") w.auto = w.phase === "won" || sc.k === "free" ? sc.W + stride(sc) * 1.05 : w.fly.end;
      break;
    case "known":
      // Coming back to a level: answers already watched are never dealt again.
      w.old = a.old;
      break;
    case "again":
    case "renumber":
      // a.old: every answer watched so far; a.salt never repeats (game.js keeps count).
      w.rng = (w.rng + 7919 * (a.salt || 1)) >>> 0;
      rand(w);
      w.fresh = 1;
      if (a.old) w.old = a.old;
      setScene(w, w.si, true);
      w.misses = a.type === "again" ? 1 : 0;
      w.auto = null;
      w.p.v = 0;
      w.p.w = w.sc.k === "free" ? 0.2 : STAND * stride(w.sc);
      break;
  }
}

/** Where a mast would land if it were let go at (x, h): the same notches, nothing changed. */
function preview(w, i, x, h) {
  const set = { ...w.set, masts: w.set.masts.map((m) => ({ ...m })) };
  place({ sc: w.sc, set }, i, x, h);
  return set.masts[i];
}

export const rules = { step, apply, preview };
