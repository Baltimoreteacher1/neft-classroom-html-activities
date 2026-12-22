// Turns one authored investigation into the three question cards Math Studio already renders (assets/math-studio/items.mjs).
import { checkNumber } from '../math-studio/core.mjs';
import { numericAnswer } from '../../curriculum/learning-labs/shared/math.mjs';

export const FIND_HINTS = [
  'Work the problem yourself, one small step at a time.',
  'Compare your work with each step. Stop at the first step that means something different.',
];
export const FIND_HINTS_ES = [
  'Resuelve tú el problema, un paso pequeño a la vez.',
  'Compara tu trabajo con cada paso. Detente en el primer paso que signifique algo distinto.',
];

export const findCard = (item) => ({
  id: `${item.id}:find`,
  kind: 'ea',
  prompt: `Where does ${item.who}’s reasoning first go wrong?`,
  promptEs: `¿Dónde falla por primera vez el razonamiento de ${item.who}?`,
  steps: item.steps.map((s) => ({ label: '', work: s.work, workEs: s.workEs })),
  errorStep: item.errorStep,
  hints: FIND_HINTS,
  hintsEs: FIND_HINTS_ES,
  explanation: item.why,
  explanationEs: item.whyEs,
  correctWork: item.fixed,
  correctWorkEs: item.fixedEs,
});

/** A repair or transfer question. `figure` turns a StudioViz spec into markup. */
export function questionCard(q, id, figure) {
  const base = {
    id,
    prompt: q.prompt,
    promptEs: q.promptEs,
    hints: q.hints,
    hintsEs: q.hintsEs,
    explanation: q.explanation,
    explanationEs: q.explanationEs,
    diagramHtml: q.figure && figure ? figure(q.figure) : '',
  };
  if (q.choices) return { ...base, kind: 'mc', choices: q.choices, choicesEs: q.choicesEs, correct: q.correct, feedback: q.feedback, feedbackEs: q.feedbackEs };
  return { ...base, kind: 'num', answer: q.answer, mistake: q.mistake };
}

/** Typed answers stay written as authored ("2/3") and are compared by value. */
export function checkTyped(card, text) {
  const slips = card.mistake ? [{ answer: numericAnswer(card.mistake.answer), feedback: card.mistake.feedback }] : [];
  const res = checkNumber({ answer: numericAnswer(card.answer), mistakes: slips }, text);
  return res.feedback ? { ...res, feedbackEs: card.mistake.feedbackEs } : res;
}
