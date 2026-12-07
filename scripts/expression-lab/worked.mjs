// Worked examples: every step of a solution, in English and Spanish, for the PARALLEL problem the
// ladder shows after a miss (never the student's own problem).

import { applyMove } from "../../algebra-balance-scale/balance-model.js";
import * as BR from "../../algebra-balance-scale/rational.js";
import { fmt, parse, toPoly } from "./common.mjs";
import { distributeExpr } from "./model-equiv.mjs";
import * as O from "./model-order.mjs";
import {
  evaluateExpr,
  evaluateValueText,
  parseTerms,
  pieces,
  substituted,
} from "./model-parts.mjs";
import * as S from "./model-solve.mjs";
import { PROPERTY_NAMES, ROLE } from "./strings.mjs";

const L = (lang, en, es) => (lang === "es" ? es : en);
const RANK = { grouping: 0, exponent: 1, multdiv: 2, addsub: 3 };

/** The conventional next step: highest-priority ready operation, leftmost first. */
export function conventionalStep(tree) {
  const ready = O.readyOps(tree);
  const order = O.tokens(tree)
    .filter((t) => t.kind === "op")
    .map((t) => t.path);
  ready.sort(
    (a, b) =>
      RANK[O.reasonFor(tree, a)] - RANK[O.reasonFor(tree, b)] ||
      order.indexOf(a) - order.indexOf(b),
  );
  return ready[0];
}

export function worked(p, lang = "en") {
  switch (p.mode) {
    case "parts": {
      const ps = pieces(parseTerms(p.expr)).filter((x) => x.role !== "operator");
      const terms = parseTerms(p.expr).map((t) => `${t.implicit ? "" : t.coef}${t.v ?? ""}`);
      return [
        p.expr,
        ...ps.map((x) => `${x.text}: ${ROLE[x.role][lang]}`),
        L(lang, `Terms: ${terms.join(", ")}`, `Términos: ${terms.join(", ")}`),
      ];
    }
    case "evaluate":
      return [
        `${evaluateExpr(p)}, ${p.v} = ${p.value}`,
        L(lang, `Substitute: ${substituted(p)}`, `Sustituye: ${substituted(p)}`),
        L(lang, "Multiply first, then add or subtract.", "Primero multiplica, luego suma o resta."),
        `= ${evaluateValueText(p)}`,
      ];
    case "order": {
      let tree = p.tree;
      const lines = [O.text(tree)];
      while (!O.done(tree)) {
        const path = conventionalStep(tree);
        const exp = O.expanded(tree, path);
        const val = fmt(O.stepValue(tree, path));
        tree = O.checkStep(tree, path, val).tree;
        lines.push(`= ${O.text(tree)}${exp ? `   (${exp} = ${val})` : ""}`);
      }
      return lines;
    }
    case "distribute":
      return workedDistribute(p, lang);
    case "equivalent":
      return workedEquivalent(p, lang);
    case "balance":
      return workedBalance(p, lang);
    default:
      return workedInequality(p, lang);
  }
}

function workedDistribute(p, lang) {
  if (p.kind === "factor") {
    const a = p.g * p.m;
    const b = p.g * p.n;
    return [
      distributeExpr(p),
      L(
        lang,
        `The greatest number that divides ${a} and ${b} is ${p.g}.`,
        `El mayor número que divide a ${a} y a ${b} es ${p.g}.`,
      ),
      `${a}${p.v} = ${p.g} × ${p.m === 1 ? "" : p.m}${p.v},  ${b} = ${p.g} × ${p.n}`,
      `= ${p.g}(${p.m === 1 ? "" : p.m}${p.v} + ${p.n})`,
    ];
  }
  const inner = p.kind === "numeric" ? p.b : p.v;
  const first = p.kind === "numeric" ? `${p.a * p.b}` : `${p.a}${p.v}`;
  const lines = [
    distributeExpr(p),
    `= ${p.a} × ${inner} + ${p.a} × ${p.c}`,
    `= ${first} + ${p.a * p.c}`,
  ];
  if (p.kind === "numeric") lines.push(`= ${p.a * (p.b + p.c)}`);
  return lines;
}

function workedEquivalent(p, lang) {
  if (p.kind === "property") {
    return [
      p.statement,
      `${L(lang, "Property", "Propiedad")}: ${PROPERTY_NAMES[p.property][lang]}`,
    ];
  }
  const P = toPoly(parse(p.target.replace(/−/g, "-")).ast);
  const vars = [...new Set([...P.keys()].filter(Boolean).map((k) => k.split(":")[0]))].sort();
  const simple = [
    ...vars.map((v) => `${fmt(P.get(`${v}:1`))}${v}`),
    ...(P.get("") ? [fmt(P.get(""))] : []),
  ].join(" + ");
  const lines = [
    p.target,
    L(lang, "Combine like terms:", "Combina términos semejantes:"),
    `= ${simple}`,
  ];
  if (p.kind === "sort") {
    lines.push(
      L(
        lang,
        "Any card that simplifies to this is equivalent. Test two values to check the others.",
        "Toda tarjeta que se simplifica a esto es equivalente. Prueba dos valores para revisar las demás.",
      ),
    );
  }
  return lines;
}

function workedBalance(p, lang) {
  let e = S.toEquation(p);
  const lines = [S.eqText(e, p.v)];
  if (p.kind === "test") {
    const ok = S.isSolution(p, p.guess);
    lines.push(L(lang, `Substitute ${p.v} = ${p.guess}.`, `Sustituye ${p.v} = ${p.guess}.`));
    lines.push(
      ok
        ? L(
            lang,
            "Both sides are equal: it is a solution.",
            "Los dos lados son iguales: es una solución.",
          )
        : L(
            lang,
            "The sides are not equal: it is not a solution.",
            "Los lados no son iguales: no es una solución.",
          ),
    );
  }
  for (let i = 0; i < 4; i++) {
    const step = S.nextStep(e);
    if (step.kind === "done" || !step.move) break;
    const amount = BR.fmt(BR.isZero(step.move.amount.a) ? step.move.amount.b : step.move.amount.a);
    lines.push(
      L(
        lang,
        `${step.move.op} ${amount} on both sides`,
        `${step.move.op} ${amount} en los dos lados`,
      ),
    );
    e = { ...e, ...applyMoveSafe(e, step.move) };
    lines.push(S.eqText(e, p.v));
  }
  return lines;
}
const applyMoveSafe = (e, move) => applyMove(e, move).eq;

function workedInequality(p, lang) {
  const closed = p.op.includes("=");
  const dir = p.op.startsWith(">") ? L(lang, "right", "derecha") : L(lang, "left", "izquierda");
  const graph = L(
    lang,
    `${closed ? "Closed" : "Open"} circle at ${p.k}; shade to the ${dir}.`,
    `Círculo ${closed ? "cerrado" : "abierto"} en ${p.k}; sombrea hacia la ${dir}.`,
  );
  if (p.kind === "write") {
    const ph = S.PHRASES[p.op][p.phrase ?? 0];
    return [`${p.v}: ${L(lang, ph.en, ph.es)} ${p.k}`, S.answerText(p)];
  }
  if (p.kind === "graph") return [S.answerText(p), graph];
  const inverse = p.form === "x+a" ? "−" : "+";
  return [
    S.solveText(p),
    L(lang, `${inverse} ${p.a} on both sides`, `${inverse} ${p.a} en los dos lados`),
    S.answerText(p),
    graph,
  ];
}
