// Misconception repair. The first miss that names a mix-up stays "possible". When the same mix-up comes up again
// anywhere in the lesson, the student gets one tiny case where the error is hard to miss. The cases are the engine's
// interventions, keyed by the same ids as the studio's misconception tags. They never answer the open question.
import { checkIntervention, interventionFor } from '../../engine/core/misconception-interventions.js';

let scope = () => [];
/** The lesson page says where its saved question records live: a list of { itemId: record } groups. */
export const setRepairScope = (read) => { scope = read; };

const hitsIn = (rec, tag) => rec?.hits?.[tag] ?? (rec?.tags?.includes(tag) ? 1 : 0);

/** How many wrong answers named `tag`. A question saved in two places (Learn and Practice) counts once. */
export function countHits(groups, tag) {
  const byItem = new Map();
  for (const group of groups) {
    for (const [id, rec] of Object.entries(group || {})) byItem.set(id, Math.max(byItem.get(id) || 0, hitsIn(rec, tag)));
  }
  return [...byItem.values()].reduce((sum, n) => sum + n, 0);
}

/** The record after one more wrong answer that named `tag`. */
export const addHit = (rec, tag) => ({
  ...rec,
  tags: [...new Set([...(rec.tags || []), tag])],
  hits: { ...rec.hits, [tag]: hitsIn(rec, tag) + 1 },
});

/** The tag to repair now: a repeated mix-up that has a small case. Otherwise null. */
export function repairTag(itemId, rec, tag) {
  if (!interventionFor(tag)) return null;
  return countHits([...scope(), { [itemId]: rec }], tag) >= 2 ? tag : null;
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
