// Equivalent Expressions & Properties Explorer (Lesson 6-6):
// Three simple, visual modes: (1) Flip & Group (Commutative/Associative),
// (2) Distribute (step-by-step expansion + live value check), and
// (3) Equivalent or Fake? (test x values to prove a match or find a counterexample).
import { bi, esc } from './items.mjs';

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

export const initialState = () => ({
  tab: 'dist',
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

export function mount(host, _cfg, { onChange = () => {} } = {}) {
  let s = initialState();
  host.innerHTML = `<div class="ms-ep">
    <div class="ms-ep__tabs" role="tablist" aria-label="Expression model modes">
      <button type="button" role="tab" class="ms-ep__tab" data-ep-tab="dist">${bi('Distribute', 'Distribuir')}</button>
      <button type="button" role="tab" class="ms-ep__tab" data-ep-tab="flip">${bi('Flip & Group', 'Orden y grupo')}</button>
      <button type="button" role="tab" class="ms-ep__tab" data-ep-tab="test">${bi('Equivalent or Fake?', '¿Equivalente o falsa?')}</button>
    </div>
    <div class="ms-ep__body" data-ep-body></div>
  </div>`;

  const body = host.querySelector('[data-ep-body]');
  const draw = () => {
    host.querySelectorAll('[data-ep-tab]').forEach((b) => {
      const on = b.dataset.epTab === s.tab;
      b.setAttribute('aria-selected', String(on));
      b.classList.toggle('is-active', on);
    });

    if (s.tab === 'dist') {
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
    if (!inp.dataset.epNum) return;
    s = { ...s, [inp.dataset.epNum]: Number(inp.value) };
    draw();
  });

  draw();
  return {
    get state() { return { ...s }; },
    set(next) { s = { ...s, ...(next && typeof next === 'object' ? next : {}) }; draw(); },
  };
}
