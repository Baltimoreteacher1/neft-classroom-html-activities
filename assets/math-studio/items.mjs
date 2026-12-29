// One question card for every Math Studio item kind (mc, num, ea), with the support ladder from core.mjs: an attention
// cue, the model or a visual hint, structured guidance, then a complete worked example and a different question.
import { checkChoice, checkNumber, checkStep, freshRecord, nextSupport, recordAttempt, revealWorked } from './core.mjs';
import { burst, mathKeys, wireKeys } from './delight.mjs';
import { addHit, isRepeat, mountRepair, repairFor } from './repair.mjs';
import { checkTyped, typedInput } from './typed.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const bi = (en, es) => `<span class="t-en">${esc(en)}</span>${es && es !== en ? `<span class="t-es" lang="es">${esc(es)}</span>` : ''}`;
let uid = 0;

/**
 * Render `item` into `host`. `rec` is the saved record (or null). Options:
 *   misconceptions  tag -> { name, fix } for the lesson
 *   onChange(rec)   called after every attempt, hint or reveal (the caller saves)
 *   onModel(item, rec)  practice -> model hand-off; offered only when item.model exists
 *   onNext()        "Try a new question" after a worked example or a correct answer
 *   independentOnly first answer is the evidence (Reflect): no hints offered before the first attempt
 *   label           eyebrow text such as "Question 2 of 8"
 *   saveDraft       save editable responses separately from submitted ones
 */
export function renderItem(host, item, opts = {}) {
  let rec = { ...freshRecord(), ...(opts.rec || {}) };
  const n = ++uid;
  const hints = item.hints || [];
  const hasModel = Boolean(item.model && opts.onModel || opts.tool);
  const visualHtml = item.diagramHtml
    ? `<div class="ms-item__visual">${item.diagramHtml}</div>`
    : item.image
      ? `<figure class="ms-item__visual"><img src="${esc(item.image)}" alt="${esc(item.imageAlt || '')}" loading="lazy"></figure>`
      : '';
  const body =
    item.kind === 'mc'
      ? `<fieldset class="ms-choices${item.choices.every((c, i) => Math.max(String(c).length, String(item.choicesEs?.[i] ?? '').length) <= 16) ? ' ms-choices--short' : ''}"><legend class="sr-only">Choose one answer</legend>${item.choices
          .map((c, i) => `<label class="ms-choice"><input type="radio" name="ms-q${n}" value="${i}"><span class="ms-choice__key" aria-hidden="true">${String.fromCharCode(65 + i)}</span><span>${bi(c, item.choicesEs?.[i])}</span></label>`)
          .join('')}</fieldset>`
      : item.kind === 'ea'
        ? `<fieldset class="ms-choices ms-steps"><legend>${bi('Which step has the mistake?', '¿Qué paso tiene el error?')}</legend>${item.steps
            .map((s, i) => `<label class="ms-choice"><input type="radio" name="ms-q${n}" value="${i}"><span><strong>${bi(`Step ${i + 1}: ${s.label}`, s.labelEs ? `Paso ${i + 1}: ${s.labelEs}` : '')}</strong> ${bi(s.work, s.workEs)}</span></label>`)
            .join('')}</fieldset>`
        : item.kind === 'expr'
          ? typedInput(item, `ms-in${n}`, { bi })
          : `<label class="ms-label" for="ms-in${n}">${bi('Your answer', 'Tu respuesta')}${item.unit ? ` <span class="ms-muted">(${esc(item.unit)})</span>` : ''}</label><input id="ms-in${n}" class="ms-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false">${mathKeys()}`;
  host.innerHTML = `<article class="ms-item" data-item="${esc(item.id)}">
    ${opts.label ? `<p class="ms-eyebrow">${Array.isArray(opts.label) ? bi(...opts.label) : esc(opts.label)}</p>` : ''}
    <p class="ms-prompt" tabindex="-1">${bi(item.prompt, item.promptEs)}</p>
    ${visualHtml}
    ${body}
    <div class="ms-row ms-item__actions">
      <button type="button" class="ms-btn" data-act="check">${bi('Check', 'Revisar')}</button>
      <button type="button" class="ms-btn ms-btn--quiet" data-act="hint">${bi('Hint', 'Pista')}</button>
      ${item.model && opts.onModel ? `<button type="button" class="ms-btn ms-btn--quiet" data-act="model">${bi('Open this question’s model', 'Abrir el modelo de esta pregunta')}</button>` : ''}
      <button type="button" class="ms-btn ms-btn--link" data-act="worked" hidden>${bi('Show me a worked example', 'Muéstrame un ejemplo resuelto')}</button>
    </div>
    <div class="ms-feedback" role="status" aria-live="polite"></div>
    <div class="ms-repair" hidden></div>
    <div class="ms-hints" role="log" aria-label="Hints / Pistas" aria-relevant="additions"></div>
    <div class="ms-workedout" hidden></div>
    ${opts.tool ? `<details class="ms-question-tool"><summary>${bi(...opts.tool.label)}</summary><div class="ms-question-tool__body"></div></details>` : ''}
  </article>`;
  const $ = (s) => host.querySelector(s);
  const fb = $('.ms-feedback');
  const hintBtn = $('[data-act="hint"]');
  const workedBtn = $('[data-act="worked"]');

  const tool = $('.ms-question-tool');
  tool?.addEventListener('toggle', () => {
    if (!tool.open || tool.dataset.ready) return;
    tool.dataset.ready = 'true';
    opts.tool.mount(tool.querySelector('.ms-question-tool__body'));
    if (!rec.result) {
      rec = { ...rec, model: true };
      change();
    }
  });
  const written = item.kind === 'num' || item.kind === 'expr';
  if (written) wireKeys($('.ms-keys'), $('.ms-item > .ms-input'));
  const response = () => {
    if (written) return $('.ms-item > .ms-input').value.trim();
    const picked = host.querySelector('input[type=radio]:checked');
    return picked ? Number(picked.value) : null;
  };
  const say = (cls, html) => { fb.className = `ms-feedback ${cls}`; fb.innerHTML = html; };
  const lockIfDone = () => {
    if (!rec.result) return;
    host.querySelectorAll('.ms-choices input, .ms-item > .ms-input').forEach((el) => { el.disabled = true; });
    $('[data-act="check"]').disabled = true;
    hintBtn.disabled = true;
    $('.ms-item').dataset.result = rec.result;
    host.querySelectorAll('.ms-keys button').forEach((el) => { el.disabled = true; });
    if (rec.result !== 'revealed') host.querySelector('input[type=radio]:checked')?.closest('.ms-choice').classList.add('is-right');
    if (opts.onNext && !$('[data-act="next"]')) {
      const next = document.createElement('button');
      next.type = 'button'; next.className = 'ms-btn'; next.dataset.act = 'next';
      next.innerHTML = bi('Try a new question', 'Prueba una pregunta nueva');
      next.addEventListener('click', () => opts.onNext());
      $('.ms-item__actions').append(next);
    }
  };
  const syncSupport = () => {
    const s = nextSupport(rec, item, hasModel);
    hintBtn.hidden = !hints.length || rec.hints >= hints.length || (opts.independentOnly && rec.attempts === 0);
    hintBtn.querySelector('.t-en').textContent = rec.hints ? `Next hint (${rec.hints + 1} of ${hints.length})` : 'Hint';
    const es = hintBtn.querySelector('.t-es');
    if (es) es.textContent = rec.hints ? `Siguiente pista (${rec.hints + 1} de ${hints.length})` : 'Pista';
    workedBtn.hidden = Boolean(rec.result) || !(rec.wrong >= 2 || rec.hints >= hints.length && rec.hints > 0 || s.level === 'worked');
  };
  const showHints = () => {
    const list = $('.ms-hints');
    const shown = list.childElementCount;
    list.insertAdjacentHTML('beforeend', hints.slice(shown, rec.hints).map((h, j) => {
      const i = shown + j;
      return `<p class="ms-hint" tabindex="-1"><span class="ms-hint__n">${i + 1}</span>${bi(h, item.hintsEs?.[i])}</p>`;
    }).join(''));
  };
  const showWorked = () => {
    const box = $('.ms-workedout');
    const fix = item.kind === 'ea' && item.correctWork ? `<p><strong>${bi('Corrected work:', 'Trabajo corregido:')}</strong> ${bi(item.correctWork, item.correctWorkEs)}</p>` : '';
    const key = item.kind === 'mc' ? `<p><strong>${bi('Answer:', 'Respuesta:')}</strong> ${bi(item.choices[item.correct], item.choicesEs?.[item.correct])}</p>` : item.kind === 'ea' ? `<p><strong>${bi(`The mistake is in step ${item.errorStep + 1}.`, `El error está en el paso ${item.errorStep + 1}.`)}</strong></p>` : `<p><strong>${bi('Answer:', 'Respuesta:')}</strong> ${esc(item.answer)}</p>`;
    box.innerHTML = `<h4>${bi('Worked example', 'Ejemplo resuelto')}</h4>${key}<p>${bi(item.explanation || '', item.explanationEs)}</p>${fix}<p class="ms-muted">${bi('Read it through, then try a new question so you can use the idea yourself.', 'Léelo y luego prueba una pregunta nueva para usar la idea tú mismo.')}</p>`;
    box.hidden = false;
  };
  const showRepair = () => {
    if (!rec.repair) return;
    mountRepair($('.ms-repair'), rec.repair.tag, {
      bi, esc, id: `ms-repair${n}`, solved: rec.repair.done,
      done: (tag) => { rec = { ...rec, repair: { tag, done: true } }; change(); },
    });
  };
  const restore = () => {
    const saved = rec.result ? rec.response : rec.draft ?? rec.response;
    if (saved !== null && saved !== undefined) {
      if (written) $('.ms-item > .ms-input').value = saved;
      else {
        const picked = [...host.querySelectorAll('input[type=radio]')].find((el) => el.value === String(saved));
        if (picked) picked.checked = true;
      }
    }
    showHints();
    showRepair();
    if (rec.result === 'independent' || rec.result === 'supported') say('ms-ok', `<strong>${bi(rec.result === 'independent' ? 'Correct on your own.' : 'Correct with support.', rec.result === 'independent' ? 'Correcto por tu cuenta.' : 'Correcto con apoyo.')}</strong> ${bi(item.explanation || '', item.explanationEs)}`);
    if (rec.worked) showWorked();
    (rec.ruledOut || []).forEach((v) => host.querySelector(`input[value="${v}"]`)?.closest('.ms-choice')?.classList.add('is-wrong'));
    lockIfDone(); syncSupport();
  };
  const change = () => { syncSupport(); opts.onChange?.(rec); };
  if (written) $('.ms-item > .ms-input').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing && !$('[data-act="check"]').disabled) $('[data-act="check"]').click();
  });
  if (!written) {
    $('.ms-item').addEventListener('keydown', (event) => {
      if (rec.result || event.metaKey || event.ctrlKey || event.altKey) return;
      const radios = [...host.querySelectorAll('.ms-choices input[type="radio"]:not(:disabled)')];
      if (!radios.length) return;
      const key = event.key.toLowerCase();
      let idx = -1;
      if (/^[1-9]$/.test(key)) idx = Number(key) - 1;
      else if (/^[a-d]$/.test(key)) idx = key.charCodeAt(0) - 97;
      if (idx >= 0 && idx < radios.length) {
        event.preventDefault();
        radios[idx].checked = true;
        radios[idx].focus({ preventScroll: true });
        radios[idx].dispatchEvent(new Event('change', { bubbles: true }));
        if (opts.saveDraft) { rec = { ...rec, draft: response() }; opts.onChange?.(rec); }
      } else if (key === 'enter' && event.target.matches('input[type="radio"]') && !$('[data-act="check"]').disabled) {
        event.preventDefault();
        $('[data-act="check"]').click();
      }
    });
  }
  if (opts.saveDraft) {
    host.addEventListener('input', (event) => {
      if (rec.result || !event.target.matches('.ms-choices input, .ms-item > .ms-input')) return;
      rec = { ...rec, draft: response() };
      opts.onChange?.(rec);
    });
  }

  $('[data-act="check"]').addEventListener('click', () => {
    const r = response();
    if (r === null || r === '') { say('ms-warn', bi('Choose or type an answer first.', 'Primero elige o escribe una respuesta.')); return; }
    let res;
    if (item.kind === 'mc') res = checkChoice(item, r, opts.misconceptions || {});
    else if (item.kind === 'ea') res = checkStep(item, r);
    else if (item.kind === 'expr') {
      res = checkTyped(item, r);
      if (!res.parsed) { say('ms-warn', bi(res.feedback, res.feedbackEs)); return; }
    }
    else {
      res = opts.check ? opts.check(item, r) : checkNumber(item, r);
      if (!res.parsed) { say('ms-warn', bi('Type a number, such as 12, 2.5 or 3/4.', 'Escribe un número, como 12, 2.5 o 3/4.')); return; }
    }
    const before = rec;
    let again = false;
    rec = recordAttempt(rec, res.correct, r);
    if (res.correct) {
      say('ms-ok', `<strong>${bi(rec.result === 'independent' ? 'Correct on your own.' : 'Correct with support.', rec.result === 'independent' ? 'Correcto por tu cuenta.' : 'Correcto con apoyo.')}</strong> ${bi(item.explanation || '', item.explanationEs)}`);
      lockIfDone();
      burst($('.ms-choice.is-right') || fb);
    } else {
      if (!written) {
        rec.ruledOut = [...new Set([...(rec.ruledOut || []), r])];
        host.querySelector(`input[value="${r}"]`)?.closest('.ms-choice')?.classList.add('is-wrong');
      }
      const tag = res.misconception?.id;
      // Checking the same wrong choice again is not a second mix-up.
      if (tag && !(item.kind === 'mc' && before.ruledOut?.includes(r))) rec = addHit(rec, tag);
      if (tag) again = isRepeat(item.id, before, rec, tag);
      if (again && !rec.repair && repairFor(item, tag)) { rec.repair = { tag, done: false }; showRepair(); }
      const s = nextSupport(rec, item, hasModel);
      const parts = [];
      // Specific feedback only from what was authored for this answer; otherwise an honest prompt to look again.
      if (res.feedback) parts.push(`<p>${bi(res.feedback, res.feedbackEs)}</p>`);
      if (res.misconception) parts.push(`<p class="ms-trap"><strong>${bi(`${again ? 'Mix-up again' : 'Possible mix-up'}: ${res.misconception.name}.`, res.misconception.nameEs ? `${again ? 'La misma confusión' : 'Posible confusión'}: ${res.misconception.nameEs}.` : '')}</strong> ${bi(res.misconception.fix || '', res.misconception.fixEs)}</p>`);
      if (!parts.length) parts.push(`<p>${bi('Not yet. Look at the question again and check each quantity.', 'Todavía no. Vuelve a leer la pregunta y revisa cada cantidad.')}</p>`);
      if (s.level === 'visual') parts.push(`<p>${opts.tool
        ? bi('Use the tool below to check your thinking.', 'Usa la herramienta de abajo para comprobar tu razonamiento.')
        : bi('Try the model with this question’s numbers.', 'Prueba el modelo con los números de esta pregunta.')}</p>`);
      else if (s.level === 'guide' && s.text && rec.hints < hints.length) { rec.hints = Math.min(hints.length, Math.max(rec.hints, rec.wrong)); showHints(); }
      else if (s.level === 'worked') parts.push(`<p>${bi('Let’s look at a complete worked example.', 'Veamos un ejemplo resuelto completo.')}</p>`);
      say('ms-no', parts.join(''));
    }
    change();
  });
  hintBtn.addEventListener('click', () => {
    rec = { ...rec, hints: Math.min(hints.length, rec.hints + 1) };
    showHints();
    change();
    if (hintBtn.hidden) $('.ms-hints').lastElementChild?.focus();
  });
  workedBtn.addEventListener('click', () => { rec = revealWorked(rec); showWorked(); lockIfDone(); change(); });
  $('[data-act="model"]')?.addEventListener('click', () => { rec = { ...rec, model: true }; change(); opts.onModel(item, rec); });
  restore();
  return { get rec() { return rec; } };
}
