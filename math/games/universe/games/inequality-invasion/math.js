// Inequality Invasion — the mathematics. Pure functions, no DOM.
// Lessons 8-4 (write and represent inequalities), 8-5 (solutions of an
// inequality), 8-6 (solve and graph), 8-7 (problem solving).
// A gate rule is { sym, k }: sym one of "<", "≤", ">", "≥" (or "=" in 8-7); k an integer.
//
// A room is one garden and everything on the way to it:
//   ops    what happens to a glimmer's number on the path, in order: × n, + n, − n
//   tests  the machines at the end; each one truly holds, opens or balances only
//          when (number after the ops) + load SYM c
//   keep / leave   (8-5 "who belongs") numbers that must get in / must stay out;
//          any other number may do either, so several gates are right
//   posts  how many places the one gate may stand. At post p the first p ops have
//          already happened, so the rule is about that expression (3x, not x)

export const SYMBOLS = ["<", "≤", ">", "≥"];
export const MODELS = ["=", ...SYMBOLS];

const snap = (v) => Math.round(v * 1e6) / 1e6;

export function compare(sym, a, b) {
  switch (sym) {
    case "<":
      return a < b;
    case "≤":
      return a <= b;
    case ">":
      return a > b;
    case "≥":
      return a >= b;
    case "=":
      return a === b;
  }
  return false;
}

export const satisfies = (rule, v) => compare(rule.sym, v, rule.k);

/** Every rule in a list must hold (gates in a row). */
export const passesAll = (rules, v) => rules.every((r) => satisfies(r, v));

export const ruleText = (r, name = "x") => `${name} ${r.sym} ${r.k}`;

export const sameRule = (a, b) => a.sym === b.sym && a.k === b.k;

/** Two rules accept exactly the same integers in [lo, hi]. */
export function sameOn(a, b, lo, hi) {
  for (let v = lo; v <= hi; v++) if (satisfies(a, v) !== satisfies(b, v)) return false;
  return true;
}

export const upward = (sym) => sym === ">" || sym === "≥";
export const closed = (sym) => sym === "≤" || sym === "≥" || sym === "=";
/** The same statement read from the other side: 6 ≤ x is x ≥ 6. */
export const mirror = (sym) => ({ "<": ">", "≤": "≥", ">": "<", "≥": "≤", "=": "=" })[sym];

/** Which slip a wrong rule is, against the rule required. Site taxonomy tags. */
export function slipOf(want, got) {
  if (want.sym === "=" || got.sym === "=" || got.k !== want.k) return undefined;
  if (upward(got.sym) !== upward(want.sym)) return "inequality-direction-flipped";
  return closed(got.sym) !== closed(want.sym) ? "inequality-boundary-inclusion" : undefined;
}

/**
 * A two-step inequality a·x + b SYM c, solved for x. a > 0 here (lesson 8-6
 * keeps the coefficient positive), so the symbol does not turn over. The
 * boundary is exact; problems are authored so it is an integer.
 */
export function solveLinear(p) {
  const k = (p.c - p.b) / p.a;
  return { sym: p.sym, k };
}

/** `p.flip` writes the same inequality with x on the right: 20 ≥ 2x + 4. */
export function linearText(p) {
  const ax = p.a === 1 ? "x" : `${p.a}x`;
  const b = p.b === 0 ? "" : p.b > 0 ? ` + ${p.b}` : ` − ${-p.b}`;
  return p.flip ? `${p.c} ${mirror(p.sym)} ${ax}${b}` : `${ax}${b} ${p.sym} ${p.c}`;
}

// ---------- rooms ----------
const doOp = (o, v) => (o.op === "×" ? v * o.n : o.op === "+" ? v + o.n : v - o.n);
const undoOp = (o, v) => (o.op === "×" ? v / o.n : o.op === "+" ? v - o.n : v + o.n);

/** A glimmer's number once the first `n` things on the path have happened. */
export function valueAt(ops, v, n = ops.length) {
  for (let i = 0; i < n; i++) v = doOp(ops[i], v);
  return snap(v);
}

/** The same thing written out, never worked out: "3x + 2" for x, "3·6 + 2" for 6. */
export function exprAt(ops, n, name = "x") {
  let s = String(name);
  for (let i = 0; i < n; i++)
    s = ops[i].op === "×" ? `${ops[i].n}${name === "x" ? "" : "·"}${s}` : `${s} ${ops[i].op} ${ops[i].n}`;
  return s;
}

export const passesTest = (r, i, v) =>
  compare(r.tests[i].sym, snap(valueAt(r.ops, v) + r.tests[i].load), r.tests[i].c);

/** Does this glimmer really belong? null: the garden does not mind either way. */
export function truth(r, v) {
  if (r.keep) return r.keep.includes(v) ? true : r.leave.includes(v) ? false : null;
  return r.tests.every((_, i) => passesTest(r, i, v));
}

/** The rule a gate at post `p` needs for machine `i`: undo the load, then the later ops, last first. */
export function wantAt(r, i, p = 0) {
  let k = r.tests[i].c - r.tests[i].load;
  for (let j = r.ops.length - 1; j >= p; j--) k = undoOp(r.ops[j], k);
  return { sym: r.tests[i].sym, k: snap(k) };
}

/** Does a glimmer carrying `v` get past every gate as set? */
export const gatesPass = (r, set, v) =>
  set.every((s) => satisfies(s, valueAt(r.ops, v, s.post || 0)));

/** A setting is right exactly when every glimmer of the wave ends where it belongs. */
export const sortsRight = (r, set) =>
  r.wave.every((v) => truth(r, v) === null || gatesPass(r, set, v) === truth(r, v));

// ---------- waves and fresh numbers ----------
function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How close to the boundary a wave must look so that no nearby whole-number dial setting fits by luck. */
function near(r) {
  const first = r.posts > 1 && r.ops[0].op === "×" ? r.ops[0].n : 1;
  return first === 1 ? 0.5 : first <= 3 ? 0.25 : first <= 4 ? 0.2 : 0.1;
}

/**
 * The numbers a room's wave carries: for every machine the boundary itself, its
 * whole neighbours and a decimal right beside it; then a few plain ones.
 */
export function waveFor(r, seed, edgeLast = false) {
  const rnd = prng(seed);
  const out = [];
  const add = (v) => {
    v = snap(v);
    if (v > 0 && valueAt(r.ops, v) >= 0 && (!r.whole || Number.isInteger(v)) && !out.includes(v)) out.push(v);
  };
  let edge;
  if (r.keep) {
    for (const v of [...r.keep, ...r.leave]) add(v);
    const right = Math.min(...r.keep) > Math.max(...r.leave);
    const lo = right ? Math.max(...r.leave) : Math.max(...r.keep);
    const hi = right ? Math.min(...r.keep) : Math.min(...r.leave);
    for (let v = lo + 0.5; v < hi; v += 0.5) add(v);
  } else {
    const d = near(r);
    r.tests.forEach((t, i) => {
      const { sym, k } = wantAt(r, i);
      edge = k;
      add(k);
      add(k - 1);
      add(k + 1);
      if (sym !== "≤" && sym !== ">") add(k - d);
      if (sym !== "≥" && sym !== "<") add(k + d);
    });
    for (let i = 0; i < 40 && out.length < 6; i++) add(edge + Math.floor(rnd() * 11) - 5);
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  // Catch levels: the boundary glimmer comes last, so the whole wave turns on it.
  if (edgeLast) out.push(out.splice(out.indexOf(edge), 1)[0]);
  return out;
}

const SYM_OF = {
  atMost: "≤",
  noMore: "≤",
  lessThan: "<",
  atLeast: "≥",
  noLess: "≥",
  moreThan: ">",
  exactly: "=",
};
const machineFor = (sym) => (sym === "=" ? "scale" : upward(sym) ? "door" : "bridge");
const blank = { ops: [], posts: 1, gates: 1, face: "symbol", syms: SYMBOLS, dial: 60 };

/** A situation in words: a machine with a limit `c` and `load` already on it. */
export function storyRoom(says, extra = {}) {
  const tests = says.map(([say, c, load]) => ({
    m: machineFor(SYM_OF[say]),
    say,
    sym: SYM_OF[say],
    c,
    load,
  }));
  return { ...blank, kind: "story", gates: says.length, tests, ...extra };
}

/** An inequality on the garden's sign; its numbers become the things on the path. */
export function signRoom(p, extra = {}) {
  const ops = [];
  if (p.a !== 1) ops.push({ op: "×", n: p.a });
  if (p.b) ops.push({ op: p.b > 0 ? "+" : "−", n: Math.abs(p.b) });
  return {
    ...blank,
    kind: ops.length ? "solve" : "sign",
    p,
    ops,
    tests: [{ m: machineFor(p.sym), say: "sign", sym: p.sym, c: p.c, load: 0 }],
    ...extra,
  };
}

/** Numbers that live in the garden and numbers that do not: any gate that parts them is right. */
export const sortRoom = (keep, leave) => ({
  ...blank,
  kind: "sort",
  face: "graph",
  keep,
  leave,
  tests: [{ m: "arch", say: "sort", sym: "", c: 0, load: 0 }],
});

const span = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
/** Every combination of the lists, built with `make`; combinations it refuses (null) are dropped. */
const every = (lists, make) =>
  lists
    .reduce((acc, list) => acc.flatMap((a) => list.map((v) => [...a, v])), [[]])
    .map((a) => make(...a))
    .filter(Boolean);
/** Room `i` of a level only uses boundaries with k % 3 === i, so no two rooms share one. */
const ks = (i, lo = 4, hi = 18) => span(lo, hi).filter((k) => k % 3 === i);

const story = (i, says, extra) =>
  every([says, ks(i), span(3, 12)], (say, k, load) => storyRoom([[say, k + load, load]], extra));
const storyOp = (i, says) =>
  every([says, ks(i, 6), span(2, 5), span(3, 9)], (say, k, n, load) =>
    storyRoom([[say, k + n + load, load]], { ops: [{ op: "+", n }], posts: 2 }),
  );
const share = (i) =>
  every([ks(i, 3, 12), span(2, 6)], (k, n) =>
    n * k > 50 ? null : storyRoom([["exactly", n * k, 0]], { ops: [{ op: "×", n }], syms: MODELS }),
  );
const sign = (i, syms, as, bs, extra = {}) =>
  every([syms, ks(i, 3), as, bs], (sym, k, a, b) => {
    const c = a * k + b;
    if (c < 1 || c > 60 || (extra.tall ? a * k <= extra.dial : extra.dial && a * k > extra.dial))
      return null;
    const { tall, flip, ...rest } = extra;
    return signRoom({ a, b, sym, c, flip }, rest);
  });
const GRAPH = { face: "graph" };
const EQ = { syms: MODELS };

/** One list of room choices per room of each level: same idea, same reading, other numbers. */
export const CHOICES = {
  "first-light": () => [
    story(0, ["atMost", "lessThan"]),
    story(1, ["moreThan", "atLeast"]),
    story(2, ["atLeast", "atMost"]),
  ],
  "pollen-path": () => [
    storyOp(0, ["atMost", "lessThan"]),
    storyOp(1, ["moreThan", "atLeast"]),
    story(2, ["lessThan", "moreThan"], { whole: 1 }),
  ],
  "the-edge": () => [
    story(0, ["atLeast", "noLess"]),
    story(1, ["noMore", "atMost"]),
    story(2, ["lessThan", "moreThan"]),
  ],
  "open-closed": () => [
    sign(0, ["≥", "≤"], [1], [0], GRAPH),
    sign(1, ["<", ">"], [1], [0], GRAPH),
    sign(2, SYMBOLS, [1], [0], GRAPH),
  ],
  "who-belongs": () => [
    every([span(3, 14), [1, 1.5, 2]], (a, d) => sortRoom([a + 2, a + 2 + d], [a - 1, a])),
    every([span(4, 15), [1, 1.5, 2]], (a, d) => sortRoom([a - d, a], [a + 2, a + 3])),
    every([span(4, 15), [0, 1]], (a, up) =>
      up ? sortRoom([a + 0.5, a + 2], [a - 1, a]) : sortRoom([a - 2, a - 0.5], [a, a + 1]),
    ),
  ],
  "mirror-signs": () => [
    sign(0, ["≥", ">"], [1], [0], { ...GRAPH, flip: 1 }),
    sign(1, ["<", "≤"], [1], [0], { ...GRAPH, flip: 1 }),
    sign(2, ["≤", "≥"], [1], [0], { ...GRAPH, flip: 1 }),
  ],
  "deep-valley": () => [
    sign(0, SYMBOLS, [2, 3, 4], [1, 2, 3, 4, 5]),
    sign(1, SYMBOLS, [1], [-5, -4, -3, 3, 5, 6]),
    sign(2, SYMBOLS, [2, 3, 4, 5], [0]),
  ],
  "moving-gate": () => [
    sign(0, SYMBOLS, [2, 3], [2, 4, 5, 6], { posts: 2 }),
    sign(1, SYMBOLS, [4, 5], [1, 2, 3, 4], { posts: 2, dial: 20, tall: 1 }),
    sign(2, SYMBOLS, [2, 3, 4], [-6, -5, -4, -3], { posts: 2 }),
  ],
  "which-way": () => [
    sign(0, SYMBOLS, [1], [2, 3, 4, 5, 6], GRAPH),
    sign(1, SYMBOLS, [2, 3], [1, 2, 4, 5], { ...GRAPH, flip: 1 }),
    sign(2, SYMBOLS, [2, 3, 4], [1, 3, 5], { ...GRAPH, flip: 1 }),
  ],
  "exact-or-limit": () => [
    story(0, ["exactly"], EQ),
    story(1, ["noMore", "atLeast"], EQ),
    share(2),
  ],
  "twin-gates": () => [
    every([span(4, 9), span(3, 6), span(3, 6), span(3, 6)], (lo, d, a, b) =>
      storyRoom([
        ["atLeast", lo + a, a],
        ["atMost", lo + d + b, b],
      ]),
    ),
    every([span(2, 7), span(4, 6), span(2, 5), span(2, 5)], (lo, d, a, b) =>
      storyRoom(
        [
          ["moreThan", lo + a, a],
          ["lessThan", lo + d + b, b],
        ],
        { whole: 1 },
      ),
    ),
    every([span(5, 14), span(3, 7), span(3, 7)], (k, a, b) =>
      a === b
        ? null
        : storyRoom(
            [
              ["atLeast", k + a, a],
              ["atMost", k + b, b],
            ],
            EQ,
          ),
    ),
  ],
  "one-or-many": () => [
    story(0, ["noMore", "atMost"], EQ),
    share(1),
    story(2, ["atLeast", "noLess"], EQ),
  ],
};

export const EDGE_LAST = ["the-edge", "mirror-signs", "one-or-many"];
const STRIDE = 7368787; // a prime larger than any list, so it shares no factor with their product

/**
 * Fresh numbers for one level: pure, and one-to-one. The seed walks through the
 * product of the room lists with a stride that shares no factor with it, so no
 * two seeds inside one lap (thousands of seeds) give the same three rooms.
 */
export function generate(levelId, seed) {
  const lists = CHOICES[levelId]();
  const total = lists.reduce((n, l) => n * l.length, 1);
  let at = (((seed >>> 0) % total) * (STRIDE % total)) % total;
  return lists.map((list, i) => {
    const r = list[at % list.length];
    at = Math.floor(at / list.length);
    return { ...r, wave: waveFor(r, seed * 3 + i, EDGE_LAST.includes(levelId)) };
  });
}
