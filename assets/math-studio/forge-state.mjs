// Expression Forge state (Lessons 6-6 and 6-8): the mathematics behind the Forge tab of the Equivalent Expressions
// explorer and the Expression Forge Rive layer (rive/expression-forge/contract.json). Rive only draws what this
// returns; every value and verdict is computed here.
//
// The expression is a(cx + b) + dx. The student walks it through four steps:
//   0 start       a(cx + b) + dx
//   1 distribute  acx + ab + dx      (shortcut: acx + b + dx, the 'distributed to the first term only' slip)
//   2 combine     (ac + d)x + ab     (shortcut: (ac + d)x + b)
//   3 substitute  both forms evaluated at x; equal values for the honest path, a counterexample for the shortcut

export const FORGE_STEPS = ['start', 'distribute', 'combine', 'substitute'];
export const FORGE_LIMITS = Object.freeze({
  // Chosen so every state fits the Rive file exactly: a·c + d <= 12 x-tiles, a·b <= 30 unit tiles, values <= 150.
  a: [2, 4],
  c: [1, 2],
  b: [1, 6],
  d: [1, 4],
  x: [1, 5],
});

const MINUS = '−';
const clampInt = (v, [lo, hi]) => Math.min(hi, Math.max(lo, Math.round(Number(v) || lo)));
const coef = (n, v = 'x') => (n === 1 ? v : `${n}${v}`);

/** Normalise raw input to whole numbers inside the explorer's slider limits. */
export function forgeInput(raw = {}) {
  const out = {};
  for (const [k, lim] of Object.entries(FORGE_LIMITS)) out[k] = clampInt(raw[k] ?? lim[0], lim);
  out.step = clampInt(raw.step ?? 0, [0, FORGE_STEPS.length - 1]);
  out.shortcut = Boolean(raw.shortcut);
  return out;
}

/**
 * Everything the Forge shows for one input: the written form at this step, the stage for the Rive file, tile
 * counts, the two values at x and the verdict. Pure; the explorer and the tests call it.
 */
export function forgeState(raw = {}) {
  const { a, c, b, d, x, step, shortcut } = forgeInput(raw);
  const original = `${a}(${coef(c)} + ${b}) + ${coef(d)}`;
  const constAfter = shortcut ? b : a * b;
  const forms = [
    original,
    `${coef(a * c)} + ${constAfter} + ${coef(d)}`,
    `${coef(a * c + d)} + ${constAfter}`,
  ];
  const leftValue = a * (c * x + b) + d * x;
  const rightValue = (a * c + d) * x + constAfter;
  const equal = leftValue === rightValue;
  const xCount = step === 0 ? c + d : a * c + d;
  const unitCount = step === 0 ? b : constAfter;
  const stage =
    step === 0
      ? 'idle'
      : step === 1
        ? 'distribute'
        : step === 2
          ? 'combine'
          : equal
            ? 'equivalent'
            : 'not_equivalent';
  return {
    input: { a, c, b, d, x, step, shortcut },
    forms,
    current: forms[Math.min(step, 2)],
    simplified: forms[2],
    leftValue,
    rightValue,
    equal,
    verdict: step < 3 ? null : equal ? 'equivalent' : 'not_equivalent',
    rive: {
      stage,
      multiplier: a,
      xCount,
      unitCount,
      xValue: x,
      leftValue: step < 3 ? 0 : leftValue,
      rightValue: step < 3 ? 0 : rightValue,
      leftLabel: original,
      rightLabel: forms[Math.min(step, 2)].replace(/-/g, MINUS),
    },
  };
}

/** One English/Spanish sentence describing the step, for the status line and screen readers. */
export function forgeSentence(state) {
  const { a, b, x, step, shortcut } = state.input;
  if (step === 0)
    return [
      `Start with ${state.forms[0]}. Press Distribute to multiply ${a} by each term inside the parentheses.`,
      `Empieza con ${state.forms[0]}. Pulsa Distribuir para multiplicar ${a} por cada término dentro del paréntesis.`,
    ];
  if (step === 1)
    return shortcut
      ? [
          `Shortcut: ${a} multiplied only the x-term, so the ${b} stayed ${b}. Keep going and test it.`,
          `Atajo: ${a} multiplicó solo el término con x, así que el ${b} quedó como ${b}. Sigue y pruébalo.`,
        ]
      : [
          `Distributed: ${a} times each term gives ${state.forms[1]}.`,
          `Distribuido: ${a} por cada término da ${state.forms[1]}.`,
        ];
  if (step === 2)
    return [
      `Combined like terms: the x-terms join to make ${state.forms[2]}.`,
      `Términos semejantes combinados: los términos con x se unen y dan ${state.forms[2]}.`,
    ];
  return state.equal
    ? [
        `Substitute x = ${x}: both expressions equal ${state.leftValue}. They are equivalent.`,
        `Sustituye x = ${x}: las dos expresiones dan ${state.leftValue}. Son equivalentes.`,
      ]
    : [
        `Substitute x = ${x}: ${state.forms[0]} = ${state.leftValue} but ${state.forms[2]} = ${state.rightValue}. Not equivalent: ${a} must multiply the ${b} too.`,
        `Sustituye x = ${x}: ${state.forms[0]} = ${state.leftValue} pero ${state.forms[2]} = ${state.rightValue}. No son equivalentes: ${a} también debe multiplicar al ${b}.`,
      ];
}
