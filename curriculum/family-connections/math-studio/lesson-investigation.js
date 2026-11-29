import { familyLesson, familyWorlds } from "./lesson-context.js";

const copy = {
  en: {
    chooseTitle: "Choose how to explore",
    chooseLead: "Try it with someone, or think it through on your own. Use whichever language helps you explain.",
    worldPrompt: "Ways to explore",
    useExample: "Try the numbers in the example. You can talk, sketch, or point to the model.",
    back: "Back to Family Practice",
    predictTitle: "Predict, then test one change",
    predictLead: "Make a prediction about the starting numbers. Then change one number and compare.",
    baseline: "Starting numbers",
    current: "Your test",
    amount: "Type a value",
    amountHint: (min, max) => `Enter a whole number from ${min} to ${max}.`,
    resetAmount: "Reset the number",
    tested: "Your prediction matches the starting comparison.",
    someoneSaid: "One prediction was",
    recheck: "Look at the starting numbers in the model. How does the comparison change your prediction?",
    checkTitle: "Try it in a new situation",
    checkLead: "Try the fresh example together or on your own. Talk about how the same strategy applies.",
    recapTitle: "Family conversation recap",
    makeRecap: "Show our recap",
    explored: "What we explored",
    strategy: "A strategy from the model",
    strategyTry: "A strategy to try",
    familyAsk: "Ask each other",
    offscreen: "Try it away from the screen",
    print: "Print recap",
    copy: "Copy recap",
    copied: "Recap copied.",
    copyFail: "Copy is unavailable here. You can print the recap.",
  },
  es: {
    chooseTitle: "Elijan cómo explorar",
    chooseLead: "Pruébenlo con alguien o piénsalo por tu cuenta. Usen el idioma que les ayude a explicar.",
    worldPrompt: "Formas de explorar",
    useExample: "Prueben los números del ejemplo. Pueden conversar, dibujar o señalar en el modelo.",
    back: "Volver a la Práctica Familiar",
    predictTitle: "Predigan y prueben un cambio",
    predictLead: "Hagan una predicción con los números iniciales. Después cambien un número y comparen.",
    baseline: "Números iniciales",
    current: "Su prueba",
    amount: "Escriban un valor",
    amountHint: (min, max) => `Escriban un número entero del ${min} al ${max}.`,
    resetAmount: "Restablecer el número",
    tested: "Su predicción coincide con la comparación inicial.",
    someoneSaid: "Una predicción fue",
    recheck: "Miren los números iniciales en el modelo. ¿Cómo cambia la comparación su predicción?",
    checkTitle: "Pruébenlo en una situación nueva",
    checkLead: "Prueben el nuevo ejemplo en compañía o por su cuenta. Conversen sobre cómo usar la misma estrategia.",
    recapTitle: "Resumen para conversar en familia",
    makeRecap: "Mostrar nuestro resumen",
    explored: "Qué exploramos",
    strategy: "Una estrategia del modelo",
    strategyTry: "Una estrategia para probar",
    familyAsk: "Pregúntense",
    offscreen: "Pruébenlo sin pantalla",
    print: "Imprimir el resumen",
    copy: "Copiar el resumen",
    copied: "Se copió el resumen.",
    copyFail: "Aquí no se puede copiar. Pueden imprimir el resumen.",
  },
};

const strategies = {
  "unit-rate": {
    en: "Divide each pack's price by its own item count. Compare dollars per item in the one-item rows.",
    es: "Dividan el precio de cada paquete entre su propia cantidad de artículos. Comparen los dólares por artículo en las filas de un artículo.",
  },
  discount: {
    en: "Apply each percent to its own original price to find the savings. Subtract the savings to find what you pay.",
    es: "Apliquen cada porcentaje a su propio precio original para hallar el ahorro. Réstenlo para hallar cuánto pagan.",
  },
  "tile-groups": {
    en: "Count the variable tiles and the loose tiles across every group. The grouping shows why the expressions agree for any value of the variable.",
    es: "Cuenten las fichas de variable y las fichas sueltas de todos los grupos. Los grupos muestran por qué las expresiones coinciden para cualquier valor de la variable.",
  },
};

const element = (id) => document.getElementById(id);

export async function loadInvestigation(params, model) {
  const lessonId = params.get("lesson");
  if (!model || !/^[1-9][0-9]*-[1-9][0-9]*(?:-part2)?$/.test(lessonId ?? "")) return null;
  try {
    const response = await fetch("/data/practice-studio/curiosity.json");
    if (!response.ok) return null;
    const manifest = await response.json();
    const lesson = manifest.schemaVersion === 1 ? familyLesson(manifest, lessonId) : null;
    return lesson && investigation(lesson, model, params.get("world"));
  } catch {
    return null;
  }
}

function investigation(lesson, model, requestedWorld) {
  const { record } = lesson;
  const world = Object.hasOwn(familyWorlds, requestedWorld) ? requestedWorld : "example";
  const key = (name) => `ewl-family-investigation-v1:${lesson.canonical}:${name}`;
  const valid = (value) =>
    Number.isInteger(value) && value >= record.param.min && value <= record.param.max;
  const exampleChoice = record.predict.choices.find((choice) => choice.misconception);
  const example = record.misconceptions[exampleChoice.misconception];

  function stateFor(name) {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key(name)) ?? "null");
    } catch { /* The investigation still works for this visit. */ }
    const amount = valid(saved?.amount) ? saved.amount : record.param.initial;
    const prediction = record.predict.choices.some((_, i) => String(i) === saved?.prediction)
      ? saved.prediction : "";
    return {
      amount,
      baseline: record.param.initial,
      prediction,
      tested: Boolean(prediction && saved?.tested === true && valid(saved.amount)),
    };
  }

  function save(state) {
    const { amount, prediction, tested } = state;
    try {
      localStorage.setItem(key(state.world), JSON.stringify({ amount, prediction, tested }));
    } catch { /* The investigation still works for this visit. */ }
  }

  function reset() {
    for (const name of Object.keys(familyWorlds)) {
      try { localStorage.removeItem(key(name)); } catch { /* Optional storage. */ }
    }
  }

  const langFor = (lang) => lang === "es" ? "es" : "en";
  const strings = (lang) => copy[langFor(lang)];
  const pick = (pair, lang) => pair[langFor(lang)];
  const pair = (text) => [text.en, text.es];
  const describe = (amount, lang) => model.describe(record, amount, lang);
  const strategy = (lang) => pick(strategies[record.model], lang);

  function entries(state) {
    const { lang, tested, amount } = state;
    const t = strings(lang);
    const details = tested
      ? `${pick(record.param.label, lang)}: ${record.param.initial} → ${amount}. ${strategy(lang)}`
      : strategy(lang);
    return [
      [t.explored, pick(record.title, lang)],
      [tested ? t.strategy : t.strategyTry, details],
      [t.familyAsk, pick(record.caregiver, lang)],
      [t.offscreen, pick(record.offscreen, lang)],
    ];
  }

  function renderRecap(state) {
    const recap = element("family-recap");
    const t = strings(state.lang);
    element("family-recap-title").textContent = t.recapTitle;
    element("family-recap-copy").textContent = t.copy;
    element("family-recap-print").textContent = t.print;
    element("family-recap-list").replaceChildren(...entries(state).flatMap(([label, value]) => {
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value;
      return [term, description];
    }));
    element("family-recap-copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText([
          t.recapTitle, ...entries(state).map(([label, value]) => `${label}\n${value}`),
        ].join("\n\n"));
        element("family-recap-status").textContent = t.copied;
      } catch {
        element("family-recap-status").textContent = t.copyFail;
      }
    };
    element("family-recap-print").onclick = () => {
      document.body.dataset.printFamilyRecap = "";
      window.addEventListener("afterprint", () => { delete document.body.dataset.printFamilyRecap; }, { once: true });
      window.print();
    };
    return recap;
  }

  function hookRecap(state) {
    const t = strings(state.lang);
    const button = element("make-family-recap");
    button.hidden = false;
    button.textContent = t.makeRecap;
    if (!element("family-recap").hidden) renderRecap(state);
    button.onclick = () => {
      const recap = renderRecap(state);
      recap.hidden = false;
      element("family-recap-title").focus();
    };
  }

  /** These controls populate the existing Studio sections; the legacy worlds use their original controls. */
  function render(state) {
    const { lang } = state;
    const t = strings(lang);
    document.querySelector('[data-i="chooseTitle"]').textContent = t.chooseTitle;
    document.querySelector('[data-i="chooseLead"]').textContent = t.chooseLead;
    document.querySelector('[data-i="predictTitle"]').textContent = t.predictTitle;
    document.querySelector('[data-i="predictLead"]').textContent = t.predictLead;
    element("worlds").setAttribute("aria-label", t.worldPrompt);
    element("family-world-detail").textContent = state.world === "household"
      ? pick(record.household, lang) : t.useExample;
    element("family-world-detail").hidden = false;
    element("family-return").href = `/lessons/${lesson.id}/homework.html?lang=${lang}`;
    element("family-return").textContent = t.back;
    element("family-return").hidden = false;
    element("family-amount-value").hidden = false;
    element("family-amount-label").textContent = t.amount;
    element("family-reset-amount").textContent = t.resetAmount;
    element("family-reset-amount").hidden = false;
    element("family-amount-error").textContent = "";
    const amount = element("family-amount");
    amount.min = record.param.min;
    amount.max = record.param.max;
    amount.value = state.amount;
    amount.removeAttribute("aria-invalid");
    element("family-amount-help").textContent = t.amountHint(record.param.min, record.param.max);
    element("story").textContent = pick(record.intro, lang);
    element("amount-label").textContent = pick(record.param.label, lang);
    element("prediction-label").textContent = pick(record.predict.label, lang);
    element("prediction-options").replaceChildren(...record.predict.choices.map((choice, index) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      const value = String(index);
      input.type = "radio";
      input.name = "prediction";
      input.value = value;
      input.checked = state.prediction === value;
      label.append(input, pick(choice.label, lang));
      return label;
    }));
    element("prompt").hidden = true;
    element("prompt-text").textContent = pick(record.caregiver, lang);
    element("family-reasoning").textContent = pick(record.explain, lang);
    element("family-reasoning").hidden = false;
    hookRecap(state);
  }

  let transferLang;
  let transferWorld;
  function renderTest(state) {
    const { lang, amount } = state;
    const t = strings(lang);
    const hasChange = amount !== record.param.initial;
    element("graphic").hidden = true;
    element("equation").hidden = true;
    element("reason").textContent = pick(record.explain, lang);

    const baseline = element("family-model-before");
    baseline.hidden = !hasChange;
    if (hasChange) {
      element("family-before-label").textContent = t.baseline;
      model.mountModel(element("family-before-model"), record, record.param.initial, lang);
    }
    element("family-current-label").textContent = hasChange ? t.current : t.baseline;
    const current = element("family-model-current");
    current.hidden = false;
    const result = model.mountModel(element("family-current-model"), record, amount, lang);
    element("family-observation").textContent = result.text;

    const selected = record.predict.choices[Number(state.prediction)];
    let feedback = Number(state.prediction) === record.predict.expected ? t.tested : t.recheck;
    const misconception = record.misconceptions[selected?.misconception];
    if (misconception) feedback += ` ${pick(misconception.notice, lang)} ${pick(misconception.hint, lang)}`;
    element("test-status").textContent = feedback;

    const transfer = element("family-transfer");
    transfer.hidden = false;
    element("family-check-title").textContent = t.checkTitle;
    element("family-check-lead").textContent = t.checkLead;
    if (transferLang !== lang || transferWorld !== state.world) {
      model.mountTransfer(element("family-transfer-task"), record, {
        lang,
        allowRecovery: false,
      });
      transferLang = lang;
      transferWorld = state.world;
    }
    if (!element("family-recap").hidden) hookRecap(state);
  }

  function resetTransfer() {
    element("family-transfer").hidden = true;
    element("family-transfer-task").replaceChildren();
    element("family-recap").hidden = true;
    element("family-recap-status").textContent = "";
    transferLang = null;
    transferWorld = null;
  }

  const worlds = Object.fromEntries(Object.entries(familyWorlds).map(([id, label]) => [id, {
    ...label,
    icon: id === "household" ? "🏠" : "✏️",
    ...record.param,
    unit: pair(record.param.label),
    story: pair(record.intro),
    reason: pair(strategies[record.model]),
    mistake: ["en", "es"].map((lang) =>
      `${strings(lang).someoneSaid}: “${pick(exampleChoice.label, lang)}”. ${pick(example.notice, lang)}`),
    fix: ["en", "es"].map((lang) =>
      `${pick(example.hint, lang)} ${describe(record.param.initial, lang).text} ${strategy(lang)}`),
  }]));

  return {
    world, worlds, stateFor, save, reset, valid, describe, strings, render, renderTest, resetTransfer,
    replayPrediction: (state) => pick(record.predict.choices[Number(state.prediction)].label, state.lang),
    replayTitle: (state) => pick(record.title, state.lang),
  };
}
