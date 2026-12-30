// Understand: one card at a time, simple to harder. The dots show where the student is; Continue opens the next card once
// this card's questions are done, and every card already reached stays one tap away. The Advanced level adds one card.
import { bi, esc, renderItem } from './items.mjs';
import { openWord } from './vocab.mjs';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

export function setupUnderstand({ L, state, save, lang, level, levels, renderRunner }) {
  const steps = $$('#understand [data-ustep]');
  const progress = $('#understand .ms-uprogress');
  const dots = $('.ms-uprogress__dots', progress);
  const back = $('[data-uback]', progress);
  const forLevel = (sec) => !sec.dataset.forLevel || sec.dataset.forLevel === level();
  const beside = (i, by) => { let k = i + by; while (steps[k] && !forLevel(steps[k])) k += by; return steps[k] ? k : i; };
  // `step` is the furthest card opened (saved since the first version); `at` is the card on screen.
  const reached = () => { const r = Math.min(state.understand.step || 0, steps.length - 1); return forLevel(steps[r]) ? r : beside(r, 1); };
  const at = () => { const a = Math.min(state.understand.at ?? reached(), reached()); return forLevel(steps[a]) ? a : beside(a, -1); };
  const name = (sec) => ($('h3 > ' + (lang() === 'es' ? '.t-es' : '.t-en'), sec) || $('h3 > .t-en', sec))?.textContent || '';
  const show = () => {
    const now = at(), far = reached();
    const shown = steps.map((_, i) => i).filter((i) => forLevel(steps[i]));
    steps.forEach((sec, i) => { sec.hidden = i !== now; });
    const n = shown.indexOf(now) + 1;
    $('.ms-uprogress__text', progress).innerHTML = bi(`Step ${n} of ${shown.length}`, `Paso ${n} de ${shown.length}`);
    dots.innerHTML = shown.map((i, k) => `<li><button type="button" data-udot="${i}"${i === now ? ' aria-current="step"' : ''}${i > far ? ' disabled' : ''} data-done="${i < far}" aria-label="${esc(`${k + 1}. ${name(steps[i])}`)}" title="${esc(name(steps[i]))}"><span>${k + 1}</span></button></li>`).join('');
    back.disabled = shown[0] === now;
  };
  function visit(index) {
    state.understand.at = index;
    show(); save();
    $('h3', steps[index]).focus({ preventScroll: true });
    const top = progress.getBoundingClientRect().top - ($('.ms-stagebar')?.offsetHeight || 0) - 8;
    window.scrollBy({ top }); // every card starts at the same place, just under the bar
  }
  dots.addEventListener('click', (e) => { const b = e.target.closest('[data-udot]'); if (b && !b.disabled) visit(Number(b.dataset.udot)); });
  back.addEventListener('click', () => visit(beside(at(), -1)));
  $('#ms-lang').addEventListener('click', show);
  const ready = (sec) => {
    // A step with questions opens the next one only after each question is answered or worked through.
    const qs = $$('[data-uq]', sec);
    return qs.every((q) => state.understand.checks[q.dataset.uq]?.result);
  };
  const gate = (sec) => {
    const b = $('[data-ucontinue]', sec);
    if (!b) return;
    b.disabled = !ready(sec);
    let why = $('.ms-ustep__why', sec);
    if (!why) { why = document.createElement('span'); why.className = 'ms-ustep__why'; why.innerHTML = bi('Answer above to go on.', 'Responde arriba para seguir.'); b.before(why); }
    why.hidden = !b.disabled;
  };
  steps.forEach((sec, i) => {
    $('[data-ucontinue]', sec)?.addEventListener('click', () => {
      const to = beside(i, 1);
      state.understand.step = Math.max(reached(), to);
      visit(to);
    });
  });

  // Words: say it, then tap to open the word's card (picture, English and Spanish).
  const cards = $$('#understand .ms-flip');
  const score = $('#understand .ms-flip__score');
  cards.forEach((b) => b.addEventListener('click', () => {
    b.dataset.seen = 'true';
    b.classList.add('is-collected');
    openWord(L.understand.vocabulary[Number(b.dataset.word)], b);
    const seen = cards.filter((c) => c.dataset.seen).length;
    if (score) score.innerHTML = bi(`${seen} of ${cards.length} words checked`, `${seen} de ${cards.length} palabras revisadas`);
  }));

  // Questions: the word check from the lesson's words, then an easier and a harder practice question.
  const regular = L.practice.regular.filter((it) => it.kind !== 'expr'); // typed questions never gate Continue
  const harder = regular.find((it) => /^onLevel/.test(it.id) && it !== regular[0]) || regular[regular.length - 1];
  const sources = { words: L.understand.wordQuiz || [], 0: regular.slice(0, 1), 1: harder && harder !== regular[0] ? [harder] : regular.slice(1, 2) };
  $$('#understand [data-ucheck]').forEach((host) => {
    const items = sources[host.dataset.ucheck] || [];
    const sec = host.closest('[data-ustep]');
    host.innerHTML = items.map((it) => `<div data-uq="${esc(it.id)}"></div>`).join('');
    items.forEach((it, k) => renderItem($(`[data-uq="${CSS.escape(it.id)}"]`, host), it, {
      label: host.dataset.ucheck === 'words' ? [`Word ${k + 1} of ${items.length}`, `Palabra ${k + 1} de ${items.length}`] : ['Check yourself', 'Compruébalo'],
      misconceptions: L.misconceptions,
      rec: state.understand.checks[it.id],
      onChange: (rec) => {
        state.understand.checks[it.id] = rec;
        // A practice question already answered here counts in Practice too, so it is not asked twice.
        if (rec.result && host.dataset.ucheck !== 'words' && !state.practice.items[it.id]?.result) {
          state.practice.items[it.id] = rec;
          for (const lv of levels()) if (state.practice.current[lv] === it.id) state.practice.current[lv] = null;
          renderRunner();
        }
        gate(sec); save();
      },
    }));
    gate(sec);
  });

  // Worked examples: one step at a time.
  $$('#understand [data-walk]').forEach((card) => {
    const lines = $$('li', card);
    let shown = 1;
    const walk = () => {
      lines.forEach((li, i) => { li.hidden = i >= shown; });
      $('.ms-walk', card).hidden = shown >= lines.length;
    };
    $('[data-walk-next]', card).addEventListener('click', () => { shown++; walk(); });
    $('[data-walk-all]', card).addEventListener('click', () => { shown = lines.length; walk(); });
    walk();
  });

  // 6-5: tap each coloured part to name it.
  const fig = $('#understand [data-partsfig]');
  if (fig) {
    const parts = $$('[data-fig-part]', fig);
    const tapped = new Set();
    parts.forEach((b) => b.addEventListener('click', () => {
      parts.forEach((t) => t.classList.toggle('is-on', t === b));
      $(`[data-fig-legend="${b.dataset.figPart}"]`, fig).hidden = false;
      tapped.add(b);
      // Once every coloured part is named, the terms line closes the picture.
      if (tapped.size === parts.length) $('[data-fig-legend="term"]', fig).hidden = false;
    }));
  }
  // 6-1: Keep, Change, Flip one move at a time, then the model that checks the answer.
  $$('#understand [data-kcf]').forEach((figure) => {
    const tabs = $$('[data-kcf-tab]', figure);
    const panels = $$('[data-kcf-panel]', figure);
    const LAST = 5;
    const reached = panels.map(() => 1);
    let current = 0;
    const paint = () => {
      panels.forEach((panel, i) => {
        panel.hidden = i !== current;
        $$('[data-kcf-move]', panel).forEach((li) => { li.hidden = Number(li.dataset.kcfMove) > reached[i]; });
        $('[data-kcf-next]', panel).hidden = reached[i] >= LAST;
      });
      tabs.forEach((t, i) => t.setAttribute('aria-pressed', String(i === current)));
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => { current = i; paint(); }));
    panels.forEach((panel, i) => {
      $('[data-kcf-next]', panel).addEventListener('click', () => { reached[i] = Math.min(LAST, reached[i] + 1); paint(); });
      $('[data-kcf-reset]', panel).addEventListener('click', () => { reached[i] = 1; paint(); });
    });
    paint();
  });
  const ans = $('#ms-yourturn');
  if (ans) {
    ans.value = state.understand.answer || '';
    ans.addEventListener('input', () => { state.understand.answer = ans.value; save(); });
  }
  show();
  return { resume: () => visit(at()), refresh: show };
}
