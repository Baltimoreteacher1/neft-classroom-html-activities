// Equivalent Expressions & Properties Explorer (Lessons 6-6 and 6-8):
// Four visual modes: (1) Distribute (step-by-step expansion + live value check),
// (2) Expression Forge (distribute, combine like terms, substitute; drawn by the expression-forge Rive layer
// over an HTML fallback), (3) Flip & Group (Commutative/Associative), and
// (4) Equivalent or Fake? (test x values to prove a match or find a counterexample).
import { bi, esc } from './items.mjs';
import { FORGE_LIMITS, FORGE_STEPS, forgeSentence, forgeState } from './forge-state.mjs';

const FORGE_STEP_LABELS = [
  ['Start', 'Inicio'],
  ['Distribute', 'Distribuir'],
  ['Combine', 'Combinar'],
  ['Substitute', 'Sustituir'],
];
const FORGE_SLIDERS = [
  ['a', 'Outside number', 'Número afuera'],
  ['c', 'x-term inside', 'Término con x adentro'],
  ['b', 'Number inside', 'Número adentro'],
  ['d', 'Extra x-term', 'Término x extra'],
  ['x', 'Value of x', 'Valor de x'],
];

const FLIP_PRESETS = [
  {
    id: 'comm-add',
    prop: ['Commutative Property', 'Propiedad conmutativa'],
    btn: ['Flip the order', 'Cambiar el orden'],
    before: 'x + 4',
    after: '4 + x',
    evalBefore: (x) => x + 4,
    evalAfter: (x) => 4 + x,
    note: ['Order flipped in addition — both always give the same value.', 'El orden cambió en la suma — ambas siempre dan el mismo valor.'],
  },
  {
    id: 'comm-mul',
    prop: ['Commutative Property', 'Propiedad conmutativa'],
    btn: ['Flip the order', 'Cambiar el orden'],
    before: '2 · x',
    after: 'x · 2',
    evalBefore: (x) => 2 * x,
    evalAfter: (x) => x * 2,
    note: ['Order flipped in multiplication — both always give the same value.', 'El orden cambió en la multiplicación — ambas siempre dan el mismo valor.'],
  },
  {
    id: 'assoc-add',
    prop: ['Associative Property', 'Propiedad asociativa'],
    btn: ['Move the parentheses', 'Mover los paréntesis'],
    before: '(2 + 3x) + 5',
    after: '2 + (3x + 5)',
    evalBefore: (x) => (2 + 3 * x) + 5,
    evalAfter: (x) => 2 + (3 * x + 5),
    note: ['Same order, different grouping — both always give the same value.', 'Mismo orden, distinta agrupación — ambas siempre dan el mismo valor.'],
  },
  {
    id: 'assoc-mul',
    prop: ['Associative Property', 'Propiedad asociativa'],
    btn: ['Move the parentheses', 'Mover los paréntesis'],
    before: '(3 · 2) · x',
    after: '3 · (2 · x)',
    evalBefore: (x) => (3 * 2) * x,
    evalAfter: (x) => 3 * (2 * x),
    note: ['Same order, different grouping in multiplication — same value for every x.', 'Mismo orden, distinta agrupación en multiplicación — mismo valor para cada x.'],
  },
];

const TEST_PAIRS = [
  {
    id: 'dist-ok',
    left: '3(x + 4)',
    right: '3x + 12',
    equiv: true,
    why: ['Equivalent by the Distributive Property: 3·x + 3·4 = 3x + 12.', 'Equivalentes por la propiedad distributiva: 3·x + 3·4 = 3x + 12.'],
    evalL: (x) => 3 * (x + 4),
    evalR: (x) => 3 * x + 12,
  },
  {
    id: 'dist-fake',
    left: '3(x + 4)',
    right: '3x + 4',
    equiv: false,
    why: ['Not equivalent: the 3 must also multiply the 4 (should be 3x + 12).', 'No equivalentes: el 3 también debe multiplicar al 4 (debería ser 3x + 12).'],
    evalL: (x) => 3 * (x + 4),
    evalR: (x) => 3 * x + 4,
  },
  {
    id: 'like-ok',
    left: '2x + 5x + 1',
    right: '7x + 1',
    equiv: true,
    why: ['Equivalent by combining like terms: 2x + 5x = 7x, keep + 1.', 'Equivalentes al combinar términos semejantes: 2x + 5x = 7x y conservar + 1.'],
    evalL: (x) => 2 * x + 5 * x + 1,
    evalR: (x) => 7 * x + 1,
  },
  {
    id: 'unlike-fake',
    left: '4x + 2',
    right: '6x',
    equiv: false,
    why: ['Not equivalent: 4x and 2 are NOT like terms. They match at x = 1, but differ at x = 2!', 'No equivalentes: 4x y 2 NO son semejantes. Coinciden en x = 1, pero difieren en x = 2.'],
    evalL: (x) => 4 * x + 2,
    evalR: (x) => 6 * x,
  },
  {
    id: 'sub-fake',
    left: '7x − 3',
    right: '3 − 7x',
    equiv: false,
    why: ['Not equivalent: subtraction is NOT commutative.', 'No equivalentes: la resta NO es conmutativa.'],
    evalL: (x) => 7 * x - 3,
    evalR: (x) => 3 - 7 * x,
  },
];

const TABS = ['dist', 'forge', 'flip', 'test'];

/** `cfg.startTab` (explore-overrides) picks the opening tab; 6-8 opens on the Expression Forge. */
export const initialState = (cfg) => ({
  tab: TABS.includes(cfg?.startTab) ? cfg.startTab : 'dist',
  forge: { a: 3, c: 2, b: 4, d: 4, x: 2, step: 0, shortcut: false },
  preset: 0,
  applied: false,
  a: 3,
  c: 2,
  b: 4,
  x: 3,
  pair: 0,
  tested: [1, 2],
});

export function questions(_s, lessonId) {
  return [
    {
      id: 'ep-q1',
      kind: 'mc',
      lessonId,
      prompt: 'Which expression is equivalent to 4(2x + 3)?',
      promptEs: '¿Qué expresión es equivalente a 4(2x + 3)?',
      choices: ['8x + 3', '8x + 12', '6x + 7', '20x'],
      correct: 1,
      feedback: ['Multiply 4 by BOTH terms inside.', '', 'Multiply, do not add 4 to 2 and 3.', '8x and 12 are not like terms.'],
      hints: ['Use the Distribute tab with a = 4, c = 2, b = 3.'],
      explanation: '4(2x + 3) = 4·2x + 4·3 = 8x + 12.',
    },
  ];
}

export function transfer(_s, _round, lessonId) {
  return {
    id: 'ep-t1',
    kind: 'mc',
    lessonId,
    prompt: 'Which property shows that (5 + 2x) + 3 = 5 + (2x + 3)?',
    promptEs: '¿Qué propiedad muestra que (5 + 2x) + 3 = 5 + (2x + 3)?',
    choices: ['Commutative Property', 'Associative Property', 'Distributive Property'],
    choicesEs: ['Propiedad conmutativa', 'Propiedad asociativa', 'Propiedad distributiva'],
    correct: 1,
    feedback: ['The order stayed 5, 2x, 3.', '', 'There is no multiplication into parentheses.'],
    hints: ['Only the parentheses moved.'],
    explanation: 'Moving the parentheses without changing order is the Associative Property.',
  };
}

export function mount(host, cfg, { onChange = () => {} } = {}) {
  let s = initialState(cfg);
  host.innerHTML = `<div class="ms-ep">
    <div class="ms-ep__tabs" role="tablist" aria-label="Expression model modes">
      <button type="button" role="tab" class="ms-ep__tab" data-ep-tab="dist">${bi('Distribute', 'Distribuir')}</button>
      <button type="button" role="tab" class="ms-ep__tab" data-ep-tab="forge">${bi('Expression Forge', 'Forja de expresiones')}</button>
      <button type="button" role="tab" class="ms-ep__tab" data-ep-tab="flip">${bi('Flip & Group', 'Orden y grupo')}</button>
      <button type="button" role="tab" class="ms-ep__tab" data-ep-tab="test">${bi('Equivalent or Fake?', '¿Equivalente o falsa?')}</button>
    </div>
    <div class="ms-ep__body" data-ep-body></div>
    <div class="ms-ep__forge" data-ep-forge hidden>
      <div class="ms-ep__forge-steps" role="group" aria-label="Forge steps">
        ${FORGE_STEPS.map((_, i) => `<button type="button" class="ms-ep__forge-step" data-ep-forge-step="${i}">${i}. ${bi(FORGE_STEP_LABELS[i][0], FORGE_STEP_LABELS[i][1])}</button>`).join('')}
      </div>
      <p class="ms-ep__forge-form" data-ep-forge-form aria-live="polite"></p>
      <div class="ms-ep__forge-stage" data-ep-forge-stage>
        <div class="ms-ep__forge-fallback" data-ep-forge-fallback></div>
      </div>
      <p class="ms-ep__forge-say" data-ep-forge-say aria-live="polite"></p>
      <div class="ms-ep__forge-actions">
        <button type="button" class="ms-btn" data-ep-forge-next></button>
        <button type="button" class="ms-btn ms-btn--quiet" data-ep-forge-shortcut aria-pressed="false">${bi('Try the shortcut', 'Prueba el atajo')}</button>
      </div>
      <div class="ms-ep__controls">
        ${FORGE_SLIDERS.map(([k, en, es]) => `<label><span>${bi(en, es)} <strong data-ep-forge-val="${k}"></strong></span><input type="range" min="${FORGE_LIMITS[k][0]}" max="${FORGE_LIMITS[k][1]}" data-ep-forge-num="${k}"></label>`).join('')}
      </div>
    </div>
  </div>`;

  const body = host.querySelector('[data-ep-body]');
  const forgePane = host.querySelector('[data-ep-forge]');
  const forgeStage = host.querySelector('[data-ep-forge-stage]');
  const forgeFallback = host.querySelector('[data-ep-forge-fallback]');
  let rive = null;
  let riveLoading = false;
  let lastStage = '';
  const mountForgeRive = (values) => {
    if (rive || riveLoading) return;
    riveLoading = true;
    import('/assets/rive/rive-stage.js')
      .then(({ mountRiveAsset }) => {
        rive = mountRiveAsset(forgeStage, 'expression-forge', { fallback: forgeFallback, values });
      })
      .catch(() => {
        forgeStage.dataset.rive = 'fallback';
      });
  };
  const drawForge = () => {
    const f = forgeState(s.forge);
    const { a, x, step, shortcut } = f.input;
    const [en, es] = forgeSentence(f);
    forgePane.querySelectorAll('[data-ep-forge-step]').forEach((btn) => {
      const i = Number(btn.dataset.epForgeStep);
      btn.classList.toggle('is-active', i === step);
      btn.classList.toggle('is-done', i < step);
      btn.setAttribute('aria-current', i === step ? 'step' : 'false');
    });
    const shown = step === 3 ? `${f.forms[0]} = ${f.leftValue} · ${f.forms[2]} = ${f.rightValue}` : f.current;
    forgePane.querySelector('[data-ep-forge-form]').textContent = step === 3 ? `x = ${x}:  ${shown}` : shown;
    forgePane.querySelector('[data-ep-forge-say]').innerHTML = bi(en, es);
    forgePane.querySelector('[data-ep-forge-say]').className = `ms-ep__forge-say${f.verdict ? (f.equal ? ' is-equiv' : ' is-fake') : ''}`;
    const next = forgePane.querySelector('[data-ep-forge-next]');
    next.innerHTML = step < 3 ? `${bi(FORGE_STEP_LABELS[step + 1][0], FORGE_STEP_LABELS[step + 1][1])} →` : `↺ ${bi('Start over', 'Empezar de nuevo')}`;
    const sc = forgePane.querySelector('[data-ep-forge-shortcut]');
    sc.setAttribute('aria-pressed', String(shortcut));
    sc.classList.toggle('ms-btn--quiet', !shortcut);
    for (const [k] of FORGE_SLIDERS) {
      const v = f.input[k];
      const inp = forgePane.querySelector(`[data-ep-forge-num="${k}"]`);
      if (Number(inp.value) !== v) inp.value = String(v);
      forgePane.querySelector(`[data-ep-forge-val="${k}"]`).textContent = k === 'x' ? `= ${v}` : k === 'c' || k === 'd' ? `${v === 1 ? '' : v}x` : String(v);
    }
    const tiles = (n, cls, label) => Array.from({ length: n }, () => `<span class="ms-ep__ft ${cls}">${label}</span>`).join('');
    const { c, b, d } = f.input;
    const unitsNow = step === 0 ? b : f.rive.unitCount;
    // Start: a × (c x-tiles, b units) and d more x-tiles. Distribute: a·c x-tiles, the units, d x-tiles apart.
    // Combine and Substitute: the x-tiles join into one group.
    const groups = step === 0
      ? [`<span class="ms-ep__fmult">${a} ×</span>`, `<span class="ms-ep__fgroup is-paren">${tiles(c, 'is-x', 'x')}${tiles(unitsNow, 'is-u', '1')}</span>`, '<span class="ms-ep__fop">+</span>', `<span class="ms-ep__fgroup">${tiles(d, 'is-x', 'x')}</span>`]
      : step === 1
        ? [`<span class="ms-ep__fgroup">${tiles(a * c, 'is-x', 'x')}</span>`, '<span class="ms-ep__fop">+</span>', `<span class="ms-ep__fgroup">${tiles(unitsNow, 'is-u', '1')}</span>`, '<span class="ms-ep__fop">+</span>', `<span class="ms-ep__fgroup">${tiles(d, 'is-x', 'x')}</span>`]
        : [`<span class="ms-ep__fgroup is-joined">${tiles(a * c + d, 'is-x', 'x')}</span>`, '<span class="ms-ep__fop">+</span>', `<span class="ms-ep__fgroup">${tiles(unitsNow, 'is-u', '1')}</span>`];
    const bars = step === 3
      ? `<div class="ms-ep__fbars">
          <div class="ms-ep__fbar"><span>${esc(f.forms[0])}</span><i style="--w:${(f.rive.leftValue / 150) * 100}%"></i><b>${f.leftValue}</b></div>
          <div class="ms-ep__fbar ${f.equal ? 'is-equiv' : 'is-fake'}"><span>${esc(f.forms[2])}</span><i style="--w:${(f.rive.rightValue / 150) * 100}%"></i><b>${f.rightValue}</b></div>
        </div>`
      : '';
    forgeFallback.innerHTML = `<div class="ms-ep__ftiles" aria-hidden="true">${groups.join('')}</div>${bars}`;
    forgeFallback.setAttribute('role', 'img');
    forgeFallback.setAttribute('aria-label', `${f.current}. ${en}`);
    if (rive) {
      for (const [k, v] of Object.entries(f.rive)) rive.set(k, v);
      if (f.rive.stage !== lastStage) rive.fire('pulse');
    } else {
      mountForgeRive(f.rive);
    }
    lastStage = f.rive.stage;
  };
  const draw = () => {
    host.querySelectorAll('[data-ep-tab]').forEach((b) => {
      const on = b.dataset.epTab === s.tab;
      b.setAttribute('aria-selected', String(on));
      b.classList.toggle('is-active', on);
    });

    const onForge = s.tab === 'forge';
    forgePane.hidden = !onForge;
    body.hidden = onForge;
    if (onForge) {
      body.innerHTML = '';
      drawForge();
    } else if (s.tab === 'dist') {
      const cTerm = s.c === 1 ? 'x' : `${s.c}x`;
      const leftExpr = `${s.a}(${cTerm} + ${s.b})`;
      const ac = s.a * s.c;
      const ab = s.a * s.b;
      const rightExpr = `${ac}x + ${ab}`;
      const val = s.a * (s.c * s.x + s.b);
      body.innerHTML = `
        <div class="ms-ep__stage">
          <div class="ms-ep__eq-big"><span class="ms-ep__hl-a">${s.a}</span>(<span class="ms-ep__hl-b">${cTerm}</span> + <span class="ms-ep__hl-c">${s.b}</span>) = <span class="ms-ep__hl-a">${s.a}</span>·<span class="ms-ep__hl-b">${cTerm}</span> + <span class="ms-ep__hl-a">${s.a}</span>·<span class="ms-ep__hl-c">${s.b}</span> = <strong>${rightExpr}</strong></div>
          <div class="ms-ep__tiles">
            <div class="ms-ep__tile ms-ep__tile--b"><span>${s.a} × ${cTerm}</span><strong>${ac}x</strong><small>${bi(`when x = ${s.x}: ${ac * s.x}`, `con x = ${s.x}: ${ac * s.x}`)}</small></div>
            <span class="ms-ep__plus">+</span>
            <div class="ms-ep__tile ms-ep__tile--c"><span>${s.a} × ${s.b}</span><strong>${ab}</strong><small>${bi(`always ${ab}`, `siempre ${ab}`)}</small></div>
            <span class="ms-ep__plus">=</span>
            <div class="ms-ep__tile ms-ep__tile--sum"><span>${bi('Both equal', 'Ambas dan')}</span><strong>${val}</strong><small>${esc(leftExpr)} = ${esc(rightExpr)}</small></div>
          </div>
        </div>
        <div class="ms-ep__controls">
          <label><span>${bi('Outside number', 'Número afuera')} <strong>a = ${s.a}</strong></span><input type="range" min="2" max="6" value="${s.a}" data-ep-num="a"></label>
          <label><span>${bi('x coefficient', 'Coeficiente de x')} <strong>${s.c}x</strong></span><input type="range" min="1" max="4" value="${s.c}" data-ep-num="c"></label>
          <label><span>${bi('Plain number', 'Número solo')} <strong>+ ${s.b}</strong></span><input type="range" min="1" max="8" value="${s.b}" data-ep-num="b"></label>
          <label><span>${bi('Test value', 'Valor de prueba')} <strong>x = ${s.x}</strong></span><input type="range" min="1" max="10" value="${s.x}" data-ep-num="x"></label>
        </div>`;
    } else if (s.tab === 'flip') {
      const p = FLIP_PRESETS[s.preset] || FLIP_PRESETS[0];
      const v1 = p.evalBefore(s.x);
      const v2 = p.evalAfter(s.x);
      body.innerHTML = `
        <div class="ms-ep__presets">
          ${FLIP_PRESETS.map((it, i) => `<button type="button" class="ms-btn ms-btn--sm ${i === s.preset ? '' : 'ms-btn--quiet'}" data-ep-preset="${i}">${esc(it.before)}</button>`).join('')}
        </div>
        <div class="ms-ep__stage">
          <p class="ms-ep__tag">${bi(p.prop[0], p.prop[1])}</p>
          <div class="ms-ep__compare">
            <div class="ms-ep__box"><span>${bi('Original', 'Original')}</span><strong>${esc(p.before)}</strong><em>x = ${s.x} → ${v1}</em></div>
            <button type="button" class="ms-btn" data-ep-apply>${bi(p.btn[0], p.btn[1])} ⇄</button>
            <div class="ms-ep__box${s.applied ? ' is-match' : ''}"><span>${bi('Rewritten', 'Reescrita')}</span><strong>${s.applied ? esc(p.after) : '?'}</strong><em>${s.applied ? `x = ${s.x} → ${v2} ✓` : bi('Tap button to see', 'Toca para ver')}</em></div>
          </div>
          <p class="ms-ep__note">${s.applied ? bi(p.note[0], p.note[1]) : bi('Tap the button, then slide x to check that both sides always match.', 'Toca el botón y desliza x para comprobar que ambos lados siempre coinciden.')}</p>
        </div>
        <div class="ms-ep__controls">
          <label><span>${bi('Test any value', 'Prueba cualquier valor')} <strong>x = ${s.x}</strong></span><input type="range" min="1" max="10" value="${s.x}" data-ep-num="x"></label>
        </div>`;
    } else {
      const pair = TEST_PAIRS[s.pair] || TEST_PAIRS[0];
      const rows = s.tested.map((xv) => {
        const lv = pair.evalL(xv);
        const rv = pair.evalR(xv);
        const ok = lv === rv;
        return `<tr class="${ok ? 'is-ok' : 'is-diff'}"><td>x = ${xv}</td><td>${lv}</td><td>${rv}</td><td>${ok ? bi('Match ✓', 'Igual ✓') : bi('Different ✗', 'Distinto ✗')}</td></tr>`;
      }).join('');
      const hasDiff = s.tested.some((xv) => pair.evalL(xv) !== pair.evalR(xv));
      body.innerHTML = `
        <div class="ms-ep__presets">
          ${TEST_PAIRS.map((it, i) => `<button type="button" class="ms-btn ms-btn--sm ${i === s.pair ? '' : 'ms-btn--quiet'}" data-ep-pair="${i}">${esc(it.left)} vs ${esc(it.right)}</button>`).join('')}
        </div>
        <div class="ms-ep__stage">
          <div class="ms-ep__testbtns">
            <span>${bi('Test x =', 'Prueba x =')}</span>
            ${[1, 2, 3, 4, 5].map((xv) => `<button type="button" class="ms-btn ms-btn--sm ${s.tested.includes(xv) ? '' : 'ms-btn--quiet'}" data-ep-x="${xv}">${xv}</button>`).join('')}
          </div>
          <table class="ms-ep__tbl">
            <thead><tr><th>x</th><th>${esc(pair.left)}</th><th>${esc(pair.right)}</th><th>${bi('Result', 'Resultado')}</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <p class="ms-ep__verdict ${hasDiff ? 'is-fake' : 'is-equiv'}">${hasDiff ? bi(`Counterexample found! ${pair.why[0]}`, `¡Contraejemplo! ${pair.why[1]}`) : pair.equiv ? bi(`Always equivalent! ${pair.why[0]}`, `¡Siempre equivalentes! ${pair.why[1]}`) : bi('They matched on the values tested so far — try another x to check for a counterexample!', 'Coincidieron hasta ahora — prueba otra x para buscar un contraejemplo.')}</p>
        </div>`;
    }
    onChange({ ...s });
  };

  host.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    const tabBtn = t.closest('[data-ep-tab]');
    if (tabBtn) { s = { ...s, tab: tabBtn.dataset.epTab }; draw(); return; }
    const pre = t.closest('[data-ep-preset]');
    if (pre) { s = { ...s, preset: Number(pre.dataset.epPreset), applied: false }; draw(); return; }
    const stepBtn = t.closest('[data-ep-forge-step]');
    if (stepBtn) { s = { ...s, forge: { ...s.forge, step: Number(stepBtn.dataset.epForgeStep) } }; draw(); return; }
    if (t.closest('[data-ep-forge-next]')) { s = { ...s, forge: { ...s.forge, step: (s.forge.step + 1) % FORGE_STEPS.length } }; draw(); return; }
    if (t.closest('[data-ep-forge-shortcut]')) { s = { ...s, forge: { ...s.forge, shortcut: !s.forge.shortcut } }; draw(); return; }
    if (t.closest('[data-ep-apply]')) { s = { ...s, applied: !s.applied }; draw(); return; }
    const pairBtn = t.closest('[data-ep-pair]');
    if (pairBtn) { s = { ...s, pair: Number(pairBtn.dataset.epPair), tested: [1] }; draw(); return; }
    const xBtn = t.closest('[data-ep-x]');
    if (xBtn) {
      const xv = Number(xBtn.dataset.epX);
      const next = s.tested.includes(xv) ? (s.tested.length > 1 ? s.tested.filter((n) => n !== xv) : s.tested) : [...s.tested, xv].sort((a, b) => a - b);
      s = { ...s, tested: next };
      draw();
    }
  });
  host.addEventListener('input', (e) => {
    const inp = /** @type {HTMLInputElement} */ (e.target);
    if (inp.dataset.epForgeNum) { s = { ...s, forge: { ...s.forge, [inp.dataset.epForgeNum]: Number(inp.value) } }; draw(); return; }
    if (!inp.dataset.epNum) return;
    s = { ...s, [inp.dataset.epNum]: Number(inp.value) };
    draw();
  });

  draw();
  return {
    get state() { return { ...s }; },
    set(next) { s = { ...s, ...(next && typeof next === 'object' ? next : {}) }; draw(); },
    dispose() { rive?.dispose(); rive = null; },
  };
}
