/** Verified grade 6 checks for Axiom Legends. Answers are exact rationals. */

export function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

export function parseRational(raw) {
  let s = String(raw ?? "")
    .trim()
    .replace(",", ".");
  if (!s) return null;
  let sign = 1;
  if (s.startsWith("-")) {
    sign = -1;
    s = s.slice(1).trim();
  } else if (s.startsWith("+")) s = s.slice(1).trim();
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const den = Number(mixed[3]);
    if (!den) return null;
    return { num: sign * (Number(mixed[1]) * den + Number(mixed[2])), den };
  }
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const den = Number(frac[2]);
    if (!den) return null;
    return { num: sign * Number(frac[1]), den };
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  if (!s.includes(".")) return { num: sign * Number(s), den: 1 };
  const [whole, fracPart] = s.split(".");
  const den = 10 ** fracPart.length;
  return { num: sign * (Number(whole) * den + Number(fracPart)), den };
}

export function sameRational(raw, num, den) {
  const got = parseRational(raw);
  if (!got || !den) return false;
  return got.num * den === num * got.den;
}

export function formatExact(num, den) {
  if (!den) return "";
  const g = gcd(num, den);
  let n = num / g;
  let d = den / g;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (d === 1) return String(n);
  let scale = d;
  let digits = 0;
  while (scale % 2 === 0) {
    scale /= 2;
    digits++;
  }
  while (scale % 5 === 0) {
    scale /= 5;
    digits++;
  }
  if (scale === 1) {
    const text = (n / d).toFixed(Math.min(digits, 8));
    return text.replace(/\.?0+$/, (m) => (m.startsWith(".") ? "" : m));
  }
  return `${n}/${d}`;
}

const CHOICE = new Map(
  [
    ["yes", "yes"],
    ["sí", "yes"],
    ["si", "yes"],
    ["no", "no"],
    ["varies", "varies"],
    ["varia", "varies"],
    ["varía", "varies"],
    ["single", "single"],
    ["una", "single"],
    ["median", "median"],
    ["mediana", "median"],
    ["mean", "mean"],
    ["media", "mean"],
    ["distance", "distance"],
    ["distancia", "distance"],
    ["time", "time"],
    ["tiempo", "time"],
    ["cubic", "cubic"],
    ["cubicas", "cubic"],
    ["cúbicas", "cubic"],
    [">=", ">="],
    ["≥", ">="],
    ["<=", "<="],
    ["≤", "<="],
    [">", ">"],
    ["<", "<"],
  ].map(([k, v]) => [k, v]),
);

export function canon(raw) {
  const t = String(raw ?? "")
    .trim()
    .toLowerCase();
  return CHOICE.get(t) || t;
}

export const STAT_BANK = [
  {
    id: "bus",
    stat: true,
    en: "How many minutes do sixth graders at this school ride the bus?",
    es: "¿Cuántos minutos viajan en autobús los estudiantes de sexto de esta escuela?",
  },
  {
    id: "books",
    stat: true,
    en: "How many books did students in our class read last month?",
    es: "¿Cuántos libros leyeron el mes pasado los estudiantes de nuestra clase?",
  },
  {
    id: "foot",
    stat: false,
    en: "How many inches are in one foot?",
    es: "¿Cuántas pulgadas hay en un pie?",
  },
  {
    id: "sides",
    stat: false,
    en: "How many sides does one hexagon have?",
    es: "¿Cuántos lados tiene un hexágono?",
  },
  {
    id: "sleep",
    stat: true,
    en: "How many hours of sleep did students in our class get last night?",
    es: "¿Cuántas horas durmieron anoche los estudiantes de nuestra clase?",
  },
  {
    id: "dozen",
    stat: false,
    en: "How many eggs are in one dozen?",
    es: "¿Cuántos huevos hay en una docena?",
  },
];

export const SYMMETRY = { square: 4, rectangle: 2, equilateral: 3, isosceles: 1 };

export function inequalityFromPhrase(phrase) {
  if (phrase === "at least") return ">=";
  if (phrase === "at most") return "<=";
  if (phrase === "fewer than") return "<";
  if (phrase === "more than") return ">";
  throw new Error(`unknown phrase ${phrase}`);
}

export function isSolution(op, boundary, test) {
  if (op === ">=") return test >= boundary;
  if (op === "<=") return test <= boundary;
  if (op === ">") return test > boundary;
  if (op === "<") return test < boundary;
  return false;
}

export function quadrantOf(x, y) {
  if (x > 0 && y > 0) return 1;
  if (x < 0 && y > 0) return 2;
  if (x < 0 && y < 0) return 3;
  if (x > 0 && y < 0) return 4;
  return 0;
}

function rat(num, den = 1) {
  const g = gcd(num, den);
  return { valueNum: num / g, valueDen: den / g };
}

function medianOf(values) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  if (s.length % 2) return s[mid];
  return (s[mid - 1] + s[mid]) / 2;
}

function meanOf(values) {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function expectedFromShown(kind, shown) {
  switch (kind) {
    case "ratio":
      return { leftNum: shown.left, leftDen: 1, rightNum: shown.right, rightDen: 1 };
    case "unitRate":
      return rat(shown.total, shown.count);
    case "equivalent":
      return rat(shown.right * shown.k, 1);
    case "graphRatio":
      return rat((shown.right * shown.x) / shown.left, 1);
    case "betterRate":
      return rat(Math.min(shown.aTotal / shown.aCount, shown.bTotal / shown.bCount), 1);
    case "convert":
      return shown.op === "mul"
        ? rat(shown.amount * shown.factor, 1)
        : rat(shown.amount / shown.factor, 1);
    case "rateScale":
      return rat((shown.total / shown.count) * shown.want, 1);
    case "percent":
      return rat((shown.part * 100) / shown.whole, 1);
    case "estimate":
      return rat((shown.friendlyPercent * shown.friendlyWhole) / 100, 1);
    case "discount":
      return rat((shown.price * (100 - shown.percent)) / 100, 1);
    case "wholeFromPercent":
      return rat((shown.part * 100) / shown.percent, 1);
    case "areaParallelogram":
      return rat(shown.base * shown.height, 1);
    case "areaTriangle":
      return rat((shown.base * shown.height) / 2, 1);
    case "areaTrapezoid":
      return rat(((shown.base1 + shown.base2) * shown.height) / 2, 1);
    case "areaComposite":
      return rat(shown.rectW * shown.rectH + (shown.triB * shown.triH) / 2, 1);
    case "volume":
    case "volumeUnit": {
      const cubes = shown.half ? (shown.l * shown.w * shown.h) / 2 : shown.l * shown.w * shown.h;
      const out = rat(cubes, 1);
      if (kind === "volumeUnit") out.unit = "cubic";
      return out;
    }
    case "netSum":
      return rat(
        shown.faces.reduce((a, b) => a + b, 0),
        1,
      );
    case "surfacePrism":
      return rat(2 * (shown.l * shown.w + shown.l * shown.h + shown.w * shown.h), 1);
    case "surfacePyramid":
      return rat(shown.base + shown.sides * shown.triangle, 1);
    case "polygonArea":
      return rat(shown.triangles * shown.one, 1);
    case "fracDivide":
      return rat(shown.num * shown.dden, shown.den * shown.dnum);
    case "exponent":
      return rat(shown.base ** shown.exp, 1);
    case "orderOps":
      if (shown.template === "addPow") return rat(shown.a + shown.b ** shown.c, 1);
      if (shown.template === "powSum") return rat((shown.a + shown.b) ** shown.c, 1);
      return rat(shown.a * shown.b + shown.c, 1);
    case "evaluate":
      return rat(shown.coef * shown.x + shown.constant, 1);
    case "likeTerms":
      return {
        coefNum: shown.a + shown.b,
        coefDen: 1,
        constantNum: shown.c + shown.d,
        constantDen: 1,
      };
    case "gcf":
      return rat(gcd(shown.a, shown.b), 1);
    case "lcm":
      return rat(lcm(shown.a, shown.b), 1);
    case "primeFactors":
      return { factors: [...shown.factors].sort((a, b) => a - b).join("*") };
    case "distributive":
      return {
        firstNum: shown.a * shown.b,
        firstDen: 1,
        secondNum: shown.a * shown.c,
        secondDen: 1,
        totalNum: shown.a * (shown.b + shown.c),
        totalDen: 1,
      };
    case "opposite":
      return rat(-shown.n, 1);
    case "rationalPoint":
      return rat(shown.num, shown.den);
    case "absolute":
      return rat(Math.abs(shown.n), 1);
    case "greater":
      return rat(Math.max(shown.a, shown.b), 1);
    case "coordinate":
      return { xNum: shown.x, xDen: 1, yNum: shown.y, yDen: 1 };
    case "distance":
      return rat(Math.abs(shown.x1 - shown.x2) + Math.abs(shown.y1 - shown.y2), 1);
    case "gridArea":
      return rat(Math.abs(shown.x2 - shown.x1) * Math.abs(shown.y2 - shown.y1), 1);
    case "reflect":
      return shown.axis === "x"
        ? { xNum: shown.x, xDen: 1, yNum: -shown.y, yDen: 1 }
        : { xNum: -shown.x, xDen: 1, yNum: shown.y, yDen: 1 };
    case "equation":
      if (shown.op === "add") return rat(shown.result - shown.a, 1);
      if (shown.op === "sub") return rat(shown.result + shown.a, 1);
      if (shown.op === "mul") return rat(shown.result / shown.a, 1);
      return rat(shown.result * shown.a, 1);
    case "writeIneq":
      return { op: inequalityFromPhrase(shown.phrase), nNum: shown.n, nDen: 1 };
    case "testIneq":
      return { choice: isSolution(shown.op, shown.boundary, shown.test) ? "yes" : "no" };
    case "solveIneq":
      return shown.scale
        ? { op: shown.op, nNum: shown.b / shown.a, nDen: 1 }
        : { op: shown.op, nNum: shown.b - shown.a, nDen: 1 };
    case "storyIneq":
      return { op: "<=", nNum: shown.cap - shown.have, nDen: 1 };
    case "dependent":
      return { ...rat(shown.rate * shown.time, 1), choice: "distance" };
    case "tableNext":
      return rat(shown.k * shown.askX, 1);
    case "constantK":
      return rat(shown.y / shown.x, 1);
    case "substitute":
      return rat(shown.m * shown.x + shown.b, 1);
    case "statQuestion":
      return { choice: shown.stat ? "varies" : "single" };
    case "histogram":
      return rat(shown.bins[shown.ask].freq, 1);
    case "median":
      return rat(medianOf(shown.values), 1);
    case "readSummary":
      return rat(shown[shown.ask], 1);
    case "rangeIqr":
      return rat(shown.which === "range" ? shown.greatest - shown.least : shown.q3 - shown.q1, 1);
    case "mean":
      return rat(meanOf(shown.values), 1);
    case "mad": {
      const mean = meanOf(shown.values);
      const total = shown.values.reduce((sum, n) => sum + Math.abs(n - mean), 0);
      return rat(total / shown.values.length, 1);
    }
    case "centerChoice":
      return { ...rat(medianOf(shown.values), 1), choice: "median" };
    case "decimalAdd":
      return shown.op === "sub"
        ? rat(shown.a - shown.b, shown.scale)
        : rat(shown.a + shown.b, shown.scale);
    case "decimalMultiply":
      return rat(shown.aNum * shown.bNum, shown.aDen * shown.bDen);
    case "wholeDivide":
      return rat(shown.dividend / shown.divisor, 1);
    case "decimalDivide":
      return rat(shown.aNum * shown.bDen, shown.aDen * shown.bNum);
    case "extraInfo":
      return rat(shown.groups * shown.each, 1);
    case "quotient":
      return rat(shown.total / shown.each, 1);
    case "tape":
      return rat((shown.total / shown.parts) * shown.shaded, 1);
    case "pattern": {
      const step = shown.terms[1] - shown.terms[0];
      return rat(shown.terms[shown.terms.length - 1] + step, 1);
    }
    case "sharedValue":
      return rat(shown.a * shown.b, 1);
    case "symmetry":
      return rat(SYMMETRY[shown.shape], 1);
    case "hanoi":
      return rat(2 ** shown.disks - 1, 1);
    case "gears":
      return rat(shown.teethLarge / shown.teethSmall, 1);
    case "combo":
      return rat((shown.marked * shown.rareParts) / (shown.rareParts + shown.commonParts), 1);
    case "finale":
      return finaleExpected(shown);
    default:
      throw new Error(`unknown kind ${kind}`);
  }
}

function finaleExpected(shown) {
  if (shown.unit === 1) {
    const step = shown.terms[1] - shown.terms[0];
    return {
      nextNum: shown.terms[shown.terms.length - 1] + step,
      nextDen: 1,
      volumeNum: shown.l * shown.w * shown.h,
      volumeDen: 1,
    };
  }
  if (shown.unit === 2) {
    return {
      medianNum: medianOf(shown.values),
      medianDen: 1,
      rangeNum: Math.max(...shown.values) - Math.min(...shown.values),
      rangeDen: 1,
    };
  }
  if (shown.unit === 3) return rat((shown.total / shown.count) * shown.want - shown.have, 1);
  if (shown.unit === 4) {
    const sale = (shown.price * (100 - shown.percent)) / 100;
    return { saleNum: sale, saleDen: 1, countNum: Math.floor(shown.budget / sale), countDen: 1 };
  }
  if (shown.unit === 5) {
    return {
      areaNum: (shown.base * shown.height) / 2,
      areaDen: 1,
      volumeNum: shown.l * shown.w * shown.h,
      volumeDen: 1,
    };
  }
  if (shown.unit === 6) {
    return {
      powerNum: shown.base ** shown.exp,
      powerDen: 1,
      coefNum: shown.a + shown.b,
      coefDen: 1,
      constantNum: shown.c + shown.d,
      constantDen: 1,
    };
  }
  if (shown.unit === 7) {
    const x = shown.axis === "y" ? -shown.x : shown.x;
    const y = shown.axis === "x" ? -shown.y : shown.y;
    return {
      xNum: x,
      xDen: 1,
      yNum: y,
      yDen: 1,
      distNum: Math.abs(shown.axis === "y" ? x : y),
      distDen: 1,
    };
  }
  if (shown.unit === 8) {
    const n = shown.cap - shown.have;
    return { nNum: n, nDen: 1, choice: isSolution("<=", n, shown.test) ? "yes" : "no" };
  }
  if (shown.unit === 9)
    return {
      kNum: shown.y / shown.x,
      kDen: 1,
      predictNum: (shown.y / shown.x) * shown.ask,
      predictDen: 1,
    };
  if (shown.unit === 10) {
    return {
      turnsNum: shown.teethLarge / shown.teethSmall,
      turnsDen: 1,
      linesNum: SYMMETRY[shown.shape],
      linesDen: 1,
    };
  }
  throw new Error(`finale unit ${shown.unit}`);
}

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function seedFor(id, round, salt) {
  let h = 2166136261;
  const str = `${id}:${round}:${salt}`;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function int(random, lo, hi) {
  return lo + Math.floor(random() * (hi - lo + 1));
}

function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

function pair(en, es) {
  return { en, es };
}

function numField(name, en, es) {
  return { name, label: pair(en, es), input: "number" };
}

function selectField(name, en, es, options) {
  return { name, label: pair(en, es), input: "select", options };
}

const PHRASES = [
  ["at least", "por lo menos"],
  ["at most", "como máximo"],
  ["fewer than", "menos de"],
  ["more than", "más de"],
];

function kindFor(mission, round) {
  if (mission.kind === "finale") return "finale";
  if (mission.id === "6-7" && round >= 3) return "lcm";
  return mission.kind;
}

function buildShown(kind, mission, round, random) {
  const mode = mission.mode;
  if (kind === "ratio") {
    let left = int(random, 2, 6);
    let right = int(random, 2, 6);
    if (left === right) right = left === 6 ? 5 : left + 1;
    return { left, right };
  }
  if (kind === "unitRate" || kind === "rateScale" || kind === "betterRate") {
    const count = int(random, 2, 6);
    const unit = int(random, 3, 9);
    if (kind === "unitRate") return { total: count * unit, count };
    if (kind === "rateScale") return { total: count * unit, count, want: int(random, 2, 8) };
    const countB = int(random, 2, 6);
    let unitB = int(random, 3, 9);
    if (unitB === unit) unitB = unit === 9 ? 8 : unit + 1;
    return { aTotal: count * unit, aCount: count, bTotal: countB * unitB, bCount: countB };
  }
  if (kind === "equivalent")
    return { left: int(random, 2, 5), right: int(random, 2, 6), k: int(random, 2, 5) };
  if (kind === "graphRatio") {
    const left = int(random, 2, 5);
    const right = int(random, 2, 6);
    return { left, right, x: left * int(random, 2, 4) };
  }
  if (kind === "convert") {
    const amount = int(random, 2, 8);
    if (mode === "between") {
      return {
        amount,
        factor: 5,
        op: "mul",
        from: "2-inch marks",
        fromEs: "marcas de 2 pulgadas",
        to: "centimeters",
        toEs: "centímetros",
        note: "2 inches = 5 centimeters",
        noteEs: "2 pulgadas = 5 centímetros",
      };
    }
    if (mode === "yards") {
      return {
        amount,
        factor: 3,
        op: "mul",
        from: "yards",
        fromEs: "yardas",
        to: "feet",
        toEs: "pies",
        one: "yard",
        oneEs: "yarda",
      };
    }
    return {
      amount,
      factor: 12,
      op: "mul",
      from: "feet",
      fromEs: "pies",
      to: "inches",
      toEs: "pulgadas",
      one: "foot",
      oneEs: "pie",
    };
  }
  if (kind === "percent") {
    const whole = pick(random, [4, 5, 10, 20, 25]);
    const part = int(random, 1, whole - 1);
    return { part, whole };
  }
  if (kind === "estimate") {
    const pairs = [
      [19, 20, 412, 400],
      [21, 20, 198, 200],
      [49, 50, 98, 100],
      [18, 20, 305, 300],
    ];
    const row = pairs[round % pairs.length];
    return {
      exactPercent: row[0],
      friendlyPercent: row[1],
      exactWhole: row[2],
      friendlyWhole: row[3],
    };
  }
  if (kind === "discount") {
    const percent = pick(random, [10, 20, 25, 50]);
    const price =
      percent === 25 ? pick(random, [40, 60, 80]) : int(random, 2, 9) * (100 / gcd(percent, 100));
    return { price, percent };
  }
  if (kind === "wholeFromPercent") {
    const percent = pick(random, [10, 20, 25, 50, 60]);
    const whole = int(random, 2, 8) * (100 / gcd(percent, 100));
    return { part: (whole * percent) / 100, percent };
  }
  if (kind === "areaParallelogram")
    return { base: int(random, 4, 12), height: int(random, 3, 9), slant: int(random, 6, 14) };
  if (kind === "areaTriangle") {
    const base = int(random, 4, 12);
    let height = int(random, 2, 10);
    if ((base * height) % 2) height += 1;
    return { base, height };
  }
  if (kind === "areaTrapezoid") {
    const base1 = int(random, 3, 8);
    const base2 = int(random, base1 + 1, 12);
    let height = int(random, 2, 8);
    if (((base1 + base2) * height) % 2) height += 1;
    return { base1, base2, height };
  }
  if (kind === "areaComposite") {
    const triB = int(random, 2, 8);
    let triH = int(random, 2, 8);
    if ((triB * triH) % 2) triH += 1;
    return { rectW: int(random, 4, 10), rectH: int(random, 3, 8), triB, triH };
  }
  if (kind === "volume" || kind === "volumeUnit") {
    if (mission.id === "5-10") return { l: 5, w: int(random, 2, 6), h: 2, half: true };
    return { l: int(random, 2, 8), w: int(random, 2, 6), h: int(random, 2, 5) };
  }
  if (kind === "netSum") {
    const l = int(random, 2, 6);
    const w = int(random, 2, 5);
    const h = int(random, 2, 4);
    return { faces: [l * w, l * w, l * h, l * h, w * h, w * h], l, w, h };
  }
  if (kind === "surfacePrism")
    return { l: int(random, 2, 8), w: int(random, 2, 6), h: int(random, 2, 5) };
  if (kind === "surfacePyramid")
    return { base: int(random, 4, 16), sides: pick(random, [3, 4]), triangle: int(random, 3, 9) };
  if (kind === "polygonArea")
    return { triangles: pick(random, [3, 4, 5, 6]), one: int(random, 2, 8) };
  if (kind === "fracDivide") {
    const templates = [
      [3, 1, 1, 4],
      [4, 1, 1, 2],
      [3, 4, 1, 8],
      [2, 3, 1, 6],
      [7, 2, 1, 4],
      [5, 2, 1, 2],
    ];
    const row = templates[(round + (mission.lesson || 0)) % templates.length];
    return { num: row[0], den: row[1], dnum: row[2], dden: row[3] };
  }
  if (kind === "exponent") return { base: int(random, 2, 9), exp: pick(random, [2, 3, 4]) };
  if (kind === "orderOps") {
    const template = round % 2 === 0 ? "addPow" : "powSum";
    if (template === "addPow")
      return { template, a: int(random, 2, 8), b: int(random, 2, 5), c: 2 };
    return { template, a: int(random, 1, 4), b: int(random, 1, 4), c: 2 };
  }
  if (kind === "evaluate")
    return {
      coef: int(random, 2, 6),
      x: int(random, 2, 8),
      constant: int(random, 1, 9),
      letter: "n",
    };
  if (kind === "likeTerms")
    return {
      a: int(random, 2, 6),
      b: int(random, 2, 6),
      c: int(random, 1, 8),
      d: int(random, 1, 8),
      letter: "x",
    };
  if (kind === "gcf" || kind === "lcm") {
    const a = pick(random, [6, 8, 9, 12, 14, 15, 16, 18]);
    let b = pick(random, [6, 8, 9, 10, 12, 14, 15, 18, 20]);
    if (a === b) b = a + 2;
    return { a, b };
  }
  if (kind === "primeFactors") {
    const pools = [
      [2, 2, 3],
      [2, 3, 3],
      [2, 2, 5],
      [2, 3, 5],
      [3, 3, 2],
    ];
    return { factors: pick(random, pools) };
  }
  if (kind === "distributive")
    return { a: int(random, 2, 6), b: int(random, 3, 9), c: int(random, 2, 8) };
  if (kind === "opposite") return { n: pick(random, [-8, -3, -1, 0, 4, 6]) };
  if (kind === "rationalPoint")
    return pick(random, [
      { num: -3, den: 2 },
      { num: -1, den: 2 },
      { num: 5, den: 2 },
      { num: -5, den: 2 },
    ]);
  if (kind === "absolute") return { n: pick(random, [-7, -4, -1, 3, 6]) };
  if (kind === "greater") {
    const a = int(random, -9, 4);
    let b = int(random, -9, 4);
    if (a === b) b = a + 2;
    return { a, b };
  }
  if (kind === "coordinate") {
    if (mission.id === "7-8") {
      const spots = [
        [3, -2, 4],
        [-4, 3, 2],
        [-2, -5, 3],
        [5, 2, 1],
      ];
      const spot = spots[round % spots.length];
      return { x: spot[0], y: spot[1], quadrant: spot[2] };
    }
    let x = int(random, -6, 6);
    let y = int(random, -6, 6);
    if (x === 0) x = 2;
    if (y === 0) y = -3;
    return { x, y, quadrant: quadrantOf(x, y) };
  }
  if (kind === "distance") {
    const sameX = random() < 0.5;
    const x1 = int(random, -4, 4);
    const y1 = int(random, -4, 4);
    if (sameX) return { x1, y1, x2: x1, y2: y1 + int(random, 2, 6) * (random() < 0.5 ? -1 : 1) };
    return { x1, y1, x2: x1 + int(random, 2, 6), y2: y1 };
  }
  if (kind === "gridArea") {
    const x1 = int(random, 0, 3);
    const y1 = int(random, 0, 3);
    return { x1, y1, x2: x1 + int(random, 2, 6), y2: y1 + int(random, 2, 5) };
  }
  if (kind === "reflect") {
    let x = int(random, -6, 6);
    let y = int(random, -6, 6);
    if (x === 0) x = 3;
    if (y === 0) y = -2;
    return { x, y, axis: round % 2 === 0 ? "x" : "y" };
  }
  if (kind === "equation") {
    const family = mode === "muldiv" || mission.id === "8-3" ? "muldiv" : "addsub";
    if (family === "muldiv") {
      if (round % 2 === 0) {
        const a = int(random, 2, 9);
        return { op: "mul", a, result: a * int(random, 2, 9), letter: "n" };
      }
      const a = int(random, 2, 8);
      return { op: "div", a, result: int(random, 2, 9), letter: "n" };
    }
    if (round % 2 === 0) {
      const a = int(random, 2, 12);
      const solution = int(random, 2, 12);
      return { op: "add", a, result: solution + a, letter: "n" };
    }
    const a = int(random, 2, 9);
    return { op: "sub", a, result: int(random, 2, 12), letter: "n" };
  }
  if (kind === "writeIneq") {
    const phrase = PHRASES[round % PHRASES.length];
    return { phrase: phrase[0], phraseEs: phrase[1], n: int(random, 4, 20) };
  }
  if (kind === "testIneq") {
    const op = [">=", ">", "<=", "<"][round % 4];
    const boundary = int(random, 2, 12);
    const test = round % 2 === 0 ? boundary : boundary + (op === "<" || op === "<=" ? 2 : -2);
    return { op, boundary, test };
  }
  if (kind === "solveIneq") {
    const op = round % 2 === 0 ? "<" : ">";
    if (mission.id === "8-6" && round >= 2) {
      const a = int(random, 2, 6);
      return { op, a, b: a * int(random, 2, 8), scale: true };
    }
    const a = int(random, 2, 9);
    return { op, a, b: a + int(random, 2, 10), scale: false };
  }
  if (kind === "storyIneq") return { cap: int(random, 10, 20), have: int(random, 2, 8) };
  if (kind === "dependent") return { rate: int(random, 4, 15), time: int(random, 2, 6) };
  if (kind === "tableNext") {
    const k = int(random, 2, 8);
    return { k, askX: int(random, 4, 7) };
  }
  if (kind === "constantK") {
    const k = int(random, 2, 9);
    const x = int(random, 2, 6);
    return { x, y: k * x };
  }
  if (kind === "substitute")
    return { m: int(random, 2, 6), b: int(random, 0, 8), x: int(random, 2, 8) };
  if (kind === "statQuestion")
    return STAT_BANK[(round + seedFor(mission.id, 0, 1)) % STAT_BANK.length];
  if (kind === "histogram") {
    const bins = [0, 1, 2].map((i) => ({
      label: `${i * 10}–${i * 10 + 9}`,
      freq: int(random, 1, 7),
    }));
    return { bins, ask: round % 3 };
  }
  if (kind === "median") {
    const values = Array.from({ length: 5 }, () => int(random, 1, 20));
    return { values };
  }
  if (kind === "readSummary") {
    const least = int(random, 1, 4);
    const q1 = least + int(random, 2, 4);
    const median = q1 + int(random, 1, 4);
    const q3 = median + int(random, 1, 4);
    const greatest = q3 + int(random, 2, 5);
    return { least, q1, median, q3, greatest, ask: ["median", "q1", "q3", "least"][round % 4] };
  }
  if (kind === "rangeIqr") {
    const least = int(random, 1, 5);
    const q1 = least + int(random, 2, 4);
    const q3 = q1 + int(random, 3, 6);
    const greatest = q3 + int(random, 2, 6);
    return { least, q1, q3, greatest, which: round % 2 === 0 ? "range" : "iqr" };
  }
  if (kind === "mean" || kind === "mad") {
    const mean = int(random, 4, 10);
    const spread = kind === "mad" ? 2 : int(random, 1, 3);
    return { values: [mean - spread, mean, mean, mean + spread] };
  }
  if (kind === "centerChoice") return { values: [4, 5, 5, 6, pick(random, [20, 25, 30])] };
  if (kind === "decimalAdd") {
    const scale = 10;
    const a = int(random, 12, 48);
    const b = int(random, 6, 20);
    return { a, b, scale, op: round % 2 === 0 ? "add" : "sub" };
  }
  if (kind === "decimalMultiply") {
    const aNum = int(random, 2, 9);
    const bNum = int(random, 2, 9);
    return { aNum, aDen: 10, bNum, bDen: 10 };
  }
  if (kind === "wholeDivide") {
    const divisor = int(random, 3, 12);
    return { divisor, dividend: divisor * int(random, 3, 15) };
  }
  if (kind === "decimalDivide") {
    const bNum = int(random, 2, 5);
    const quot = int(random, 3, 12);
    return { aNum: bNum * quot, aDen: 10, bNum, bDen: 10 };
  }
  if (kind === "extraInfo")
    return { groups: int(random, 3, 8), each: int(random, 2, 6), extra: int(random, 2, 9) };
  if (kind === "quotient") {
    const each = int(random, 2, 6);
    return { each, total: each * int(random, 3, 9) };
  }
  if (kind === "tape") {
    const parts = int(random, 3, 6);
    const shaded = int(random, 1, parts - 1);
    return { parts, shaded, total: parts * int(random, 3, 8) };
  }
  if (kind === "pattern") {
    const start = int(random, 2, 8);
    const step = int(random, 2, 6);
    return { terms: [0, 1, 2, 3].map((i) => start + step * i) };
  }
  if (kind === "sharedValue") return { a: int(random, 3, 8), b: int(random, 3, 8) };
  if (kind === "symmetry")
    return { shape: ["square", "rectangle", "equilateral", "isosceles"][round % 4] };
  if (kind === "hanoi") return { disks: [1, 2, 3, 4][round % 4] };
  if (kind === "gears") {
    const teethSmall = pick(random, [3, 4, 5, 6]);
    return { teethSmall, teethLarge: teethSmall * int(random, 2, 4) };
  }
  if (kind === "combo") {
    const rare = 1;
    const common = pick(random, [3, 4]);
    return { rareParts: rare, commonParts: common, marked: (rare + common) * int(random, 2, 6) };
  }
  if (kind === "finale") return finaleShown(mission.unit, round);
  throw new Error(`no generator for ${kind}`);
}

function finaleShown(unit) {
  if (unit === 1) return { unit, terms: [5, 9, 13], l: 2, w: 3, h: 4 };
  if (unit === 2) return { unit, values: [8, 1, 5, 9, 3] };
  if (unit === 3) return { unit, total: 18, count: 3, want: 6, have: 10 };
  if (unit === 4) return { unit, price: 80, percent: 25, budget: 200 };
  if (unit === 5) return { unit, base: 10, height: 6, l: 4, w: 3, h: 2 };
  if (unit === 6) return { unit, base: 2, exp: 5, a: 3, b: 2, c: 4, d: 1 };
  if (unit === 7) return { unit, x: 4, y: -3, axis: "y" };
  if (unit === 8) return { unit, cap: 15, have: 6, test: 9 };
  if (unit === 9) return { unit, x: 4, y: 20, ask: 7 };
  return { unit: 10, teethLarge: 8, teethSmall: 4, shape: "square" };
}

function dec(ticks, scale) {
  return formatExact(ticks, scale);
}

function promptFor(kind, mission, shown, transfer) {
  const place = mission.place?.en || "the site";
  const placeEs = mission.place?.es || "el lugar";
  const item = mission.items?.en?.[0] || "units";
  const itemEs = mission.items?.es?.[0] || "unidades";
  const other = mission.items?.en?.[1] || "units";
  const otherEs = mission.items?.es?.[1] || "unidades";
  const lead = transfer ? "New situation. " : "";
  const leadEs = transfer ? "Situación nueva. " : "";
  let en = "";
  let es = "";
  if (kind === "ratio") {
    en = `${lead}At ${place}, the mix is ${shown.left} ${item} for every ${shown.right} ${other}. Set the two tanks in that order.`;
    es = `${leadEs}En ${placeEs}, la mezcla es ${shown.left} ${itemEs} por cada ${shown.right} ${otherEs}. Ajusta los dos tanques en ese orden.`;
  } else if (kind === "unitRate") {
    en = `${lead}${shown.total} ${item} cover ${shown.count} ${other} at ${place}. How many ${item} is that for 1 ${other}?`;
    es = `${leadEs}${shown.total} ${itemEs} cubren ${shown.count} ${otherEs} en ${placeEs}. ¿Cuántos ${itemEs} son por 1 ${otherEs}?`;
  } else if (kind === "equivalent") {
    en = `${lead}The ratio ${shown.left} to ${shown.right} stays the same. Both parts are multiplied by ${shown.k}. The first becomes ${shown.left * shown.k}. What does the second become?`;
    es = `${leadEs}La razón ${shown.left} a ${shown.right} se mantiene. Las dos partes se multiplican por ${shown.k}. La primera queda en ${shown.left * shown.k}. ¿En cuánto queda la segunda?`;
  } else if (kind === "graphRatio") {
    en = `${lead}The route keeps the ratio ${shown.left} to ${shown.right}. When x is ${shown.x}, what is y?`;
    es = `${leadEs}La ruta mantiene la razón ${shown.left} a ${shown.right}. Si x es ${shown.x}, ¿cuánto es y?`;
  } else if (kind === "betterRate") {
    en = `${lead}Offer A is ${shown.aTotal} for ${shown.aCount}. Offer B is ${shown.bTotal} for ${shown.bCount}. Enter the lower cost for 1.`;
    es = `${leadEs}La oferta A es ${shown.aTotal} por ${shown.aCount}. La oferta B es ${shown.bTotal} por ${shown.bCount}. Escribe el menor costo por 1.`;
  } else if (kind === "convert") {
    if (shown.note) {
      en = `${lead}The guide says ${shown.note}. A panel is ${shown.amount} marks of 2 inches. How many ${shown.to} is that?`;
      es = `${leadEs}La guía dice que ${shown.noteEs}. Un panel mide ${shown.amount} marcas de 2 pulgadas. ¿Cuántos ${shown.toEs} son?`;
    } else {
      en = `${lead}Convert ${shown.amount} ${shown.from} to ${shown.to}. Use 1 ${shown.one} = ${shown.factor} ${shown.to}.`;
      es = `${leadEs}Convierte ${shown.amount} ${shown.fromEs} a ${shown.toEs}. Usa 1 ${shown.oneEs} = ${shown.factor} ${shown.toEs}.`;
    }
  } else if (kind === "rateScale") {
    en = `${lead}${shown.total} ${item} for ${shown.count} ${other}. How many ${item} are needed for ${shown.want} ${other}?`;
    es = `${leadEs}${shown.total} ${itemEs} por ${shown.count} ${otherEs}. ¿Cuántos ${itemEs} se necesitan para ${shown.want} ${otherEs}?`;
  } else if (kind === "percent") {
    en = `${lead}${shown.part} out of ${shown.whole} ${item} are ready at ${place}. What percent is that?`;
    es = `${leadEs}${shown.part} de ${shown.whole} ${itemEs} están listos en ${placeEs}. ¿Qué porcentaje es?`;
  } else if (kind === "estimate") {
    en = `${lead}Estimate ${shown.exactPercent}% of ${shown.exactWhole}. Use ${shown.friendlyPercent}% of ${shown.friendlyWhole}. Enter that estimate.`;
    es = `${leadEs}Estima el ${shown.exactPercent}% de ${shown.exactWhole}. Usa el ${shown.friendlyPercent}% de ${shown.friendlyWhole}. Escribe esa estimación.`;
  } else if (kind === "discount") {
    en = `${lead}A ${item} costs ${shown.price}. The bay takes ${shown.percent}% off. What do you pay?`;
    es = `${leadEs}Un ${itemEs} cuesta ${shown.price}. El puerto descuenta el ${shown.percent}%. ¿Cuánto pagas?`;
  } else if (kind === "wholeFromPercent") {
    en = `${lead}${shown.part} is ${shown.percent}% of the full supply. What is the full amount?`;
    es = `${leadEs}${shown.part} es el ${shown.percent}% del suministro completo. ¿Cuál es la cantidad completa?`;
  } else if (kind === "areaParallelogram") {
    en = `${lead}The platform base is ${shown.base} and the straight height is ${shown.height}. The slanted side is ${shown.slant}. What is the area?`;
    es = `${leadEs}La base de la plataforma mide ${shown.base} y la altura recta mide ${shown.height}. El lado inclinado mide ${shown.slant}. ¿Cuál es el área?`;
  } else if (kind === "areaTriangle") {
    en = `${lead}A sail has base ${shown.base} and height ${shown.height}. What is its area?`;
    es = `${leadEs}Una vela tiene base ${shown.base} y altura ${shown.height}. ¿Cuál es su área?`;
  } else if (kind === "areaTrapezoid") {
    en = `${lead}The deck's parallel sides are ${shown.base1} and ${shown.base2}. The height is ${shown.height}. What is the area?`;
    es = `${leadEs}Los lados paralelos de la cubierta miden ${shown.base1} y ${shown.base2}. La altura mide ${shown.height}. ¿Cuál es el área?`;
  } else if (kind === "areaComposite") {
    en = `${lead}A landing pad is a ${shown.rectW} by ${shown.rectH} rectangle plus a triangle with base ${shown.triB} and height ${shown.triH}. What is the total area?`;
    es = `${leadEs}Una plataforma es un rectángulo de ${shown.rectW} por ${shown.rectH} más un triángulo de base ${shown.triB} y altura ${shown.triH}. ¿Cuál es el área total?`;
  } else if (kind === "volume" || kind === "volumeUnit") {
    const length = shown.half ? `${shown.l}/2` : String(shown.l);
    en = `${lead}The crate is ${length} by ${shown.w} by ${shown.h}. How many unit cubes fill it?`;
    es = `${leadEs}La caja mide ${length} por ${shown.w} por ${shown.h}. ¿Cuántos cubos unidad la llenan?`;
    if (kind === "volumeUnit") {
      en += " Also name the unit.";
      es += " También nombra la unidad.";
    }
  } else if (kind === "netSum") {
    en = `${lead}The net's six face areas are ${shown.faces.join(", ")}. What is the surface area?`;
    es = `${leadEs}Las seis áreas de las caras del desarrollo son ${shown.faces.join(", ")}. ¿Cuál es el área de la superficie?`;
  } else if (kind === "surfacePrism") {
    en = `${lead}A closed crate is ${shown.l} by ${shown.w} by ${shown.h}. What is the surface area?`;
    es = `${leadEs}Una caja cerrada mide ${shown.l} por ${shown.w} por ${shown.h}. ¿Cuál es el área de la superficie?`;
  } else if (kind === "surfacePyramid") {
    en = `${lead}The base area is ${shown.base}. There are ${shown.sides} triangle faces, each with area ${shown.triangle}. What is the surface area?`;
    es = `${leadEs}El área de la base es ${shown.base}. Hay ${shown.sides} caras triangulares, cada una con área ${shown.triangle}. ¿Cuál es el área de la superficie?`;
  } else if (kind === "polygonArea") {
    en = `${lead}The regular floor splits into ${shown.triangles} matching triangles. One triangle has area ${shown.one}. What is the floor's area?`;
    es = `${leadEs}El piso regular se parte en ${shown.triangles} triángulos iguales. Un triángulo tiene área ${shown.one}. ¿Cuál es el área del piso?`;
  } else if (kind === "fracDivide") {
    en = `${lead}How many ${shown.dnum}/${shown.dden} pieces fit in ${shown.num}/${shown.den}?`;
    es = `${leadEs}¿Cuántas piezas de ${shown.dnum}/${shown.dden} caben en ${shown.num}/${shown.den}?`;
  } else if (kind === "exponent") {
    en = `${lead}The spire is set to ${shown.base} to the power ${shown.exp}. What is that value?`;
    es = `${leadEs}La torre está en ${shown.base} elevado a ${shown.exp}. ¿Cuál es ese valor?`;
  } else if (kind === "orderOps") {
    en =
      shown.template === "addPow"
        ? `${lead}Evaluate ${shown.a} + ${shown.b}^${shown.c}.`
        : `${lead}Evaluate (${shown.a} + ${shown.b})^${shown.c}.`;
    es =
      shown.template === "addPow"
        ? `${leadEs}Calcula ${shown.a} + ${shown.b}^${shown.c}.`
        : `${leadEs}Calcula (${shown.a} + ${shown.b})^${shown.c}.`;
  } else if (kind === "evaluate") {
    en = `${lead}The companion uses ${shown.coef}${shown.letter} + ${shown.constant}. ${shown.letter} is ${shown.x}. What is the value?`;
    es = `${leadEs}El compañero usa ${shown.coef}${shown.letter} + ${shown.constant}. ${shown.letter} vale ${shown.x}. ¿Cuál es el valor?`;
  } else if (kind === "likeTerms") {
    en = `${lead}Combine ${shown.a}x + ${shown.c} + ${shown.b}x + ${shown.d}. Enter the coefficient of x and the constant.`;
    es = `${leadEs}Combina ${shown.a}x + ${shown.c} + ${shown.b}x + ${shown.d}. Escribe el coeficiente de x y la constante.`;
  } else if (kind === "gcf") {
    en = `${lead}Two teams need the greatest number that divides both ${shown.a} and ${shown.b}. What is it?`;
    es = `${leadEs}Dos equipos necesitan el mayor número que divide a ${shown.a} y a ${shown.b}. ¿Cuál es?`;
  } else if (kind === "lcm") {
    en = `${lead}Supplies arrive every ${shown.a} days and every ${shown.b} days. What is the least common multiple?`;
    es = `${leadEs}Los suministros llegan cada ${shown.a} días y cada ${shown.b} días. ¿Cuál es el mínimo común múltiplo?`;
  } else if (kind === "primeFactors") {
    const n = shown.factors.reduce((a, b) => a * b, 1);
    en = `${lead}Break ${n} into prime factors. Enter them with * , like 2*2*3.`;
    es = `${leadEs}Descompón ${n} en factores primos. Escríbelos con * , como 2*2*3.`;
  } else if (kind === "distributive") {
    en = `${lead}Expand ${shown.a}(${shown.b} + ${shown.c}). Enter ${shown.a}×${shown.b}, ${shown.a}×${shown.c}, and the total.`;
    es = `${leadEs}Desarrolla ${shown.a}(${shown.b} + ${shown.c}). Escribe ${shown.a}×${shown.b}, ${shown.a}×${shown.c} y el total.`;
  } else if (kind === "opposite") {
    en = `${lead}The lift is at ${shown.n}. What integer is the same distance from 0 on the other side?`;
    es = `${leadEs}El ascensor está en ${shown.n}. ¿Qué entero está a la misma distancia de 0 del otro lado?`;
  } else if (kind === "rationalPoint") {
    en = `${lead}The marker is at ${formatExact(shown.num, shown.den)} on the number line. Enter that number.`;
    es = `${leadEs}La marca está en ${formatExact(shown.num, shown.den)} en la recta numérica. Escribe ese número.`;
  } else if (kind === "absolute") {
    en = `${lead}How far is ${shown.n} from 0?`;
    es = `${leadEs}¿A qué distancia de 0 está ${shown.n}?`;
  } else if (kind === "greater") {
    en = `${lead}Which is greater, ${shown.a} or ${shown.b}? Enter that number.`;
    es = `${leadEs}¿Cuál es mayor, ${shown.a} o ${shown.b}? Escribe ese número.`;
  } else if (kind === "coordinate") {
    en = `${lead}The beacon is at (${shown.x}, ${shown.y})${shown.quadrant ? `, in quadrant ${shown.quadrant}` : ""}. Enter x and y.`;
    es = `${leadEs}La baliza está en (${shown.x}, ${shown.y})${shown.quadrant ? `, en el cuadrante ${shown.quadrant}` : ""}. Escribe x e y.`;
  } else if (kind === "distance") {
    en = `${lead}How far is (${shown.x1}, ${shown.y1}) from (${shown.x2}, ${shown.y2})? They share a row or a column.`;
    es = `${leadEs}¿Qué distancia hay entre (${shown.x1}, ${shown.y1}) y (${shown.x2}, ${shown.y2})? Comparten fila o columna.`;
  } else if (kind === "gridArea") {
    en = `${lead}A rectangle has corners (${shown.x1}, ${shown.y1}) and (${shown.x2}, ${shown.y2}). What is its area?`;
    es = `${leadEs}Un rectángulo tiene esquinas (${shown.x1}, ${shown.y1}) y (${shown.x2}, ${shown.y2}). ¿Cuál es su área?`;
  } else if (kind === "reflect") {
    en = `${lead}Reflect (${shown.x}, ${shown.y}) across the ${shown.axis}-axis. Enter the new x and y.`;
    es = `${leadEs}Refleja (${shown.x}, ${shown.y}) sobre el eje ${shown.axis}. Escribe los nuevos x e y.`;
  } else if (kind === "equation") {
    const eq =
      shown.op === "add"
        ? `n + ${shown.a} = ${shown.result}`
        : shown.op === "sub"
          ? `n - ${shown.a} = ${shown.result}`
          : shown.op === "mul"
            ? `${shown.a}n = ${shown.result}`
            : `n / ${shown.a} = ${shown.result}`;
    en = `${lead}What value of n makes ${eq} true?`;
    es = `${leadEs}¿Qué valor de n hace verdadera la ecuación ${eq}?`;
  } else if (kind === "writeIneq") {
    en = `${lead}The gate allows ${shown.phrase} ${shown.n} ${item}. Enter the inequality symbol and the number.`;
    es = `${leadEs}La compuerta permite ${shown.phraseEs} ${shown.n} ${itemEs}. Escribe el símbolo y el número.`;
  } else if (kind === "testIneq") {
    en = `${lead}Is ${shown.test} a solution of n ${shown.op} ${shown.boundary}?`;
    es = `${leadEs}¿${shown.test} es una solución de n ${shown.op} ${shown.boundary}?`;
  } else if (kind === "solveIneq") {
    const eq = shown.scale
      ? `${shown.a}n ${shown.op} ${shown.b}`
      : `n + ${shown.a} ${shown.op} ${shown.b}`;
    en = `${lead}Solve ${eq}. Enter the symbol that stays and the boundary number.`;
    es = `${leadEs}Resuelve ${eq}. Escribe el símbolo que se mantiene y el número del límite.`;
  } else if (kind === "storyIneq") {
    en = `${lead}The tram holds at most ${shown.cap} riders and ${shown.have} are aboard. How many more may board? Use ≤.`;
    es = `${leadEs}El tranvía lleva como máximo ${shown.cap} pasajeros y ya hay ${shown.have}. ¿Cuántos más pueden subir? Usa ≤.`;
  } else if (kind === "dependent") {
    en = `${lead}Distance is ${shown.rate} miles each hour. How far in ${shown.time} hours? Which amount depends on the other?`;
    es = `${leadEs}La distancia es ${shown.rate} millas cada hora. ¿Qué tan lejos se llega en ${shown.time} horas? ¿Qué cantidad depende de la otra?`;
  } else if (kind === "tableNext") {
    en = `${lead}The pairs keep y = ${shown.k}x. What is y when x is ${shown.askX}?`;
    es = `${leadEs}Los pares siguen y = ${shown.k}x. ¿Cuánto es y cuando x es ${shown.askX}?`;
  } else if (kind === "constantK") {
    en = `${lead}y = kx. When x is ${shown.x}, y is ${shown.y}. What is k?`;
    es = `${leadEs}y = kx. Cuando x es ${shown.x}, y es ${shown.y}. ¿Cuánto es k?`;
  } else if (kind === "substitute") {
    en = `${lead}Use y = ${shown.m}x + ${shown.b}. What is y when x is ${shown.x}?`;
    es = `${leadEs}Usa y = ${shown.m}x + ${shown.b}. ¿Cuánto es y cuando x es ${shown.x}?`;
  } else if (kind === "statQuestion") {
    en = `${lead}${shown.en} Does the answer vary, or is there one answer?`;
    es = `${leadEs}${shown.es} ¿La respuesta varía o hay una sola respuesta?`;
  } else if (kind === "histogram") {
    const bin = shown.bins[shown.ask];
    en = `${lead}Read the bar for ${bin.label}. How many values are in that bin?`;
    es = `${leadEs}Lee la barra de ${bin.label}. ¿Cuántos valores hay en ese intervalo?`;
  } else if (kind === "median") {
    en = `${lead}Order these results, then enter the median: ${shown.values.join(", ")}.`;
    es = `${leadEs}Ordena estos resultados y escribe la mediana: ${shown.values.join(", ")}.`;
  } else if (kind === "readSummary") {
    en = `${lead}The five-number summary is least ${shown.least}, Q1 ${shown.q1}, median ${shown.median}, Q3 ${shown.q3}, greatest ${shown.greatest}. Enter the ${shown.ask}.`;
    es = `${leadEs}El resumen de cinco números es mínimo ${shown.least}, Q1 ${shown.q1}, mediana ${shown.median}, Q3 ${shown.q3}, máximo ${shown.greatest}. Escribe ${shown.ask}.`;
  } else if (kind === "rangeIqr") {
    en =
      shown.which === "range"
        ? `${lead}Least ${shown.least}, greatest ${shown.greatest}. What is the range?`
        : `${lead}Q1 is ${shown.q1} and Q3 is ${shown.q3}. What is the interquartile range?`;
    es =
      shown.which === "range"
        ? `${leadEs}Mínimo ${shown.least}, máximo ${shown.greatest}. ¿Cuál es el rango?`
        : `${leadEs}Q1 es ${shown.q1} y Q3 es ${shown.q3}. ¿Cuál es el rango intercuartil?`;
  } else if (kind === "mean") {
    en = `${lead}What is the mean of ${shown.values.join(", ")}?`;
    es = `${leadEs}¿Cuál es la media de ${shown.values.join(", ")}?`;
  } else if (kind === "mad") {
    en = `${lead}What is the mean absolute deviation of ${shown.values.join(", ")}?`;
    es = `${leadEs}¿Cuál es la desviación media absoluta de ${shown.values.join(", ")}?`;
  } else if (kind === "centerChoice") {
    en = `${lead}The results are ${shown.values.join(", ")}. One number is far from the rest. Which measure of center fits, and what is its value?`;
    es = `${leadEs}Los resultados son ${shown.values.join(", ")}. Un número está lejos del resto. ¿Qué medida de centro conviene y cuál es su valor?`;
  } else if (kind === "decimalAdd") {
    const a = dec(shown.a, shown.scale);
    const b = dec(shown.b, shown.scale);
    en = shown.op === "sub" ? `${lead}Calculate ${a} − ${b}.` : `${lead}Calculate ${a} + ${b}.`;
    es = shown.op === "sub" ? `${leadEs}Calcula ${a} − ${b}.` : `${leadEs}Calcula ${a} + ${b}.`;
  } else if (kind === "decimalMultiply") {
    en = `${lead}Calculate ${formatExact(shown.aNum, shown.aDen)} × ${formatExact(shown.bNum, shown.bDen)}.`;
    es = `${leadEs}Calcula ${formatExact(shown.aNum, shown.aDen)} × ${formatExact(shown.bNum, shown.bDen)}.`;
  } else if (kind === "wholeDivide") {
    en = `${lead}Divide ${shown.dividend} by ${shown.divisor}.`;
    es = `${leadEs}Divide ${shown.dividend} entre ${shown.divisor}.`;
  } else if (kind === "decimalDivide") {
    en = `${lead}Calculate ${formatExact(shown.aNum, shown.aDen)} ÷ ${formatExact(shown.bNum, shown.bDen)}.`;
    es = `${leadEs}Calcula ${formatExact(shown.aNum, shown.aDen)} ÷ ${formatExact(shown.bNum, shown.bDen)}.`;
  } else if (kind === "extraInfo") {
    en = `${lead}${place} has ${shown.groups} ${item}. Each uses ${shown.each} ${other}. A poster costs ${shown.extra}, and you do not need that number. How many ${other} are used?`;
    es = `${leadEs}${placeEs} tiene ${shown.groups} ${itemEs}. Cada una usa ${shown.each} ${otherEs}. Un cartel cuesta ${shown.extra}, y ese número no se necesita. ¿Cuántos ${otherEs} se usan?`;
  } else if (kind === "quotient") {
    en = `${lead}A path is ${shown.total} meters. Each tile is ${shown.each} meters. How many tiles?`;
    es = `${leadEs}Un camino mide ${shown.total} metros. Cada loseta mide ${shown.each} metros. ¿Cuántas losetas son?`;
  } else if (kind === "tape") {
    en = `${lead}A bar of ${shown.total} is split into ${shown.parts} equal parts. ${shown.shaded} parts are shaded. What amount is shaded?`;
    es = `${leadEs}Una barra de ${shown.total} se parte en ${shown.parts} partes iguales. ${shown.shaded} partes están sombreadas. ¿Qué cantidad está sombreada?`;
  } else if (kind === "pattern") {
    en = `${lead}The table reads ${shown.terms.join(", ")}. What comes next?`;
    es = `${leadEs}La tabla dice ${shown.terms.join(", ")}. ¿Qué sigue?`;
  } else if (kind === "sharedValue") {
    en = `${lead}One partner multiplies ${shown.a} × ${shown.b}. The other adds ${shown.b} a total of ${shown.a} times. What value do both get?`;
    es = `${leadEs}Una persona multiplica ${shown.a} × ${shown.b}. La otra suma ${shown.b}, ${shown.a} veces. ¿Qué valor obtienen las dos?`;
  } else if (kind === "symmetry") {
    en = `${lead}How many lines of symmetry does this ${shown.shape} figure have?`;
    es = `${leadEs}¿Cuántos ejes de simetría tiene esta figura (${shown.shape})?`;
  } else if (kind === "hanoi") {
    en = `${lead}A tower of ${shown.disks} disks moves one disk at a time, and a larger disk never sits on a smaller one. The fewest moves for n disks is double the fewest for n − 1, plus 1. How many moves for ${shown.disks}?`;
    es = `${leadEs}Una torre de ${shown.disks} discos mueve un disco a la vez, y un disco mayor nunca queda sobre uno menor. El mínimo de movimientos para n discos es el doble del mínimo para n − 1, más 1. ¿Cuántos movimientos para ${shown.disks}?`;
  } else if (kind === "gears") {
    en = `${lead}The large gear has ${shown.teethLarge} teeth and the small gear has ${shown.teethSmall}. How many times does the small gear turn for one turn of the large gear?`;
    es = `${leadEs}El engrane grande tiene ${shown.teethLarge} dientes y el pequeño tiene ${shown.teethSmall}. ¿Cuántas vueltas da el pequeño por una vuelta del grande?`;
  } else if (kind === "combo") {
    en = `${lead}${shown.marked} samples are marked. Among them, rare to common is ${shown.rareParts}:${shown.commonParts}. How many are rare?`;
    es = `${leadEs}${shown.marked} muestras están marcadas. Entre ellas, raras a comunes es ${shown.rareParts}:${shown.commonParts}. ¿Cuántas son raras?`;
  } else if (kind === "finale") {
    return finalePrompt(shown, lead, leadEs);
  }
  return pair(en, es);
}

function finalePrompt(shown, lead, leadEs) {
  if (shown.unit === 1) {
    return pair(
      `${lead}The archive table reads ${shown.terms.join(", ")}. What is the next term? A crate beside it is ${shown.l} by ${shown.w} by ${shown.h}. What is its volume?`,
      `${leadEs}La tabla del archivo dice ${shown.terms.join(", ")}. ¿Cuál es el siguiente término? Una caja al lado mide ${shown.l} por ${shown.w} por ${shown.h}. ¿Cuál es su volumen?`,
    );
  }
  if (shown.unit === 2) {
    return pair(
      `${lead}Temperatures from the expedition: ${shown.values.join(", ")}. Enter the median and the range.`,
      `${leadEs}Temperaturas de la expedición: ${shown.values.join(", ")}. Escribe la mediana y el rango.`,
    );
  }
  if (shown.unit === 3) {
    return pair(
      `${lead}${shown.total} cells last ${shown.count} hours. The crossing takes ${shown.want} hours, and the ship already holds ${shown.have}. How many more cells are needed?`,
      `${leadEs}${shown.total} celdas duran ${shown.count} horas. El cruce toma ${shown.want} horas y la nave ya tiene ${shown.have}. ¿Cuántas celdas más se necesitan?`,
    );
  }
  if (shown.unit === 4) {
    return pair(
      `${lead}A kit costs ${shown.price} with ${shown.percent}% off. You have ${shown.budget}. What is the sale price, and how many kits can you buy?`,
      `${leadEs}Un kit cuesta ${shown.price} con ${shown.percent}% de descuento. Tienes ${shown.budget}. ¿Cuál es el precio de oferta y cuántos kits puedes comprar?`,
    );
  }
  if (shown.unit === 5) {
    return pair(
      `${lead}A ramp is a triangle with base ${shown.base} and height ${shown.height}. The cargo hold is ${shown.l} by ${shown.w} by ${shown.h}. Enter the ramp's area and the hold's volume.`,
      `${leadEs}Una rampa es un triángulo de base ${shown.base} y altura ${shown.height}. La bodega mide ${shown.l} por ${shown.w} por ${shown.h}. Escribe el área de la rampa y el volumen de la bodega.`,
    );
  }
  if (shown.unit === 6) {
    return pair(
      `${lead}The spire reads ${shown.base}^${shown.exp}. The companion's expression is ${shown.a}x + ${shown.c} + ${shown.b}x + ${shown.d}. Enter the power, the coefficient of x, and the constant.`,
      `${leadEs}La torre marca ${shown.base}^${shown.exp}. La expresión del compañero es ${shown.a}x + ${shown.c} + ${shown.b}x + ${shown.d}. Escribe la potencia, el coeficiente de x y la constante.`,
    );
  }
  if (shown.unit === 7) {
    return pair(
      `${lead}Reflect (${shown.x}, ${shown.y}) across the ${shown.axis}-axis. Enter the image, then its distance to the ${shown.axis === "y" ? "y" : "x"}-axis.`,
      `${leadEs}Refleja (${shown.x}, ${shown.y}) sobre el eje ${shown.axis}. Escribe la imagen y su distancia al eje ${shown.axis}.`,
    );
  }
  if (shown.unit === 8) {
    return pair(
      `${lead}A dock holds at most ${shown.cap} crates and ${shown.have} are already there. How many more may be added? Is ${shown.test} allowed?`,
      `${leadEs}Un muelle aguanta como máximo ${shown.cap} cajas y ya hay ${shown.have}. ¿Cuántas más se pueden agregar? ¿${shown.test} está permitido?`,
    );
  }
  if (shown.unit === 9) {
    return pair(
      `${lead}When x is ${shown.x}, y is ${shown.y}, and y = kx. What is k? What is y when x is ${shown.ask}?`,
      `${leadEs}Cuando x es ${shown.x}, y es ${shown.y}, y y = kx. ¿Cuánto es k? ¿Cuánto es y cuando x es ${shown.ask}?`,
    );
  }
  return pair(
    `${lead}A gear with ${shown.teethLarge} teeth turns a gear with ${shown.teethSmall} teeth. How many turns does the small gear make for one turn of the large gear? A square panel beside it has how many lines of symmetry?`,
    `${leadEs}Un engrane de ${shown.teethLarge} dientes mueve uno de ${shown.teethSmall} dientes. ¿Cuántas vueltas da el pequeño por una vuelta del grande? ¿Cuántos ejes de simetría tiene el panel cuadrado que está al lado?`,
  );
}

function fieldsFor(kind, mission, shown) {
  const item = mission.items?.en?.[0] || "Amount";
  const itemEs = mission.items?.es?.[0] || "Cantidad";
  const other = mission.items?.en?.[1] || "Amount";
  const otherEs = mission.items?.es?.[1] || "Cantidad";
  const ops = [
    { value: ">=", en: "at least (≥)", es: "por lo menos (≥)" },
    { value: "<=", en: "at most (≤)", es: "como máximo (≤)" },
    { value: ">", en: "more than (>)", es: "más de (>)" },
    { value: "<", en: "fewer than (<)", es: "menos de (<)" },
  ];
  if (kind === "ratio") return [numField("left", item, itemEs), numField("right", other, otherEs)];
  if (kind === "likeTerms")
    return [
      numField("coef", "Coefficient of x", "Coeficiente de x"),
      numField("constant", "Constant", "Constante"),
    ];
  if (kind === "distributive")
    return [
      numField("first", "First product", "Primer producto"),
      numField("second", "Second product", "Segundo producto"),
      numField("total", "Total", "Total"),
    ];
  if (kind === "coordinate" || kind === "reflect")
    return [numField("x", "x", "x"), numField("y", "y", "y")];
  if (kind === "writeIneq" || kind === "solveIneq")
    return [selectField("op", "Symbol", "Símbolo", ops), numField("n", "Number", "Número")];
  if (kind === "storyIneq")
    return [
      numField("n", "How many more", "Cuántos más"),
      selectField("op", "Symbol", "Símbolo", ops),
    ];
  if (kind === "testIneq" || kind === "statQuestion") {
    const options =
      kind === "statQuestion"
        ? [
            { value: "varies", en: "The answers vary", es: "Las respuestas varían" },
            { value: "single", en: "There is one answer", es: "Hay una sola respuesta" },
          ]
        : [
            { value: "yes", en: "Yes", es: "Sí" },
            { value: "no", en: "No", es: "No" },
          ];
    return [selectField("choice", "Choice", "Elección", options)];
  }
  if (kind === "dependent") {
    return [
      numField("value", "Distance", "Distancia"),
      selectField("choice", "Dependent amount", "Cantidad dependiente", [
        { value: "distance", en: "Distance", es: "Distancia" },
        { value: "time", en: "Time", es: "Tiempo" },
      ]),
    ];
  }
  if (kind === "centerChoice") {
    return [
      selectField("choice", "Measure", "Medida", [
        { value: "median", en: "Median", es: "Mediana" },
        { value: "mean", en: "Mean", es: "Media" },
      ]),
      numField("value", "Value", "Valor"),
    ];
  }
  if (kind === "volumeUnit") {
    return [
      numField("value", "Number", "Número"),
      selectField("unit", "Unit", "Unidad", [
        { value: "cubic", en: "Cubic units", es: "Unidades cúbicas" },
        { value: "square", en: "Square units", es: "Unidades cuadradas" },
      ]),
    ];
  }
  if (kind === "primeFactors")
    return [{ name: "factors", label: pair("Prime factors", "Factores primos"), input: "text" }];
  if (kind === "finale") return finaleFields(shown);
  return [numField("value", "Answer", "Respuesta")];
}

function finaleFields(shown) {
  if (shown.unit === 1)
    return [
      numField("next", "Next term", "Siguiente término"),
      numField("volume", "Volume", "Volumen"),
    ];
  if (shown.unit === 2)
    return [numField("median", "Median", "Mediana"), numField("range", "Range", "Rango")];
  if (shown.unit === 4)
    return [
      numField("sale", "Sale price", "Precio de oferta"),
      numField("count", "How many kits", "Cuántos kits"),
    ];
  if (shown.unit === 5)
    return [numField("area", "Area", "Área"), numField("volume", "Volume", "Volumen")];
  if (shown.unit === 6)
    return [
      numField("power", "Power", "Potencia"),
      numField("coef", "Coefficient", "Coeficiente"),
      numField("constant", "Constant", "Constante"),
    ];
  if (shown.unit === 7)
    return [
      numField("x", "x", "x"),
      numField("y", "y", "y"),
      numField("dist", "Distance to the axis", "Distancia al eje"),
    ];
  if (shown.unit === 8)
    return [
      numField("n", "How many more", "Cuántos más"),
      selectField("choice", "Is the test number allowed?", "¿El número de prueba está permitido?", [
        { value: "yes", en: "Yes", es: "Sí" },
        { value: "no", en: "No", es: "No" },
      ]),
    ];
  if (shown.unit === 9)
    return [numField("k", "k", "k"), numField("predict", "Predicted y", "y prevista")];
  if (shown.unit === 10)
    return [
      numField("turns", "Small-gear turns", "Vueltas del engrane pequeño"),
      numField("lines", "Lines of symmetry", "Ejes de simetría"),
    ];
  return [numField("value", "Answer", "Respuesta")];
}

function answersMatch(answer, input) {
  if (answer.factors) {
    const got = String(input?.factors ?? "")
      .split(/[*x×,\s]+/i)
      .map((part) => Number(part))
      .filter((n) => Number.isInteger(n) && n > 1)
      .sort((a, b) => a - b)
      .join("*");
    return got === answer.factors;
  }
  for (const key of Object.keys(answer)) {
    if (key.endsWith("Den")) continue;
    if (key.endsWith("Num")) {
      const base = key.slice(0, -3);
      if (!sameRational(input?.[base], answer[key], answer[`${base}Den`] ?? 1)) return false;
      continue;
    }
    if (canon(input?.[key]) !== canon(answer[key])) return false;
  }
  return true;
}

function trapsFor(kind, shown, answer) {
  const traps = [];
  const put = (tag, alt) => traps.push({ tag, answer: alt });
  if (kind === "ratio" && shown.left !== shown.right) {
    put("reversed", { leftNum: shown.right, leftDen: 1, rightNum: shown.left, rightDen: 1 });
  }
  if (kind === "exponent") put("times", rat(shown.base * shown.exp, 1));
  if (kind === "areaTriangle") put("forgot-half", rat(shown.base * shown.height, 1));
  if (kind === "areaTrapezoid")
    put("forgot-half", rat((shown.base1 + shown.base2) * shown.height, 1));
  if (kind === "areaParallelogram") put("used-slant", rat(shown.base * shown.slant, 1));
  if (kind === "discount") put("saved-only", rat((shown.price * shown.percent) / 100, 1));
  if (kind === "absolute" && shown.n < 0) put("kept-sign", rat(shown.n, 1));
  if (kind === "opposite" && shown.n !== 0) put("same-number", rat(shown.n, 1));
  if (kind === "coordinate") put("swapped", { xNum: shown.y, xDen: 1, yNum: shown.x, yDen: 1 });
  if (kind === "netSum")
    put("three-faces", rat(shown.l * shown.w + shown.l * shown.h + shown.w * shown.h, 1));
  if (kind === "centerChoice")
    put("mean-with-outlier", { ...rat(meanOf(shown.values), 1), choice: "mean" });
  if (kind === "fracDivide") put("no-invert", rat(shown.num * shown.dnum, shown.den * shown.dden));
  if (kind === "volumeUnit")
    put("square-unit", { ...rat(shown.l * shown.w * shown.h, 1), unit: "square" });
  return traps.filter((trap) => !answersMatch(trap.answer, inputFromAnswer(answer)));
}

function inputFromAnswer(answer) {
  return correctFrom(answer);
}

export function correctInput(problem) {
  return correctFrom(problem.answer);
}

function correctFrom(answer) {
  const input = {};
  if (answer.factors) {
    input.factors = answer.factors;
    return input;
  }
  for (const key of Object.keys(answer)) {
    if (key.endsWith("Den")) continue;
    if (key.endsWith("Num")) {
      const base = key.slice(0, -3);
      input[base] = formatExact(answer[key], answer[`${base}Den`] ?? 1);
      continue;
    }
    input[key] = String(answer[key]);
  }
  return input;
}

const HINTS = {
  reversed: pair(
    "The order of a ratio matters. 3 to 2 is not the same comparison as 2 to 3.",
    "El orden de una razón importa. 3 a 2 no es la misma comparación que 2 a 3.",
  ),
  times: pair(
    "An exponent means repeated multiplication. 4² means 4 × 4, not 4 × 2.",
    "Un exponente indica multiplicación repetida. 4² significa 4 × 4, no 4 × 2.",
  ),
  "forgot-half": pair(
    "A triangle is half of a rectangle with the same base and height. Divide the product by 2.",
    "Un triángulo es la mitad de un rectángulo con la misma base y altura. Divide el producto entre 2.",
  ),
  "used-slant": pair(
    "Area of a parallelogram uses the base and the perpendicular height, not the slanted side.",
    "El área de un paralelogramo usa la base y la altura perpendicular, no el lado inclinado.",
  ),
  "saved-only": pair(
    "The percent you found is the part taken off. Subtract it from the original price to see what you pay.",
    "El porcentaje que hallaste es la parte que se descuenta. Réstarla del precio original para ver cuánto pagas.",
  ),
  "kept-sign": pair(
    "Distance from 0 is never negative. The absolute value drops the sign.",
    "La distancia a 0 nunca es negativa. El valor absoluto quita el signo.",
  ),
  "same-number": pair(
    "The opposite is on the other side of 0, at the same distance.",
    "El opuesto está del otro lado de 0, a la misma distancia.",
  ),
  swapped: pair(
    "The first coordinate is the horizontal move. The second is the vertical move.",
    "La primera coordenada es el movimiento horizontal. La segunda es el vertical.",
  ),
  "three-faces": pair(
    "A rectangular net has each face once. Opposite faces match, so there are six areas to add.",
    "El desarrollo de un prisma rectangular incluye cada cara una vez. Las caras opuestas coinciden, así que se suman seis áreas.",
  ),
  "mean-with-outlier": pair(
    "When one number sits far from the rest, the median stays with the cluster. The mean gets pulled.",
    "Cuando un número queda lejos del resto, la mediana se queda con el grupo. La media se desplaza.",
  ),
  "no-invert": pair(
    "Dividing by a fraction asks how many of those pieces fit. 3 ÷ 1/4 is 3 × 4, not 3 × 1/4.",
    "Dividir entre una fracción pregunta cuántas de esas piezas caben. 3 ÷ 1/4 es 3 × 4, no 3 × 1/4.",
  ),
  "square-unit": pair(
    "Filling a box is counted in cubic units. Square units cover a flat face.",
    "Llenar una caja se cuenta en unidades cúbicas. Las unidades cuadradas cubren una cara plana.",
  ),
  retry: pair(
    "Use the numbers in the scene and check which relationship the question asks for.",
    "Usa los números de la escena y revisa qué relación pide la pregunta.",
  ),
};

export function grade(problem, input) {
  if (answersMatch(problem.answer, input)) return { ok: true, tag: null, hint: null };
  const hit = trapsFor(problem.kind, problem.shown, problem.answer).find((trap) =>
    answersMatch(trap.answer, input),
  );
  const tag = hit?.tag || "retry";
  return { ok: false, tag, hint: HINTS[tag] || HINTS.retry };
}

export function roundCount(mission) {
  return mission.kind === "review" ? mission.stages.length + 1 : 4;
}

const MAX_REROLL = 8;

// The game calls generate(mission, round, progress.salt + round), so the previous
// round was generated with (round - 1, salt - 1). Re-roll when the numbers would
// repeat the previous stage so a player never sees the same problem twice in a row.
export function generate(mission, round, salt) {
  if (round > 0 && mission.kind !== "review") {
    const previous = generate(mission, round - 1, salt - 1);
    for (let bump = 0; bump <= MAX_REROLL; bump += 1) {
      const next = generateAt(mission, round, salt, bump);
      if (JSON.stringify(next.shown) !== JSON.stringify(previous.shown)) return next;
    }
  }
  return generateAt(mission, round, salt, 0);
}

function generateAt(mission, round, salt, bump) {
  const reviewFinale = mission.kind === "review" && round >= mission.stages.length;
  const active = reviewFinale ? { ...mission, kind: "finale", id: mission.id } : mission;
  const kind = kindFor(active, round);
  const random = rng(seedFor(active.id, round, salt + bump * 7919));
  const shown = buildShown(kind, active, round, random);
  const answer = expectedFromShown(kind, shown);
  for (const [key, value] of Object.entries(answer)) {
    if (typeof value === "number" && !Number.isInteger(value)) {
      throw new Error(`${kind} ${key} is not an integer (${value})`);
    }
  }
  const transfer = mission.kind !== "review" && round >= 3;
  return {
    kind,
    lessonId: mission.id,
    round,
    transfer,
    shown,
    answer,
    prompt: promptFor(kind, active, shown, transfer || reviewFinale),
    fields: fieldsFor(kind, active, shown),
    order: kind === "median" || kind === "mean" || kind === "mad" ? shown.values : null,
    bins: kind === "histogram" ? shown.bins : null,
  };
}
