// Typed expression, equation and inequality answers. The exact-math engine decides whether two answers mean the same;
// the form check then makes sure the question was actually done (typing "3(x + 4)" back is not expanding it).
import { check, parse } from '../../engine/core/algebra/index.js';
import { mathKeys } from './delight.mjs';

export const typedInput = (item, id, { bi }) =>
  `<label class="ms-label" for="${id}">${bi('Your answer', 'Tu respuesta')}</label><input id="${id}" class="ms-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false">${mathKeys(true)}`;

const clean = (text) =>
  String(text ?? '').trim().toLowerCase().replace(/[$]/g, '').replace(/²/g, '^2').replace(/[•·⋅∙]/g, '*').replace(/−/g, '-')
    .replace(/=</g, '<=').replace(/=>/g, '>=');
const numbers = (text) => (clean(text).match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b).join(',');
const letters = (text) => [...new Set(clean(text).match(/[a-z]/g) || [])].sort().join('');
const retry = (feedback, feedbackEs) => ({ correct: false, parsed: false, feedback, feedbackEs });

/** Is some sum or difference in parentheses being multiplied, divided or taken away? "(n + 8) = 21" is not grouping. */
function grouped(text) {
  let t = clean(text).replace(/\s/g, '');
  for (let before = ''; before !== t; ) [before, t] = [t, t.replace(/\(\(([^()]*)\)\)/g, '($1)')]; // "((x+3))" groups once
  const open = [];
  for (let i = 0; i < t.length; i += 1) {
    if (t[i] === '(') open.push(i);
    else if (t[i] === ')' && open.length) {
      const start = open.pop();
      const inside = t.slice(start + 1, i).replace(/\([^()]*\)/g, 'x');
      if (/.[+-]/.test(inside) && (/[\da-z)*/×÷-]$/.test(t.slice(0, start)) || /^[\da-z(*/×÷^]/.test(t.slice(i + 1)))) return true;
    }
  }
  return false;
}

/** A solved answer such as "y ≥ 12" has the letter alone on one side and a number on the other. */
const BARE = /^\(?([a-z])\)?(?:<=|>=|[<>≤≥])\(?-?[\d./]+\)?$|^\(?-?[\d./]+\)?(?:<=|>=|[<>≤≥])\(?([a-z])\)?$/;
const solved = (text) => BARE.test(clean(text).replace(/\s/g, ''));

/** Slips the parser would misread or reject, each with its own reason. None of them counts as an attempt. */
function slip(typed, answer) {
  const times = retry('For “times”, use × or *, not the letter x.', 'Para “por”, usa × o *, no la letra x.');
  // "7xt" or "4xb": the letter x standing for "times" beside another letter.
  if (!answer.includes('x') && /^[^a-wyz]*[\da-z)]x[a-wyz(\d](?![a-z])/.test(typed.replace(/\s/g, ''))) return times;
  if (/[a-z]{2,}/.test(typed)) return retry('Leave out words and units. Use only numbers, the letter and symbols.', 'No escribas palabras ni unidades. Usa solo números, la letra y símbolos.');
  if (!answer.includes('x') ? /x/.test(typed) : /[\d)a-z]\s+x\s+[\d(a-z]/.test(typed))
    return letters(answer).includes('x') || /[\d)a-z]\s*x\s*[\d(a-z]/.test(typed)
      ? times
      : null;
  return null;
}

/** `parsed: false` means "not counted": the answer could not be read or compared, or needs a different form. */
export function checkTyped(item, text) {
  const typed = clean(text);
  const key = clean(item.answer);
  const relation = /[=<>≤≥]/.test(key);
  const misread = slip(typed, key);
  if (misread) return misread;
  let result;
  try {
    parse(typed);
    result = check(key, typed);
  } catch {
    result = { status: 'unreadable' };
  }
  if (relation !== /[=<>≤≥]/.test(typed))
    return relation
      ? retry('Write it with =, <, >, ≤ or ≥.', 'Escríbelo con =, <, >, ≤ o ≥.')
      : retry('Write an expression, with no = sign.', 'Escribe una expresión, sin el signo =.');
  if (result.status === 'unreadable' || result.status === 'unknown')
    return retry('I could not read that. Check the symbols and try again.', 'No pude leer eso. Revisa los símbolos e inténtalo otra vez.');
  if (letters(typed) !== letters(key)) {
    const wanted = [...letters(key)].join(', ');
    return retry(`Use the letter from the question: ${wanted}.`, `Usa la letra de la pregunta: ${wanted}.`);
  }
  if (result.status !== 'equivalent') return { correct: false, parsed: true, feedback: '' };
  if (solved(key) && !solved(typed))
    return retry('Finish solving: leave the letter alone on one side.', 'Termina de resolver: deja la letra sola en un lado.');
  if (numbers(typed) !== numbers(key) || grouped(typed) !== grouped(key))
    return retry('That means the same, but it is not written the way the question asks. Read the question again.', 'Significa lo mismo, pero no está escrito como pide la pregunta. Vuelve a leerla.');
  return { correct: true, parsed: true, feedback: '' };
}
