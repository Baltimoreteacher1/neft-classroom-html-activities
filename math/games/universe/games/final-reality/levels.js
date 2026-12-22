// The Final Reality — the five rings' numbers, and how a miss deals new ones. No DOM.
//
// Deal 0 is the level as written. A miss moves that ring to the next deal; which numbers a
// deal holds depends only on (level, ring, deal), so replays and reloads agree.

export const LEVELS = [
  {
    id: "the-unraveling",
    stages: [
      { kind: "structure", l: 3, w: 4, volume: 36 },
      { kind: "power", k: 3, c: 4, m: 0 },
      { kind: "transport", d: 18, t: 6, far: 24 },
      {
        kind: "barrier",
        line: [0, 16],
        want: [
          { sym: "≥", k: 7 },
          { sym: "<", k: 12 },
        ],
        codes: [5, 6.5, 7, 8, 11.5, 12, 15],
      },
      { kind: "shutdown", a: 4, b: 6, c: 30 },
    ],
  },
  {
    id: "encore",
    stages: [
      { kind: "structure", l: 2.5, w: 4, volume: 35 },
      { kind: "power", k: 2, c: 7, m: 3 },
      { kind: "transport", d: 10, t: 4, far: 35 },
      {
        kind: "barrier",
        line: [-8, 8],
        want: [
          { sym: ">", k: -4 },
          { sym: "≤", k: 3 },
        ],
        codes: [-6, -4, -3.5, 0, 3, 3.5, 5],
      },
      { kind: "shutdown", a: 5, b: -3, c: 22 },
    ],
  },
];

function dice(seed) {
  let s = seed >>> 0;
  return (list) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return list[Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * list.length)];
  };
}
const span = (a, b, step = 1) =>
  Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step);

const MAKE = {
  structure(pick) {
    const l = pick([1.5, 2, 2.5, 3, 4]);
    const w = pick([2, 3, 4, 5]);
    const h = pick(span(1.5, 7, 0.5));
    const volume = l * w * h;
    // Where l × w = l + w, adding the base instead of multiplying it would pass.
    return l * w !== l + w && volume <= 90 && Number.isInteger(volume * 2) ? { l, w, volume } : null;
  },
  power(pick, level) {
    return { k: pick(span(2, 7)), c: pick(span(2, 9)), m: level ? pick([1, 2, 3, 4]) : 0 };
  },
  transport(pick) {
    const r = pick([1.5, 2, 2.5, 3, 4, 5]);
    const t = pick([2, 4, 6, 8]);
    const T = pick(span(5, 14));
    const far = r * T;
    return T !== t && Number.isInteger(far) ? { d: r * t, t, far } : null;
  },
  barrier(pick, level) {
    const line = level ? [-8, 8] : [0, 16];
    const lo = pick(level ? span(-6, 0) : span(2, 8));
    const hi = lo + pick(span(3, 6));
    const from = pick(["≥", ">"]);
    const to = pick(["<", "≤"]);
    // A code on each edge and one half a step from it, on the side a wrong post would miss.
    const codes = [
      lo - 2,
      ...(from === "≥" ? [lo - 0.5, lo] : [lo, lo + 0.5]),
      lo + 1.5,
      ...(to === "<" ? [hi - 0.5, hi] : [hi, hi + 0.5]),
      hi + 2,
    ];
    return {
      line,
      want: [
        { sym: from, k: lo },
        { sym: to, k: hi },
      ],
      codes: [...new Set(codes)],
    };
  },
  shutdown(pick) {
    const a = pick(span(2, 9));
    const x = pick(span(2, 14));
    const b = pick([...span(-12, -2), ...span(2, 15)]);
    const c = a * x + b;
    return c > 0 ? { a, b, c } : null;
  },
};

/**
 * The numbers of ring `i` on its `go`-th deal. `salt` is the link's ?seed (0 without one):
 * it gives a class its own numbers from the first deal on.
 */
export function deal(level, i, go, salt = 0) {
  const base = LEVELS[level].stages[i];
  if (!go && !salt) return JSON.parse(JSON.stringify(base));
  const before = go ? JSON.stringify(deal(level, i, go - 1, salt)) : "";
  const first = JSON.stringify(base);
  for (let n = 0; ; n++) {
    const made = MAKE[base.kind](dice((level + 1) * 1e6 + i * 1e5 + go * 977 + n * 31 + (salt % 100003) * 7919), level);
    if (!made) continue;
    const next = { kind: base.kind, ...made };
    const text = JSON.stringify(next);
    if (text !== before && text !== first) return next;
  }
}

/** A ring as the world holds it. */
export function ring(level, i, go, salt = 0) {
  const p = deal(level, i, go, salt);
  const eq = p.kind === "shutdown" ? { a: p.a, b: p.b, c: p.c } : null;
  return { ...p, i, go, done: 0, eq, rhs: eq ? `${p.c}` : "" };
}

/** @param {number[]} [deals] how many times each ring has already been missed */
export function createWorld(index, seed, deals = [], salt = 0) {
  return {
    rng: seed >>> 0 || 1,
    tick: 0,
    level: index,
    salt,
    p: { x: 0, y: 0, w: 0, h: 0 },
    stages: LEVELS[index].stages.map((_, i) => ring(index, i, deals[i] | 0, salt)),
    stage: 0,
    show: null,
    done: 0,
  };
}
