/* Shared optional exploration. State is scoped to a mount and never writes assignment evidence. */
(() => {
  "use strict";

  const tr = (lang, en, es) => (lang === "es" ? es : en);
  const format = (lang, value, digits = 2) =>
    new Intl.NumberFormat(lang === "es" ? "es-ES" : "en-US", {
      maximumFractionDigits: digits,
    }).format(value);
  const money = (lang, value, digits) => "$" + format(lang, value, digits);
  const near = (left, right) => Math.abs(left - right) < 1e-9;
  let nextId = 0;

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function button(text, action, type = "button") {
    const element = node("button", text, "curiosity-button");
    element.type = type;
    if (action) element.addEventListener("click", action);
    return element;
  }

  function focusHeading(heading) {
    heading.tabIndex = -1;
    heading.focus();
  }

  function table(headers, rows) {
    const surface = node("table", null, "curiosity-table");
    const heading = surface.createTHead().insertRow();
    headers.forEach((text) => {
      const cell = node("th", text);
      cell.scope = "col";
      heading.append(cell);
    });
    const body = surface.createTBody();
    rows.forEach((values) => {
      const row = body.insertRow();
      values.forEach((text, index) => {
        const cell = node(index === 0 ? "th" : "td", text);
        if (index === 0) cell.scope = "row";
        row.append(cell);
      });
    });
    return surface;
  }

  function tileDiagram([groups, units, variable], lang, withTotals) {
    const list = node("ol", null, "curiosity-tile-groups");
    list.setAttribute("aria-label", tr(lang, "Equal groups of tiles", "Grupos iguales de fichas"));
    for (let group = 0; group < groups; group++) {
      const row = node("li");
      const tiles = node("span", null, "curiosity-tiles");
      tiles.setAttribute("aria-hidden", "true");
      tiles.append(node("span", variable, "curiosity-variable"));
      for (let unit = 0; unit < units; unit++) tiles.append(node("span", "1", "curiosity-unit"));
      row.append(
        node("span", `${tr(lang, "Group", "Grupo")} ${group + 1}: ${variable} + ${units}`),
        tiles,
      );
      list.append(row);
    }
    if (withTotals) {
      const line = node(
        "p",
        `${groups}(${variable} + ${units}) = ${groups}${variable} + ${groups * units}`,
      );
      return [list, line];
    }
    return [list];
  }

  const modelValues = {
    "unit-rate": ([[priceA, countA], [priceB, countB]]) => ({
      rateA: priceA / countA,
      rateB: priceB / countB,
      reverseA: countA / priceA,
      reverseB: countB / priceB,
    }),
    discount: ([[priceA, percentA], [priceB, percentB]]) => {
      const saveA = (priceA * percentA) / 100;
      const saveB = (priceB * percentB) / 100;
      return {
        saveA,
        saveB,
        finalA: (priceA * (100 - percentA)) / 100,
        finalB: (priceB * (100 - percentB)) / 100,
      };
    },
    "tile-groups": ([groups, units]) => ({ variableTiles: groups, unitTiles: groups * units }),
  };

  function describe(record, amount, lang = "en") {
    const bounded =
      Number.isInteger(amount) && amount >= record.param.min && amount <= record.param.max;
    const value = bounded ? amount : record.param.initial;
    const model = record.model;
    const operands = record.operands;
    if (model === "unit-rate") {
      const [[aPrice, aQty], [bPrice]] = operands;
      const aRate = aPrice / aQty;
      const bRate = bPrice / value;
      const rate = (price, count) => {
        const result = price / count;
        return (result === Math.round(result * 1000) / 1000 ? "" : "≈ ") + money(lang, result, 3);
      };
      const aDisplay = rate(aPrice, aQty);
      const bDisplay = rate(bPrice, value);
      return {
        text: tr(
          lang,
          `For one item: Pack A ${aDisplay}, Pack B ${bDisplay}.`,
          `Por un artículo: paquete A ${aDisplay}, paquete B ${bDisplay}.`,
        ),
        value: bRate,
        headers: [
          tr(lang, "Items", "Artículos"),
          tr(lang, "Pack A · cost", "Paquete A · costo"),
          tr(lang, "Pack B · cost", "Paquete B · costo"),
        ],
        rows: [
          [`1 · ${tr(lang, "unit rate", "tasa unitaria")}`, aDisplay, bDisplay],
          [String(aQty), money(lang, aPrice), rate(bPrice * aQty, value)],
          ...(value === aQty
            ? []
            : [[String(value), rate(aPrice * value, aQty), money(lang, bPrice)]]),
        ],
        better: near(aRate, bRate) ? null : aRate < bRate ? "A" : "B",
      };
    }
    if (model === "discount") {
      const [[, aPercent], [bPrice, bPercent]] = operands;
      const { saveA, saveB, finalA, finalB } = modelValues.discount([
        [value, aPercent],
        [bPrice, bPercent],
      ]);
      return {
        text: tr(
          lang,
          `A saves ${money(lang, saveA)} and costs ${money(lang, finalA)}. B saves ${money(lang, saveB)} and costs ${money(lang, finalB)}.`,
          `Con A ahorras ${money(lang, saveA)} y pagas ${money(lang, finalA)}. Con B ahorras ${money(lang, saveB)} y pagas ${money(lang, finalB)}.`,
        ),
        value: saveA,
        headers: [
          tr(lang, "Deal", "Oferta"),
          tr(lang, "Original", "Original"),
          tr(lang, "Saved", "Ahorro"),
          tr(lang, "You pay", "Pagas"),
        ],
        rows: [
          [`A · ${aPercent}%`, money(lang, value), money(lang, saveA), money(lang, finalA)],
          [`B · ${bPercent}%`, money(lang, bPrice), money(lang, saveB), money(lang, finalB)],
        ],
      };
    }
    const [groups, units, variable] = operands;
    const total = groups * (value + units);
    const partial = groups * value + units;
    return {
      text: tr(
        lang,
        `At ${variable} = ${value}, both equivalent expressions give ${total}. ${groups}${variable} + ${units} gives ${partial}.`,
        `Con ${variable} = ${value}, ambas expresiones equivalentes dan ${total}. ${groups}${variable} + ${units} da ${partial}.`,
      ),
      value: total,
      headers: [tr(lang, "Expression", "Expresión"), tr(lang, "Value", "Valor")],
      rows: [
        [`${groups}(${variable} + ${units})`, `${groups} × (${value} + ${units}) = ${total}`],
        [
          `${groups}${variable} + ${groups * units}`,
          `${groups} × ${value} + ${groups * units} = ${total}`,
        ],
        [`${groups}${variable} + ${units}`, `${groups} × ${value} + ${units} = ${partial}`],
      ],
    };
  }

  function mountModel(root, record, amount, lang = "en") {
    const result = describe(record, amount, lang);
    const lead = node("p", result.text, "curiosity-result");
    const visual = record.model === "tile-groups" ? tileDiagram(record.operands, lang, true) : [];
    root.classList.add("curiosity-model");
    root.lang = lang;
    root.replaceChildren(lead, ...visual, table(result.headers, result.rows));
    return result;
  }

  // Accept the same decimal, fraction and mixed-number values as the classroom engine.
  // Translated decimal commas are accepted for this money-only, bounded check.
  function readNumber(input, lang) {
    let text = input
      .trim()
      .replace(/[−–]/g, "-")
      .replace(/÷/g, "/")
      .replace(/^\$\s*/, "");
    if (lang === "es") text = text.replace(/(\d),(?=\d)/g, "$1.");
    const mixed = /^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(text);
    if (mixed)
      return Number(mixed[4]) === 0
        ? NaN
        : (mixed[1] === "-" ? -1 : 1) * (Number(mixed[2]) + Number(mixed[3]) / Number(mixed[4]));
    const fraction = /^(-?(?:\d+(?:\.\d+)?|\.\d+))\s*\/\s*(-?(?:\d+(?:\.\d+)?|\.\d+))$/.exec(text);
    if (fraction)
      return Number(fraction[2]) === 0 ? NaN : Number(fraction[1]) / Number(fraction[2]);
    return /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) ? Number(text) : NaN;
  }

  function evaluate(model, item, responses, lang) {
    const values = modelValues[model](item.operands);
    return item.questions.map((question, index) => {
      const response = responses[index];
      if (question.kind === "choice") {
        const selected = Number(response);
        const valid =
          typeof response === "string" && response !== "" && !!question.choices[selected];
        return {
          valid,
          correct: valid && selected === question.expected,
          misconception: valid ? question.choices[selected].misconception : null,
        };
      }
      const number = readNumber(response || "", lang);
      const expected = values[question.value];
      const correct = near(number, expected);
      const misconception =
        !correct && question.mistakeFrom && near(number, values[question.mistakeFrom])
          ? question.misconception
          : null;
      return { valid: Number.isFinite(number), correct, misconception, expected };
    });
  }

  function questionField(question, lang) {
    const name = `curiosity-answer-${++nextId}`;
    if (question.kind === "choice") {
      const field = node("fieldset", null, "curiosity-question");
      field.append(node("legend", question.label[lang]));
      const inputs = question.choices.map((choice, index) => {
        const input = node("input");
        input.type = "radio";
        input.name = name;
        input.value = String(index);
        const label = node("label", null, "curiosity-choice");
        label.append(input, node("span", choice.label[lang]));
        field.append(label);
        return input;
      });
      return { field, inputs, read: () => inputs.find((input) => input.checked)?.value ?? "" };
    }
    const field = node("label", null, "curiosity-question curiosity-numeric");
    const input = node("input");
    input.type = "text";
    input.name = name;
    input.maxLength = 36;
    input.autocomplete = "off";
    field.append(node("span", question.label[lang]), input);
    return { field, inputs: [input], read: () => input.value };
  }

  function addHint(root, record, mistake, lang) {
    const hint = mistake && record.misconceptions[mistake];
    root.append(
      node(
        "p",
        hint?.notice[lang] ||
          tr(
            lang,
            "Which quantity is the question asking you to find?",
            "¿Qué cantidad te pide hallar la pregunta?",
          ),
      ),
    );
    root.append(
      node(
        "p",
        hint?.hint[lang] ||
          tr(
            lang,
            "Label each quantity and check what each number represents.",
            "Nombra cada cantidad y comprueba qué representa cada número.",
          ),
      ),
    );
  }

  function showWorked(root, record, item, grades, lang) {
    if (record.model === "tile-groups") {
      root.append(...tileDiagram(item.operands, lang, true));
      return;
    }
    const resultRows = item.questions.flatMap((question, index) => {
      if (question.kind === "choice")
        return [[question.label[lang], question.choices[question.expected].label[lang]]];
      return [[question.label[lang], money(lang, grades[index].expected)]];
    });
    const operands = item.operands.map(([price, number]) => {
      if (record.model === "unit-rate") {
        return `${money(lang, price)} ÷ ${number} = ${money(lang, price / number, 3)}`;
      }
      const savings = (price * number) / 100;
      return `${money(lang, price)} × ${number}% = ${money(lang, savings)}. ${money(lang, price)} − ${money(lang, savings)} = ${money(lang, (price * (100 - number)) / 100)}.`;
    });
    root.append(
      ...operands.map((equation, index) => node("p", `${index === 0 ? "A" : "B"} · ${equation}`)),
      table([tr(lang, "Quantity", "Cantidad"), tr(lang, "Check", "Comprobación")], resultRows),
    );
  }

  function mountTransfer(root, record, options = {}) {
    const lang = options.lang === "es" ? "es" : "en";
    const context = options.context === "household" ? "household" : "example";
    const prior = Object.hasOwn(record.misconceptions, options.initialMisconception)
      ? options.initialMisconception
      : null;
    let terminal = false;
    let mistake = prior;
    const complete = (outcome) => {
      if (terminal) return;
      terminal = true;
      options.onComplete?.({
        outcome,
        misconception: mistake,
        context,
        explored: options.explored !== false,
      });
    };
    const commit = (stage, title, message) => {
      const heading = node("h3", title);
      root.replaceChildren(heading, node("p", message));
      if (stage) focusHeading(heading);
      return heading;
    };

    function render(item, recovering, moveFocus) {
      const heading = commit(
        moveFocus,
        recovering
          ? tr(lang, "Try one different example", "Prueba otro ejemplo")
          : tr(lang, "Try a fresh example", "Prueba un ejemplo nuevo"),
        item.prompt[lang],
      );
      const form = node("form", null, "curiosity-form");
      form.noValidate = true;
      const fields = item.questions.map((question) => questionField(question, lang));
      if (record.model === "tile-groups") form.append(...tileDiagram(item.operands, lang, false));
      form.append(...fields.map(({ field }) => field));
      const status = node("p", "", "curiosity-status");
      status.setAttribute("role", "status");
      status.id = `curiosity-message-${++nextId}`;
      fields.forEach(({ inputs }) =>
        inputs.forEach((input) => {
          input.setAttribute("aria-describedby", status.id);
          input.addEventListener("input", () => {
            input.removeAttribute("aria-invalid");
            if (!form.querySelector('[aria-invalid="true"]')) status.textContent = "";
          });
        }),
      );
      const actions = node("div", null, "curiosity-actions");
      actions.append(
        button(tr(lang, "Check this example", "Comprueba este ejemplo"), null, "submit"),
        button(tr(lang, "Skip this check", "Omite esta comprobación"), () => {
          commit(
            true,
            tr(lang, "Check skipped", "Comprobación omitida"),
            tr(
              lang,
              "You can still use the model to talk about your thinking.",
              "Aún puedes usar el modelo para explicar cómo pensaste.",
            ),
          );
          complete("skipped");
        }),
      );
      form.append(status, actions);
      root.append(form);
      let submitted = false;
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (submitted || terminal) return;
        const grades = evaluate(
          record.model,
          item,
          fields.map((field) => field.read()),
          lang,
        );
        const missing = grades.findIndex((grade) => !grade.valid);
        if (missing !== -1) {
          status.textContent = tr(
            lang,
            "Choose an answer or enter a number for each question. Fractions and decimals work.",
            "Elige una respuesta o escribe un número para cada pregunta. Puedes usar fracciones o decimales.",
          );
          fields[missing].inputs[0].setAttribute("aria-invalid", "true");
          fields[missing].inputs[0].focus();
          return;
        }
        submitted = true;
        if (!recovering) options.onAttempt?.();
        const wrong = grades.filter((grade) => !grade.correct);
        if (wrong.length === 0) {
          commit(
            true,
            tr(lang, "Your check matches", "Tu comprobación coincide"),
            tr(
              lang,
              "Try explaining how the model supports your answer.",
              "Explica cómo el modelo apoya tu respuesta.",
            ),
          );
          complete(recovering || prior || options.previouslyChecked ? "repaired" : "independent");
          return;
        }
        // Give a named diagnosis only when every incorrect response supports that same authored pattern.
        const observed = wrong[0].misconception;
        mistake =
          observed && wrong.every((grade) => grade.misconception === observed) ? observed : null;
        commit(
          true,
          tr(lang, "Take another look", "Mira otra vez"),
          tr(
            lang,
            "Compare your reasoning with this check.",
            "Compara tu razonamiento con esta comprobación.",
          ),
        );
        addHint(root, record, mistake, lang);
        showWorked(root, record, item, grades, lang);
        if (recovering || options.allowRecovery === false) {
          complete("skipped");
        } else {
          const actions = node("div", null, "curiosity-actions");
          actions.append(
            button(tr(lang, "Try with different numbers", "Prueba con otros números"), () =>
              render(record.recovery, true, true),
            ),
            button(tr(lang, "Finish here", "Termina aquí"), () => {
              commit(
                true,
                tr(lang, "Check finished", "Comprobación terminada"),
                tr(
                  lang,
                  "Keep the comparison in mind for your next problem.",
                  "Ten en cuenta la comparación para el próximo problema.",
                ),
              );
              complete("skipped");
            }),
          );
          root.append(actions);
        }
      });
      if (!moveFocus) return heading;
    }

    root.lang = lang;
    root.classList.add("curiosity-transfer");
    render(record.transfer, false, false);
    return {
      destroy: () => {
        terminal = true;
        root.replaceChildren();
      },
    };
  }

  function mount(root, record, options = {}) {
    const lang = options.lang === "es" ? "es" : "en";
    const context = options.context === "household" ? "household" : "example";
    const { param } = record;
    const titles = tr(lang, ["Predict", "Test and explain"], ["Predice", "Prueba y explica"]);
    const heading = node("h3", titles[0]);
    const step = node("div");
    const exit = button(tr(lang, "Back to practice", "Volver a la práctica"), () =>
      options.onExit?.(),
    );
    const reset = button(tr(lang, "Start exploration again", "Volver a explorar"), () =>
      predict(true),
    );
    const controls = node("div", null, "curiosity-actions");
    controls.append(exit, reset);
    root.classList.add("curiosity-panel");
    root.lang = lang;
    root.replaceChildren(node("h2", record.title[lang]), heading, step, controls);
    let transfer = null;
    let previouslyChecked = options.previouslyChecked === true;
    const optionalReview = Object.hasOwn(record.misconceptions, options.initialMisconception)
      ? options.initialMisconception
      : null;

    function predict(moveFocus) {
      transfer?.destroy();
      transfer = null;
      heading.hidden = false;
      heading.textContent = titles[0];
      const field = questionField(record.predict, lang);
      const status = node("p", "", "curiosity-status");
      status.setAttribute("role", "status");
      const form = node("form", null, "curiosity-form");
      form.append(
        field.field,
        status,
        button(tr(lang, "Test my prediction", "Prueba mi predicción"), null, "submit"),
      );
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const picked = field.read();
        if (picked === "") {
          status.textContent = tr(
            lang,
            "Choose a prediction first.",
            "Elige primero una predicción.",
          );
          field.inputs[0].focus();
          return;
        }
        test(record.predict.choices[Number(picked)].misconception);
      });
      const intro = node("p", record.intro[lang]);
      step.replaceChildren(
        ...(context === "household" ? [node("p", record.household[lang])] : []),
        intro,
        form,
      );
      if (moveFocus) focusHeading(heading);
    }

    function test(predictionMistake) {
      heading.textContent = titles[1];
      const label = node("label", null, "curiosity-question curiosity-numeric");
      const input = node("input");
      input.type = "number";
      input.min = String(param.min);
      input.max = String(param.max);
      input.step = "1";
      input.value = String(param.initial);
      label.append(node("span", param.label[lang]), input);
      const result = node("div");
      result.setAttribute("role", "status");
      const status = node("p", "", "curiosity-status");
      status.setAttribute("role", "status");
      status.id = `curiosity-message-${++nextId}`;
      input.setAttribute("aria-describedby", status.id);
      const model = node("div");
      const update = () => {
        input.removeAttribute("aria-invalid");
        status.textContent = "";
        if (!input.validity.valid || input.value === "") return;
        const state = mountModel(model, record, input.valueAsNumber, lang);
        result.textContent = state.text;
      };
      const ensureValue = () => {
        if (input.validity.valid && input.value !== "") return true;
        input.setAttribute("aria-invalid", "true");
        status.textContent = tr(
          lang,
          `Enter a whole number from ${param.min} to ${param.max}.`,
          `Escribe un número entero del ${param.min} al ${param.max}.`,
        );
        return false;
      };
      input.addEventListener("input", update);
      input.addEventListener("change", ensureValue);
      const actions = node("div", null, "curiosity-actions");
      actions.append(
        button(tr(lang, "Reset the number", "Restablecer el número"), () => {
          input.value = String(param.initial);
          update();
          input.focus();
        }),
        button(tr(lang, "Try a fresh example", "Prueba un ejemplo nuevo"), () => {
          if (!ensureValue()) {
            input.focus();
            return;
          }
          heading.hidden = true;
          transfer = mountTransfer(step, record, {
            ...options,
            lang,
            context,
            previouslyChecked,
            initialMisconception: optionalReview || predictionMistake,
            onAttempt() {
              previouslyChecked = true;
              options.onAttempt?.();
            },
          });
          focusHeading(step.querySelector("h3"));
        }),
      );
      step.replaceChildren(label, status, result, model, node("p", record.explain[lang]), actions);
      // The visible result is already rendered with the table. Keep this announcement visually hidden.
      result.className = "curiosity-live";
      if (optionalReview || predictionMistake) {
        const feedback = node("div", null, "curiosity-notice");
        addHint(feedback, record, optionalReview || predictionMistake, lang);
        step.prepend(feedback);
      }
      update();
      focusHeading(heading);
    }

    predict(false);
    return {
      destroy: () => {
        transfer?.destroy();
        root.replaceChildren();
      },
    };
  }

  globalThis.StudioCuriosity = Object.freeze({
    describe,
    mount,
    mountModel,
    mountTransfer,
    evaluate,
    modelValues,
  });
})();
