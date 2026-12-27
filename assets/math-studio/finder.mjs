// Lesson finder: search by lesson number or topic, mark what this device has saved, and link back to the last lesson.
import { STORE_PREFIX } from './core.mjs';

const NAMES = { explore: 'Understand', understand: 'Understand', practice: 'Practice', apply: 'Apply', reflect: 'Reflect' };
const $ = (s) => document.querySelector(s);
const cards = [...document.querySelectorAll('[data-ms-card]')];

function saved(id) {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_PREFIX + id) || 'null');
    return s?.version === 1 ? s : null;
  } catch {
    return null;
  }
}

let last = null;
for (const card of cards) {
  const s = saved(card.dataset.msCard);
  if (!s) continue;
  const done = Object.values(s.reflect?.items || {}).some((r) => r?.result);
  const stage = NAMES[s.stage] || 'Understand';
  card.querySelector('[data-ms-status]').textContent = done ? 'Reflected ✓' : `In progress: ${stage}`;
  card.dataset.status = done ? 'done' : 'started';
  if (!done && s.updatedAt > (last?.at || 0)) last = { at: s.updatedAt, card, stage };
}

const resume = $('[data-msf-resume]');
if (last && resume) {
  const title = document.createElement('strong');
  title.textContent = `${last.card.dataset.msCard} ${last.card.querySelector('strong').textContent}`;
  const where = document.createElement('span');
  where.textContent = `Your last lesson. You were on ${last.stage}.`;
  const go = document.createElement('span');
  go.className = 'msf-resume__go';
  go.textContent = 'Keep going';
  resume.replaceChildren(title, where, go);
  resume.href = last.card.getAttribute('href');
  resume.hidden = false;
}

// Every word typed must be in the lesson's number, title or unit; "3-1" and "lesson 3.1" both find Lesson 3-1.
const units = [...document.querySelectorAll('[data-msf-unit]')].map((el) => ({
  el,
  rows: [...el.querySelectorAll('[data-ms-card]')].map((card) => ({
    li: card.closest('li'),
    id: card.dataset.msCard,
    text: `${el.dataset.msfUnit} lesson ${card.dataset.msCard} ${card.querySelector('strong').textContent} ${card.querySelector('.ms-muted').textContent}`.toLowerCase(),
  })),
}));
const input = $('#msf-q');
const count = $('[data-msf-count]');
const matches = (row, word) => (/^\d+-\d*$/.test(word) ? (word.endsWith('-') ? row.id.startsWith(word) : row.id === word) : row.text.includes(word));

function filter() {
  const words = input.value.toLowerCase().replace(/(\d)\s*[.–]\s*(\d)/g, '$1-$2').split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const u of units) {
    let any = false;
    for (const row of u.rows) {
      const ok = words.every((w) => matches(row, w));
      row.li.hidden = !ok;
      if (ok) { any = true; shown += 1; }
    }
    u.el.hidden = !any;
  }
  count.textContent = !words.length ? '' : shown ? `${shown} ${shown === 1 ? 'lesson' : 'lessons'} found` : 'No lesson matches. Try a lesson number, like 3-1, or one word, like ratio.';
}
if (input) {
  $('[data-msf-search]').hidden = false;
  input.addEventListener('input', filter);
  if (input.value) filter(); // the browser kept the text on Back
}

function refreshProgress() {
  let latest = 0;
  resume.hidden = true;
  for (const { lessons } of groups) {
    for (const { card, id, title } of lessons) {
      const label = card.querySelector('[data-ms-status]');
      label.textContent = '';
      delete card.dataset.status;
      card.hash = '';
      let state;
      try { state = loadState(localStorage, id); } catch { continue; }
      if (!hasLessonProgress(state)) continue;
      // Older lessons opened in Explore. Its content now lives in Understand.
      const stage = state.stage === 'explore' || (state.stage === 'properties' && id !== '6-6') ? 'understand' : state.stage;
      const reflected = Object.values(state.reflect.items || {}).some((r) => r?.result);
      const step = STAGE_NAMES[stage][0];
      card.hash = stage;
      card.dataset.status = reflected ? 'done' : 'started';
      label.textContent = reflected ? 'Reflected ✓' : `Continue · ${step}`;
      if (state.updatedAt > latest) {
        latest = state.updatedAt;
        resume.href = card.href;
        resume.querySelector('strong').textContent = `${id} · ${title}`;
        resume.querySelector('span').textContent = `Continue in ${step} →`;
        resume.hidden = false;
      }
    }
  }
}

input.addEventListener('input', filter);
select.addEventListener('change', filter);
finder.querySelector('button').addEventListener('click', () => {
  input.value = select.value = '';
  filter();
  input.focus();
});
filter();
refreshProgress();
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    refreshProgress();
    filter();
  }
});
