// What to try next, decided only from saved work on this device. The rules, in priority order:
//   1 continue      an investigation was started and not finished
//   2 mix-up        the same misconception showed up 2 or more times: investigate it
//   3 build-under   a lesson is mostly helped work and the lesson before it is not yet independent: open that model
//   4 model         a lesson is mostly helped work: open its model and worked examples
//   5 practice      a practice set was started and not finished
//   6 transfer      working independently but not yet used in a new situation
//   7 review        independent work older than 7 days: a short spaced review
//   8 extension     used in a new situation: try the challenge set
//   9 start         nothing saved yet
// Speed and time on task are never read. Nothing is ever locked; these are suggestions.
import { regionOf } from './regions.mjs';

export const REVIEW_AFTER_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_SUGGESTIONS = 3;
const helped = (e) => e.supported + e.revealed;
export const struggling = (e) => helped(e) >= 2 && helped(e) > e.independent;
const solid = (e) => e.level === 'independent' || e.level === 'transfer';

const lab = (l) => `/math/studio/${l}/`;
const investigate = (l) => `/curriculum/almost-right-lab/investigate/?lesson=${l}`;
const practiceSet = (l) => `/math/practice-studio/${l}/`;

/** `evidence` is in teaching order. `names` maps a misconception id to { name, nameEs }. */
export function recommend(evidence, { now = Date.now(), names = {} } = {}) {
  const out = [];
  const add = (rule, lesson, href, label, reason) => {
    if (out.length < MAX_SUGGESTIONS && !out.some((s) => s.lesson === lesson)) out.push({ rule, lesson, href, label, reason });
  };
  const each = (test, fn) => evidence.filter(test).forEach(fn);

  each((e) => e.openInvestigation, (e) =>
    add('continue', e.lesson, `/curriculum/almost-right-lab/investigate/?id=${e.openInvestigation}`, ['Finish your investigation', 'Termina tu investigación'], [`You started one in lesson ${e.lesson}.`, `Empezaste una en la lección ${e.lesson}.`]));

  const tags = {};
  for (const e of evidence)
    for (const [t, c] of Object.entries(e.tags)) tags[t] = { count: (tags[t]?.count || 0) + c, lesson: e.lesson };
  for (const [t, { count, lesson }] of Object.entries(tags).sort((a, b) => b[1].count - a[1].count)) {
    if (count < 2) continue;
    const name = names[t]?.name || 'a mix-up';
    add('mix-up', lesson, investigate(lesson), ['Investigate a mix-up', 'Investiga una confusión'], [`This idea came up ${count} times: ${name}.`, `Esta idea apareció ${count} veces: ${names[t]?.nameEs || 'una confusión'}.`]);
  }

  each(struggling, (e) => {
    const region = regionOf(e.lesson);
    const before = region?.lessons[region.lessons.indexOf(e.lesson) - 1];
    const prior = evidence.find((x) => x.lesson === before);
    if (prior && !solid(prior))
      add('build-under', before, lab(before), ['Build the step before', 'Refuerza el paso anterior'], [`Lesson ${e.lesson} builds on lesson ${before}.`, `La lección ${e.lesson} se apoya en la lección ${before}.`]);
    else add('model', e.lesson, lab(e.lesson), ['Open the model and examples', 'Abre el modelo y los ejemplos'], [`A picture may help in lesson ${e.lesson}.`, `Un dibujo puede ayudarte en la lección ${e.lesson}.`]);
  });

  each((e) => e.practice[0] > 0 && e.practice[0] < e.practice[1], (e) =>
    add('practice', e.lesson, practiceSet(e.lesson), ['Keep practicing', 'Sigue practicando'], [`${e.practice[0]} of ${e.practice[1]} done in lesson ${e.lesson}.`, `${e.practice[0]} de ${e.practice[1]} hechos en la lección ${e.lesson}.`]));

  each((e) => e.level === 'independent', (e) => {
    if (e.updatedAt && now - e.updatedAt > REVIEW_AFTER_MS) return;
    add('transfer', e.lesson, investigate(e.lesson), ['Use it somewhere new', 'Úsalo en algo nuevo'], [`You are working on your own in lesson ${e.lesson}.`, `Trabajas por tu cuenta en la lección ${e.lesson}.`]);
  });

  each((e) => solid(e) && e.updatedAt && now - e.updatedAt > REVIEW_AFTER_MS, (e) => {
    const region = regionOf(e.lesson);
    add('review', e.lesson, `/curriculum/math-world/practice/?region=${region?.id || ''}`, ['Review it again', 'Repásalo otra vez'], [`It has been more than a week since lesson ${e.lesson}.`, `Pasó más de una semana desde la lección ${e.lesson}.`]);
  });

  each((e) => e.level === 'transfer' && !(e.challenge[1] > 0 && e.challenge[0] >= e.challenge[1]), (e) =>
    add('extension', e.lesson, `${practiceSet(e.lesson)}challenge/`, ['Try the challenge', 'Intenta el reto'], [`You used lesson ${e.lesson} in a new situation.`, `Usaste la lección ${e.lesson} en una situación nueva.`]));

  if (!out.length && evidence.every((e) => e.level === 'none') && evidence.length)
    add('start', evidence[0].lesson, lab(evidence[0].lesson), ['Start exploring', 'Empieza a explorar'], ['Pick any place on the map. This is one way to begin.', 'Elige cualquier lugar del mapa. Esta es una forma de empezar.']);
  return out;
}
