// Place-value models (Grades 1-3): bundling ones into tens and tens into hundreds (and back), and multidigit
// addition and subtraction with regrouping shown on place-value disks.
import { digits, en, grid, int, label, miss, ok, unreadable, wholeNumber, zone } from "./core.js";

// One place-value state is { h, t, o }. Bundling and unbundling never change the value; tests prove it.
export const valueOf = (s) => s.h * 100 + s.t * 10 + s.o;
// The display holds at most this many pieces in one column, so unbundling stops there (the value is unchanged).
export const COLUMN_LIMIT = 40;
export function bundle(s, place) {
  if (place === "o" && s.o >= 10) return { ...s, o: s.o - 10, t: s.t + 1 };
  if (place === "t" && s.t >= 10) return { ...s, t: s.t - 10, h: s.h + 1 };
  return s;
}
// `limit` is the display cap; a mat that draws "+N more" instead (base10-regrouping.js) passes Infinity.
export function unbundle(s, place, limit = COLUMN_LIMIT) {
  if (place === "t" && s.t >= 1 && s.o + 10 <= limit)
    return { ...s, t: s.t - 1, o: s.o + 10 };
  if (place === "h" && s.h >= 1 && s.t + 10 <= limit)
    return { ...s, h: s.h - 1, t: s.t + 10 };
  return s;
}
// Dragging a piece onto the next column bundles; dragging it onto the column to its right unbundles.
const DRAG = {
  "ones>tens": (s) => bundle(s, "o"),
  "tens>hundreds": (s) => bundle(s, "t"),
  "tens>ones": (s) => unbundle(s, "t"),
  "hundreds>tens": (s) => unbundle(s, "h"),
};
const exchange = (s, a) => {
  if (a.type === "move") return DRAG[`${a.from}>${a.to}`]?.(s) ?? s;
  if (a.type === "bundle-ones") return bundle(s, "o");
  if (a.type === "bundle-tens") return bundle(s, "t");
  if (a.type === "unbundle-ten") return unbundle(s, "t");
  if (a.type === "unbundle-hundred") return unbundle(s, "h");
  return s;
};
const exchangeActions = (s, t) => [
  { id: "bundle-ones", label: t("Bundle 10 ones into 1 ten"), disabled: s.o < 10 },
  { id: "bundle-tens", label: t("Bundle 10 tens into 1 hundred"), disabled: s.t < 10 },
  {
    id: "unbundle-ten",
    label: t("Unbundle 1 ten into 10 ones"),
    disabled: s.t < 1 || s.o + 10 > COLUMN_LIMIT,
  },
  {
    id: "unbundle-hundred",
    label: t("Unbundle 1 hundred into 10 tens"),
    disabled: s.h < 1 || s.t + 10 > COLUMN_LIMIT,
  },
];
const COLS = { hundreds: 12, tens: 166, ones: 320 };
const columnZones = (s, t, h) => [
  zone("hundreds", COLS.hundreds, 34, 148, h - 46, t("Hundreds column: {n}", { n: s.h })),
  zone("tens", COLS.tens, 34, 148, h - 46, t("Tens column: {n}", { n: s.t })),
  zone("ones", COLS.ones, 34, 148, h - 46, t("Ones column: {n}", { n: s.o })),
  label(86, 24, t("Hundreds")),
  label(240, 24, t("Tens")),
  label(394, 24, t("Ones")),
];

// Bundling --------------------------------------------------------------------------------------------------------
export const bundling = {
  id: "bundling",
  grades: [1, 2],
  levels: 3,
  skills: ["1:tens-ones", "2:place-1000", "2:place-1000"],
  generate(rng, level) {
    if (level === 1) return { mode: "regroup", h: 0, t: int(rng, 1, 8), o: int(rng, 10, 19) };
    if (level === 2)
      return { mode: "regroup", h: int(rng, 1, 7), t: int(rng, 10, 15), o: int(rng, 0, 19) };
    return { mode: "ungroup", h: int(rng, 1, 8), t: int(rng, 1, 9), o: int(rng, 0, 9) };
  },
  init: (p) => ({ h: p.h, t: p.t, o: p.o }),
  act: (p, s, a) => (a.type === "restart" ? bundling.init(p) : exchange(s, a)),
  actions: (p, s, t = en) => [
    ...exchangeActions(s, t),
    { id: "restart", label: t("Start over"), disabled: false },
  ],
  scene(p, s, t = en) {
    const h = Math.max(200, 50 + Math.max(Math.ceil(s.h / 3) * 46, Math.ceil(s.t / 10) * 66, Math.ceil(s.o / 6) * 22) + 30);
    return {
      w: 480,
      h,
      items: [
        ...columnZones(s, t, h),
        ...grid("hundreds", s.h, {
          x: 40,
          y: 64,
          cols: 3,
          gap: 46,
          shape: "flat",
          r: 20,
          tone: "a",
        }),
        ...grid("tens", s.t, { x: 176, y: 72, cols: 10, gap: 13, shape: "rod", r: 30, tone: "a" }),
        ...grid("ones", s.o, { x: 338, y: 56, cols: 6, gap: 22, shape: "cube", r: 8, tone: "a" }),
      ],
    };
  },
  prompt(p, t = en) {
    if (p.mode === "ungroup")
      return t(
        "This is {n}. Unbundle 1 ten into ones. How many tens and how many ones are there now?",
        { n: valueOf(p) },
      );
    return t(
      "Here are {h} hundreds, {t} tens and {o} ones. Bundle so no place has more than 9. What number is it?",
      p,
    );
  },
  fields: (p, t = en) =>
    p.mode === "ungroup"
      ? [
          { name: "tens", label: t("Tens") },
          { name: "ones", label: t("Ones") },
        ]
      : [{ name: "n", label: t("The number is") }],
  solve: (p) => (p.mode === "ungroup" ? { tens: p.t - 1, ones: p.o + 10 } : { n: valueOf(p) }),
  check(p, s, answer, t = en) {
    if (p.mode === "ungroup") {
      const tens = wholeNumber(answer.tens);
      const ones = wholeNumber(answer.ones);
      if (Number.isNaN(tens) || Number.isNaN(ones)) return unreadable(t);
      if (tens === p.t - 1 && ones === p.o + 10) return ok();
      if (tens === p.t && ones === p.o + 10)
        return miss(
          "forgot-decrease",
          t("When you unbundle a ten, there is one fewer ten. Look at the tens column."),
        );
      if (ones === p.o + 1)
        return miss(
          "one-not-ten",
          t("One ten is worth 10 ones, not 1. Unbundle the ten and count the ones."),
        );
      if (tens === p.t - 1 && ones === p.o)
        return miss(
          "lost-ten",
          t("The ten did not disappear. It became 10 ones. Count the ones column again."),
        );
      return miss(
        "recount",
        t("Not yet. Drag one ten onto the ones column, then count each column."),
      );
    }
    const n = wholeNumber(answer.n);
    if (Number.isNaN(n)) return unreadable(t);
    const right = valueOf(p);
    if (n === right) return ok();
    const joined = Number(`${p.h || ""}${p.t}${p.o}`);
    if (n === joined)
      return miss(
        "joined-digits",
        t("A place can hold only 9. Bundle 10 ones into 1 ten before you read the number."),
      );
    if (
      // The bundle was made but the new ten (or hundred) was dropped instead of moved to the next column.
      (p.o >= 10 && n === right - 10) ||
      (p.t >= 10 && n === right - 100)
    )
      return miss(
        "lost-bundle",
        t(
          "When you bundle, the new ten or hundred moves to the next column. Count every column after bundling.",
        ),
      );
    return miss(
      "recount",
      t("Not yet. Bundle until each column has 9 or fewer, then read the columns."),
    );
  },
  hints: (p, t = en) =>
    p.mode === "ungroup"
      ? [
          t("Drag one ten onto the ones column."),
          t("One ten becomes 10 ones."),
          t("Count the tens and the ones again."),
        ]
      : [
          t("Look for a column with 10 or more."),
          t("Ten ones make one ten. Ten tens make one hundred."),
          t("When every column has 9 or fewer, read hundreds, tens, ones."),
        ],
  explain: (p, s, t = en) => t("The mat shows {h} hundreds, {t} tens and {o} ones.", s),
  frame: (p, t = en) => ({
    stem: t("I bundled ___ ones into a ten, so the number is ___."),
    bank: [t("bundle"), t("unbundle"), t("ten"), t("hundred")],
  }),
};

// Multidigit addition and subtraction ----------------------------------------------------------------------------
const plain = (n) => ({ ...digits(n) });
const carries = (a, b) =>
  digits(a).o + digits(b).o >= 10 ||
  digits(a).t + digits(b).t + (digits(a).o + digits(b).o >= 10 ? 1 : 0) >= 10;
const borrows = (a, b) => digits(a).o < digits(b).o || digits(a).t < digits(b).t;

function pickPair(rng, { lo, hi, op }) {
  for (let tries = 0; tries < 400; tries += 1) {
    const a = int(rng, lo, hi);
    const b = int(rng, lo, hi);
    if (
      op === "+" &&
      a + b <= 999 &&
      (lo >= 100 || a + b < 100) &&
      carries(a, b) &&
      digits(a).o + digits(b).o >= (lo < 100 ? 10 : 0)
    )
      return { op, a, b };
    if (op === "-" && a > b && borrows(a, b)) return { op, a, b };
  }
  return op === "+"
    ? { op, a: lo === 10 ? 47 : 358, b: lo === 10 ? 38 : 476 }
    : { op, a: lo === 10 ? 52 : 403, b: lo === 10 ? 27 : 156 };
}

export const multidigit = {
  id: "multidigit",
  grades: [2, 3, 4],
  levels: 3,
  skills: ["2:add-100", "2:subtract-100", "3:add-sub-1000"],
  generate(rng, level) {
    if (level === 1) return pickPair(rng, { lo: 10, hi: 89, op: "+" });
    if (level === 2) return pickPair(rng, { lo: 10, hi: 99, op: "-" });
    return pickPair(rng, { lo: 100, hi: 899, op: rng() < 0.5 ? "+" : "-" });
  },
  init: (p) =>
    p.op === "+"
      ? { together: false, ...plain(p.a) }
      : { ...plain(p.a), taken: { o: false, t: false, h: false } },
  act(p, s, a) {
    if (a.type === "restart") return multidigit.init(p);
    if (p.op === "+") {
      if (a.type === "combine" && !s.together) {
        const b = digits(p.b);
        return { together: true, h: s.h + b.h, t: s.t + b.t, o: s.o + b.o };
      }
      return s.together ? { ...exchange(s, a), together: true } : s;
    }
    const b = digits(p.b);
    const take = { "take-ones": "o", "take-tens": "t", "take-hundreds": "h" }[a.type];
    if (take)
      return !s.taken[take] && s[take] >= b[take]
        ? { ...s, [take]: s[take] - b[take], taken: { ...s.taken, [take]: true } }
        : s;
    return { ...exchange(s, a), taken: s.taken };
  },
  actions(p, s, t = en) {
    const restart = { id: "restart", label: t("Start over"), disabled: false };
    if (p.op === "+")
      return s.together
        ? [...exchangeActions(s, t).slice(0, 2), restart]
        : [{ id: "combine", label: t("Put the two numbers together"), disabled: false }, restart];
    const b = digits(p.b);
    return [
      {
        id: "take-ones",
        label: t("Take away {n} ones", { n: b.o }),
        disabled: s.taken.o || s.o < b.o,
      },
      {
        id: "take-tens",
        label: t("Take away {n} tens", { n: b.t }),
        disabled: s.taken.t || s.t < b.t,
      },
      {
        id: "take-hundreds",
        label: t("Take away {n} hundreds", { n: b.h }),
        disabled: s.taken.h || s.h < b.h,
      },
      ...exchangeActions(s, t).slice(2),
      restart,
    ];
  },
  scene(p, s, t = en) {
    // Disks sit 4 to a row; the mat grows with the tallest column so short problems stay compact.
    const rowsOf = (n) => Math.ceil(n / 4);
    const b = digits(p.b);
    const top = p.op === "+" && !s.together;
    const topRows = Math.max(1, rowsOf(s.h), rowsOf(s.t), rowsOf(s.o));
    const lowY = 62 + topRows * 32 + 24;
    const lowRows = top ? Math.max(1, rowsOf(b.h), rowsOf(b.t), rowsOf(b.o)) : 0;
    const h = Math.max(200, (top ? lowY + lowRows * 32 : 62 + topRows * 32) + 24);
    const disks = (count, place, x, y, tone) =>
      grid(place, count, { x, y, cols: 4, gap: 32, r: 14, tone, text: { hundreds: "100", tens: "10", ones: "1" }[place] });
    const items = columnZones(s, t, h);
    items.push(...disks(s.h, "hundreds", 38, 62, "a"), ...disks(s.t, "tens", 192, 62, "a"), ...disks(s.o, "ones", 346, 62, "a"));
    if (top) items.push(...disks(b.h, "hundreds", 38, lowY, "b"), ...disks(b.t, "tens", 192, lowY, "b"), ...disks(b.o, "ones", 346, lowY, "b"));
    return { w: 480, h, items };
  },
  prompt: (p, t = en) =>
    p.op === "+"
      ? t("Find {a} + {b}. Use the disks to add each place and regroup.", p)
      : t("Find {a} − {b}. Take away each place. Unbundle when there are not enough.", p),
  fields: (p, t = en) => [
    { name: "n", label: p.op === "+" ? t("{a} + {b} =", p) : t("{a} − {b} =", p) },
  ],
  solve: (p) => ({ n: p.op === "+" ? p.a + p.b : p.a - p.b }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.n);
    if (Number.isNaN(n)) return unreadable(t);
    const a = digits(p.a);
    const b = digits(p.b);
    if (n === multidigit.solve(p).n) return ok();
    if (n === (p.op === "+" ? p.a - p.b : p.a + p.b))
      return miss("wrong-operation", t("Check the sign. Are you putting together or taking away?"));
    if (p.op === "+") {
      const noCarry = ((a.h + b.h) % 10) * 100 + ((a.t + b.t) % 10) * 10 + ((a.o + b.o) % 10);
      const joined = Number(`${a.h + b.h || ""}${a.t + b.t}${a.o + b.o}`);
      if (n === noCarry)
        return miss(
          "no-regroup",
          t(
            "Look at the ones after you put them together: there are more than 9. Bundle 10 ones into a ten.",
          ),
        );
      if (n === joined)
        return miss(
          "joined-digits",
          t("A place can hold only 9. Bundle before you read the number."),
        );
    } else {
      const flip = Math.abs(a.h - b.h) * 100 + Math.abs(a.t - b.t) * 10 + Math.abs(a.o - b.o);
      const noDecrease =
        ((a.h - b.h + 10) % 10) * 100 + ((a.t - b.t + 10) % 10) * 10 + ((a.o - b.o + 10) % 10);
      if (n === flip)
        return miss(
          "smaller-from-larger",
          t("You cannot take away more ones than there are. Unbundle a ten to get 10 more ones."),
        );
      if (n === noDecrease)
        return miss(
          "forgot-decrease",
          t("When you unbundle a ten, the tens column has one fewer ten. Check the tens."),
        );
    }
    return miss(
      "recount",
      t("Not yet. Work one place at a time on the mat, then read the columns."),
    );
  },
  hints: (p, t = en) =>
    p.op === "+"
      ? [
          t("Put the two numbers together."),
          t("If a column has 10 or more, bundle 10 into the next column."),
          t("Read hundreds, tens, ones."),
        ]
      : [
          t("Start with the ones. Are there enough to take away?"),
          t("If not, unbundle 1 ten into 10 ones."),
          t("Take away each place, then read the columns."),
        ],
  explain(p, s, t = en) {
    if (p.op === "+" && !s.together) {
      const b = digits(p.b);
      return t(
        "Top number: {h} hundreds, {t} tens, {o} ones. Bottom number: {bh} hundreds, {bt} tens, {bo} ones.",
        { ...s, bh: b.h, bt: b.t, bo: b.o },
      );
    }
    if (p.op === "+") return t("Together: {h} hundreds, {t} tens, {o} ones.", s);
    const b = digits(p.b);
    const left = (place) => (s.taken[place] ? 0 : b[place]);
    return t(
      "The mat has {h} hundreds, {t} tens, {o} ones. Still to take away: {lh} hundreds, {lt} tens, {lo} ones.",
      { ...s, lh: left("h"), lt: left("t"), lo: left("o") },
    );
  },
  frame: (p, t = en) => ({
    stem: t("I regrouped because ___, so the answer is ___."),
    bank: [t("bundle"), t("unbundle"), t("not enough ones"), t("more than 9")],
  }),
};
