// Apply: one task at a time. Each level has its own path through the lesson's tasks. No task is lost: the other level
// still has it, and what a student wrote in one level is there in the other.
import { analyzeReasoning, checkBlank, checkNumber, evalMathExpr } from './core.mjs';
import { bi } from './items.mjs';
import { pager } from './pager.mjs';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const PATHS = { regular: ['word', 'scenario', 'create'], challenge: ['scenario', 'reasoning', 'create'] };

/** The tasks a level shows, in page order. A lesson with too few tasks for the path shows all it has. */
export function tasksFor(level, all) {
  const path = all.filter((t) => (PATHS[level] || PATHS.regular).includes(t.dataset.apply));
  return path.length >= 2 ? path : all;
}

export function setupApply({ L, state, save, level }) {
  const tasks = () => tasksFor(level(), $$('#apply .ms-task'));
  const sources = { word: L.apply.wordProblem, scenario: L.apply.scenario, reasoning: L.apply.reasoning, create: L.apply.create || { sample: null } };
  state.apply.checks = state.apply.checks || {};
  state.apply.hints = state.apply.hints || {};
  state.apply.blanks = state.apply.blanks || [];
  state.apply.rubric = state.apply.rubric || [];

  const updateHud = () => {
    const prog = $('[data-apply-hud="progress"]'), chk = $('[data-apply-hud="checks"]');
    if (!prog || !chk) return;
    const list = tasks(), total = list.length;
    const done = list.filter((t) => String(state.apply.responses[t.dataset.apply] || '').trim().length >= 15).length;
    const passed = ['guide', 'word', 'blanks'].filter((k) => state.apply.checks[k]?.correct).length;
    prog.innerHTML = bi(`Written: ${done} of ${total}`, `Escrito: ${done} de ${total}`);
    chk.innerHTML = bi(`Interactive checks: ${passed}`, `Comprobaciones: ${passed}`);
  };

  $('[data-apply-print]')?.addEventListener('click', () => window.print());

  // Task 1: Guide me + Final answer check with misconception feedback
  const wp = L.apply.wordProblem;
  const checkNumericBox = (inputSel, fbSel, expected, checkKey, misconceptions = []) => {
    const inp = $(inputSel), fb = $(fbSel);
    if (!inp || !fb) return;
    const result = (raw) => {
      const res = checkNumber({ answer: Number(expected) }, raw);
      if (!res.parsed) return { parsed: false, correct: false, msg: bi('Type a number, such as 18 or 2.5.', 'Escribe un número, como 18 o 2.5.') };
      if (res.correct) return { parsed: true, correct: true, msg: bi('Correct!', '¡Correcto!') };
      const hit = (misconceptions || []).find((m) => {
        const mv = checkNumber({ answer: Number(m.v) }, raw);
        return mv.parsed && mv.correct || String(m.v).trim() === raw;
      });
      return { parsed: true, correct: false, msg: hit ? bi(hit.f, hit.fEs) : bi('Not quite — check the quantities and try a hint below.', 'Todavía no — revisa las cantidades y prueba una pista.') };
    };
    const tell = ({ correct, msg }) => { fb.className = `ms-inline-fb ${correct ? 'is-ok' : 'is-warn'}`; fb.innerHTML = msg; };
    // Only the answer is read back from storage. The message is worked out again, never taken from saved text.
    const saved = state.apply.checks[checkKey]?.val;
    if (saved !== undefined) { inp.value = saved; tell(result(String(saved))); }
    const btn = $(inputSel.replace('input', 'check'));
    btn?.addEventListener('click', () => {
      const raw = inp.value.trim();
      if (!raw) {
        fb.className = 'ms-inline-fb is-warn';
        fb.innerHTML = bi('Type a number first.', 'Escribe un número primero.');
        return;
      }
      const res = result(raw);
      tell(res);
      if (!res.parsed) return;
      state.apply.checks[checkKey] = { val: raw, correct: res.correct };
      save();
      updateHud();
    });
  };
  if (wp?.guide?.[0]) checkNumericBox('[data-guide-input="word"]', '[data-guide-fb="word"]', wp.guide[0].a, 'guide');
  if (wp?.answer != null) checkNumericBox('[data-word-input="word"]', '[data-word-fb="word"]', wp.answer, 'word', wp.misconceptions);

  // Progressive hints for Word and Reasoning
  $$('[data-apply-hint]').forEach((btn) => {
    const key = btn.dataset.applyHint;
    const hints = sources[key]?.hints || [], hintsEs = sources[key]?.hintsEs || [];
    const host = $(`[data-apply-hints="${key}"]`);
    const renderHints = () => {
      const n = state.apply.hints[key] || 0;
      if (host) host.innerHTML = hints.slice(0, n).map((h, i) => `<p class="ms-hint"><span class="ms-hint__n">${i + 1}</span>${bi(h, hintsEs[i])}</p>`).join('');
      btn.hidden = n >= hints.length;
      const en = btn.querySelector('.t-en'), es = btn.querySelector('.t-es');
      if (en) en.textContent = n ? `Next hint (${n + 1} of ${hints.length})` : 'Hint';
      if (es) es.textContent = n ? `Siguiente pista (${n + 1} de ${hints.length})` : 'Pista';
    };
    renderHints();
    btn.addEventListener('click', () => {
      state.apply.hints[key] = Math.min(hints.length, (state.apply.hints[key] || 0) + 1);
      save();
      renderHints();
    });
  });

  // Task 2: Interactive sentence-frame blanks
  const blankInputs = $$('[data-blank-idx]');
  if (blankInputs.length) {
    blankInputs.forEach((inp) => {
      const idx = Number(inp.dataset.blankIdx);
      inp.value = state.apply.blanks[idx] || '';
      inp.addEventListener('input', () => {
        state.apply.blanks[idx] = inp.value;
        $$(`[data-blank-idx="${idx}"]`).forEach((peer) => { if (peer !== inp) peer.value = inp.value; });
        save();
      });
    });
    $('[data-check-blanks]')?.addEventListener('click', () => {
      const answers = L.apply.scenario?.answers || [];
      const fb = $('[data-blanks-fb]');
      let checked = 0, right = 0;
      answers.forEach((ans, idx) => {
        if (ans === null || ans === undefined) return;
        checked++;
        const raw = state.apply.blanks[idx] || '';
        const ok = checkBlank(ans, raw, L.apply.scenario?.prompt);
        if (ok) right++;
        $$(`[data-blank-idx="${idx}"]`).forEach((el) => {
          el.classList.toggle('is-ok', ok);
          el.classList.toggle('is-wrong', !ok && raw.trim() !== '');
        });
      });
      const allOk = checked > 0 && right === checked;
      state.apply.checks.blanks = { correct: allOk };
      save();
      updateHud();
      if (fb) {
        fb.className = `ms-inline-fb ${allOk ? 'is-ok' : 'is-warn'}`;
        fb.innerHTML = allOk
          ? bi(`All ${checked} blanks match! Now explain your reasoning below.`, `¡Los ${checked} espacios coinciden! Ahora explica tu razonamiento abajo.`)
          : bi(`${right} of ${checked} checked blanks match so far.`, `${right} de ${checked} espacios coinciden por ahora.`);
      }
    });
  }

  // Task 4: Quick test bench & self-check rubric
  const runCalc = () => {
    const expr = $('[data-calc-expr]')?.value || '';
    const vars = $('[data-calc-vars]')?.value || '';
    const out = $('[data-calc-out]');
    if (!out) return;
    const res = evalMathExpr(expr, vars);
    if (res.ok) {
      out.className = 'ms-calc-out is-ok';
      out.textContent = `= ${res.value}`;
    } else if (res.error === 'var') {
      out.className = 'ms-calc-out is-warn';
      out.innerHTML = bi(`Give a value for ${res.name} (e.g. ${res.name}=4).`, `Da un valor para ${res.name} (ej. ${res.name}=4).`);
    } else if (res.error !== 'empty') {
      out.className = 'ms-calc-out is-warn';
      out.innerHTML = bi('Check your expression syntax.', 'Revisa la expresión.');
    } else {
      out.textContent = '';
    }
  };
  $('[data-calc-run]')?.addEventListener('click', runCalc);
  $('[data-calc-expr]')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runCalc(); } });

  $$('[data-rubric-idx]').forEach((cb) => {
    const idx = Number(cb.dataset.rubricIdx);
    cb.checked = Boolean(state.apply.rubric[idx]);
    cb.addEventListener('change', () => { state.apply.rubric[idx] = cb.checked; save(); });
  });

  // Written responses + 3-pillar Coach Feedback + Sample
  $$('[data-apply-input]').forEach((ta) => {
    const key = ta.dataset.applyInput;
    ta.value = state.apply.responses[key] || '';
    ta.addEventListener('input', () => { state.apply.responses[key] = ta.value; save(); updateHud(); });
  });
  $$('[data-compare]').forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.compare, src = sources[key] || {}, out = $(`[data-compare-out="${key}"]`);
    const text = state.apply.responses[key] || '';
    out.hidden = false;
    if (text.trim().length < 15) { out.innerHTML = `<p class="ms-warn">${bi('Write your own reasoning first (a sentence or two), then check.', 'Primero escribe tu propio razonamiento (una o dos oraciones) y luego revisa.')}</p>`; return; }
    state.apply.compared[key] = true; save();
    const coach = analyzeReasoning(text, src.keywords || []);
    const pill = (ok, en, es) => `<span class="ms-coach-pill ${ok ? 'is-ok' : 'is-miss'}">${ok ? '✓' : '○'} ${bi(en, es)}</span>`;
    const coachRow = `<div class="ms-coach-row" aria-label="Reasoning check">${pill(coach.hasMathEvidence, 'Math numbers', 'Números / cálculo')}${pill(coach.hasKeywords, 'Lesson vocabulary', 'Vocabulario')}${pill(coach.hasExplanation, 'Explains why', 'Explica por qué')}</div>`;
    const kwLine = src.keywords?.length && coach.kw.missing.length
      ? `<p class="ms-muted">${bi(`Words to consider: ${coach.kw.missing.slice(0, 4).join(', ')}.`, `Palabras para considerar: ${coach.kw.missing.slice(0, 4).join(', ')}.`)}</p>`
      : '';
    const sample = src.sample
      ? `<p><strong>${bi('A sample answer:', 'Un ejemplo de respuesta:')}</strong> ${bi(src.sample, src.sampleEs)}</p>`
      : `<p>${bi('Check your plan: did you label every quantity, show the calculation, and explain why your plan works?', '¿Etiquetaste cada cantidad, mostraste el cálculo y explicaste por qué funciona tu plan?')}</p>`;
    out.innerHTML = `${coachRow}${kwLine}${sample}<p class="ms-muted">${bi('Revise your answer if the check or sample shows something you missed.', 'Revisa tu respuesta si la verificación o el ejemplo muestra algo que faltó.')}</p>`;
  }));
  updateHud();
  const pages = pager({ cards: tasks, all: $$('#apply .ms-task'), after: $('#apply .ms-apply'), key: 'apply', name: ['Task', 'Tarea'], state, save });
  return { refresh: () => { updateHud(); pages.show(); } };
}
