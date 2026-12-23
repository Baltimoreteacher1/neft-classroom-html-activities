// Misconception repair. The first miss that names a mix-up stays "possible". When the same mix-up comes up again
// anywhere in the lesson, the student gets one tiny case where the error is hard to miss. The cases are the engine's
// interventions, keyed by the same ids as the studio's misconception tags. They never answer the open question.
import { checkIntervention, interventionFor } from '../../engine/core/misconception-interventions.js';

let scope = () => [];
let lessonItems = [];
/** The lesson page says where its saved question records live ({ itemId: record } groups) and which questions it asks. */
export const setRepairScope = (read, items = []) => {
  scope = read;
  lessonItems = items;
};

const hitsIn = (rec, tag) => rec?.hits?.[tag] ?? (rec?.tags?.includes(tag) ? 1 : 0);

/**
 * Wrong answers that named `tag` elsewhere in the lesson. `before` is this card's record as it was saved, so its own
 * copy is not counted twice. A finished record copied from Learn into Practice counts once.
 */
export function priorHits(groups, itemId, before, tag) {
  const own = JSON.stringify(before);
  const copies = new Set();
  let sum = 0;
  for (const group of groups) {
    for (const [id, rec] of Object.entries(group || {})) {
      const text = JSON.stringify(rec);
      if (id === itemId && text === own) continue;
      if (rec?.result) {
        if (copies.has(id + text)) continue;
        copies.add(id + text);
      }
      sum += hitsIn(rec, tag);
    }
  }
  return sum;
}

/** The record after one more wrong answer that named `tag`. */
export const addHit = (rec, tag) => ({
  ...rec,
  tags: [...new Set([...(rec.tags || []), tag])],
  hits: { ...rec.hits, [tag]: hitsIn(rec, tag) + 1 },
});

/** Has this mix-up now come up at least twice? `after` is this card's record including the miss just made. */
export const isRepeat = (itemId, before, after, tag) => priorHits(scope(), itemId, before, tag) + hitsIn(after, tag) >= 2;

const plain = (value) => String(value ?? '').toLowerCase().replace(/[−–—]/g, '-').replace(/[$,\s]/g, '').replace(/\.0+$/, '');
const RELATION = /[≥≤]/;
const BOUND = /[<>≤≥] *(-?\d+(?:\.\d+)?)/g;

// Plain numbers, fractions and ratios. A shared expression such as "x < 4" or "2³" means the case works the question itself.
const VALUE = /-?\d+(?:\.\d+)?(?:[/:]\d+)?/g;
const EXPRESSION = /[a-z] *[<>≤≥] *-?\d+|\d+[²³]/g;
const valuesIn = (text) => String(text ?? '').replace(/(\d),(\d{3})/g, '$1$2').replace(/−/g, '-').match(VALUE) || [];

/** Would the small case hand over this question's answer? Errs toward yes: a hidden case costs less than a leak. */
export function givesAway(task, item) {
  const answer = String((item.kind === 'mc' ? item.choices?.[item.correct] : item.kind === 'num' ? item.answer : '') ?? '');
  const shown = `${task.probe} ${task.then}`;
  const found = valuesIn(answer);
  // The same answer, or any value in it ("24 weeks", "n = 4", "3x + 12").
  if (task.accept.some((a) => [answer, ...found].some((v) => plain(a) === plain(v)))) return true;
  // The same boundary after a comparison sign: "x > 7" and a case about x ≥ 7.
  const bounds = (text) => [...String(text).replace(/−/g, '-').matchAll(BOUND)].map((m) => m[1]);
  if (bounds(answer).some((n) => bounds(shown).includes(n))) return true;
  // A two-digit result that the case itself prints.
  if (found.length === 1 && Math.abs(Number(found[0])) >= 10 && valuesIn(shown).includes(found[0])) return true;
  if ((String(item.prompt).match(EXPRESSION) || []).some((e) => shown.includes(e))) return true;
  return RELATION.test(shown) && RELATION.test(`${item.prompt} ${answer}`);
}

/** The small case that is safe to show on `item`, or null. No question that carries the tag may be answered by it. */
export function repairFor(item, tag) {
  const task = interventionFor(tag);
  if (!task) return null;
  const related = lessonItems.filter((other) => other.tags?.includes(tag));
  return [item, ...related].some((other) => givesAway(task, other)) ? null : task;
}

/** Show the small case for `tag` in `host`. `done(tag)` runs once the student answers it. */
export function mountRepair(host, tag, { bi, esc, id, solved, done }) {
  const task = interventionFor(tag);
  if (!task) return;
  host.hidden = false;
  host.innerHTML = `<h4>${bi('This mix-up came up again. Try a small one first.', 'Esta confusión apareció otra vez. Primero prueba un caso pequeño.')}</h4>
    <label class="ms-label" for="${id}" lang="en">${esc(task.probe)}</label>
    <div class="ms-row"><input id="${id}" class="ms-input ms-repair__in" type="text" autocomplete="off" spellcheck="false">
    <button type="button" class="ms-btn ms-btn--quiet">${bi('Check the small one', 'Revisar el caso pequeño')}</button></div>
    <div class="ms-repair__fb" role="status" aria-live="polite"></div>`;
  const input = host.querySelector('input');
  const button = host.querySelector('button');
  const out = host.querySelector('.ms-repair__fb');
  const close = () => {
    input.disabled = true;
    button.disabled = true;
    out.innerHTML = `<p lang="en">${esc(task.then)}</p>`;
  };
  if (solved) {
    close();
    return;
  }
  const check = () => {
    if (!input.value.trim()) return;
    if (checkIntervention(tag, input.value)) {
      close();
      done(tag);
    } else {
      out.innerHTML = `<p>${bi('Not yet. Picture the small case, then try again.', 'Todavía no. Imagina el caso pequeño e inténtalo otra vez.')}</p>`;
    }
  };
  button.addEventListener('click', check);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) check();
  });
}
