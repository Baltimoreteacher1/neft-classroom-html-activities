// Keep · Change · Flip for Math Studio's Understand stage (lesson 6-1). The registry calls `kcfExamples` to turn the
// authored problems in data/math-studio/keep-change-flip.json into checked records; the page calls `kcfFigure` to draw
// them. Every record is proved two ways at build time, with exact rationals: the shortcut (keep the first number,
// change ÷ to ×, flip the second) must equal the quotient, and the bar model must show that same quotient. A problem
// that is not one of the two shapes the model can draw is refused, so the page never shows a model that disagrees
// with the numbers beside it.
import { Rat } from "./rational.mjs";

const SHAPE = /^(\d+)(?:\/(\d+))?$/;

function parse(text, label) {
  const m = SHAPE.exec(String(text).trim());
  if (!m || BigInt(m[1]) === 0n || (m[2] !== undefined && BigInt(m[2]) === 0n))
    throw new Error(
      `Keep-Change-Flip: ${label} "${text}" is not a positive whole number or fraction`,
    );
  return [Number(m[1]), Number(m[2] ?? 1)];
}

const rat = ([n, d]) => new Rat(BigInt(n), BigInt(d));
const pair = (r) => [Number(r.n), Number(r.d)];

/**
 * Check one authored problem and return everything the page needs.
 * "fit": whole ÷ unit fraction (how many 1/n fit in w). "share": fraction ÷ whole number (how much in each of k shares).
 */
function example(spec, lessonId) {
  const where = `${lessonId} ${spec.dividend} ÷ ${spec.divisor}`;
  const a = parse(spec.dividend, `${where}: dividend`);
  const b = parse(spec.divisor, `${where}: divisor`);
  const quotient = rat(a).div(rat(b));
  const flipped = [b[1], b[0]];
  const product = rat(a).mul(rat(flipped));
  if (!product.eq(quotient))
    throw new Error(`Keep-Change-Flip: ${where}: the shortcut disagrees with the quotient`);

  let model;
  if (a[1] === 1 && b[0] === 1 && b[1] > 1) {
    const count = a[0] * b[1];
    model = { kind: "fit", wholes: a[0], parts: b[1], count };
    if (!rat([count, 1]).eq(quotient))
      throw new Error(`Keep-Change-Flip: ${where}: the model counts ${count}`);
  } else if (b[1] === 1 && b[0] > 1) {
    const cells = a[1] * b[0];
    const shaded = a[0] * b[0];
    model = { kind: "share", cells, shaded, groups: b[0], perGroup: a[0] };
    if (!rat([model.perGroup, cells]).eq(quotient))
      throw new Error(`Keep-Change-Flip: ${where}: each share is ${model.perGroup}/${cells}`);
  } else {
    throw new Error(
      `Keep-Change-Flip: ${where}: the model draws only whole ÷ unit fraction and fraction ÷ whole number`,
    );
  }
  return { dividend: a, divisor: b, flipped, answer: pair(quotient), model };
}

/** The checked examples for one lesson, or null when the lesson has none. */
export function kcfExamples(spec, lessonId) {
  if (!spec) return null;
  if (!Array.isArray(spec.examples) || spec.examples.length < 2)
    throw new Error(`Keep-Change-Flip: ${lessonId} needs at least two examples`);
  return { examples: spec.examples.map((s) => example(s, lessonId)) };
}

const fracText = ([n, d]) => (d === 1 ? String(n) : `${n}/${d}`);
const plural = (n, one, many) => (n === 1 ? one : many);

/** A number as the page draws it: stacked when it is a fraction (or was just flipped), plain when it is whole. */
const fr = ([n, d], force = false) =>
  d === 1 && !force
    ? `<span class="ms-kcf__num">${n}</span>`
    : `<span class="ms-fr" aria-hidden="true"><span class="ms-fr__n">${n}</span><span class="ms-fr__d">${d}</span></span>`;

/** One row of the shortcut: the expression so far, with the part that just moved marked. */
function move(i, key, name, nameEs, why, whyEs, expr, spoken, esc, bi, note = "") {
  return `<li class="ms-kcf__move ms-kcf__move--${key}" data-kcf-move="${i}"><span class="ms-kcf__name">${bi(name, nameEs)}</span><span class="ms-kcf__expr"><span aria-hidden="true">${expr}</span><span class="sr-only" data-no-frac>${esc(spoken)}</span></span><span class="ms-kcf__why">${bi(why, whyEs)}${note}</span></li>`;
}

/** The bar model, drawn from the checked record. Shapes only: every label is in the caption beside it. */
function modelSvg(m) {
  const W = 300;
  if (m.kind === "fit") {
    const bar = 34;
    const gap = 10;
    const cell = W / m.parts;
    const H = m.wholes * (bar + gap) - gap;
    const rects = [];
    for (let w = 0; w < m.wholes; w++)
      for (let c = 0; c < m.parts; c++)
        rects.push(
          `<rect class="ms-kcf__cell ms-kcf__cell--on" x="${(c * cell).toFixed(2)}" y="${w * (bar + gap)}" width="${cell.toFixed(2)}" height="${bar}"/>`,
        );
    return `<svg class="ms-kcf__svg" viewBox="-2 -2 ${W + 4} ${H + 4}" role="img" aria-label="${m.wholes} ${plural(m.wholes, "whole", "wholes")}, each cut into ${m.parts} equal parts: ${m.count} parts in all">${rects.join("")}</svg>`;
  }
  const H = 52;
  const cell = W / m.cells;
  const rects = [];
  for (let c = 0; c < m.cells; c++) {
    const on = c < m.shaded;
    const first = c < m.perGroup;
    rects.push(
      `<rect class="ms-kcf__cell${on ? " ms-kcf__cell--on" : ""}${first ? " ms-kcf__cell--one" : ""}" x="${(c * cell).toFixed(2)}" y="0" width="${cell.toFixed(2)}" height="${H}"/>`,
    );
  }
  const cuts = [];
  for (let g = 1; g < m.groups; g++) {
    const x = (g * m.perGroup * cell).toFixed(2);
    cuts.push(`<line class="ms-kcf__cut" x1="${x}" y1="-2" x2="${x}" y2="${H + 2}"/>`);
  }
  return `<svg class="ms-kcf__svg" viewBox="-2 -2 ${W + 4} ${H + 4}" role="img" aria-label="One whole cut into ${m.cells} equal parts, ${m.shaded} shaded, shared into ${m.groups} equal groups of ${m.perGroup}">${rects.join("")}${cuts.join("")}</svg>`;
}

function caption(ex) {
  const { model: m, answer } = ex;
  const ans = fracText(answer);
  if (m.kind === "fit") {
    const unit = `1/${ex.divisor[1]}`;
    return {
      en: `The model: ${m.wholes} ${plural(m.wholes, "whole", "wholes")}, each cut into ${m.parts} equal parts. Count the ${unit}s: ${m.count}. The model and the shortcut both give ${ans}.`,
      es: `El modelo: ${m.wholes} ${plural(m.wholes, "entero", "enteros")}, cada uno cortado en ${m.parts} partes iguales. Cuenta los ${unit}: ${m.count}. El modelo y el atajo dan ${ans}.`,
    };
  }
  return {
    en: `The model: one whole cut into ${m.cells} equal parts. ${fracText(ex.dividend)} of it is ${m.shaded} ${plural(m.shaded, "part", "parts")}. Share those ${m.shaded} ${plural(m.shaded, "part", "parts")} equally among ${m.groups}: each share is ${m.perGroup} ${plural(m.perGroup, "part", "parts")} of ${m.cells}, or ${ans} of the whole. The model and the shortcut both give ${ans}.`,
    es: `El modelo: un entero cortado en ${m.cells} partes iguales. ${fracText(ex.dividend)} de él son ${m.shaded} ${plural(m.shaded, "parte", "partes")}. Reparte esas ${m.shaded} ${plural(m.shaded, "parte", "partes")} en partes iguales entre ${m.groups}: cada parte es ${m.perGroup} ${plural(m.perGroup, "parte", "partes")} de ${m.cells}, o ${ans} del entero. El modelo y el atajo dan ${ans}.`,
  };
}

function ask(ex) {
  const dividend = fracText(ex.dividend);
  if (ex.model.kind === "fit") {
    const unit = `1/${ex.divisor[1]}`;
    return {
      en: `How many ${unit}s fit in ${dividend}?`,
      es: `¿Cuántos ${unit} caben en ${dividend}?`,
    };
  }
  return {
    en: `How much is in each of ${ex.divisor[0]} equal shares of ${dividend}?`,
    es: `¿Cuánto hay en cada una de ${ex.divisor[0]} partes iguales de ${dividend}?`,
  };
}

/** The Understand step: pick a problem, walk Keep → Change → Flip → Multiply, then see the model agree. */
export function kcfFigure(k, { esc, bi }) {
  const tabs = k.examples
    .map(
      (ex, i) =>
        `<button type="button" class="ms-btn ms-btn--quiet ms-kcf__tab" data-kcf-tab="${i}" aria-pressed="${i === 0}">${esc(`${fracText(ex.dividend)} ÷ ${fracText(ex.divisor)}`)}</button>`,
    )
    .join("");
  const panels = k.examples
    .map((ex, i) => {
      const [a, b, f, ans] = [ex.dividend, ex.divisor, ex.flipped, ex.answer];
      const say = (op, x, y) => `${fracText(x)} ${op} ${fracText(y)}`;
      const q = ask(ex);
      const cap = caption(ex);
      const wholeDivisor =
        b[1] === 1
          ? bi(
              ` A whole number is a fraction over 1: ${b[0]} = ${b[0]}/1, so its flip is 1/${b[0]}.`,
              ` Un número entero es una fracción sobre 1: ${b[0]} = ${b[0]}/1, así que su volteo es 1/${b[0]}.`,
            )
          : "";
      return `<div class="ms-kcf__panel" data-kcf-panel="${i}"${i ? " hidden" : ""}>
      <p class="ms-kcf__ask"><strong>${bi(q.en, q.es)}</strong></p>
      <ol class="ms-kcf__moves" aria-live="polite">
        ${move(1, "keep", "Keep", "Conserva", "Keep the first number as it is.", "Conserva el primer número tal como está.", `<span class="ms-kcf__hot">${fr(a)}</span><span class="ms-kcf__op">÷</span>${fr(b)}`, say("divided by", a, b), esc, bi)}
        ${move(2, "change", "Change", "Cambia", "Change ÷ to ×.", "Cambia ÷ por ×.", `${fr(a)}<span class="ms-kcf__op ms-kcf__hot">×</span>${fr(b)}`, say("times", a, b), esc, bi)}
        ${move(3, "flip", "Flip", "Voltea", "Flip the second number: swap its top and bottom.", "Voltea el segundo número: intercambia su numerador y su denominador.", `${fr(a)}<span class="ms-kcf__op">×</span><span class="ms-kcf__hot">${fr(f, true)}</span>`, say("times", a, f), esc, bi, wholeDivisor)}
        ${move(4, "multiply", "Multiply", "Multiplica", "Multiply across: tops times tops, bottoms times bottoms.", "Multiplica en línea: numeradores por numeradores, denominadores por denominadores.", `${fr(a)}<span class="ms-kcf__op">×</span>${fr(f, true)}<span class="ms-kcf__op">=</span><span class="ms-kcf__hot">${fr(ans)}</span>`, `${say("times", a, f)} equals ${fracText(ans)}`, esc, bi)}
        <li class="ms-kcf__move ms-kcf__move--model" data-kcf-move="5"><span class="ms-kcf__name">${bi("Check", "Comprueba")}</span><span class="ms-kcf__modelbox">${modelSvg(ex.model)}<span class="ms-kcf__cap">${bi(cap.en, cap.es)}</span></span></li>
      </ol>
      <p class="ms-row"><button type="button" class="ms-btn" data-kcf-next>${bi("Next step", "Siguiente paso")}</button><button type="button" class="ms-btn ms-btn--quiet" data-kcf-reset>${bi("Start over", "Empezar de nuevo")}</button></p>
    </div>`;
    })
    .join("");
  return `<figure class="ms-kcf" data-kcf><figcaption><strong>${bi("Keep, Change, Flip: the shortcut, checked by a model", "Conserva, Cambia, Voltea: el atajo, comprobado con un modelo")}</strong></figcaption><div class="ms-kcf__tabs" role="group" aria-label="${esc("Pick a problem")}">${tabs}</div>${panels}</figure>`;
}
