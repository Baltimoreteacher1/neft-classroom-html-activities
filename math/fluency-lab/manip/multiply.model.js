// Grades 2-4 multiplicative models: equal groups, arrays, division as fair sharing (with remainders) and the
// area model for multidigit × 1-digit and 2-digit × 2-digit.
import {
  cell,
  clamp,
  en,
  grid,
  int,
  label,
  line,
  miss,
  ok,
  unreadable,
  wholeNumber,
  zone,
} from "./core.js";

// Equal groups ---------------------------------------------------------------------------------------------------
const plateBox = (i) => ({ x: 12 + (i % 3) * 156, y: 96 + Math.floor(i / 3) * 122 });
const PLATE_MAX = 12;

export const equalGroups = {
  id: "equal-groups",
  grades: [2, 3],
  levels: 2,
  skills: ["2:arrays", "3:mul-0-5"],
  generate(rng, level) {
    return level === 1
      ? { g: int(rng, 2, 4), s: int(rng, 2, 5) }
      : { g: int(rng, 3, 6), s: int(rng, 3, 9) };
  },
  init: (p) => ({ plates: Array(p.g).fill(0) }),
  act(p, s, a) {
    if (a.type === "restart") return equalGroups.init(p);
    if (a.type !== "move") return s;
    const plates = [...s.plates];
    const from = a.from === "tray" ? -1 : plates.findIndex((_, i) => a.from === `plate${i}`);
    const to = a.to === "tray" ? -1 : plates.findIndex((_, i) => a.to === `plate${i}`);
    if (from === to || (from >= 0 && plates[from] === 0) || (to >= 0 && plates[to] >= PLATE_MAX))
      return s;
    if ((a.from !== "tray" && from < 0) || (a.to !== "tray" && to < 0)) return s;
    if (from >= 0) plates[from] -= 1;
    if (to >= 0) plates[to] += 1;
    return { plates };
  },
  actions: (p, s, t = en) => [
    { id: "restart", label: t("Clear the plates"), disabled: s.plates.every((n) => n === 0) },
  ],
  scene(p, s, t = en) {
    const items = [
      zone("tray", 12, 12, 456, 70, t("Counter tray: take from here")),
      ...grid("tray", 10, { x: 40, y: 47, cols: 10, gap: 40, tone: "a" }),
    ];
    s.plates.forEach((n, i) => {
      const { x, y } = plateBox(i);
      items.push(
        zone(`plate${i}`, x, y, 144, 110, t("Plate {k}: {n} counters", { k: i + 1, n }), {
          shape: "circle",
        }),
      );
      items.push(
        ...grid(`plate${i}`, n, { x: x + 24, y: y + 26, cols: 5, gap: 24, r: 9, tone: "a" }),
      );
    });
    return { w: 480, h: 96 + Math.ceil(p.g / 3) * 122, items };
  },
  prompt: (p, t = en) =>
    t(
      "There are {g} plates. Put {s} counters on each plate. How many counters are there in all?",
      p,
    ),
  fields: (p, t = en) => [{ name: "total", label: t("In all") }],
  solve: (p) => ({ total: p.g * p.s }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.total);
    if (Number.isNaN(n)) return unreadable(t);
    if (n === p.g * p.s) return ok();
    if (n === p.g + p.s)
      return miss(
        "added",
        t(
          "Each plate has the same number. Count every counter on every plate, not the plates and one group.",
        ),
      );
    if (n === (p.g - 1) * p.s || n === (p.g + 1) * p.s)
      return miss(
        "group-off",
        t("One group too many or too few. Check that you counted every plate once."),
      );
    if (s.plates.some((k) => k !== p.s))
      return miss(
        "model",
        t("Make every plate match the problem first. Each plate should hold the same number."),
      );
    return miss("recount", t("Not yet. Skip count: say one number for each plate."));
  },
  hints: (p, t = en) => [
    t("Put {s} counters on plate 1.", p),
    t("Every plate gets the same number."),
    t("Skip count by {s}, one count for each plate.", p),
  ],
  explain: (p, s, t = en) => t("The plates hold {list}.", { list: s.plates.join(", ") }),
  frame: (p, t = en) => ({
    stem: t("{g} groups of {s} is ___. I skip counted by ___.", p),
    bank: [t("groups"), t("each"), t("skip count")],
  }),
};

// Arrays ---------------------------------------------------------------------------------------------------------
const AX = 70;
const AY = 64;
const AC = 30;
export const array = {
  id: "array",
  grades: [2, 3],
  levels: 2,
  skills: ["2:arrays", "3:mul-6-9"],
  generate(rng, level) {
    return level === 1
      ? { r: int(rng, 2, 5), c: int(rng, 2, 5) }
      : { r: int(rng, 3, 9), c: int(rng, 6, 9) };
  },
  init: () => ({ rows: 1, cols: 1 }),
  act(p, s, a) {
    if (a.type === "slide" && a.id === "cols") return { ...s, cols: clamp(a.value, 1, 10) };
    if (a.type === "slide" && a.id === "rows") return { ...s, rows: clamp(a.value, 1, 10) };
    if (a.type === "add-row") return { ...s, rows: Math.min(10, s.rows + 1) };
    if (a.type === "add-col") return { ...s, cols: Math.min(10, s.cols + 1) };
    if (a.type === "remove-row") return { ...s, rows: Math.max(1, s.rows - 1) };
    if (a.type === "remove-col") return { ...s, cols: Math.max(1, s.cols - 1) };
    return s;
  },
  actions: (p, s, t = en) => [
    { id: "add-row", label: t("Add a row"), disabled: s.rows >= 10 },
    { id: "remove-row", label: t("Remove a row"), disabled: s.rows <= 1 },
    { id: "add-col", label: t("Add a column"), disabled: s.cols >= 10 },
    { id: "remove-col", label: t("Remove a column"), disabled: s.cols <= 1 },
  ],
  scene(p, s, t = en) {
    const items = [];
    for (let r = 0; r < s.rows; r += 1)
      for (let c = 0; c < s.cols; c += 1)
        items.push(cell(AX + c * AC, AY + r * AC, AC, AC, { shade: true }));
    for (let v = 1; v <= 10; v += 1)
      items.push(
        line(AX + v * AC, AY - 26, AX + v * AC, AY - 18),
        line(AX - 26, AY + v * AC, AX - 18, AY + v * AC),
      );
    const colPoints = Array.from({ length: 10 }, (_, i) => ({
      value: i + 1,
      x: AX + (i + 1) * AC,
      y: AY - 22,
    }));
    const rowPoints = Array.from({ length: 10 }, (_, i) => ({
      value: i + 1,
      x: AX - 22,
      y: AY + (i + 1) * AC,
    }));
    items.push(
      {
        kind: "slider",
        id: "cols",
        points: colPoints,
        value: s.cols,
        label: t("Columns handle"),
        valueText: t("{n} in each row", { n: s.cols }),
      },
      {
        kind: "slider",
        id: "rows",
        points: rowPoints,
        value: s.rows,
        label: t("Rows handle"),
        valueText: t("{n} rows", { n: s.rows }),
      },
      label(AX + 5 * AC, 20, t("drag to set columns")),
    );
    return { w: 480, h: AY + 10 * AC + 16, items };
  },
  prompt: (p, t = en) =>
    t("Build an array with {r} rows and {c} in each row. How many squares are there in all?", p),
  fields: (p, t = en) => [{ name: "total", label: t("In all") }],
  solve: (p) => ({ total: p.r * p.c }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.total);
    if (Number.isNaN(n)) return unreadable(t);
    if (n === p.r * p.c) return ok();
    if (n === p.r + p.c)
      return miss(
        "added",
        t("An array is rows of equal size. Count all the squares, not just the two sides."),
      );
    if (
      n === p.r * p.c + p.c ||
      n === p.r * p.c - p.c ||
      n === p.r * p.c + p.r ||
      n === p.r * p.c - p.r
    )
      return miss(
        "row-off",
        t("One row or column off. Count again by rows: every row has the same number."),
      );
    if (s.rows !== p.r || s.cols !== p.c)
      return miss(
        "model",
        t("Your array has {rr} rows of {cc}. Build the array the problem asks for first.", {
          rr: s.rows,
          cc: s.cols,
        }),
      );
    return miss("recount", t("Not yet. Skip count one row at a time."));
  },
  hints: (p, t = en) => [
    t("Drag the top handle to make {c} in each row.", p),
    t("Drag the side handle to make {r} rows.", p),
    t("Skip count by the number in each row, once for every row."),
  ],
  explain: (p, s, t = en) => t("The array has {rows} rows with {cols} in each row.", s),
  frame: (p, t = en) => ({
    stem: t("{r} rows of {c} is ___, because ___.", p),
    bank: [t("rows"), t("columns"), t("skip count"), t("equal")],
  }),
};

// Division as fair sharing ---------------------------------------------------------------------------------------
const friendBox = (i) => ({ x: 12 + (i % 3) * 156, y: 120 + Math.floor(i / 3) * 112 });
export const sharing = {
  id: "sharing",
  grades: [3, 4],
  levels: 2,
  skills: ["3:division-facts", "4:division"],
  generate(rng, level) {
    const k = int(rng, 2, level === 1 ? 5 : 6);
    const q = int(rng, 2, level === 1 ? 6 : 7);
    return { n: k * q + (level === 1 ? 0 : int(rng, 1, k - 1)), k };
  },
  init: (p) => ({ pool: p.n, friends: Array(p.k).fill(0) }),
  act(p, s, a) {
    if (a.type === "restart") return sharing.init(p);
    if (a.type === "deal")
      return s.pool >= p.k ? { pool: s.pool - p.k, friends: s.friends.map((n) => n + 1) } : s;
    if (a.type !== "move") return s;
    const friends = [...s.friends];
    const idx = (id) => friends.findIndex((_, i) => id === `friend${i}`);
    const from = a.from === "pool" ? -1 : idx(a.from);
    const to = a.to === "pool" ? -1 : idx(a.to);
    if ((a.from !== "pool" && from < 0) || (a.to !== "pool" && to < 0) || a.from === a.to) return s;
    if (from < 0 ? s.pool === 0 : friends[from] === 0) return s;
    let pool = s.pool;
    if (from < 0) pool -= 1;
    else friends[from] -= 1;
    if (to < 0) pool += 1;
    else friends[to] += 1;
    return { pool, friends };
  },
  actions: (p, s, t = en) => [
    { id: "deal", label: t("Give one to each friend"), disabled: s.pool < p.k },
    { id: "restart", label: t("Take them all back"), disabled: s.pool === p.n },
  ],
  scene(p, s, t = en) {
    const items = [
      zone("pool", 12, 12, 456, 96, t("Not shared yet: {n}", { n: s.pool })),
      ...grid("pool", s.pool, { x: 32, y: 32, cols: 17, gap: 25, r: 9, tone: "b" }),
    ];
    s.friends.forEach((n, i) => {
      const { x, y } = friendBox(i);
      items.push(zone(`friend${i}`, x, y, 144, 100, t("Friend {k}: {n}", { k: i + 1, n })));
      items.push(label(x + 72, y + 18, t("Friend {k}", { k: i + 1 }), { size: 13 }));
      items.push(
        ...grid(`friend${i}`, n, { x: x + 20, y: y + 38, cols: 6, gap: 21, r: 8, tone: "b" }),
      );
    });
    return { w: 480, h: 120 + Math.ceil(p.k / 3) * 112, items };
  },
  prompt: (p, t = en) =>
    t(
      "Share {n} counters fairly among {k} friends. How many does each friend get? How many are left over?",
      p,
    ),
  fields: (p, t = en) => [
    { name: "each", label: t("Each friend gets") },
    { name: "left", label: t("Left over") },
  ],
  solve: (p) => ({ each: Math.floor(p.n / p.k), left: p.n % p.k }),
  check(p, s, answer, t = en) {
    const each = wholeNumber(answer.each);
    const left = wholeNumber(answer.left);
    if (Number.isNaN(each) || Number.isNaN(left)) return unreadable(t);
    const q = Math.floor(p.n / p.k);
    const r = p.n % p.k;
    if (each === q && left === r) return ok();
    if (each * p.k + left === p.n && left >= p.k)
      return miss(
        "keep-sharing",
        t("There are enough left over to give each friend one more. Keep sharing."),
      );
    if (each === q && left === 0 && r > 0)
      return miss(
        "ignored-left",
        t("Some counters cannot be shared fairly. Write how many are left over, too."),
      );
    if (each === p.k && p.k !== q)
      return miss("swapped", t("That is how many friends share. Count how many one friend gets."));
    if (each * p.k + left !== p.n)
      return miss(
        "not-all",
        t("Check: every friend's share plus the leftovers should use all {n} counters.", p),
      );
    return miss(
      "recount",
      t("Not yet. Deal one at a time until you cannot give everyone one more."),
    );
  },
  hints: (p, t = en) => [
    t("Give one counter to each friend, again and again."),
    t("Stop when there are not enough to give every friend one more."),
    t("Count one friend's share. Count what is not shared."),
  ],
  explain: (p, s, t = en) =>
    t("The friends have {list}. {pool} are not shared yet.", {
      list: s.friends.join(", "),
      pool: s.pool,
    }),
  frame: (p, t = en) => ({
    stem: t("{n} shared by {k} is ___ each with ___ left over, because ___.", p),
    bank: [t("fair share"), t("left over"), t("each friend")],
  }),
};

// Area model -----------------------------------------------------------------------------------------------------
// Place-value parts, largest first, zeros dropped: 305 -> [300, 5], 47 -> [40, 7].
export const placeParts = (n) =>
  [Math.floor(n / 100) * 100, (Math.floor(n / 10) % 10) * 10, n % 10].filter((part) => part > 0);
const notRound = (n) => n % 10 !== 0;

export const area = {
  id: "area",
  grades: [4],
  levels: 3,
  skills: ["4:multiply-1digit", "4:multiply-1digit", "4:multiply-2digit"],
  generate(rng, level) {
    if (level === 1) {
      let a = int(rng, 12, 99);
      if (!notRound(a)) a += 1;
      return { a, b: int(rng, 3, 9) };
    }
    if (level === 2) {
      let a = int(rng, 101, 999);
      if (!notRound(a)) a += 1;
      return { a, b: int(rng, 2, 9) };
    }
    let a = int(rng, 11, 99);
    let b = int(rng, 11, 99);
    if (!notRound(a)) a += 1;
    if (!notRound(b)) b += 1;
    return { a, b };
  },
  init: () => ({ splitA: false, splitB: false, partials: {} }),
  partsA: (p, s) => (s.splitA ? placeParts(p.a) : [p.a]),
  partsB: (p, s) => (s.splitB ? placeParts(p.b) : [p.b]),
  act(p, s, a) {
    if (a.type === "split-a") return { ...s, splitA: !s.splitA, partials: {} };
    if (a.type === "split-b" && p.b >= 10) return { ...s, splitB: !s.splitB, partials: {} };
    if (a.type === "field" && /^\d+-\d+$/.test(a.key)) {
      const value = String(a.value ?? "").slice(0, 7);
      return { ...s, partials: { ...s.partials, [a.key]: value } };
    }
    return s;
  },
  actions: (p, s, t = en) => [
    {
      id: "split-a",
      label: s.splitA ? t("Join the top side again") : t("Split the top side by place value"),
      disabled: false,
    },
    ...(p.b >= 10
      ? [
          {
            id: "split-b",
            label: s.splitB
              ? t("Join the left side again")
              : t("Split the left side by place value"),
            disabled: false,
          },
        ]
      : []),
  ],
  // The smaller rectangles, each with the area box the student fills in. Status says whether a typed area matches
  // its rectangle; it never prints the area itself.
  work(p, s, t = en) {
    return area.partsA(p, s).flatMap((x, i) =>
      area.partsB(p, s).map((y, j) => {
        const key = `${i}-${j}`;
        const typed = s.partials[key] ?? "";
        const value = wholeNumber(typed);
        return {
          key,
          label: t("{x} × {y} =", { x, y }),
          value: typed,
          status: typed === "" ? null : value === x * y ? "ok" : "check",
        };
      }),
    );
  },
  scene(p, s, t = en) {
    const A = area.partsA(p, s);
    const B = area.partsB(p, s);
    // Not to scale: each part gets room in proportion to its size, with a floor so a ones part stays readable.
    const sizes = (parts, total) => {
      const raw = parts.map((v) => Math.max(0.2, v / parts.reduce((x, y) => x + y, 0)));
      const sum = raw.reduce((x, y) => x + y, 0);
      return raw.map((v) => (v / sum) * total);
    };
    const W = sizes(A, 380);
    const H = sizes(B, 200);
    const items = [];
    let y = 50;
    B.forEach((bv, j) => {
      let x = 80;
      A.forEach((av, i) => {
        const piece = area.work(p, s, t).find((w) => w.key === `${i}-${j}`);
        items.push(
          cell(x, y, W[i], H[j], { shade: (i + j) % 2 === 0, pattern: (i + j) % 2 === 1 }),
        );
        items.push(label(x + W[i] / 2, y + H[j] / 2, `${av} × ${bv}`, { size: 14 }));
        if (piece?.status === "ok")
          items.push(label(x + W[i] / 2, y + H[j] / 2 + 18, `= ${av * bv}`, { size: 13 }));
        if (j === 0) items.push(label(x + W[i] / 2, 40, av));
        x += W[i];
      });
      items.push(label(60, y + H[j] / 2 + 5, bv, { anchor: "end" }));
      y += H[j];
    });
    return { w: 480, h: 270, items };
  },
  prompt: (p, t = en) =>
    t("Find {a} × {b}. Split the rectangle by place value and add the areas of the parts.", p),
  fields: (p, t = en) => [{ name: "product", label: t("{a} × {b} =", p) }],
  solve: (p) => ({ product: p.a * p.b }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.product);
    if (Number.isNaN(n)) return unreadable(t);
    if (n === p.a * p.b) return ok();
    const A = placeParts(p.a);
    const B = placeParts(p.b);
    if (B.length > 1 && A.length === B.length && n === A.reduce((sum, x, i) => sum + x * B[i], 0))
      return miss(
        "missing-parts",
        t(
          "Each part of one side meets each part of the other side. Find the area of every rectangle, then add.",
        ),
      );
    if (B.length === 1 && A.length === 2 && n === Number(`${A[0] * p.b}${A[1] * p.b}`))
      return miss(
        "joined-partials",
        t("Add the areas of the rectangles. Do not write them side by side."),
      );
    if (A.some((x) => n === x * p.b) || (B.length > 1 && B.some((y) => n === y * p.a)))
      return miss(
        "one-part",
        t("That is only part of the rectangle. Add the areas of all the parts."),
      );
    const lostPlace = A.reduce(
      (sum, x) => sum + (x / 10 ** Math.floor(Math.log10(x))) * (B.length === 1 ? p.b : 1),
      0,
    );
    if (B.length === 1 && n === lostPlace)
      return miss("lost-place", t("Check the place value. A tens part times a number gives tens."));
    return miss("recount", t("Not yet. Check the area of each part, then add them."));
  },
  hints: (p, t = en) => [
    t("Split {a} into hundreds, tens and ones.", p),
    t("Find the area of each small rectangle."),
    t("Add all the small areas to get the whole area."),
  ],
  explain(p, s, t = en) {
    const pieces = area
      .work(p, s, t)
      .map((w) => w.label.replace(/ =$/, ""))
      .join("; ");
    return t("The rectangle is {a} by {b}. Its parts are: {pieces}.", { a: p.a, b: p.b, pieces });
  },
  frame: (p, t = en) => ({
    stem: t("I split {a} into ___. Then I added the areas: ___.", p),
    bank: [t("tens"), t("ones"), t("area"), t("add")],
  }),
};
