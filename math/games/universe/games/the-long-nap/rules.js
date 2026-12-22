// The Long Nap — the simulation. The whole world is one plain JSON object.
//
// phase "set"    the student chooses numbers; the wheel is locked
//       "frost"  one frost tests every shell of a nest just closed
//       "wheel"  the years turn, only while something turns them
//       "judged" the target year was reached (or the frost broke in)
//
// Who is awake is never stored: it is computed from the year (awakeAt), so turning
// the wheel back shows exactly what was there.

import { IN, q } from "../../runtime/sim.js";
import { LEVELS, renumber, setUp } from "./levels.js";
import { divides, gcd, isPrime, lcm, product, sum } from "./math.js";

export const FROST = 150;
/** Ticks a success stays on stage before the next task comes by itself. */
export const LINGER = 420;
const LAST = 260;
/** The last level of all stays longer: the whole wood has its night. */
export const FINALE = 720;
/** Years per tick when the wheel starts to move. */
const SLOW = 1 / 30;

export const task = (w) => w.tasks[w.at];
export const nestOf = (w, i = 0) => w.nests[i].map((s) => (s.v === undefined ? w.trees[s.tree][s.node].v : s.v));

/** The sleeps in play right now, one per brood. */
export function sleepsOf(w) {
  const k = task(w);
  if (k.kind === "sleeps") return w.v;
  if (k.kind === "feast" || k.kind === "queen") return sleeps0(k);
  if (k.kind === "partner") return [k.a, w.v[0] || 0];
  if (k.kind === "hide") return [w.v[0] || 0];
  return [];
}
/** The first year every group at a table, or beside a nest, is awake. */
export const firstOf = (k) => sleeps0(k).reduce(lcm);
const sleeps0 = (k) => (k.c ? [k.a, k.b, k.c] : [k.a, k.b]);
/** Pots eaten by a brood of sleep s by the end of year y. */
export const eaten = (k, s, y) => (k.pots ? Math.min(k.pots, Math.floor(y / s)) : 0);
/** Is a brood of sleep s awake in year y? A hungry brood stays down. */
export const awakeAt = (k, s, y) => s > 0 && y > 0 && divides(s, y) && (!k.pots || y / s <= k.pots);
/** How many shells of a nest stand open in year y, from the outside in. */
export function openShells(shells, y) {
  let step = 1;
  let n = 0;
  if (y > 0)
    for (const s of shells) {
      step *= s;
      if (y % step) break;
      n++;
    }
  return n;
}
/** What each shell has counted so far this round: 0 to s - 1, or s when it has just opened. */
export function counts(shells, y) {
  let step = 1;
  return shells.map((s) => {
    const done = Math.floor(y / step);
    const full = y > 0 && y % (step * s) === 0;
    step *= s;
    return full ? s : done % s;
  });
}
export const leaves = (w) => {
  const out = [];
  w.trees.forEach((tree, t) => tree.forEach((p, n) => !p.kids && out.push({ tree: t, node: n, v: p.v, nest: p.nest })));
  return out;
};

// ---------- what a try means ----------
/** @returns {{ok: boolean, key: string, tag?: string, vars: any, shown?: number}} */
export function judge(w) {
  const k = task(w);
  const y = w.year;
  switch (k.kind) {
    case "sleeps": {
      const [first, last] = [k.years[0], k.years.at(-1)];
      const all = w.v.every((s) => k.years.every((f) => awakeAt(k, s, f)));
      const vars = { y: first, a: first, b: last, s: w.v[0], n: w.v.filter((s) => awakeAt(k, s, last)).length, p: first / w.v[0], r: last / w.v[0], tried: [...w.v] };
      if (all) return { ok: true, key: k.broods > 1 ? "okTrio" : "okFlowers", vars };
      const multiple = w.v.some((s) => s > last && k.years.some((f) => s % f === 0));
      const tag = multiple ? "factors-multiples-confused" : undefined;
      if (k.broods > 1) return { ok: false, key: multiple ? "noTrioLong" : vars.n ? "noTrioSome" : "noTrio", tag, vars };
      const s = w.v[0];
      if (s > last) return { ok: false, key: "noFlowersLong", tag, vars };
      const reach = k.years.map((f) => divides(s, f));
      if (reach[0] && reach[1]) return { ok: false, key: "noFlowersHoney", vars };
      return { ok: false, key: reach[0] ? "noFlowersSecond" : reach[1] ? "noFlowersFirst" : "noFlowers", vars };
    }
    case "feast": {
      const first = firstOf(k);
      const all = sleeps0(k);
      const vars = { a: k.a, b: k.b, y };
      if (y === first) return { ok: true, key: k.c ? "okFeast3" : "okFeast", vars };
      if (y % first === 0) return { ok: false, key: "noFeastLate", vars, shown: 1 };
      const shown = y > first ? 1 : 0;
      if (all.every((s) => s % y === 0)) return { ok: false, key: "noFeastAsleep", tag: "factors-multiples-confused", vars, shown };
      const up = all.filter((s) => y % s === 0).length;
      if (y === sum(all)) return { ok: false, key: up > 1 ? "noFeastTwo" : up ? "noFeastOne" : "noFeastSum", tag: "op-added-instead-of-multiplied", vars, shown };
      return { ok: false, key: up > 1 ? "noFeastTwo" : up ? "noFeastOne" : "noFeast", vars, shown };
    }
    case "partner": {
      const s = w.v[0];
      const vars = { a: k.a, s, y: k.duet };
      const first = lcm(k.a, s);
      if (first === k.duet) return { ok: true, key: "okPartner", vars };
      return { ok: false, key: first < k.duet ? "noPartnerSoon" : "noPartner", vars };
    }
    case "hide": {
      const s = w.v[0];
      const met = lcm(s, k.owl) === y;
      return met && y <= k.through ? { ok: false, key: "noHide", vars: { s, o: k.owl, y } } : { ok: true, key: "okHide", vars: { s, o: k.owl, y: k.through } };
    }
    case "open": {
      const need = product(k.shells);
      const vars = { y, n: k.shells.length, b: k.shells[0] };
      if (y === need) return { ok: true, key: k.power ? "okStack" : "okOpen", vars };
      if (y === sum(k.shells))
        return { ok: false, key: k.power ? "noStackTimes" : "noOpenSum", tag: k.power ? "exponent-as-multiplication" : "op-added-instead-of-multiplied", vars, shown: y > need ? 1 : 0 };
      if (y > need) return { ok: false, key: y % need ? "noOpenPast" : "noOpenLate", vars, shown: 1 };
      return { ok: false, key: "noOpen", vars };
    }
    case "tree":
      return { ok: true, key: "okTree", vars: { n: k.n } };
    case "share": {
      const [a, b] = [product(nestOf(w, 0)), product(nestOf(w, 1))];
      const vars = { a, b, n: k.n, l: k.limit };
      return a <= k.limit && b <= k.limit ? { ok: true, key: "okShare", vars } : { ok: false, key: "noShare", vars };
    }
    default: {
      const mine = nestOf(w);
      const own = product(mine);
      const first = lcm(k.a, k.b);
      const vars = { a: k.a, b: k.b, y, n: own, s: own % k.a ? k.a : k.b, v: mine.find((x) => !isPrime(x)) || 0 };
      if (own === first) return { ok: true, key: "okQueen", vars };
      const early = mine.some((v) => !isPrime(v));
      return { ok: false, key: own < first ? "noQueenSoon" : early ? "noQueenSeam" : "noQueenTwice", tag: early ? "factorization-stopped-early" : undefined, vars, shown: own > first ? 1 : 0 };
    }
  }
}
/** Has the wheel already shown the year the task asks for? Then its numbers are used up. */
export function revealed(w) {
  const k = task(w);
  if (k.kind === "feast" || k.kind === "queen") return w.year >= firstOf(k);
  return k.kind === "open" && w.year >= product(k.shells);
}
/** After two misses, or once the answer was on screen, going back brings new numbers. */
export const usedUp = (w) => !!w.shown || w.tries >= 2;

/** The student's own answer, for the record. */
export function given(w) {
  const k = task(w);
  if (k.kind === "feast" || k.kind === "open") return String(w.end);
  if (w.nests.length) return w.nests.map((_, i) => nestOf(w, i).join("x")).join(" | ");
  return w.v.join(", ");
}

const MECHANIC = { sleeps: "carve-sleep", partner: "carve-sleep", hide: "hide-sleep", feast: "lay-feast", open: "nest-year", tree: "split-pod", share: "share-pods", short: "write-power", queen: "build-nest" };
export const mechanicOf = (k) => MECHANIC[k.kind] || "turn-years";

function settle(w, r, ev) {
  w.phase = "judged";
  w.t = 0;
  w.ok = r.ok ? 1 : 0;
  w.turn = 0;
  w.hold = 0;
  const k = task(w);
  w.last = { key: r.key, vars: { ...r.vars } };
  if (r.ok) w.solved++;
  else {
    w.misses++;
    // Frost only says which pod is unfinished: that is no guess at the answer.
    if (r.key !== "noSeam") w.tries++;
    if (r.shown) w.shown = 1;
  }
  ev.push({
    type: "outcome",
    ok: r.ok,
    key: r.key,
    vars: { ...r.vars, at: w.at, shown: r.ok || r.shown ? 1 : 0 },
    mechanic: mechanicOf(k),
    misconception: r.tag,
    detail: { task: k.kind, answer: given(w) },
  });
}

// ---------- the years ----------
/** One more year has come. */
function newYear(w, ev) {
  w.year++;
  if (w.year > w.far) {
    w.far = w.year;
    const k = task(w);
    const up = [];
    sleepsOf(w).forEach((s, i) => awakeAt(k, s, w.year) && up.push(i));
    const owl = k.owl && w.year % k.owl === 0 ? 1 : 0;
    const shells = w.nests.length && !k.roots ? openShells(nestOf(w), w.year) : 0;
    const nests = k.roots ? w.nests.map((_, i) => openShells(nestOf(w, i), w.year)) : [];
    ev.push({ type: "year", y: w.year, up, owl, shells, nests, last: w.year === w.end ? 1 : 0 });
  }
  if (w.year < w.end) return;
  w.turn = 0;
  if (task(w).kind === "free") {
    w.phase = "judged";
    w.ok = 1;
    w.solved++;
    w.t = 0;
    ev.push({ type: "freeDone" });
  } else settle(w, judge(w), ev);
}

function turn(w, dir, ev) {
  w.hold = dir ? Math.min(600, w.hold + 1) : Math.max(0, w.hold - 4);
  // Slow for the first years, then faster; any distance takes a few seconds, never minutes.
  const top = Math.max(1 / 9, w.end / 420);
  const rate = SLOW + (top - SLOW) * Math.min(1, w.hold / 150) ** 1.4;
  if (dir < 0) {
    if (w.turn > 0) w.turn = q(Math.max(0, w.turn - rate));
    else if (w.year > 0) {
      w.year--;
      w.turn = q(Math.max(0, 1 - rate));
    }
    return;
  }
  if (!dir && !w.turn) return;
  w.turn = q(w.turn + rate);
  while (w.turn >= 1 && w.phase === "wheel") {
    w.turn = q(w.turn - 1);
    if (!dir) w.turn = 0;
    newYear(w, ev);
  }
}

/** Where the wheel stops by itself. */
function endYear(w) {
  const k = task(w);
  switch (k.kind) {
    case "sleeps":
      return k.years.at(-1);
    case "partner":
      return k.duet;
    case "hide":
      return Math.min(k.through, lcm(w.v[0], k.owl));
    case "share":
      return k.limit;
    case "tree":
      return k.n;
    default: {
      // The queen: until her nest opens, or until both broods sing over a closed one.
      return Math.min(product(nestOf(w)), lcm(k.a, k.b));
    }
  }
}

function next(w, ev) {
  if (w.at + 1 < w.tasks.length) {
    w.at++;
    w.misses = 0;
    w.tries = 0;
    w.again = 0;
    w.shown = 0;
    setUp(w);
    ev.push({ type: "task" }, { type: "checkpoint", id: `t${w.at}` });
  } else if (!w.over) {
    w.over = 1;
    ev.push({ type: "complete" });
  }
}

function step(w, mask, prev, ev) {
  const dir = mask & IN.RIGHT ? 1 : mask & IN.LEFT ? -1 : 0;
  w.t++;
  if (w.phase === "wheel") return turn(w, dir, ev);
  if (w.phase === "frost") {
    if (w.t < FROST) return;
    const bad = [];
    w.nests.forEach((_, i) => nestOf(w, i).forEach((v, j) => !isPrime(v) && bad.push([i, j])));
    if (bad.length) {
      for (const [i, j] of bad) {
        const s = w.nests[i][j];
        w.trees[s.tree][s.node].crack = 1;
      }
      const k = task(w);
      return settle(w, { ok: false, key: "noSeam", tag: "factorization-stopped-early", vars: { v: nestOf(w, bad[0][0])[bad[0][1]], n: k.n || 0 } }, ev);
    }
    ev.push({ type: "holds" });
    w.phase = "wheel";
    w.t = 0;
    return;
  }
  if (w.phase === "judged") {
    if (w.ok && w.t >= (w.at + 1 < w.tasks.length ? LINGER : w.level === LEVELS.length - 1 ? FINALE : LAST)) next(w, ev);
    return;
  }
  // Choosing: left and right move the lantern of attention between sleepers.
  const edge = mask & ~prev;
  const many = Math.max(w.v.length, leaves(w).length, sleepsOf(w).length);
  if (many > 1 && edge & (IN.LEFT | IN.RIGHT)) {
    w.sel = (w.sel + (edge & IN.RIGHT ? 1 : many - 1)) % many;
    ev.push({ type: "select" });
  } else if (many <= 1 && edge & (IN.LEFT | IN.RIGHT)) {
    w.sel = w.sel ? 0 : 1;
    ev.push({ type: "locked" });
  }
}

const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

/** Why a set of numbers cannot be put to bed yet; "" when it can. A string key, never an answer. */
export function refuse(k, v) {
  if (k.kind === "feast" || k.kind === "open") return whole(v[0], 1, 999) ? "" : "badYear";
  if (k.kind === "short") return v.length === k.want.length && v.every((n) => whole(n, 1, 99)) ? "" : "badCount";
  if (!v.every((n) => whole(n, 1, 99))) return "badSleep";
  if (k.kind === "sleeps") {
    if (v.length !== k.broods) return "badSleep";
    if (new Set(v).size < v.length) return "badSame";
    if (k.broods > 1 && v.includes(1)) return "badOne";
    if (k.fussy && v.includes(k.years[0])) return "badFussy";
  }
  if (k.kind === "hide" && (v[0] < k.lo || v[0] > k.hi)) return "badRange";
  if (k.kind === "partner" && v[0] > k.hi) return "badHi";
  return "";
}
/** Can this nest be closed? */
export function refuseNest(w) {
  const k = task(w);
  if (w.nests.some((n) => !n.length)) return "badEmpty";
  if (k.kind !== "queen" && leaves(w).some((l) => l.nest < 0)) return "badLeft";
  return "";
}

function apply(w, a, ev) {
  const k = task(w);
  if (a.type === "travel") {
    // "Guide me there": the wheel turns by itself to the year already chosen.
    if (w.phase !== "wheel") return;
    for (let i = 0; i < 1200 && w.phase === "wheel"; i++) newYear(w, ev);
    return;
  }
  if (a.type === "next") {
    if (w.phase === "judged" && w.ok) next(w, ev);
    return;
  }
  if (a.type === "renumber") {
    if (k.kind === "free") return;
    renumber(w, a.salt | 0, a.avoid);
    ev.push({ type: "task", fresh: 1 });
    return;
  }
  if (a.type === "retry") {
    if (w.phase !== "judged" || w.ok) return;
    if (usedUp(w)) {
      renumber(w, 0, a.avoid);
      ev.push({ type: "task", fresh: 1 });
      return;
    }
    // The same numbers again: the years go back and only what broke comes loose.
    w.phase = "set";
    w.t = 0;
    w.year = w.far = w.turn = w.end = w.hold = 0;
    w.nests = w.nests.map((n) => n.filter((s) => s.tree === undefined || !w.trees[s.tree][s.node].crack));
    for (const tree of w.trees)
      for (const p of tree)
        if (p.crack) {
          p.crack = 0;
          p.nest = -1;
        }
    ev.push({ type: "back" });
    return;
  }
  if (w.phase !== "set") return;
  switch (a.type) {
    case "commit": {
      if (w.trees.length || refuse(k, a.v)) return;
      if (k.kind === "short") {
        w.v = [...a.v];
        const ok = k.want.every(([, n], i) => n === a.v[i]);
        const times = !ok && k.want.some(([p, n], i) => n > 1 && a.v[i] === p * n);
        return settle(w, { ok, key: ok ? "okShort" : "noShort", tag: times ? "exponent-as-multiplication" : undefined, vars: { n: k.n } }, ev);
      }
      if (k.kind === "feast" || k.kind === "open") w.end = a.v[0];
      else {
        w.v = [...a.v];
        w.end = endYear(w);
      }
      w.phase = "wheel";
      w.t = 0;
      ev.push({ type: "bed" });
      return;
    }
    case "split": {
      const p = w.trees[a.tree]?.[a.node];
      if (!p || p.kids || p.nest >= 0 || !whole(a.a, 1, 999) || !whole(a.b, 1, 999)) return;
      const made = a.a * a.b;
      if (made !== p.v) return void ev.push({ type: "split", ok: 0, how: "spill", left: p.v - made, tree: a.tree, node: a.node, v: p.v, a: a.a, b: a.b });
      if (a.a === 1 || a.b === 1) return void ev.push({ type: "split", ok: 0, how: "dust", left: 0, tree: a.tree, node: a.node, v: p.v, a: a.a, b: a.b });
      const tree = w.trees[a.tree];
      const at = tree.length;
      p.kids = [at, at + 1];
      for (const v of [a.a, a.b]) tree.push({ v, kids: null, up: a.node, nest: -1, crack: 0 });
      ev.push({ type: "split", ok: 1, how: "fork", left: 0, tree: a.tree, node: a.node, v: p.v, a: a.a, b: a.b });
      w.sel = leaves(w).findIndex((l) => l.tree === a.tree && l.node === at);
      return;
    }
    case "nest": {
      const p = w.trees[a.tree]?.[a.node];
      if (!p || p.kids) return;
      if (p.nest >= 0) w.nests[p.nest] = w.nests[p.nest].filter((s) => s.tree !== a.tree || s.node !== a.node);
      p.nest = a.nest >= 0 && a.nest < w.nests.length ? a.nest : -1;
      // The newest pod closes around the others: it becomes the outer shell.
      if (p.nest >= 0) w.nests[p.nest].unshift({ tree: a.tree, node: a.node });
      ev.push({ type: "nest", into: p.nest, v: p.v });
      return;
    }
    case "close":
      if (!w.trees.length || refuseNest(w)) return;
      w.end = endYear(w);
      w.t = 0;
      if (k.kind === "queen") {
        // Her nest is judged by the broods first: the frost comes for what they leave shut.
        const own = product(nestOf(w));
        const first = lcm(k.a, k.b);
        w.phase = own === first ? "frost" : "wheel";
      } else w.phase = "frost";
      ev.push({ type: w.phase === "frost" ? "frost" : "bed" });
      return;
  }
}

export const rules = { step, apply };
