// MSTAR Practice rules: reading a typed number, grading and points. No DOM here, so the tests run them in Node.
import { checkNumber } from './core.mjs';

const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

/** A typed number the way students write it: "$120.54", "3 / 4", "– 4", "2½". "25%" is a number only where the unit is %. */
export function tidyNumber(item, text) {
  const PARTS = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' };
  let t = String(text ?? '').trim().replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g, (c) => ` ${PARTS[c]}`).trim();
  t = t.replace(/^[–—‒‐−-]\s*/, '-').replace(/^(-?)\$\s*/, '$1').replace(/\s*\/\s*/g, '/');
  return String(item.unit || '').includes('%') ? t.replace(/\s*%$/, '') : t;
}
/** Is a saved or chosen answer right? Pure, so the tests can call it. */
export function isRight(item, value) {
  if (item.kind === 'mc') return value === item.correct;
  if (item.kind === 'ms') return Array.isArray(value) && same(value, item.correct);
  if (item.kind === 'num') return checkNumber({ answer: item.answer, tolerance: item.tolerance }, tidyNumber(item, value)).correct;
  if (item.kind === 'two') return value?.a === item.a.correct && value?.b === item.b.correct;
  return false;
}
/** Has the student answered every part? */
export function isAnswered(item, value) {
  if (item.kind === 'mc') return Number.isInteger(value);
  if (item.kind === 'ms') return Array.isArray(value) && value.length === item.correct.length;
  if (item.kind === 'num') return String(value ?? '').trim() !== '';
  if (item.kind === 'two') return Number.isInteger(value?.a) && Number.isInteger(value?.b);
  return false;
}
/** Points shown at the end: full points for a right answer the student found, the rubric's own points for writing. */
export function pointsFor(item, rec) {
  if (!rec?.done) return 0;
  if (item.kind === 'cr') return (rec.rubric || []).reduce((sum, on, i) => sum + (on ? item.rubric[i]?.pts || 0 : 0), 0);
  return rec.result === 'revealed' ? 0 : item.points;
}
