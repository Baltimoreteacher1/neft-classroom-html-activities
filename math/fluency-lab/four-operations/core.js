import { decimalDivisionNumbers } from "../decimal-division-numbers.js";

// Four Operations: the math. Pure and dependency-free so the pages, the downloadable materials and the tests
// all use one verified source. Every learner-facing string is a pair built with T(english, spanish).

export const T = (en, es) => ({ en, es });
export const pick = (text, lang) => (text == null ? "" : typeof text === "string" ? text : (text[lang] ?? text.en));

export const OPS = ["addition", "subtraction", "multiplication", "division"];
export const SIGN = { addition: "+", subtraction: "−", multiplication: "×", division: "÷" };
export const OP_NAME = {
  addition: T("Addition", "Suma"),
  subtraction: T("Subtraction", "Resta"),
  multiplication: T("Multiplication", "Multiplicación"),
  division: T("Division", "División"),
};

// Three download / entry levels. A skill's level follows its grade.
export const LEVELS = [
  { id: 1, slug: "foundations", grades: "K–2", name: T("Foundations (Grades K–2)", "Bases (grados K–2)") },
  { id: 2, slug: "building", grades: "3–5", name: T("Building (Grades 3–5)", "Avance (grados 3–5)") },
  { id: 3, slug: "extending", grades: "6–8", name: T("Extending (Grades 6–8)", "Ampliación (grados 6–8)") },
];
export const levelOfGrade = (grade) => (grade <= 2 ? 1 : grade <= 5 ? 2 : 3);

export function rng(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const choose = (r, list) => list[int(r, 0, list.length - 1)];
export const shuffle = (list, r) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const gcd = (a, b) => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
};
const frac = (n, d) => {
  const g = gcd(n, d);
  const sign = d < 0 ? -1 : 1;
  return (d / g) * sign === 1 ? String(n / g) : `${(n / g) * sign}/${Math.abs(d / g)}`;
};
const num = (v) => (v < 0 ? `−${Math.abs(v)}` : String(v));
const par = (v) => (v < 0 ? `(${num(v)})` : String(v));
const dec = (units, places) => (units / 10 ** places).toFixed(places);
const trim = (v) => String(Number(v.toFixed(4)));
const places = (n) => {
  const out = [];
  let scale = 1;
  for (let rest = n; rest > 0; rest = Math.floor(rest / 10), scale *= 10) if (rest % 10) out.unshift((rest % 10) * scale);
  return out.length ? out : [0];
};
const expanded = (n) => places(n).join(" + ");

// Column sum with every carry dropped, and column difference taking the smaller digit from the larger.
const noCarry = (a, b) => {
  let out = 0;
  for (let s = 1; s <= Math.max(a, b); s *= 10) out += (((Math.floor(a / s) % 10) + (Math.floor(b / s) % 10)) % 10) * s;
  return out;
};
const flipColumns = (a, b) => {
  let out = 0;
  for (let s = 1; s <= Math.max(a, b); s *= 10) out += Math.abs((Math.floor(a / s) % 10) - (Math.floor(b / s) % 10)) * s;
  return out;
};

/* Mistake patterns: `name` describes the slip (used in "find the mistake"), `msg` speaks to the learner. */
export const SLIPS = {
  oneOff: { name: T("Counted one too many or one too few", "Contó uno de más o uno de menos"), msg: T("You are only 1 away. When you count on or back, start counting at the next number.", "Te falta o te sobra solo 1. Al contar hacia adelante o atrás, empieza en el número siguiente.") },
  tenOff: { name: T("Was off by exactly one ten", "Se equivocó por una decena exacta"), msg: T("You are exactly 10 away. Check how many tens you have after you add the ones.", "Te equivocaste por exactamente 10. Revisa cuántas decenas tienes después de sumar las unidades.") },
  wrongOp: { name: T("Used a different operation", "Usó otra operación"), msg: T("That is the result of a different operation. Read the sign again and say what it asks you to do.", "Ese es el resultado de otra operación. Lee el signo otra vez y di lo que te pide hacer.") },
  noCarry: { name: T("Forgot the new ten (or hundred) after regrouping", "Olvidó la decena (o centena) nueva al reagrupar"), msg: T("Check regrouping: when a place makes 10 or more, a new unit moves to the next place.", "Revisa al reagrupar: cuando una posición llega a 10 o más, una unidad nueva pasa a la siguiente posición.") },
  flipColumn: { name: T("Took the smaller digit from the larger in each column", "Restó el dígito menor del mayor en cada columna"), msg: T("The order matters in subtraction. If the top digit is too small, regroup one from the next place.", "En la resta importa el orden. Si el dígito de arriba es muy pequeño, reagrupa uno de la posición siguiente.") },
  keptTen: { name: T("Regrouped but did not reduce the next place", "Reagrupó pero no redujo la posición siguiente"), msg: T("After you regroup, the place you took from is one smaller.", "Después de reagrupar, la posición de donde tomaste tiene uno menos.") },
  groupOff: { name: T("Counted one group too many or too few", "Contó un grupo de más o de menos"), msg: T("That is one group off. Count how many groups there are, then how many are in each group.", "Te equivocaste por un grupo. Cuenta cuántos grupos hay y cuántos hay en cada grupo.") },
  partial: { name: T("Left out one of the partial products", "Olvidó uno de los productos parciales"), msg: T("Break both numbers apart and multiply every part by every part. One part is missing.", "Descompón ambos números y multiplica cada parte por cada parte. Falta una parte.") },
  placeShift: { name: T("Put the digits in the wrong place value", "Puso los dígitos en el valor posicional equivocado"), msg: T("The digits are close, but the size is off by a power of ten. Estimate first, then place the digits.", "Los dígitos están cerca, pero el tamaño está mal por una potencia de diez. Estima primero y luego coloca los dígitos.") },
  topBottom: { name: T("Added or subtracted the denominators too", "También sumó o restó los denominadores"), msg: T("Denominators name the size of the pieces. Make equal-size pieces first, then work only with the numerators.", "El denominador dice el tamaño de las partes. Primero haz partes iguales y luego opera solo con los numeradores.") },
  noCommon: { name: T("Did not make a common denominator", "No buscó un denominador común"), msg: T("The pieces are different sizes. Rename both fractions with the same denominator first.", "Las partes tienen distinto tamaño. Primero escribe ambas fracciones con el mismo denominador.") },
  crossed: { name: T("Cross-multiplied instead of multiplying across", "Multiplicó en cruz en vez de multiplicar en línea"), msg: T("To multiply fractions, multiply numerator by numerator and denominator by denominator.", "Para multiplicar fracciones, multiplica numerador por numerador y denominador por denominador.") },
  noFlip: { name: T("Did not use the reciprocal of the divisor", "No usó el recíproco del divisor"), msg: T("Ask how many of the second fraction fit in the first. That is the same as multiplying by its reciprocal.", "Pregunta cuántas veces cabe la segunda fracción en la primera. Es lo mismo que multiplicar por su recíproco.") },
  sign: { name: T("Gave the answer the wrong sign", "Puso el signo equivocado"), msg: T("The size matches, but check the sign. Picture the direction on a number line, or use the sign rule.", "El tamaño coincide, pero revisa el signo. Imagina la dirección en una recta numérica o usa la regla de los signos.") },
  signSizes: { name: T("Ignored the negative signs", "No tomó en cuenta los signos negativos"), msg: T("The signs change the direction. Show each number as a jump left or right before you combine them.", "Los signos cambian la dirección. Muestra cada número como un salto a la izquierda o a la derecha antes de unirlos.") },
  noRemainder: { name: T("Left out the remainder", "Olvidó el residuo"), msg: T("The quotient is right so far. Check what is left over: divisor × quotient + remainder must equal the dividend.", "El cociente va bien. Revisa lo que sobra: divisor × cociente + residuo debe ser igual al dividendo.") },
  bigRemainder: { name: T("Left a remainder big enough for another group", "Dejó un residuo que alcanza para otro grupo"), msg: T("A remainder must be smaller than the divisor. Can you make one more group?", "El residuo debe ser menor que el divisor. ¿Puedes formar un grupo más?") },
  zeroLost: { name: T("Skipped a zero in the quotient", "Se saltó un cero en el cociente"), msg: T("Every place in the quotient needs a digit, even when that digit is 0.", "Cada posición del cociente necesita un dígito, aunque sea 0.") },
};

/* ---------- item builders ---------- */
function item(data) {
  const traps = [];
  for (const [code, value] of data.traps || []) {
    const text = String(value);
    if (value === null || text === "NaN" || (data.kind !== "remainder" && typeof value === "number" && !Number.isFinite(value))) continue;
    if (sameAnswer(text, data.answer, data.kind) || traps.some((t) => sameAnswer(text, t.value, data.kind))) continue;
    traps.push({ code, value: text });
  }
  return { kind: "number", ...data, traps };
}

function addWhole(a, b) {
  const sum = a + b;
  let hint1;
  let hint2;
  let steps;
  let model;
  if (sum <= 20) {
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    const toTen = big < 10 && big + small > 10 ? 10 - big : 0;
    hint1 = toTen ? T(`Can you fill a ten first? Start with ${big}.`, `¿Puedes completar una decena primero? Empieza con ${big}.`) : T(`Start with ${big} and count on.`, `Empieza en ${big} y sigue contando.`);
    hint2 = toTen ? T(`Break ${small} into ${toTen} and the rest. ${big} + ${toTen} = 10.`, `Separa ${small} en ${toTen} y el resto. ${big} + ${toTen} = 10.`) : T(`Make ${small} small jumps forward from ${big}.`, `Haz ${small} saltos pequeños hacia adelante desde ${big}.`);
    steps = toTen
      ? [T(`Start at ${big}.`, `Empieza en ${big}.`), T(`Break ${small} into ${toTen} + ${small - toTen}.`, `Separa ${small} en ${toTen} + ${small - toTen}.`), T(`${big} + ${toTen} = 10.`, `${big} + ${toTen} = 10.`), T(`10 + ${small - toTen} = ${sum}.`, `10 + ${small - toTen} = ${sum}.`)]
      : [T(`Start at ${big}.`, `Empieza en ${big}.`), T(`Count on ${small} more.`, `Cuenta ${small} más.`), T(`${a} + ${b} = ${sum}.`, `${a} + ${b} = ${sum}.`)];
    model = { type: "tenframe", a: big, b: small };
  } else {
    const parts = places(b);
    let running = a;
    steps = [T(`Keep ${a} whole. Break ${b} into ${expanded(b)}.`, `Deja ${a} entero. Descompón ${b} en ${expanded(b)}.`)];
    for (const p of parts) {
      steps.push(T(`${running} + ${p} = ${running + p}.`, `${running} + ${p} = ${running + p}.`));
      running += p;
    }
    hint1 = T("Add equal place values: the greatest place first, or one jump at a time.", "Suma valores posicionales iguales: primero el mayor, o un salto a la vez.");
    hint2 = T(`Break ${b} into ${expanded(b)} and add one part at a time to ${a}.`, `Descompón ${b} en ${expanded(b)} y suma una parte a la vez a ${a}.`);
    model = sum <= 200 ? { type: "blocks", a, b, op: "+" } : { type: "numberline", start: a, jumps: parts };
  }
  return item({ prompt: `${a} + ${b}`, a, b, answer: String(sum), hint1, hint2, steps, model, traps: [["noCarry", noCarry(a, b)], ["wrongOp", Math.abs(a - b)], ["oneOff", sum - 1], ["oneOff", sum + 1], ["tenOff", sum + 10]] });
}

function subWhole(a, b) {
  const diff = a - b;
  let hint1;
  let hint2;
  let steps;
  let model;
  if (a <= 20) {
    hint1 = T(`Think addition: ${b} plus what makes ${a}?`, `Piensa en la suma: ¿${b} más qué es ${a}?`);
    const toTen = a > 10 && b < 10 ? 10 - b : 0;
    hint2 = toTen ? T(`Count up from ${b} to 10 first, then from 10 to ${a}.`, `Cuenta desde ${b} hasta 10 y luego desde 10 hasta ${a}.`) : T(`Start at ${a} and jump back ${b}.`, `Empieza en ${a} y salta ${b} hacia atrás.`);
    steps = toTen
      ? [T(`From ${b} up to 10 is ${toTen}.`, `De ${b} a 10 hay ${toTen}.`), T(`From 10 up to ${a} is ${a - 10}.`, `De 10 a ${a} hay ${a - 10}.`), T(`${toTen} + ${a - 10} = ${diff}.`, `${toTen} + ${a - 10} = ${diff}.`), T(`Check: ${b} + ${diff} = ${a}.`, `Comprueba: ${b} + ${diff} = ${a}.`)]
      : [T(`Start with ${a}.`, `Empieza con ${a}.`), T(`Take away ${b}.`, `Quita ${b}.`), T(`${a} − ${b} = ${diff}.`, `${a} − ${b} = ${diff}.`), T(`Check: ${b} + ${diff} = ${a}.`, `Comprueba: ${b} + ${diff} = ${a}.`)];
    model = { type: "takeaway", a, b };
  } else {
    const parts = places(b);
    let running = a;
    steps = [T(`Break ${b} into ${expanded(b)}.`, `Descompón ${b} en ${expanded(b)}.`)];
    for (const p of parts) {
      steps.push(T(`${running} − ${p} = ${running - p}.`, `${running} − ${p} = ${running - p}.`));
      running -= p;
    }
    steps.push(T(`Check: ${diff} + ${b} = ${a}.`, `Comprueba: ${diff} + ${b} = ${a}.`));
    hint1 = T("Subtract one place at a time, or count up from the smaller number to the larger one.", "Resta una posición a la vez, o cuenta desde el número menor hasta el mayor.");
    hint2 = T(`Break ${b} into ${expanded(b)} and jump back one part at a time from ${a}.`, `Descompón ${b} en ${expanded(b)} y salta hacia atrás una parte a la vez desde ${a}.`);
    model = a <= 200 ? { type: "blocks", a, b, op: "−" } : { type: "numberline", start: a, jumps: parts.map((p) => -p) };
  }
  return item({ prompt: `${a} − ${b}`, a, b, answer: String(diff), hint1, hint2, steps, model, traps: [["flipColumn", flipColumns(a, b)], ["keptTen", a % 10 < b % 10 ? diff + 10 : null], ["wrongOp", a + b], ["oneOff", diff - 1], ["oneOff", diff + 1]] });
}

function decimalItem(op, au, bu, p) {
  const a = dec(au, p[0]);
  const b = dec(bu, p[1]);
  const sym = SIGN[op];
  if (op === "addition" || op === "subtraction") {
    const top = Math.max(p[0], p[1]);
    const x = au * 10 ** (top - p[0]);
    const y = bu * 10 ** (top - p[1]);
    const res = op === "addition" ? x + y : x - y;
    const answer = trim(res / 10 ** top);
    const shifted = op === "addition" ? au + bu : Math.abs(au - bu);
    return item({ prompt: `${a} ${sym} ${b}`, a: Number(a), b: Number(b), answer, hint1: T("Line up the decimal points so tenths meet tenths.", "Alinea los puntos decimales para que los décimos queden con los décimos."), hint2: T(`Write both numbers with ${top} decimal places, then work from the right.`, `Escribe ambos números con ${top} cifras decimales y trabaja desde la derecha.`), steps: [T(`Write them with the same places: ${dec(x, top)} and ${dec(y, top)}.`, `Escríbelos con las mismas cifras: ${dec(x, top)} y ${dec(y, top)}.`), T(`Work with hundredths or tenths: ${x} ${sym} ${y} = ${res}.`, `Trabaja en centésimos o décimos: ${x} ${sym} ${y} = ${res}.`), T(`Put the decimal point back: ${answer}.`, `Vuelve a poner el punto decimal: ${answer}.`)], model: null, traps: [["placeShift", trim(shifted / 10 ** top)], ["wrongOp", trim((op === "addition" ? Math.abs(x - y) : x + y) / 10 ** top)], ["placeShift", trim(res / 10 ** (top - 1))]] });
  }
  const total = p[0] + p[1];
  if (op === "multiplication") {
    const answer = trim((au * bu) / 10 ** total);
    return item({ prompt: `${a} × ${b}`, a: Number(a), b: Number(b), answer, hint1: T("Estimate with whole numbers first. About how big should the product be?", "Estima primero con números enteros. ¿Más o menos qué tan grande será el producto?"), hint2: T(`Multiply ${au} × ${bu}, then use your estimate to place the decimal point.`, `Multiplica ${au} × ${bu} y usa tu estimación para colocar el punto decimal.`), steps: [T(`Multiply as whole numbers: ${au} × ${bu} = ${au * bu}.`, `Multiplica como enteros: ${au} × ${bu} = ${au * bu}.`), T(`The factors have ${total} decimal place(s) in all.`, `Los factores tienen ${total} cifra(s) decimal(es) en total.`), T(`So the product is ${answer}.`, `Entonces el producto es ${answer}.`)], model: null, traps: [["placeShift", trim((au * bu) / 10 ** (total - 1))], ["placeShift", trim((au * bu) / 10 ** (total + 1))], ["wrongOp", trim(Number(a) + Number(b))]] });
  }
  throw new Error(`no decimal builder for ${op}`);
}

function fractionItem(op, [n1, d1], [n2, d2]) {
  const l = (d1 * d2) / gcd(d1, d2);
  const x = n1 * (l / d1);
  const y = n2 * (l / d2);
  const prompt = `${n1}/${d1} ${SIGN[op]} ${n2}/${d2}`;
  if (op === "addition" || op === "subtraction") {
    const res = op === "addition" ? x + y : x - y;
    const answer = frac(res, l);
    const lazy = op === "addition" ? [n1 + n2, d1 + d2] : [n1 - n2, d1 - d2];
    return item({ prompt, kind: "fraction", answer, hint1: T("Are the pieces the same size? Look at the denominators.", "¿Las partes son del mismo tamaño? Mira los denominadores."), hint2: T(`Rename both fractions with denominator ${l}.`, `Escribe ambas fracciones con denominador ${l}.`), steps: [T(`A common denominator of ${d1} and ${d2} is ${l}.`, `Un denominador común de ${d1} y ${d2} es ${l}.`), T(`${n1}/${d1} = ${x}/${l} and ${n2}/${d2} = ${y}/${l}.`, `${n1}/${d1} = ${x}/${l} y ${n2}/${d2} = ${y}/${l}.`), T(`${x}/${l} ${SIGN[op]} ${y}/${l} = ${res}/${l}.`, `${x}/${l} ${SIGN[op]} ${y}/${l} = ${res}/${l}.`), T(`Simplest form: ${answer}.`, `En su forma más simple: ${answer}.`)], model: { type: "strips", parts: [[n1, d1], [n2, d2]] }, traps: [["topBottom", lazy[1] ? frac(lazy[0], lazy[1]) : null], ["noCommon", frac(op === "addition" ? n1 + n2 : n1 - n2, Math.max(d1, d2))], ["wrongOp", frac(op === "addition" ? Math.abs(x - y) : x + y, l)]] });
  }
  if (op === "multiplication") {
    const answer = frac(n1 * n2, d1 * d2);
    return item({ prompt, kind: "fraction", answer, hint1: T(`Read it as "${n1}/${d1} of ${n2}/${d2}". Is the product larger or smaller than ${n2}/${d2}?`, `Léelo como "${n1}/${d1} de ${n2}/${d2}". ¿El producto es mayor o menor que ${n2}/${d2}?`), hint2: T("Multiply the numerators. Then multiply the denominators.", "Multiplica los numeradores. Luego multiplica los denominadores."), steps: [T(`Numerators: ${n1} × ${n2} = ${n1 * n2}.`, `Numeradores: ${n1} × ${n2} = ${n1 * n2}.`), T(`Denominators: ${d1} × ${d2} = ${d1 * d2}.`, `Denominadores: ${d1} × ${d2} = ${d1 * d2}.`), T(`Simplest form: ${answer}.`, `En su forma más simple: ${answer}.`)], model: { type: "area", rows: d1, cols: d2, shadeRows: n1, shadeCols: n2 }, traps: [["crossed", frac(n1 * d2, d1 * n2)], ["wrongOp", frac(x + y, l)], ["topBottom", frac(n1 * n2, l)]] });
  }
  const answer = frac(n1 * d2, d1 * n2);
  return item({ prompt, kind: "fraction", answer, hint1: T(`How many groups of ${n2}/${d2} fit in ${n1}/${d1}?`, `¿Cuántos grupos de ${n2}/${d2} caben en ${n1}/${d1}?`), hint2: T(`Multiply ${n1}/${d1} by the reciprocal of ${n2}/${d2}.`, `Multiplica ${n1}/${d1} por el recíproco de ${n2}/${d2}.`), steps: [T(`The reciprocal of ${n2}/${d2} is ${d2}/${n2}.`, `El recíproco de ${n2}/${d2} es ${d2}/${n2}.`), T(`${n1}/${d1} × ${d2}/${n2} = ${n1 * d2}/${d1 * n2}.`, `${n1}/${d1} × ${d2}/${n2} = ${n1 * d2}/${d1 * n2}.`), T(`Simplest form: ${answer}.`, `En su forma más simple: ${answer}.`)], model: { type: "strips", parts: [[n1, d1], [n2, d2]] }, traps: [["noFlip", frac(n1 * n2, d1 * d2)], ["crossed", frac(d1 * n2, n1 * d2)], ["wrongOp", frac(x - y, l)]] });
}

function integerItem(op, a, b) {
  const sym = SIGN[op];
  const prompt = `${num(a)} ${sym} ${par(b)}`;
  if (op === "addition") {
    const res = a + b;
    return item({ prompt, a, b, answer: String(res), hint1: T("Start at the first number. Which direction does the second number move you?", "Empieza en el primer número. ¿En qué dirección te mueve el segundo?"), hint2: T(`On a number line, start at ${num(a)} and move ${Math.abs(b)} ${b < 0 ? "left" : "right"}.`, `En la recta numérica, empieza en ${num(a)} y avanza ${Math.abs(b)} a la ${b < 0 ? "izquierda" : "derecha"}.`), steps: [T(`Start at ${num(a)}.`, `Empieza en ${num(a)}.`), T(`Adding ${par(b)} moves ${Math.abs(b)} ${b < 0 ? "left" : "right"}.`, `Sumar ${par(b)} mueve ${Math.abs(b)} a la ${b < 0 ? "izquierda" : "derecha"}.`), T(`You land on ${num(res)}.`, `Llegas a ${num(res)}.`)], model: { type: "numberline", start: a, jumps: [b] }, traps: [["sign", -res], ["signSizes", Math.abs(a) + Math.abs(b)], ["wrongOp", a - b]] });
  }
  if (op === "subtraction") {
    const res = a - b;
    return item({ prompt, a, b, answer: String(res), hint1: T("Subtracting a number is the same as adding its opposite.", "Restar un número es lo mismo que sumar su opuesto."), hint2: T(`Rewrite as ${num(a)} + ${par(-b)}.`, `Escríbelo como ${num(a)} + ${par(-b)}.`), steps: [T(`${prompt} = ${num(a)} + ${par(-b)}.`, `${prompt} = ${num(a)} + ${par(-b)}.`), T(`Start at ${num(a)} and move ${Math.abs(b)} ${-b < 0 ? "left" : "right"}.`, `Empieza en ${num(a)} y avanza ${Math.abs(b)} a la ${-b < 0 ? "izquierda" : "derecha"}.`), T(`The difference is ${num(res)}.`, `La diferencia es ${num(res)}.`)], model: { type: "numberline", start: a, jumps: [-b] }, traps: [["sign", -res], ["wrongOp", a + b], ["signSizes", Math.abs(a) - Math.abs(b)]] });
  }
  const res = op === "multiplication" ? a * b : a / b;
  const same = a < 0 === b < 0;
  return item({ prompt, a, b, answer: String(res), hint1: T("Find the size first. Then decide the sign.", "Halla primero el tamaño. Luego decide el signo."), hint2: T("Same signs give a positive result. Different signs give a negative result.", "Signos iguales dan resultado positivo. Signos diferentes dan resultado negativo."), steps: [T(`Sizes: ${Math.abs(a)} ${sym} ${Math.abs(b)} = ${Math.abs(res)}.`, `Tamaños: ${Math.abs(a)} ${sym} ${Math.abs(b)} = ${Math.abs(res)}.`), same ? T("The signs are the same, so the result is positive.", "Los signos son iguales, así que el resultado es positivo.") : T("The signs are different, so the result is negative.", "Los signos son diferentes, así que el resultado es negativo."), T(`Result: ${num(res)}.`, `Resultado: ${num(res)}.`)], model: null, traps: [["sign", -res], ["wrongOp", a + b], ["wrongOp", a - b]] });
}

function groupsItem(groups, size) {
  const total = groups * size;
  const list = Array(groups).fill(size).join(" + ");
  return item({ prompt: `${groups} × ${size}`, a: groups, b: size, answer: String(total), hint1: T(`${groups} × ${size} means ${groups} groups with ${size} in each group.`, `${groups} × ${size} significa ${groups} grupos con ${size} en cada uno.`), hint2: T(`Skip-count by ${size}, one time for each group.`, `Cuenta de ${size} en ${size}, una vez por cada grupo.`), steps: [T(`Make ${groups} groups of ${size}.`, `Forma ${groups} grupos de ${size}.`), T(`Add them: ${list}.`, `Súmalos: ${list}.`), T(`${groups} × ${size} = ${total}.`, `${groups} × ${size} = ${total}.`)], model: { type: "array", rows: groups, cols: size }, traps: [["wrongOp", groups + size], ["groupOff", total - size], ["groupOff", total + size]] });
}

function factMul(a, b) {
  const product = a * b;
  // Split the second factor at 5 (or in half) so the parts are facts a learner is likely to know.
  const first = b > 5 ? 5 : Math.ceil(b / 2);
  const rest = b - first;
  return item({ prompt: `${a} × ${b}`, a, b, answer: String(product), hint1: T(`Picture ${a} rows with ${b} in each row. Can you split the rows into easier parts?`, `Imagina ${a} filas con ${b} en cada una. ¿Puedes separarlas en partes más fáciles?`), hint2: rest ? T(`Split ${b} into ${first} + ${rest}. Find ${a} × ${first} and ${a} × ${rest}.`, `Separa ${b} en ${first} + ${rest}. Halla ${a} × ${first} y ${a} × ${rest}.`) : T(`Think of ${a} groups of ${b}.`, `Piensa en ${a} grupos de ${b}.`), steps: rest ? [T(`Split ${b} into ${first} + ${rest}.`, `Separa ${b} en ${first} + ${rest}.`), T(`${a} × ${first} = ${a * first}.`, `${a} × ${first} = ${a * first}.`), T(`${a} × ${rest} = ${a * rest}.`, `${a} × ${rest} = ${a * rest}.`), T(`${a * first} + ${a * rest} = ${product}.`, `${a * first} + ${a * rest} = ${product}.`)] : [T(`${a} groups of ${b}.`, `${a} grupos de ${b}.`), T(`${a} × ${b} = ${product}.`, `${a} × ${b} = ${product}.`)], model: { type: "array", rows: a, cols: b }, traps: [["wrongOp", a + b], ["groupOff", product - a], ["groupOff", product + a], ["groupOff", product - b]] });
}

function longMul(a, b) {
  const product = a * b;
  const pa = places(a);
  const pb = places(b);
  const parts = [];
  for (const x of pa) for (const y of pb) parts.push([x, y]);
  const missing = parts.length > 2 ? (parts[0][0] * parts[0][1] + parts.at(-1)[0] * parts.at(-1)[1]) : product - parts.at(-1)[0] * parts.at(-1)[1];
  let carryless = 0;
  if (b < 10) for (let s = 1; s <= a; s *= 10) carryless += (((Math.floor(a / s) % 10) * b) % 10) * s;
  return item({ prompt: `${a} × ${b}`, a, b, answer: String(product), hint1: T("Break the numbers into place values and use an area model.", "Descompón los números por valor posicional y usa un modelo de área."), hint2: T(`Multiply each part of ${expanded(a)} by each part of ${expanded(b)}.`, `Multiplica cada parte de ${expanded(a)} por cada parte de ${expanded(b)}.`), steps: [T(`${a} = ${expanded(a)} and ${b} = ${expanded(b)}.`, `${a} = ${expanded(a)} y ${b} = ${expanded(b)}.`), ...parts.map(([x, y]) => T(`${x} × ${y} = ${x * y}.`, `${x} × ${y} = ${x * y}.`)), T(`Add the partial products: ${parts.map(([x, y]) => x * y).join(" + ")} = ${product}.`, `Suma los productos parciales: ${parts.map(([x, y]) => x * y).join(" + ")} = ${product}.`)], model: { type: "areaparts", a: pa, b: pb }, traps: [["partial", missing], ["noCarry", carryless || null], ["placeShift", product * 10], ["wrongOp", a + b]] });
}

function shareItem(groups, size) {
  const total = groups * size;
  return item({ prompt: `${total} ÷ ${groups}`, a: total, b: groups, answer: String(size), hint1: T(`Share ${total} fairly among ${groups} groups. How many does each group get?`, `Reparte ${total} por igual en ${groups} grupos. ¿Cuántos recibe cada grupo?`), hint2: T(`Think: ${groups} groups of what number make ${total}?`, `Piensa: ¿${groups} grupos de qué número forman ${total}?`), steps: [T(`Start with ${total} and ${groups} empty groups.`, `Empieza con ${total} y ${groups} grupos vacíos.`), T("Give one to each group until none are left.", "Da uno a cada grupo hasta que no quede ninguno."), T(`Each group has ${size}, because ${groups} × ${size} = ${total}.`, `Cada grupo tiene ${size}, porque ${groups} × ${size} = ${total}.`)], model: { type: "share", total, groups }, traps: [["wrongOp", total - groups], ["wrongOp", total + groups], ["groupOff", size - 1], ["groupOff", size + 1]] });
}

function factDiv(divisor, quotient) {
  const total = divisor * quotient;
  return item({ prompt: `${total} ÷ ${divisor}`, a: total, b: divisor, answer: String(quotient), hint1: T("Use the related multiplication fact.", "Usa la multiplicación relacionada."), hint2: T(`${divisor} × ? = ${total}`, `${divisor} × ? = ${total}`), steps: [T(`Ask: ${divisor} × ? = ${total}.`, `Pregunta: ${divisor} × ? = ${total}.`), T(`${divisor} × ${quotient} = ${total}.`, `${divisor} × ${quotient} = ${total}.`), T(`So ${total} ÷ ${divisor} = ${quotient}.`, `Entonces ${total} ÷ ${divisor} = ${quotient}.`)], model: { type: "array", rows: divisor, cols: quotient, hideCols: true }, traps: [["wrongOp", total - divisor], ["groupOff", quotient - 1], ["groupOff", quotient + 1]] });
}

// Partial quotients: take away friendly multiples of the divisor until less than one group is left.
function partialQuotients(total, divisor) {
  const steps = [];
  let left = total;
  const chunks = [];
  while (left >= divisor) {
    let scale = 1;
    while (divisor * scale * 10 <= left) scale *= 10;
    const chunk = Math.floor(left / (divisor * scale)) * scale;
    steps.push(T(`${divisor} × ${chunk} = ${divisor * chunk}. ${left} − ${divisor * chunk} = ${left - divisor * chunk}.`, `${divisor} × ${chunk} = ${divisor * chunk}. ${left} − ${divisor * chunk} = ${left - divisor * chunk}.`));
    left -= divisor * chunk;
    chunks.push(chunk);
  }
  return { steps, chunks, left };
}

function longDiv(divisor, quotient, remainder = 0) {
  const total = divisor * quotient + remainder;
  const { steps, chunks } = partialQuotients(total, divisor);
  const withR = remainder > 0;
  const answer = withR ? `${quotient} R ${remainder}` : String(quotient);
  const noZero = String(quotient).includes("0") ? Number(String(quotient).replace("0", "")) : null;
  const traps = withR
    ? [["noRemainder", String(quotient)], ["bigRemainder", `${quotient - 1} R ${remainder + divisor}`], ["groupOff", `${quotient + 1} R ${remainder}`]]
    : [["zeroLost", noZero], ["groupOff", quotient - 1], ["groupOff", quotient + 1], ["placeShift", quotient * 10]];
  return item({ prompt: `${total} ÷ ${divisor}`, a: total, b: divisor, kind: withR ? "remainder" : "number", answer, hint1: T(`How many groups of ${divisor} can you take out at once? Start with tens or hundreds of groups.`, `¿Cuántos grupos de ${divisor} puedes sacar a la vez? Empieza con decenas o centenas de grupos.`), hint2: T(`Subtract friendly multiples of ${divisor} until less than ${divisor} is left${withR ? ", then write what is left after R" : ""}.`, `Resta múltiplos fáciles de ${divisor} hasta que quede menos de ${divisor}${withR ? ", y escribe lo que sobra después de R" : ""}.`), steps: [...steps, T(`Add the chunks: ${chunks.join(" + ")} = ${quotient}${withR ? `, with ${remainder} left over` : ""}.`, `Suma las partes: ${chunks.join(" + ")} = ${quotient}${withR ? `, y sobran ${remainder}` : ""}.`), T(`Check: ${divisor} × ${quotient}${withR ? ` + ${remainder}` : ""} = ${total}.`, `Comprueba: ${divisor} × ${quotient}${withR ? ` + ${remainder}` : ""} = ${total}.`)], model: null, traps });
}

// Use the bank's operands; the bilingual scaffold is shared by the interactive
// practice, worked examples and all packet formats.
export function decimalDivisionItem(a, b, quotient) {
  const answer = trim(quotient);
  const prompt = `${a} ÷ ${b}`;
  const shift = (String(b).split(".")[1] || "").length;
  let steps, hint1, hint2;
  if (shift) {
    const scale = 10 ** shift;
    const aa = trim(a * scale);
    const bb = trim(b * scale);
    hint1 = T("Multiply both operands by the same power of ten so the divisor is whole.", "Multiplica ambos números por la misma potencia de diez para que el divisor sea entero.");
    hint2 = T(`Multiply both by ${scale}: ${aa} ÷ ${bb}. The quotient does not change.`, `Multiplica ambos por ${scale}: ${aa} ÷ ${bb}. El cociente no cambia.`);
    steps = [hint2, T(`Divide ${aa} by ${bb} to get ${answer}.`, `Divide ${aa} entre ${bb} para obtener ${answer}.`)];
  } else {
    const places = Math.max((String(a).split(".")[1] || "").length, (answer.split(".")[1] || "").length);
    const scale = 10 ** places;
    const units = Math.round(a * scale), share = Math.round(quotient * scale);
    const name = places === 2 ? T("hundredths", "centésimos") : places === 1 ? T("tenths", "décimos") : T("ones", "unidades");
    hint1 = T("Estimate: is the share less than one whole? Keep the place value of the pieces.", "Estima: ¿cada parte es menor que una unidad? Conserva el valor posicional de las partes.");
    hint2 = T(`Rename ${a} as ${units} ${name.en}, then share equally among ${b} groups.`, `Expresa ${a} como ${units} ${name.es} y reparte por igual en ${b} grupos.`);
    steps = [hint2, T(`${units} ÷ ${b} = ${share} ${name.en} per group.`, `${units} ÷ ${b} = ${share} ${name.es} por grupo.`),
      T(`Write ${share} ${name.en} as ${answer}, keeping any required zeros.`, `Escribe ${share} ${name.es} como ${answer}, conservando los ceros necesarios.`)];
    if (places) {
      const reduced = frac(share, scale);
      steps.push(T(`Same amount as a fraction: ${answer} = ${share}/${scale}${reduced === `${share}/${scale}` ? "" : ` = ${reduced}`}.`, `La misma cantidad como fracción: ${answer} = ${share}/${scale}${reduced === `${share}/${scale}` ? "" : ` = ${reduced}`}.`));
    }
  }
  steps.push(T(`Check: ${b} × ${answer} = ${a}.`, `Comprueba: ${b} × ${answer} = ${a}.`));
  return item({ prompt, a, b, answer, hint1, hint2, steps, model: null,
    traps: [["placeShift", trim(quotient * 10)], ["placeShift", trim(quotient / 10)], ["wrongOp", trim(a * b)]] });
}

function decimalDiv(r, decimalDivisor) {
  let numbers;
  do { numbers = decimalDivisionNumbers({
    decimalDivisor, decimalQuotient: !decimalDivisor,
    quotientPlaces: decimalDivisor || r() < 0.5 ? 1 : 2,
    maxDivisor: decimalDivisor ? 9 : 12, maxQuotient: 60,
  }, r); } while (Number.isInteger(numbers.a) && Number.isInteger(numbers.b));
  return decimalDivisionItem(numbers.a, numbers.b, numbers.answer);
}

const signed = (r, lo, hi) => (r() < 0.5 ? -1 : 1) * int(r, lo, hi);
const proper = (r, dens) => {
  const d = choose(r, dens);
  let n = int(r, 1, d - 1);
  while (gcd(n, d) > 1) n = int(r, 1, d - 1);
  return [n, d];
};

/* ---------- skills, in teaching order. `bank` names the lab skill whose number range this one matches. ---------- */
const S = (op, id, grade, title, make, bank = null) => ({ op, id, grade, level: levelOfGrade(grade), title, make, bank });

export const SKILLS = [
  S("addition", "add-10", 1, T("Sums to 10", "Sumas hasta 10"), (r) => { const a = int(r, 1, 8); return addWhole(a, int(r, 1, 10 - a)); }, "1:add-10"),
  S("addition", "add-20", 2, T("Make a ten: sums to 20", "Completa diez: sumas hasta 20"), (r) => { const a = int(r, 5, 9); return addWhole(a, int(r, 11 - a, 9)); }, "2:facts-20"),
  S("addition", "add-100", 2, T("Add within 100", "Suma hasta 100"), (r) => addWhole(int(r, 15, 49), int(r, 14, 49)), "2:add-100"),
  S("addition", "add-multi", 4, T("Multi-digit addition", "Suma de varios dígitos"), (r) => addWhole(int(r, 1200, 48999), int(r, 1100, 48999)), "4:add-large"),
  S("addition", "add-decimals", 5, T("Add decimals", "Suma decimales"), (r) => decimalItem("addition", int(r, 11, 98), int(r, 105, 894), [1, 2]), "5:decimal-add"),
  S("addition", "add-fractions", 5, T("Add fractions", "Suma fracciones"), (r) => { const x = proper(r, [2, 3, 4, 5, 6]); let y = proper(r, [3, 4, 6, 8]); while (y[1] === x[1]) y = proper(r, [3, 4, 6, 8]); return fractionItem("addition", x, y); }),
  S("addition", "add-integers", 7, T("Add integers", "Suma números enteros"), (r) => { const a = signed(r, 2, 20); let b = signed(r, 2, 20); if (a > 0 && b > 0) b = -b; return integerItem("addition", a, b); }, "7:integer-add"),

  S("subtraction", "sub-10", 1, T("Subtract within 10", "Resta hasta 10"), (r) => { const a = int(r, 3, 10); return subWhole(a, int(r, 1, a - 1)); }, "1:subtract-10"),
  S("subtraction", "sub-20", 2, T("Subtract within 20", "Resta hasta 20"), (r) => { const b = int(r, 3, 9); return subWhole(int(r, 11, b + 10), b); }, "2:sub-facts-20"),
  S("subtraction", "sub-100", 2, T("Subtract within 100", "Resta hasta 100"), (r) => { const b = int(r, 13, 49); return subWhole(int(r, b + 8, Math.min(99, b + 50)), b); }, "2:subtract-100"),
  S("subtraction", "sub-multi", 4, T("Multi-digit subtraction", "Resta de varios dígitos"), (r) => { const b = int(r, 1100, 24000); return subWhole(int(r, b + 1000, 50000), b); }, "4:subtract-large"),
  S("subtraction", "sub-decimals", 5, T("Subtract decimals", "Resta decimales"), (r) => decimalItem("subtraction", int(r, 51, 98), int(r, 105, 494), [1, 2]), "5:decimal-sub"),
  S("subtraction", "sub-fractions", 5, T("Subtract fractions", "Resta fracciones"), (r) => { let x; let y; do { x = proper(r, [2, 3, 4, 5, 6, 8]); y = proper(r, [3, 4, 6, 8]); } while (x[1] === y[1] || x[0] * y[1] <= y[0] * x[1]); return fractionItem("subtraction", x, y); }),
  S("subtraction", "sub-integers", 7, T("Subtract integers", "Resta números enteros"), (r) => { const a = signed(r, 2, 20); let b = signed(r, 2, 20); if (a > 0 && b > 0) b = -b; return integerItem("subtraction", a, b); }, "7:integer-add"),

  S("multiplication", "mul-groups", 2, T("Equal groups and arrays", "Grupos iguales y arreglos"), (r) => groupsItem(int(r, 2, 5), int(r, 2, 5))),
  S("multiplication", "mul-facts-5", 3, T("Facts with 0 to 5", "Tablas del 0 al 5"), (r) => factMul(int(r, 2, 5), int(r, 2, 10)), "3:mul-0-5"),
  S("multiplication", "mul-facts-9", 3, T("Facts with 6 to 9", "Tablas del 6 al 9"), (r) => factMul(int(r, 6, 9), int(r, 3, 9)), "3:mul-6-9"),
  S("multiplication", "mul-1digit", 4, T("Multi-digit × one digit", "Varios dígitos × un dígito"), (r) => longMul(int(r, 112, 989), int(r, 3, 9)), "4:multiply-1digit"),
  S("multiplication", "mul-2digit", 4, T("Two digits × two digits", "Dos dígitos × dos dígitos"), (r) => longMul(int(r, 13, 89), int(r, 12, 79)), "4:multiply-2digit"),
  S("multiplication", "mul-fractions", 5, T("Multiply fractions", "Multiplica fracciones"), (r) => fractionItem("multiplication", proper(r, [2, 3, 4, 5]), proper(r, [3, 4, 5, 6])), "5:fraction-mul"),
  S("multiplication", "mul-decimals", 6, T("Multiply decimals", "Multiplica decimales"), (r) => decimalItem("multiplication", int(r, 12, 96), int(r, 12, 48), [1, 1]), "6:decimal-ops"),
  S("multiplication", "mul-integers", 7, T("Multiply integers", "Multiplica números enteros"), (r) => { const a = signed(r, 2, 12); let b = signed(r, 2, 12); if (a > 0 && b > 0) b = -b; return integerItem("multiplication", a, b); }, "7:integer-mul"),

  S("division", "div-share", 2, T("Share into equal groups", "Reparte en grupos iguales"), (r) => shareItem(int(r, 2, 5), int(r, 2, 5))),
  S("division", "div-facts", 3, T("Division facts", "Divisiones básicas"), (r) => factDiv(int(r, 2, 9), int(r, 2, 9)), "3:division-facts"),
  S("division", "div-remainder", 4, T("Remainders", "Residuos"), (r) => { const d = int(r, 3, 9); return longDiv(d, int(r, 3, 12), int(r, 1, d - 1)); }),
  S("division", "div-long", 4, T("Divide by one digit", "Divide entre un dígito"), (r) => longDiv(int(r, 2, 9), int(r, 12, 99)), "4:division"),
  S("division", "div-2digit", 6, T("Divide by two digits", "Divide entre dos dígitos"), (r) => longDiv(int(r, 11, 48), int(r, 101, 399)), "6:multi-digit-division"),
  S("division", "div-decimal-quotient", 6, T("Divide decimals by whole numbers", "Divide decimales entre enteros"), (r) => decimalDiv(r, false), "6:decimal-ops"),
  S("division", "div-decimal-divisor", 6, T("Divide by a decimal", "Divide entre un decimal"), (r) => decimalDiv(r, true), "6:decimal-ops"),
  S("division", "div-fractions", 6, T("Divide fractions", "Divide fracciones"), (r) => fractionItem("division", proper(r, [2, 3, 4, 5, 6]), proper(r, [2, 3, 4, 8])), "6:divide-fractions"),
  S("division", "div-integers", 7, T("Divide integers", "Divide números enteros"), (r) => { const b = signed(r, 2, 12); let q = signed(r, 2, 12); if (b > 0 && q > 0) q = -q; return integerItem("division", b * q, b); }, "7:integer-mul"),
];

export const skillsFor = (op) => SKILLS.filter((s) => s.op === op);
export const skillById = (id) => SKILLS.find((s) => s.id === id) || null;
// The best place to begin for a grade: the first skill of that grade, else the last one below it.
export const startSkill = (op, grade) => {
  const list = skillsFor(op);
  return list.find((s) => s.grade === grade) || [...list].reverse().find((s) => s.grade < grade) || list[0];
};

export function make(skill, r) {
  const built = skill.make(r);
  return { ...built, skillId: skill.id, op: skill.op, question: `${built.prompt} = ?` };
}

// A set with no repeated problem. Small skills (a handful of facts) stop early rather than repeat.
export function makeSet(skills, count, seed, exclude = []) {
  const r = rng(seed);
  const seen = new Set(exclude);
  const out = [];
  for (let tries = 0; out.length < count && tries < count * 60; tries += 1) {
    const next = make(skills[out.length % skills.length], r);
    if (seen.has(next.prompt)) continue;
    seen.add(next.prompt);
    out.push(next);
  }
  return out;
}

/* ---------- answers ---------- */
export function parseAnswer(raw, kind = "number") {
  let text = String(raw ?? "").trim().replace(/[−–]/g, "-");
  if (!text) return null;
  if (kind === "remainder") {
    const m = /^(\d+)(?:\s*(?:r|R|remainder|residuo)\s*(\d+))?$/.exec(text.replace(/,/g, ""));
    return m ? [Number(m[1]), Number(m[2] || 0)] : null;
  }
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) text = text.replace(/,/g, "");
  else if (/^-?\d+,\d{1,2}$/.test(text)) text = text.replace(",", ".");
  let m = /^(-)?(\d+)\s+(\d+)\/(\d+)$/.exec(text);
  if (m) return Number(m[4]) ? (m[1] ? -1 : 1) * (Number(m[2]) + Number(m[3]) / Number(m[4])) : null;
  m = /^(-?\d+)\s*\/\s*(-?\d+)$/.exec(text);
  if (m) return Number(m[2]) ? Number(m[1]) / Number(m[2]) : null;
  return /^-?(\d+(\.\d*)?|\.\d+)$/.test(text) ? Number(text) : null;
}

export function sameAnswer(raw, answer, kind = "number") {
  const a = parseAnswer(raw, kind);
  const b = parseAnswer(answer, kind);
  if (a === null || b === null) return false;
  return kind === "remainder" ? a[0] === b[0] && a[1] === b[1] : Math.abs(a - b) < 1e-9;
}

// What a wrong answer suggests. Falls back to a neutral next move when no known pattern fits.
export function diagnose(it, raw) {
  const hit = it.traps.find((t) => sameAnswer(raw, t.value, it.kind));
  if (hit) return { code: hit.code, msg: SLIPS[hit.code].msg };
  if (parseAnswer(raw, it.kind) === null)
    return {
      code: null,
      msg: it.kind === "remainder" ? T("Write the quotient, then R, then the remainder. Example: 7 R 2", "Escribe el cociente, luego R y el residuo. Ejemplo: 7 R 2") : it.kind === "fraction" ? T("Write a fraction like 3/4, a mixed number like 1 1/2, or a whole number.", "Escribe una fracción como 3/4, un número mixto como 1 1/2 o un entero.") : T("Type a number.", "Escribe un número."),
    };
  return { code: null, msg: T("Estimate the size of the answer, then check one step at a time.", "Estima el tamaño de la respuesta y revisa un paso a la vez.") };
}

/* ---------- find the mistake ---------- */
export function errorTask(it, r) {
  const trap = shuffle(it.traps, r).find((t) => parseAnswer(t.value, it.kind) !== null);
  if (!trap) return null;
  const others = shuffle(Object.keys(SLIPS).filter((c) => c !== trap.code && !it.traps.some((t) => t.code === c) && relevant(it, c)), r).slice(0, 2);
  return { wrong: trap.value, code: trap.code, choices: shuffle([trap.code, ...others], r) };
}
const RELEVANT = {
  addition: ["oneOff", "wrongOp", "noCarry", "tenOff"],
  subtraction: ["oneOff", "wrongOp", "flipColumn", "keptTen"],
  multiplication: ["wrongOp", "groupOff", "partial", "placeShift"],
  division: ["wrongOp", "groupOff", "noRemainder", "zeroLost", "placeShift"],
};
function relevant(it, code) {
  if (it.kind === "fraction") return ["topBottom", "noCommon", "crossed", "noFlip", "wrongOp"].includes(code);
  if (String(it.prompt).includes("−") && it.skillId.endsWith("integers")) return ["sign", "signSizes", "wrongOp", "oneOff"].includes(code);
  if (it.skillId.endsWith("integers")) return ["sign", "signSizes", "wrongOp", "oneOff"].includes(code);
  return RELEVANT[it.op].includes(code);
}

/* ---------- strategy choice: several routes, at least one of which does not work ---------- */
export function strategyTask(it, r) {
  const { a, b, op } = it;
  if (it.skillId === "div-decimal-quotient" || it.skillId === "div-decimal-divisor") {
    const scale = 10 ** Math.max((String(a).split(".")[1] || "").length, (String(b).split(".")[1] || "").length, 1);
    return shuffle([
      { works: true, name: T("Related multiplication", "Multiplicación relacionada"), expr: `${b} × ? = ${a}` },
      { works: true, name: T("Scale both by the same amount", "Multiplica ambos por la misma cantidad"), expr: `${trim(a * scale)} ÷ ${trim(b * scale)}` },
      { works: false, name: T("Scale only the dividend", "Multiplica solo el dividendo"), expr: `${trim(a * scale)} ÷ ${b}` },
    ], r);
  }
  if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0) return null;
  let list = null;
  if (op === "addition") {
    const near = b % 10 >= 7 || b % 10 === 0 ? b + ((10 - (b % 10)) % 10 || 10) : b + 10;
    list = [
      [true, T("Break apart one number", "Descomponer un número"), `${a} + ${places(b).join(" + ")}`],
      [true, T("Use a friendly number, then adjust", "Usar un número fácil y ajustar"), `${a} + ${near} − ${near - b}`],
      [false, T("Use a friendly number, then adjust", "Usar un número fácil y ajustar"), `${a} + ${near} + ${near - b}`],
    ];
  } else if (op === "subtraction") {
    const near = b + ((10 - (b % 10)) % 10 || 10);
    list = [
      [true, T("Jump back in parts", "Saltar hacia atrás por partes"), `${a} − ${places(b).join(" − ")}`],
      [true, T("Use a friendly number, then adjust", "Usar un número fácil y ajustar"), `${a} − ${near} + ${near - b}`],
      [false, T("Use a friendly number, then adjust", "Usar un número fácil y ajustar"), `${a} − ${near} − ${near - b}`],
    ];
  } else if (op === "multiplication" && b >= 2) {
    const first = b > 10 ? b - (b % 10 || 10) : Math.ceil(b / 2);
    list = [
      [true, T("Split a factor (distributive property)", "Separar un factor (propiedad distributiva)"), `(${a} × ${first}) + (${a} × ${b - first})`],
      [true, T("Go one group more, then take it away", "Sumar un grupo y luego quitarlo"), `(${a} × ${b + 1}) − ${a}`],
      [false, T("Split both factors", "Separar ambos factores"), `(${a} × ${first}) + ${b - first}`],
    ];
  } else if (op === "division" && it.kind === "number") {
    const q = a / b;
    const first = Math.max(1, Math.floor(q / 2));
    list = [
      [true, T("Related multiplication", "Multiplicación relacionada"), `${b} × ? = ${a}`],
      [true, T("Split the dividend into multiples", "Separar el dividendo en múltiplos"), `(${b * first} ÷ ${b}) + (${a - b * first} ÷ ${b})`],
      [false, T("Split the divisor", "Separar el divisor"), `(${a} ÷ ${Math.floor(b / 2)}) + (${a} ÷ ${b - Math.floor(b / 2)})`],
    ];
  }
  return list && shuffle(list.map(([works, name, expr]) => ({ works, name, expr })), r);
}
