// Grades 3-4 fraction models: fraction strips for equivalence and a fraction number line.
import {
  cell,
  clamp,
  en,
  int,
  label,
  line,
  miss,
  ok,
  pick,
  unreadable,
  wholeNumber,
} from "./core.js";

const gcd = (x, y) => (y === 0 ? x : gcd(y, x % y));

// Fraction strips ------------------------------------------------------------------------------------------------
const SX = 40;
const SW = 400;
export const strips = {
  id: "fraction-strips",
  grades: [3, 4],
  levels: 2,
  skills: ["3:fraction-equivalence", "4:fraction-equiv"],
  generate(rng, level) {
    for (;;) {
      const b = level === 1 ? pick(rng, [2, 3, 4]) : int(rng, 2, 6);
      const m = level === 1 ? pick(rng, [2, 3]) : int(rng, 2, 4);
      const a = int(rng, 1, b - 1);
      if (b * m > 12 || gcd(a, b) !== 1) continue;
      const dir = level === 1 || rng() < 0.5 ? "up" : "down";
      // up: a/b = ?/(b*m).  down: (a*m)/(b*m) = ?/b.
      return dir === "up" ? { fa: a, fb: b, td: b * m, dir } : { fa: a * m, fb: b * m, td: b, dir };
    }
  },
  init: () => ({ pieces: 1, shaded: [] }),
  act(p, s, a) {
    const cut = (n) => ({ pieces: clamp(n, 1, 12), shaded: [] });
    if (a.type === "slide" && a.id === "pieces") return a.value === s.pieces ? s : cut(a.value);
    if (a.type === "more-pieces") return cut(s.pieces + 1);
    if (a.type === "fewer-pieces") return cut(s.pieces - 1);
    if (a.type === "shade-next") {
      const next = Array.from({ length: s.pieces }, (_, i) => i).find((i) => !s.shaded.includes(i));
      return next === undefined ? s : { ...s, shaded: [...s.shaded, next].sort((x, y) => x - y) };
    }
    if (a.type === "unshade-last") return s.shaded.length ? { ...s, shaded: s.shaded.slice(0, -1) } : s;
    if (a.type === "toggle") {
      const i = Number(String(a.id).replace("piece", ""));
      if (!Number.isInteger(i) || i < 0 || i >= s.pieces) return s;
      const shaded = s.shaded.includes(i)
        ? s.shaded.filter((x) => x !== i)
        : [...s.shaded, i].sort((x, y) => x - y);
      return { ...s, shaded };
    }
    return s;
  },
  actions: (p, s, t = en) => [
    { id: "fewer-pieces", label: t("Fewer pieces"), disabled: s.pieces <= 1 },
    { id: "more-pieces", label: t("More pieces"), disabled: s.pieces >= 12 },
    { id: "shade-next", label: t("Shade one more piece"), disabled: s.shaded.length >= s.pieces },
    { id: "unshade-last", label: t("Unshade one piece"), disabled: s.shaded.length === 0 },
  ],
  scene(p, s, t = en) {
    const items = [
      label(SX, 26, t("First strip"), { anchor: "start", size: 14 }),
      label(SX, 118, t("Your strip"), { anchor: "start", size: 14 }),
    ];
    for (let i = 0; i < p.fb; i += 1)
      items.push(cell(SX + (i * SW) / p.fb, 34, SW / p.fb, 50, { shade: i < p.fa }));
    for (let i = 0; i < s.pieces; i += 1)
      items.push({
        kind: "toggle",
        id: `piece${i}`,
        x: SX + (i * SW) / s.pieces,
        y: 126,
        w: SW / s.pieces,
        h: 50,
        pressed: s.shaded.includes(i),
        label: t("Piece {k} of {n}", { k: i + 1, n: s.pieces }),
      });
    const points = Array.from({ length: 12 }, (_, i) => ({
      value: i + 1,
      x: SX + 20 + i * 33,
      y: 216,
    }));
    items.push(line(SX + 20, 216, SX + 20 + 11 * 33, 216), {
      kind: "slider",
      id: "pieces",
      points,
      value: s.pieces,
      label: t("Equal pieces in your strip"),
      valueText: t("{n} pieces", { n: s.pieces }),
    });
    return { w: 480, h: 240, items };
  },
  prompt: (p, t = en) =>
    t(
      "{fa}/{fb} = ?/{td}. Cut your strip into {td} equal pieces and shade the same amount as the first strip.",
      p,
    ),
  fields: (p, t = en) => [{ name: "num", label: t("?/{td}: the top number is", p) }],
  solve: (p) => ({ num: (p.fa * p.td) / p.fb }),
  check(p, s, answer, t = en) {
    const n = wholeNumber(answer.num);
    if (Number.isNaN(n)) return unreadable(t);
    const right = (p.fa * p.td) / p.fb;
    if (n === right) return ok();
    if (n === p.fa + (p.td - p.fb))
      return miss(
        "added-same",
        t(
          "Adding the same number to the top and bottom changes the size of the part. Line your strip up with the first strip.",
        ),
      );
    if (n === p.td - right)
      return miss(
        "counted-unshaded",
        t("You counted the pieces that are not shaded. Count the shaded pieces."),
      );
    if (n === p.fa)
      return miss(
        "same-top",
        t(
          "Your pieces are a different size, so the count changes. Shade your strip to match the first strip.",
        ),
      );
    if (s.pieces !== p.td)
      return miss("model", t("Cut your strip into {td} equal pieces first.", p));
    return miss(
      "recount",
      t("Not yet. Shade pieces from the left until your strip lines up with the first strip."),
    );
  },
  hints: (p, t = en) => [
    t("Cut your strip into {td} equal pieces.", p),
    t("Shade pieces from the left, one at a time."),
    t("Stop when your shaded part ends where the first strip's shaded part ends."),
  ],
  explain(p, s, t = en) {
    const first = t("The first strip has {fa} of {fb} equal pieces shaded.", p);
    const k = s.shaded.length;
    const together = s.shaded.every((x, i) => x === i);
    let cmp = "";
    if (k > 0 && !together)
      cmp = t("Your shaded pieces are not all next to each other from the left.");
    else if (k > 0) {
      const diff = k * p.fb - p.fa * s.pieces;
      cmp =
        diff === 0
          ? t("Your shaded part lines up with the first strip.")
          : diff < 0
            ? t("Your shaded part is shorter than the first strip's.")
            : t("Your shaded part is longer than the first strip's.");
    }
    return `${first} ${t("Your strip has {n} equal pieces with {k} shaded.", { n: s.pieces, k })} ${cmp}`.trim();
  },
  frame: (p, t = en) => ({
    stem: t("{fa}/{fb} = ___/{td} because the shaded parts ___.", p),
    bank: [t("line up"), t("equal pieces"), t("the same amount")],
  }),
};

// Fraction number line -------------------------------------------------------------------------------------------
const LX = 40;
const LW = 400;
export const numberLine = {
  id: "fraction-line",
  grades: [3],
  levels: 2,
  skills: ["3:fraction-line", "3:fraction-line"],
  generate(rng, level) {
    if (level === 1) {
      const b = pick(rng, [2, 3, 4, 6, 8]);
      return { a: int(rng, 1, b - 1), b, wholes: 1 };
    }
    const b = pick(rng, [2, 3, 4]);
    return { a: int(rng, b + 1, 2 * b - 1), b, wholes: 2 };
  },
  init: () => ({ spaces: 1, pos: 0 }),
  act(p, s, a) {
    const recut = (n) => {
      const spaces = clamp(n, 1, 12);
      return { spaces, pos: Math.round((s.pos * spaces) / s.spaces) };
    };
    if (a.type === "more-spaces") return recut(s.spaces + 1);
    if (a.type === "fewer-spaces") return recut(s.spaces - 1);
    if (a.type === "marker-right") return { ...s, pos: Math.min(s.spaces * p.wholes, s.pos + 1) };
    if (a.type === "marker-left") return { ...s, pos: Math.max(0, s.pos - 1) };
    if (a.type === "slide" && a.id === "marker")
      return { ...s, pos: clamp(a.value, 0, s.spaces * p.wholes) };
    return s;
  },
  actions: (p, s, t = en) => [
    { id: "fewer-spaces", label: t("Fewer equal spaces"), disabled: s.spaces <= 1 },
    { id: "more-spaces", label: t("More equal spaces"), disabled: s.spaces >= 12 },
    { id: "marker-left", label: t("Move the marker one space left"), disabled: s.pos === 0 },
    { id: "marker-right", label: t("Move the marker one space right"), disabled: s.pos >= s.spaces * p.wholes },
  ],
  scene(p, s, t = en) {
    const ticks = s.spaces * p.wholes;
    const x = (i) => LX + (i * LW) / ticks;
    const items = [line(LX, 100, LX + LW, 100, { heavy: true })];
    const points = [];
    for (let i = 0; i <= ticks; i += 1) {
      const whole = i % s.spaces === 0;
      items.push(line(x(i), whole ? 84 : 90, x(i), whole ? 116 : 110));
      if (whole) items.push(label(x(i), 140, i / s.spaces, { size: 17 }));
      points.push({ value: i, x: x(i), y: 70 });
    }
    items.push({
      kind: "slider",
      id: "marker",
      points,
      value: s.pos,
      label: t("Marker on the number line"),
      valueText: t("{k} spaces from 0; each whole has {n} spaces", { k: s.pos, n: s.spaces }),
    });
    return { w: 480, h: 160, items };
  },
  prompt: (p, t = en) => t("Place the marker at {a}/{b} on the number line.", p),
  fields: () => [],
  predict: (p, t = en) =>
    p.wholes === 1
      ? {
          label: t("Before you start: where will {a}/{b} be?", p),
          choices: [
            { value: "less", label: t("less than one half") },
            { value: "half", label: t("exactly one half") },
            { value: "more", label: t("more than one half") },
          ],
        }
      : {
          label: t("Before you start: where will {a}/{b} be?", p),
          choices: [
            { value: "less", label: t("closer to 1") },
            { value: "half", label: t("halfway between 1 and 2") },
            { value: "more", label: t("closer to 2") },
          ],
        },
  predictTruth(p) {
    const twice = 2 * (p.a - (p.wholes - 1) * p.b);
    return twice < p.b ? "less" : twice === p.b ? "half" : "more";
  },
  solve: (p) => ({ spaces: p.b, pos: p.a }),
  check(p, s, answer, t = en) {
    if (s.pos * p.b === p.a * s.spaces) return ok();
    if (s.pos === 0)
      return miss("not-moved", t("Move the marker along the line to where you think it goes."));
    if (s.spaces === p.b + 1 || s.spaces === p.b - 1)
      return miss(
        "counted-marks",
        t(
          "Count the spaces between the marks, not the marks. Each whole needs {b} equal spaces.",
          p,
        ),
      );
    if (s.spaces % p.b !== 0)
      return miss("wrong-spaces", t("To show pieces of 1/{b}, cut each whole into {b} equal spaces.", p));
    if (s.pos * p.b === (p.a - 1) * s.spaces || s.pos * p.b === (p.a + 1) * s.spaces)
      return miss("off-by-one", t("Start at 0 and count one hop for each space."));
    return miss("recount", t("Not yet. Count the spaces from 0 to the marker."));
  },
  hints: (p, t = en) => [
    t("Cut each whole into {b} equal spaces.", p),
    t("Each space is 1/{b} of a whole.", p),
    t("Start at 0 and count {a} spaces.", p),
  ],
  explain: (p, s, t = en) =>
    t("Each whole is cut into {n} equal spaces. The marker is {k} spaces from 0.", {
      n: s.spaces,
      k: s.pos,
    }),
  frame: (p, t = en) => ({
    stem: t("{a}/{b} is ___ spaces from 0 when each whole has ___ equal spaces.", p),
    bank: [t("equal spaces"), t("whole"), t("hop")],
  }),
};
