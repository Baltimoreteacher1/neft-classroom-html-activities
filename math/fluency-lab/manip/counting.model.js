// Grade 1 counting models: ten-frames (single and double, 0-20), counting objects, a number path and comparing sets.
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
  pick,
  token,
  unreadable,
  wholeNumber,
  zone,
} from "./core.js";

const CELL = 46;

// Ten-frames ------------------------------------------------------------------------------------------------------
export const tenFrame = {
  id: "ten-frame",
  grades: [1],
  levels: 2,
  skills: ["1:make-10", "1:add-20"],
  generate(rng, level) {
    return level === 1 ? { n: int(rng, 1, 9), frames: 1 } : { n: int(rng, 11, 19), frames: 2 };
  },
  target: (p) => p.frames * 10,
  init: () => ({ filled: 0 }),
  act(p, s, a) {
    const target = p.frames * 10;
    if (a.type === "move" && a.from === "tray" && a.to === "frame")
      return { filled: Math.min(target, s.filled + 1) };
    if (a.type === "move" && a.from === "frame" && a.to === "tray")
      return { filled: Math.max(0, s.filled - 1) };
    if (a.type === "fill-row")
      return { filled: Math.min(target, (Math.floor(s.filled / 5) + 1) * 5) };
    if (a.type === "clear") return { filled: 0 };
    return s;
  },
  actions: (p, s, t = en) => [
    { id: "fill-row", label: t("Fill the row"), disabled: s.filled >= p.frames * 10 },
    { id: "clear", label: t("Clear the frame"), disabled: s.filled === 0 },
  ],
  scene(p, s, t = en) {
    const target = p.frames * 10;
    const h = p.frames === 1 ? 140 : 250;
    const items = [
      zone(
        "frame",
        12,
        12,
        5 * CELL + 16,
        p.frames * 2 * CELL + (p.frames - 1) * 18 + 16,
        t("Ten-frame: {k} of {target} boxes filled", { k: s.filled, target }),
        { style: "frame" },
      ),
      zone("tray", 290, 12, 178, h - 24, t("Counter tray: {n} counters", { n: target - s.filled })),
    ];
    for (let i = 0; i < target; i += 1) {
      const f = Math.floor(i / 10);
      const x = 20 + (i % 5) * CELL;
      const y = 20 + f * (2 * CELL + 18) + (Math.floor(i / 5) % 2) * CELL;
      items.push(cell(x, y, CELL, CELL));
      if (i < s.filled) items.push(token("frame", x + CELL / 2, y + CELL / 2, { r: 16 }));
    }
    items.push(...grid("tray", target - s.filled, { x: 312, y: 36, cols: 5, gap: 32, tone: "a" }));
    return { w: 480, h, items };
  },
  prompt: (p, t = en) =>
    t("Show {n} on the ten-frame. How many more make {target}?", { n: p.n, target: p.frames * 10 }),
  fields: (p, t = en) => [
    { name: "more", label: t("How many more make {target}?", { target: p.frames * 10 }) },
  ],
  solve: (p) => ({ more: p.frames * 10 - p.n }),
  check(p, s, answer, t = en) {
    const more = wholeNumber(answer.more);
    if (Number.isNaN(more)) return unreadable(t);
    const target = p.frames * 10;
    if (more === target - p.n) return ok();
    if (more === p.n)
      return miss(
        "gave-count",
        t(
          "That is how many counters you were asked to show. The question asks how many empty boxes are left.",
        ),
      );
    if (s.filled !== p.n)
      return miss(
        "model",
        t("Your frame shows {k}. Show {n} first, then look at the empty boxes.", {
          k: s.filled,
          n: p.n,
        }),
      );
    if (Math.abs(more - (target - p.n)) === 1)
      return miss("off-by-one", t("Close. Touch each empty box once as you count."));
    return miss(
      "recount",
      t("Not yet. Each empty box needs one more counter. Count the empty boxes."),
    );
  },
  hints: (p, t = en) => [
    t("Show {n} counters. Fill the top row first.", { n: p.n }),
    t("A full row is 5. A full frame is 10."),
    t("Count only the empty boxes."),
  ],
  explain: (p, s, t = en) =>
    t("{k} counters are in the frame. {e} boxes are empty.", {
      k: s.filled,
      e: p.frames * 10 - s.filled,
    }),
  frame: (p, t = en) => ({
    stem: t("{n} and ___ make {target}. I know because ___.", { n: p.n, target: p.frames * 10 }),
    bank: [t("empty boxes"), t("a full row"), t("five"), t("ten")],
  }),
};

// Counting objects ------------------------------------------------------------------------------------------------
export const counting = {
  id: "counting",
  grades: [1],
  levels: 2,
  skills: ["1:count-patterns", "1:count-patterns"],
  generate(rng, level) {
    const n = level === 1 ? int(rng, 6, 12) : int(rng, 13, 20);
    // Scattered spots in a 6 x 4 grid of slots; the slot order is shuffled by the seed so every problem looks new.
    const slots = Array.from({ length: 24 }, (_, i) => i);
    for (let i = slots.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    return { n, slots: slots.slice(0, n), shape: pick(rng, ["circle", "square"]) };
  },
  init: () => ({ counted: 0 }),
  act(p, s, a) {
    if (a.type === "move" && a.from === "loose" && a.to === "tray")
      return { counted: Math.min(p.n, s.counted + 1) };
    if (a.type === "move" && a.from === "tray" && a.to === "loose")
      return { counted: Math.max(0, s.counted - 1) };
    if (a.type === "restart") return { counted: 0 };
    return s;
  },
  actions: (p, s, t = en) => [
    { id: "restart", label: t("Put them all back"), disabled: s.counted === 0 },
  ],
  scene(p, s, t = en) {
    const items = [
      zone("loose", 12, 12, 260, 196, s.counted < p.n ? t("Objects still to count") : t("Objects to count: none left")),
      zone("tray", 290, 12, 178, 196, t("Counted tray: {n} counted", { n: s.counted })),
    ];
    // The objects still loose keep their scattered spots; counted ones sit in rows of 5.
    p.slots.slice(s.counted).forEach((slot, i) => {
      const jitter = ((slot * 7 + i) % 3) * 4;
      items.push(
        token("loose", 36 + (slot % 6) * 42 + jitter, 38 + Math.floor(slot / 6) * 46 + jitter, {
          shape: p.shape,
          tone: "b",
        }),
      );
    });
    items.push(
      ...grid("tray", s.counted, { x: 310, y: 36, cols: 5, gap: 34, shape: p.shape, tone: "b" }),
    );
    return { w: 480, h: 220, items };
  },
  prompt: (p, t = en) => t("How many objects are there? Move each one to the tray as you count."),
  fields: (p, t = en) => [{ name: "count", label: t("How many in all?") }],
  solve: (p) => ({ count: p.n }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.count);
    if (Number.isNaN(n)) return unreadable(t);
    if (n === p.n) return ok();
    if (Math.abs(n - p.n) <= 2)
      return miss(
        "one-to-one",
        t(
          "Close. Move each object only once. The tray puts them in rows of 5 so you can count again.",
        ),
      );
    return miss("recount", t("Not yet. Count the objects in the tray row by row."));
  },
  hints: (p, t = en) => [
    t("Move one object at a time and say one number for each."),
    t("The tray makes rows of 5. Count by fives, then count on."),
    t("Check that no objects are left outside the tray."),
  ],
  // A count is never read out for the loose objects: counting them is the task. Moving each one says the tray count.
  explain: (p, s, t = en) =>
    s.counted < p.n
      ? t("Some objects are still outside the tray. {b} are in the tray.", { b: s.counted })
      : t("All the objects are in the tray. {b} are in the tray.", { b: s.counted }),
  frame: (p, t = en) => ({
    stem: t("There are ___ objects. I counted by ___."),
    bank: [t("ones"), t("fives"), t("rows")],
  }),
};

// Number path -----------------------------------------------------------------------------------------------------
const PATH_MAX = 20;
const pathPoint = (v) => ({ value: v, x: 34 + (v % 10) * 44, y: v < 10 ? 52 : v < 20 ? 132 : 212 });

export const numberPath = {
  id: "number-path",
  grades: [1],
  levels: 2,
  skills: ["1:add-10", "1:add-20"],
  generate(rng, level) {
    const max = level === 1 ? 10 : PATH_MAX;
    const dir = rng() < 0.5 ? 1 : -1;
    const hop = int(rng, 2, level === 1 ? 5 : 8);
    const start = dir > 0 ? int(rng, 0, max - hop) : int(rng, hop, max);
    return { start, hop, dir, max };
  },
  init: (p) => ({ pos: p.start }),
  act(p, s, a) {
    if (a.type === "slide" && a.id === "marker") return { pos: clamp(a.value, 0, p.max) };
    if (a.type === "hop-on") return { pos: Math.min(p.max, s.pos + 1) };
    if (a.type === "hop-back") return { pos: Math.max(0, s.pos - 1) };
    if (a.type === "restart") return { pos: p.start };
    return s;
  },
  actions: (p, s, t = en) => [
    { id: "hop-back", label: t("Hop back 1"), disabled: s.pos === 0 },
    { id: "hop-on", label: t("Hop forward 1"), disabled: s.pos === p.max },
    { id: "restart", label: t("Back to the start"), disabled: s.pos === p.start },
  ],
  scene(p, s, t = en) {
    const items = [];
    const points = [];
    for (let v = 0; v <= p.max; v += 1) {
      const pt = pathPoint(v);
      points.push(pt);
      items.push(cell(pt.x - 21, pt.y - 21, 42, 42, { shade: v === p.start }));
      items.push(label(pt.x, pt.y + 6, v));
    }
    items.push({
      kind: "slider",
      id: "marker",
      points,
      value: s.pos,
      label: t("Frog marker on the number path"),
      valueText: t("on {n}", { n: s.pos }),
    });
    return { w: 480, h: p.max === 10 ? 160 : 240, items };
  },
  prompt: (p, t = en) =>
    p.dir > 0
      ? t("Start on {s}. Hop forward {k}. Where do you land?", { s: p.start, k: p.hop })
      : t("Start on {s}. Hop back {k}. Where do you land?", { s: p.start, k: p.hop }),
  fields: (p, t = en) => [{ name: "land", label: t("I land on") }],
  solve: (p) => ({ land: p.start + p.dir * p.hop }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.land);
    if (Number.isNaN(n)) return unreadable(t);
    const right = p.start + p.dir * p.hop;
    if (n === right) return ok();
    if (n === p.start + p.dir * (p.hop - 1))
      return miss(
        "counted-start",
        t("It looks like you counted the square you started on. Each hop moves to a new square."),
      );
    if (n === p.start - p.dir * p.hop)
      return miss(
        "wrong-way",
        t("Check the direction. Forward goes to bigger numbers. Back goes to smaller numbers."),
      );
    if (n === p.start + p.dir * (p.hop + 1))
      return miss("extra-hop", t("One hop too many. Count the hops as you make them."));
    return miss(
      "recount",
      t("Not yet. Put the frog on the start square and make the hops one at a time."),
    );
  },
  hints: (p, t = en) => [
    t("Put the frog on {s}. That is the start, so do not count it.", { s: p.start }),
    t("Say one number for each hop."),
    t("Stop when you have made {k} hops.", { k: p.hop }),
  ],
  explain: (p, s, t = en) => t("The frog is on {n}. It started on {s}.", { n: s.pos, s: p.start }),
  frame: (p, t = en) => ({
    stem: t("I started on {s} and made {k} hops, so I landed on ___.", { s: p.start, k: p.hop }),
    bank: [t("forward"), t("back"), t("hops")],
  }),
};

// Comparing sets: more, fewer, equal ------------------------------------------------------------------------------
const RELATIONS = ["more", "fewer", "same"];
export const compare = {
  id: "compare",
  grades: [1],
  levels: 2,
  skills: ["1:compare-100", "1:compare-100"],
  generate(rng, level) {
    const hi = level === 1 ? 10 : 14;
    const a = int(rng, 2, hi);
    const b = rng() < 0.12 ? a : int(rng, 2, hi);
    return { a, b };
  },
  init: () => ({ pairs: 0 }),
  act(p, s, a) {
    const max = Math.min(p.a, p.b);
    if (
      a.type === "move" &&
      ((a.from === "rowA" && a.to === "rowB") || (a.from === "rowB" && a.to === "rowA"))
    )
      return { pairs: Math.min(max, s.pairs + 1) };
    if (a.type === "pair-all") return { pairs: max };
    if (a.type === "unpair") return { pairs: Math.max(0, s.pairs - 1) };
    return s;
  },
  actions: (p, s, t = en) => [
    { id: "pair-all", label: t("Match all the pairs"), disabled: s.pairs === Math.min(p.a, p.b) },
    { id: "unpair", label: t("Undo one pair"), disabled: s.pairs === 0 },
  ],
  scene(p, s, t = en) {
    const W = 440;
    const items = [
      zone("rowA", 12, 18, 456, 64, t("Row A: {n} cubes, {k} matched", { n: p.a, k: s.pairs })),
      zone("rowB", 12, 128, 456, 64, t("Row B: {n} cubes, {k} matched", { n: p.b, k: s.pairs })),
      label(28, 14, "A", { anchor: "start" }),
      label(28, 124, "B", { anchor: "start" }),
    ];
    // Matched cubes sit in lined-up columns. Unmatched cubes are spread so both rows look about the same length,
    // which is the picture that tricks the eye until the pairs are matched.
    const row = (n, y, zoneId, tone) => {
      const free = n - s.pairs;
      const start = 30 + s.pairs * 30;
      const gap = free > 0 ? Math.min(46, (W - (start - 30)) / free) : 0;
      for (let i = 0; i < n; i += 1) {
        const x = i < s.pairs ? 30 + i * 30 : start + (i - s.pairs) * gap;
        items.push(token(zoneId, x + 12, y, { shape: "square", tone, r: 12 }));
      }
    };
    row(p.a, 50, "rowA", "a");
    row(p.b, 160, "rowB", "b");
    for (let i = 0; i < s.pairs; i += 1)
      items.push(line(42 + i * 30, 64, 42 + i * 30, 146, { dash: true }));
    return { w: 480, h: 210, items };
  },
  prompt: (p, t = en) => t("Compare row A and row B. Match the cubes in pairs."),
  fields: (p, t = en) => [
    {
      name: "rel",
      label: t("Row A has ___ row B."),
      choices: [
        { value: "more", label: t("more than") },
        { value: "fewer", label: t("fewer than") },
        { value: "same", label: t("the same number as") },
      ],
    },
    { name: "diff", label: t("How many more or fewer? (0 if the same)") },
  ],
  solve: (p) => ({
    rel: p.a > p.b ? "more" : p.a < p.b ? "fewer" : "same",
    diff: Math.abs(p.a - p.b),
  }),
  check(p, s, answer, t = en) {
    const right = compare.solve(p);
    const diff = wholeNumber(answer.diff);
    if (!RELATIONS.includes(answer.rel) || Number.isNaN(diff)) return unreadable(t);
    if (answer.rel !== right.rel) {
      if (right.rel === "same" || answer.rel === "same")
        return miss(
          "not-matched",
          t("Match the cubes in pairs. If every cube has a partner, the rows are the same."),
        );
      return miss(
        "reversed",
        t("Match the cubes in pairs. The row with cubes left over has more."),
      );
    }
    if (diff === right.diff) return ok();
    if (diff === Math.max(p.a, p.b) || diff === Math.min(p.a, p.b))
      return miss(
        "gave-total",
        t("That is how many cubes are in one row. Count only the cubes with no partner."),
      );
    return miss("recount", t("The words are right. Now count only the cubes with no partner."));
  },
  hints: (p, t = en) => [
    t("Drag a cube from row A to row B to make a pair."),
    t("Keep matching until one row runs out."),
    t("The cubes with no partner show the difference."),
  ],
  explain: (p, s, t = en) =>
    t(
      "Row A has {a} cubes. Row B has {b} cubes. {k} pairs are matched. Row A has {ua} without a partner. Row B has {ub} without a partner.",
      {
        a: p.a,
        b: p.b,
        k: s.pairs,
        ua: p.a - s.pairs,
        ub: p.b - s.pairs,
      },
    ),
  frame: (p, t = en) => ({
    stem: t("Row A has ___ row B because ___ cubes have no partner."),
    bank: [t("more than"), t("fewer than"), t("the same number as"), t("partner")],
  }),
};
