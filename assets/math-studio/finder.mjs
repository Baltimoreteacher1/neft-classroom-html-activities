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
  .ms-finder-progress { margin-bottom: 16px; padding: 12px 16px; border-radius: 10px; background: var(--ms-cream); border: 1px solid var(--ms-line); }
  .ms-finder-progress__head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; font-size: 0.92rem; font-weight: 700; margin-bottom: 8px; }
  .ms-finder-progress__bar { height: 10px; border-radius: 999px; background: #e3ded2; overflow: hidden; }
  .ms-finder-progress__bar > span { display: block; height: 100%; background: var(--ms-teal); border-radius: 999px; transition: width 240ms ease; }
  .ms-finder-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .ms-chip { min-height: 44px; padding: 6px 14px; border-radius: 999px; border: 1.5px solid var(--ms-line); background: var(--ms-paper); color: var(--ms-navy); font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; transition: background-color 140ms ease, border-color 140ms ease; }
  .ms-chip:hover { background: var(--ms-teal-soft); border-color: var(--ms-teal); }
  .ms-chip[aria-pressed="true"] { background: var(--ms-navy); color: #fff; border-color: var(--ms-navy); }
  .ms-unit-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .ms-unit-pill { min-height: 36px; padding: 4px 11px; border-radius: 8px; border: 1px solid var(--ms-line); background: var(--ms-cream); color: var(--ms-navy); font: inherit; font-size: 0.85rem; font-weight: 700; cursor: pointer; }
  .ms-unit-pill:hover { background: var(--ms-teal-soft); border-color: var(--ms-teal); }
  .ms-unit-pill[aria-pressed="true"] { background: var(--ms-teal-ink); color: #fff; border-color: var(--ms-teal-ink); }
  @media (prefers-reduced-motion: reduce) { .ms-finder-progress__bar > span, .ms-chip { transition: none; } }
`;
document.head.append(styles);

const finder = document.createElement('search');
finder.className = 'ms-find';
finder.setAttribute('aria-label', 'Learning Lab lessons');
finder.innerHTML = `
  <div class="ms-finder-progress" data-progress-strip hidden>
    <div class="ms-finder-progress__head"><span data-progress-label></span><span data-progress-pct></span></div>
    <div class="ms-finder-progress__bar"><span style="width:0%"></span></div>
  </div>
  <a hidden><strong></strong><span></span></a>
  <div class="ms-fields">
    <label>Find a lesson<input type="search" placeholder="Try 3-3 or ratios"></label>
    <label>Unit<select><option value="">All units</option></select></label>
    <button class="ms-btn ms-btn--quiet" type="button" data-clear>Show all</button>
  </div>
  <div class="ms-finder-chips" role="group" aria-label="Filter by progress">
    <button type="button" class="ms-chip" data-status-filter="" aria-pressed="true">All</button>
    <button type="button" class="ms-chip" data-status-filter="started" aria-pressed="false">In progress</button>
    <button type="button" class="ms-chip" data-status-filter="done" aria-pressed="false">Completed</button>
    <button type="button" class="ms-chip" data-status-filter="new" aria-pressed="false">Not started</button>
  </div>
  <div class="ms-unit-pills" role="group" aria-label="Quick unit filter">
    <button type="button" class="ms-unit-pill" data-unit-pill="" aria-pressed="true">All units</button>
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
  const pillBar = finder.querySelector('.ms-unit-pills');
  if (pillBar) {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'ms-unit-pill';
    pill.dataset.unitPill = unit;
    pill.setAttribute('aria-pressed', 'false');
    pill.textContent = `Unit ${unit}`;
    pillBar.append(pill);
  }
  const lessons = Array.from(section.querySelectorAll('[data-ms-card]'), (card) => {
    const id = card.dataset.msCard;
    const title = card.querySelector('strong').textContent;
    const text = normalize([heading.textContent, 'Lesson', id, title, card.querySelector('.ms-muted').textContent].join(' '));
    return { card, id, title, text };
  });
  return { section, unit, lessons };
});

let statusFilter = '';
const statusChips = Array.from(finder.querySelectorAll('[data-status-filter]'));

function filter() {
  const query = normalize(input.value).replace(/\bunit\s*(\d+)\b/g, 'unit$1').split(/\s+/);
  let shown = 0;
  for (const { section, unit, lessons } of groups) {
    const inUnit = !select.value || select.value === unit;
    const before = shown;
    for (const { card, id, text } of lessons) {
      const cardStatus = card.dataset.status || 'new';
      const statusOk = !statusFilter || cardStatus === statusFilter;
      const match = inUnit && statusOk && query.every((word) => {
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
  let latest = 0, startedCount = 0, doneCount = 0, totalCount = 0;
  resume.hidden = true;
  for (const { lessons } of groups) {
    for (const { card, id, title } of lessons) {
      totalCount++;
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
      if (reflected) doneCount++;
      startedCount++;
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
  const strip = finder.querySelector('[data-progress-strip]');
  if (strip && totalCount > 0) {
    strip.hidden = false;
    const pct = Math.round((doneCount / totalCount) * 100);
    strip.querySelector('[data-progress-label]').textContent = `${startedCount} of ${totalCount} lessons started · ${doneCount} completed`;
    strip.querySelector('[data-progress-pct]').textContent = `${pct}%`;
    strip.querySelector('.ms-finder-progress__bar > span').style.width = `${pct}%`;
  }
}

input.addEventListener('input', filter);
const unitPills = Array.from(finder.querySelectorAll('[data-unit-pill]'));
const syncUnitPills = () => unitPills.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.unitPill === select.value)));
select.addEventListener('change', () => { syncUnitPills(); filter(); });
unitPills.forEach((pill) => pill.addEventListener('click', () => {
  select.value = pill.dataset.unitPill;
  syncUnitPills();
  filter();
}));
statusChips.forEach((chip) => chip.addEventListener('click', () => {
  statusFilter = chip.dataset.statusFilter;
  statusChips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
  filter();
}));
finder.querySelector('[data-clear]').addEventListener('click', () => {
  input.value = select.value = '';
  statusFilter = '';
  syncUnitPills();
  statusChips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.statusFilter === '')));
  filter();
  input.focus();
});
refreshProgress();
filter();
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    refreshProgress();
    filter();
  }
});
