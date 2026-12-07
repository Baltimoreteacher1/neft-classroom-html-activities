// Math Literacy Studio: Represent & Explain. The pure model behind /math-literacy/explain.
//
// Every task has a kind. A kind owns the mathematics: the starting state, what the controls can change, whether a
// state is correct and why not, the hint ladder for a miss (never the answer), a text description of the drawing,
// and the facts a student's explanation can be checked against. Text comes back as { en, es } pairs; the view picks
// the language. Nothing here touches the DOM, so tools/mls-explain.test.mjs covers all of it.

/* ------------------------------------------------------------------------------------------------ numbers */
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A reduced fraction { n, d } with a positive denominator. */
export function frac(n, d) {
  if (!d) throw new Error("explain-model: zero denominator");
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
}
export const fracText = (f) => (f.d === 1 ? String(f.n) : `${f.n}/${f.d}`);
/** A number as students write it: whole numbers plain, otherwise at most two decimals ("0.5", "2.25"). */
export const numText = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));
const pair = (en, es) => ({ en, es });
const nm = (q, k = "en") => q[k] || q.en;

export * from "./explain-language.js";

/* ------------------------------------------------------------------------------------------------ kinds */
const reason = (code, msg, hints) => ({ code, msg, hints });

/** Equivalent ratios on a tape diagram: change the parts of A and B. */
const ratio = {
  controls: (x) => [
    { key: "a", min: 1, max: 12, label: x.a },
    { key: "b", min: 1, max: 12, label: x.b },
  ],
  init: (x) => ({ a: x.base[0], b: x.base[1] }),
  answer: (x) => (x.targetA * x.base[1]) / x.base[0],
  evaluate(x, s) {
    const equivalent = s.a * x.base[1] === s.b * x.base[0];
    const k = x.targetA / x.base[0];
    const out = { equivalent, solved: equivalent && s.a === x.targetA, factor: s.a / x.base[0] };
    if (out.solved) return out;
    if (s.a !== x.targetA)
      out.why = reason(
        "a-target",
        pair(
          `You need ${x.targetA} parts of ${x.a.en}. You have ${s.a}.`,
          `Necesitas ${x.targetA} partes de ${x.a.es}. Tienes ${s.a}.`,
        ),
        [
          pair(
            `Read the problem again. How many ${x.a.en} are in the new batch?`,
            `Lee el problema otra vez. ¿Cuántas partes de ${x.a.es} hay en la nueva tanda?`,
          ),
          pair(
            `Use the ${x.a.en} buttons until there are ${x.targetA} parts.`,
            `Usa los botones de ${x.a.es} hasta tener ${x.targetA} partes.`,
          ),
          pair(
            `Then grow ${x.b.en} by the same factor as ${x.a.en}.`,
            `Después haz crecer ${x.b.es} por el mismo factor que ${x.a.es}.`,
          ),
        ],
      );
    else if (s.b - x.base[1] === s.a - x.base[0])
      out.why = reason(
        "added",
        pair(
          `You added the same number to both. Equivalent ratios multiply both parts by the same number.`,
          `Sumaste el mismo número a las dos partes. Las razones equivalentes multiplican las dos partes por el mismo número.`,
        ),
        [
          pair(
            `Compare ${x.a.en} now with ${x.a.en} at the start. How many times bigger is it?`,
            `Compara ${x.a.es} ahora con ${x.a.es} al principio. ¿Cuántas veces más grande es?`,
          ),
          pair(
            `${x.a.en} grew ${k} times. ${x.b.en} must grow ${k} times too.`,
            `${x.a.es} creció ${k} veces. ${x.b.es} también debe crecer ${k} veces.`,
          ),
          pair(
            `Make ${k} copies of the ${x.base[1]} parts of ${x.b.en}.`,
            `Haz ${k} copias de las ${x.base[1]} partes de ${x.b.es}.`,
          ),
        ],
      );
    else
      out.why = reason(
        "not-equivalent",
        pair(
          `${s.a} to ${s.b} is not equivalent to ${x.base[0]} to ${x.base[1]}.`,
          `${s.a} a ${s.b} no es equivalente a ${x.base[0]} a ${x.base[1]}.`,
        ),
        [
          pair(
            `For every ${x.base[0]} ${x.a.en}, there are ${x.base[1]} ${x.b.en}.`,
            `Por cada ${x.base[0]} de ${x.a.es}, hay ${x.base[1]} de ${x.b.es}.`,
          ),
          pair(
            `How many groups of ${x.base[0]} are in ${x.targetA}? Use that many groups of ${x.b.en}.`,
            `¿Cuántos grupos de ${x.base[0]} hay en ${x.targetA}? Usa esa cantidad de grupos de ${x.b.es}.`,
          ),
          pair(
            `Make ${k} groups of ${x.base[1]} ${x.b.en}.`,
            `Haz ${k} grupos de ${x.base[1]} de ${x.b.es}.`,
          ),
        ],
      );
    return out;
  },
  describe(x, s) {
    const ev = ratio.evaluate(x, s);
    const rel = ev.equivalent
      ? pair(
          `This is equivalent to ${x.base[0]} to ${x.base[1]}.`,
          `Es equivalente a ${x.base[0]} a ${x.base[1]}.`,
        )
      : pair(
          `This is not equivalent to ${x.base[0]} to ${x.base[1]}.`,
          `No es equivalente a ${x.base[0]} a ${x.base[1]}.`,
        );
    return pair(
      `Tape diagram. ${cap(x.a.en)}: ${s.a} parts. ${cap(x.b.en)}: ${s.b} parts. Ratio ${s.a} to ${s.b}. ${rel.en}`,
      `Diagrama de cinta. ${cap(x.a.es)}: ${s.a} partes. ${cap(x.b.es)}: ${s.b} partes. Razón ${s.a} a ${s.b}. ${rel.es}`,
    );
  },
  facts: (x, s) => ({
    numbers: uniq([
      s.a,
      s.b,
      x.base[0],
      x.base[1],
      x.targetA,
      ratio.answer(x),
      x.targetA / x.base[0],
    ]),
    words: ["ratio", "equivalent", "times", "for every", "multiply", "same"],
    quantities: [qty(x.a), qty(x.b)],
  }),
};

/** Comparison bars: how many more, and how many times as many. */
const compare = {
  controls: (x) => [
    {
      key: "copies",
      min: 1,
      max: 8,
      label: pair(`copies of ${x.q.name.en}'s bar`, `copias de la barra de ${x.q.name.es}`),
    },
    { key: "gap", min: 0, max: x.p.value, label: pair("the gap", "la diferencia") },
  ],
  init: () => ({ copies: 1, gap: 0 }),
  evaluate(x, s) {
    const p = x.p.value;
    const q = x.q.value;
    const copiesOk = s.copies * q === p;
    const gapOk = q + s.gap === p;
    const out = { copiesOk, gapOk, solved: copiesOk && gapOk, diff: p - q, times: p / q };
    if (out.solved) return out;
    if (!copiesOk)
      out.why = reason(
        s.copies * q < p ? "copies-low" : "copies-high",
        s.copies * q < p
          ? pair(
              `${s.copies} copies of ${q} make ${s.copies * q}. That is shorter than ${p}.`,
              `${s.copies} copias de ${q} hacen ${s.copies * q}. Es más corto que ${p}.`,
            )
          : pair(
              `${s.copies} copies of ${q} make ${s.copies * q}. That is longer than ${p}.`,
              `${s.copies} copias de ${q} hacen ${s.copies * q}. Es más largo que ${p}.`,
            ),
        [
          pair(
            `Look at the copies row. Does it end where ${x.p.name.en}'s bar ends?`,
            `Mira la fila de copias. ¿Termina donde termina la barra de ${x.p.name.es}?`,
          ),
          pair(
            `Count by ${q}s until you reach ${p}.`,
            `Cuenta de ${q} en ${q} hasta llegar a ${p}.`,
          ),
          pair(
            `The number of jumps you counted is the number of copies.`,
            `El número de saltos que contaste es el número de copias.`,
          ),
        ],
      );
    else
      out.why = reason(
        q + s.gap < p ? "gap-low" : "gap-high",
        q + s.gap < p
          ? pair(
              `${q} plus a gap of ${s.gap} is ${q + s.gap}. That is shorter than ${p}.`,
              `${q} más una diferencia de ${s.gap} es ${q + s.gap}. Es más corto que ${p}.`,
            )
          : pair(
              `${q} plus a gap of ${s.gap} is ${q + s.gap}. That is longer than ${p}.`,
              `${q} más una diferencia de ${s.gap} es ${q + s.gap}. Es más largo que ${p}.`,
            ),
        [
          pair(
            `Look at the gap row. The gap fills the space from ${q} to ${p}.`,
            `Mira la fila de la diferencia. Llena el espacio de ${q} a ${p}.`,
          ),
          pair(
            `How much do you add to ${q} to get ${p}?`,
            `¿Cuánto sumas a ${q} para llegar a ${p}?`,
          ),
          pair(`Subtract: ${p} minus ${q}.`, `Resta: ${p} menos ${q}.`),
        ],
      );
    return out;
  },
  describe(x, s) {
    const p = x.p.value;
    const q = x.q.value;
    const P = x.p.name;
    const Q = x.q.name;
    return pair(
      `Three bars. ${P.en}: ${p} ${x.unit.en}. ${s.copies} ${s.copies === 1 ? "copy" : "copies"} of ${Q.en}'s ${q}: ${s.copies * q}${s.copies * q === p ? ", the same length" : s.copies * q < p ? ", shorter" : ", longer"}. ${Q.en}'s ${q} plus a gap of ${s.gap}: ${q + s.gap}${q + s.gap === p ? ", the same length" : q + s.gap < p ? ", shorter" : ", longer"}.`,
      `Tres barras. ${P.es}: ${p} ${x.unit.es}. ${s.copies} ${s.copies === 1 ? "copia" : "copias"} de ${q} de ${Q.es}: ${s.copies * q}${s.copies * q === p ? ", el mismo largo" : s.copies * q < p ? ", más corta" : ", más larga"}. ${q} de ${Q.es} más una diferencia de ${s.gap}: ${q + s.gap}${q + s.gap === p ? ", el mismo largo" : q + s.gap < p ? ", más corta" : ", más larga"}.`,
    );
  },
  facts: (x) => ({
    numbers: uniq([x.p.value, x.q.value, x.p.value - x.q.value, x.p.value / x.q.value]),
    words: ["more", "times as many", "times", "compare", "difference", "fewer"],
    quantities: [
      { label: x.p.name.en, words: [x.p.name.en] },
      { label: x.q.name.en, words: [x.q.name.en] },
    ],
  }),
};

/** A process in steps: find the unit rate, then scale it. The student picks the operation for each step. */
export const PROCESS_OPS = [
  [
    { id: "div-n", sym: "÷" },
    { id: "mul-n", sym: "×" },
    { id: "sub-n", sym: "−" },
  ],
  [
    { id: "mul-m", sym: "×" },
    { id: "add-m", sym: "+" },
    { id: "div-m", sym: "÷" },
  ],
];
const opValue = (x, id) => (id.endsWith("-n") ? x.n : x.m);
function applyOp(pt, id, x) {
  const v = opValue(x, id);
  if (id.startsWith("div")) return { items: pt.items / v, cost: pt.cost / v };
  if (id.startsWith("mul")) return { items: pt.items * v, cost: pt.cost * v };
  if (id.startsWith("sub")) return { items: pt.items - v, cost: pt.cost - v };
  return { items: pt.items + v, cost: pt.cost + v };
}
const process = {
  controls: () => [],
  init: () => ({ ops: [null, null] }),
  /** The points the chosen operations reach, start first. Stops at the first step not chosen yet. */
  points(x, s) {
    const pts = [{ items: x.n, cost: x.cost }];
    for (const id of s.ops) {
      if (!id) break;
      pts.push(applyOp(pts.at(-1), id, x));
    }
    return pts;
  },
  opLabel: (x, id) => `${PROCESS_OPS.flat().find((o) => o.id === id).sym} ${opValue(x, id)}`,
  evaluate(x, s) {
    const pts = process.points(x, s);
    const step1 = pts[1]?.items === 1;
    const step2 = step1 && pts[2]?.items === x.m;
    const out = {
      solved: step1 && step2 && pts.length === 3,
      unitRate: x.cost / x.n,
      total: (x.cost / x.n) * x.m,
      points: pts,
    };
    if (out.solved) return out;
    if (!s.ops[0] || !step1)
      out.why = reason(
        "step1",
        s.ops[0]
          ? pair(
              `After step 1 you have ${numText(pts[1].items)} ${x.item.en}, not 1.`,
              `Después del paso 1 tienes ${numText(pts[1].items)} ${x.item.es}, no 1.`,
            )
          : pair("Choose an operation for step 1.", "Elige una operación para el paso 1."),
        [
          pair(
            `Step 1 finds the cost of 1 ${x.one.en}.`,
            `El paso 1 encuentra el costo de 1 ${x.one.es}.`,
          ),
          pair(`Which operation takes ${x.n} down to 1?`, `¿Qué operación cambia ${x.n} a 1?`),
          pair(
            `Do the same operation to both rows: the ${x.item.en} and the cost.`,
            `Haz la misma operación en las dos filas: ${x.item.es} y el costo.`,
          ),
        ],
      );
    else
      out.why = reason(
        "step2",
        s.ops[1]
          ? pair(
              `After step 2 you have ${numText(pts[2].items)} ${x.item.en}, not ${x.m}.`,
              `Después del paso 2 tienes ${numText(pts[2].items)} ${x.item.es}, no ${x.m}.`,
            )
          : pair("Choose an operation for step 2.", "Elige una operación para el paso 2."),
        [
          pair(
            `Step 2 starts at 1 ${x.one.en}. You need ${x.m}.`,
            `El paso 2 empieza en 1 ${x.one.es}. Necesitas ${x.m}.`,
          ),
          pair(
            `Which operation takes 1 up to ${x.m} in one step?`,
            `¿Qué operación cambia 1 a ${x.m} en un paso?`,
          ),
          pair(
            `${x.m} ${x.item.en} cost ${x.m} times as much as 1.`,
            `${x.m} ${x.item.es} cuestan ${x.m} veces lo que cuesta 1.`,
          ),
        ],
      );
    return out;
  },
  describe(x, s) {
    const pts = process.points(x, s);
    const one = (p) => p.items === 1;
    const line = (p, k) =>
      k === "en"
        ? `${numText(p.items)} ${one(p) ? `${x.one.en} costs` : `${x.item.en} cost`} $${numText(p.cost)}`
        : `${numText(p.items)} ${one(p) ? `${x.one.es} cuesta` : `${x.item.es} cuestan`} $${numText(p.cost)}`;
    const steps = (k) =>
      pts
        .slice(1)
        .map(
          (p, i) =>
            `${k === "en" ? "Step" : "Paso"} ${i + 1}, ${process.opLabel(x, s.ops[i])}: ${line(p, k)}.`,
        )
        .join(" ");
    return pair(
      `Double number line. Start: ${line(pts[0], "en")}. ${steps("en")}`.trim(),
      `Recta numérica doble. Inicio: ${line(pts[0], "es")}. ${steps("es")}`.trim(),
    );
  },
  facts: (x) => ({
    numbers: uniq([x.n, x.cost, x.cost / x.n, x.m, (x.cost / x.n) * x.m, 1]),
    words: ["unit rate", "per", "each", "divide", "multiply"],
    quantities: [qty(x.item), { label: "cost", words: ["cost", "dollar", "$"] }],
  }),
};

/** Two strategies side by side: a unit rate and a ratio table reach the same answer. */
const strategies = {
  controls: (x) => [
    {
      key: "unit",
      min: 1,
      max: 20,
      label: pair(`cost of 1 ${x.one.en}`, `costo de 1 ${x.one.es}`),
    },
    { key: "k", min: 1, max: 10, label: pair("the scale factor", "el factor de escala") },
  ],
  init: () => ({ unit: 1, k: 1 }),
  evaluate(x, s) {
    const unitOk = s.unit * x.n === x.cost;
    const kOk = s.k * x.n === x.m;
    const unitAnswer = s.unit * x.m;
    const tableAnswer = s.k * x.cost;
    const out = {
      unitOk,
      kOk,
      unitAnswer,
      tableAnswer,
      same: unitAnswer === tableAnswer,
      solved: unitOk && kOk,
      answer: (x.cost / x.n) * x.m,
    };
    if (out.solved) return out;
    if (!unitOk)
      out.why = reason(
        "unit",
        pair(
          `${x.n} ${x.item.en} at $${s.unit} each cost $${s.unit * x.n}, not $${x.cost}.`,
          `${x.n} ${x.item.es} a $${s.unit} cada uno cuestan $${s.unit * x.n}, no $${x.cost}.`,
        ),
        [
          pair(
            `Look at the tape. The ${x.n} equal parts must add up to $${x.cost}.`,
            `Mira la cinta. Las ${x.n} partes iguales deben sumar $${x.cost}.`,
          ),
          pair(
            `Share $${x.cost} equally among ${x.n} ${x.item.en}.`,
            `Reparte $${x.cost} en partes iguales entre ${x.n} ${x.item.es}.`,
          ),
          pair(`Divide: ${x.cost} ÷ ${x.n}.`, `Divide: ${x.cost} ÷ ${x.n}.`),
        ],
      );
    else
      out.why = reason(
        "k",
        pair(
          `The table now shows ${s.k * x.n} ${x.item.en}, not ${x.m}.`,
          `La tabla ahora muestra ${s.k * x.n} ${x.item.es}, no ${x.m}.`,
        ),
        [
          pair(
            `Look at the ${x.item.en} column in the ratio table.`,
            `Mira la columna de ${x.item.es} en la tabla de razones.`,
          ),
          pair(`What number times ${x.n} makes ${x.m}?`, `¿Qué número por ${x.n} da ${x.m}?`),
          pair(
            `Divide: ${x.m} ÷ ${x.n}. Multiply both columns by that number.`,
            `Divide: ${x.m} ÷ ${x.n}. Multiplica las dos columnas por ese número.`,
          ),
        ],
      );
    return out;
  },
  describe(x, s) {
    const ev = strategies.evaluate(x, s);
    return pair(
      `Unit rate: ${x.n} equal parts of $${s.unit} make $${s.unit * x.n}. ${x.m} ${x.item.en} at $${s.unit} each cost $${ev.unitAnswer}. Ratio table: ${x.n} ${x.item.en} cost $${x.cost}; times ${s.k} gives ${x.n * s.k} ${x.item.en} for $${ev.tableAnswer}.`,
      `Tasa unitaria: ${x.n} partes iguales de $${s.unit} hacen $${s.unit * x.n}. ${x.m} ${x.item.es} a $${s.unit} cada uno cuestan $${ev.unitAnswer}. Tabla de razones: ${x.n} ${x.item.es} cuestan $${x.cost}; por ${s.k} da ${x.n * s.k} ${x.item.es} por $${ev.tableAnswer}.`,
    );
  },
  facts: (x) => ({
    numbers: uniq([x.n, x.cost, x.cost / x.n, x.m, x.m / x.n, (x.cost / x.n) * x.m]),
    words: ["unit rate", "ratio table", "scale factor", "same", "different", "multiply", "divide"],
    quantities: [
      { label: "unit rate", words: ["unit rate"] },
      { label: "ratio table", words: ["table"] },
    ],
  }),
};

/** A worked answer with one wrong step: find the step, choose the fix. */
export function workedSteps(x) {
  const w = workedRaw(x);
  const r = (x.rot || 0) % w.options.length;
  return { ...w, options: [...w.options.slice(r), ...w.options.slice(0, r)] };
}
function workedRaw(x) {
  if (x.kind === "ratio-add") {
    const [a, b] = x.base;
    const d = x.targetA - a;
    const right = (b * x.targetA) / a;
    return {
      steps: [
        pair(`The ratio is ${a} to ${b}.`, `La razón es ${a} a ${b}.`),
        pair(
          `${x.targetA} − ${a} = ${d}, so add ${d} to both parts.`,
          `${x.targetA} − ${a} = ${d}, entonces suma ${d} a las dos partes.`,
        ),
        pair(`${b} + ${d} = ${b + d}.`, `${b} + ${d} = ${b + d}.`),
        pair(`Answer: ${x.targetA} to ${b + d}.`, `Respuesta: ${x.targetA} a ${b + d}.`),
      ],
      wrongStep: 1,
      wrong: String(b + d),
      right: String(right),
      options: [String(right), String(b + d), String(b * x.targetA), String(right + b)],
      words: ["multiply", "times", "equivalent", "add"],
    };
  }
  if (x.kind === "rate-flip") {
    const wrongRate = x.n / x.cost;
    const rate = x.cost / x.n;
    return {
      steps: [
        pair(`${x.n} ${x.item.en} cost $${x.cost}.`, `${x.n} ${x.item.es} cuestan $${x.cost}.`),
        pair(
          `Unit rate: ${x.n} ÷ ${x.cost} = ${numText(wrongRate)} dollars per ${x.one.en}.`,
          `Tasa unitaria: ${x.n} ÷ ${x.cost} = ${numText(wrongRate)} dólares por ${x.one.es}.`,
        ),
        pair(
          `${x.m} ${x.item.en} cost ${x.m} × ${numText(wrongRate)} = $${numText(wrongRate * x.m)}.`,
          `${x.m} ${x.item.es} cuestan ${x.m} × ${numText(wrongRate)} = $${numText(wrongRate * x.m)}.`,
        ),
      ],
      wrongStep: 1,
      wrong: numText(wrongRate),
      right: numText(rate),
      options: [numText(rate), numText(wrongRate), numText(x.cost * x.n), numText(x.cost - x.n)],
      words: ["divide", "unit rate", "per", "dollars"],
    };
  }
  // frac-flip: a/b ÷ c/d, the reciprocal taken of the dividend instead of the divisor
  const [a, b] = x.dividend;
  const [c, d] = x.divisor;
  const wrongF = frac(b * c, a * d);
  const rightF = frac(a * d, b * c);
  return {
    steps: [
      pair(`${a}/${b} ÷ ${c}/${d}`, `${a}/${b} ÷ ${c}/${d}`),
      pair(
        `Flip the first fraction: ${b}/${a} × ${c}/${d}.`,
        `Invierte la primera fracción: ${b}/${a} × ${c}/${d}.`,
      ),
      pair(
        `Multiply: ${b * c}/${a * d} = ${fracText(wrongF)}.`,
        `Multiplica: ${b * c}/${a * d} = ${fracText(wrongF)}.`,
      ),
    ],
    wrongStep: 1,
    wrong: fracText(wrongF),
    right: fracText(rightF),
    options: [
      fracText(rightF),
      fracText(wrongF),
      fracText(frac(a * c, b * d)),
      fracText(frac(c * b, d * a + b * c)),
    ],
    words: ["reciprocal", "divisor", "flip", "multiply", "second"],
  };
}
const misconception = {
  controls: () => [],
  init: () => ({ picked: null, fix: null }),
  evaluate(x, s) {
    const w = workedSteps(x);
    const stepOk = s.picked === w.wrongStep;
    const fixOk = stepOk && s.fix === w.right;
    const out = { stepOk, fixOk, solved: stepOk && fixOk, worked: w };
    if (out.solved) return out;
    if (!stepOk)
      out.why = reason(
        "step",
        s.picked == null
          ? pair("Choose the step with the mistake.", "Elige el paso con el error.")
          : pair(
              `Step ${s.picked + 1} is correct. The mistake is in another step.`,
              `El paso ${s.picked + 1} es correcto. El error está en otro paso.`,
            ),
        [
          pair(
            "Check each step. Is the math true? Does it follow the rule?",
            "Revisa cada paso. ¿Las cuentas son correctas? ¿Siguen la regla?",
          ),
          pair(
            "The first wrong step is the one that makes every later step wrong.",
            "El primer paso incorrecto es el que hace que todos los siguientes estén mal.",
          ),
          pair(
            x.kind === "ratio-add"
              ? "Look for the step that adds instead of multiplying."
              : x.kind === "rate-flip"
                ? "Look for the step that divides in the wrong order."
                : "Look for the step that flips a fraction.",
            x.kind === "ratio-add"
              ? "Busca el paso que suma en vez de multiplicar."
              : x.kind === "rate-flip"
                ? "Busca el paso que divide en el orden incorrecto."
                : "Busca el paso que invierte una fracción.",
          ),
        ],
      );
    else
      out.why = reason(
        "fix",
        s.fix == null
          ? pair(
              "Now choose the correct value for that step.",
              "Ahora elige el valor correcto para ese paso.",
            )
          : pair(
              `${s.fix} does not fix step ${w.wrongStep + 1}.`,
              `${s.fix} no corrige el paso ${w.wrongStep + 1}.`,
            ),
        [
          pair("Do the step again the right way.", "Haz el paso otra vez de la forma correcta."),
          pair(
            x.kind === "ratio-add"
              ? "Equivalent ratios multiply both parts by the same number."
              : x.kind === "rate-flip"
                ? "Dollars per item means dollars ÷ items."
                : "Keep the first fraction. Flip the divisor, the second fraction.",
            x.kind === "ratio-add"
              ? "Las razones equivalentes multiplican las dos partes por el mismo número."
              : x.kind === "rate-flip"
                ? "Dólares por artículo significa dólares ÷ artículos."
                : "Deja igual la primera fracción. Invierte el divisor, la segunda fracción.",
          ),
          pair(
            "Work it out on paper, then choose the value that matches.",
            "Resuélvelo en papel y luego elige el valor que coincide.",
          ),
        ],
      );
    return out;
  },
  describe(x, s) {
    const w = workedSteps(x);
    const pick = (k) =>
      s.picked == null
        ? ""
        : k === "en"
          ? ` You marked step ${s.picked + 1}.`
          : ` Marcaste el paso ${s.picked + 1}.`;
    const fix = (k) =>
      s.fix == null ? "" : k === "en" ? ` Your fix: ${s.fix}.` : ` Tu corrección: ${s.fix}.`;
    return pair(
      `A worked answer with ${w.steps.length} steps.${pick("en")}${fix("en")}`,
      `Una respuesta resuelta con ${w.steps.length} pasos.${pick("es")}${fix("es")}`,
    );
  },
  facts(x) {
    const w = workedSteps(x);
    const quantities =
      x.kind === "frac-flip"
        ? [
            { label: "first fraction", words: ["first", "dividend"] },
            { label: "second fraction", words: ["second", "divisor"] },
          ]
        : x.kind === "rate-flip"
          ? [qty(x.item), { label: "dollars", words: ["dollar", "cost", "$"] }]
          : [qty(x.a), qty(x.b)];
    return { numbers: uniq([w.wrongStep + 1, w.right, w.wrong]), words: w.words, quantities };
  },
};

export const KINDS = { ratio, compare, process, strategies, misconception };

/* ------------------------------------------------------------------------------------------------ helpers + state */
function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
function uniq(list) {
  return [...new Set(list.map((v) => (typeof v === "number" ? numText(v) : String(v))))];
}
function qty(q) {
  return { label: q.en, words: q.words || [q.en] };
}
export const kindOf = (task) => {
  const k = KINDS[task?.kind];
  if (!k) throw new Error(`explain-model: unknown kind "${task?.kind}"`);
  return k;
};
/** Apply one control step (+1/-1) within its range. Returns a new state. */
export function stepControl(task, inst, state, key, delta) {
  const c = kindOf(task)
    .controls(inst)
    .find((x) => x.key === key);
  if (!c) return state;
  const v = Math.min(c.max, Math.max(c.min, (Number(state[key]) || 0) + delta));
  return { ...state, [key]: v };
}
/** A saved state made safe for this task and instance (unknown keys dropped, numbers clamped). */
export function cleanState(task, inst, saved) {
  const k = kindOf(task);
  const base = k.init(inst);
  if (!saved || typeof saved !== "object") return base;
  if (task.kind === "process") {
    const ids = PROCESS_OPS.map((g) => g.map((o) => o.id));
    const ops = [0, 1].map((i) => (ids[i].includes(saved.ops?.[i]) ? saved.ops[i] : null));
    if (!ops[0]) ops[1] = null;
    return { ops };
  }
  if (task.kind === "misconception") {
    const w = workedSteps(inst);
    const picked =
      Number.isInteger(saved.picked) && saved.picked >= 0 && saved.picked < w.steps.length
        ? saved.picked
        : null;
    const fix = typeof saved.fix === "string" && w.options.includes(saved.fix) ? saved.fix : null;
    return { picked, fix };
  }
  const out = { ...base };
  for (const c of k.controls(inst))
    if (Number.isInteger(saved[c.key])) out[c.key] = Math.min(c.max, Math.max(c.min, saved[c.key]));
  return out;
}
export const nextInstance = (task, i) => (i + 1) % task.instances.length;

/** Every instance of a task is consistent and solvable inside the controls' ranges. Returns a list of problems. */
export function validateTask(task) {
  const errs = [];
  const k = KINDS[task.kind];
  if (!k) return [`${task.id}: unknown kind ${task.kind}`];
  if (!task.instances?.length || task.instances.length < 3)
    errs.push(`${task.id}: needs at least 3 instances`);
  task.instances.forEach((x, i) => {
    const at = `${task.id}[${i}]`;
    if (k.evaluate(x, k.init(x)).solved) errs.push(`${at}: solved at the start`);
    const sol = solutionState(task, x);
    if (!sol) errs.push(`${at}: no solution inside the control ranges`);
    else if (!k.evaluate(x, sol).solved) errs.push(`${at}: the solution state does not check`);
  });
  return errs;
}
/** The correct state for an instance (tests and validation only; the view never shows it). */
export function solutionState(task, x) {
  const k = kindOf(task);
  const inRange = (s) =>
    k
      .controls(x)
      .every((c) => Number.isInteger(s[c.key]) && s[c.key] >= c.min && s[c.key] <= c.max);
  let s = null;
  if (task.kind === "ratio") s = { a: x.targetA, b: ratio.answer(x) };
  else if (task.kind === "compare")
    s = { copies: x.p.value / x.q.value, gap: x.p.value - x.q.value };
  else if (task.kind === "strategies") s = { unit: x.cost / x.n, k: x.m / x.n };
  else if (task.kind === "process") return { ops: ["div-n", "mul-m"] };
  else if (task.kind === "misconception")
    return { picked: workedSteps(x).wrongStep, fix: workedSteps(x).right };
  return s && inRange(s) ? s : null;
}
export { nm as nameIn };
