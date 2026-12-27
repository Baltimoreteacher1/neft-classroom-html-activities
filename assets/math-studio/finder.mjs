// Enhance the static lesson links. Search and filtering work even without device storage.
import { hasLessonProgress, loadState, STAGE_NAMES } from './core.mjs';

const main = document.querySelector('.ms--finder #ms-main');
const topics = {
  2: 'Statistics',
  3: 'Ratios & Rates',
  4: 'Percents',
  5: 'Area, Surface Area & Volume',
  6: 'Expressions',
  7: 'Integers & the Coordinate Plane',
  8: 'Equations & Inequalities',
  9: 'Two-Variable Relationships',
};

const styles = document.createElement('style');
styles.textContent = `
  .ms--finder .ms-find {
    margin-top: 20px; padding: clamp(14px, 2vw, 24px); border-radius: var(--ms-radius);
    background: var(--ms-paper); box-shadow: var(--ms-shadow); color: var(--ms-navy);
  }
  .ms-find .ms-fields { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; }
  .ms-find label { min-width: 0; flex: 1 1 285px; font-weight: bold; }
  .ms-find label:first-child { flex-grow: 2; }
  .ms-find :is(input, select) {
    display: block; width: 100%; min-height: 48px; margin-top: 4px; box-sizing: border-box;
    padding: 8px 12px; border: 1px solid var(--ms-muted); border-radius: 9px;
    font: inherit; font-size: 1rem; font-weight: 400; color: inherit; background: var(--ms-paper);
  }
  .ms-find input::placeholder { color: var(--ms-muted); opacity: 1; }
  .ms-find [role=status] { margin: 12px 0 0; font-size: 1rem; text-align: end; }
  .ms-find a:not([hidden]) {
    display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; justify-content: space-between;
    background: var(--ms-teal-soft); border-radius: 9px; color: var(--ms-teal-ink);
    padding: 12px 16px; margin-bottom: 16px; text-decoration: none;
  }
  .ms-find a span { font-size: 1rem; text-decoration: underline; text-underline-offset: 3px; }
  .ms--finder .ms-unit { padding: 0 0 12px; }
  .ms--finder .ms-cards > li { display: grid; }
  .ms--finder .ms-cards > li[hidden] { display: none; }
  .ms--finder .ms-card { grid-template-rows: auto 1fr auto auto; }
  .ms--finder .ms-card__id, .ms--finder .ms-card__status { font-size: 1rem; }
  .ms--finder .ms-card__id::after { content: '→'; float: right; }
  .ms--finder .ms-card:is(:hover,:focus-visible) strong { text-decoration: underline; }
`;
document.head.append(styles);

const finder = document.createElement('search');
finder.className = 'ms-find';
finder.setAttribute('aria-label', 'Learning Lab lessons');
finder.innerHTML = `
  <a hidden><strong></strong><span></span></a>
  <div class="ms-fields">
    <label>Find a lesson<input type="search" placeholder="Try 3-3 or ratios"></label>
    <label>Unit<select><option value="">All units</option></select></label>
    <button class="ms-btn ms-btn--quiet" type="button">Show all</button>
  </div>
  <p role="status"></p>`;
main.prepend(finder);
const input = finder.querySelector('input');
const select = finder.querySelector('select');
const count = finder.querySelector('[role=status]');
const resume = finder.querySelector('a');

const normalize = (text) => text.toLowerCase().replace(/(\d)\s*[.–—-]\s*(\d)/g, '$1-$2').trim();
const groups = Array.from(main.querySelectorAll('.ms-unit'), (section) => {
  const heading = section.querySelector('h2');
  const unit = heading.id.slice(2);
  if (topics[unit]) heading.textContent += ' · ' + topics[unit];
  select.add(new Option(heading.textContent, unit));
  const lessons = Array.from(section.querySelectorAll('[data-ms-card]'), (card) => {
    const id = card.dataset.msCard;
    const title = card.querySelector('strong').textContent;
    const text = normalize([heading.textContent, 'Lesson', id, title, card.querySelector('.ms-muted').textContent].join(' '));
    return { card, id, title, text };
  });
  return { section, unit, lessons };
});

function filter() {
  const query = normalize(input.value).replace(/\bunit\s*(\d+)\b/g, 'unit$1').split(/\s+/);
  let shown = 0;
  for (const { section, unit, lessons } of groups) {
    const inUnit = !select.value || select.value === unit;
    const before = shown;
    for (const { card, id, text } of lessons) {
      const match = inUnit && query.every((word) => {
        if (/^unit\d+$/.test(word)) return word === 'unit' + unit;
        if (/^\d+-\d+$/.test(word)) return word === id;
        return text.includes(word);
      });
      card.parentElement.hidden = !match;
      if (match) shown++;
    }
    section.hidden = shown === before;
  }
  count.textContent = shown ? `${shown} lesson${shown === 1 ? '' : 's'}` : 'No lessons match. Try another word or choose Show all.';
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
