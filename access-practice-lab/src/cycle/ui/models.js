// The interactive model of each lesson. Controls are buttons (no drag), state is kept in the lesson record, and a
// polite live line states what the picture shows.
import { announce, html } from "../../util.js";
import { addEvent } from "../store.js";
import { DISTANCES, TEMPERATURES, areaValues, fairness, trialTime } from "../sim.js";
import { plainText, t, target } from "./common.js";
import { areaModel, particleRoom, riverMap } from "./pictures.js";

const pressed = (on) => `${Boolean(on)}`;

// One initial state per model, used both to draw and to act: a screen that has only been drawn has saved nothing.
const isMap = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const oneOf = (v, options, fallback) => (Object.hasOwn(options, v) ? v : fallback);
// Stored settings reach SVG text and table lookups, and a restored backup can hold anything: each is checked.
const INIT = {
  "area-model": [
    "area",
    (m, old) => {
      const x = Number.isInteger(old.x) && old.x >= 1 && old.x <= 8 ? old.x : m.x;
      return { x, view: old.view === "totals" ? "totals" : "groups", seen: (Array.isArray(old.seen) ? old.seen : []).filter(Number.isInteger).slice(-8) };
    },
  ],
  particles: [
    "particles",
    (m, old) => ({
      temperature: oneOf(old.temperature, TEMPERATURES, m.temperature),
      distance: oneOf(old.distance, DISTANCES, m.distance),
      trials: (Array.isArray(old.trials) ? old.trials : [])
        .filter((r) => isMap(r) && Object.hasOwn(TEMPERATURES, r.temperature) && Object.hasOwn(DISTANCES, r.distance) && Number.isFinite(r.seconds))
        .slice(-8),
    }),
  ],
  story: ["story", (_m, old) => ({ marks: isMap(old.marks) ? old.marks : {}, checked: old.checked === true })],
  source: ["source", (_m, old) => ({ picks: isMap(old.picks) ? old.picks : {}, checked: old.checked === true })],
};
function stateOf(record, stage, model) {
  const [name, read] = INIT[model.type];
  const key = `${stage}:${name}`;
  record.answers[key] = read(model, isMap(record.answers[key]) ? record.answers[key] : {});
  return record.answers[key];
}

// ── area model ──────────────────────────────────────────────────────────────
function area({ I, record, model, stage, static: fixed }) {
  const s = fixed ? { x: model.x, view: "groups" } : stateOf(record, stage, model);
  const { a, b } = model;
  const v = areaValues({ a, b, x: s.x });
  const label = I.S(
    s.view === "groups"
      ? `${a} rows. Each row has one x tile and ${b} unit tiles. x is ${s.x}.`
      : `${a} x tiles together and ${a * b} unit tiles together. x is ${s.x}.`,
    s.view === "groups"
      ? `${a} filas. Cada fila tiene una ficha x y ${b} fichas de unidad. x vale ${s.x}.`
      : `${a} fichas x juntas y ${a * b} fichas de unidad juntas. x vale ${s.x}.`,
  );
  const picture = areaModel({ a, b, x: Math.min(s.x, 8), view: s.view, label });
  if (fixed)
    return html`<figure class="cy-figure">
      ${picture}
      <figcaption class="fine">${label}</figcaption>
    </figure>`;
  return html`<section class="cy-model" aria-label="${I.S("Area model", "Modelo de área")}">
    <div class="cy-controls">
      <div class="cy-stepper" role="group" aria-label="${I.S("Value of x", "Valor de x")}">
        <button
          type="button"
          data-cy="x:${stage}:-1"
          aria-label="${I.S("Make x smaller", "Hacer x más pequeña")}"
          ${s.x <= 1 ? "disabled" : ""}
        >
          −
        </button>
        <output>x = ${s.x}</output>
        <button
          type="button"
          data-cy="x:${stage}:1"
          aria-label="${I.S("Make x bigger", "Hacer x más grande")}"
          ${s.x >= 8 ? "disabled" : ""}
        >
          +
        </button>
      </div>
      <div
        class="cy-toggle"
        role="group"
        aria-label="${I.S("How to arrange the tiles", "Cómo ordenar las fichas")}"
      >
        <button
          type="button"
          data-cy="view:${stage}:groups"
          aria-pressed="${pressed(s.view === "groups")}"
        >
          ${I.T("Groups", "Grupos")}
        </button>
        <button
          type="button"
          data-cy="view:${stage}:totals"
          aria-pressed="${pressed(s.view === "totals")}"
        >
          ${I.T("Totals", "Totales")}
        </button>
      </div>
    </div>
    <div class="cy-picture">${picture}</div>
    <table class="cy-values" aria-live="polite">
      <caption>
        ${I.T("Values for this x", "Valores para esta x")}
      </caption>
      <tbody>
        <tr>
          <th scope="row">${a}(x + ${b})</th>
          <td>${v.grouped}</td>
        </tr>
        <tr>
          <th scope="row">${a}x + ${a * b}</th>
          <td>${v.expanded}</td>
        </tr>
        ${
          model.compare
            ? html`<tr>
                <th scope="row">${model.compare}</th>
                <td>${v.partial}</td>
              </tr>`
            : ""
        }
      </tbody>
    </table>
    ${s.seen?.length > 1 ? html`<p class="fine">${I.T(`You tested x = ${s.seen.join(", ")}.`, `Probaste x = ${s.seen.join(", ")}.`)}</p>` : ""}
  </section>`;
}

// ── particle investigation ──────────────────────────────────────────────────
function particles({ I, record, model, stage, static: fixed }) {
  const s =
    fixed || !model.experiment
      ? { temperature: model.temperature, distance: model.distance, trials: [] }
      : stateOf(record, stage, model);
  const last = s.trials.at(-1);
  const label = I.S(
    `A room. Particles move; arrows are longer when it is warmer. Temperature: ${s.temperature}. Distance: ${s.distance}.${last ? ` Last trial: ${last.seconds} model seconds.` : ""}`,
    `Un cuarto. Las partículas se mueven; las flechas son más largas cuando hace más calor. Temperatura: ${TEMPERATURES[s.temperature].es}. Distancia: ${DISTANCES[s.distance].es}.${last ? ` Última prueba: ${last.seconds} segundos del modelo.` : ""}`,
  );
  const picture = particleRoom({
    temperature: s.temperature,
    distance: s.distance,
    run: s.trials.length,
    label,
  });
  if (fixed || !model.experiment)
    return html`<figure class="cy-figure">
      ${picture}
      <figcaption class="fine">
        ${I.T("Rings are air particles. Filled dots are smell particles.", "Los anillos son partículas de aire. Los puntos llenos son partículas del olor.")}
      </figcaption>
    </figure>`;
  const group = (key, options, title) =>
    html`<fieldset class="cy-toggle">
      <legend>${title}</legend>
      ${Object.entries(options).map(([id, o]) => html`<button type="button" data-cy="set:${stage}:${key}:${id}" aria-pressed="${pressed(s[key] === id)}">${t(I, o)}</button>`)}
    </fieldset>`;
  const verdict = fairness(s.trials);
  const VERDICT = {
    fair: {
      en: "Your last two trials change one variable. That is a fair comparison.",
      es: "Tus dos últimas pruebas cambian una variable. Es una comparación justa.",
    },
    "two-variables": {
      en: "Your last two trials change two variables. Which one made the difference? Change only one.",
      es: "Tus dos últimas pruebas cambian dos variables. ¿Cuál causó la diferencia? Cambia solo una.",
    },
    repeat: {
      en: "You repeated the same settings. Small differences are normal.",
      es: "Repetiste la misma configuración. Es normal ver pequeñas diferencias.",
    },
  };
  return html`<section
    class="cy-model"
    aria-label="${I.S("Particle investigation", "Investigación con partículas")}"
  >
    <div class="cy-controls">
      ${group("temperature", TEMPERATURES, I.T("Temperature", "Temperatura"))}
      ${group("distance", DISTANCES, I.T("Distance to the nose", "Distancia a la nariz"))}
      <button type="button" class="btn btn-primary" data-cy="run:${stage}">
        ${I.T("Run trial", "Hacer la prueba")}
      </button>
    </div>
    <div class="cy-picture">${picture}</div>
    <table class="cy-values">
      <caption>
        ${I.T("Your trials (model seconds)", "Tus pruebas (segundos del modelo)")}
      </caption>
      <thead>
        <tr>
          <th scope="col">${I.T("Trial", "Prueba")}</th>
          <th scope="col">${I.T("Temperature", "Temperatura")}</th>
          <th scope="col">${I.T("Distance", "Distancia")}</th>
          <th scope="col">${I.T("Seconds", "Segundos")}</th>
        </tr>
      </thead>
      <tbody>
        ${
          s.trials.length
            ? s.trials.map(
                (r, i) =>
                  html`<tr>
                    <th scope="row">${i + 1}</th>
                    <td>${t(I, TEMPERATURES[r.temperature])}</td>
                    <td>${t(I, DISTANCES[r.distance])}</td>
                    <td>${r.seconds}</td>
                  </tr>`,
              )
            : html`<tr>
                <td colspan="4">${I.T("No trials yet.", "Todavía no hay pruebas.")}</td>
              </tr>`
        }
      </tbody>
    </table>
    ${VERDICT[verdict] ? html`<p class="cy-note" role="status">${t(I, VERDICT[verdict])}</p>` : ""}
  </section>`;
}

// ── story annotation ────────────────────────────────────────────────────────
function story({ I, record, model, stage }) {
  const s = model.annotate ? stateOf(record, stage, model) : { marks: {}, checked: false };
  const all = model.sentences.map((x) => x.text).join(" ");
  return html`<section class="cy-model cy-story" aria-label="${I.S("Story", "Cuento")}">
    <div class="cy-prompt">
      <h3 lang="en">${model.title}</h3>
      <button type="button" class="ghost small" data-say="${all}">
        ${I.T("Hear the story", "Escuchar el cuento")}
      </button>
    </div>
    <ol class="cy-sentences" lang="en">
      ${model.sentences.map((line) => {
        const mark = s.marks[line.id] || "";
        const right = mark && line.shows === mark;
        return html`<li class="${mark ? `is-${mark}` : ""}">
          <p>
            <button
              type="button"
              class="cy-say-line"
              data-say="${line.text}"
              aria-label="${I.S(`Hear sentence ${line.id}`, `Escuchar la oración ${line.id}`)}"
            >
              ${line.id}
            </button>
            ${line.text}
          </p>
          ${
            model.annotate
              ? html`<div
                  class="cy-marks"
                  role="group"
                  aria-label="${I.S(`Mark sentence ${line.id}`, `Marcar la oración ${line.id}`)}"
                >
                  ${model.labels.map((label) => html`<button type="button" data-cy="mark:${stage}:${line.id}:${label.id}" aria-pressed="${pressed(mark === label.id)}">${t(I, label)}</button>`)}
                </div>`
              : ""
          }
          ${s.checked && mark ? html`<p class="cy-why ${right ? "is-right" : "is-again"}" lang="${I.mode === "es" ? "es" : "en"}"><strong>${right ? I.T("Works.", "Funciona.") : I.T("Look again.", "Mira otra vez.")}</strong> ${target(I, line.why)}</p>` : ""}
        </li>`;
      })}
    </ol>
    ${model.annotate ? html`<button type="button" class="btn" data-cy="marks-check:${stage}">${I.T("Check my marks", "Revisar mis marcas")}</button>` : ""}
  </section>`;
}

// ── historical source ───────────────────────────────────────────────────────
function source({ I, record, model, stage }) {
  const s = model.compare ? stateOf(record, stage, model) : { picks: {}, checked: false };
  return html`<section
    class="cy-model cy-source"
    aria-label="${I.S("Historical source", "Fuente histórica")}"
  >
    ${model.map ? html`<figure class="cy-figure">${riverMap(I.S("Schematic map of the Tigris and Euphrates rivers with Babylon between them and irrigated farmland along the Euphrates.", "Mapa esquemático de los ríos Tigris y Éufrates con Babilonia entre ellos y tierras de riego junto al Éufrates."))}</figure>` : ""}
    ${
      model.timeline
        ? html`<ol class="cy-timeline" aria-label="${I.S("Timeline", "Línea del tiempo")}">
            ${model.timeline.map((e) => html`<li><strong>${t(I, e.when)}</strong> ${target(I, e.what)}</li>`)}
          </ol>`
        : ""
    }
    <p class="cy-note">${target(I, model.content)}</p>
    <div class="cy-laws">
      ${model.laws.map(
        (law) =>
          html`<article class="cy-law">
            <h3 lang="en">Law ${law.number}</h3>
            <blockquote lang="en"><p>${law.text}</p></blockquote>
            <button type="button" class="ghost small" data-say="Law ${law.number}. ${law.text}">
              ${I.T("Hear the law", "Escuchar la ley")}
            </button>
            <p>
              <strong>${I.T("In today's words:", "En palabras de hoy:")}</strong>
              ${target(I, law.plain)}
            </p>
            ${
              model.compare
                ? model.compare.map((q) => {
                    const pick = s.picks[`${law.number}:${q.id}`] || "";
                    const right = pick && pick === law.answers[q.id];
                    return html`<fieldset class="cy-pick">
                      <legend>${t(I, q.label)}</legend>
                      ${q.options.map((o) => html`<button type="button" data-cy="pick:${stage}:${law.number}:${q.id}:${o.id}" aria-pressed="${pressed(pick === o.id)}">${t(I, o)}</button>`)}
                      ${s.checked && pick ? html`<p class="cy-why ${right ? "is-right" : "is-again"}"><strong>${right ? I.T("Matches the law.", "Coincide con la ley.") : I.T("Read the law again.", "Vuelve a leer la ley.")}</strong></p>` : ""}
                    </fieldset>`;
                  })
                : ""
            }
          </article>`,
      )}
    </div>
    ${model.compare ? html`<button type="button" class="btn" data-cy="picks-check:${stage}">${I.T("Check my comparison", "Revisar mi comparación")}</button>` : ""}
    <p class="fine" lang="en">${model.attribution}</p>
  </section>`;
}

const TYPES = { "area-model": area, particles, story, source };

export function modelHTML(args) {
  const render = TYPES[args.model?.type];
  return render ? render(args) : "";
}

/** Handle a model control. Returns true when the screen must be redrawn. */
export function modelAction(parts, { I, record, lesson, level }) {
  const [verb, stage, ...rest] = parts;
  const model = lesson.stages[stage]?.model;
  const owner = { x: "area-model", view: "area-model", set: "particles", run: "particles", mark: "story", "marks-check": "story", pick: "source", "picks-check": "source" }[verb];
  if (!model || model.type !== owner) return false;
  const event = (extra) => addEvent(record, { kind: "explore", stage, level, ...extra });
  if (verb === "x" || verb === "view") {
    const s = stateOf(record, stage, model);
    if (verb === "x") {
      s.x = Math.min(8, Math.max(1, s.x + Number(rest[0])));
      if (!s.seen.includes(s.x)) {
        s.seen = [...s.seen, s.x].slice(-8);
        event({ task: `${stage}:model` });
      }
      const v = areaValues({ ...model, x: s.x });
      announce(
        I.S(
          `x is ${s.x}. Grouped total ${v.grouped}.`,
          `x vale ${s.x}. Total agrupado ${v.grouped}.`,
        ),
        { toast: false },
      );
    } else s.view = rest[0];
    return true;
  }
  if (verb === "set" || verb === "run") {
    const s = stateOf(record, stage, model);
    if (verb === "set") s[rest[0]] = rest[1];
    else {
      const same = s.trials.filter(
        (r) => r.temperature === s.temperature && r.distance === s.distance,
      ).length;
      const seconds = trialTime(s.temperature, s.distance, same);
      s.trials = [...s.trials, { temperature: s.temperature, distance: s.distance, seconds }].slice(
        -8,
      );
      event({ task: `${stage}:trial` });
      announce(
        plainText(I, {
          en: `Trial ${s.trials.length}: ${seconds} model seconds.`,
          es: `Prueba ${s.trials.length}: ${seconds} segundos del modelo.`,
        }),
        { toast: false },
      );
    }
    return true;
  }
  if (verb === "mark" || verb === "marks-check") {
    const s = stateOf(record, stage, model);
    if (verb === "mark") {
      const [id, label] = rest;
      s.marks[id] = s.marks[id] === label ? "" : label;
      s.checked = false;
    } else {
      const marked = model.sentences.filter((l) => s.marks[l.id]);
      if (!marked.length) {
        announce(I.S("Mark at least one sentence first.", "Primero marca al menos una oración."));
        return true;
      }
      s.checked = true;
      const right = marked.filter((l) => l.shows === s.marks[l.id]);
      const ok =
        right.length === marked.length &&
        model.labels.every((label) => right.some((l) => l.shows === label.id));
      addEvent(record, {
        kind: "check",
        stage,
        task: `${stage}:marks`,
        domain: "content",
        context: "familiar",
        level,
        ok,
        misconception: marked.some((l) => !l.shows) ? "detail-not-evidence" : null,
      });
      announce(
        I.S(
          `${right.length} of ${marked.length} marks work.`,
          `${right.length} de ${marked.length} marcas funcionan.`,
        ),
      );
    }
    return true;
  }
  if (verb === "pick" || verb === "picks-check") {
    const s = stateOf(record, stage, model);
    if (verb === "pick") {
      const [law, question, option] = rest;
      s.picks[`${law}:${question}`] = option;
      s.checked = false;
    } else {
      const total = model.laws.length * model.compare.length;
      if (Object.keys(s.picks).length < total) {
        announce(
          I.S(
            "Answer every question for each law first.",
            "Primero contesta todas las preguntas de cada ley.",
          ),
        );
        return true;
      }
      s.checked = true;
      const right = model.laws.reduce(
        (n, law) =>
          n +
          model.compare.filter((q) => s.picks[`${law.number}:${q.id}`] === law.answers[q.id])
            .length,
        0,
      );
      addEvent(record, {
        kind: "check",
        stage,
        task: `${stage}:compare`,
        domain: "comprehension",
        context: "familiar",
        level,
        ok: right === total,
      });
      announce(
        I.S(
          `${right} of ${total} match the laws.`,
          `${right} de ${total} coinciden con las leyes.`,
        ),
      );
    }
    return true;
  }
  return false;
}
