// Typed expression, equation and inequality answers. The exact-math engine decides whether two answers mean the same;
// the form check then makes sure the question was actually done (typing "3(x + 4)" back is not expanding it).
import { check, parse } from '../../engine/core/algebra/index.js';
import { mathKeys } from './delight.mjs';

export const typedInput = (item, id, { bi }) =>
  `<label class="ms-label" for="${id}">${bi('Your answer', 'Tu respuesta')}</label><input id="${id}" class="ms-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false">${mathKeys(true)}`;

const clean = (text) => String(text ?? '').trim().toLowerCase().replace(/[$]/g, '').replace(/²/g, '^2');
const numbers = (text) => (clean(text).match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b).join(',');
const letters = (text) => [...new Set(clean(text).match(/[a-z]/g) || [])].sort().join('');
const retry = (feedback, feedbackEs) => ({ correct: false, parsed: false, feedback, feedbackEs });

/** `parsed: false` means "not counted": the answer could not be read or compared, or needs a different form. */
export function checkTyped(item, text) {
  const typed = clean(text);
  const relation = /[=<>≤≥]/.test(item.answer);
  let result;
  try {
    parse(typed);
    result = check(item.answer, typed);
  } catch {
    result = { status: 'unreadable' };
  }
  if (relation !== /[=<>≤≥]/.test(typed))
    return relation
      ? retry('Write it with =, <, >, ≤ or ≥.', 'Escríbelo con =, <, >, ≤ o ≥.')
      : retry('Write an expression, with no = sign.', 'Escribe una expresión, sin el signo =.');
  if (result.status === 'unreadable' || result.status === 'unknown')
    return retry('I could not read that. Check the symbols and try again.', 'No pude leer eso. Revisa los símbolos e inténtalo otra vez.');
  if (letters(typed) !== letters(item.answer)) {
    const wanted = [...letters(item.answer)].join(', ');
    return retry(`Use the letter from the question: ${wanted}.`, `Usa la letra de la pregunta: ${wanted}.`);
  }
  if (result.status !== 'equivalent') return { correct: false, parsed: true, feedback: '' };
  if (numbers(typed) !== numbers(item.answer) || typed.includes('(') !== item.answer.includes('('))
    return retry('That means the same, but it is not written the way the question asks. Read the question again.', 'Significa lo mismo, pero no está escrito como pide la pregunta. Vuelve a leerla.');
  return { correct: true, parsed: true, feedback: '' };
}
