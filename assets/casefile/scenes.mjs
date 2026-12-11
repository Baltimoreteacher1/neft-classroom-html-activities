// Case File scene descriptors: the single source for every explainer (web stage, rendered video, transcript).
// Pure data + arithmetic, no DOM. Numbers are computed here and checked by tools/casefile-scenes.test.mjs;
// the stage only draws what a descriptor says. A descriptor never grades a student answer.
//
// Descriptor: { id, band, topic, facts, steps:[{ say:{en,es}, tag?:{en,es}, items:[...] }], help:{en,es} }
// Items (viewBox 640x360): dots, box, ransom, tag, ring, arrow, text. Text may be a string or {en,es}.

export const VIEW = { w: 640, h: 360 };

// Grade-band visual treatments. Grade 6 is the only band exercised on the site today; the others are tokens for reuse.
export const BANDS = {
  "K-2": { id: "K-2", wall: "#e8e2d2", ink: "#2a2a30", accent: "#c8362f", paper: "#fffdf6", radius: 18, pace: 1.35, motion: "bounce" },
  "3-5": { id: "3-5", wall: "#d9dde3", ink: "#23232a", accent: "#b8282f", paper: "#fbfaf4", radius: 10, pace: 1.1, motion: "slap" },
  "6-8": { id: "6-8", wall: "#c9ced6", ink: "#18181c", accent: "#b2181e", paper: "#f4f1e8", radius: 3, pace: 1, motion: "slap" },
};

// Lessons never touched by this layer (Joel's call on Units 1 and 10; docs/rive/LEDGER.md; RIVE_PLAN.md gap table).
export const EXCLUDED_UNITS = [1, 10];
export const EXCLUDED_ROOTS = ["mstar-practice", "fluency-adventures", "language-studio"];

const pair = (en, es) => ({ en, es });

// ---------------------------------------------------------------- templates
const T = {};

T["equivalent-ratio"] = ({ a = 2, b = 3, k = 3 } = {}) => ({
  topic: "ratios",
  facts: { a, b, k, scaled: [a * k, b * k] },
  steps: [
    { say: pair(`One batch uses ${a} scoops of blue and ${b} scoops of yellow. The ratio is ${a} to ${b}.`, `Una tanda usa ${a} cucharadas de azul y ${b} de amarillo. La razón es ${a} a ${b}.`),
      tag: pair("one batch", "una tanda"),
      items: [{ k: "dots", x: 70, y: 150, cols: a, rows: 1, fill: "navy", gap: 34 }, { k: "dots", x: 70, y: 210, cols: b, rows: 1, fill: "yellow", gap: 34 }, { k: "ransom", text: `${a}:${b}`, x: 400, y: 150 }] },
    { say: pair(`Make ${k} batches. Every batch gets ${a} blue and ${b} yellow, so nothing changes in how the colors compare.`, `Hagan ${k} tandas. Cada tanda lleva ${a} de azul y ${b} de amarillo, así que la comparación de colores no cambia.`),
      tag: pair(`${k} batches`, `${k} tandas`),
      items: [{ k: "dots", x: 70, y: 150, cols: a * k, rows: 1, fill: "navy", gap: 34, from: a }, { k: "dots", x: 70, y: 210, cols: b * k, rows: 1, fill: "yellow", gap: 34, from: b }] },
    { say: pair(`Now there are ${a * k} blue and ${b * k} yellow. The ratio ${a}:${b} equals ${a * k}:${b * k}.`, `Ahora hay ${a * k} de azul y ${b * k} de amarillo. La razón ${a}:${b} es igual a ${a * k}:${b * k}.`),
      items: [{ k: "ransom", text: `${a}:${b} = ${a * k}:${b * k}`, x: 130, y: 300, red: true }, { k: "ring", x: 330, y: 300, rx: 210, ry: 34 }] },
  ],
  help: pair("Ask: \"What stayed the same when we made more batches?\" Let your student say it before you do.", "Pregunte: «¿Qué se mantuvo igual cuando hicimos más tandas?» Deje que su estudiante lo diga primero."),
});

T["percent-whole"] = ({ part = 42, pct = 60 } = {}) => {
  const box = part / (pct / 10); // value of one tenth
  const whole = box * 10;
  return {
    topic: "percent",
    facts: { part, pct, box, whole },
    steps: [
      { say: pair(`A sale price of $${part} is ${pct}% of the original price. We want the original.`, `Un precio de oferta de $${part} es el ${pct}% del precio original. Queremos el original.`),
        tag: pair("sale price", "precio de oferta"),
        items: [{ k: "ransom", text: `$${part}`, x: 60, y: 90 }, { k: "text", text: pair(`= ${pct}% of the original`, `= ${pct}% del original`), x: 250, y: 120, size: 22, italic: true }] },
      { say: pair("Draw the whole as ten equal boxes. Each box is ten percent.", "Dibujen el entero como diez cajas iguales. Cada caja es el diez por ciento."),
        items: Array.from({ length: 10 }, (_, i) => ({ k: "box", x: 40 + i * 56, y: 190, w: 52, h: 56, fill: i < pct / 10 ? "yellow" : "paper" })) },
      { say: pair(`${pct / 10} boxes hold $${part}, so one box holds $${box}.`, `${pct / 10} cajas contienen $${part}, así que una caja contiene $${box}.`),
        tag: pair(`1 box = $${box}`, `1 caja = $${box}`),
        items: [{ k: "ring", x: 40 + (pct / 10) * 28, y: 218, rx: (pct / 10) * 28 + 6, ry: 40 }] },
      { say: pair(`Ten boxes of $${box} make $${whole}. The original price was $${whole}.`, `Diez cajas de $${box} suman $${whole}. El precio original era $${whole}.`),
        items: [{ k: "ransom", text: `$${whole}`, x: 230, y: 310, red: true }] },
    ],
    help: pair("Ask: \"How much is one box worth, and how do you know?\" Do not give the original price.", "Pregunte: «¿Cuánto vale una caja y cómo lo sabe?» No dé el precio original."),
  };
};

T["distributive"] = ({ n = 3, x = "x", m = 4 } = {}) => ({
  topic: "distributive-property",
  facts: { n, x, m, expanded: `${n}${x} + ${n * m}` },
  steps: [
    { say: pair(`Picture ${n}(${x} + ${m}) as a rectangle that is ${n} tall and ${x} + ${m} wide.`, `Imaginen ${n}(${x} + ${m}) como un rectángulo de ${n} de alto y ${x} + ${m} de ancho.`),
      items: [{ k: "box", x: 100, y: 100, w: 300, h: 140, fill: "paper", label: `${n}` }, { k: "ransom", text: `${n}(${x}+${m})`, x: 430, y: 120 }] },
    { say: pair(`Cut it into two rectangles: one ${n} by ${x}, and one ${n} by ${m}.`, `Córtenlo en dos rectángulos: uno de ${n} por ${x} y otro de ${n} por ${m}.`),
      items: [{ k: "box", x: 100, y: 100, w: 200, h: 140, fill: "navy", label: `${n}${x}` }, { k: "box", x: 300, y: 100, w: 100, h: 140, fill: "yellow", label: `${n * m}` }] },
    { say: pair(`The areas add: ${n}${x} + ${n * m}. So ${n}(${x} + ${m}) = ${n}${x} + ${n * m}.`, `Las áreas se suman: ${n}${x} + ${n * m}. Entonces ${n}(${x} + ${m}) = ${n}${x} + ${n * m}.`),
      items: [{ k: "ransom", text: `${n}${x} + ${n * m}`, x: 130, y: 300, red: true }] },
  ],
  help: pair("Ask: \"Where do you see the 3 times x in the picture?\" Point, do not tell.", "Pregunte: «¿Dónde ve el 3 por x en el dibujo?» Señale, no diga."),
});

T["balance-equation"] = ({ add = 3, total = 8 } = {}) => ({
  topic: "equations",
  facts: { add, total, solution: total - add },
  steps: [
    { say: pair(`The equation x + ${add} = ${total} is a balanced scale. Both sides weigh the same.`, `La ecuación x + ${add} = ${total} es una balanza equilibrada. Ambos lados pesan lo mismo.`),
      items: [{ k: "box", x: 70, y: 190, w: 200, h: 60, fill: "navy", label: `x + ${add}` }, { k: "box", x: 370, y: 190, w: 200, h: 60, fill: "yellow", label: `${total}` }, { k: "text", text: "=", x: 320, y: 232, size: 40 }, { k: "box", x: 60, y: 256, w: 520, h: 10, fill: "ink" }, { k: "poly", pts: [[320, 270], [300, 300], [340, 300]], fill: "ink" }] },
    { say: pair(`Take ${add} away from both sides. The scale stays balanced.`, `Quiten ${add} de ambos lados. La balanza sigue equilibrada.`),
      tag: pair(`− ${add} on both sides`, `− ${add} en ambos lados`),
      items: [{ k: "arrow", x1: 170, y1: 150, x2: 170, y2: 185 }, { k: "arrow", x1: 470, y1: 150, x2: 470, y2: 185 }] },
    { say: pair(`Now x alone balances ${total - add}. So x = ${total - add}.`, `Ahora x sola equilibra ${total - add}. Entonces x = ${total - add}.`),
      items: [{ k: "ransom", text: `x = ${total - add}`, x: 220, y: 345, red: true }] },
  ],
  help: pair("Ask: \"If we do something to one side, what must we do to the other?\"", "Pregunte: «Si hacemos algo a un lado, ¿qué debemos hacer al otro?»"),
});

const lcmOf = (p, q) => { let g = p, h = q; while (h) [g, h] = [h, g % h]; return (p / g) * q; };
T["lcm"] = ({ p = 4, q = 6 } = {}) => {
  const L = lcmOf(p, q);
  const mult = (v) => Array.from({ length: L / v }, (_, i) => v * (i + 1));
  const row = (v, y, fill) => mult(v).map((m, i) => ({ k: "box", x: 60 + (m / L) * 480 - 40, y, w: 70, h: 44, fill: m === L ? "yellow" : fill, label: `${m}` }));
  return {
    topic: "least-common-multiple",
    facts: { p, q, lcm: L, multiplesP: mult(p), multiplesQ: mult(q) },
    steps: [
      { say: pair(`List multiples of ${p}: ${mult(p).join(", ")}.`, `Anoten los múltiplos de ${p}: ${mult(p).join(", ")}.`), items: row(p, 110, "navy") },
      { say: pair(`List multiples of ${q}: ${mult(q).join(", ")}.`, `Anoten los múltiplos de ${q}: ${mult(q).join(", ")}.`), items: row(q, 200, "paper") },
      { say: pair(`The first number in both lists is ${L}. That is the least common multiple.`, `El primer número en ambas listas es ${L}. Ese es el mínimo común múltiplo.`),
        tag: pair("least common multiple", "mínimo común múltiplo"), items: [{ k: "ring", x: 60 + 480 - 40 + 35, y: 155, rx: 52, ry: 110 }, { k: "ransom", text: `${L}`, x: 270, y: 310, red: true }] },
    ],
    help: pair("Ask: \"Which number shows up in both lists first?\"", "Pregunte: «¿Cuál número aparece primero en ambas listas?»"),
  };
};

T["trapezoid-area"] = ({ b1 = 4, b2 = 8, h = 3 } = {}) => {
  const area = ((b1 + b2) * h) / 2;
  const u = 28, x0 = 70, y0 = 110, off = ((b2 - b1) / 2) * u, H = h * u;
  // Trapezoid: long base b2 on the bottom, short base b1 on top. Its 180-degree turn sits on the right slanted side.
  const trap = [[x0, y0 + H], [x0 + b2 * u, y0 + H], [x0 + off + b1 * u, y0], [x0 + off, y0]];
  const turned = [[x0 + off + b1 * u, y0], [x0 + off + b1 * u + b2 * u, y0], [x0 + b2 * u + b1 * u, y0 + H], [x0 + b2 * u, y0 + H]];
  return {
    topic: "area",
    facts: { b1, b2, h, parallelogram: (b1 + b2) * h, area },
    steps: [
      { say: pair(`A trapezoid has bases ${b1} and ${b2} and height ${h}.`, `Un trapecio tiene bases de ${b1} y ${b2} y una altura de ${h}.`),
        items: [{ k: "poly", pts: trap, fill: "navy" }, { k: "text", text: `${b1}`, x: x0 + off + (b1 * u) / 2 - 6, y: y0 - 8, size: 22 }, { k: "text", text: `${b2}`, x: x0 + (b2 * u) / 2 - 6, y: y0 + H + 26, size: 22 }, { k: "text", text: `h = ${h}`, x: 8, y: y0 + H / 2, size: 20 }] },
      { say: pair(`Make a second copy and turn it around. The two fit together into a parallelogram.`, `Hagan una segunda copia y denle la vuelta. Las dos encajan y forman un paralelogramo.`),
        items: [{ k: "poly", pts: turned, fill: "yellow" }, { k: "text", text: `${b2}`, x: x0 + off + b1 * u + (b2 * u) / 2 - 6, y: y0 - 8, size: 22 }] },
      { say: pair(`The parallelogram is ${b1 + b2} by ${h}, which is ${(b1 + b2) * h}. One trapezoid is half: ${area}.`, `El paralelogramo mide ${b1 + b2} por ${h}, es decir ${(b1 + b2) * h}. Un trapecio es la mitad: ${area}.`),
        items: [{ k: "text", text: pair(`${b1 + b2} × ${h} = ${(b1 + b2) * h}, half is ${area}`, `${b1 + b2} × ${h} = ${(b1 + b2) * h}, la mitad es ${area}`), x: 70, y: 270, size: 22 }, { k: "ransom", text: `${area}`, x: 280, y: 330, red: true }] },
    ],
    help: pair("Ask: \"Why did we use two trapezoids?\"", "Pregunte: «¿Por qué usamos dos trapecios?»"),
  };
};

T["fraction-division"] = ({ whole = 3, d = 2 } = {}) => ({
  topic: "fraction-division",
  facts: { whole, d, result: whole * d },
  steps: [
    { say: pair(`How many halves fit in ${whole}? That is ${whole} ÷ 1/${d}.`, `¿Cuántas mitades caben en ${whole}? Eso es ${whole} ÷ 1/${d}.`),
      items: Array.from({ length: whole }, (_, i) => ({ k: "box", x: 70 + i * 170, y: 140, w: 160, h: 60, fill: "paper" })) },
    { say: pair(`Cut every whole into ${d} equal parts.`, `Corten cada entero en ${d} partes iguales.`),
      items: Array.from({ length: whole * d }, (_, i) => ({ k: "box", x: 70 + i * (170 / d), y: 140, w: 170 / d - 8, h: 60, fill: i % 2 ? "yellow" : "navy" })) },
    { say: pair(`Count the parts: ${whole * d}. So ${whole} ÷ 1/${d} = ${whole * d}.`, `Cuenten las partes: ${whole * d}. Entonces ${whole} ÷ 1/${d} = ${whole * d}.`),
      items: [{ k: "ransom", text: `${whole * d}`, x: 280, y: 290, red: true }] },
  ],
  help: pair("Ask: \"Why are there more pieces than wholes?\"", "Pregunte: «¿Por qué hay más pedazos que enteros?»"),
});

T["mean-leveling"] = ({ data = [2, 3, 4, 7] } = {}) => {
  const mean = data.reduce((s, v) => s + v, 0) / data.length;
  return {
    topic: "mean",
    facts: { data, mean },
    steps: [
      { say: pair(`Four stacks of blocks: ${data.join(", ")}.`, `Cuatro torres de bloques: ${data.join(", ")}.`),
        items: data.map((v, i) => ({ k: "dots", x: 120 + i * 120, y: 300, cols: 1, rows: v, fill: "navy", gap: 30, up: true })) },
      { say: pair("Share blocks from the tall stacks to the short ones until every stack is the same height.", "Pasen bloques de las torres altas a las bajas hasta que todas tengan la misma altura."),
        items: [{ k: "arrow", x1: 80, y1: 285 - (mean - 1) * 30, x2: 580, y2: 285 - (mean - 1) * 30 }] },
      { say: pair(`Every stack ends with ${mean} blocks. The mean is ${mean}.`, `Cada torre queda con ${mean} bloques. La media es ${mean}.`),
        items: [{ k: "ransom", text: `mean = ${mean}`, x: 330, y: 70, red: true }] },
    ],
    help: pair("Ask: \"What would you move first, and why?\"", "Pregunte: «¿Qué movería primero y por qué?»"),
  };
};

export const TEMPLATE_IDS = Object.keys(T);

// Lesson -> template. Topic-matched only; an unmapped lesson gets nothing (documented in the coverage matrix).
export const LESSON_TEMPLATE = {
  "3-1": "equivalent-ratio", "3-3": "equivalent-ratio", "3-5": "equivalent-ratio", "3-9": "equivalent-ratio",
  "4-5": "percent-whole",
  "5-3": "trapezoid-area",
  "6-7": "lcm", "6-12": "lcm",
  "6-8": "distributive", "6-14": "distributive", "6-15": "distributive",
  "6-9": "fraction-division", "6-11": "fraction-division",
  "8-1": "balance-equation", "8-2": "balance-equation",
  "2-8": "mean-leveling",
};

// Family-case-file already holds lesson 4-5 as $42 = 60%; the template reproduces the same numbers on purpose.
export function lessonUnit(id) { return Number(String(id).split("-")[0]); }
export function isExcludedLesson(id) { return EXCLUDED_UNITS.includes(lessonUnit(id)); }

export function buildScene(templateId, params, band = "6-8") {
  const make = T[templateId];
  if (!make) throw new Error(`casefile: unknown template ${templateId}`);
  const s = make(params);
  return { id: templateId, band, ...s };
}

export function sceneForLesson(lessonId, band = "6-8") {
  if (isExcludedLesson(lessonId)) return null;
  const t = LESSON_TEMPLATE[lessonId];
  return t ? buildScene(t, undefined, band) : null;
}

const LANGS = ["en", "es"];
const textOf = (v) => (typeof v === "string" ? [v, v] : LANGS.map((l) => v?.[l]));

// Structural validation shared by tests and the stage. Returns a list of problems (empty = valid).
export function validateScene(s) {
  const bad = [];
  if (!s?.id || !s.topic || !Array.isArray(s.steps) || !s.steps.length) return ["missing id, topic or steps"];
  s.steps.forEach((st, i) => {
    for (const l of LANGS) if (!st.say?.[l]) bad.push(`step ${i}: say.${l} missing`);
    for (const it of st.items || []) {
      if (!["dots", "box", "ransom", "tag", "ring", "arrow", "text", "poly"].includes(it.k)) bad.push(`step ${i}: unknown item ${it.k}`);
      if (it.text !== undefined && textOf(it.text).some((t) => !t)) bad.push(`step ${i}: item text missing a language`);
      for (const key of ["x", "y", "x1", "x2", "y1", "y2"]) if (it[key] !== undefined && !(it[key] >= 0 && it[key] <= (key[0] === "y" ? VIEW.h : VIEW.w))) bad.push(`step ${i}: ${it.k}.${key} off the stage`);
    }
  });
  for (const l of LANGS) if (!s.help?.[l]) bad.push(`help.${l} missing`);
  return bad;
}

export { textOf };
