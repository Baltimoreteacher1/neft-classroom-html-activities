// Algebra and statistics models (Grades 7-8): algebra tiles (distributive property), equation balance (the
// Balance Builder's own model), proportional relationships, slope, linear graphs, systems, exponents and
// scatterplots with a trend line. Pure: problem and state are plain JSON.
import * as B from "../../../../algebra-balance-scale/balance-model.js";
import {
  L,
  R,
  clamp,
  fmt,
  parseLinear,
  parseNumber,
  parsePoint,
  q,
  right,
  rng,
  say,
  wrong,
} from "./model-kit.js";

const signed = (n) => (n < 0 ? `−${-n}` : String(n));
const lin = (a, b) => B.sideText(B.side(a, b), "x");

// ── 1. Algebra tiles: distributive property ──────────────────────────────
export const algebraTiles = {
  id: "algebra-tiles",
  grade: 7,
  title: L("Algebra tiles: distributive property", "Fichas algebraicas: propiedad distributiva"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    return { seed, a: r.int(2, 5), b: r.int(1, 3), c: r.sign() * r.int(1, 5) };
  },
  solution: (p) => ({ a: q(p.a * p.b), b: q(p.a * p.c) }),
  start: () => ({ rows: 1, xs: 0, units: 0 }),
  controls: (p, s) => [
    { key: "rows", label: L("Rows (copies)", "Filas (copias)"), min: 1, max: 6, value: s.rows },
    {
      key: "xs",
      label: L("x-tiles in each row", "Fichas x en cada fila"),
      min: 0,
      max: 4,
      value: s.xs,
    },
    {
      key: "units",
      label: L(
        "Unit tiles in each row (− for negative)",
        "Fichas de unidad en cada fila (− para negativas)",
      ),
      min: -6,
      max: 6,
      value: s.units,
    },
  ],
  set(p, s, key, v) {
    const lim = { rows: [1, 6], xs: [0, 4], units: [-6, 6] }[key];
    return { ...s, [key]: clamp(v, lim[0], lim[1]) };
  },
  prompt: (p) => {
    const inner = lin(p.b, p.c);
    return L(
      `Build ${p.a}(${inner}) with tiles. Write it without parentheses.`,
      `Construye ${p.a}(${inner}) con fichas. Escríbelo sin paréntesis.`,
    );
  },
  predict: L(
    "How many x-tiles and how many unit tiles will there be?",
    "¿Cuántas fichas x y cuántas fichas de unidad habrá?",
  ),
  check(p, s, response) {
    if (/[()]/.test(String(response))) return wrong("not-expanded");
    const t = parseLinear(response);
    if (!t) return wrong("unreadable");
    const ans = this.solution(p);
    if (R.eq(t.a, ans.a) && R.eq(t.b, ans.b)) return t.terms <= 2 ? right() : wrong("combine");
    if (R.eq(t.a, ans.a) && R.eq(t.b, q(p.c))) return wrong("first-term-only");
    if (R.eq(t.a, ans.a) && R.eq(t.b, R.neg(ans.b))) return wrong("sign");
    if (R.eq(t.a, q(p.a + p.b)) || R.eq(t.b, q(p.a + p.c))) return wrong("added");
    return wrong();
  },
  explain(p, s, lang) {
    const X = s.rows * s.xs;
    const U = s.rows * s.units;
    const row = lin(s.xs, s.units);
    return lang === "es"
      ? `${s.rows} filas de (${row}): ${X} fichas x y ${Math.abs(U)} fichas de unidad ${U < 0 ? "negativas" : "positivas"}. Total: ${lin(X, U)}.`
      : `${s.rows} rows of (${row}): ${X} x-tiles and ${Math.abs(U)} ${U < 0 ? "negative" : "positive"} unit tiles. Total: ${lin(X, U)}.`;
  },
  feedback: {
    "first-term-only": L(
      "Only the x-term was multiplied. The number outside multiplies EVERY term inside.",
      "Solo multiplicaste el término con x. El número de afuera multiplica CADA término de adentro.",
    ),
    sign: L(
      "Check the sign of the number term. A positive times a negative is negative.",
      "Revisa el signo del término numérico. Un positivo por un negativo es negativo.",
    ),
    added: L(
      "A term was added to the number outside instead of multiplied by it.",
      "Sumaste un término al número de afuera en lugar de multiplicarlo.",
    ),
    "not-expanded": L(
      "Write the expression without parentheses: multiply them out.",
      "Escribe la expresión sin paréntesis: multiplica para quitarlos.",
    ),
    combine: L(
      "Combine like terms so there is one x-term and one number.",
      "Combina términos semejantes: un término con x y un número.",
    ),
  },
  hints: [
    L(
      "Make one row that matches the parentheses. Then copy it.",
      "Haz una fila igual al paréntesis. Luego cópiala.",
    ),
    L(
      "Count all the x-tiles, then all the unit tiles.",
      "Cuenta todas las fichas x y luego todas las fichas de unidad.",
    ),
  ],
  frame: L(
    "There are ___ rows of ___, so I have ___ x-tiles and ___ unit tiles.",
    "Hay ___ filas de ___, así que tengo ___ fichas x y ___ fichas de unidad.",
  ),
};

// ── 2. Equation balance (reuses algebra-balance-scale/balance-model.js) ──
const ratJ = (r) => [r.n, r.d];
const fromJ = ([n, d]) => R.rat(n, d);
const eqToJ = (e) => ({
  l: { a: ratJ(e.l.a), b: ratJ(e.l.b) },
  r: { a: ratJ(e.r.a), b: ratJ(e.r.b) },
});
const eqFromJ = (j) =>
  B.equation(B.side(fromJ(j.l.a), fromJ(j.l.b)), B.side(fromJ(j.r.a), fromJ(j.r.b)));

export const balance = {
  id: "balance",
  grade: 7,
  title: L("Equation balance", "Balanza de ecuaciones"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const x = r.int(-5, 9);
    if (r.next() < 0.6) {
      const a = r.int(2, 6);
      const b = r.sign() * r.int(1, 9);
      return { seed, a, b, c: 0, d: a * x + b, x };
    }
    const c = r.int(1, 3);
    const a = c + r.int(1, 4);
    const b = r.sign() * r.int(1, 9);
    return { seed, a, b, c, d: (a - c) * x + b, x };
  },
  equationOf: (p) => B.equation(B.side(p.a, p.b), B.side(p.c, p.d)),
  solution: (p) => q(p.x),
  start(p) {
    return { eq: eqToJ(this.equationOf(p)), history: [], last: null };
  },
  controls: () => [],
  set: (p, s) => s,
  /** The moves offered as buttons: the canonical next step plus legal moves a student often tries. */
  actions(p, s) {
    const e = eqFromJ(s.eq);
    const out = [];
    const add = (move) => {
      const id = `${move.op}|${move.amount.a.n}/${move.amount.a.d}|${move.amount.b.n}/${move.amount.b.d}`;
      if (!out.some((m) => m.id === id) && B.applyMove(e, move).ok)
        out.push({ id, move, label: B.moveText(move, "x") });
    };
    const step = B.nextStep(e);
    if (step.move) {
      add(step.move);
      const k = step.move.amount;
      const flip = { "+": "−", "−": "+", "×": "÷", "÷": "×" }[step.move.op];
      add({ op: flip, amount: k });
    }
    for (const n of [1, 2, 3]) add({ op: "−", amount: B.side(0, n) });
    const list = out
      .slice(0, 4)
      .map(({ id, label }) => ({
        id,
        label: L(`${label} on both sides`, `${label} en los dos lados`),
      }));
    if (s.history.length) list.push({ id: "undo", label: L("Undo", "Deshacer") });
    return list;
  },
  act(p, s, id) {
    if (id === "undo") {
      const history = s.history.slice(0, -1);
      return { eq: s.history[s.history.length - 1], history, last: null };
    }
    const e = eqFromJ(s.eq);
    const [op, a, b] = id.split("|");
    const [an, ad] = a.split("/").map(Number);
    const [bn, bd] = b.split("/").map(Number);
    const move = { op, amount: B.side(R.rat(an, ad), R.rat(bn, bd)) };
    const done = B.applyMove(e, move);
    if (!done.ok) return s;
    return {
      eq: eqToJ(done.eq),
      history: [...s.history, s.eq].slice(-12),
      last: B.classifyMove(e, move),
    };
  },
  current: (s) => eqFromJ(s.eq),
  prompt(p) {
    const t = B.eqText(this.equationOf(p), "x");
    return L(
      `Keep the scale balanced. Do the same thing to both sides to get x alone in ${t}. What is x?`,
      `Mantén la balanza equilibrada. Haz lo mismo en los dos lados para dejar x sola en ${t}. ¿Cuánto vale x?`,
    );
  },
  predict: L(
    "Guess: is x positive or negative? Big or small?",
    "Adivina: ¿x es positiva o negativa? ¿Grande o pequeña?",
  ),
  check(p, s, response) {
    const t = parseNumber(response);
    if (!t) return wrong("unreadable");
    if (R.eq(t, q(p.x))) return right();
    const net = p.a - p.c;
    if (R.eq(t, R.div(q(p.d + p.b), q(net)))) return wrong("same-op");
    if (R.eq(t, R.sub(R.div(q(p.d), q(net)), q(p.b)))) return wrong("divide-part");
    if (p.c > 0 && R.eq(t, R.div(q(p.d - p.b), q(p.a + p.c)))) return wrong("x-sign");
    return wrong();
  },
  explain(p, s, lang) {
    const e = eqFromJ(s.eq);
    const text = B.eqText(e, "x");
    const alone = B.isolated(e);
    const note =
      s.last && s.last !== "ok"
        ? say(
            L(
              " That last move kept the balance but moved x farther from being alone.",
              " Ese último paso mantuvo el equilibrio, pero alejó a x de quedar sola.",
            ),
            lang,
          )
        : "";
    const lead =
      lang === "es"
        ? `La balanza muestra ${text}; está equilibrada.`
        : `The scale shows ${text}; it is balanced.`;
    const done = alone ? say(L(" x is alone.", " x está sola."), lang) : "";
    return lead + done + note;
  },
  feedback: {
    "same-op": L(
      "The number next to x was moved with the same operation instead of the inverse. Undo it with the opposite operation.",
      "Moviste el número junto a x con la misma operación en lugar de la inversa. Deshazlo con la operación opuesta.",
    ),
    "divide-part": L(
      "Only part of a side was divided. Divide the WHOLE side, or clear the number term first.",
      "Dividiste solo una parte de un lado. Divide TODO el lado o quita primero el término numérico.",
    ),
    "x-sign": L(
      "The x-terms were combined with the wrong sign. Subtract the smaller x-term from both sides.",
      "Combinaste los términos con x con el signo equivocado. Resta el término x menor de los dos lados.",
    ),
  },
  hints: [
    L(
      "Clear the x-terms from one side, then the number next to x.",
      "Quita los términos con x de un lado y luego el número junto a x.",
    ),
    L(
      "Last, divide both sides by the number in front of x.",
      "Por último, divide los dos lados entre el número que multiplica a x.",
    ),
  ],
  frame: L(
    "I did ___ to both sides because ___, so x = ___.",
    "Hice ___ en los dos lados porque ___, así que x = ___.",
  ),
};

// ── 3. Proportional relationships: table ↔ graph ↔ y = kx ────────────────
export const proportional = {
  id: "proportional",
  grade: 7,
  title: L("Proportional relationships", "Relaciones proporcionales"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const d = r.pick([1, 2, 3]);
    let n = r.int(1, 8);
    if (n % d === 0 && d > 1) n += 1;
    return { seed, n, d };
  },
  k: (p) => q(p.n, p.d),
  table(p) {
    return [1, 2, 3, 4].map((i) => ({ x: i * p.d, y: i * p.n }));
  },
  solution(p) {
    return this.k(p);
  },
  start: () => ({ rise: 1, run: 1 }),
  controls: (p, s) => [
    { key: "rise", label: L("Line rises (up)", "La recta sube"), min: 0, max: 12, value: s.rise },
    {
      key: "run",
      label: L("for every (across)", "por cada (horizontal)"),
      min: 1,
      max: 6,
      value: s.run,
    },
  ],
  set: (p, s, key, v) => ({ ...s, [key]: key === "rise" ? clamp(v, 0, 12) : clamp(v, 1, 6) }),
  prompt: (p) => {
    const rows = proportional
      .table(p)
      .map((t) => `(${t.x}, ${t.y})`)
      .join(", ");
    return L(
      `The table shows ${rows}. Fit a line through the origin. What is k in y = kx?`,
      `La tabla muestra ${rows}. Ajusta una recta que pase por el origen. ¿Cuánto vale k en y = kx?`,
    );
  },
  predict: L(
    "Is k more than 1 or less than 1? How can you tell from the table?",
    "¿k es mayor o menor que 1? ¿Cómo lo sabes con la tabla?",
  ),
  hits(p, s) {
    const m = q(s.rise, s.run);
    return this.table(p).filter((t) => R.eq(R.mul(m, q(t.x)), q(t.y))).length;
  },
  check(p, s, response) {
    const t = parseNumber(response);
    if (!t) return wrong("unreadable");
    const k = this.k(p);
    if (R.eq(t, k)) return right();
    if (R.eq(t, R.div(R.ONE, k))) return wrong("inverted");
    const first = this.table(p)[0];
    if (R.eq(t, q(first.y - first.x))) return wrong("additive");
    return wrong();
  },
  explain(p, s, lang) {
    const m = fmt(q(s.rise, s.run));
    const h = this.hits(p, s);
    return lang === "es"
      ? `Tu recta es y = ${m}x. Pasa por ${h} de los 4 puntos de la tabla.`
      : `Your line is y = ${m}x. It passes through ${h} of the 4 table points.`;
  },
  feedback: {
    inverted: L(
      "That is x ÷ y. The constant k is y ÷ x: how much y for one x.",
      "Eso es x ÷ y. La constante k es y ÷ x: cuánto y por cada x.",
    ),
    additive: L(
      "That is a difference. In a proportional relationship, y is a multiple of x.",
      "Esa es una diferencia. En una relación proporcional, y es un múltiplo de x.",
    ),
  },
  hints: [
    L(
      "Make the line pass through every table point.",
      "Haz que la recta pase por todos los puntos de la tabla.",
    ),
    L("Divide any y by its x.", "Divide cualquier y entre su x."),
  ],
  frame: L(
    "For every 1 in x, y grows by ___, so k = ___.",
    "Por cada 1 en x, y crece ___, así que k = ___.",
  ),
};

// ── 4. Slope (rise over run) ─────────────────────────────────────────────
export const slope = {
  id: "slope",
  grade: 8,
  title: L("Slope: rise over run", "Pendiente: elevación sobre avance"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const x1 = r.int(-6, 0);
    const y1 = r.int(-6, 2);
    const run = r.int(1, 6);
    let rise = r.sign() * r.int(1, 6);
    if (Math.abs(rise) === run && r.next() < 0.5) rise += rise > 0 ? 1 : -1;
    return { seed, x1, y1, x2: x1 + run, y2: y1 + rise };
  },
  solution: (p) => q(p.y2 - p.y1, p.x2 - p.x1),
  start: () => ({ run: 0, rise: 0 }),
  controls: (p, s) => [
    { key: "run", label: L("Run (across)", "Avance (horizontal)"), min: -8, max: 8, value: s.run },
    {
      key: "rise",
      label: L("Rise (up or down)", "Elevación (arriba o abajo)"),
      min: -10,
      max: 10,
      value: s.rise,
    },
  ],
  set: (p, s, key, v) => ({ ...s, [key]: key === "run" ? clamp(v, -8, 8) : clamp(v, -10, 10) }),
  prompt: (p) =>
    L(
      `Walk from P ${`(${signed(p.x1)}, ${signed(p.y1)})`} to Q ${`(${signed(p.x2)}, ${signed(p.y2)})`}: run first, then rise. What is the slope?`,
      `Camina de P (${signed(p.x1)}, ${signed(p.y1)}) a Q (${signed(p.x2)}, ${signed(p.y2)}): primero el avance y luego la elevación. ¿Cuál es la pendiente?`,
    ),
  predict: L(
    "Will the slope be positive or negative? Steep or flat?",
    "¿La pendiente será positiva o negativa? ¿Empinada o plana?",
  ),
  check(p, s, response) {
    const t = parseNumber(response);
    if (!t) return wrong("unreadable");
    const m = this.solution(p);
    if (R.eq(t, m)) return right();
    if (R.eq(t, R.div(R.ONE, m))) return wrong("inverted");
    if (R.eq(t, R.neg(m))) return wrong("sign");
    if (R.eq(t, R.div(q(-1), m))) return wrong("inverted");
    return wrong();
  },
  explain(p, s, lang) {
    const at = [p.x1 + s.run, p.y1 + s.rise];
    const reached = at[0] === p.x2 && at[1] === p.y2;
    const tail = reached ? say(L(" You reached Q.", " Llegaste a Q."), lang) : "";
    const ratio = s.run ? ` ${s.rise}/${s.run} = ${fmt(q(s.rise, s.run))}.` : "";
    return lang === "es"
      ? `Desde P: avance ${s.run}, elevación ${s.rise}; estás en (${signed(at[0])}, ${signed(at[1])}).${ratio}${tail}`
      : `From P: run ${s.run}, rise ${s.rise}; you are at (${signed(at[0])}, ${signed(at[1])}).${ratio}${tail}`;
  },
  feedback: {
    inverted: L(
      "That is run over rise. Slope is rise over run: up or down first in the fraction, across on the bottom.",
      "Eso es avance sobre elevación. La pendiente es elevación sobre avance: lo vertical arriba y lo horizontal abajo.",
    ),
    sign: L(
      "The size is right but the sign is not. Does the line go up or down from left to right?",
      "El tamaño es correcto pero el signo no. ¿La recta sube o baja de izquierda a derecha?",
    ),
  },
  hints: [
    L(
      "Move the run until you are right below or above Q. Then move the rise.",
      "Mueve el avance hasta estar justo debajo o encima de Q. Luego mueve la elevación.",
    ),
    L(
      "Slope = rise ÷ run. Down is a negative rise.",
      "Pendiente = elevación ÷ avance. Bajar es una elevación negativa.",
    ),
  ],
  frame: L(
    "The line rises ___ for a run of ___, so the slope is ___.",
    "La recta sube ___ por un avance de ___, así que la pendiente es ___.",
  ),
};

// ── 5. Linear equation graphs: y = mx + b ────────────────────────────────
export const linearGraph = {
  id: "linear-graph",
  grade: 8,
  title: L("Graph a linear equation", "Graficar una ecuación lineal"),
  answer: "state",
  generate(seed) {
    const r = rng(seed);
    const run = r.pick([1, 1, 2, 3]);
    let rise = r.sign() * r.int(1, 4);
    if (run > 1 && Math.abs(rise) % run === 0) rise += 1;
    return { seed, rise, run, b: r.int(-5, 5) };
  },
  m: (p) => q(p.rise, p.run),
  solution(p) {
    return { m: this.m(p), b: q(p.b) };
  },
  start: () => ({ b: 0, rise: 1, run: 1 }),
  controls: (p, s) => [
    {
      key: "b",
      label: L("Where the line crosses the y-axis", "Donde la recta cruza el eje y"),
      min: -8,
      max: 8,
      value: s.b,
    },
    { key: "rise", label: L("Rise", "Elevación"), min: -6, max: 6, value: s.rise },
    { key: "run", label: L("Run", "Avance"), min: 1, max: 4, value: s.run },
  ],
  set(p, s, key, v) {
    const lim = { b: [-8, 8], rise: [-6, 6], run: [1, 4] }[key];
    return { ...s, [key]: clamp(v, lim[0], lim[1]) };
  },
  equationText(m, b) {
    const mt = R.eq(m, R.ONE) ? "" : R.eq(m, q(-1)) ? "−" : fmt(m);
    const bt = b.n === 0 ? "" : b.n > 0 ? ` + ${fmt(b)}` : ` − ${fmt(R.neg(b))}`;
    if (R.isZero(m)) return `y = ${fmt(b)}`;
    return `y = ${mt}x${bt}`;
  },
  prompt(p) {
    const t = this.equationText(this.m(p), q(p.b));
    return L(`Make the graph of ${t}.`, `Haz la gráfica de ${t}.`);
  },
  predict: L(
    "Will the line go up or down from left to right? Where will it cross the y-axis?",
    "¿La recta sube o baja de izquierda a derecha? ¿Dónde cruzará el eje y?",
  ),
  check(p, s) {
    const m = this.m(p);
    const mine = q(s.rise, s.run);
    const slopeOk = R.eq(mine, m);
    const bOk = s.b === p.b;
    if (slopeOk && bOk) return right();
    if (R.isInt(m) && s.b === m.n && R.eq(mine, q(p.b))) return wrong("swapped-mb");
    if (bOk && R.eq(mine, R.neg(m))) return wrong("slope-sign");
    if (bOk && R.eq(mine, R.div(R.ONE, m))) return wrong("inverted");
    if (slopeOk) return wrong("intercept");
    if (bOk) return wrong("slope");
    return wrong();
  },
  explain(p, s, lang) {
    const m = q(s.rise, s.run);
    const t = this.equationText(m, q(s.b));
    return lang === "es"
      ? `Tu recta cruza el eje y en (0, ${signed(s.b)}) y sube ${s.rise} por cada ${s.run} de avance: ${t}.`
      : `Your line crosses the y-axis at (0, ${signed(s.b)}) and rises ${s.rise} for every run of ${s.run}: ${t}.`;
  },
  feedback: {
    "swapped-mb": L(
      "The slope and the y-intercept are switched. In y = mx + b, m is the number with x.",
      "La pendiente y la intersección con el eje y están cambiadas. En y = mx + b, m es el número con x.",
    ),
    "slope-sign": L(
      "The steepness is right but the line tilts the wrong way.",
      "La inclinación es correcta, pero la recta va en la dirección contraria.",
    ),
    inverted: L("Rise and run are switched.", "La elevación y el avance están cambiados."),
    intercept: L(
      "The slope is right. Check where the line crosses the y-axis.",
      "La pendiente es correcta. Revisa dónde cruza el eje y.",
    ),
    slope: L(
      "The y-intercept is right. Check the slope.",
      "La intersección con el eje y es correcta. Revisa la pendiente.",
    ),
  },
  hints: [
    L(
      "b tells where the line crosses the y-axis. Set that first.",
      "b dice dónde cruza la recta el eje y. Ajústalo primero.",
    ),
    L(
      "m = rise ÷ run. A fraction slope like 2/3 means up 2, across 3.",
      "m = elevación ÷ avance. Una pendiente como 2/3 significa subir 2 y avanzar 3.",
    ),
  ],
  frame: L(
    "The line starts at ___ on the y-axis and goes ___ for every ___ across.",
    "La recta empieza en ___ sobre el eje y y va ___ por cada ___ de avance.",
  ),
};

// ── 6. Systems of linear equations ───────────────────────────────────────
export const systems = {
  id: "systems",
  grade: 8,
  title: L("Systems of equations", "Sistemas de ecuaciones"),
  answer: "state",
  generate(seed) {
    const r = rng(seed);
    for (;;) {
      const x0 = r.int(-5, 5);
      const y0 = r.int(-5, 5);
      const m1 = r.int(-3, 3);
      let m2 = r.int(-3, 3);
      if (m2 === m1) m2 = m1 === 3 ? -2 : m1 + 1;
      const b1 = y0 - m1 * x0;
      const b2 = y0 - m2 * x0;
      if (Math.abs(b1) <= 9 && Math.abs(b2) <= 9) return { seed, x0, y0, m1, b1, m2, b2 };
    }
  },
  solution: (p) => [p.x0, p.y0],
  start: () => ({ x: 0, y: 0 }),
  controls: (p, s) => [
    { key: "x", label: L("Point x", "x del punto"), min: -10, max: 10, value: s.x },
    { key: "y", label: L("Point y", "y del punto"), min: -10, max: 10, value: s.y },
  ],
  set: (p, s, key, v) => ({ ...s, [key]: clamp(v, -10, 10) }),
  lineText: (m, b) => linearGraph.equationText(q(m), q(b)),
  prompt(p) {
    const a = this.lineText(p.m1, p.b1);
    const b = this.lineText(p.m2, p.b2);
    return L(
      `Move the point to where ${a} and ${b} meet.`,
      `Mueve el punto a donde se cruzan ${a} y ${b}.`,
    );
  },
  predict: L(
    "Which quadrant do you think the lines meet in?",
    "¿En qué cuadrante crees que se cruzan las rectas?",
  ),
  onLine: (m, b, x, y) => y === m * x + b,
  check(p, s) {
    const on1 = this.onLine(p.m1, p.b1, s.x, s.y);
    const on2 = this.onLine(p.m2, p.b2, s.x, s.y);
    if (on1 && on2) return right();
    if (s.x === p.y0 && s.y === p.x0) return wrong("swapped");
    if (on1 || on2) return wrong("one-line");
    return wrong();
  },
  explain(p, s, lang) {
    const on1 = this.onLine(p.m1, p.b1, s.x, s.y);
    const on2 = this.onLine(p.m2, p.b2, s.x, s.y);
    const which =
      on1 && on2
        ? L("both lines", "las dos rectas")
        : on1
          ? L("line 1 only", "solo la recta 1")
          : on2
            ? L("line 2 only", "solo la recta 2")
            : L("neither line", "ninguna recta");
    return lang === "es"
      ? `El punto está en (${signed(s.x)}, ${signed(s.y)}). Está sobre ${which.es}.`
      : `The point is at (${signed(s.x)}, ${signed(s.y)}). It is on ${which.en}.`;
  },
  feedback: {
    "one-line": L(
      "That point is on one line but not the other. A solution must make BOTH equations true.",
      "Ese punto está en una recta pero no en la otra. Una solución debe cumplir LAS DOS ecuaciones.",
    ),
    swapped: L("The x and y values are switched.", "Los valores de x y y están cambiados."),
  },
  hints: [
    L("Trace each line. Where do they cross?", "Sigue cada recta. ¿Dónde se cruzan?"),
    L("Test your point in both equations.", "Prueba tu punto en las dos ecuaciones."),
  ],
  frame: L(
    "The point ___ makes both equations true because ___.",
    "El punto ___ cumple las dos ecuaciones porque ___.",
  ),
};

// ── 7. Exponents ─────────────────────────────────────────────────────────
export const exponents = {
  id: "exponents",
  grade: 8,
  title: L("Exponents", "Exponentes"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    if (r.next() < 0.5) return { seed, mode: "eval", base: r.int(2, 5), n: r.int(0, 4) };
    return { seed, mode: "product", base: r.int(2, 5), m: r.int(2, 4), n: r.int(2, 4) };
  },
  solution: (p) => (p.mode === "eval" ? q(p.base ** p.n) : q(p.m + p.n)),
  start: () => ({ factors: 0 }),
  controls: (p, s) => [
    {
      key: "factors",
      label: L("Factors in the chain", "Factores en la cadena"),
      min: 0,
      max: 8,
      value: s.factors,
    },
  ],
  set: (p, s, key, v) => ({ factors: clamp(v, 0, 8) }),
  prompt: (p) =>
    p.mode === "eval"
      ? L(
          `Build ${p.base}^${p.n} as repeated multiplication. What is its value?`,
          `Construye ${p.base}^${p.n} como multiplicación repetida. ¿Cuál es su valor?`,
        )
      : L(
          `Build ${p.base}^${p.m} · ${p.base}^${p.n} as one chain of factors. ${p.base}^${p.m} · ${p.base}^${p.n} = ${p.base}^? Type the exponent.`,
          `Construye ${p.base}^${p.m} · ${p.base}^${p.n} como una cadena de factores. ${p.base}^${p.m} · ${p.base}^${p.n} = ${p.base}^? Escribe el exponente.`,
        ),
  predict: L(
    "Will the result be bigger or smaller than you first think? Make a guess.",
    "¿El resultado será mayor o menor de lo que piensas? Haz una predicción.",
  ),
  check(p, s, response) {
    const t = parseNumber(response);
    if (!t) return wrong("unreadable");
    if (R.eq(t, this.solution(p))) return right();
    if (p.mode === "eval") {
      if (R.eq(t, q(p.base * p.n))) return wrong("base-times-exponent");
      if (p.n === 0 && R.isZero(t)) return wrong("zero-power");
      if (R.eq(t, q(p.n ** p.base))) return wrong("swapped");
      return wrong();
    }
    if (R.eq(t, q(p.m * p.n))) return wrong("multiplied-exponents");
    if (R.eq(t, q(p.base ** (p.m + p.n)))) return wrong("value-not-exponent");
    return wrong();
  },
  explain(p, s, lang) {
    const n = s.factors;
    const chain = n ? Array(n).fill(p.base).join(" × ") : "1";
    return lang === "es"
      ? `La cadena tiene ${n} factores de ${p.base}: ${chain} = ${p.base ** n}. Es ${p.base}^${n}.`
      : `The chain has ${n} factors of ${p.base}: ${chain} = ${p.base ** n}. That is ${p.base}^${n}.`;
  },
  feedback: {
    "base-times-exponent": L(
      "The base was multiplied by the exponent. An exponent counts how many times the base is a FACTOR.",
      "Multiplicaste la base por el exponente. El exponente cuenta cuántas veces la base es FACTOR.",
    ),
    "zero-power": L(
      "Any nonzero number to the power 0 is not 0. Think: dividing a power by itself.",
      "Un número distinto de cero elevado a 0 no es 0. Piensa: dividir una potencia entre sí misma.",
    ),
    swapped: L(
      "The base and the exponent are switched.",
      "La base y el exponente están cambiados.",
    ),
    "multiplied-exponents": L(
      "The exponents were multiplied. Count all the factors in the chain instead.",
      "Multiplicaste los exponentes. Mejor cuenta todos los factores de la cadena.",
    ),
    "value-not-exponent": L(
      "That is the value. The question asks for the exponent.",
      "Ese es el valor. La pregunta pide el exponente.",
    ),
  },
  hints: [
    L("Build the chain one factor at a time.", "Construye la cadena un factor a la vez."),
    L(
      "The exponent is the number of factors in the chain.",
      "El exponente es el número de factores de la cadena.",
    ),
  ],
  frame: L(
    "There are ___ factors of ___, so the answer is ___.",
    "Hay ___ factores de ___, así que la respuesta es ___.",
  ),
};

// ── 8. Scatterplot with a movable trend line ─────────────────────────────
const NOISE = [
  [1, -1, 2, 0, -2, 1, -1, 0, 2, -2],
  [-2, 1, 0, 2, -1, -1, 2, 0, 1, -2],
  [0, 2, -1, -2, 1, 0, -1, 2, -2, 1],
];
const SLOPES = [
  [1, 2],
  [1, 1],
  [3, 2],
  [2, 1],
  [-1, 2],
  [-1, 1],
  [-3, 2],
  [-2, 1],
];
/** Least-squares slope and intercept, exact. */
export function leastSquares(points) {
  const n = q(points.length);
  const sx = points.reduce((a, p) => R.add(a, q(p.x)), R.ZERO);
  const sy = points.reduce((a, p) => R.add(a, p.y), R.ZERO);
  const mx = R.div(sx, n);
  const my = R.div(sy, n);
  let num = R.ZERO;
  let den = R.ZERO;
  for (const p of points) {
    const dx = R.sub(q(p.x), mx);
    num = R.add(num, R.mul(dx, R.sub(p.y, my)));
    den = R.add(den, R.mul(dx, dx));
  }
  const m = R.div(num, den);
  return { m, b: R.sub(my, R.mul(m, mx)) };
}

export const scatterplot = {
  id: "scatterplot",
  grade: 8,
  title: L("Scatterplot and trend line", "Diagrama de dispersión y recta de tendencia"),
  answer: "state",
  generate(seed) {
    const r = rng(seed);
    const [sn, sd] = r.pick(SLOPES);
    const b = sn > 0 ? r.int(2, 6) : r.int(22, 26);
    return { seed, sn, sd, b, noise: r.int(0, NOISE.length - 1) };
  },
  points(p) {
    return NOISE[p.noise].map((e, i) => {
      const x = i + 1;
      return { x, y: R.add(R.add(R.mul(q(p.sn, p.sd), q(x)), q(p.b)), q(e)) };
    });
  },
  solution(p) {
    return leastSquares(this.points(p));
  },
  start: () => ({ b: 15, rise: 0, run: 1 }),
  controls: (p, s) => [
    {
      key: "b",
      label: L("Line height at x = 0", "Altura de la recta en x = 0"),
      min: 0,
      max: 30,
      value: s.b,
    },
    { key: "rise", label: L("Rise", "Elevación"), min: -6, max: 6, value: s.rise },
    { key: "run", label: L("Run", "Avance"), min: 1, max: 4, value: s.run },
  ],
  set(p, s, key, v) {
    const lim = { b: [0, 30], rise: [-6, 6], run: [1, 4] }[key];
    return { ...s, [key]: clamp(v, lim[0], lim[1]) };
  },
  /** Mean residual (points minus line) and slope gap from the least-squares line. */
  fit(p, s) {
    const pts = this.points(p);
    const m = q(s.rise, s.run);
    const resid = pts.reduce(
      (a, pt) => R.add(a, R.sub(pt.y, R.add(R.mul(m, q(pt.x)), q(s.b)))),
      R.ZERO,
    );
    const mean = R.div(resid, q(pts.length));
    const ls = leastSquares(pts);
    return { mean, slopeGap: R.sub(m, ls.m), ls, m };
  },
  /** Tolerances: slope within 1/2 of the least-squares slope, mean residual within 3/2 of zero. */
  tol: { slope: q(1, 2), mean: q(3, 2) },
  prompt: () =>
    L(
      "Move the trend line so it fits the data: about as many points above it as below, following their direction.",
      "Mueve la recta de tendencia para que se ajuste a los datos: más o menos tantos puntos arriba como abajo, siguiendo su dirección.",
    ),
  predict: L(
    "Do the points go up or down from left to right? Is the trend strong?",
    "¿Los puntos suben o bajan de izquierda a derecha? ¿La tendencia es fuerte?",
  ),
  check(p, s) {
    const { mean, slopeGap, ls, m } = this.fit(p, s);
    const slopeOk = R.cmp(R.abs(slopeGap), this.tol.slope) <= 0;
    const meanOk = R.cmp(R.abs(mean), this.tol.mean) <= 0;
    if (slopeOk && meanOk) return right();
    if (R.sign(m) !== R.sign(ls.m)) return wrong("wrong-direction");
    if (!slopeOk) return wrong(R.cmp(R.abs(m), R.abs(ls.m)) > 0 ? "too-steep" : "too-flat");
    return wrong(R.sign(mean) > 0 ? "too-low" : "too-high");
  },
  explain(p, s, lang) {
    const pts = this.points(p);
    const m = q(s.rise, s.run);
    let above = 0;
    let below = 0;
    for (const pt of pts) {
      const c = R.cmp(pt.y, R.add(R.mul(m, q(pt.x)), q(s.b)));
      if (c > 0) above += 1;
      if (c < 0) below += 1;
    }
    const eq = linearGraph.equationText(m, q(s.b));
    return lang === "es"
      ? `Tu recta es ${eq}. ${above} puntos quedan arriba y ${below} abajo.`
      : `Your line is ${eq}. ${above} points are above it and ${below} are below.`;
  },
  feedback: {
    "wrong-direction": L(
      "The line tilts the opposite way from the data.",
      "La recta se inclina al revés que los datos.",
    ),
    "too-steep": L(
      "The line is steeper than the cloud of points.",
      "La recta está más empinada que la nube de puntos.",
    ),
    "too-flat": L(
      "The line is flatter than the cloud of points.",
      "La recta está más plana que la nube de puntos.",
    ),
    "too-low": L(
      "Most of the points are above the line. Move it up.",
      "La mayoría de los puntos están arriba de la recta. Súbela.",
    ),
    "too-high": L(
      "Most of the points are below the line. Move it down.",
      "La mayoría de los puntos están debajo de la recta. Bájala.",
    ),
  },
  hints: [
    L(
      "First match the direction, then slide the line up or down.",
      "Primero iguala la dirección y luego sube o baja la recta.",
    ),
    L(
      "Count the points above and below. Try to balance them.",
      "Cuenta los puntos arriba y abajo. Intenta equilibrarlos.",
    ),
  ],
  frame: L(
    "My line has slope ___ because the data ___, and it has about the same points above and below.",
    "Mi recta tiene pendiente ___ porque los datos ___, y tiene más o menos los mismos puntos arriba y abajo.",
  ),
};
