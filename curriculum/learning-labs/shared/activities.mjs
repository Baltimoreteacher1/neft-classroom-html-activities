// Learn, Investigate, Practice, and Create activities. Each receives the shared lab context.
import { bridgeFor } from './bridge-math.mjs';
import { mountBridge } from './bridge.mjs';
import { mountRecorder } from './recorder.mjs';
import { esLabel } from './labels-es.mjs';
import { WORDS_ES, judge } from './predict.mjs';
import { esc, guidance, mountModel } from './model.mjs';
import { makeChallenges, reached } from './challenge.mjs';
import { toPng } from './snapshot.mjs';
import { play } from './sound.mjs';
import { mountWatch } from './watch.mjs';
import { controls, numericAnswer } from './math.mjs';
import { numberFeedback } from './number-feedback.mjs';
import { activityStatus, levels, parseKeyIdea } from './progress.mjs';
import {
  mountByteBot,
  mountMeshClassroomSync,
  mountSmallGroupStation,
  mountSpatialInspector,
  renderTier2DiagramStrip,
  synthesizeTier3Hint,
  VisualLogicRewind,
} from './nextgen.mjs';
import { renderSnapshotsCard } from './scratchpad.mjs';
import { unitMission } from './unit-missions.mjs';

const lessonNumber = (id) => id.replace('-', '.');
/** Taught-unit explanations use lesson fields verbatim; no example numbers are introduced here. */
export function workedArc(lab, lesson, lang = 'en') {
  if (lab.unit < 2 || lab.unit > 9) return null;
  const c = lesson.concept, es = lang === 'es';
  return {
    concept: c.intro,
    visual: c.worked.viz?.alt || null,
    connection: c.keyIdea,
    reasoning: es && c.worked.linesEs?.length ? c.worked.linesEs : c.worked.lines,
    transfer: es && c.together?.linesEs?.length ? c.together.linesEs : c.together?.lines || [],
  };
}

const copy = {
  en: { step: ['Step', 'step', 'steps'], question: ['Question', 'question', 'questions'], all: (n, w) => `All ${n} ${w} shown`, of: 'of', reveal: (w) => `Reveal next ${w}`, showAll: 'Show all' },
  es: { step: ['Paso', 'paso', 'pasos'], question: ['Pregunta', 'pregunta', 'preguntas'], all: (n, w) => `Se muestran los ${n} ${w}`, of: 'de', reveal: (w) => `Mostrar el siguiente ${w}`, showAll: 'Mostrar todo' },
};
function stepper(host, lines, count, { onReveal, onAll, label = 'step', lang = 'en', locked = false, allLocked = false }) {
  const t = copy[lang] || copy.en, [Title, single, plural] = t[label];
  host.innerHTML = `<ol>${lines.slice(0, count).map((line, i) => `<li ${i === count - 1 && count > 1 ? 'class="just-revealed"' : ''}>${esc(line)}</li>`).join('')}</ol><div class="step-row"><p class="step-count">${count === lines.length ? t.all(lines.length, plural) : `${Title} ${count} ${t.of} ${lines.length}`}</p><button type="button" data-reveal ${count === lines.length || locked ? 'disabled' : ''}>${t.reveal(single)}</button><button type="button" class="quiet" data-all ${count === lines.length || locked || allLocked ? 'disabled' : ''}>${t.showAll}</button></div>`;
  host.querySelector('[data-reveal]').onclick = onReveal;
  host.querySelector('[data-all]').onclick = onAll;
}

function tokenizeRepairStep(text, stepIdx) {
  return String(text || '')
    .split(/(\s+)/)
    .map((part, tokIdx) => {
      if (/^\s+$/.test(part)) return part;
      const isMathToken = /[\d+\-*/=<>:%().,]+/.test(part);
      return isMathToken
        ? `<span class="repair-token" data-token-step="${stepIdx}" data-token-index="${tokIdx}">${esc(part)}</span>`
        : esc(part);
    })
    .join('');
}

/** A collapsible copy of the lab's live model. Its settings and open/closed state are remembered per place. */
function modelPanel(ctx, key, summary) {
  const { lab, state, save } = ctx;
  state.modelOpen ||= {};
  const tool = document.createElement('details');
  tool.className = 'practice-model';
  tool.open = !!(state.modelOpen[key] ?? (key === 'practice' && state.practiceModelOpen));
  tool.innerHTML = `<summary>${esc(summary)}</summary><div class="practice-model-host"></div>`;
  const mount = () => {
    const slot = tool.querySelector('.practice-model-host');
    if (slot.dataset.mounted) return;
    slot.dataset.mounted = '1';
    mountModel(slot, lab.model, {
      initial: state.models[key] || lab.model.values,
      onChange: (values) => { state.models[key] = values; save(); },
      prefix: `${key}-model`,
      level: state.level,
      lang: () => state.lang,
    });
    if (key.startsWith('learn-')) slot.prepend(mountWatch(slot, controls(lab.model)));
  };
  tool.addEventListener('toggle', () => { state.modelOpen[key] = tool.open; if (tool.open) mount(); save(); });
  if (tool.open) mount();
  return tool;
}

export function learn(ctx, host) {
  const { lab, state, save, textArea, bindNotes } = ctx;
  state.lang ||= 'en';
  host.innerHTML = `<div class="section-intro"><h2>Learn the ideas</h2><p>Read one step, predict what comes next, then reveal it. Open the word bank whenever a word is new.</p></div><div class="learn-toolbar"><div class="lesson-switch" role="group" aria-label="Choose a connected lesson">${lab.lessons.map((l, i) => `<button type="button" data-lesson="${i}" aria-pressed="${i === 0}"><span class="switch-number">Lesson ${lessonNumber(l.id)}</span><span class="switch-title">${esc(l.title)}</span></button>`).join('')}</div><div class="lang-switch" role="group" aria-label="Worked example language"><button type="button" class="quiet" data-lang="en" aria-pressed="${state.lang === 'en'}">English</button><button type="button" class="quiet" data-lang="es" aria-pressed="${state.lang === 'es'}" lang="es">Español</button></div></div><div class="learn-stage"></div><details class="vocab" ${state.level === 'support' ? 'open' : ''}><summary>Math word bank (${lab.vocabulary.length} words)</summary><dl>${lab.vocabulary.map((v) => `<div><dt>${esc(v.term)}</dt><dd>${esc(v.definition)}${v.example ? `<span class="vocab-example">Example: ${esc(v.example)}</span>` : ''}</dd></div>`).join('')}</dl></details>`;
  let current = 0;
  const render = () => {
    const lesson = lab.lessons[current], c = lesson.concept, es = state.lang === 'es';
    host.querySelectorAll('[data-lesson]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.lesson) === current)));
    host.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
    const workedLines = es && c.worked.linesEs?.length ? c.worked.linesEs : c.worked.lines;
    const togetherLines = es && c.together?.linesEs?.length ? c.together.linesEs : c.together?.lines || [];
    const arc = workedArc(lab, lesson, state.lang);
    const predictionKey = `worked-predict-${lesson.id}`;
    state.steps[lesson.id] ||= 1; state.steps[`${lesson.id}-together`] ||= 1;
    const key = parseKeyIdea(c.keyIdea);
    const stage = host.querySelector('.learn-stage');
    stage.innerHTML = `<div class="lesson-meta"><span class="lesson-chip">Lesson ${lessonNumber(lesson.id)}</span>${lesson.standard ? `<span class="lesson-chip quiet-chip">Standard ${esc(lesson.standard)}</span>` : ''}</div><h3>${esc(c.heading)}</h3><p class="large-copy">${esc(c.intro)}</p>${key.points.length ? `<aside class="key-idea"><h4>Key idea${key.title ? `: ${esc(key.title)}` : ''}</h4><ol>${key.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></aside>` : ''}<div class="worked-example" ${es ? 'lang="es"' : ''}><h4>${esc(es ? c.worked.titleEs || c.worked.title : c.worked.title || 'Worked example')}</h4><div data-worked></div></div>${togetherLines.length ? `<div class="worked-example together" ${es ? 'lang="es"' : ''}><h4>${esc(es ? c.together.titleEs || c.together.title : c.together.title || 'Try it together')}</h4><p class="field-hint">${es ? 'Responde cada pregunta en papel antes de mostrar la siguiente.' : 'Answer each question on paper before revealing the next one.'}</p><div data-together></div></div>` : ''}<div class="objective-box"><h4>Lesson goal</h4><p>${esc(lesson.objective)}</p></div>${textArea(`learn-${lesson.id}`, 'Explain the idea in your own words', state.level === 'support' ? `Start with: "The main idea is ___ because ___." ${lesson.languageObjective}` : lesson.languageObjective)}<p><a href="/lessons/${lesson.id}/">Open the complete Lesson ${lessonNumber(lesson.id)}</a></p>`;
    if (arc) {
      stage.querySelector('h3').insertAdjacentHTML('beforebegin', `<p class="arc-stage">${es ? 'Concepto' : 'Concept'}</p>`);
      stage.querySelector('.worked-example').insertAdjacentHTML('beforebegin', `<div class="arc-predict"><p class="arc-stage">${es ? 'Predice' : 'Predict'}</p>${textArea(predictionKey, es ? '¿Qué crees que cambiará en el siguiente paso?' : 'What do you think will change in the next step?')}</div><p class="arc-stage">${es ? 'Razona y descubre un cambio' : 'Reason and reveal one change'}</p>`);
    }
    const drawWorked = () => {
      const count = Math.min(workedLines.length, state.steps[lesson.id]);
      stepper(stage.querySelector('[data-worked]'), workedLines, count, {
        lang: state.lang,
        locked: !!arc && count <= 1 && !String(state.notes[predictionKey] || '').trim(),
        allLocked: !!arc && count <= 1,
        onReveal: () => { state.steps[lesson.id] = count + 1; save(); drawWorked(); stage.querySelector('[data-worked] [data-reveal], [data-worked] [data-all]').focus(); },
        onAll: () => { state.steps[lesson.id] = workedLines.length; save(); drawWorked(); stage.querySelector('[data-worked] .step-count').setAttribute('tabindex', '-1'); stage.querySelector('[data-worked] .step-count').focus(); },
      });
      const sourceVisual = stage.querySelector('[data-arc-visual]');
      if (sourceVisual) sourceVisual.hidden = count < workedLines.length;
      const notation = stage.querySelector('[data-arc-notation]');
      if (notation) notation.hidden = count < workedLines.length;
    };
    drawWorked();
    stage.querySelector('[data-worked]').after(modelPanel(ctx, `learn-${lesson.id}`, 'Try this idea on the lab model'));
    if (arc) {
      const model = stage.querySelector('.practice-model');
      model.insertAdjacentHTML('beforebegin', `<p class="arc-stage">${es ? 'Manipula el modelo' : 'Manipulate the model'}</p>`);
      model.insertAdjacentHTML('afterend', `${arc.visual ? `<p class="field-hint" data-arc-visual ${state.steps[lesson.id] < workedLines.length ? 'hidden' : ''}>${esc(arc.visual)}</p>` : ''}<p class="arc-stage">${es ? 'Observa' : 'Notice'}</p>${textArea(`worked-notice-${lesson.id}`, es ? '¿Qué cambió en el modelo?' : 'What changed in the model?')}`);
      const notice = stage.querySelector(`[data-note="worked-notice-${lesson.id}"]`).closest('label');
      const keyIdea = stage.querySelector('.key-idea');
      if (keyIdea) { keyIdea.querySelector('h4').prepend(`${es ? 'Conexión matemática' : 'Mathematical connection'}: `); keyIdea.dataset.arcNotation = ''; keyIdea.hidden = state.steps[lesson.id] < workedLines.length; notice.after(keyIdea); }
      const explanation = stage.querySelector(`[data-note="learn-${lesson.id}"]`).closest('label');
      explanation.insertAdjacentHTML('beforebegin', `<p class="arc-stage">${es ? 'Explica' : 'Explain'}</p>`);
      const transfer = stage.querySelector('.worked-example.together');
      if (transfer) { explanation.after(transfer); transfer.insertAdjacentHTML('beforebegin', `<p class="arc-stage">${es ? 'Aplica en otro contexto' : 'Transfer to a new context'}</p>`); }
    }
    if (togetherLines.length) {
      const drawTogether = () => {
        const count = Math.min(togetherLines.length, state.steps[`${lesson.id}-together`]);
        stepper(stage.querySelector('[data-together]'), togetherLines, count, {
          label: 'question', lang: state.lang,
          onReveal: () => { state.steps[`${lesson.id}-together`] = count + 1; save(); drawTogether(); stage.querySelector('[data-together] [data-reveal], [data-together] [data-all]').focus(); },
          onAll: () => { state.steps[`${lesson.id}-together`] = togetherLines.length; save(); drawTogether(); },
        });
      };
      drawTogether();
    }
    bindNotes(stage);
    if (arc) stage.querySelector(`[data-note="${predictionKey}"]`).addEventListener('input', () => { const next = stage.querySelector('[data-worked] [data-reveal]'); if (next && state.steps[lesson.id] <= 1) next.disabled = !String(state.notes[predictionKey] || '').trim(); });
    mountByteBot(stage, ctx, `byte-learn-${lesson.id}`);
  };
  host.querySelectorAll('[data-lesson]').forEach((b) => (b.onclick = () => { current = Number(b.dataset.lesson); render(); }));
  host.querySelectorAll('[data-lang]').forEach((b) => (b.onclick = () => { state.lang = b.dataset.lang; save(); render(); }));
  render();
}

export function investigate(ctx, host) {
  const { lab, state, save, textArea, bindNotes } = ctx;
  const tips = guidance(lab.model);
  const frames = {
    support: 'I predict ___. I changed ___ from ___ to ___. The model showed ___. This makes sense because ___.',
    core: 'Prediction → change → evidence from the readout → why it makes sense.',
    stretch: 'State your claim, give the evidence from the model, and explain the mathematics that makes it true in general.',
  };
  state.investigated ||= [];
  // Workspace first: the open question, then the model beside Predict and the target, then the notes.
  const open = Math.max(0, lab.investigate.findIndex((_, i) => !state.investigated.includes(i)));
  const notes = lab.investigate.map((p, i) => `<article class="${state.investigated.includes(i) ? 'is-done' : ''}" data-investigation="${i}"><div class="investigation-head"><h3>Investigation ${i + 1} of ${lab.investigate.length}</h3><label class="check-item done-check"><input type="checkbox" data-done="${i}" ${state.investigated.includes(i) ? 'checked' : ''}><span>Done</span></label></div><p class="question-prompt">${esc(p)}</p>${textArea(`investigate-${i}`, 'My prediction, test, and evidence', frames[state.level])}<button type="button" class="quiet small" data-capture="${i}">Add what the model shows now</button></article>`).join('');
  const stretch = state.level === 'stretch' ? '<div class="stretch-task"><h3>Push the idea further</h3><p>Find two different settings that produce the same result. Explain what the settings have in common, or show why that cannot happen when only one quantity changes.</p></div>' : '';
  host.innerHTML = `<div class="studio" data-studio="investigate"><header class="studio-ask"><p class="studio-eyebrow">${esc(lab.title)} · Investigation ${open + 1} of ${lab.investigate.length}</p><h2 class="studio-question">${esc(lab.investigate[open])}</h2><p class="studio-try"><strong>Try this:</strong> ${esc(tips.tip)}</p></header><div class="studio-grid"><div class="studio-stage"><div id="investigation-model"></div></div><aside class="studio-side" aria-label="Predict and challenge"></aside></div><details class="studio-how"><summary>What am I looking at?</summary><p>${esc(tips.show)}</p><ol class="method-strip" aria-label="How to investigate"><li><strong>Predict</strong> what will change before you touch a control.</li><li><strong>Change one thing</strong> and read the picture and readout.</li><li><strong>Explain</strong> with evidence, then record it below.</li></ol></details><div class="investigation-prompts">${notes}</div>${stretch}</div>`;
  let latest = null;
  // Model challenge: reach a target by touching the model; checked against the model's own math.
  const goals = makeChallenges(lab.id, lab.model);
  state.challenge ||= { index: 0, solved: [] };
  const card = document.createElement('section');
  card.className = 'model-challenge'; card.setAttribute('aria-labelledby', 'mc-title');
  host.querySelector('.studio-side').append(card);
  const drawChallenge = (message = '') => {
    const c = state.challenge, i = Math.min(c.index, goals.length - 1), goal = goals[i], solved = c.solved.includes(i);
    const all = c.solved.length >= goals.length;
    card.innerHTML = all
      ? `<h3 id="mc-title">Model challenge <span class="mc-count">complete</span></h3><p class="mc-goal">★★★ You reached all ${goals.length} targets. Add what you noticed to your notes below.</p><p class="mc-status" role="status" aria-live="polite">${esc(message)}</p><button type="button" class="quiet" data-mc-again>Try them again</button>`
      : `<h3 id="mc-title">Model challenge <span class="mc-count">${i + 1} of ${goals.length}</span></h3><p class="mc-goal">Make <strong>${esc(goal.label)}</strong> equal <strong class="mc-target">${esc(String(goal.target))}${goal.unit ? ` ${esc(goal.unit)}` : ''}</strong>. There can be more than one way.</p><p class="mc-status" role="status" aria-live="polite">${esc(message)}</p>${solved ? '<button type="button" data-mc-next>Next target</button>' : ''}`;
    card.dataset.state = all ? 'complete' : solved ? 'solved' : 'open';
    card.querySelector('[data-mc-next]')?.addEventListener('click', () => { c.index = Math.min(goals.length - 1, i + 1); save(); drawChallenge(); });
    card.querySelector('[data-mc-again]')?.addEventListener('click', () => { state.challenge = { index: 0, solved: [] }; save(); drawChallenge(); });
  };
  const checkChallenge = (result) => {
    const c = state.challenge, i = Math.min(c.index, goals.length - 1);
    if (c.solved.length >= goals.length || c.solved.includes(i) || !reached(result.value, goals[i].target)) return;
    c.solved.push(i); save(); play('hit');
    drawChallenge(`★ You made it: ${result.equation}`);
    card.querySelector('[data-mc-next], [data-mc-again]')?.focus({ preventScroll: true });
  };
  drawChallenge();
  // Predict first: choose up / down / same, change the model, and the model's own math answers.
  state.predict ||= { right: 0, total: 0 };
  const bar = document.createElement('section');
  bar.className = 'predict-bar'; bar.setAttribute('aria-labelledby', 'predict-title');
  const label = () => latest?.result.label || 'the readout';
  const drawPredict = (message = '', ok = null) => {
    const score = state.predict.total ? `Predictions: ${state.predict.right} of ${state.predict.total} correct.` : '';
    bar.innerHTML = `<h3 id="predict-title">Predict first</h3><p>After your next change, will <strong>${esc(label())}</strong> go up, go down, or stay the same?</p>
      <div class="predict-choices" role="group" aria-label="Your prediction">${[['up', 'Go up ▲'], ['down', 'Go down ▼'], ['same', 'Stay the same ＝']].map(([v, t]) => `<button type="button" data-predict="${v}" aria-pressed="${pending?.choice === v}">${t}</button>`).join('')}</div>
      <p class="predict-result" role="status" aria-live="polite"${ok === null ? '' : ` data-ok="${ok}"`}>${esc(message || (pending ? 'Now change the model. I will check your prediction when you stop.' : ''))}</p><p class="predict-score">${esc(score)}</p>`;
    bar.querySelectorAll('[data-predict]').forEach((b) => b.addEventListener('click', () => { pending = { choice: b.dataset.predict, base: latest?.result.value, baseValues: latest?.values || [] }; drawPredict(); }));
  };
  let pending = null, settle = 0;
  host.querySelector('.studio-side').append(bar);
  const judgePrediction = (result) => {
    if (!pending || pending.base === undefined) return;
    clearTimeout(settle);
    settle = setTimeout(() => {
      const labelEs = esLabel(result.label) || result.label;
      const verdict = judge(pending.choice, pending.base, result.value, result.label, labelEs);
      if (verdict.actual === 'same' && pending.choice !== 'same') return; // nothing moved yet: keep waiting
      state.predict.total++; if (verdict.ok) state.predict.right++;
      recorder.add({ source: 'predict', prediction: { text: `${label()} would go ${pending.choice === 'same' ? 'stay the same' : pending.choice}`, textEs: `${labelEs} ${WORDS_ES[pending.choice]}`, ok: verdict.ok }, change: { text: 'Changed the model', textEs: 'Cambió el modelo', before: pending.baseValues, after: latest.values }, observed: { text: verdict.message, textEs: verdict.messageEs, ok: verdict.ok }, relation: result.equation, relationEs: result.equation });
      pending = null; save(); if (verdict.ok) play('star'); drawPredict(verdict.message, verdict.ok);
    }, 700);
  };
  drawPredict();
  const invModelHost = host.querySelector('#investigation-model');
  const recorderHost = document.createElement('div');
  host.querySelector('.studio-how').after(recorderHost);
  const recorder = mountRecorder(recorderHost, { state, save, restore: (v) => invModel.set(full(v)), lang: () => state.lang });
  const bridge = bridgeFor(lab.model);
  // A bridge or a saved experiment may carry only the quantities it names; the rest of the model keeps its current setting.
  const full = (v) => [...v, ...invModel.values.slice(v.length)];
  let bridgeCtl = null;
  const invModel = mountModel(invModelHost, lab.model, {
    initial: state.models.investigate || lab.model.values,
    onChange: (values, result) => {
      const first = !latest;
      latest = { values, result };
      bridgeCtl?.update();
      state.models.investigate = values;
      VisualLogicRewind.record(state, values, result.equation);
      save();
      checkChallenge(result);
      if (first) drawPredict();
      else judgePrediction(result);
    },
    level: state.level,
    lens: true,
    lang: () => state.lang,
  });
  if (bridge) bridgeCtl = mountBridge(host.querySelector('.studio-stage'), { bridge, getValues: () => invModel.values, apply: (v) => invModel.set(full(v)), record: (e) => recorder.add(e), lang: () => state.lang });
  const mission = unitMission(lab);
  if (mission) { const slot = document.createElement('div'); host.querySelector('.studio-stage').append(slot); mission.mount(slot, lab, state, save); }
  bindNotes(host);
  host.querySelectorAll('[data-capture]').forEach((button) => (button.onclick = () => {
    const i = button.dataset.capture, area = host.querySelector(`#note-investigate-${i}`);
    if (!latest) return;
    const line = `Model: ${latest.result.equation}`;
    area.value = `${area.value.trim()}${area.value.trim() ? '\n' : ''}${line}\n`;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.focus(); area.setSelectionRange(area.value.length, area.value.length);
  }));
  host.querySelectorAll('[data-done]').forEach((box) => (box.onchange = () => {
    const i = Number(box.dataset.done);
    state.investigated = box.checked ? [...new Set([...state.investigated, i])] : state.investigated.filter((n) => n !== i);
    box.closest('article').classList.toggle('is-done', box.checked); save(); ctx.refreshProgress();
  }));
  // A tool appears only where its mathematics belongs: the net/3D inspector on solid-figure labs; the partner station
  // (a collaboration tool, not lab mathematics) tucked into one closed disclosure instead of the student's main path.
  if (lab.model.kind === 'solid') mountSpatialInspector(host, ctx, 'spatial-inv');
  if (lab.id === 'mixture-matchup') {
    import('../mixture-matchup/delivery-network.mjs')
      .then(({ mountDeliveryNetwork }) => { if (host.isConnected) mountDeliveryNetwork(host, ctx); })
      .catch(() => { /* The existing investigation remains usable in self-contained packages. */ });
  }
  if (lab.id === 'expression-remix') {
    import('../expression-remix/expression-factory.mjs')
      .then(({ mountExpressionFactory }) => { if (host.isConnected) mountExpressionFactory(host, ctx); })
      .catch(() => { /* The existing investigation remains usable in self-contained packages. */ });
  }
  if (lab.id === 'packaging-workshop') {
    import('../packaging-workshop/district-design.mjs')
      .then(({ mountDistrictDesign }) => { if (host.isConnected) mountDistrictDesign(host, ctx); })
      .catch(() => { /* The original lab remains usable if optional assets are unavailable. */ });
  }
  if (lab.id === 'hundred-square-studio') {
    import('../hundred-square-studio/power-grid.mjs')
      .then(({ mountPowerGrid }) => { if (host.isConnected) mountPowerGrid(host, ctx); })
      .catch(() => { /* The original lab remains usable if optional assets are unavailable. */ });
  }
  const partner = document.createElement('details');
  partner.className = 'studio-how studio-partner';
  partner.innerHTML = '<summary>Partner and small-group tools</summary>';
  host.append(partner);
  mountSmallGroupStation(partner, ctx, 'sg-inv');
}

export function practice(ctx, host) {
  const { lab, state, save } = ctx;
  const bank = lab.practice[state.level]; state.practiceIndex ||= {};
  const index = Math.min(state.practiceIndex[state.level] || 0, bank.length - 1), q = bank[index];
  const record = (state.practice[q.id] ||= {
    input: '',
    hints: 0,
    hintLog: [],
    attempts: 0,
    correct: false,
    reviewed: false,
    stemConnector: 'Because',
    stemExplanation: '',
  });
  record.hintLog ||= [];
  record.stemConnector ||= 'Because';
  record.stemExplanation ||= '';
  const choices = q.type === 'choice' ? q.choices : q.type === 'repair' ? q.steps : null;
  const titles = { repair: 'Find the first step that needs repair', explain: 'Explain your thinking', number: 'Calculate and predict', choice: 'Choose and justify' };
  const summary = () => activityStatus(lab, state, 'practice');
  const s = summary();
  const nextLevel = state.level === 'support' ? 'core' : state.level === 'core' ? 'stretch' : null;

  const repairBuilderHtml =
    q.type === 'repair'
      ? `<div class="repair-stem-builder" role="region" aria-label="Diagnostic explanation stem builder">
          <p class="field-hint"><strong>Fix-the-Misconception Diagnostic:</strong> Tap any flawed math token or line above to highlight it, then build your repair explanation:</p>
          <div class="repair-stem-row">
            <label for="repair-stem-select">Reasoning connector
              <select id="repair-stem-select" data-repair-stem>
                ${['Because', 'Although', 'Therefore'].map((opt) => `<option value="${opt}" ${record.stemConnector === opt ? 'selected' : ''}>${opt}…</option>`).join('')}
              </select>
            </label>
            <label for="repair-stem-input">How to repair this step (optional)
              <input id="repair-stem-input" type="text" data-repair-note value="${esc(record.stemExplanation)}" placeholder="e.g., both parts of the ratio must be multiplied by the same factor">
            </label>
          </div>
        </div>`
      : '';

  host.innerHTML = `<div class="section-intro"><h2>${levels[state.level].label} practice</h2><p>${bank.length} activities from Lessons ${lab.lessons.map((l) => lessonNumber(l.id)).join(' and ')} and the lab model. Hints never cost progress. Written explanations are saved for a teacher or partner to review.</p></div><div class="practice-progress"><div class="progress-bar" role="progressbar" aria-label="Practice progress" aria-valuemin="0" aria-valuemax="${s.scored}" aria-valuenow="${s.solved}"><span style="width:${s.scored ? (100 * s.solved) / s.scored : 0}%"></span></div><p class="progress-text">${esc(s.summary)}</p></div>${s.status === 'done' ? `<div class="practice-complete"><strong>All ${levels[state.level].label} activities complete.</strong> ${nextLevel ? `Ready for more? Choose ${levels[nextLevel].label} from the level menu.` : 'Try the Create challenge or the games next.'}</div>` : ''}<div class="question-nav" role="group" aria-label="Choose practice activity">${bank.map((p, i) => { const r = state.practice[p.id]; const done = r?.correct || (p.type === 'explain' && r?.reviewed); const tried = r?.attempts > 0 && !done; return `<button type="button" data-question="${i}" class="${done ? 'is-done' : tried ? 'is-tried' : ''}" aria-pressed="${i === index}" aria-label="Activity ${i + 1}${done ? ', complete' : tried ? ', in progress' : ''}">${done ? '✓' : i + 1}</button>`; }).join('')}</div><form class="question"><div class="question-meta"><span class="lesson-chip">Activity ${index + 1} of ${bank.length}</span><span class="lesson-chip quiet-chip">${q.lesson ? `Lesson ${lessonNumber(q.lesson)}` : 'Lab model'}</span><span class="lesson-chip quiet-chip">${titles[q.type]}</span></div><p class="question-prompt">${esc(q.prompt)}</p>${q.parameters ? `<ul class="parameter-list">${q.parameters.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}${choices ? `<fieldset><legend>${q.type === 'repair' ? 'Select the first incorrect step (click a step or math token).' : 'Choose one answer.'}</legend>${choices.map((choice, i) => `<label class="choice ${q.type === 'repair' ? 'repair-step-choice' : ''}" ${q.type === 'repair' ? `data-step-line="${i}"` : ''}><input type="radio" name="answer" value="${i}" ${String(record.input) === String(i) ? 'checked' : ''}><span>${q.type === 'repair' ? `<strong>Step ${i + 1}.</strong> ${tokenizeRepairStep(choice, i)}` : esc(choice)}</span></label>`).join('')}</fieldset>${repairBuilderHtml}` : q.type === 'number' ? `<label class="number-answer">Your answer<input name="answer" type="text" inputmode="text" autocomplete="off" value="${esc(record.input)}"><span class="field-hint">Decimals, fractions (3/4), and mixed numbers (1 1/2) are accepted.</span></label>` : `<label class="writing">Your reasoning${q.frame ? `<span class="field-hint">${esc(q.frame)}</span>` : ''}<textarea name="answer" rows="5">${esc(record.input)}</textarea></label>`}<div class="actions"><button type="submit">${q.type === 'explain' ? 'Save and compare reasoning' : 'Check my answer'}</button><button type="button" class="quiet" data-hint></button><button type="button" class="quiet" data-explain ${record.attempts || record.reviewed ? '' : 'hidden'}>Study the explanation</button></div><div class="practice-feedback" role="status"></div><div class="hint-area" aria-live="polite"></div><div class="explanation" hidden></div></form><div class="practice-pagination"><button type="button" class="quiet" data-back ${index === 0 ? 'disabled' : ''}>Previous problem</button><button type="button" data-next ${index === bank.length - 1 ? 'disabled' : ''}>Next problem</button></div>`;
  const form = host.querySelector('form'), status = host.querySelector('.practice-feedback'), explanation = host.querySelector('.explanation');
  // A live map of this level uses the same records as the existing question buttons.
  const journey = document.createElement('section');
  journey.className = 'practice-journey';
  journey.setAttribute('aria-labelledby', 'journey-title');
  journey.innerHTML = `<div class="journey-heading"><div><p class="journey-eyebrow">YOUR PRACTICE JOURNEY</p><h3 id="journey-title">Every problem is a new stop</h3></div><span class="journey-count"></span></div><div class="journey-track" aria-hidden="true"></div><p class="journey-message" aria-live="polite"></p>`;
  host.querySelector('.question-nav').before(journey);
  const updateJourney = () => {
    const done = bank.filter((item) => { const r = state.practice[item.id]; return r?.correct || (item.type === 'explain' && r?.reviewed); }).length;
    journey.querySelector('.journey-count').textContent = `${done} / ${bank.length} complete`;
    journey.querySelector('.journey-track').innerHTML = bank.map((item, i) => {
      const r = state.practice[item.id];
      const complete = r?.correct || (item.type === 'explain' && r?.reviewed);
      return `<span class="journey-stop ${complete ? 'is-complete' : ''} ${i === index ? 'is-current' : ''}">${complete ? '✓' : i + 1}</span>`;
    }).join('');
    const current = state.practice[q.id];
    journey.querySelector('.journey-message').textContent = done === bank.length ? 'You finished this level. Explore another level or create something new.' : current?.correct || current?.reviewed ? 'This stop is complete. Choose another problem when you are ready.' : current?.attempts ? 'Keep exploring. A clue or the model can help you make your next move.' : 'Read the problem, make a plan, and use a clue whenever you need one.';
  };
  updateJourney();
  // The lab's own model, one tap away: students can test an idea on it while they work the problem.
  const modelTool = modelPanel(ctx, q.evidenceMode ? `check-${q.id}` : 'practice', 'Open the lab model to work this out');
  form.before(modelTool);
  if (q.evidenceMode === 'fresh-check') {
    const label = document.createElement('span');
    label.className = 'lesson-chip'; label.textContent = 'Fresh check · Session 1';
    form.querySelector('.question-meta').append(label);
    const note = document.createElement('p'); note.className = 'field-hint';
    note.textContent = 'Try this new case before opening task hints or the model. Supports are always available. Your first response and support use are saved for review; this is not an automatic grade.';
    form.querySelector('.question-prompt').after(note);
    modelTool.addEventListener('toggle', () => { if (modelTool.open) { record.modelUsed = true; save(); } });
  }
  const explain = () => {
    explanation.hidden = false;
    explanation.innerHTML = `<h4>${q.type === 'explain' ? 'Compare your reasoning' : 'Why it works'}</h4><p>${esc(q.explanation)}</p>${q.type === 'explain' ? `<p>This is a model response, not an automatic grade. Compare the quantities, model, and reason with your own explanation.</p><label class="writing">What mathematical evidence supports your claim?<textarea data-comparison rows="3">${esc(record.comparison || '')}</textarea></label><button type="button" data-finish-comparison>Save my comparison</button>` : ''}`;
    if (q.type === 'explain') explanation.querySelector('[data-comparison]').oninput = (event) => {
      record.comparison = event.target.value;
      save();
    };
    if (q.type === 'explain') explanation.querySelector('[data-finish-comparison]').onclick = () => {
      const evidence = explanation.querySelector('[data-comparison]').value.trim();
      if (!evidence) {
        status.className = 'practice-feedback retry';
        status.textContent = 'Name a number, model, calculation, or example that supports your claim before saving the comparison.';
        explanation.querySelector('[data-comparison]').focus();
        return;
      }
      record.comparison = evidence;
      record.reviewed = true;
      status.className = 'practice-feedback saved';
      status.textContent = 'Your explanation and comparison are saved for a teacher or partner to review. This is not an automatic grade.';
      save();
      const button = host.querySelector(`[data-question="${index}"]`);
      button.textContent = '✓';
      button.className = 'is-done';
      button.setAttribute('aria-label', `Activity ${index + 1}, explanation compared`);
      refresh();
    };
  };
  const getInput = () => (choices ? (form.querySelector('input[name="answer"]:checked')?.value ?? '') : form.elements.answer.value);
  form.addEventListener('input', () => {
    record.input = getInput();
    const stemSel = form.querySelector('[data-repair-stem]');
    const stemNote = form.querySelector('[data-repair-note]');
    if (stemSel) record.stemConnector = stemSel.value;
    if (stemNote) record.stemExplanation = stemNote.value;
    save();
  });

  if (q.type === 'repair') {
    form.querySelectorAll('.repair-token, [data-step-line]').forEach((el) => {
      el.addEventListener('click', (e) => {
        const lineEl = e.target.closest('[data-step-line]');
        if (!lineEl) return;
        const radio = lineEl.querySelector('input[type="radio"][name="answer"]');
        if (radio && !radio.checked) {
          radio.checked = true;
          record.input = radio.value;
          save();
        }
        form.querySelectorAll('.repair-token.is-highlighted').forEach((t) => t.classList.remove('is-highlighted'));
        const tok = e.target.closest('.repair-token');
        if (tok) tok.classList.add('is-highlighted');
      });
    });
  }

  const baseHints = q.hints?.length
    ? q.hints
    : [
        'Read the question again and identify what is known and what you need to find.',
        'Try a worked example or the live model, then return to this problem.',
      ];
  const tier1Text = baseHints[0] || 'Identify the given quantities and what relationship connects them.';
  const tier2Text = baseHints[1] || 'Use the visual model strip above to align the units before calculating.';
  const tier3Text = synthesizeTier3Hint(q, baseHints);
  const totalTiers = 3;

  const hintButton = host.querySelector('[data-hint]');
  const drawHints = () => {
    const shownCount = Math.min(totalTiers, Number(record.hints) || 0);
    const tierCards = [];
    if (shownCount >= 1) {
      tierCards.push(
        `<div class="clue-tier-card" data-clue-tier="1"><p class="clue-tier-kicker">Tier 1 · Conceptual Reflection Nudge</p><p><strong>Hint 1:</strong> ${esc(tier1Text)}</p></div>`,
      );
    }
    if (shownCount >= 2) {
      tierCards.push(
        `<div class="clue-tier-card" data-clue-tier="2"><p class="clue-tier-kicker">Tier 2 · Visual &amp; Formula Strip</p><div class="clue-diagram-wrap">${renderTier2DiagramStrip(lab.model, q)}</div><p><strong>Hint 2:</strong> ${esc(tier2Text)}</p></div>`,
      );
    }
    if (shownCount >= 3) {
      tierCards.push(
        `<div class="clue-tier-card" data-clue-tier="3"><p class="clue-tier-kicker">Tier 3 · First-Step Scaffolded Setup</p><p><strong>Hint 3:</strong> ${esc(tier3Text)}</p></div>`,
      );
    }
    host.querySelector('.hint-area').innerHTML = tierCards.join('');
    hintButton.textContent =
      shownCount >= totalTiers
        ? 'All 3 clue tiers shown'
        : shownCount
          ? `Next clue tier (${shownCount} of ${totalTiers} shown)`
          : `Open clue drawer (3 tiers available)`;
    hintButton.disabled = shownCount >= totalTiers;
  };
  hintButton.onclick = () => {
    record.hints = Math.min(totalTiers, (Number(record.hints) || 0) + 1);
    const entry = { questionId: q.id, tier: record.hints, timestamp: Date.now(), level: state.level };
    record.hintLog.push(entry);
    state.hintHistory ||= [];
    state.hintHistory.push(entry);
    drawHints();
    save();
    ctx.refreshProgress();
  };
  host.querySelector('[data-explain]').onclick = explain;
  const refresh = () => {
    const now = summary();
    host.querySelector('.progress-text').textContent = now.summary;
    const bar = host.querySelector('.progress-bar'); bar.setAttribute('aria-valuenow', now.solved); bar.firstElementChild.style.width = `${now.scored ? (100 * now.solved) / now.scored : 0}%`;
    ctx.refreshProgress();
    updateJourney();
  };
  form.onsubmit = (event) => {
    event.preventDefault(); const previousInput = record.lastSubmittedInput; record.input = getInput();
    if (!String(record.input).trim()) { status.className = 'practice-feedback'; status.textContent = 'Enter your response first. You can use a hint whenever you need one.'; return; }
    if (q.evidenceMode === 'fresh-check' && !record.firstResponse) {
      record.firstResponse = { input: String(record.input), at: Date.now(), taskSupport: record.hints || record.modelUsed ? 'Task support used' : 'No task support recorded' };
    }
    if (q.type === 'explain') { record.attempts++; record.reviewed = false; status.className = 'practice-feedback saved'; status.textContent = 'Draft saved. Compare it with the model response and name the mathematical evidence before you finish.'; const button = host.querySelector(`[data-question="${index}"]`); button.className = 'is-tried'; button.setAttribute('aria-label', `Activity ${index + 1}, draft saved`); explain(); save(); refresh(); return; }
    const number = q.type === 'number' ? numericAnswer(record.input) : Number(record.input);
    if (!Number.isFinite(number)) { status.className = 'practice-feedback'; status.textContent = 'Use a number, fraction, or mixed number. For example: 0.5, 1/2, or 2 1/2.'; return; }
    const ok = q.type === 'number' ? Math.abs(number - q.answer) <= q.tolerance : number === q.answer;
    if (ok && q.id.includes('original') && record.attempts > 0 && !record.correct && String(previousInput) !== String(record.input) && !record.hints && !record.modelUsed) record.independentRevision = true;
    record.lastSubmittedInput = String(record.input);
    record.attempts++; record.correct ||= ok; record.lastCorrect = ok;
    if (ok) state.streak = (state.streak || 0) + 1;
    host.querySelector('[data-explain]').hidden = false;
    status.className = `practice-feedback ${ok ? 'correct' : 'retry'}`;
    status.textContent = ok ? 'That works. Read the explanation and check it against your strategy.' : (q.type === 'number' ? numberFeedback(q, number) : q.feedback?.[number]) || 'That response needs another look. Use a hint, check the quantities, and try again.';
    if (ok) { play('hit'); explain(); } save();
    const button = host.querySelector(`[data-question="${index}"]`);
    if (ok) { button.textContent = '✓'; button.className = 'is-done'; button.setAttribute('aria-label', `Activity ${index + 1}, complete`); }
    else if (!record.correct) { button.className = 'is-tried'; }
    refresh();
    if (ok && index < bank.length - 1) host.querySelector('[data-next]').focus();
  };
  const go = (i) => { state.practiceIndex[state.level] = i; save(); practice(ctx, host); host.querySelector('.question').scrollIntoView({ block: 'nearest' }); host.querySelector('.question-prompt').setAttribute('tabindex', '-1'); host.querySelector('.question-prompt').focus(); };
  host.querySelectorAll('[data-question]').forEach((b) => (b.onclick = () => go(Number(b.dataset.question))));
  host.querySelector('[data-back]').onclick = () => go(index - 1);
  host.querySelector('[data-next]').onclick = () => go(index + 1);
  if (record.correct) { status.className = 'practice-feedback saved'; status.textContent = 'You solved this item earlier. Try it again or study the explanation.'; }
  else if (q.type === 'explain' && record.reviewed) { status.className = 'practice-feedback saved'; status.textContent = 'Your explanation and comparison are saved for review. You can revise and compare again.'; }
  else if (q.type === 'explain' && record.attempts) { status.className = 'practice-feedback saved'; status.textContent = 'Your draft is saved. Compare it with the model response and name the evidence.'; explain(); }
  drawHints();
  mountByteBot(host, ctx, 'byte-practice');
}

export function create(ctx, host) {
  const { lab, state, save, textArea, bindNotes } = ctx;
  const criteria = ['I named and labeled the quantities and units.', 'I showed a representation or calculation someone else can follow.', 'I explained why the result makes sense and checked it.'];
  const starters = ['My design is', 'The quantities are', 'My model shows', 'I calculated', 'I checked by', 'This makes sense because'];
  const level = state.level;
  host.innerHTML = `<div class="section-intro"><h2>Create something worth explaining</h2><p class="large-copy">${esc(lab.create)}</p></div><div class="create-layout"><div><div class="starter-row" role="group" aria-label="Sentence starters"><span>Add a starter:</span>${starters.map((s) => `<button type="button" class="quiet small" data-starter="${esc(s)}">${esc(s)}…</button>`).join('')}</div><label class="writing" for="creation">My design and explanation<textarea id="creation" rows="12">${esc(state.created)}</textarea></label><p class="progress-text" data-words></p><p>Use paper or the Scratchpad (Alt+S) for a drawing, then describe its labels and reasoning here. Include enough detail for someone else to reconstruct your idea.</p><div id="create-snapshots-slot"></div></div><aside class="review-card"><h3>Check your work</h3>${criteria.map((c, i) => `<label class="check-item"><input type="checkbox" data-criterion="${i}" ${state.checklist.includes(i) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}<p class="share-status" data-share></p><h3>${level === 'support' ? 'A useful starting frame' : level === 'stretch' ? 'Stretch your explanation' : 'Partner check'}</h3><p>${level === 'support' ? 'My plan is ___. The quantities are ___. My model shows ___. I checked by ___.' : level === 'stretch' ? 'Create a second valid solution, or a convincing counterexample to an incorrect claim. Explain the condition that makes your argument work.' : 'Ask a partner to follow your reasoning without your help. Which step needs another label, example, or explanation?'}</p></aside></div>${textArea('revision', 'One thing I revised, or one question I still have')}<p>Use Download work or Print work to keep your design and reflections.</p>`;
  // Build on the live model, then keep a picture of it.
  const studio = document.createElement('section');
  studio.className = 'create-studio'; studio.setAttribute('aria-labelledby', 'create-studio-title');
  studio.innerHTML = `<h3 id="create-studio-title">Build it on the model</h3><p>Set the model to show your design. Touch the picture to change it, then add it to your write-up or save a picture to keep.</p><div class="create-model"></div>
    <p class="create-actions"><button type="button" data-add-model>Add this model to my write-up</button><button type="button" data-save-picture>Save my model picture (PNG)</button></p><p class="create-note" role="status" aria-live="polite"></p>`;
  host.querySelector('.create-layout').before(studio);
  let shown = null;
  const createModelHost = studio.querySelector('.create-model');
  mountModel(createModelHost, lab.model, {
    initial: state.models.create || lab.model.values,
    onChange: (values, result) => { shown = result; state.models.create = values; save(); },
    prefix: 'create-model', level: state.level, lang: () => state.lang,
  });
  const note = studio.querySelector('.create-note');
  studio.querySelector('[data-add-model]').onclick = () => {
    if (!shown) return;
    const line = `My model: ${shown.equation}`;
    state.created = `${state.created.trim()}${state.created.trim() ? '\n' : ''}${line}\n`;
    host.querySelector('#creation').value = state.created; save(); refresh();
    note.textContent = 'Added to your write-up.';
  };
  studio.querySelector('[data-save-picture]').onclick = async () => {
    const svg = studio.querySelector('.model-picture svg');
    if (!svg || !shown) return;
    try {
      const blob = await toPng(svg, `${lab.title}: ${shown.equation}`);
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = `${lab.id}-my-model.png`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1500);
      note.textContent = 'Picture saved to your downloads.';
    } catch { note.textContent = 'Could not save the picture in this browser. Try Print work instead.'; }
  };

  const paintSnapshots = () => {
    const slot = host.querySelector('#create-snapshots-slot');
    if (!slot) return;
    slot.innerHTML = renderSnapshotsCard(state, true);
    slot.querySelectorAll('[data-remove-snapshot]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.removeSnapshot);
        state.snapshots.splice(idx, 1);
        save();
        paintSnapshots();
      };
    });
  };
  paintSnapshots();

  const area = host.querySelector('#creation');
  const refresh = () => {
    const s = activityStatus(lab, state, 'create');
    host.querySelector('[data-words]').textContent = s.words ? 'Draft saved. A labeled model, calculation, or short explanation can show your thinking. Use the self-checks to review its mathematical evidence.' : 'Nothing recorded yet. You can begin with a model, calculation, or explanation.';
    host.querySelector('[data-share]').textContent = s.status === 'done' ? 'Draft ready for a teacher or partner to review. Self-checks do not automatically verify the mathematics.' : `${state.checklist.length} of 3 self-checks complete.`;
    host.querySelector('[data-share]').classList.toggle('is-ready', s.status === 'done');
    ctx.refreshProgress();
  };
  area.oninput = () => { state.created = area.value; save(); refresh(); };
  host.querySelectorAll('[data-starter]').forEach((b) => (b.onclick = () => {
    const text = area.value, starter = `${b.dataset.starter} `;
    area.value = text.trim() ? `${text.replace(/\s*$/, '')}\n${starter}` : starter;
    state.created = area.value; save(); refresh(); area.focus(); area.setSelectionRange(area.value.length, area.value.length);
  }));
  host.querySelectorAll('[data-criterion]').forEach((el) => (el.onchange = () => { state.checklist = [...host.querySelectorAll('[data-criterion]:checked')].map((c) => Number(c.dataset.criterion)); save(); refresh(); }));
  bindNotes(host); refresh();
  mountMeshClassroomSync(host, ctx, 'mesh-create');
}
