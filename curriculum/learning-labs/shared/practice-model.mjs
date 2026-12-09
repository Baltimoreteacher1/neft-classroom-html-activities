// A question model must account for its given quantities and agree with its checked result.
import { controls, evaluate } from './math.mjs';

function reachable(value, { min, max, step }) {
  if (!Number.isFinite(value) || value < min - 1e-9 || value > max + 1e-9) return false;
  if (min === max) return Math.abs(value - min) < 1e-9;
  const ticks = (value - min) / step;
  return Math.abs(ticks - Math.round(ticks)) < 1e-7;
}

/** "Juice (cups): 3" lines -> the model's values in control order, or null when they do not line up. */
function paramValues(model, parameters) {
  const fields = controls(model);
  const values = [...model.values];
  if (!Array.isArray(parameters)) return null;
  const given = new Set();
  for (const line of parameters) {
    const m = /^(.*):\s*(-?\d+(?:\.\d+)?)\s*$/.exec(line);
    if (!m) return null;
    const i = fields.findIndex((f) => f.label === m[1].trim());
    // A line naming no control (the polygon's "Apothem") is information the model computes itself.
    if (i < 0 || fields[i].label === "Unused") continue;
    const v = Number(m[2]);
    if (given.has(i) || !reachable(v, fields[i])) return null;
    values[i] = v;
    given.add(i);
  }
  const missing = fields
    .map((_, i) => i)
    .filter((i) => fields[i].label !== "Unused" && !given.has(i));
  return { values, missing };
}

/**
 * Build-time check for a "find the missing quantity" item: the given settings plus `answer` in the missing control must
 * solve it. A balance must balance; an inequality's answer must follow the rule while the next whole number past it
 * does not (the smallest/greatest value). The target also has to be reachable with the model control.
 */
export function verifySolve(model, values, missing, answer, prompt = '') {
  const fields = controls(model);
  if (!Number.isInteger(missing) || !fields[missing] || !reachable(answer, fields[missing])) return false;
  const at = (v) => evaluate(model, values.map((x, i) => (i === missing ? v : x)));
  try {
    if (model.kind === 'balance') return Math.abs(at(answer).value) < 1e-6;
    if (model.kind === 'inequality') {
      const away = /greatest|largest|most/i.test(prompt) ? 1 : /smallest|least|fewest/i.test(prompt) ? -1 : 0;
      return Boolean(away) && at(answer).pass === true && at(answer + away).pass === false;
    }
  } catch { return false; }
  return false;
}

export function verifyHandoff(model, values, answer, tolerance = 1e-4) {
  if (!Array.isArray(values) || values.length !== model.values.length) return false;
  const fields = controls(model);
  if (values.some((v, i) => !Number.isFinite(v) || v < fields[i].min - 1e-9 || v > fields[i].max + 1e-9)) return false;
  try { return Math.abs(evaluate(model, values).value - answer) <= Math.max(tolerance, 1e-4); } catch { return false; }
}

export function questionModel(model, item) {
  if (item.type !== 'number' || !item.parameters) return null;
  const params = paramValues(model, item.parameters);
  if (!params) return null;
  const { values, missing } = params;
  if (missing.length === 0 && verifyHandoff(model, values, item.answer, item.tolerance)) return { values };
  if (missing.length === 1 && verifySolve(model, values, missing[0], item.answer, item.prompt)) {
    const free = missing[0];
    if (Math.abs(values[free] - item.answer) <= (item.tolerance ?? 1e-4)) {
      const { min, max, step } = controls(model)[free];
      const trial = [min, min + step, max].find((v) =>
        reachable(v, { min, max, step }) && Math.abs(v - item.answer) > (item.tolerance ?? 1e-4),
      );
      if (trial === undefined) return null;
      values[free] = trial;
    }
    return { values, free };
  }
  return null;
}
