// MSTAR Practice: four questions a level in the style of the state test. Plain on purpose: no hints before a first try,
// answers can be crossed out, a question can be flagged, and the last question is written and scored with its rubric.
import { checkNumber } from './core.mjs';
import { bi, esc } from './items.mjs';
import { isAnswered, isRight, pointsFor, tidyNumber } from './mstar-rules.mjs';
import { mountSketch } from './sketch.mjs';
import { mountTool } from './vis-tools.mjs';

const $ = (s, root) => root.querySelector(s);
const $$ = (s, root) => [...root.querySelectorAll(s)];
const LETTERS = 'ABCDEF';
const KIND = {
  mc: ['Choose one answer.', 'Elige una respuesta.'],
  num: ['Type a number.', 'Escribe un número.'],
  two: ['Answer Part A and Part B.', 'Responde la Parte A y la Parte B.'],
  tool: ['Use the model to show your answer.', 'Usa el modelo para mostrar tu respuesta.'],
  cr: ['Write your answer. Show your work.', 'Escribe tu respuesta. Muestra tu trabajo.'],
};
const kindLine = (item) => item.kind === 'ms'
  ? bi(`Choose ${item.correct.length} answers.`, `Elige ${item.correct.length} respuestas.`)
  : bi(...KIND[item.kind]);
const pointText = (n) => bi(`${n} ${n === 1 ? 'point' : 'points'}`, `${n} ${n === 1 ? 'punto' : 'puntos'}`);
const choiceList = (item, name, value, multi, rec) => `<fieldset class="mt-choices" data-group="${name}"><legend class="sr-only">${bi('Answer choices', 'Opciones de respuesta')}</legend>${item.choices
  .map((c, i) => {
    const on = multi ? Array.isArray(value) && value.includes(i) : value === i;
    const mark = rec?.done && (multi ? item.correct.includes(i) : item.correct === i) ? ' is-key' : '';
    return `<div class="mt-choice${mark}" data-out="${Boolean(rec?.out?.[name]?.includes(i))}"><label><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${i}"${on ? ' checked' : ''}${rec?.done ? ' disabled' : ''}><span class="mt-letter" aria-hidden="true">${LETTERS[i]}</span><span>${bi(c, item.choicesEs?.[i])}</span></label><button type="button" class="mt-out" data-cross="${i}" aria-pressed="${Boolean(rec?.out?.[name]?.includes(i))}"${rec?.done ? ' hidden' : ''}><span aria-hidden="true">✕</span><span class="sr-only">${bi(`Cross out ${LETTERS[i]}`, `Tachar ${LETTERS[i]}`)}</span></button></div>`;
  })
  .join('')}</fieldset>`;

/** ctx: { host, L, plus, state, save, level, short } — short() is true when the student asked for fewer questions. */
export function setupMstar({ host, L, plus, state, save, level, short }) {
  const all = () => plus.mstar?.[level()] || [];
  const items = () => (short() ? all().filter((_, i) => i === 0 || i === 2) : all());
  const store = state.mstar;
  const rec = (item) => (store.items[item.id] ||= {});

  function dots(list, at) {
    return `<ol class="mt-dots">${list.map((it, i) => {
      const r = store.items[it.id] || {};
      const word = r.done ? ['done', 'terminada'] : r.flag ? ['flagged', 'marcada'] : ['to do', 'pendiente'];
      return `<li><button type="button" data-go="${i}" data-done="${Boolean(r.done)}" data-flag="${Boolean(r.flag)}"${i === at ? ' aria-current="step"' : ''}><span aria-hidden="true">${r.done ? '✓' : i + 1}</span><span class="sr-only">${bi(`Question ${i + 1}, ${word[0]}`, `Pregunta ${i + 1}, ${word[1]}`)}</span></button></li>`;
    }).join('')}</ol>`;
  }
  function body(item, r) {
    if (item.kind === 'mc' || item.kind === 'ms') return choiceList(item, 'x', r.value, item.kind === 'ms', r);
    if (item.kind === 'two') return ['a', 'b'].map((k) => `<div class="mt-part"><p class="mt-part__q"><strong>${bi(`Part ${k.toUpperCase()}`, `Parte ${k.toUpperCase()}`)}</strong> ${bi(item[k].prompt, item[k].promptEs)}</p>${choiceList(item[k], k, r.value?.[k], false, r)}</div>`).join('');
    if (item.kind === 'num') return `<p class="mt-num"><label for="mt-num">${bi('Answer', 'Respuesta')}</label><input id="mt-num" class="ms-input" type="text" inputmode="text" autocomplete="off" value="${esc(r.value ?? '')}"${r.done ? ' disabled' : ''}> <span>${item.unit ? bi(item.unit, item.unitEs) : ''}</span></p>`;
    if (item.kind === 'tool') return '<div class="ms-vtool mt-tool" data-mt-tool></div>';
    return `${item.parts.map((p, i) => `<div class="mt-part"><label class="mt-part__q" for="mt-w${i}">${item.parts.length > 1 ? `<strong>${LETTERS[i]}.</strong> ` : ''}${bi(p.en, p.es)}</label><textarea id="mt-w${i}" rows="3" data-write="${i}">${esc(r.text?.[i] || '')}</textarea></div>`).join('')}
      ${item.final === undefined ? '' : `<p class="mt-num"><label for="mt-num">${bi('Final answer', 'Respuesta final')}</label><input id="mt-num" class="ms-input" type="text" autocomplete="off" value="${esc(r.value ?? '')}"> <span>${item.unit ? bi(item.unit, item.unitEs) : ''}</span></p>`}
      <details class="mt-draw"><summary>${bi('Drawing box', 'Cuadro para dibujar')}</summary><div data-sketch></div></details>`;
  }
  function crReview(item, r) {
    if (!r.done) return '';
    const got = pointsFor(item, r);
    const right = item.final === undefined || r.value === undefined || r.value === '' ? '' : checkNumber({ answer: item.final }, tidyNumber(item, r.value)).correct
      ? `<p class="mt-ok">✓ ${bi('Your final answer is right.', 'Tu respuesta final es correcta.')}</p>`
      : `<p class="mt-no">${bi('Check your final answer against the sample.', 'Compara tu respuesta final con el ejemplo.')}</p>`;
    return `${right}<fieldset class="mt-rubric"><legend>${bi('Score your work. Check each thing you did.', 'Califica tu trabajo. Marca cada cosa que hiciste.')}</legend>${item.rubric.map((x, i) => `<label><input type="checkbox" data-rub="${i}"${r.rubric?.[i] ? ' checked' : ''}><span>${bi(x.en, x.es)}</span><b>${pointText(x.pts)}</b></label>`).join('')}<p class="mt-score" aria-live="polite">${bi(`${got} of ${item.points} points`, `${got} de ${item.points} puntos`)}</p></fieldset>
      <details class="ms-support" open><summary>${bi('A strong answer', 'Una respuesta completa')}</summary><p>${bi(item.sample, item.sampleEs)}</p></details>`;
  }
  function summary(list) {
    if (!list.length || !list.every((it) => store.items[it.id]?.done)) return '';
    const got = list.reduce((sum, it) => sum + pointsFor(it, store.items[it.id]), 0);
    const total = list.reduce((sum, it) => sum + it.points, 0);
    return `<div class="mt-summary"><p><strong>${bi(`Set finished: ${got} of ${total} points`, `Práctica terminada: ${got} de ${total} puntos`)}</strong> ${bi('This is practice. It is not a real MSTAR score.', 'Esto es práctica. No es una calificación real de MSTAR.')}</p><button type="button" class="ms-btn" data-goto="games">${bi('Go to Games', 'Ir a Juegos')}</button></div>`;
  }

  let toolWatch = null;
  function show(focus = false) {
    const list = items();
    if (!list.length) { host.innerHTML = ''; return; }
    const at = Math.min(Math.max(0, Math.trunc(store.at[level()]) || 0), list.length - 1);
    const item = list[at], r = rec(item);
    toolWatch?.disconnect();
    host.innerHTML = `<div class="mt-bar">${dots(list, at)}<button type="button" class="mt-flag" data-flagit aria-pressed="${Boolean(r.flag)}"><span aria-hidden="true">⚑</span> ${bi('Flag for later', 'Marcar para después')}</button></div>
      ${summary(list)}
      <article class="mt-card" data-kind="${item.kind}" data-mt="${esc(item.id)}">
        <div class="mt-read"><p class="mt-kind">${bi(`Question ${at + 1} of ${list.length}`, `Pregunta ${at + 1} de ${list.length}`)} <span>${pointText(item.points)}</span></p><p class="mt-prompt" tabindex="-1">${bi(item.prompt, item.promptEs)}</p>${item.figureHtml ? `<div class="mt-fig">${item.figureHtml}</div>` : ''}</div>
        <div class="mt-work"><p class="mt-how">${kindLine(item)}</p>${body(item, r)}
          <div class="ms-row mt-actions">${item.kind === 'tool' || r.done ? '' : `<button type="button" class="ms-btn" data-check>${item.kind === 'cr' ? bi('Score my work', 'Calificar mi trabajo') : bi('Check my answer', 'Revisar mi respuesta')}</button>`}${!r.done && r.tries > 1 && !['tool', 'cr'].includes(item.kind) ? `<button type="button" class="ms-btn ms-btn--quiet" data-reveal>${bi('Show the answer', 'Mostrar la respuesta')}</button>` : ''}</div>
          <div class="mt-fb" role="status" aria-live="polite">${r.done ? review(item, r) : ''}</div>${item.kind === 'cr' ? crReview(item, r) : ''}
        </div>
      </article>
      <div class="ms-row ms-pager"><button type="button" class="ms-btn ms-btn--quiet" data-go="${at - 1}"${at ? '' : ' disabled'}>${bi('Back', 'Atrás')}</button><button type="button" class="ms-btn${r.done ? '' : ' ms-btn--quiet'}" data-go="${at + 1}"${at < list.length - 1 ? '' : ' disabled'}>${bi('Next question', 'Siguiente pregunta')}</button></div>`;
    bind(item, r);
    if (focus) $('.mt-prompt', host).focus({ preventScroll: true });
  }
  /** What the card says once a question is finished. */
  function review(item, r) {
    if (item.kind === 'cr') return '';
    const lead = r.result === 'independent' ? bi('Correct on your first try.', 'Correcto en tu primer intento.') : r.result === 'revealed' ? bi('Here is the answer.', 'Esta es la respuesta.') : bi('Correct.', 'Correcto.');
    return `<p class="${r.result === 'revealed' ? 'mt-no' : 'mt-ok'}"><strong>${lead}</strong> ${bi(item.explain, item.explainEs)}</p>`;
  }
  function wrongText(item, value) {
    if (item.kind === 'mc' && item.why?.[value]) return bi(item.why[value], item.whyEs?.[value]);
    if (item.kind === 'ms') {
      const right = value.filter((v) => item.correct.includes(v)).length, bad = value.find((v) => !item.correct.includes(v));
      return `${bi(`${right} of your ${value.length} choices ${right === 1 ? 'is' : 'are'} right.`, `${right} de tus ${value.length} opciones ${right === 1 ? 'es correcta' : 'son correctas'}.`)} ${item.why?.[bad] ? `${LETTERS[bad]}: ${bi(item.why[bad], item.whyEs?.[bad])}` : ''}`;
    }
    if (item.kind === 'two') {
      const a = value.a === item.a.correct, b = value.b === item.b.correct;
      return a ? bi('Part A is right. Look again at Part B.', 'La Parte A está bien. Revisa la Parte B.') : b ? bi('Part B is right. Look again at Part A.', 'La Parte B está bien. Revisa la Parte A.') : bi('Look again at Part A first.', 'Revisa primero la Parte A.');
    }
    return bi('Read the question again and check each step.', 'Lee la pregunta otra vez y revisa cada paso.');
  }
  function finish(item, r, result, focus = true) {
    r.done = true; r.result = result;
    save(); show();
    if (!focus) return;
    // The card was drawn again, so the student (and a screen reader) is taken to what it says now.
    const next = $(item.kind === 'cr' ? '.mt-rubric' : '.mt-fb', host);
    next.tabIndex = -1;
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest' });
  }
  function bind(item, r) {
    const fb = $('.mt-fb', host);
    $$('[data-go]', host).forEach((b) => b.addEventListener('click', () => { store.at[level()] = Number(b.dataset.go); save(); show(true); }));
    $('[data-flagit]', host).addEventListener('click', () => { r.flag = !r.flag; save(); show(); $('[data-flagit]', host).focus(); });
    $$('.mt-choices', host).forEach((group) => {
      const name = group.dataset.group;
      group.addEventListener('change', (e) => {
        const picked = $$('input:checked', group).map((x) => Number(x.value));
        if (item.kind === 'ms') {
          if (picked.length > item.correct.length) {
            e.target.checked = false;
            fb.innerHTML = `<p class="mt-no">${bi(`Choose only ${item.correct.length}. Uncheck one to change it.`, `Elige solo ${item.correct.length}. Desmarca una para cambiarla.`)}</p>`;
            return;
          }
          r.value = picked;
        } else if (item.kind === 'two') r.value = { ...r.value, [name]: picked[0] };
        else r.value = picked[0];
        fb.textContent = ''; save();
      });
      $$('[data-cross]', group).forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.cross), out = ((r.out ||= {})[name] ||= []);
        if (out.includes(i)) out.splice(out.indexOf(i), 1); else out.push(i);
        const on = out.includes(i);
        b.setAttribute('aria-pressed', String(on));
        b.closest('.mt-choice').dataset.out = String(on);
        save();
      }));
    });
    const num = $('#mt-num', host);
    num?.addEventListener('input', () => { r.value = num.value; if (item.kind === 'num') fb.textContent = ''; save(); });
    num?.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('[data-check]', host)?.click(); });
    $$('[data-write]', host).forEach((t) => t.addEventListener('input', () => { (r.text ||= [])[Number(t.dataset.write)] = t.value; save(); }));
    $$('[data-rub]', host).forEach((c) => c.addEventListener('change', () => {
      (r.rubric ||= [])[Number(c.dataset.rub)] = c.checked; save();
      const got = pointsFor(item, r);
      $('.mt-score', host).innerHTML = bi(`${got} of ${item.points} points`, `${got} de ${item.points} puntos`);
    }));
    const draw = $('.mt-draw', host);
    draw?.addEventListener('toggle', () => { if (draw.open) mountSketch($('[data-sketch]', draw), { saved: r.ink, onSave: (ink) => { r.ink = ink; save(); } }); });
    if (r.ink?.length && draw) draw.open = true;
    const tool = $('[data-mt-tool]', host);
    if (tool) {
      mountTool(tool, item.tool, `mstar.${item.id}`);
      const solved = () => {
        if (r.done || tool.dataset.solved !== 'true') return;
        // The tool keeps its own work and checks; the record only says how the question ended.
        finish(item, r, tool.dataset.shown === 'true' ? 'revealed' : 'supported', tool.contains(document.activeElement));
      };
      toolWatch = new MutationObserver(solved);
      toolWatch.observe(tool, { attributes: true, attributeFilter: ['data-solved'] });
      solved();
    }
    $('[data-reveal]', host)?.addEventListener('click', () => { r.value = item.kind === 'two' ? { a: item.a.correct, b: item.b.correct } : item.kind === 'num' ? String(item.answer) : item.correct; finish(item, r, 'revealed'); });
    $('[data-check]', host)?.addEventListener('click', () => {
      if (item.kind === 'cr') {
        if ((r.text || []).join('').trim().length < 15) { fb.innerHTML = `<p class="mt-no">${bi('Write your answer first. Then you can score it.', 'Primero escribe tu respuesta. Luego la puedes calificar.')}</p>`; return; }
        finish(item, r, 'supported');
        return;
      }
      if (!isAnswered(item, r.value)) { fb.innerHTML = `<p class="mt-no">${kindLine(item)}</p>`; return; }
      if (item.kind === 'num' && !checkNumber({ answer: item.answer }, tidyNumber(item, r.value)).parsed) {
        fb.innerHTML = `<p class="mt-no">${bi('Type only a number, such as 18, 2.5 or 3/4.', 'Escribe solo un número, como 18, 2.5 o 3/4.')}</p>`;
        return;
      }
      // Checking the same answer again (or a double click) is not a new try.
      const answer = JSON.stringify(r.value);
      if (r.last !== answer) { r.tries = (r.tries || 0) + 1; r.last = answer; }
      if (isRight(item, r.value)) { finish(item, r, r.tries === 1 ? 'independent' : 'supported'); return; }
      const text = wrongText(item, r.value);
      save(); show();
      $('.mt-fb', host).innerHTML = `<p class="mt-no"><strong>${bi('Not yet.', 'Todavía no.')}</strong> ${text}</p>`;
      $('[data-check]', host)?.focus({ preventScroll: true });
    });
  }
  document.getElementById('ms-lang')?.addEventListener('click', () => { const a = host.contains(document.activeElement); if (!a) show(); });
  show();
  return { refresh: () => show() };
}
