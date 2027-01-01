/* A model-backed experiment: predict first, change one input, check the readout, then explain. */
import { controls, evaluate } from '../../curriculum/learning-labs/shared/math.mjs';
import { bi, esc } from './items.mjs';

const EFFECTS = ['increase', 'decrease', 'same'];
const FIELD_ES = {
  'Observation 1': 'Observación 1', 'Observation 2': 'Observación 2', 'Observation 3': 'Observación 3', 'Observation 4': 'Observación 4',
  'Observation 5': 'Observación 5', 'Observation 6': 'Observación 6', 'Observation 7': 'Observación 7', 'Observation 8': 'Observación 8',
  'Price per item ($)': 'Precio por artículo ($)', 'Number of items': 'Cantidad de artículos', 'Total supply': 'Suministro total',
  'Amount in each shipment': 'Cantidad en cada envío', 'Juice (cups)': 'Jugo (tazas)', 'Water (cups)': 'Agua (tazas)',
  'Length (feet)': 'Longitud (pies)', 'Inches per foot (fixed)': 'Pulgadas por pie (fijo)', 'Passengers per carriage': 'Pasajeros por vagón',
  'Starting amount': 'Cantidad inicial', 'Carriages': 'Vagones', 'Color paint (cups)': 'Pintura de color (tazas)',
  'White paint (cups)': 'Pintura blanca (tazas)', 'Length (inches)': 'Longitud (pulgadas)', 'Centimeters per inch (fixed)': 'Centímetros por pulgada (fijo)',
  'Pack price ($)': 'Precio del paquete ($)', 'Items in pack': 'Artículos por paquete', 'Percent': 'Porcentaje',
  'Whole amount': 'Cantidad total', 'Known part': 'Parte conocida', 'Base': 'Base', 'Perpendicular height': 'Altura perpendicular',
  'Number of equal sides': 'Cantidad de lados iguales', 'Length of each side': 'Longitud de cada lado', 'First parallel base': 'Primera base paralela',
  'Second parallel base': 'Segunda base paralela', 'Length': 'Largo', 'Width': 'Ancho', 'Height': 'Altura',
  'Supply (whole units)': 'Suministro (unidades enteras)', 'Serving-size numerator': 'Numerador de la porción',
  'Serving-size denominator': 'Denominador de la porción', 'First number': 'Primer número', 'Second number': 'Segundo número',
  'Factor a': 'Factor a', 'Constant b': 'Constante b', 'Value of x': 'Valor de x', 'Exponent': 'Exponente',
  'Amount added after the power': 'Cantidad que se suma después de la potencia', 'First location': 'Primera ubicación',
  'Second location': 'Segunda ubicación', 'Point A: x': 'Punto A: x', 'Point A: y': 'Punto A: y', 'Point B: x': 'Punto B: x',
  'Point B: y': 'Punto B: y', 'Amount added to x': 'Cantidad que se suma a x', 'Right side': 'Lado derecho',
  'Candidate value of x': 'Valor posible de x', 'Coefficient multiplying x': 'Coeficiente que multiplica a x', 'Boundary': 'Límite',
  'Test value': 'Valor de prueba', 'Increase per step': 'Aumento por paso', 'Input / step': 'Entrada / paso',
};

const roundToModel = (n) => Number(Number(n).toFixed(6));

/** Build a valid one-variable experiment from the same model that renders the student's practice question. */
export function buildWhatIf(model, values, round = 0) {
  const fields = controls(model).map((field, index) => ({ ...field, index })).filter((field) => field.label !== 'Unused');
  if (!fields.length || !Array.isArray(values) || values.length !== model.values.length) return null;
  const start = [...values];
  let before;
  try { before = evaluate(model, start); } catch { return null; }
  for (let offset = 0; offset < fields.length; offset++) {
    const field = fields[(Math.max(0, round) + offset) % fields.length];
    const current = start[field.index];
    const step = Number(field.step) > 0 ? Number(field.step) : 1;
    const candidates = [current + step, current - step, field.min, field.max].map(roundToModel);
    for (const changed of candidates) {
      if (changed < field.min || changed > field.max || changed === current) continue;
      const next = [...start];
      next[field.index] = changed;
      let after;
      try { after = evaluate(model, next); } catch { continue; }
      if (model.kind === 'inequality') {
        return {
          field: field.label, fieldEs: FIELD_ES[field.label] || 'variable', index: field.index,
          beforeValues: start, nextValues: next, before, after, type: 'inequality',
          effect: Boolean(after.pass),
        };
      }
      if (!Number.isFinite(before.value) || !Number.isFinite(after.value)) continue;
      const delta = after.value - before.value;
      const tolerance = Math.max(1e-8, Math.abs(before.value) * 1e-9);
      const effect = Math.abs(delta) <= tolerance ? 'same' : delta > 0 ? 'increase' : 'decrease';
      return {
        field: field.label, fieldEs: FIELD_ES[field.label] || 'variable', index: field.index,
        beforeValues: start, nextValues: next, before, after, type: 'numeric', effect,
      };
    }
  }
  return null;
}

/** What the student predicted, as a whole sentence: inequality answers are yes/no, not a verb. */
export function predictedSentence(type, selected, isEs) {
  if (type === 'inequality') {
    if (selected === 'yes') return isEs ? 'Predijiste que sí satisface la desigualdad.' : 'You predicted it would satisfy the inequality.';
    return isEs ? 'Predijiste que no satisface la desigualdad.' : 'You predicted it would not satisfy the inequality.';
  }
  const verb = ({ increase: ['aumentaría', 'increase'], decrease: ['disminuiría', 'decrease'], same: ['se mantendría igual', 'stay the same'] })[selected];
  if (!verb) return '';
  return isEs ? `Predijiste que ${verb[0]}.` : `You predicted it would ${verb[1]}.`;
}

export function changeSentence(before, after, effect, isEs) {
  if (effect === 'same') return isEs ? `El resultado se mantuvo en ${after}.` : `The model's result stayed at ${after}.`;
  return isEs ? `El resultado pasó de ${before} a ${after}.` : `The model's result changed from ${before} to ${after}.`;
}

const format = (n, lang) => new Intl.NumberFormat(lang === 'es' ? 'es-US' : 'en-US', { maximumFractionDigits: 4 }).format(n);

function copy(task, lang) {
  const isEs = lang === 'es';
  const from = format(task.beforeValues[task.index], lang);
  const to = format(task.nextValues[task.index], lang);
  if (task.type === 'inequality') return isEs
    ? `Si ${task.fieldEs} cambia de ${from} a ${to}, ¿el valor de prueba satisface la desigualdad?`
    : `If ${task.field} changes from ${from} to ${to}, will the test value satisfy the inequality?`;
  return isEs
    ? `Si ${task.fieldEs} cambia de ${from} a ${to}, ¿el resultado del modelo aumenta, disminuye o se mantiene igual?`
    : `If ${task.field} changes from ${from} to ${to}, will the model's result increase, decrease, or stay the same?`;
}

function choices(task) {
  if (task.type === 'inequality') return [
    ['yes', 'It will satisfy the inequality.', 'Sí, la satisface.'],
    ['no', 'It will not satisfy the inequality.', 'No la satisface.'],
  ];
  return EFFECTS.map((effect) => ({
    increase: [effect, 'Increase', 'Aumenta'],
    decrease: [effect, 'Decrease', 'Disminuye'],
    same: [effect, 'Stay the same', 'Se mantiene igual'],
  })[effect]);
}

function sanitize(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return { round: 0, correct: 0, history: [], pending: null, checked: false, selected: '', reason: '' };
  const history = Array.isArray(saved.history) ? saved.history.filter((x) => x && typeof x.correct === 'boolean').slice(-40) : [];
  const candidate = saved.pending;
  const pending = candidate && ['numeric', 'inequality'].includes(candidate.type) &&
    typeof candidate.field === 'string' && Number.isInteger(candidate.index) && candidate.index >= 0 && candidate.index < 8 &&
    Array.isArray(candidate.beforeValues) && candidate.beforeValues.length > 0 && candidate.beforeValues.length <= 8 && candidate.beforeValues.every(Number.isFinite) &&
    Array.isArray(candidate.nextValues) && candidate.nextValues.length === candidate.beforeValues.length && candidate.nextValues.every(Number.isFinite) &&
    candidate.beforeValues[candidate.index] !== candidate.nextValues[candidate.index] &&
    (candidate.type === 'numeric' ? Number.isFinite(candidate.before?.value) && Number.isFinite(candidate.after?.value) && ['increase', 'decrease', 'same'].includes(candidate.effect) : typeof candidate.effect === 'boolean')
    ? candidate
    : null;
  return {
    round: Number.isInteger(saved.round) && saved.round >= 0 ? saved.round : history.length,
    correct: history.filter((x) => x.correct).length,
    history,
    pending,
    checked: saved.checked === true && Boolean(pending),
    selected: typeof saved.selected === 'string' ? saved.selected : '',
    reason: typeof saved.reason === 'string' ? saved.reason.slice(0, 500) : '',
  };
}

/** Mount the experiment beside an actual lesson model. Progress is passed in by the page's existing local save store. */
export function mountPredictionLab(root, { model, values, setValues, lang, saved, onSave }) {
  let progress = sanitize(saved);
  let task = progress.pending;
  let checked = progress.checked;
  const language = () => lang?.() === 'es' ? 'es' : 'en';
  const persist = () => onSave?.({ ...progress, pending: task });
  const generate = () => {
    task = buildWhatIf(model, values(), progress.round);
    progress.round += 1;
    progress.selected = '';
    progress.reason = '';
    progress.checked = false;
    checked = false;
    persist();
    render();
  };
  const messageHtml = () => {
    if (!checked || !task) return '';
    const isEs = language() === 'es';
    const correct = task.type === 'inequality' ? progress.selected === (task.effect ? 'yes' : 'no') : progress.selected === task.effect;
    const before = task.type === 'inequality' ? (task.before.pass ? (isEs ? 'sí satisface' : 'satisfied') : (isEs ? 'no satisface' : 'did not satisfy')) : format(task.before.value, language());
    const after = task.type === 'inequality' ? (task.after.pass ? (isEs ? 'sí satisface' : 'satisfied') : (isEs ? 'no satisface' : 'did not satisfy')) : format(task.after.value, language());
    const result = correct
      ? (isEs ? '¡Tu predicción fue correcta!' : 'Your prediction was right!')
      : (isEs ? 'Buen experimento. La predicción no coincidió esta vez; usa el modelo para revisar tu idea.' : 'Good experiment. The prediction did not match this time; use the model to revise your idea.');
    const change = task.type === 'inequality'
      ? (isEs ? `El valor de prueba ${before} antes y ${after} después.` : `The test value ${before} before and ${after} after the change.`)
      : changeSentence(before, after, task.effect, isEs);
    return `<div class="ms-predict__feedback ${correct ? 'is-correct' : 'is-rethink'}" data-predict-feedback><strong>${esc(result)}</strong><span>${esc(change)}</span><span>${esc(predictedSentence(task.type, progress.selected, isEs))}</span>${task.type === 'numeric' ? `<code>${esc(task.after.equation)}</code>` : ''}</div>`;
  };
  function render() {
    if (!task) { root.innerHTML = `<p class="ms-muted">${bi('This model needs one more setup before it can make a new experiment.', 'Este modelo necesita otro ajuste antes de crear un experimento.')}</p>`; return; }
    const isEs = language() === 'es';
    const list = choices(task);
    const prompt = copy(task, language());
    const from = format(task.beforeValues[task.index], language());
    const to = format(task.nextValues[task.index], language());
    const total = progress.history.length;
    const score = isEs ? `Predicciones correctas: ${progress.correct} de ${total}` : `Predictions right: ${progress.correct} of ${total}`;
    const directions = task.type === 'inequality' ? ['yes', 'no'] : EFFECTS;
    const selected = directions.includes(progress.selected) ? progress.selected : '';
    root.innerHTML = `<section class="ms-predict" aria-labelledby="ms-predict-title">
      <header class="ms-predict__head"><div><p class="ms-predict__eyebrow">${bi('Predict · test · explain', 'Predice · prueba · explica')}</p><h3 id="ms-predict-title">${bi('What will change?', '¿Qué cambiará?')}</h3></div><span class="ms-predict__count" aria-live="polite">${esc(score)}</span></header>
      <p class="ms-predict__prompt" data-predict-prompt tabindex="-1">${bi(prompt, prompt)}</p>
      <p class="ms-predict__move">${isEs ? `Un cambio: ${esc(task.fieldEs)} de ${from} a ${to}.` : `One change: ${esc(task.field)} from ${from} to ${to}.`}</p>
      <fieldset class="ms-predict__choices"${checked ? ' disabled' : ''}><legend>${bi('Make your prediction before testing.', 'Haz tu predicción antes de probar.')}</legend>${list.map(([value, en, es]) => `<label><input type="radio" name="ms-predict-choice" value="${esc(value)}"${selected === value ? ' checked' : ''}><span>${bi(en, es)}</span></label>`).join('')}</fieldset>
      <div class="ms-predict__actions"><button type="button" class="ms-btn" data-predict-test${!selected || checked ? ' disabled' : ''}>${bi('Change it and check', 'Cámbialo y comprueba')}</button>${checked ? `<button type="button" class="ms-btn ms-btn--quiet" data-predict-next>${bi('Try another change', 'Prueba otro cambio')}</button>` : ''}</div>
      <div class="ms-predict__live" role="status" aria-live="polite">${messageHtml()}</div>
      ${checked ? `<label class="ms-predict__reason" for="ms-predict-reason">${bi('Explain what the model showed. (You can write or say it.)', 'Explica lo que mostró el modelo. (Puedes escribirlo o decirlo.)')}</label><textarea id="ms-predict-reason" data-predict-reason rows="2" placeholder="${isEs ? 'Predije que… porque…' : 'I predicted… because…'}">${esc(progress.reason)}</textarea>` : ''}
      <p class="ms-predict__reminder">${bi('This is for exploring ideas. It is not a timed or graded question.', 'Esto es para explorar ideas. No es una pregunta cronometrada ni calificada.')}</p>
    </section>`;
  }
  const changeHandler = (event) => {
    const radio = event.target.closest('[name="ms-predict-choice"]');
    if (!radio) return;
    progress.selected = radio.value;
    persist();
    render();
    root.querySelector(`[name="ms-predict-choice"][value="${CSS.escape(radio.value)}"]`)?.focus();
  };
  const inputHandler = (event) => {
    if (event.target.matches('[data-predict-reason]')) { progress.reason = event.target.value.slice(0, 500); persist(); }
  };
  const clickHandler = (event) => {
    const button = event.target.closest('[data-predict-test], [data-predict-next]');
    if (!button) return;
    if (button.hasAttribute('data-predict-next')) { generate(); root.querySelector('[data-predict-prompt]')?.focus(); return; }
    if (!progress.selected || checked) return;
    setValues(task.nextValues);
    const correct = task.type === 'inequality' ? progress.selected === (task.effect ? 'yes' : 'no') : progress.selected === task.effect;
    progress.history = [...progress.history, { correct, effect: task.effect, field: task.field, from: task.beforeValues[task.index], to: task.nextValues[task.index] }].slice(-40);
    progress.correct = progress.history.filter((x) => x.correct).length;
    progress.checked = true;
    checked = true;
    persist();
    render();
    root.querySelector('[data-predict-next]')?.focus();
  };
  root.addEventListener('change', changeHandler);
  root.addEventListener('input', inputHandler);
  root.addEventListener('click', clickHandler);
  if (task) {
    setValues(checked ? task.nextValues : task.beforeValues);
  } else generate();
  if (task) render();
  return {
    setLang: render,
    reset: () => { progress = sanitize(null); task = null; checked = false; generate(); },
    destroy() {
      root.removeEventListener('change', changeHandler);
      root.removeEventListener('input', inputHandler);
      root.removeEventListener('click', clickHandler);
    },
  };
}
