// The opening investigation: a question, a hands-on test, a prediction that is locked in before the scene answers it,
// and one new problem with no picture. It sits above the Understand cards, never blocks them, and keeps its own key in
// the lesson's saved state, so "Start this lesson over" erases it. Scenes and rules live in discover-scenes.mjs.
import { numericAnswer } from '../../curriculum/learning-labs/shared/math.mjs';
import { critter } from './discover-art.mjs';
import { H, judgeTransfer, SCENES, W } from './discover-scenes.mjs';
import { calm } from './delight.mjs';
import { bi, esc } from './items.mjs';

const PHASES = ['cover', 'play', 'predict', 'transfer', 'found'];
const count = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);

/** Saved progress, cleaned: a damaged or older record falls back to the cover instead of breaking the lesson. */
export function readDiscover(saved, data) {
  const s = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  const choices = data.predict.choices;
  const index = (i) => Number.isInteger(i) && i >= 0 && i < choices.length;
  const tried = Array.isArray(s.tried) ? [...new Set(s.tried.filter(index))] : [];
  const guess = index(s.guess) ? s.guess : tried[0] ?? null;
  const result = ['first', 'second', 'shown'].includes(s.result) ? s.result : null;
  const solved = tried.some((i) => SCENES[data.scene].isRight(data.predict.task, choices[i]));
  let phase = PHASES.includes(s.phase) ? s.phase : 'cover';
  if (phase === 'found' && (guess === null || !result)) phase = 'cover';
  if (phase === 'transfer' && guess === null) phase = 'predict';
  if (phase === 'predict' && solved) phase = 'transfer'; // never a list with every choice used up
  return { phase, tests: count(s.tests), hint: s.hint === true, guess, tried, misses: Math.min(1, count(s.misses)), result, replay: s.replay === true };
}

const between = (a, b, p) => {
  if (typeof b === 'number') return (typeof a === 'number' ? a : b) * (1 - p) + b * p;
  if (Array.isArray(b)) return b.map((v, i) => between(a?.[i], v, p));
  return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, between(a?.[k], v, p)]));
};
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

export function setupDiscover({ root, callback, state, save, lang }) {
  const data = JSON.parse(root.querySelector('script').textContent);
  const scene = SCENES[data.scene];
  const coverHtml = root.querySelector('.dsc-cover').outerHTML;
  const host = root.querySelector('.dsc-body');
  let rec = readDiscover(state.discover, data);
  let view = null, paint = () => {}, relabel = () => {}, frame = 0;
  const $ = (s) => host.querySelector(s);
  const keep = (patch) => { rec = { ...rec, ...patch }; state.discover = rec; save(); tellReflect(); };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };

  /** Run `draw(0 to 1)`, or jump straight to the end when motion is off. */
  function animate(ms, draw, done) {
    stop();
    if (calm()) { draw(1); done(); return; }
    let start = 0;
    const tick = (now) => {
      start ||= now;
      const p = Math.min(1, (now - start) / ms);
      draw(ease(p));
      if (p < 1) frame = requestAnimationFrame(tick); else { frame = 0; done(); }
    };
    frame = requestAnimationFrame(tick);
  }

  // The picture lives in a shadow root: redrawing it every frame must not wake the page's word-underlining observer.
  function mountScene() {
    const box = $('.dsc-scene');
    const shadow = box.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>:host{display:block}svg{display:block;width:100%;height:auto;font-family:"Nunito","Atkinson Hyperlegible",sans-serif}.dsc-hit{cursor:pointer}.dsc-drag{cursor:grab;touch-action:none}</style><svg viewBox="0 0 ${W} ${H}" role="img"></svg>`;
    const svg = shadow.querySelector('svg');
    paint = () => {
      svg.innerHTML = scene.draw(view, lang());
      svg.setAttribute('aria-label', scene.alt(view, lang()));
    };
    return svg;
  }
  const feedback = (ok, pair) => {
    const box = $('.dsc-say');
    box.dataset.ok = ok === null ? '' : String(ok);
    box.innerHTML = pair ? `<p>${ok === null ? '' : `<span class="dsc-mark" aria-hidden="true">${ok ? '✓' : '↻'}</span>`}<span>${bi(...pair)}</span></p>` : '';
  };
  const steps = (at) => `<ol class="dsc-steps">${[['Test it', 'Prueba'], ['Predict', 'Predice'], ['On your own', 'Por tu cuenta']].map((s, i) => `<li${i === at ? ' aria-current="step"' : ''} data-done="${i < at}"><span>${bi(...s)}</span></li>`).join('')}</ol>`;
  const shell = (at, ask, body, picture = '<div class="dsc-scene"></div>') => {
    host.innerHTML = `<div class="dsc-top"><p class="dsc-title">${bi(...data.question)}</p>${steps(at)}<button type="button" class="ms-btn ms-btn--link dsc-leave" data-leave>${bi('Close', 'Cerrar')}</button></div>
      <div class="dsc-work">${picture}<div class="dsc-side"><h3 class="dsc-ask" tabindex="-1">${bi(...ask)}</h3>${body}<div class="dsc-say" role="status" aria-live="polite"></div><div class="dsc-go"></div></div></div>`;
  };
  const next = (en, es, phase) => {
    $('.dsc-go').innerHTML = `<button type="button" class="ms-btn" data-phase="${phase}">${bi(en, es)}</button>`;
  };

  // ---- Play: set the amounts, test, see what really happens, change one thing, test again ----
  function play() {
    const task = data.play.task;
    const controls = scene.controls(task);
    shell(0, data.play.ask, `<div class="dsc-controls">${controls.map((c) => `<div class="dsc-step" role="group" aria-labelledby="dsc-l-${c.key}"><span id="dsc-l-${c.key}">${bi(...c.name)}</span><button type="button" data-by="-1" data-key="${c.key}">−</button><output data-value="${c.key}"></output><button type="button" data-by="1" data-key="${c.key}">+</button></div>`).join('')}${scene.buttons ? '<div class="dsc-towers"></div>' : ''}</div>
      <div class="ms-row"><button type="button" class="ms-btn dsc-test" data-test>${bi(...scene.test)}</button><button type="button" class="ms-btn ms-btn--quiet" data-hint>${bi('Hint', 'Pista')}</button></div><p class="dsc-hint" hidden>${bi(...data.play.hint)}</p>`);
    view = { task, v: scene.start(task), t: 0, tested: false, mood: 'wait', live: true };
    const svg = mountScene();
    const towers = $('.dsc-towers');
    if (towers) towers.innerHTML = scene.buttons(view.v).map((b) => `<button type="button" class="ms-btn ms-btn--quiet" data-tap="${b.id}"></button>`).join('');
    const refresh = () => {
      for (const c of controls) {
        const name = c.name[lang() === 'es' ? 1 : 0];
        $(`[data-value="${c.key}"]`).textContent = String(view.v[c.key]).replace('-', '−');
        for (const b of host.querySelectorAll(`[data-key="${c.key}"]`)) b.setAttribute('aria-disabled', String(Number(b.dataset.by) < 0 ? view.v[c.key] <= c.min : view.v[c.key] >= c.max));
        for (const b of host.querySelectorAll(`[data-key="${c.key}"]`)) b.setAttribute('aria-label', `${Number(b.dataset.by) < 0 ? '−' : '+'} ${name}`);
      }
      if (towers) for (const b of scene.buttons(view.v)) {
        const el = towers.querySelector(`[data-tap="${b.id}"]`);
        el.innerHTML = bi(...b.name);
        el.setAttribute('aria-disabled', String(Boolean(b.disabled)));
      }
      paint();
    };
    const change = (v) => {
      stop();
      view = { ...view, v, t: 0, tested: false, mood: 'wait' };
      feedback(null, null);
      refresh();
    };
    const tap = (id) => change(scene.tap(view.v, id));
    host.querySelector('.dsc-controls').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.getAttribute('aria-disabled') === 'true') return;
      if (b.dataset.tap) tap(b.dataset.tap);
      else change({ ...view.v, [b.dataset.key]: view.v[b.dataset.key] + Number(b.dataset.by) });
    });
    svg.addEventListener('click', (e) => { const g = e.target.closest('[data-hit]'); if (g && scene.tap) tap(g.dataset.hit); });
    if (scene.drag) {
      let dragging = false;
      const at = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return scene.drag(task, view.v, p); };
      svg.addEventListener('pointerdown', (e) => { if (!e.target.closest('.dsc-drag')) return; dragging = true; svg.setPointerCapture(e.pointerId); });
      svg.addEventListener('pointermove', (e) => { if (!dragging) return; const v = at(e); if (JSON.stringify(v) !== JSON.stringify(view.v)) change(v); });
      for (const end of ['pointerup', 'pointercancel']) svg.addEventListener(end, () => { dragging = false; });
    }
    $('[data-hint]').addEventListener('click', () => { $('.dsc-hint').hidden = false; keep({ hint: true }); });
    $('[data-test]').addEventListener('click', () => {
      view = { ...view, v: scene.settle ? scene.settle(view.v) : view.v, t: 0, tested: false, mood: 'wait' };
      feedback(null, null);
      refresh();
      const result = scene.check(task, view.v);
      animate(1300, (t) => { view.t = t; paint(); }, () => {
        view = { ...view, t: 1, tested: true, mood: result.ok ? 'happy' : 'puzzled' };
        paint();
        keep({ tests: rec.tests + 1 });
        feedback(result.ok, result.text);
        if (result.ok) next('Next: make a prediction', 'Siguiente: haz una predicción', 'predict');
        // Three tests without a match: the way forward opens, and the scene stays there to keep trying.
        else if (rec.tests >= 3 && !$('.dsc-go button')) next('Move on for now', 'Continuar por ahora', 'predict');
      });
    });
    refresh();
    relabel = refresh;
  }

  // ---- Predict: the scene stays covered until a choice is locked in, then plays that choice out ----
  function predict() {
    const { task, ask, choices } = data.predict;
    shell(1, ask, `<div class="dsc-choices" role="radiogroup">${choices.map((c, i) => `<label class="ms-choice"><input type="radio" name="dsc-guess" value="${i}"${rec.tried.includes(i) ? ' disabled' : ''}><span>${bi(...c.label)}</span></label>`).join('')}</div>
      <div class="ms-row"><button type="button" class="ms-btn" data-lock disabled>${bi('Lock in my prediction', 'Confirmar mi predicción')}</button></div>`);
    $('.dsc-ask').id = 'dsc-ask'; $('.dsc-choices').setAttribute('aria-labelledby', 'dsc-ask');
    const covered = () => { view = { task, v: scene.from(task, choices[0]), t: 0, covered: true, mood: 'wait' }; };
    covered();
    mountScene(); paint();
    const radios = [...host.querySelectorAll('[name="dsc-guess"]')];
    const lock = $('[data-lock]');
    const open = () => radios.forEach((r, i) => { r.disabled = rec.tried.includes(i); });
    radios.forEach((r) => r.addEventListener('change', () => { lock.disabled = false; feedback(null, null); covered(); paint(); }));
    lock.addEventListener('click', () => {
      if (lock.getAttribute('aria-disabled') === 'true') return;
      const i = radios.findIndex((r) => r.checked);
      const choice = choices[i];
      if (!choice) return;
      const ok = scene.isRight(task, choice);
      // A right answer moves on at once, so closing or reloading during the animation cannot strand the student.
      keep({ guess: rec.guess ?? i, tried: [...new Set([...rec.tried, i])], ...(ok ? { phase: 'transfer' } : {}) });
      lock.setAttribute('aria-disabled', 'true'); // not `disabled`: that would drop keyboard focus mid-animation
      radios.forEach((r) => { r.disabled = true; });
      const a = scene.from(task, choice), b = scene.to(task, choice), moves = JSON.stringify(a) !== JSON.stringify(b);
      const base = { task, mood: 'wait', chosen: choice.v };
      const finish = () => {
        view = { ...base, v: b, t: 1, tested: true, mood: ok ? 'happy' : 'puzzled' };
        paint();
        feedback(ok, choice.why);
        if (ok) { next('Next: try one on your own', 'Siguiente: uno por tu cuenta', 'transfer'); $('.dsc-go button').focus({ preventScroll: true }); return; }
        radios[i].checked = false;
        open();
        $('.dsc-go').innerHTML = `<p class="dsc-again">${bi('Pick another answer and test it.', 'Elige otra respuesta y pruébala.')}</p>`;
        radios.find((r) => !r.disabled)?.focus({ preventScroll: true });
        lock.removeAttribute('aria-disabled');
        lock.disabled = true;
      };
      animate(moves ? 2400 : 1500, (p) => {
        const grow = moves ? Math.min(1, p / 0.5) : 1, t = moves ? Math.max(0, (p - 0.5) / 0.5) : p;
        view = { ...base, v: between(a, b, grow), t };
        paint();
      }, finish);
    });
  }

  // ---- On your own: new numbers, no picture of the answer. Two tries, then the reasoning ----
  function transfer() {
    const tr = data.transfer;
    const field = (id, label) => `<label class="ms-label" for="${id}">${bi(...label)}</label><input id="${id}" class="ms-input" type="text" ${tr.rule === 'absolute' ? '' : 'inputmode="decimal" '}autocomplete="off" spellcheck="false">`;
    const body = tr.choices
      ? `<div class="dsc-choices" role="radiogroup" aria-labelledby="dsc-ask">${tr.choices.map((c, i) => `<label class="ms-choice"><input type="radio" name="dsc-own" value="${i}"><span>${esc(c.label)}</span></label>`).join('')}</div>`
      : tr.parts ? `<div class="dsc-ratio"><div>${field('dsc-in0', tr.parts[0])}</div><span aria-hidden="true">:</span><div>${field('dsc-in1', tr.parts[1])}</div></div>` : field('dsc-in0', ['Your answer', 'Tu respuesta']);
    shell(2, tr.ask, `<form class="dsc-form">${body}<div class="ms-row"><button type="submit" class="ms-btn">${bi('Check', 'Revisar')}</button></div></form>`,
      `<div class="dsc-host" aria-hidden="true"><svg viewBox="-62 -92 124 176">${critter(scene.host, 0, 0, 'wait', 1, '#2f7f7a')}</svg></div>`);
    $('.dsc-ask').id = 'dsc-ask';
    const read = () => {
      if (tr.choices) { const r = $('[name="dsc-own"]:checked'); return r ? Number(r.value) : NaN; }
      const n = [...host.querySelectorAll('.ms-input')].map((el) => numericAnswer(el.value));
      return tr.parts ? n : n[0];
    };
    let last = ''; // a double click on the same answer is one try
    const end = (result, ok, text) => {
      host.querySelectorAll('.dsc-form input, .dsc-form button').forEach((el) => { el.disabled = true; });
      keep({ result: rec.result ?? result, phase: 'found' });
      feedback(ok, text);
      next('See what you found', 'Mira lo que descubriste', 'found');
      $('.dsc-go button').focus({ preventScroll: true });
    };
    $('.dsc-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const given = read();
      if ([given].flat().some((n) => !Number.isFinite(n))) {
        const typed = [...host.querySelectorAll('.dsc-form .ms-input')].some((el) => el.value.trim());
        return feedback(null, typed ? ['Type numbers only.', 'Escribe solo números.'] : ['Put in an answer first.', 'Primero escribe o elige una respuesta.']);
      }
      if (JSON.stringify(given) === last) return;
      last = JSON.stringify(given);
      const { ok, slip } = judgeTransfer(tr, given);
      if (ok) return end(rec.misses ? 'second' : 'first', true, tr.explain);
      if (rec.misses) return end('shown', false, tr.explain);
      keep({ misses: 1 });
      feedback(false, slip || ['Not quite yet. Read the question again and give it one more shot.', 'Casi. Lee la pregunta otra vez e inténtalo una vez más.']);
    });
  }

  // ---- Found: the idea, an honest record of what happened, and something to ask at home ----
  const guessLine = () => {
    const c = data.predict.choices[rec.guess];
    const held = scene.isRight(data.predict.task, c);
    return [`Your first prediction was “${c.label[0]}”. ${held ? 'The test agreed.' : 'The test showed something else, and you tried again.'}`, `Tu primera predicción fue “${c.label[1]}”. ${held ? 'La prueba lo confirmó.' : 'La prueba mostró otra cosa, y volviste a intentarlo.'}`];
  };
  const ownLine = () => ({
    first: ['On your own, you solved the new problem on your first try!', 'Por tu cuenta, ¡resolviste el problema nuevo al primer intento!'],
    second: ['On your own, you fixed your answer on the second try. Nice!', 'Por tu cuenta, corregiste tu respuesta en el segundo intento. ¡Bien!'],
    shown: ['That new problem is still tricky. The cards below will help.', 'Ese problema nuevo todavía cuesta. Las tarjetas de abajo te ayudarán.'],
  })[rec.result];
  const tonight = () => `<div class="dsc-tonight"><p class="ms-eyebrow">${bi('Ask someone tonight', 'Pregúntale a alguien esta noche')}</p><p>${bi(...data.tonight)}</p></div>`;
  function found() {
    host.innerHTML = `<div class="dsc-found"><div class="dsc-host" aria-hidden="true"><svg viewBox="-62 -92 124 176">${critter(scene.host, 0, 0, 'happy', 1, '#2f7f7a')}</svg></div><div><p class="dsc-title">${bi(...data.question)}</p><h3 class="dsc-ask" tabindex="-1">${bi(...data.found)}</h3><ul><li>${bi(...guessLine())}</li><li>${bi(...ownLine())}</li>${rec.replay ? `<li>${bi('These notes are from your first time through.', 'Estas notas son de tu primera vez.')}</li>` : ''}</ul></div>${tonight()}<div class="ms-row"><button type="button" class="ms-btn" data-leave>${bi('Go to the lesson cards', 'Ir a las tarjetas de la lección')}</button><button type="button" class="ms-btn ms-btn--quiet" data-again>${bi('Do it again', 'Hacerlo otra vez')}</button></div></div>`;
  }
  function tellReflect() {
    if (!callback) return;
    callback.hidden = rec.guess === null || !rec.result;
    if (!callback.hidden) callback.innerHTML = `<p class="ms-eyebrow">${bi('Remember this question?', '¿Recuerdas esta pregunta?')}</p><h3>${bi(...data.question)}</h3><p>${bi(...guessLine())}</p><p>${bi('What would you say now? Use a number or a drawing to show it.', '¿Qué dirías ahora? Usa un número o un dibujo para mostrarlo.')}</p>${tonight()}`;
  }

  const SHOW = { play, predict, transfer, found };
  /** The cover (or, once started, a one-line strip) at rest; the full investigation while it is open. */
  function rest() {
    stop();
    root.dataset.open = 'false';
    host.innerHTML = coverHtml;
    const started = rec.phase !== 'cover';
    const cover = host.querySelector('.dsc-cover');
    cover.classList.toggle('dsc-cover--small', started || (state.understand.step || 0) > 0);
    if (started) cover.querySelector('[data-start]').innerHTML = rec.phase === 'found' ? bi('See what you found', 'Mira lo que descubriste') : bi('Keep going', 'Seguir');
  }
  function show(phase) {
    stop();
    if (rec.phase !== phase) keep({ phase });
    root.dataset.open = 'true';
    SHOW[phase]();
    $('.dsc-ask').focus({ preventScroll: true });
    const bar = document.querySelector('.ms-stagebar')?.offsetHeight || 0;
    root.style.setProperty('--dsc-bar', `${bar}px`);
    window.scrollBy({ top: root.getBoundingClientRect().top - bar - 8 });
  }
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-start')) show(rec.phase === 'cover' ? 'play' : rec.phase);
    else if (b.dataset.phase) show(b.dataset.phase);
    else if (b.hasAttribute('data-again')) {
      // A replay is practice: the first prediction and the first result stay on the record.
      rec = { ...readDiscover(null, data), guess: rec.guess, result: rec.result, replay: true };
      show('play');
    }
    else if (b.hasAttribute('data-leave')) {
      rest();
      const to = rec.phase === 'found' ? document.querySelector('#understand [data-ustep]:not([hidden]) h3') : $('[data-start]');
      to?.setAttribute('tabindex', to.tagName === 'H3' ? '-1' : '0');
      to?.focus();
    }
  });
  rest();
  tellReflect();
  root.dataset.ready = 'true';
  return { setLang: () => { if (root.dataset.open === 'true' && view && $('.dsc-scene')) { if (rec.phase === 'play') relabel(); paint(); } } };
}
