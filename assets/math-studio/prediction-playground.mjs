/* Model-backed, untimed experiment panel for the question bank in one lesson. */
import { bi } from './items.mjs';
import { mountPredictionLab } from './prediction-lab.mjs';

export async function mountPredictionPlayground({ root, lesson, modelSpec, state, lang, save }) {
  const choices = [
    ...(lesson.practice.regular || []).filter((item) => item.model).map((item, index) => ({ item, level: 'regular', index })),
    ...(lesson.practice.challenge || []).filter((item) => item.model).map((item, index) => ({ item, level: 'challenge', index })),
  ];
  if (!choices.length) return null;
  const select = root.querySelector('[data-prediction-question]');
  const modelHost = root.querySelector('[data-prediction-model]');
  const flow = root.querySelector('[data-prediction-flow]');
  const source = root.querySelector('[data-prediction-source]');
  const modelModule = await import('../../curriculum/learning-labs/shared/model.mjs');
  const model = { ...modelSpec, values: choices[0].item.model.values };
  const liveModel = modelModule.mountModel(modelHost, model, {
    initial: model.values,
    prefix: 'ms-prediction-model',
    think: false,
    lang,
  });
  let experiment = null;
  let currentKey = '';

  const current = () => {
    const [level, rawIndex] = (select.value || 'regular|0').split('|');
    const index = Number(rawIndex);
    return choices.find((x) => x.level === level && x.index === index) || choices[0];
  };
  const open = () => {
    const choice = current();
    const key = `${choice.level}:${choice.item.id}`;
    source.innerHTML = `<strong>${bi(choice.level === 'challenge' ? 'Advanced question' : 'Regular question', choice.level === 'challenge' ? 'Pregunta avanzada' : 'Pregunta regular')}:</strong> ${bi(choice.item.prompt, choice.item.promptEs || choice.item.prompt)}`;
    if (key === currentKey) return;
    experiment?.destroy();
    currentKey = key;
    liveModel.set(choice.item.model.values);
    const saved = state.practice.predictionLab?.[key] || null;
    experiment = mountPredictionLab(flow, {
      model,
      values: () => liveModel.values,
      setValues: (values) => liveModel.set(values),
      lang,
      saved,
      onSave: (record) => {
        state.practice.predictionLab ||= {};
        state.practice.predictionLab[key] = record;
        save();
      },
    });
  };
  select.addEventListener('change', open);
  open();
  return {
    setLang: () => experiment?.setLang(),
    destroy: () => { select.removeEventListener('change', open); experiment?.destroy(); },
  };
}
