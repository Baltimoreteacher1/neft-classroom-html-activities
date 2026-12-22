// Borrowed Wind: every act recomputed from its printed numbers and again from the corners
// that are drawn, every line after a miss checked against the attempt it answers, and
// bots that try to win without working anything out.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const game = (p) => import(at(`games/borrowed-wind/${p}.js`));
const { IN, Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const A = await game("acts");
const { CATALOG, PLAN } = await game("catalog");
const M = await game("math");
const R = await game("rules");
const G = await game("shapes");
const H = await game("hints");
const S = await game("seen");
const { TAG, ideas } = await game("diagnose");
const { STRINGS } = await game("strings");
const labels = (
  await import(fileURLToPath(new URL("../../data/misconception-labels.json", import.meta.url)), {
    with: { type: "json" },
  })
).default;

const SEEDS = 340;
const KEYS = [...new Set(PLAN.flat())];
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

// ---------- an independent answer, in square feet, from the numbers a student reads ----------
/** Lift of the whole sail for a climb with values `v` in feet, or of a sewn sail. */
function area(a, v = {}) {
  switch (a.key) {
    case "riseH":
      return a.b * v.h;
    case "routes":
      return v.b * v.h;
    case "rhombus":
      return a.s * v.h;
    case "slant":
    case "pole":
      return a.b * a.h;
    case "torn":
    case "triPole":
      return (a.b * a.h) / 2;
    case "triRise":
    case "triFurl":
      return (a.b * v.h) / 2;
    case "triRoutes":
      return (v.b * v.h) / 2;
    case "triBase":
      return (v.b * a.h) / 2;
    case "linked":
      return (a.p + a.q) * a.h;
    case "parted":
    case "trapPole":
      return ((a.p + a.q) * a.h) / 2;
    case "trapOther":
    case "trapLong":
      return ((a.p + v.q) * a.h) / 2;
    case "trapRoutes":
    case "trapFurl":
      return ((v.p + v.q) * a.h) / 2;
    case "house":
      return a.w * a.r + (a.w * a.t) / 2;
    case "poleRoof":
      return v.b * v.h;
    case "pairCut":
      return ((v.p + v.q) * a.h) / 2;
    case "sewOn":
      return a.w * a.r + v.v * v.u * (v.tri ? 0.5 : 1);
    case "roofHole":
      return a.W * a.H + (a.W * v.t) / 2 - v.w * a.u;
    case "skirt":
      return v.k * panelOf(a.s, a.a) + a.s * v.d;
    case "window":
      return a.W * a.H - v.w * v.h * (v.tri ? 0.5 : 1);
    case "houseFurl":
      return a.w * v.r + (a.w * v.t) / 2;
    case "bite":
      return a.W * a.H - a.v * a.u;
    case "wheelFirst":
    case "wheelLast":
      return a.open * panelOf(a.s, a.a);
    case "star":
      return a.n * panelOf(a.s, a.a) + (v.m * a.s * v.t) / 2;
    case "panels":
      return v.k * panelOf(a.s, a.a);
    case "twoWheels":
      return v.k * panelOf(a.s, a.a) + v.m * panelOf(a.s2, a.a2);
  }
}
/** One triangle of a wheel, from the numbers on the screen. */
const panelOf = (s, a) => (s * a) / 2;
/** Sails that show an "about" height; their cloth is drawn at the true size. */
const ROUND = new Set(["wheelFirst", "skirt", "wheelLast", "star", "panels", "twoWheels"]);
const feet = (a, set) =>
  Object.fromEntries(
    A.fieldsOf(a)
      .map((f) => [f.id, f.kind === "ft" ? set[f.id] / 10 : set[f.id]])
      .concat([["tri", set.tri || 0]]),
  );
/** Is this setting right? */
function right(a, set) {
  const v = feet(a, set);
  const hits = near;
  if (!A.isBuilt(a)) return A.fieldsOf(a).every((f) => hits(area(a), set[f.id]));
  if (!hits(area(a, v), a.at)) return false;
  if (a.key === "poleRoof") return v.h <= a.tall && v.h <= a.s && v.b <= a.beam;
  if (a.key === "pairCut") return v.q <= a.cap;
  if (a.key === "triFurl")
    return near((v.c * v.h) / 2, a.at2) || near(((a.b - v.c) * v.h) / 2, a.at2);
  if (a.key === "trapFurl") return near((v.p * a.h) / 2, a.at2) || near((v.q * a.h) / 2, a.at2);
  if (a.key === "houseFurl") return near(a.w * v.r, a.at2) || near((a.w * v.t) / 2, a.at2);
  if (a.key === "panels") return hits((area(a, v) / v.k) * v.m, a.at2);
  if (a.key === "trapRoutes") return Math.min(v.p, v.q) <= a.cap;
  if (a.wide) {
    const lean = (set.lean || 0) / 10;
    const width =
      a.key === "routes"
        ? v.b + Math.abs(lean)
        : Math.max(v.b / 2, lean) - Math.min(-v.b / 2, lean);
    return width <= a.wide + 1e-9 || v.h <= a.tall;
  }
  return true;
}
const rng = (seed) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
};
/** Worlds a student can meet: first visits and later ones. */
function* acts(n = SEEDS) {
  for (let level = 0; level < PLAN.length; level++)
    for (let s = 0; s < n; s++) yield* A.createWorld(level, s + 1, s).acts;
}
/** Every act that can ever be asked. */
const ALL = KEYS.flatMap((k) => [A.firstAct(k), ...A.pool(k)]);

/** Correct settings of a climb: a search on the half-foot marks, with the own judge. */
function answers(a, max = 1e9) {
  const F = A.fieldsOf(a);
  if (!A.isBuilt(a)) return [Object.fromEntries(F.map((f) => [f.id, Math.round(area(a))]))];
  const out = [];
  const walk = (i, o) => {
    if (out.length >= max) return;
    if (i === F.length) return void (right(a, o) && out.push({ ...o, lean: 0 }));
    for (let v = F[i].min; v <= F[i].max; v += F[i].kind === "ft" ? 5 : 1)
      walk(i + 1, { ...o, [F[i].id]: v });
  };
  walk(0, { lean: 0, tri: 0 });
  if (A.hasShape(a)) walk(0, { lean: 0, tri: 1 });
  return out;
}

test("levels, acts and pools", () => {
  assert.equal(CATALOG.length, 15);
  assert.equal(PLAN.length, 15);
  assert.equal(new Set(CATALOG.map((l) => l.id)).size, 15);
  for (const l of CATALOG)
    for (const k of ["title", "discovery"]) assert.ok(l[k].en && l[k].es && l[k].en !== l[k].es);
  for (const k of KEYS) {
    const p = A.pool(k);
    assert.ok(p.length >= 8, `${k}: ${p.length} sets of numbers`);
    assert.equal(new Set(p.map(A.keyOf)).size, p.length, `${k} repeats a set`);
  }
});

test("no right answer is refused and no wrong one accepted", () => {
  let n = 0;
  const known = new Map();
  let s = 0;
  for (const a of acts()) {
    s++;
    const r = rng(s);
    const F = A.fieldsOf(a);
    const id = a.key + A.keyOf(a);
    if (!known.has(id)) known.set(id, answers(a, 12));
    const good = known.get(id);
    assert.ok(good.length, `${id} has no answer on the half-foot marks`);
    const tries = [...good];
    for (let i = 0; i < 14; i++) {
      // Near misses, and anything at all.
      const g = { ...good[Math.floor(r() * good.length)] };
      for (const f of F)
        if (r() < 0.6)
          g[f.id] =
            r() < 0.7
              ? g[f.id] + Math.round((r() - 0.5) * 8)
              : f.min + Math.floor(r() * (f.max - f.min));
      if (A.canLean(a)) g.lean = Math.round((r() - 0.5) * 120);
      if (A.hasShape(a)) g.tri = r() < 0.5 ? 1 : 0;
      tries.push(g);
    }
    for (const g of tries) {
      const set = R.clean(a, g);
      if (!set) continue;
      assert.equal(R.judge(a, set).ok, right(a, set), `${id} ${JSON.stringify(set)}`);
      n++;
    }
  }
  assert.ok(n > 40000, `${n} settings judged`);
});

test("the drawing is to scale: corners give the same area as the rule", () => {
  const shoe = (p) =>
    Math.abs(
      p.reduce(
        (s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y,
        0,
      ),
    ) / 2;
  const r = rng(5);
  for (const a of ALL)
    for (let i = 0; i < 6; i++) {
      const set = { lean: A.canLean(a) ? Math.round((r() - 0.5) * 100) : 0, tri: i % 2 };
      for (const f of A.fieldsOf(a)) set[f.id] = f.min + Math.floor(r() * (f.max - f.min));
      if (!A.hasShape(a)) set.tri = 0;
      for (const s of G.sails(a, set)) {
        const cloth = s.parts.reduce((t, q) => t + (q.off ? 0 : q.hole ? -1 : 1) * shoe(q.p), 0);
        assert.ok(
          near(cloth, G.lifts(a, set).whole / M.ONE, ROUND.has(a.key) ? 1 : 1e-6),
          `${a.key} ${JSON.stringify(set)}: ${cloth}`,
        );
        // Every printed length is the length of the edge that is drawn.
        for (const e of s.edges)
          assert.ok(
            Math.abs(Number(e.text) - Math.hypot(e.a[0] - e.b[0], e.a[1] - e.b[1])) < 0.051,
            `${a.key}: ${e.text}`,
          );
        for (const p of [...(s.plumb || []), ...(s.spokes || (s.spoke ? [s.spoke] : []))])
          assert.ok(
            Math.abs(Number(p.text) - Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1])) < 0.051,
            `${a.key}: ${p.text}`,
          );
      }
      // One link is a third of a foot, and the sail stops where chain and lift are equal.
      if (!A.isBuilt(a)) assert.ok(near(G.lifts(a, set).whole / M.ONE, area(a)));
    }
});

test("a printed wheel height gives whole links, within one link of the true wheel", () => {
  for (const a of ALL)
    if (ROUND.has(a.key) && !A.isBuilt(a)) {
      const by = (a.open * a.s * a.a) / 2;
      assert.ok(near(by, Math.round(by)), a.key);
      assert.ok(Math.abs(by - a.open * M.panel(a.n, a.s)) <= 1, `${a.key} ${by} ${area(a)}`);
      assert.ok(R.judge(a, R.clean(a, { n: Math.round(by), lean: 0 })).ok);
    }
});

test("about: the numbers shown add up to exactly what is accepted", () => {
  const T = (s, a) => (s * a) / 2;
  let n = 0;
  for (const a of ALL.filter((q) => ROUND.has(q.key))) {
    const F = A.fieldsOf(a);
    if (!A.isBuilt(a)) {
      for (let k = 0; k <= 200; k++)
        assert.equal(R.judge(a, R.clean(a, { n: k })).ok, near(k, a.open * T(a.s, a.a)));
      continue;
    }
    let wins = 0;
    for (let x = F[0].min; x <= F[0].max; x++)
      for (let y = F[1].min; y <= F[1].max; y++) {
        const sums = {
          skirt: () => [x * T(a.s, a.a) + (a.s * y) / 10],
          star: () => [a.n * T(a.s, a.a) + (x * a.s * y) / 20],
          panels: () => [x * T(a.s, a.a), y * T(a.s, a.a)],
          twoWheels: () => [x * T(a.s, a.a) + y * T(a.s2, a.a2)],
        }[a.key]();
        const want = near(sums[0], a.at) && (sums.length < 2 || near(sums[1], a.at2));
        const got = R.judge(a, R.clean(a, { [F[0].id]: x, [F[1].id]: y })).ok;
        assert.equal(got, want, `${a.key} ${x} ${y}: ${sums} for ${a.at}`);
        wins += got ? 1 : 0;
        n++;
      }
    assert.ok(wins, `${A.keyOf(a)} cannot be won`);
  }
  assert.ok(n > 20000, `${n}`);
  // The tester's case: 21 + 28 is 49, not 48.
  const skirt = { key: "skirt", n: 6, s: 4, a: 3.5, at: 48 };
  assert.equal(R.judge(skirt, R.clean(skirt, { k: 3, d: 70 })).ok, false);
});

test("every limit is said truly, and a number past it is not called unreadable", async () => {
  const { Desk } = await game("desk");
  const roof = A.firstAct("poleRoof");
  assert.match(STRINGS.en["goal-poleRoof"], /base is \{beam\} ft at most/);
  assert.match(STRINGS.es["goal-poleRoof"], /base mide \{beam\} pies como máximo/);
  for (const lang of ["en", "es"])
    assert.ok(
      !/\b(beam|viga)\b/i.test(Object.values(STRINGS[lang]).join(" ").replaceAll("{beam}", "")),
    );
  // The base is what is capped, not the width of the leaning sail.
  for (const a of [roof, ...A.pool("poleRoof")]) {
    assert.ok(R.clean(a, { b: a.beam * 10, h: 20 }));
    assert.equal(R.clean(a, { b: a.beam * 10 + 1, h: 20 }), null);
  }
  for (const [k, id] of [
    ["skirt", "d"],
    ["star", "t"],
  ]) {
    const max = A.fieldsOf(A.firstAct(k)).find((f) => f.id === id).max / 10;
    assert.ok(STRINGS.en[`goal-${k}`].includes(`${max} ft at most`));
    assert.ok(STRINGS.es[`goal-${k}`].includes(`${max} pies como máximo`));
    const d = new Desk();
    d.load(A.firstAct(k));
    assert.equal(d.type(id, String(max + 1)), false);
    assert.equal(d.out[id], true);
    d.type(id, "2.55");
    assert.equal(d.out[id], false);
  }
});

// ---------- what is said after a miss ----------
/** The claim each line makes, worked out again from the numbers. `n`: the links let go. */
const say = {
  cHigh: (a, s) => sails(a, s).some((d) => d > 0) && sails(a, s)[0] >= 0,
  cLow: (a, s) => sails(a, s).some((d) => d < 0),
  cSlant: (a, _s, n) => n === a.b * a.s || n === (a.b * a.s) / 2,
  cAround: (a, _s, n) =>
    (a.s && a.b ? 2 * (a.b + a.s) : 2 * (a.W + a.H)) === n || (a.b && a.s && 2 * (a.b + a.h) === n),
  cHalfPara: (a, _s, n) => n * 2 === area(a) && ["slant", "pole"].includes(a.key),
  cAdd: (a, _s, n) => n === a.b + a.h,
  cAddSlant: (a, _s, n) => n === a.b + a.s,
  cAddAll: (a, _s, n) => n === (a.key === "house" ? a.w + a.r + a.t : a.p + a.q + a.h),
  cNoHalf: (a, _s, n) => n === a.b * a.h && near(area(a) * 2, n),
  cPair: (a, _s, n) => a.key === "linked" && n * 2 === area(a),
  cOneEdge: (a, _s, n) => (n === a.p * a.h || n === a.q * a.h) && a.p !== a.q,
  cTimes: (a, _s, n) => n === a.p * a.q,
  cTwin: (a, _s, n) => near(area(a) * 2, n),
  cSlantTrap: (a, _s, n) => [(a.p + a.q) * a.s, ((a.p + a.q) * a.s) / 2].includes(n),
  cRoof: (a, _s, n) => near(n - area(a), ((a.w || a.W) * a.t) / 2),
  cMissing: (a, _s, n) => n < area(a) && [a.w * a.r, (a.w * a.t) / 2].some((x) => near(x, n)),
  cHole: (a, _s, n) => near(n - area(a), a.v * a.u),
  cHoleAdd: (a, _s, n) => near(n - area(a), 2 * a.v * a.u),
  cWheelHalf: (a, _s, n) => near(n, a.open * a.s * a.a),
  cOnePanel: (a, _s, n) => a.open > 1 && [(a.s * a.a) / 2, a.s * a.a].some((x) => near(x, n)),
  cRolled: (a, _s, n) => a.open < a.n && near(n, (a.n * a.s * a.a) / 2),
  cAroundWheel: (a, _s, n) => n === a.n * a.s,
  cWheelAdd: (a, _s, n) => near(n, (a.s * a.a) / 2 + a.open),
  cNoTall: (a, _s, n) => n === a.open * a.s,
  cNoSide: (a, _s, n) => near(n, a.open * a.a),
  sHigh: (a, s) => area(a, feet(a, s)) < a.at,
  sLow: (a, s) => area(a, feet(a, s)) > a.at,
  sHalf: (a, s) =>
    area(a, feet(a, s)) < a.at && near((a.n * a.s * a.a) / 2 + (s.m * a.s * s.t) / 10, a.at),
  kLow: (a, s) => area(a, feet(a, s)) < a.at,
  kHigh: (a, s) => area(a, feet(a, s)) > a.at,
  kRock: (a, s) => wide(a, s) > a.wide && s.h / 10 > a.tall && area(a, feet(a, s)) > 0,
  kSlot: (a, s) => Math.min(s.p, s.q) / 10 > a.cap,
  kPinned: (a, s) => area(a, feet(a, s)) > a.at,
  kAdd: (a, s) => (a.b || s.b / 10) + s.h / 10 === a.at,
  // Measured on the drawing itself, corner to corner: a leaning sail is longer around.
  kAround: (a, s) => Math.abs(rim(a, s) - a.at) < 0.051,
  kPole: (a, s) => near((s.b / 10) * a.s, a.at) && G.sails(a, s)[0].box.y1 < a.s,
  kRoofLow: (a, s) => s.h / 10 > a.tall,
  kPatchBig: (a, s) => area(a, feet(a, s)) > a.at,
  kPatchSmall: (a, s) => area(a, feet(a, s)) < a.at,
  kPatchHalf: (a, s) =>
    s.tri === 1 && area(a, feet(a, s)) < a.at && near(a.w * a.r + (s.v * s.u) / 100, a.at),
  kHoleSkip: (a, s) => area(a, feet(a, s)) < a.at && near(a.W * a.H + (a.W * s.t) / 20, a.at),
  kSkirtHalf: (a, s) =>
    area(a, feet(a, s)) < a.at && near(s.k * a.s * a.a + (a.s * s.d) / 10, a.at),
  kDouble: (a, s) => near(area(a, feet(a, s)), 2 * a.at),
  kHalf: (a, s) => near(area(a, feet(a, s)) * 2, a.at),
  kTrapHalf: (a, s) => near(area(a, feet(a, s)) * 2, a.at),
  kTrapTimes: (a, s) => near(((a.p ?? s.p / 10) * s.q) / 10, a.at),
  kWinBig: (a, s) => area(a, feet(a, s)) < a.at,
  kWinSmall: (a, s) => area(a, feet(a, s)) > a.at,
  kWinHalf: (a, s) =>
    s.tri === 1 && area(a, feet(a, s)) > a.at && near(a.W * a.H - (s.w * s.h) / 100, a.at),
  kRoof: (a, s) =>
    a.key === "roofHole"
      ? area(a, feet(a, s)) !== a.at && near(a.W * a.H + (a.W * s.t) / 10 - (s.w * a.u) / 10, a.at)
      : area(a, feet(a, s)) < a.at && near((a.w * (s.r + s.t)) / 10, a.at),
  kPanelHalf: (a, s) => area(a, feet(a, s)) < a.at && near(s.k * a.s * a.a, a.at),
  kPanelHalf2: (a, s) =>
    first(a, s) && near(s.m * a.s * a.a, a.at2) && s.m * panelOf(a.s, a.a) < a.at2,
  kMany: (a, s) => area(a, feet(a, s)) > a.at,
  kFew: (a, s) => area(a, feet(a, s)) < a.at,
  kMany2: (a, s) => first(a, s) && s.m * panelOf(a.s, a.a) > a.at2,
  kFew2: (a, s) => first(a, s) && s.m * panelOf(a.s, a.a) < a.at2,
  kSeamHigh: (a, s) => first(a, s) && left(a, s) > a.at2,
  kSeamLow: (a, s) => first(a, s) && left(a, s) < a.at2,
  kSeamHalf: (a, s) => first(a, s) && near(left(a, s) * 2, a.at2),
};
/** The way around the cloth, from the corners on the screen. */
const rim = (a, s) => {
  const p = G.sails(a, s)[0].parts[0].p;
  return p.reduce((n, [x, y], i) => {
    const q = p[(i + 1) % p.length];
    return n + Math.hypot(x - q[0], y - q[1]);
  }, 0);
};
const shoe = (p) =>
  Math.abs(
    p.reduce((n, [x, y], i) => n + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0),
  ) / 2;
const cloth = (a, s) =>
  G.sails(a, s)[0].parts.reduce((n, q) => n + (q.off ? 0 : q.hole ? -1 : 1) * shoe(q.p), 0);
const sails = (a, s) =>
  A.fieldsOf(a).map((f) => (Math.abs(s[f.id] - area(a)) <= 1e-6 ? 0 : s[f.id] - area(a)));
const wide = (a, s) =>
  (a.key === "routes"
    ? s.b + Math.abs(s.lean)
    : Math.max(s.b / 2, s.lean) - Math.min(-s.b / 2, s.lean)) / 10;
const first = (a, s) => Math.abs(area(a, feet(a, s)) - a.at) <= 1e-6;
/** What still lifts after the cord: the first part unless only the second would do. */
const left = (a, s) => {
  const v = feet(a, s);
  return a.key === "triFurl" ? (v.c * v.h) / 2 : a.key === "trapFurl" ? (v.p * a.h) / 2 : a.w * v.r;
};
/** Play one attempt through the real rules and give back its outcome. */
function attempt(level, i, act, set, seed = 7) {
  const w = A.createWorld(level, seed);
  w.i = i;
  w.acts[i] = structuredClone(act);
  const sim = new Simulation(R.rules, w);
  sim.apply({ type: "go", set });
  const out = [];
  for (let t = 0; t < 4000 && sim.world.phase === "run"; t++) {
    const press = ["cord", "sulk"].includes(R.stageOf(sim.world.run)) && t % 2 ? IN.ACT : 0;
    sim.step(press);
    const e = [];
    sim.drain(e);
    out.push(...e);
  }
  return { outcome: out.find((e) => e.type === "outcome"), events: out, world: sim.world };
}
const { diagnose } = await game("diagnose");
/** Wrong settings a real student makes, and random ones. */
function* wrongs(a, r, good) {
  const F = A.fieldsOf(a);
  if (!A.isBuilt(a)) {
    for (const [v] of ideas(a))
      if (Number.isInteger(v)) yield Object.fromEntries(F.map((f) => [f.id, v]));
    if (F.length > 1) for (const [v] of ideas(a)) yield { n: Math.round(area(a)), m: v };
  } else {
    const at = a.at * 10;
    const guess = [a.at, a.at / 2, a.at * 2].flatMap((x) =>
      [a.b, a.s, a.h, a.p, a.w, a.wide, a.tall, a.cap]
        .filter(Boolean)
        .flatMap((y) => [
          (x / y) * 10,
          (x - y) * 10,
          (x / 2 - y) * 10,
          (x / y) * 10 - (a.p || 0) * 10,
          (x / y) * 20,
        ]),
    );
    for (const g of guess) for (const f of F) yield { ...good, [f.id]: Math.round(g / 5) * 5 };
    // Pairs of numbers from the ideas a student really has, each act its own.
    const two = {
      poleRoof: ["b", "h"],
      sewOn: ["v", "u"],
      roofHole: ["t", "w"],
      skirt: ["k", "d"],
      star: ["m", "t"],
      pairCut: ["p", "q"],
    }[a.key];
    if (two)
      for (let x = F[0].min; x <= F[0].max; x += F[0].kind === "ft" ? 5 : 1)
        for (let y = F[1].min; y <= F[1].max; y += 5)
          for (const tri of A.hasShape(a) ? [0, 1] : [0]) yield { [two[0]]: x, [two[1]]: y, tri };
    if (F.length > 1 && a.wide)
      for (let b = 20; b <= 140; b += 5)
        for (const h of [(at / b) * 10, (at / b) * 5, (at / b) * 20, at - b, at / 2 - b])
          yield { b, h: Math.round(h) };
    if (a.key === "window")
      for (let q = 10; q <= a.pw * 10; q += 5)
        for (const k of [100, 200, 50])
          yield { w: q, h: Math.round(((a.W * a.H - a.at) * k) / q), tri: 1 };
    if (a.key === "trapRoutes")
      for (let p = 20; p <= 160; p += 5)
        for (const q of [
          (a.at * 10) / a.h - p,
          (a.at * 20) / a.h - p,
          (a.at * 100) / p,
          (a.at * 20) / a.h - p + 30,
        ])
          yield { p, q: Math.round(q) };
    if (a.key === "houseFurl")
      for (let q = 5; q < 160; q += 5) yield { r: q, t: (a.at / a.w) * 10 - q };
    if (F[0].kind === "count" && F[1].kind === "count")
      for (let k = 0; k <= F[0].max; k++) for (let m = 0; m <= F[1].max; m++) yield { k, m };
  }
  for (let i = 0; i < 10; i++)
    yield Object.fromEntries(F.map((f) => [f.id, f.min + Math.floor(r() * (f.max - f.min + 1))]));
}

test("every line after a miss is true for that attempt, in both languages", () => {
  const used = new Set();
  let n = 0;
  ALL.forEach((a, s) => {
    const r = rng(s + 11);
    const good = answers(a, 1)[0];
    for (const g of wrongs(a, r, good)) {
      const lean = A.canLean(a) && r() < 0.5 ? Math.round((r() - 0.5) * 80) : 0;
      const set = R.clean(a, { tri: 0, ...g, lean });
      if (!set) continue;
      const res = R.judge(a, set);
      if (res.ok) continue;
      const why = diagnose(a, set, res);
      if (!ROUND.has(a.key))
        assert.ok(near(cloth(a, set), area(a, feet(a, set)), 1e-6), `${a.key} is drawn wrong`);
      used.add(why.key);
      assert.ok(say[why.key], `no check for ${why.key}`);
      assert.ok(
        say[why.key](a, set, why.vars?.n),
        `${why.key} is not true: ${JSON.stringify(a)} ${JSON.stringify(set)}`,
      );
      if (why.vars?.n)
        assert.ok(
          A.fieldsOf(a).some((f) => set[f.id] === why.vars.n),
          "the number said is one the student hauled",
        );
      if (why.tag) assert.ok(labels.tags[why.tag], why.tag);
      // No line may carry a number other than the student's own, and none tells the lift.
      for (const lang of ["en", "es"]) {
        const line = STRINGS[lang][why.key];
        assert.ok(line, `${lang} ${why.key}`);
        assert.ok(!/\d/.test(line), line);
        assert.ok(why.vars ? line.includes("{n}") : !line.includes("{"), line);
      }
      n++;
    }
  });
  assert.ok(n > 30000, `${n} misses read`);
  const never = Object.keys(say).filter((k) => !used.has(k));
  assert.deepEqual(never, [], "lines that no attempt ever reaches");
  for (const t of Object.values(TAG)) assert.ok(labels.tags[t], t);
});

test("a miss through the real rules: chain, height, new numbers, saved play", () => {
  for (let level = 0; level < PLAN.length; level++)
    PLAN[level].forEach((key, i) => {
      const a = A.firstAct(key);
      const F = A.fieldsOf(a);
      const good = answers(a, 1)[0];
      const won = attempt(level, i, a, { ...good, tri: 0 });
      assert.equal(won.outcome.ok, true, key);
      assert.equal(won.outcome.key, `ok-${key}`);
      assert.equal(
        won.events.some((e) => e.type === "complete"),
        i === PLAN[level].length - 1,
      );
      for (const d of [-1, 1]) {
        const k = F[0].kind === "ft" ? 5 : F[0].kind === "count" ? 1 : 3;
        const set = R.clean(a, { ...good, tri: 0, [F[0].id]: good[F[0].id] + d * k });
        if (!set || right(a, set)) continue;
        const lost = attempt(level, i, a, set);
        assert.equal(lost.outcome.ok, false, key);
        assert.equal(lost.world.i, i, "a miss does not move on");
        assert.equal(lost.world.phase, "set");
        assert.notEqual(
          A.keyOf(lost.world.acts[i]),
          A.keyOf(a),
          `${key} came back with the same numbers`,
        );
      }
    });
});

test("numbers that were let go once never come back, by any door", () => {
  for (let level = 0; level < PLAN.length; level++)
    for (let seed = 1; seed <= 30; seed++) {
      const id = CATALOG[level].id;
      const save = { objects: {} };
      let w = A.createWorld(level, seed);
      const seenKeys = [];
      for (let k = 0; k < 4; k++) {
        const act = w.acts[0];
        assert.ok(!seenKeys.includes(A.keyOf(act)), `${id} repeats`);
        seenKeys.push(A.keyOf(act));
        const tried = answers(act, 1)[0];
        S.remember(save, id, 0, act, tried);
        // The page is closed in mid-air: only the save is left.
        const back = JSON.parse(JSON.stringify(save));
        if (k % 2)
          w = A.createWorld(
            level,
            seed,
            S.goes(back, id),
            [0, 1, 2].map((i) => S.shown(back, id, i)),
            [0, 1, 2].map((i) => S.tried(back, id, i)),
          );
        else {
          // Checkpoint or Time Machine: the old world, then a renumber.
          const sim = new Simulation(R.rules, structuredClone(w));
          const go = S.renewal(back, id, sim.world);
          assert.ok(go, "an old act asks to be renewed");
          sim.apply(go);
          assert.equal(S.renewal(back, id, sim.world), null);
          w = structuredClone(sim.world);
        }
        const old = R.clean(w.acts[0], tried);
        assert.ok(!old || !right(w.acts[0], old), `${id}: the last numbers would now win`);
      }
    }
});

test("new numbers are no harder than the first ones", () => {
  for (const k of KEYS) {
    const one = A.firstAct(k);
    const big = (a) => (A.isBuilt(a) ? Math.max(a.at, a.at2 || 0) : A.linksOf(a));
    // Rows whose own first numbers are small may grow a little; none grows a lot.
    for (const a of A.pool(k)) {
      assert.ok(big(a) <= Math.max(big(one) * 1.35 + 1, 60), `${k}: ${big(a)} after ${big(one)}`);
      for (const [f, v] of Object.entries(a))
        if (f !== "key" && !["a", "a2"].includes(f))
          assert.ok(Number.isInteger(v), `${k} ${f} ${v}`);
    }
  }
});

test("bots: no fixed answer and no shortcut wins an act often", () => {
  const N = 1200;
  const worst = [];
  for (const k of KEYS) {
    const list = [];
    for (let s = 1; s <= N; s++) {
      const w = { rng: (s * 2654435761) >>> 0, i: 0, acts: [] };
      list.push(A.freshAct(w, A.firstAct(k)));
    }
    const a0 = list[0];
    const F = A.fieldsOf(a0);
    const rate = (f) =>
      list.filter((a) => {
        const set = R.clean(a, { lean: 0, tri: 0, ...f(a) });
        return set && right(a, set);
      }).length / N;
    const rates = {};
    if (!A.isBuilt(a0)) {
      // The best single number of links, always.
      const best = new Map();
      for (const a of list) best.set(Math.round(area(a)), (best.get(Math.round(area(a))) || 0) + 1);
      rates.fixed = Math.max(...best.values()) / N;
      const nums = (a) =>
        Object.entries(a)
          .filter(([f, v]) => typeof v === "number" && !["open", "n", "at"].includes(f))
          .map(([, v]) => v);
      const both = (n) => Object.fromEntries(F.map((f) => [f.id, Math.round(n)]));
      rates.sum = rate((a) => both(nums(a).reduce((x, y) => x + y, 0)));
      rates.product = rate((a) => both(nums(a).reduce((x, y) => x * y, 1)));
      rates.largestTwo = rate((a) => {
        const q = nums(a).sort((x, y) => y - x);
        return both(q[0] * q[1]);
      });
      // By eye: the box around the cloth.
      rates.eye = rate((a) => {
        const b = G.sails(a, {})[0].box;
        return both((b.x1 - b.x0) * (b.y1 - b.y0));
      });
    } else {
      // Every setting on the half-foot marks, counted over all the acts it wins.
      const hits = new Map();
      const known = new Map();
      for (const a of list) {
        const id = A.keyOf(a);
        if (!known.has(id))
          known.set(
            id,
            answers(a).map((g) => JSON.stringify(g)),
          );
        for (const g of known.get(id)) hits.set(g, (hits.get(g) || 0) + 1);
      }
      rates.fixed = Math.max(...hits.values()) / N;
      const F0 = F.map((f) => f.id);
      rates.divide =
        F0.length === 1 && !["riseH", "rhombus"].includes(k)
          ? rate((a) => ({ [F0[0]]: Math.round((a.at / (a.b || a.h || a.s)) * 10) }))
          : 0;
      rates.allOpen =
        F[0].kind === "count" ? rate((a) => ({ k: a.n, m: a.n2 || a.n, d: 30, t: 50 })) : 0;
      rates.half =
        F[0].kind === "count"
          ? rate((a) => ({ k: Math.round(a.n / 2), m: a.n2 ? Math.round(a.n2 / 2) : a.n }))
          : 0;
    }
    const top = Object.entries(rates).sort((x, y) => y[1] - x[1])[0];
    worst.push([k, ...top]);
  }
  const often = worst
    .filter((q) => q[2] > 0.16)
    .map((q) => `${q[0]}: "${q[1]}" wins ${(q[2] * 100).toFixed(1)}%`);
  assert.deepEqual(often, []);
  // A level needs all its acts in a row: the best shortcut of each, multiplied.
  const levels = PLAN.map((keys) =>
    keys.map((k) => worst.find((q) => q[0] === k)[2]).reduce((a, b) => a * b, 1),
  );
  assert.ok(
    Math.max(...levels) <= 0.05,
    `a level falls to shortcuts ${(Math.max(...levels) * 100).toFixed(1)}% of the time`,
  );
  console.log(
    `act shortcuts: ${worst.map((q) => `${q[0]} ${q[1]} ${(q[2] * 100).toFixed(0)}%`).join(", ")}`,
  );
  console.log(`levels: ${levels.map((v) => `${(v * 100).toFixed(1)}%`).join(" ")}`);
});

test("words: same keys and slots, two sentences at most, hints without numbers", () => {
  const slots = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  const { en, es } = STRINGS;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
  for (const k of Object.keys(en)) {
    assert.equal(slots(en[k]), slots(es[k]), k);
    for (const s of [en[k], es[k]]) {
      const count = s
        .replace(/\d\.\d/g, "")
        .split(/[.!?]+(?:\s|$)/)
        .filter((x) => x.trim()).length;
      assert.ok(count <= 2 || k === "guideHelp", `${k}: ${s}`);
      assert.ok(!/\d,\d/.test(s), s);
    }
  }
  for (const k of KEYS) {
    for (const lang of ["en", "es"])
      for (const q of [`goal-${k}`, `hi-${k}`, `ok-${k}`, ...H.hintKeys({ key: k })])
        assert.ok(STRINGS[lang][q], `${lang} ${q}`);
    assert.equal(H.hintKeys({ key: k }).length, 2);
    for (const q of H.hintKeys({ key: k })) assert.ok(!/\d/.test(en[q] + es[q]), q);
    // The goal shows only numbers of the act, and everything it names is there.
    const act = A.firstAct(k);
    for (const m of en[`goal-${k}`].matchAll(/\{(\w+)\}/g))
      assert.ok(act[m[1]] !== undefined, `goal-${k} needs ${m[1]}`);
  }
});

test("a hint or a goal never holds the value that is asked", () => {
  for (const a of ALL) {
    const goal = STRINGS.en[`goal-${a.key}`].replace(/\{(\w+)\}/g, (_, k) => a[k]);
    const nums = (goal.match(/\d+(\.\d+)?/g) || []).map(Number);
    if (!A.isBuilt(a)) assert.ok(!nums.includes(Math.round(area(a))), `${a.key}: ${goal}`);
  }
});

test("rewind and replay give the same world; the last flight ends the game slowly", () => {
  const w = A.createWorld(14, 3);
  const line = new Timeline(new Simulation(R.rules, w));
  const sim = line.subject;
  line.mark(
    "go",
    { en: "a", es: "a" },
    { type: "go", set: { n: Math.round(area(w.acts[0])), lean: 0 } },
  );
  const masks = [0, IN.LEFT, IN.RIGHT, 0, IN.UP, IN.DOWN];
  for (let t = 0; t < 900; t++) line.step(masks[Math.floor(t / 40) % 6]);
  const a = JSON.stringify(sim.world);
  const twin = new Simulation(R.rules, A.createWorld(14, 3));
  twin.apply({ type: "go", set: { n: Math.round(area(w.acts[0])), lean: 0 } });
  for (let t = 0; t < 900; t++) twin.step(masks[Math.floor(t / 40) % 6]);
  assert.equal(JSON.stringify(twin.world), a);
  const end = attempt(14, 1, A.firstAct("star"), answers(A.firstAct("star"), 1)[0]);
  const flock = end.world.run.plan.find((p) => p[0] === "flock")[1] / 60;
  assert.ok(flock >= 5 && flock <= 8, `${flock} s`);
  // The air cannot be lost: held hard against either edge, Bruma still arrives.
  for (const m of [IN.LEFT, IN.RIGHT]) {
    const s = new Simulation(R.rules, A.createWorld(0, 1));
    s.world.i = 1;
    s.apply({ type: "go", set: { n: 36, lean: 0 } });
    for (let t = 0; t < 4000 && s.world.phase === "run"; t++) s.step(m);
    assert.equal(s.world.phase, "over");
  }
});
