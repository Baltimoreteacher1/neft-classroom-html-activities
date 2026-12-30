// One card of a stage at a time with Back / Next, remembering where the student is (state[key].at).
import { bi } from './items.mjs';

const $ = (s, root) => root.querySelector(s);

/** cards(): the cards to page through now; all: every card, so ones outside this level stay hidden. */
export function pager({ cards, all = cards(), after, key, name: [en, es], state, save, onShow }) {
  const nav = document.createElement('div');
  nav.className = 'ms-row ms-pager';
  nav.innerHTML = `<button type="button" class="ms-btn ms-btn--quiet" data-page="-1">${bi('Back', 'Atrás')}</button><span class="ms-pager__count" aria-live="polite"></span><button type="button" class="ms-btn" data-page="1">${bi('Next', 'Siguiente')}</button>`;
  after.after(nav);
  const where = (list) => Math.min(Math.max(state[key].at || 0, 0), list.length - 1);
  const show = () => {
    const list = cards(), at = where(list);
    all.forEach((c) => { c.hidden = c !== list[at]; });
    nav.hidden = list.length < 2;
    $('.ms-pager__count', nav).innerHTML = bi(`${en} ${at + 1} of ${list.length}`, `${es} ${at + 1} de ${list.length}`);
    $('[data-page="-1"]', nav).disabled = at === 0;
    $('[data-page="1"]', nav).disabled = at === list.length - 1;
    onShow?.(at, list);
  };
  const go = (at) => {
    state[key].at = at;
    show(); save();
    const list = cards();
    list[where(list)]?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (b) go(where(cards()) + Number(b.dataset.page));
  });
  show();
  return { show, go, nav };
}
