// Math Literacy Studio: problem families for Kindergarten (grade 0; docs/math-literacy/architecture.md).
// Every generator is seeded, ends with kit.finalize, and is re-solved from `spec` alone by tools/mls-verify/gk.mjs.
//
// Kindergarten reuses grade 1 families where they fit honestly (inventory params): `count` with steps "ones" (count forward by ones,
// no skip counting) and `maketen` with partners (only "what makes 10 with this number"). The families below are new because nothing
// in grades 1-8 asks the Kindergarten question: comparing GROUPS (not two-digit numerals), teen numbers as ten ones and some more,
// joining and separating stories with pictures, naming shapes in any orientation, position words, sorting, comparing an attribute
// directly, and repeating patterns.
//
// Read-aloud rules for every K problem: the plain stem is one or two very short sentences, the picture carries the mathematics,
// the answer is a number, a picture word or a position word a child can SAY, and nothing is timed. Stems avoid cue words: "now"
// and "in all" appear with both joining and separating stories.
//
// Params honoured (everything else is ignored):
//   kcompare  max (largest group or numeral, default 10)
//   kteens    none (teen numbers 11-19)
//   kaddsub   max (largest number, default 10; level 1 stays within 5)
//   kshapes   none
//   kposition none
//   ksort     none
//   kmeasure  none
//   kpattern  none
import { NAMES, finalize, twoNames } from "../kit.js";

export const FAMILIES = {};

const T = (plain, standard, rich) => ({ plain, standard, rich });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Number choices: priority candidates, then near guesses, only whole numbers in [lo, hi], never the answer. */
function nums(ans, cands, { lo = 0, hi = 20, want = 3 } = {}) {
  const seen = new Set([ans]);
  const out = [];
  const add = (v, m) => {
    if (!Number.isInteger(v) || v < lo || v > hi || seen.has(v)) return;
    seen.add(v);
    out.push({ text: String(v), misconception: m });
  };
  for (const c of cands) add(c.v, c.m);
  for (const [d, m] of [
    [1, "off-by-one"],
    [-1, "off-by-one"],
    [2, "counted-two-too-far"],
    [-2, "counted-two-too-few"],
    [3, "close-guess"],
    [-3, "close-guess"],
    [4, "close-guess"],
    [-4, "close-guess"],
  ])
    add(ans + d, m);
  return out.slice(0, Math.max(want, 3));
}
/** Text choices: unique, never the answer. */
function texts(ans, cands, want = 3) {
  const seen = new Set([String(ans).toLowerCase()]);
  const out = [];
  for (const c of cands) {
    const k = String(c.text).toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ text: c.text, misconception: c.m });
    if (out.length >= want) break;
  }
  return out;
}
const plural = (n, one, many) => (n === 1 ? one : many);
/** Kindergarten nouns per context: short, picturable words a five-year-old knows. */
const K_THINGS = {
  store: [
    ["pencil", "pencils"],
    ["sticker", "stickers"],
    ["ball", "balls"],
  ],
  garden: [
    ["flower", "flowers"],
    ["seed", "seeds"],
    ["bug", "bugs"],
  ],
  sports: [
    ["ball", "balls"],
    ["cone", "cones"],
    ["hat", "hats"],
  ],
  kitchen: [
    ["apple", "apples"],
    ["cookie", "cookies"],
    ["cup", "cups"],
  ],
  pets: [
    ["fish", "fish"],
    ["bird", "birds"],
    ["dog", "dogs"],
  ],
  library: [
    ["book", "books"],
    ["chair", "chairs"],
    ["bookmark", "bookmarks"],
  ],
  crafts: [
    ["bead", "beads"],
    ["star", "stars"],
    ["block", "blocks"],
  ],
  travel: [
    ["bus", "buses"],
    ["bike", "bikes"],
    ["car", "cars"],
  ],
  science: [
    ["rock", "rocks"],
    ["leaf", "leaves"],
    ["shell", "shells"],
  ],
  community: [
    ["tree", "trees"],
    ["bike", "bikes"],
    ["dog", "dogs"],
  ],
};
const kThing = (rng, ctx) => {
  const [one, many] = rng.pick(K_THINGS[ctx] || K_THINGS.store);
  return { one, many };
};
const cnt = (n, t) => `${n} ${plural(n, t.one, t.many)}`;
const row = (n, tok, label) => ({
  ...(label ? { label } : {}),
  items: Array.from({ length: n }, () => tok),
});

// ---------------------------------------------------------------------------------------------------------------- kcompare
// Compare groups (K.CC.C.6) and numerals to 10 (K.CC.C.7). Three named groups keep one clear answer with real wrong choices.
FAMILIES.kcompare = {
  title: "Compare groups and numbers to 10",
  grades: [0],
  defaults: { max: 10 },
  gen(rng, params, { level = 1 } = {}) {
    const max = Math.min(10, params.max ?? 10);
    const top = level === 1 ? Math.min(5, max) : max;
    const mode =
      level === 3
        ? rng.pick(["groups", "numerals"])
        : level === 2
          ? rng.pick(["groups", "groups", "numerals"])
          : "groups";
    const ask = rng.pick(mode === "groups" ? ["most", "fewest"] : ["greatest", "least"]);
    if (mode === "numerals") {
      const list = rng.sample(
        Array.from({ length: max }, (_, i) => i + 1),
        4,
      );
      const sorted = list.slice().sort((a, b) => a - b);
      const ans = ask === "greatest" ? sorted[3] : sorted[0];
      const shown = list.join(", ");
      return finalize({
        family: "kcompare",
        spec: { mode: "numerals", nums: list, ask },
        stem: T(
          `Look at the numbers: ${shown}.`,
          `Here are four number cards: ${shown}.`,
          `Four number cards show ${shown}.`,
        ),
        ask: T(
          `Which number is the ${ask}?`,
          `Which number is the ${ask}?`,
          `Which of the numbers is the ${ask}?`,
        ),
        expr: null,
        answer: { value: String(ans), text: String(ans), kind: "int" },
        work: [
          `Say the numbers in counting order: ${sorted.join(", ")}.`,
          `${ask === "greatest" ? "The last" : "The first"} one you say is the ${ask}: ${ans}.`,
        ],
        visual: null,
        distractors: list
          .filter((v) => v !== ans)
          .map((v) => ({
            text: String(v),
            misconception:
              v === (ask === "greatest" ? sorted[0] : sorted[3])
                ? `picked-the-${ask === "greatest" ? "least" : "greatest"}-instead`
                : "did-not-compare-every-number",
          })),
        hints: {
          conceptual: "A number that comes later when you count is greater.",
          procedural: "Count from 1. Listen for each number on the cards.",
        },
        level,
      });
    }
    const names = rng.sample(NAMES, 3);
    let counts;
    for (let i = 0; i < 50; i++) {
      counts = [rng.int(1, top), rng.int(1, top), rng.int(1, top)];
      const best = ask === "most" ? Math.max(...counts) : Math.min(...counts);
      if (
        counts.filter((c) => c === best).length === 1 &&
        (level > 1 || new Set(counts).size === 3)
      )
        break;
    }
    const bestV = ask === "most" ? Math.max(...counts) : Math.min(...counts);
    const win = counts.indexOf(bestV);
    // level 3: the group with the FEWEST things is drawn with big pictures, so a longer row is not always more
    const bigRow = level === 3 ? counts.indexOf(Math.min(...counts)) : -1;
    const tok = rng.pick(["circle", "star", "heart", "square"]);
    const rows = names.map((nm, i) =>
      row(counts[i], i === bigRow ? `big-${tok}` : bigRow >= 0 ? `small-${tok}` : tok, nm),
    );
    const other = counts.map((c, i) => ({ c, i })).filter((x) => x.i !== win);
    const opp =
      ask === "most" ? other.sort((a, b) => a.c - b.c)[0] : other.sort((a, b) => b.c - a.c)[0];
    return finalize({
      family: "kcompare",
      spec: { mode: "groups", names, counts, ask },
      stem: T(
        `${names[0]}, ${names[1]} and ${names[2]} have ${tok}s.`,
        `${names[0]}, ${names[1]} and ${names[2]} each have some ${tok}s.`,
        `${names[0]}, ${names[1]} and ${names[2]} each made a group of ${tok}s.`,
      ),
      ask: T(
        `Who has the ${ask}?`,
        `Who has the ${ask} ${tok}s?`,
        `Whose group has the ${ask} ${tok}s?`,
      ),
      expr: null,
      answer: { value: names[win], text: names[win], kind: "text" },
      work: [
        `Count each group: ${names.map((n, i) => `${n} has ${counts[i]}`).join(", ")}.`,
        `${names[win]} has the ${ask}.`,
      ],
      visual: {
        kind: "pictures",
        alt: `Three rows of ${tok}s, one for each child. Count each row.`,
        rows,
        summary: "order",
      },
      distractors: [
        {
          text: names[opp.i],
          misconception: ask === "most" ? "picked-the-fewest-instead" : "picked-the-most-instead",
        },
        ...other
          .filter((x) => x.i !== opp.i)
          .map((x) => ({
            text: names[x.i],
            misconception:
              bigRow === x.i ? "thought-bigger-pictures-mean-more" : "did-not-count-every-group",
          })),
        { text: "They all have the same", misconception: "thought-the-groups-are-equal" },
      ],
      hints: {
        conceptual:
          ask === "most"
            ? "The group with the most has the greatest number when you count."
            : "The group with the fewest has the least number when you count.",
        procedural: "Count each row. Touch each picture one time. Say the number for each child.",
      },
      level,
    });
  },
  check(p, params) {
    const s = p.spec;
    const max = params.max ?? 10;
    const vals = s.mode === "groups" ? s.counts : s.nums;
    if (vals.some((v) => v < 1 || v > max)) return `a number is outside 1..${max}`;
    return null;
  },
};

// ---------------------------------------------------------------------------------------------------------------- kteens
// Teen numbers as ten ones and some more ones (K.NBT.A.1). Level 1 ten frames, level 2 a number bond, level 3 the equation only.
FAMILIES.kteens = {
  title: "Teen numbers: ten ones and some more",
  grades: [0],
  defaults: {},
  gen(rng, params, { level = 1 } = {}) {
    const k = rng.int(1, 9);
    const n = 10 + k;
    const mode = rng.pick(["ones", "total"]);
    const show = level === 1 ? "frames" : level === 2 ? rng.pick(["bond", "frames"]) : "none";
    const [N] = twoNames(rng);
    if (mode === "ones") {
      const visual =
        show === "frames"
          ? {
              kind: "tenframe",
              alt: `Two ten frames. One is full. The other has some dots.`,
              n,
              frames: 2,
            }
          : show === "bond"
            ? {
                kind: "bond",
                alt: `Number bond. The whole is ${n}. One part is 10. The other part is missing.`,
                whole: n,
                a: 10,
                b: k,
                hide: "b",
              }
            : null;
      return finalize({
        family: "kteens",
        spec: { mode: "ones", n, show },
        stem: T(
          `${N} has ${n} cubes. ${N} puts 10 in a ten frame.`,
          `${N} has ${n} cubes and puts 10 of them in a ten frame.`,
          `${N} has ${n} cubes and fills a ten frame with 10 of them.`,
        ),
        ask: T(
          `${n} is 10 and how many more?`,
          `${n} is 10 ones and how many more ones?`,
          `${n} is the same as 10 ones and how many more ones?`,
        ),
        expr: show === "none" ? `${n} = 10 + __` : null,
        answer: { value: String(k), text: String(k), kind: "int" },
        work: [
          `Count 10 cubes for the ten.`,
          `Count on the rest: 11, 12 and so on up to ${n}.`,
          `10 + ${k} = ${n}`,
        ],
        visual,
        distractors: nums(
          k,
          [
            { v: n, m: "gave-the-whole-number" },
            { v: 1, m: "read-the-1-as-one-cube" },
            { v: 10, m: "gave-the-ten" },
            { v: k + 1, m: "counted-one-too-many" },
          ],
          { lo: 0, hi: 20 },
        ),
        hints: {
          conceptual: "A teen number is one full ten and some more ones.",
          procedural: "Fill the ten frame first. Then count the cubes that are left.",
        },
        level,
      });
    }
    const visual =
      show === "frames"
        ? {
            kind: "tenframe",
            alt: "Two ten frames. One is full. The other has some dots.",
            n,
            frames: 2,
          }
        : show === "bond"
          ? {
              kind: "bond",
              alt: `Number bond. One part is 10 and one part is ${k}. The whole is missing.`,
              whole: n,
              a: 10,
              b: k,
              hide: "whole",
            }
          : null;
    return finalize({
      family: "kteens",
      spec: { mode: "total", ones: k, show },
      stem: T(
        `${N} has 10 beads and ${k} more.`,
        `${N} has a string of 10 beads and ${k} more beads.`,
        `${N} has one string of 10 beads and ${k} more loose beads.`,
      ),
      ask: T("How many beads?", `How many beads does ${N} have?`, `How many beads does ${N} have in total?`),
      expr: show === "none" ? `10 + ${k}` : null,
      answer: { value: String(n), text: String(n), kind: "int" },
      work: [`Start at 10.`, `Count on ${k} more.`, `10 + ${k} = ${n}`],
      visual,
      distractors: nums(
        n,
        [
          { v: k, m: "counted-only-the-extra-ones" },
          { v: 10, m: "counted-only-the-ten" },
          { v: Number(`${k}1`), m: "wrote-the-ones-first" },
          { v: n - 1, m: "counted-one-too-few" },
        ],
        { lo: 0, hi: 99 },
      ),
      hints: {
        conceptual: "Ten and some more ones make a teen number.",
        procedural: "Say 10. Then count on one number for each extra bead.",
      },
      level,
    });
  },
};

// ---------------------------------------------------------------------------------------------------------------- kaddsub
// Joining and separating stories with pictures (K.OA.A.1, K.OA.A.2), ways to make a number (K.OA.A.3), within 5 then 10 (K.OA.A.5).
const JOIN_VERB = [
  ["gets", "more"],
  ["finds", "more"],
  ["picks", "more"],
];
const SEP_VERB = [
  ["gives away", "gives"],
  ["eats", "eats"],
  ["drops", "drops"],
];
FAMILIES.kaddsub = {
  title: "Add and take away with stories and objects",
  grades: [0],
  defaults: { max: 10 },
  gen(rng, params, { level = 1, ctx = "store" } = {}) {
    const max = level === 1 ? Math.min(5, params.max ?? 10) : Math.min(10, params.max ?? 10);
    const mode =
      level === 1
        ? rng.pick(["join", "separate", "together"])
        : rng.pick(["join", "separate", "together", "apart"]);
    const t = kThing(rng, ctx);
    const [A, B] = twoNames(rng);
    const tok = rng.pick(["circle", "star", "heart", "square"]);
    const picture = level < 3 || rng.chance(0.5);
    if (mode === "apart") {
      const whole = rng.int(3, max);
      const a = rng.int(1, whole - 1);
      const b = whole - a;
      // wrong pairs: each sums to one more or one less than the whole, all different, never the right pair
      const seen = new Set([`${a},${b}`]);
      const wrong = [
        [a, b + 1],
        [a + 1, b],
        [a - 1, b],
        [a, b - 1],
        [a + 1, b + 1],
        [whole, 1],
      ].filter(([x, y]) => {
        const k = `${x},${y}`;
        if (x < 0 || y < 0 || x + y === whole || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      const said = (x, y) => `${x} and ${y}`;
      return finalize({
        family: "kaddsub",
        spec: { kind: "apart", whole, a, b, offered: wrong.slice(0, 3) },
        stem: T(
          `${A} has ${cnt(whole, t)}. Some are big. Some are small.`,
          `${A} has ${cnt(whole, t)}. Some are big and some are small.`,
          `${A} has ${cnt(whole, t)}, and each one is either big or small.`,
        ),
        ask: T(
          `Which is a way to make ${whole}?`,
          `Which pair of numbers makes ${whole}?`,
          `Which pair of numbers could be the big ones and the small ones that make ${whole}?`,
        ),
        expr: null,
        answer: { value: said(a, b), text: said(a, b), kind: "text" },
        work: [`${a} + ${b} = ${whole}`, `So ${a} and ${b} is one way to make ${whole}.`],
        visual: picture
          ? {
              kind: "pictures",
              alt: `${whole} ${t.many}: some big and some small.`,
              rows: [{ items: [...Array(a).fill(`big-${tok}`), ...Array(b).fill(`small-${tok}`)] }],
              summary: "order",
            }
          : null,
        distractors: wrong
          .slice(0, 3)
          .map(([x, y]) => ({
            text: said(x, y),
            misconception:
              x + y > whole
                ? "parts-add-to-more-than-the-whole"
                : "parts-add-to-less-than-the-whole",
          })),
        hints: {
          conceptual: "Two parts together make the whole.",
          procedural: "Hold up the two numbers on your fingers. Count all the fingers.",
        },
        level,
      });
    }
    const c = rng.int(2, max);
    const a = mode === "separate" ? c : rng.int(1, c - 1);
    const b = mode === "separate" ? rng.int(1, c - 1) : c - a;
    const res = mode === "separate" ? a - b : a + b;
    const [vNow, vPast] = rng.pick(mode === "separate" ? SEP_VERB : JOIN_VERB);
    // "now" asks about joining AND separating stories, so the question word never tells the operation
    const ask =
      mode === "together"
        ? T(`How many ${t.many} do they have?`, `How many ${t.many} do ${A} and ${B} have?`, `How many ${t.many} do ${A} and ${B} have together?`)
        : T(`How many ${t.many} now?`, `How many ${t.many} does ${A} have now?`, `How many ${t.many} does ${A} have at the end?`);
    const stem =
      mode === "join"
        ? T(
            `${A} has ${cnt(a, t)}. ${A} ${vNow} ${b} ${vPast}.`,
            `${A} has ${cnt(a, t)}. Then ${A} ${vNow} ${b} ${vPast}.`,
            `${A} starts with ${cnt(a, t)}. Then ${A} ${vNow} ${b} ${vPast}.`,
          )
        : mode === "separate"
          ? T(
              `${A} has ${cnt(a, t)}. ${A} ${vNow} ${b}.`,
              `${A} has ${cnt(a, t)}. Then ${A} ${vNow} ${b} of them.`,
              `${A} starts with ${cnt(a, t)} and then ${vPast} ${b} of them.`,
            )
          : T(
              `${A} has ${cnt(a, t)}. ${B} has ${cnt(b, t)}.`,
              `${A} has ${cnt(a, t)} and ${B} has ${cnt(b, t)}.`,
              `${A} has ${cnt(a, t)}, and ${B} has ${cnt(b, t)}.`,
            );
    const rows =
      mode === "join"
        ? [row(a, tok, "first"), row(b, tok, "then")]
        : mode === "separate"
          ? [{ items: [...Array(a - b).fill(tok), ...Array(b).fill(`${tok}-out`)] }]
          : [row(a, tok, A), row(b, tok, B)];
    const op = mode === "separate" ? "−" : "+";
    return finalize({
      family: "kaddsub",
      spec: { kind: mode, a, b },
      stem,
      ask,
      expr: level === 3 && !picture ? `${a} ${op} ${b}` : null,
      answer: { value: String(res), text: String(res), kind: "int" },
      work:
        mode === "separate"
          ? [`Show ${a}. Take away ${b}.`, `${a} ${op} ${b} = ${res}`]
          : [`Show ${a}. Put ${b} more with them.`, `${a} ${op} ${b} = ${res}`],
      visual: picture
        ? {
            kind: "pictures",
            alt:
              mode === "separate"
                ? `${a} pictures. Some are crossed out.`
                : "Two rows of pictures.",
            rows,
            summary: "count",
          }
        : null,
      distractors: nums(
        res,
        mode === "separate"
          ? [
              { v: a + b, m: "added-instead-of-taking-away" },
              { v: b, m: "gave-the-number-taken-away" },
              { v: a, m: "gave-the-start-number" },
            ]
          : [
              { v: a, m: "gave-the-start-number" },
              { v: Math.abs(a - b), m: "took-away-instead-of-adding" },
              { v: res + 1, m: "counted-one-too-many" },
            ],
        { lo: 0, hi: 10 },
      ),
      hints: {
        conceptual:
          mode === "separate"
            ? "When some go away, there are fewer than before."
            : "When two groups go together, count them all.",
        procedural: "Show the story with counters or fingers. Then count what is there at the end.",
      },
      level,
    });
  },
  check(p, params) {
    const s = p.spec;
    const max = params.max ?? 10;
    const all =
      s.kind === "apart"
        ? [s.whole, s.a, s.b]
        : [s.a, s.b, s.kind === "separate" ? s.a - s.b : s.a + s.b];
    if (all.some((v) => v < 0 || v > max)) return `a number is outside 0..${max}`;
    if (p.level === 1 && all.some((v) => v > 5)) return "level 1 must stay within 5";
    if (s.kind === "apart" && s.offered.some(([x, y]) => x + y === s.whole))
      return "a wrong choice also makes the whole";
    return null;
  },
};

// ---------------------------------------------------------------------------------------------------------------- kshapes
// Name shapes in any orientation (K.G.A.2), flat and solid (K.G.A.3), count sides and corners (K.G.B.4).
const FLAT = ["circle", "square", "triangle", "rectangle", "hexagon"];
const SOLID = ["cube", "cone", "cylinder", "sphere"];
const PARTS = { triangle: 3, square: 4, rectangle: 4, hexagon: 6 };
FAMILIES.kshapes = {
  title: "Name and describe shapes",
  grades: [0],
  defaults: {},
  gen(rng, params, { level = 1 } = {}) {
    const mode =
      level === 1
        ? rng.pick(["name", "count"])
        : level === 2
          ? rng.pick(["name", "count", "solid"])
          : rng.pick(["name", "solid", "count", "solid"]);
    if (mode === "solid") {
      const name = rng.pick(SOLID);
      const flatTwin = { cube: "square", cone: "triangle", cylinder: "circle", sphere: "circle" }[
        name
      ];
      return finalize({
        family: "kshapes",
        spec: { mode: "solid", name },
        stem: T(
          "Look at the solid shape.",
          "Look at the solid shape in the picture.",
          "The picture shows a solid shape.",
        ),
        ask: T("What is it?", "What is the name of this solid shape?", "Which solid shape is it?"),
        expr: null,
        answer: { value: name, text: name, kind: "text" },
        work: [`It is solid, not flat. You could hold it.`, `It is a ${name}.`],
        visual: { kind: "solid", alt: "A solid shape. Name it.", name },
        distractors: texts(name, [
          { text: flatTwin, m: "named-the-flat-shape-of-one-face" },
          ...SOLID.filter((x) => x !== name).map((x) => ({
            text: x,
            m: "mixed-up-two-solid-shapes",
          })),
        ]),
        hints: {
          conceptual: "A solid shape is not flat. A flat shape is like a drawing on paper.",
          procedural: "Look at the faces. Is any face round? Does it have a point?",
        },
        level,
      });
    }
    const pool = mode === "count" ? Object.keys(PARTS) : FLAT;
    const shape = rng.pick(pool);
    const rot = level === 1 ? 0 : rng.pick(shape === "circle" ? [0] : [0, 30, 45, 90, 180]);
    if (mode === "count") {
      const asked = rng.pick(["sides", "corners"]);
      const n = PARTS[shape];
      return finalize({
        family: "kshapes",
        spec: { mode: "count", shape, asked, rot },
        stem: T(
          `Look at the ${shape}.`,
          `Look at the ${shape} in the picture.`,
          `The picture shows a ${shape}.`,
        ),
        ask: T(
          `How many ${asked}?`,
          `How many ${asked} does it have?`,
          `How many ${asked} does the ${shape} have?`,
        ),
        expr: null,
        answer: { value: String(n), text: String(n), kind: "int" },
        work: [
          `Touch each ${asked === "sides" ? "side" : "corner"} one time and count.`,
          `The ${shape} has ${n} ${asked}.`,
        ],
        visual: { kind: "shape", alt: `A ${shape}.`, name: shape, rot },
        distractors: nums(
          n,
          [
            { v: n + 1, m: "counted-one-twice" },
            { v: n - 1, m: "skipped-one" },
            { v: asked === "corners" ? 0 : 1, m: "did-not-know-the-word" },
          ],
          { lo: 0, hi: 8 },
        ),
        hints: {
          conceptual:
            asked === "sides" ? "A side is a straight edge." : "A corner is where two sides meet.",
          procedural:
            "Put your finger on one and count around until you are back where you started.",
        },
        level,
      });
    }
    const cands = FLAT.filter((x) => x !== shape && !(shape === "square" && x === "rectangle")).map(
      (x) => ({
        text: x,
        m:
          rot && (x === "square" || shape === "square")
            ? "thought-a-turned-shape-changes-its-name"
            : "mixed-up-two-shape-names",
      }),
    );
    if (shape === "square" || shape === "rectangle")
      cands.unshift({
        text: shape === "square" ? "diamond" : "square",
        m:
          shape === "square"
            ? "named-a-turned-square-a-diamond"
            : "called-every-four-sided-shape-a-square",
      });
    return finalize({
      family: "kshapes",
      spec: { mode: "name", shape, rot },
      stem: T(
        "Look at the shape.",
        "Look at the flat shape in the picture.",
        rot
          ? "The picture shows a flat shape that has been turned."
          : "The picture shows a flat shape.",
      ),
      ask: T("What is it?", "What is the name of this shape?", "Which shape is it?"),
      expr: null,
      answer: { value: shape, text: shape, kind: "text" },
      work: [
        rot ? "Turning a shape does not change its name." : "Look at the sides and corners.",
        `It is a ${shape}.`,
      ],
      visual: {
        kind: "shape",
        alt: rot ? "A flat shape, turned. Name it." : "A flat shape. Name it.",
        name: shape,
        rot,
      },
      distractors: texts(shape, cands),
      hints: {
        conceptual: "A shape keeps its name when it is turned or moved.",
        procedural: "Count the sides. Is any side curved?",
      },
      level,
    });
  },
};

// ---------------------------------------------------------------------------------------------------------------- kposition
// Position words (K.G.A.1): above, below, beside / next to, in front of, behind. "Beside" and "next to" mean the same, so they
// are never offered together.
const WHERE_BY_LEVEL = {
  1: ["above", "below"],
  2: ["above", "below", "next to", "beside"],
  3: ["above", "below", "next to", "beside", "in front of", "behind"],
};
const SAME = { "next to": "beside", beside: "next to" };
const OBJ = ["ball", "cat", "bird", "bear", "car", "star"];
FAMILIES.kposition = {
  title: "Position words",
  grades: [0],
  defaults: {},
  gen(rng, params, { level = 1 } = {}) {
    const words = WHERE_BY_LEVEL[level] || WHERE_BY_LEVEL[1];
    const where = rng.pick(words);
    const solidOnly = where === "in front of" || where === "behind";
    const ref = rng.pick(
      solidOnly
        ? ["box", "tree", "house"]
        : level === 3
          ? ["box", "tree", "house", "table"]
          : ["box", "table", "chair", "tree", "house"],
    );
    const objs = rng.sample(OBJ, level === 1 ? 1 : 2);
    const items = [
      { obj: objs[0], where, ...(SAME[where] ? { side: rng.pick(["left", "right"]) } : {}) },
    ];
    if (objs[1]) {
      const used = new Set([where, SAME[where]].filter(Boolean));
      const okSolid = ["box", "tree", "house"].includes(ref);
      const free = ["above", "below", "next to"]
        .filter((w) => !used.has(w))
        .concat(
          okSolid && level === 3 ? ["in front of", "behind"].filter((w) => !used.has(w)) : [],
        );
      const w2 = rng.pick(free);
      items.push({
        obj: objs[1],
        where: w2,
        ...(w2 === "next to" ? { side: rng.pick(["left", "right"]) } : {}),
      });
    }
    const askWhat = level === 3 && rng.chance(0.4);
    const visual = {
      kind: "position",
      alt: `A picture of a ${ref} with ${items.map((i) => `a ${i.obj}`).join(" and ")}.`,
      ref,
      items,
    };
    if (askWhat) {
      const target = items[0];
      return finalize({
        family: "kposition",
        spec: { mode: "what", ref, items, where: target.where },
        stem: T(
          `Look at the ${ref}.`,
          `Look at the picture of the ${ref}.`,
          `Look carefully at the picture of the ${ref}.`,
        ),
        ask: T(
          `What is ${target.where} the ${ref}?`,
          `What is ${target.where} the ${ref}? Say it.`,
          `Which thing is ${target.where} the ${ref}? Say it in a sentence.`,
        ),
        expr: null,
        answer: { value: target.obj, text: target.obj, kind: "text" },
        work: [
          `Find the ${ref}. Look ${target.where} it.`,
          `The ${target.obj} is ${target.where} the ${ref}.`,
        ],
        visual,
        distractors: texts(target.obj, [
          ...items.slice(1).map((i) => ({ text: i.obj, m: "looked-in-the-wrong-place" })),
          { text: ref, m: "named-the-reference-object" },
          ...OBJ.filter((o) => !objs.includes(o)).map((o) => ({
            text: o,
            m: "named-something-not-in-the-picture",
          })),
        ]),
        hints: {
          conceptual: `${cap(target.where)} tells where one thing is compared with another thing.`,
          procedural: `Put your finger on the ${ref}. Move your finger ${target.where === "above" ? "up" : target.where === "below" ? "down" : "to the place the word tells"}.`,
        },
        level,
      });
    }
    const target = items[0];
    // "next to" and "beside" mean the same, so at most one of them is offered
    const side = SAME[where] ? [] : [rng.pick(["next to", "beside"])];
    const wrong = ["above", "below", "in front of", "behind", ...side].filter((w) => w !== where);
    const opp = {
      above: "below",
      below: "above",
      "in front of": "behind",
      behind: "in front of",
      "next to": "above",
      beside: "below",
    }[where];
    return finalize({
      family: "kposition",
      spec: { mode: "where", ref, items, obj: target.obj },
      stem: T(
        `Look at the ${target.obj} and the ${ref}.`,
        `Look at the ${target.obj} and the ${ref} in the picture.`,
        `Look at where the ${target.obj} is in the picture.`,
      ),
      ask: T(
        `Where is the ${target.obj}?`,
        `Where is the ${target.obj}? Say it.`,
        `Where is the ${target.obj} compared with the ${ref}? Say a sentence.`,
      ),
      expr: null,
      answer: { value: where, text: where, kind: "text" },
      work: [
        `Find the ${ref}. Find the ${target.obj}.`,
        `The ${target.obj} is ${where} the ${ref}.`,
      ],
      visual,
      distractors: texts(where, [
        { text: opp, m: "mixed-up-opposite-position-words" },
        ...rng
          .shuffle(wrong)
          .map((w) => ({ text: w, m: "used-a-position-word-that-does-not-fit" })),
      ]),
      hints: {
        conceptual: "Position words tell where a thing is.",
        procedural: `Point to the ${ref} first. Then point to the ${target.obj}. Is it up, down or to the side?`,
      },
      level,
    });
  },
  check(p) {
    const s = p.spec;
    const keys = s.items.map((i) =>
      i.where === "beside" || i.where === "next to" ? `side-${i.side}` : i.where,
    );
    if (new Set(keys).size !== keys.length) return "two objects in one place";
    if (
      s.items.some(
        (i) =>
          (i.where === "in front of" || i.where === "behind") &&
          !["box", "tree", "house"].includes(s.ref),
      )
    )
      return "front or behind with a reference that hides nothing";
    return null;
  },
};

// ---------------------------------------------------------------------------------------------------------------- ksort
// Sort objects into categories, count each category and compare the counts (K.MD.B.3; counts stay at 10 or fewer).
const SORT_SHAPES = ["circle", "square", "triangle", "star"];
FAMILIES.ksort = {
  title: "Sort and count",
  grades: [0],
  defaults: {},
  gen(rng, params, { level = 1 } = {}) {
    const kinds = rng.sample(SORT_SHAPES, level === 1 ? 2 : level === 2 ? 3 : 3);
    const bySize = level === 3 && rng.chance(0.5);
    const counts = kinds.map(() => rng.int(1, level === 1 ? 5 : 6));
    let items = [];
    if (bySize) {
      const sh = kinds[0];
      const big = rng.int(1, 6);
      const small = rng.int(1, 6);
      items = rng.shuffle([...Array(big).fill(`big-${sh}`), ...Array(small).fill(`small-${sh}`)]);
    } else kinds.forEach((k, i) => items.push(...Array(counts[i]).fill(k)));
    if (!bySize) items = rng.shuffle(items);
    const cat = (tok) => (bySize ? tok.split("-")[0] : tok);
    const cats = [...new Set(items.map(cat))];
    const tally = Object.fromEntries(
      cats.map((c) => [c, items.filter((t) => cat(t) === c).length]),
    );
    const label = (c) => (bySize ? `${c} ones` : `${c}s`);
    const vals = Object.values(tally);
    const uniqueMost = vals.filter((v) => v === Math.max(...vals)).length === 1;
    const mode =
      level >= 2 && cats.length >= 2 && uniqueMost && rng.chance(0.45) ? "most" : "count";
    const rows =
      items.length > 12
        ? [
            { items: items.slice(0, Math.ceil(items.length / 2)) },
            { items: items.slice(Math.ceil(items.length / 2)) },
          ]
        : [{ items }];
    const visual = {
      kind: "pictures",
      alt: "A mix of shapes. Sort them, then count.",
      rows,
      summary: "order",
    };
    const sortBy = bySize ? "size" : "shape";
    if (mode === "most") {
      const best = cats.find((c) => tally[c] === Math.max(...vals));
      const ansText = label(best);
      return finalize({
        family: "ksort",
        spec: { mode: "most", items, by: sortBy },
        stem: T(
          `Sort the shapes by ${sortBy}.`,
          `Sort the shapes into groups by ${sortBy}.`,
          `Sort the shapes into groups by ${sortBy}, then count each group.`,
        ),
        ask: T(
          "Which group has the most?",
          "Which group has the most?",
          "Which group has the most shapes in it?",
        ),
        expr: null,
        answer: { value: ansText, text: ansText, kind: "text" },
        work: [
          `Count each group: ${cats.map((c) => `${tally[c]} ${label(c)}`).join(", ")}.`,
          `The ${ansText} group has the most.`,
        ],
        visual,
        distractors: texts(ansText, [
          ...cats
            .filter((c) => c !== best)
            .map((c) => ({ text: label(c), m: "did-not-count-every-group" })),
          { text: "They are all the same", m: "thought-the-groups-are-equal" },
          ...SORT_SHAPES.filter((s) => !cats.includes(s)).map((s) => ({
            text: `${s}s`,
            m: "named-a-group-that-is-not-there",
          })),
        ]),
        hints: {
          conceptual: "Sorting puts things that are alike in one group.",
          procedural:
            "Move or mark each shape into its group. Count each group. Compare the numbers.",
        },
        level,
      });
    }
    const which = rng.pick(cats);
    const n = tally[which];
    return finalize({
      family: "ksort",
      spec: { mode: "count", items, by: sortBy, which },
      stem: T(
        `Sort the shapes by ${sortBy}.`,
        `Sort the shapes into groups by ${sortBy}.`,
        `Sort the shapes into groups by ${sortBy}.`,
      ),
      ask: T(
        `How many ${label(which)}?`,
        `How many ${label(which)} are there?`,
        `How many shapes are in the ${label(which)} group?`,
      ),
      expr: null,
      answer: { value: String(n), text: String(n), kind: "int" },
      work: [
        `Find every ${bySize ? `${which} one` : which}. Mark each one as you count.`,
        `There are ${n} ${label(which)}.`,
      ],
      visual,
      distractors: nums(
        n,
        [
          { v: items.length, m: "counted-every-shape" },
          ...cats
            .filter((c) => c !== which)
            .map((c) => ({ v: tally[c], m: "counted-the-wrong-group" })),
          { v: n + 1, m: "counted-one-twice" },
        ],
        { lo: 0, hi: 20 },
      ),
      hints: {
        conceptual: "A group holds only the things that are alike.",
        procedural: "Touch each shape in the group one time and count.",
      },
      level,
    });
  },
  check(p) {
    const s = p.spec;
    if (s.items.length > 20) return "more than 20 shapes";
    return null;
  },
};

// ---------------------------------------------------------------------------------------------------------------- kmeasure
// Describe and compare a measurable attribute directly (K.MD.A.1, K.MD.A.2): longer/shorter, taller/shorter, heavier/lighter.
const WEIGHT_PAIRS = [
  ["rock", "leaf"],
  ["book", "pencil"],
  ["melon", "grape"],
  ["brick", "feather"],
  ["apple", "cherry"],
];
/** "the rock", but "Ana's rope" (a name already says which one). */
const the = (label) => (label.includes("'s") ? label : `the ${label}`);
const WORDS = {
  length: ["longer", "shorter", "the same length"],
  height: ["taller", "shorter", "the same height"],
  weight: ["heavier", "lighter", "the same weight"],
};
FAMILIES.kmeasure = {
  title: "Compare length, height and weight",
  grades: [0],
  defaults: {},
  gen(rng, params, { level = 1 } = {}) {
    const attr =
      level === 1 ? rng.pick(["length", "height"]) : rng.pick(["length", "height", "weight"]);
    const [A, B] = twoNames(rng);
    let a;
    let b;
    if (attr === "weight") {
      const [heavy, light] = rng.pick(WEIGHT_PAIRS);
      const heavyFirst = rng.chance(0.5);
      a = { label: heavyFirst ? heavy : light, size: heavyFirst ? 3 : 1 };
      b = { label: heavyFirst ? light : heavy, size: heavyFirst ? 1 : 3 };
    } else {
      const thing =
        attr === "length"
          ? rng.pick(["rope", "ribbon", "snake", "train"])
          : rng.pick(["tower", "plant", "stack"]);
      const s1 = rng.int(3, 9);
      let s2 = rng.int(3, 9);
      if (level < 3 || rng.chance(0.75)) while (s2 === s1) s2 = rng.int(3, 9);
      a = { label: `${A}'s ${thing}`, size: s1 };
      b = { label: `${B}'s ${thing}`, size: s2 };
    }
    const [more, less, same] = WORDS[attr];
    const ans = a.size === b.size ? same : a.size > b.size ? more : less;
    const otherAttr = attr === "weight" ? WORDS.length : WORDS.weight;
    const offer = [more, less, same].filter((w) => w !== ans);
    return finalize({
      family: "kmeasure",
      spec: { attr, a, b },
      stem: T(
        `Look at ${the(a.label)} and ${the(b.label)}.`,
        `Compare ${the(a.label)} and ${the(b.label)}.`,
        `Compare ${the(a.label)} with ${the(b.label)} in the picture.`,
      ),
      ask: T(
        `${cap(the(a.label))} is ___. Which word fits?`,
        `Which word tells how ${the(a.label)} compares with ${the(b.label)}?`,
        `Which word tells how ${the(a.label)} compares with ${the(b.label)}?`,
      ),
      expr: null,
      answer: { value: ans, text: ans, kind: "text" },
      work:
        attr === "weight"
          ? [
              "Look at the balance. Find the side that goes down.",
              `${cap(the(a.label))} is ${ans}${a.size === b.size ? " as" : " than"} ${the(b.label)}.`,
            ]
          : [
              `Line up the ends. Look at the other end.`,
              `${cap(the(a.label))} is ${ans}${a.size === b.size ? " as" : " than"} ${the(b.label)}.`,
            ],
      visual: {
        kind: "attribute",
        alt:
          attr === "weight"
            ? `A balance with ${the(a.label)} and ${the(b.label)}.`
            : `${cap(the(a.label))} and ${the(b.label)}, lined up.`,
        attr,
        items: [a, b],
      },
      distractors: texts(ans, [
        ...offer.map((w) => ({
          text: w,
          m: w === same ? "thought-they-are-the-same" : "compared-the-wrong-way",
        })),
        { text: otherAttr[0], m: "used-a-word-for-a-different-attribute" },
        { text: otherAttr[1], m: "used-a-word-for-a-different-attribute" },
      ]),
      hints: {
        conceptual:
          attr === "weight"
            ? "On a balance, the side that goes down holds more weight."
            : "To compare, the two things must start at the same place.",
        procedural:
          attr === "weight"
            ? "Find the side that is lower."
            : "Look at the end that sticks out farther.",
      },
      level,
    });
  },
};

// ---------------------------------------------------------------------------------------------------------------- kpattern
// Repeating patterns: say what comes next, find what is missing, and name the part that repeats (CCSS-M Mathematical Practice 7,
// look for and make use of structure; repeating patterns are not a Kindergarten content standard).
const UNITS = {
  1: [["A", "B"]],
  2: [
    ["A", "B"],
    ["A", "A", "B"],
    ["A", "B", "B"],
    ["A", "B", "C"],
  ],
  3: [
    ["A", "A", "B"],
    ["A", "B", "B"],
    ["A", "B", "C"],
    ["A", "B", "B", "A"],
  ],
};
FAMILIES.kpattern = {
  title: "Repeating patterns",
  grades: [0],
  defaults: {},
  gen(rng, params, { level = 1 } = {}) {
    const form = rng.pick(UNITS[level] || UNITS[1]);
    const letters = [...new Set(form)];
    const shapes = rng.sample(["circle", "square", "triangle", "star", "heart"], letters.length);
    const unit = form.map((L) => shapes[letters.indexOf(L)]);
    const mode =
      level === 1
        ? "next"
        : level === 2
          ? rng.pick(["next", "missing"])
          : rng.pick(["next", "missing", "unit"]);
    const len = unit.length * (unit.length >= 3 ? 2 : 3);
    const seq = Array.from({ length: len }, (_, i) => unit[i % unit.length]);
    const others = ["circle", "square", "triangle", "star", "heart"].filter(
      (s) => !shapes.includes(s),
    );
    if (mode === "unit") {
      const ansText = unit.join(", ");
      const cands = [
        { text: unit.slice(0, unit.length - 1).join(", "), m: "stopped-before-the-unit-ends" },
        { text: [...unit, unit[0]].join(", "), m: "took-one-too-many" },
        { text: unit.slice().reverse().join(", "), m: "read-the-pattern-backwards" },
        { text: seq.slice(1, unit.length + 1).join(", "), m: "started-in-the-wrong-place" },
      ];
      return finalize({
        family: "kpattern",
        spec: { mode: "unit", seq },
        stem: T(
          "Look at the pattern.",
          "Look at the pattern. Some shapes repeat.",
          "Look at the pattern of shapes. A part of it repeats again and again.",
        ),
        ask: T(
          "What part repeats?",
          "What is the part that repeats?",
          "Which group of shapes is the part that repeats?",
        ),
        expr: null,
        answer: { value: ansText, text: ansText, kind: "text" },
        work: [
          "Say the pattern out loud.",
          `It says ${ansText}, then ${ansText} again.`,
          `The part that repeats is ${ansText}.`,
        ],
        visual: {
          kind: "pictures",
          alt: "A row of shapes that makes a pattern.",
          rows: [{ items: seq }],
          summary: "order",
        },
        distractors: texts(ansText, cands),
        hints: {
          conceptual: "A repeating pattern has a part that comes again and again.",
          procedural: "Say the shapes out loud. Stop when you hear the first shape again.",
        },
        level,
      });
    }
    const blank = mode === "next" ? len : rng.int(unit.length, len - 1);
    const shown = mode === "next" ? [...seq, "?"] : seq.map((t, i) => (i === blank ? "?" : t));
    const ans = unit[blank % unit.length];
    const before = shown[blank - 1];
    return finalize({
      family: "kpattern",
      spec: { mode, unit, len, blank },
      stem: T(
        "Look at the pattern.",
        "Look at the pattern of shapes.",
        "Look at the repeating pattern of shapes.",
      ),
      ask:
        mode === "next"
          ? T(
              "What comes next?",
              "What shape comes next?",
              "Which shape comes next in the pattern?",
            )
          : T(
              "What is missing?",
              "What shape is missing?",
              "Which shape belongs in the empty box?",
            ),
      expr: null,
      answer: { value: ans, text: ans, kind: "text" },
      work: [
        "Say the pattern out loud.",
        `The part that repeats is ${unit.join(", ")}.`,
        `So the shape in the box is a ${ans}.`,
      ],
      visual: {
        kind: "pictures",
        alt: "A row of shapes that makes a pattern, with an empty box.",
        rows: [{ items: shown }],
        summary: "order",
      },
      distractors: texts(ans, [
        { text: before, m: "repeated-the-shape-before" },
        ...shapes
          .filter((s) => s !== ans)
          .map((s) => ({ text: s, m: "lost-the-place-in-the-pattern" })),
        ...others.map((s) => ({ text: s, m: "picked-a-shape-not-in-the-pattern" })),
      ]),
      hints: {
        conceptual: "A repeating pattern has a part that comes again and again.",
        procedural: "Say the shapes out loud from the beginning. Keep going to the box.",
      },
      level,
    });
  },
};
