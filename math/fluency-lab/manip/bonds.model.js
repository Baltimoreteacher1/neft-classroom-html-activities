// Grade 1 part-part-whole models: number bonds, addition and subtraction stories, and the make-ten strategy.
import {
  cell,
  en,
  grid,
  int,
  line,
  miss,
  ok,
  pick,
  token,
  unreadable,
  wholeNumber,
  zone,
} from "./core.js";

// Number bonds: a whole split into two parts ----------------------------------------------------------------------
const BOND = { whole: [240, 70], partA: [110, 220], partB: [370, 220] };
const circleZone = (id, text) =>
  zone(id, BOND[id][0] - 70, BOND[id][1] - 62, 140, 124, text, { shape: "circle" });
const inCircle = (id, count, tone) =>
  grid(id, count, { x: BOND[id][0] - 40, y: BOND[id][1] - 36, cols: 5, gap: 20, r: 8, tone });

export const numberBond = {
  id: "number-bond",
  grades: [1],
  levels: 2,
  skills: ["1:missing-addend", "1:missing-addend"],
  generate(rng, level) {
    const whole = level === 1 ? int(rng, 5, 10) : int(rng, 11, 20);
    return { whole, part: int(rng, 1, whole - 1) };
  },
  init: (p) => ({ whole: p.whole, partA: 0, partB: 0 }),
  act(p, s, a) {
    if (a.type === "restart") return numberBond.init(p);
    if (a.type !== "move" || !(a.from in s) || !(a.to in s) || a.from === a.to || s[a.from] === 0)
      return s;
    return { ...s, [a.from]: s[a.from] - 1, [a.to]: s[a.to] + 1 };
  },
  actions: (p, s, t = en) => [
    { id: "restart", label: t("Put them all back in the whole"), disabled: s.whole === p.whole },
  ],
  scene(p, s, t = en) {
    return {
      w: 480,
      h: 300,
      items: [
        line(BOND.whole[0], BOND.whole[1] + 60, BOND.partA[0], BOND.partA[1] - 60),
        line(BOND.whole[0], BOND.whole[1] + 60, BOND.partB[0], BOND.partB[1] - 60),
        circleZone("whole", t("Whole circle: {n} counters", { n: s.whole })),
        circleZone("partA", t("Part A circle: {n} counters", { n: s.partA })),
        circleZone("partB", t("Part B circle: {n} counters", { n: s.partB })),
        ...inCircle("whole", s.whole, "a"),
        ...inCircle("partA", s.partA, "a"),
        ...inCircle("partB", s.partB, "b"),
      ],
    };
  },
  prompt: (p, t = en) =>
    t("{w} counters in all. Put {a} in part A. How many go in part B?", { w: p.whole, a: p.part }),
  fields: (p, t = en) => [{ name: "other", label: t("Part B has") }],
  solve: (p) => ({ other: p.whole - p.part }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.other);
    if (Number.isNaN(n)) return unreadable(t);
    if (n === p.whole - p.part) return ok();
    if (n === p.whole + p.part)
      return miss(
        "added",
        t(
          "The parts together make the whole, so a part is smaller than the whole. Move the counters into the two parts.",
        ),
      );
    if (n === p.whole)
      return miss(
        "gave-whole",
        t("That is the whole. Part A already took some counters. Count what is left for part B."),
      );
    if (n === p.part)
      return miss("same-part", t("That is part A. The two parts can be different. Count part B."));
    return miss(
      "recount",
      t("Not yet. Move all the counters out of the whole, then count part B."),
    );
  },
  hints: (p, t = en) => [
    t("Move {a} counters into part A.", { a: p.part }),
    t("Move the rest into part B."),
    t("The whole circle should be empty. Count part B."),
  ],
  explain: (p, s, t = en) =>
    t("The whole circle has {w}. Part A has {a}. Part B has {b}.", {
      w: s.whole,
      a: s.partA,
      b: s.partB,
    }),
  frame: (p, t = en) => ({
    stem: t("{a} and ___ make {w}. The parts make the whole.", { a: p.part, w: p.whole }),
    bank: [t("part"), t("whole"), t("and")],
  }),
};

// Addition and subtraction stories --------------------------------------------------------------------------------
const NAMES = ["Ana", "Leo", "Mia", "Sam"];
export const story = {
  id: "story",
  grades: [1, 2],
  levels: 2,
  skills: ["1:add-20", "1:subtract-20"],
  generate(rng, level) {
    const hi = level === 1 ? 10 : 20;
    const type = pick(rng, ["join", "separate", "change"]);
    const name = pick(rng, NAMES);
    if (type === "separate") {
      const a = int(rng, 3, hi);
      return { type, name, a, b: int(rng, 1, a - 1) };
    }
    const a = int(rng, 1, hi - 2);
    const b = int(rng, 1, hi - a);
    return type === "join" ? { type, name, a, b } : { type, name, a, c: a + b };
  },
  init: () => ({ added: 0, away: 0 }),
  act(p, s, a) {
    if (a.type === "restart") return story.init(p);
    if (a.type !== "move") return s;
    if (p.type === "separate") {
      if (a.from === "group" && a.to === "away") return { ...s, away: Math.min(p.a, s.away + 1) };
      if (a.from === "away" && a.to === "group") return { ...s, away: Math.max(0, s.away - 1) };
      return s;
    }
    if (a.from === "tray" && a.to === "group")
      return { ...s, added: Math.min(20 - p.a, s.added + 1) };
    if (a.from === "group" && a.to === "tray") return { ...s, added: Math.max(0, s.added - 1) };
    return s;
  },
  actions: (p, s, t = en) => [
    { id: "restart", label: t("Start the story again"), disabled: s.added === 0 && s.away === 0 },
  ],
  scene(p, s, t = en) {
    const inGroup = p.a + s.added - s.away;
    const side =
      p.type === "separate"
        ? zone("away", 300, 12, 168, 196, t("Gone away: {n}", { n: s.away }))
        : zone("tray", 300, 12, 168, 196, t("Box of more: take from here"));
    const items = [
      zone(
        "group",
        12,
        12,
        272,
        196,
        t("{name}'s group: {n} in all", { name: p.name, n: inGroup }),
      ),
      side,
    ];
    // Starting objects are solid; objects that joined are striped, so the change is visible without colour.
    items.push(...grid("group", p.a - s.away, { x: 40, y: 40, cols: 7, gap: 34, tone: "a" }));
    items.push(
      ...grid("group", s.added, {
        x: 40,
        y: 40 + Math.ceil((p.a - s.away) / 7) * 34,
        cols: 7,
        gap: 34,
        tone: "b",
      }),
    );
    if (p.type === "separate")
      items.push(...grid("away", s.away, { x: 324, y: 40, cols: 4, gap: 34, tone: "c" }));
    else items.push(...grid("tray", 6, { x: 324, y: 40, cols: 4, gap: 34, tone: "b" }));
    return { w: 480, h: 220, items };
  },
  prompt(p, t = en) {
    if (p.type === "join")
      return t(
        "{name} has {a} shells. {name} finds {b} more. How many shells does {name} have now?",
        p,
      );
    if (p.type === "separate")
      return t("{name} has {a} stickers. {name} gives away {b}. How many stickers are left?", p);
    return t(
      "{name} has {a} marbles. {name} gets some more. Now {name} has {c}. How many more did {name} get?",
      p,
    );
  },
  fields: (p, t = en) => [{ name: "n", label: t("My answer") }],
  solve: (p) => ({
    n: p.type === "join" ? p.a + p.b : p.type === "separate" ? p.a - p.b : p.c - p.a,
  }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.n);
    if (Number.isNaN(n)) return unreadable(t);
    if (n === story.solve(p).n) return ok();
    const opposite = p.type === "join" ? p.a - p.b : p.type === "separate" ? p.a + p.b : null;
    if (n === opposite)
      return miss(
        "wrong-operation",
        t("Read the story again. Do more come, or do some go away? Act it out with the counters."),
      );
    if (p.type === "change" && n === p.c)
      return miss(
        "gave-total",
        t(
          "That is how many {name} has at the end. The question asks how many more came. Count only the striped ones.",
          p,
        ),
      );
    if (p.type === "change" && n === p.a + p.c)
      return miss(
        "added-all",
        t(
          "The end number already includes the start. Add counters until the group shows the end number, then count the new ones.",
          p,
        ),
      );
    if (n === p.a || n === p.b)
      return miss(
        "story-number",
        t(
          "That number is already in the story. Act out the story with the counters to find the new number.",
        ),
      );
    return miss("recount", t("Not yet. Act out the story with the counters, then count again."));
  },
  hints(p, t = en) {
    if (p.type === "separate")
      return [
        t("Start with {a} in the group.", p),
        t("Move {b} to Gone away.", p),
        t("Count what is still in the group."),
      ];
    if (p.type === "join")
      return [
        t("Start with {a} in the group.", p),
        t("Bring {b} more from the box.", p),
        t("Count everything in the group."),
      ];
    return [
      t("Start with {a} in the group.", p),
      t("Bring more from the box until the group has {c}.", p),
      t("Count only the striped ones you brought."),
    ];
  },
  explain: (p, s, t = en) =>
    t("The group has {g}: {start} from the start and {added} that joined. {away} went away.", {
      g: p.a + s.added - s.away,
      start: p.a - s.away,
      added: s.added,
      away: s.away,
    }),
  frame: (p, t = en) => ({
    stem: t("The answer is ___ because ___."),
    bank: [t("more came"), t("some went away"), t("I counted on"), t("I counted back")],
  }),
};

// Make ten -------------------------------------------------------------------------------------------------------
const frameCells = (x0, count, zoneId, tones) => {
  const items = [];
  for (let i = 0; i < 10; i += 1) {
    const x = x0 + (i % 5) * 44;
    const y = 30 + Math.floor(i / 5) * 44;
    items.push(cell(x, y, 44, 44));
    if (i < count) items.push(token(zoneId, x + 22, y + 22, { r: 15, tone: tones(i) }));
  }
  return items;
};

export const makeTen = {
  id: "make-ten",
  grades: [1],
  levels: 2,
  skills: ["1:make-10", "1:add-20"],
  generate(rng, level) {
    const a = level === 1 ? int(rng, 8, 9) : int(rng, 6, 9);
    return { a, b: int(rng, 11 - a, 9) };
  },
  init: (p) => ({ fa: p.a, fb: p.b }),
  act(p, s, a) {
    if (a.type === "restart") return makeTen.init(p);
    if (a.type === "move" && a.from === "frameB" && a.to === "frameA" && s.fa < 10 && s.fb > 0)
      return { fa: s.fa + 1, fb: s.fb - 1 };
    if (a.type === "move" && a.from === "frameA" && a.to === "frameB" && s.fb < 10 && s.fa > 0)
      return { fa: s.fa - 1, fb: s.fb + 1 };
    return s;
  },
  actions: (p, s, t = en) => [{ id: "restart", label: t("Start over"), disabled: s.fa === p.a }],
  scene(p, s, t = en) {
    // Counters that started in frame B stay striped even after they move, so the move is visible.
    return {
      w: 480,
      h: 140,
      items: [
        zone("frameA", 6, 22, 236, 104, t("First frame: {n} of 10", { n: s.fa }), {
          style: "frame",
        }),
        zone("frameB", 250, 22, 236, 104, t("Second frame: {n} of 10", { n: s.fb }), {
          style: "frame",
        }),
        ...frameCells(14, s.fa, "frameA", (i) => (i < p.a ? "a" : "b")),
        ...frameCells(258, s.fb, "frameB", () => "b"),
      ],
    };
  },
  prompt: (p, t = en) =>
    t("{a} + {b}. Move counters to fill the first frame. Then find the total.", p),
  fields: (p, t = en) => [{ name: "sum", label: t("{a} + {b} =", p) }],
  solve: (p) => ({ sum: p.a + p.b }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.sum);
    if (Number.isNaN(n)) return unreadable(t);
    if (n === p.a + p.b) return ok();
    if (n === 10 + p.b)
      return miss(
        "forgot-moved",
        t("Some counters moved to the first frame. Count what is left in the second frame now."),
      );
    if (Math.abs(n - (p.a + p.b)) === 1)
      return miss(
        "off-by-one",
        t("Close. A full frame is 10. Count on from 10 with the counters in the second frame."),
      );
    return miss("recount", t("Not yet. Fill the first frame to make 10, then count on."));
  },
  hints: (p, t = en) => [
    t("The first frame has {a}. How many empty boxes does it have?", p),
    t("Move that many counters from the second frame."),
    t("Now you have 10 and some more. Count on from 10."),
  ],
  explain: (p, s, t = en) => t("The first frame has {fa}. The second frame has {fb}.", s),
  frame: (p, t = en) => ({
    stem: t("I made 10, then added ___ more. 10 + ___ = ___."),
    bank: [t("make ten"), t("count on"), t("full frame")],
  }),
};
