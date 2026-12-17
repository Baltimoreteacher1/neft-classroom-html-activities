// An independent reading of every Zero Point problem. It never looks at how a generator built its item: it parses
// the English sentence a student sees (and the drawn model, when the question is about the picture) and states
// what must be true of the printed answer key. tools/unit-7-museum.test.mjs judges those statements with exact
// fractions; tools/verify-unit-7-museum-sympy.mjs hands the same statements to SymPy.
import { text } from "../../curriculum/unit-7-museum/src/i18n/i18n.mjs";

const N = String.raw`−?\d+(?: \d+\/\d+|\/\d+|\.\d+)?`;
const P = String.raw`\((${N}), (${N})\)`;
const all = (s, re) => [...s.matchAll(new RegExp(re, "g"))];

/** "−1 3/4" as a plain expression: -(1+3/4). */
export function expr(s) {
  const neg = s.startsWith("−");
  const [whole, part] = s.replace("−", "").split(" ");
  return `${neg ? "-" : ""}(${part ? `${whole}+${part}` : whole})`;
}
const raw = ([n, d]) => `(${n}/${d})`;
const st = (a, op, b, truth = true) => ({ a, op, b, truth });
const eq = (a, b, truth = true) => st(a, "==", b, truth);
const nums = (s) => all(s, N).map((x) => expr(x[0]));
const points = (s) => all(s, P).map((x) => [expr(x[1]), expr(x[2])]);
const eqPt = (p, answer) => [eq(p[0], raw(answer[0])), eq(p[1], raw(answer[1]))];
const dist = (p, q) => `(Abs(${p[0]}-${q[0]})+Abs(${p[1]}-${q[1]}))`; // the points share one coordinate
const DIR = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };
const corners = (item) => item.show.polys[0].pts.map((p) => p.map(raw));
const boxOf = (p) => [dist(p[0], p[1]), dist(p[1], p[2])];
/** Judge each option; `right(optionText)` gives statements that hold only for a correct option. */
const options = (item, right) =>
  item.options.flatMap((o) => {
    const list = right(text(o.text, "en"));
    return [{ every: list, truth: o.id === item.answer }];
  });
const compareText = (s) => {
  const hit = s.match(/^(\|?)([^|<>=]+?)\1 ([<>=]) (\|?)([^|<>=]+?)\4$/);
  const side = (bar, x) => (bar ? `Abs(${expr(x)})` : expr(x));
  return st(side(hit[1], hit[2]), hit[3] === "=" ? "==" : hit[3], side(hit[4], hit[5]));
};
const quadrant = (p, label) => {
  if (/x-axis/.test(label)) return [eq(p[1], "0"), st(p[0], "!=", "0")];
  if (/y-axis/.test(label)) return [eq(p[0], "0"), st(p[1], "!=", "0")];
  if (/origin/.test(label)) return [eq(p[0], "0"), eq(p[1], "0")];
  const q = label.match(/Quadrant (IV|III|II|I)$/)[1];
  return [
    st(p[0], q === "I" || q === "IV" ? ">" : "<", "0"),
    st(p[1], q === "I" || q === "II" ? ">" : "<", "0"),
  ];
};
const signedStory = (s) => {
  const n = s.match(/\$?(\d+)(?:°C| meters| yards|[?. ]|$)/)[1];
  return /below|withdrawal|loss/.test(s) ? `-(${n})` : `(${n})`;
};
const reflect = (p, axis) => (axis === "x" ? [p[0], `-(${p[1]})`] : [`-(${p[0]})`, p[1]]);
const axisIn = (s) => s.match(/across the ([xy])-axis/)[1];
const flag = (truth) => eq("1", truth ? "1" : "2");

function claim(s) {
  const n = nums(s);
  let hit;
  if (/^The opposite of 0 is 0/.test(s)) return flag(true);
  if (/^The opposite of the opposite of/.test(s)) return st(n[0], ">", "0");
  if (/^The opposite of/.test(s)) return eq(`-(${n[0]})`, n[1]);
  if (/is an integer/.test(s)) return flag(!/[./]\d/.test(s));
  if (/negative side of 0/.test(s)) return st(n[0], "<", "0");
  if (/^Any negative number is less/.test(s)) return flag(true);
  if (/^The negative number that is farther/.test(s)) return flag(false);
  if (/^The origin is the point \(0, 0\)/.test(s)) return flag(true);
  if (/first number tells how far to move up or down/.test(s)) return flag(false);
  if (/is left of the y-axis/.test(s)) return st(points(s)[0][0], "<", "0");
  if (/is above the x-axis/.test(s)) return st(points(s)[0][1], ">", "0");
  if (/name the same point/.test(s)) {
    const [p, q] = points(s);
    return { every: [eq(p[0], q[0]), eq(p[1], q[1])], truth: true };
  }
  if (/is between/.test(s))
    return { every: [st(n[1], "<", n[0]), st(n[0], "<", n[2])], truth: true };
  if (/same distance from the mirror line/.test(s)) return flag(true);
  if (/trades the x-coordinate/.test(s)) return flag(false);
  if (/across the x-axis always changes the x-coordinate/.test(s)) return flag(false);
  if ((hit = s.match(/across the ([xy])-axis gives/))) {
    const [p, q] = points(s);
    const r = reflect(p, hit[1]);
    return { every: [eq(r[0], q[0]), eq(r[1], q[1])], truth: true };
  }
  return compareText(s);
}
const claims = (item) =>
  item.cards.map((c) => {
    const j = claim(text(c.text, "en"));
    return { every: j.every ?? [j], truth: c.truth };
  });
const ordered = (item, up) => {
  const list = item.answer.map(raw);
  const sortKey = (a) => a[0] / a[1];
  if (
    [...item.cards.map((c) => c.q)].sort((a, b) => sortKey(a) - sortKey(b)).join() !==
    [...item.answer].sort((a, b) => sortKey(a) - sortKey(b)).join()
  )
    throw new Error("the answer does not use the cards");
  return list.slice(1).map((b, i) => st(list[i], up ? "<" : ">", b));
};
const number = (f) => (item, s) => [eq(f(s, item), raw(item.answer))];
const plotText = (item, s) => eqPt(points(s)[0], item.answer);
const picture = (item) =>
  eqPt(item.show.points.find((p) => p.kind === "target").p.map(raw), item.answer);
const moveBy = (item, s) => {
  const out = ["(0)", "(0)"];
  for (const [, n, , d] of all(s, String.raw`(${N})( units)? (left|right|up|down|above|below)\b`)) {
    const [dx, dy] = DIR[{ above: "up", below: "down" }[d] ?? d];
    if (dx) out[0] = `${dx}*${expr(n)}`;
    else out[1] = `${dy}*${expr(n)}`;
  }
  return eqPt(out, item.answer);
};

const READ = {
  "7-1/context": number(signedStory),
  "7-1/place": number(signedStory),
  "7-1/opposite": number((s) => `-(${nums(s)[0]})`),
  "7-1/chain": number((s) =>
    /three times/.test(s) ? `-(-(-(${nums(s)[0]})))` : `-(-(${nums(s)[0]}))`,
  ),
  "7-1/claims": claims,
  "7-1/zero": (item) => [flag(/\.a$/.test(item.options.find((o) => o.id === item.answer).text.k))],
  "7-1/error": number((s) => (/opposite/.test(s) ? `-(${nums(s)[0]})` : signedStory(s))),
  "7-2/place": number((s) => nums(s)[0]),
  "7-2/read": number((_, item) => raw(item.show.marks.find((x) => x.kind === "target").v)),
  "7-2/between": (item, s) =>
    options(item, (o) => [st(nums(o)[0], "<", nums(s)[0]), st(nums(s)[0], "<", nums(o)[1])]),
  "7-2/equal": (item, s) => options(item, (o) => [eq(nums(o)[0], nums(s)[0])]),
  "7-2/opposite": number((s) => `-(${nums(s)[0]})`),
  "7-2/error": number((s) => nums(s)[0]),
  "7-3/value": number((s) => `Abs(${nums(s)[0]})`),
  "7-3/error": number((s) => `Abs(${nums(s)[0]})`),
  "7-3/both": (item, s) =>
    options(item, (o) =>
      /^both/.test(o)
        ? [
            eq(`Abs(${nums(o)[0]})`, nums(s)[0]),
            eq(`Abs(${nums(o)[1]})`, nums(s)[0]),
            st(nums(o)[0], "!=", nums(o)[1]),
          ]
        : [flag(false)],
    ),
  "7-3/farther": (item, s) =>
    options(item, (o) => {
      const [a, b] = nums(s).slice(1); // "farther from 0: a or b"
      if (/same/.test(o)) return [eq(`Abs(${a})`, `Abs(${b})`)];
      const me = nums(o)[0];
      return [{ some: [a, b].map((other) => st(`Abs(${me})`, ">", `Abs(${other})`)) }];
    }),
  "7-3/debt": (item, s) =>
    options(item, (o) => {
      const who = all(s, String.raw`([A-Z][a-z]+)'s balance is (${N})`).map((x) => [
        x[1],
        expr(x[2]),
      ]);
      const me = who.find(([n]) => n === o);
      if (!me) return [eq(who[0][1], who[1][1])];
      const other = who.find(([n]) => n !== o);
      return [
        /owes more/.test(s)
          ? st(`Abs(${me[1]})`, ">", `Abs(${other[1]})`)
          : st(me[1], ">", other[1]),
      ];
    }),
  "7-3/place": (item, s) => [
    eq(`Abs${raw(item.answer)}`, nums(s)[0]),
    st(raw(item.answer), /less than 0/.test(s) ? "<" : ">", "0"),
  ],
  "7-3/total": number((s) => `Abs(${nums(s)[0]})+Abs(${nums(s)[1]})`),
  "7-3/claims": claims,
  "7-4/symbol": (item) =>
    options(item, (o) => [st(raw(item.pair[0].q), o === "=" ? "==" : o, raw(item.pair[1].q))]),
  "7-4/order": (item, s) => ordered(item, /least to greatest/.test(s)),
  "7-4/error": (item, s) => ordered(item, /least to greatest/.test(s)),
  "7-4/context": (item, s) => {
    const [a, b] = nums(s);
    return options(item, (o) => {
      const c = compareText(o);
      const says =
        (c.op === "<" && c.a === a && c.b === b) || (c.op === ">" && c.a === b && c.b === a);
      return [flag(says), c];
    });
  },
  "7-4/extreme": (item, s) =>
    options(item, (o) =>
      item.options
        .map((x) => nums(text(x.text, "en"))[0])
        .filter((x) => x !== nums(o)[0])
        .map((x) => st(nums(o)[0], /coldest/.test(s) ? "<" : ">", x)),
    ),
  "7-4/claims": claims,
  "7-5/plot": plotText,
  "7-5/star": plotText,
  "7-5/error": plotText,
  "7-5/name": picture,
  "7-5/walk": moveBy,
  "7-5/claims": claims,
  "7-5/quadrant": (item, s) => options(item, (o) => quadrant(points(s)[0], o)),
  "7-6/across": number((s) => dist(...points(s))),
  "7-6/same": number((s) => dist(...points(s))),
  "7-6/error": number((s) => dist(...points(s))),
  "7-6/expression": (item, s) =>
    options(item, (o) => [
      flag(!/without/.test(o)),
      eq(
        o
          .replace(/, without.*/, "")
          .replace(/\|([^|]+)\|/g, (_, x) => `Abs(${expr(x)})`)
          .replace(/ − /g, " - ")
          .replace(/−/g, "-"),
        dist(...points(s)),
      ),
    ]),
  "7-6/find": (item, s) => {
    const [, n, d] = s.match(new RegExp(String.raw`travels (${N}) units (left|right|up|down)`));
    const p = points(s)[0];
    return eqPt(
      p.map((c, i) => `${c}+${DIR[d][i]}*${expr(n)}`),
      item.answer,
    );
  },
  "7-6/route": number((s) => {
    const [a, b, c] = points(s);
    return `${dist(a, b)}+${dist(b, c)}`;
  }),
  "7-6/compare": (item, s) => {
    const [a, b, c, d] = points(s);
    return options(item, (o) => [
      st(dist(a, b), /Pair 1/.test(o) ? ">" : /Pair 2/.test(o) ? "<" : "==", dist(c, d)),
    ]);
  },
  "7-7/vertex": (item, s) => {
    const [a, b, c] = points(s);
    return eqPt([`${a[0]}+${c[0]}-${b[0]}`, `${a[1]}+${c[1]}-${b[1]}`], item.answer);
  },
  "7-7/side": number((s) => dist(...points(s))),
  "7-7/perimeter": number((s) => {
    const [w, h] = boxOf(points(s));
    return `2*(${w}+${h})`;
  }),
  "7-7/area": number((s) => boxOf(points(s)).join("*")),
  "7-7/error": number((_, item) => boxOf(corners(item)).join("*")),
  "7-7/scale": number((s, item) => {
    const [w, h] = boxOf(corners(item));
    return `2*(${w}+${h})*${s.match(/each unit is (\d+) meters/)[1]}`;
  }),
  "7-7/composite": number((_, item) => {
    const p = corners(item);
    return `Abs(${p
      .map((a, i) => {
        const b = p[(i + 1) % p.length];
        return `(${a[0]}*${b[1]}-${b[0]}*${a[1]})`;
      })
      .join("+")})/2`;
  }),
  "7-7/design": (item, s) => {
    const p = item.sample.map((x) => x.map(raw));
    const where = s.match(/Quadrant (?:IV|III|II|I)/)[0];
    return [
      eq(boxOf(p).join("*"), s.match(/area of (\d+)/)[1]),
      ...p.flatMap((x) => quadrant(x, where)),
    ];
  },
  "7-8/plot": plotText,
  "7-8/error": plotText,
  "7-8/name": picture,
  "7-8/clue": moveBy,
  "7-8/quadrant": (item, s) => options(item, (o) => quadrant(points(s)[0], o)),
  "7-8/axis": (item, s) => options(item, (o) => quadrant(points(s)[0], o)),
  "7-8/signs": (item, s) => options(item, (o) => quadrant(points(o)[0], s.replace("?", ""))),
  "7-9/pair": (item, s) => eqPt(reflect(points(s)[0], axisIn(s)), item.answer),
  "7-9/plot": (item, s) => eqPt(reflect(points(s)[0], axisIn(s)), item.answer),
  "7-9/error": (item, s) => eqPt(reflect(points(s)[0], axisIn(s)), item.answer),
  "7-9/onaxis": (item, s) => eqPt(reflect(points(s)[0], axisIn(s)), item.answer),
  "7-9/double": (item, s) => {
    const [a, b] = all(s, "across the ([xy])-axis").map((x) => x[1]);
    return eqPt(reflect(reflect(points(s)[0], a), b), item.answer);
  },
  "7-9/which": (item, s) => {
    const [p, q] = points(s);
    return options(item, (o) => {
      const r = /both/.test(o) ? reflect(reflect(p, "x"), "y") : reflect(p, axisIn(o));
      return [eq(r[0], q[0]), eq(r[1], q[1])];
    });
  },
  "7-9/claims": claims,
};

/** Statements about one item: { a, op, b, truth }, or { every: [...], truth } for "all of these hold, or not". */
export function derive(item) {
  const read = READ[`${item.lesson}/${item.gen}`];
  if (!read) throw new Error(`no independent reading for ${item.lesson}/${item.gen}`);
  return read(item, text(item.prompt, "en"));
}
export const covered = Object.keys(READ);
