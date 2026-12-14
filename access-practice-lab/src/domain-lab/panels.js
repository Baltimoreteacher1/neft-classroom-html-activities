// Domain Lab: markup for the four task kinds. Pure builders over (task, state, I); the view owns events.
import { feedbackPanelHTML, hintLadderHTML, zoneHTML } from "../activity-kit.js";
import { listenPlayerHTML, recorderHTML } from "../components.js";
import { renderCharacterSVG } from "../future-language/illustrations.js";
import { isRecording } from "../recorder.js";
import { canSpeak } from "../speech.js";
import { html, icon, raw } from "../util.js";
import {
  SPEAKING_CHECKS,
  canAnswerListening,
  checkListening,
  checkReading,
  outcomeVisible,
  supportForTurn,
  turnStatus,
  writingChecks,
  writingComplete,
} from "./model.js";
import { diagramSVG, sceneSVG } from "./scenes.js";

export const listenKey = (task) => `dl-${task.id}`;
export const recKey = (task, n) => `dl-${task.id}-t${n}`;

const hints = (I, task, state) =>
  state.tries > 0 && !state.solved
    ? hintLadderHTML(I, task.hints, { used: state.hints, id: `dl-hints-${task.id}` })
    : "";
const checkBtn = (I, disabled = false) =>
  html`<button
    type="button"
    class="btn btn-primary"
    data-dl-check="1"
    ${disabled ? raw("disabled") : ""}
  >
    ${icon("check")} ${I.T("Check", "Revisar")}
  </button>`;
const newBtn = (I) =>
  html`<button type="button" class="btn btn-secondary" data-dl-reset="1">
    ${icon("retry")} ${I.T("Practice again", "Practicar otra vez")}
  </button>`;

/** Up/down list used by listening order tasks, reading sequences and the writing sequence planner. */
export function orderListHTML(I, items, order, { marks = null, legend }) {
  const byId = new Map(items.map((x) => [x.id, x]));
  return html`<fieldset class="dl-order">
    <legend>${legend}</legend>
    <ol>
      ${order.map((id, i) => {
        const it = byId.get(id);
        const mark = marks ? (marks[i] ? "ok" : "no") : "";
        return html`<li class="dl-order-row ${mark ? `is-${mark}` : ""}">
          <span class="dl-order-num" aria-hidden="true">${i + 1}</span>
          <span class="dl-order-text"
            >${it?.text}${mark ? html` <span class="dl-mark">${mark === "ok" ? I.T("(in the right place)", "(en el lugar correcto)") : I.T("(move this)", "(mueve esto)")}</span>` : ""}</span
          >
          <span class="dl-order-btns">
            <button
              type="button"
              class="btn small"
              data-dl-move="${id}:-1"
              aria-label="${I.S(`Move up: ${it?.text}`, `Subir: ${it?.text}`)}"
              ${i === 0 ? raw("disabled") : ""}
            >
              ↑
            </button>
            <button
              type="button"
              class="btn small"
              data-dl-move="${id}:1"
              aria-label="${I.S(`Move down: ${it?.text}`, `Bajar: ${it?.text}`)}"
              ${i === order.length - 1 ? raw("disabled") : ""}
            >
              ↓
            </button>
          </span>
        </li>`;
      })}
    </ol>
  </fieldset>`;
}

// ── Listening ────────────────────────────────────────────────────────────────
export function listeningHTML(I, task, state, { rate = 0.9 } = {}) {
  const speech = canSpeak();
  const ready = canAnswerListening(state, { speechAvailable: speech });
  const solved = state.solved;
  const result = state.checked ? checkListening(task, state) : null;
  const sceneName = I.S(
    `Scene: ${task.scene.speaker.label}. In the picture: ${task.scene.props.map((p) => p.label).join(", ")}.`,
    `Escena: ${task.scene.speaker.label}. En la imagen: ${task.scene.props.map((p) => p.label).join(", ")}.`,
  );
  const stim = html`<div class="dl-scene-wrap${outcomeVisible(state) ? " has-outcome" : ""}">
      ${raw(sceneSVG(task, { outcome: outcomeVisible(state), label: sceneName }))}
      <p class="fine dl-scene-text">
        <strong>${I.T("In the picture:", "En la imagen:")}</strong> ${task.scene.speaker.label};
        ${task.scene.props.map((p) => p.label).join(" · ")}.
        ${outcomeVisible(state) ? html`<br /><strong>${I.T("What happened:", "Lo que pasó:")}</strong> ${task.outcome.caption}` : html`<br />${I.T("The picture shows the place. You find the answer by listening.", "La imagen muestra el lugar. Encuentras la respuesta escuchando.")}`}
      </p>
    </div>
    ${listenPlayerHTML(listenKey(task), task.script, { label: I.S("Play the message", "Reproducir el mensaje"), rate, i18n: I })}
    ${
      solved || state.tries >= 2
        ? html`<details class="dl-transcript">
            <summary>
              ${I.T("Read the words (transcript)", "Leer las palabras (transcripción)")}
            </summary>
            ${task.script.map((l) => html`<p>${l}</p>`)}
          </details>`
        : ""
    }`;
  let answer;
  if (task.answerType === "order") {
    const order = state.order || task.steps.map((s) => s.id);
    answer = orderListHTML(I, task.steps, order, {
      marks: result && !result.ok ? result.slots : null,
      legend: task.question,
    });
  } else {
    answer = html`<fieldset class="dl-choices">
      <legend>${task.question}</legend>
      ${task.options.map((o) => html`<button type="button" class="btn dl-choice" data-dl-pick="${o.id}" aria-pressed="${state.pick === o.id}" ${!ready || solved ? raw("disabled") : ""}>${o.text}</button>`)}
    </fieldset>`;
  }
  const fb = !result
    ? ""
    : result.ok
      ? feedbackPanelHTML(I, {
          status: "right",
          why: task.outcome.caption,
          next: I.S(
            "The picture now shows the result. Try another scene.",
            "La imagen ahora muestra el resultado. Prueba otra escena.",
          ),
          actions: newBtn(I),
        })
      : feedbackPanelHTML(I, {
          status: "notyet",
          why:
            task.answerType === "order"
              ? I.S(
                  `${result.right} of ${result.total} steps are in the right place. Listen again for the order words.`,
                  `${result.right} de ${result.total} pasos están en el lugar correcto. Escucha otra vez las palabras de orden.`,
                )
              : I.S(
                  "That is not what the message says. Listen again, then choose.",
                  "Eso no es lo que dice el mensaje. Escucha otra vez y luego elige.",
                ),
          next: I.S("Open a hint if you want one.", "Abre una pista si quieres."),
        });
  return html`${zoneHTML(I, "stimulus", stim, { label: I.T("Listen", "Escucha") })}
    ${zoneHTML(
      I,
      "response",
      html`${!ready ? html`<p class="dl-note" role="note">${I.T("Play the message first. Then answer.", "Primero reproduce el mensaje. Luego responde.")}</p>` : ""}${answer}
        <div class="dl-actions">
          ${solved ? "" : checkBtn(I, !ready || (task.answerType !== "order" && !state.pick))}
        </div>`,
      { label: I.T("Your answer", "Tu respuesta") },
    )}
    <div class="dl-feedback" tabindex="-1" data-dl-feedback>${fb}</div>
    ${hints(I, task, state)}`;
}

// ── Reading ──────────────────────────────────────────────────────────────────
export function readingHTML(I, task, state) {
  const passage = zoneHTML(
    I,
    "stimulus",
    html`<div class="passage dl-passage">${task.passage.map((p) => html`<p>${p}</p>`)}</div>`,
    { label: I.T("Read the text", "Lee el texto") },
  );
  if (!state.read)
    return html`${passage}
      <div class="dl-actions">
        <button type="button" class="btn btn-primary" data-dl-read="1">
          ${I.T("I read the text. Show the graphic.", "Leí el texto. Mostrar el gráfico.")}
        </button>
      </div>
      <p class="fine">
        ${I.T("Read first. The graphic is built from your answers, so it only helps if you use the text.", "Lee primero. El gráfico se construye con tus respuestas, así que solo ayuda si usas el texto.")}
      </p>`;
  const result = state.checked ? checkReading(task, state) : null;
  const solved = state.solved;
  let controls;
  let marks = {};
  let order = null;
  if (task.kind === "sequence") {
    order = state.order || task.events.map((e) => e.id);
    if (result && !result.ok) order.forEach((id, i) => (marks[id] = result.slots[i] ? "ok" : "no"));
    if (solved) for (const id of order) marks[id] = "ok";
    controls = orderListHTML(I, task.events, order, {
      marks: result && !result.ok ? result.slots : null,
      legend: I.S(
        "Put the events in the order the text gives.",
        "Pon los sucesos en el orden que da el texto.",
      ),
    });
  } else {
    if (result)
      marks = Object.fromEntries(
        task.slots.map((s) => [s.id, result.wrong.includes(s.id) ? "no" : "ok"]),
      );
    controls = html`<div class="dl-slots">
      ${task.slots.map(
        (s) =>
          html`<label class="dl-slot ${marks[s.id] ? `is-${marks[s.id]}` : ""}"
            ><span
              >${s.label}${marks[s.id] === "no" ? html` <span class="dl-mark">${I.T("(check the text again)", "(revisa el texto otra vez)")}</span>` : marks[s.id] === "ok" ? html` <span class="dl-mark">${I.T("(matches the text)", "(coincide con el texto)")}</span>` : ""}</span
            >
            <select class="lp-control" data-dl-slot="${s.id}" ${solved ? raw("disabled") : ""}>
              <option value="">${I.S("Choose…", "Elige…")}</option>
              ${s.options.map((o) => html`<option value="${o}" ${state.picks[s.id] === o ? raw("selected") : ""}>${o}</option>`)}
            </select></label
          >`,
      )}
    </div>`;
  }
  const svg = diagramSVG(task, {
    picks: state.picks,
    marks,
    solved,
    order,
    label: I.S(
      `${task.title}: graphic built from your answers`,
      `${task.title}: gráfico hecho con tus respuestas`,
    ),
  });
  const empty = task.kind !== "sequence" && task.slots.some((s) => !state.picks[s.id]);
  const fb = !result
    ? ""
    : result.ok
      ? feedbackPanelHTML(I, {
          status: "right",
          why: I.S(
            "Every part of the graphic matches the text.",
            "Cada parte del gráfico coincide con el texto.",
          ),
          next: I.S(
            "Use the graphic to retell the text to a partner.",
            "Usa el gráfico para volver a contar el texto a un compañero.",
          ),
          actions: newBtn(I),
        })
      : feedbackPanelHTML(I, {
          status: "partly",
          why: I.S(
            `${result.right} of ${result.total} match the text. The parts marked "check the text again" need another look.`,
            `${result.right} de ${result.total} coinciden con el texto. Las partes marcadas "revisa el texto otra vez" necesitan otra mirada.`,
          ),
          next: I.S(
            "Find the sentence in the text that tells you, then change your choice.",
            "Busca la oración del texto que lo dice y cambia tu elección.",
          ),
        });
  return html`${passage}
    ${zoneHTML(
      I,
      "response",
      html`<figure class="dl-figure dl-board${solved ? " is-solved" : ""}">
          ${raw(svg)}
          <figcaption class="fine">
            ${I.T("The graphic shows your choices. A ✓ or ✗ appears after you check.", "El gráfico muestra tus elecciones. Aparece ✓ o ✗ después de revisar.")}
          </figcaption>
        </figure>
        ${controls}
        <div class="dl-actions">${solved ? "" : checkBtn(I, empty)}</div>`,
      { label: I.T("Build the graphic", "Construye el gráfico") },
    )}
    <div class="dl-feedback" tabindex="-1" data-dl-feedback>${fb}</div>
    ${hints(I, task, state)}`;
}

// ── Speaking ─────────────────────────────────────────────────────────────────
const SUPPORT_NOTE = {
  frames: ["Rehearse with a frame if it helps.", "Ensaya con un marco si te ayuda."],
  folded: [
    "Frames are folded. Try first, open them if you need them.",
    "Los marcos están cerrados. Intenta primero y ábrelos si los necesitas.",
  ],
  words: ["Only key words this time.", "Esta vez solo palabras clave."],
  independent: [
    "This turn is yours: no frames, no word list.",
    "Este turno es tuyo: sin marcos ni lista de palabras.",
  ],
};
const TURN_ARCS = `<svg class="dl-arcs" viewBox="0 0 160 60" focusable="false" aria-hidden="true"><path class="dl-arc-a" d="M8 34 Q80 -6 152 34" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 7"/><path class="dl-arc-b" d="M152 44 Q80 76 8 44" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 7"/><path class="dl-arc-a" d="M146 26 l8 8 -11 3" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path class="dl-arc-b" d="M14 52 l-8 -8 11 -3" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const YOU_SVG = `<svg class="dl-you-art" viewBox="0 0 76 76" width="76" height="76" focusable="false" aria-hidden="true"><circle cx="38" cy="38" r="36" fill="#F7F4EC" stroke="#C8553D" stroke-width="3"/><path d="M14 70 C16 50 26 44 38 44 C50 44 60 50 62 70Z" fill="#C8553D"/><circle cx="38" cy="30" r="13" fill="#d9a27a"/><path d="M25 28 C25 14 51 14 51 28 C44 22 32 22 25 28Z" fill="#2a1d17"/></svg>`;

export function speakingHTML(I, task, state) {
  const total = task.turns.length;
  const n = Math.min(state.turn, total - 1);
  const t = task.turns[n];
  const ts = state.turns[n] || {};
  const status = turnStatus(ts);
  const support = supportForTurn(n, total);
  const mood = state.done ? "celebrating" : status.ready ? "encouraging" : "curious";
  const history = task.turns
    .slice(0, state.done ? total : n)
    .map(
      (p, i) =>
        html`<li>
          <p class="dl-say is-partner"><strong>${task.partner.name}:</strong> ${p.partner}</p>
          <p class="dl-say is-you">
            ${I.T("You responded", "Respondiste")}
            ${state.turns[i]?.recorded ? I.T("(recorded)", "(grabado)") : I.T("(aloud)", "(en voz alta)")}
          </p>
        </li>`,
    );
  const whose = state.done ? "both" : status.responded ? "you" : "partner";
  const partner = html`<div class="dl-stage" data-turn="${whose}">
    <div class="dl-partner" data-dl-partner>
      ${renderCharacterSVG(task.partner.name, mood, task.partner.accent)}
      <div>
        <p class="dl-partner-name"><strong>${task.partner.name}</strong>, ${task.partner.role}</p>
        <p class="fine">${task.setting}</p>
      </div>
    </div>
    <div class="dl-stage-mid" aria-hidden="true">
      ${raw(TURN_ARCS)}
      <span class="dl-pips"
        >${task.turns.map((_, i) => html`<i class="${i < n || state.done ? "is-done" : i === n ? "is-now" : ""}"></i>`)}</span
      >
    </div>
    <div class="dl-you">
      ${raw(YOU_SVG)}
      <p class="dl-partner-name"><strong>${I.T("You", "Tú")}</strong></p>
    </div>
  </div>`;
  if (state.done)
    return html`${partner}${zoneHTML(
      I,
      "context",
      html`<ol class="dl-history">
        ${history}
      </ol>`,
      { label: I.T("Your conversation", "Tu conversación") },
    )}
    ${feedbackPanelHTML(I, { status: "right", title: I.S("Conversation finished", "Conversación terminada"), why: I.S(`You took all ${total} turns. Your last turn had no frames, so it was your own language.`, `Tomaste los ${total} turnos. Tu último turno no tenía marcos, así que fue tu propio lenguaje.`), next: I.S("Practice again and try the early turns without opening the frames.", "Practica otra vez e intenta los primeros turnos sin abrir los marcos."), actions: newBtn(I) })}`;
  const frames = html`<ul class="dl-frames">
    ${t.frames.map((f) => html`<li><span>${f}</span> <button type="button" class="ghost small" data-say="${f.replaceAll("___", "blank")}" aria-label="${I.S(`Hear the frame: ${f}`, `Escuchar el marco: ${f}`)}">${icon("volume")}</button></li>`)}
  </ul>`;
  const words = html`<p class="dl-words">
    <strong>${I.T("Key words:", "Palabras clave:")}</strong>
    ${t.words.map((w) => html`<span class="chip">${w}</span> `)}
  </p>`;
  const rehearse =
    support === "frames"
      ? html`<div class="dl-rehearse">${frames}${words}</div>`
      : support === "folded"
        ? html`<details class="dl-rehearse">
            <summary>${I.T("Rehearse with frames", "Ensaya con marcos")}</summary>
            ${frames}${words}
          </details>`
        : support === "words"
          ? html`<div class="dl-rehearse">${words}</div>`
          : "";
  const checks = html`<fieldset class="dl-selfcheck">
    <legend>${I.T("Self-check: what did you do?", "Autoevaluación: ¿qué hiciste?")}</legend>
    ${SPEAKING_CHECKS.map((c) => html`<label><input type="checkbox" data-dl-selfcheck="${c.id}" ${ts.checks?.[c.id] ? raw("checked") : ""} /> <span>${I.T(c.en, c.es)}</span></label>`)}
  </fieldset>`;
  const missing = SPEAKING_CHECKS.filter((c) => status.missing.includes(c.id));
  const fb = status.ready
    ? feedbackPanelHTML(I, {
        status: missing.length ? "partly" : "right",
        title: I.S("Your self-check", "Tu autoevaluación"),
        why: missing.length
          ? I.S(
              `You checked ${status.checked.length} of ${SPEAKING_CHECKS.length}. Next turn, try: ${missing.map((c) => c.en.toLowerCase()).join(" ")}`,
              `Marcaste ${status.checked.length} de ${SPEAKING_CHECKS.length}. En el siguiente turno, intenta: ${missing.map((c) => c.es.toLowerCase()).join(" ")}`,
            )
          : I.S(
              "You checked every part. Keep that up on the next turn.",
              "Marcaste todas las partes. Sigue así en el siguiente turno.",
            ),
        next: I.S(
          "This is your own check. The lab does not listen to or score your recording.",
          "Esta es tu propia revisión. El laboratorio no escucha ni califica tu grabación.",
        ),
      })
    : "";
  return html`${partner}
    ${
      history.length
        ? zoneHTML(
            I,
            "context",
            html`<ol class="dl-history">
              ${history}
            </ol>`,
            { label: I.T("So far", "Hasta ahora") },
          )
        : ""
    }
    ${zoneHTML(
      I,
      "stimulus",
      html`<p class="fine">${I.T(`Turn ${n + 1} of ${total}`, `Turno ${n + 1} de ${total}`)}</p>
        <blockquote class="dl-bubble">${t.partner}</blockquote>
        <button type="button" class="btn" data-dl-partner-say="${n}">
          ${icon("volume")} ${I.T(`Hear ${task.partner.name}`, `Escuchar a ${task.partner.name}`)}
        </button>`,
      { label: I.T(`${task.partner.name} says`, `${task.partner.name} dice`) },
    )}
    ${zoneHTML(
      I,
      "response",
      html`<p class="dl-note">${I.T(...SUPPORT_NOTE[support])}</p>
        ${rehearse}
        ${support !== "independent" ? html`<label class="dl-field"><span>${I.T("Plan your words (optional)", "Planea tus palabras (opcional)")}</span><textarea class="lp-control" rows="2" data-dl-text="plan${n}">${state.text[`plan${n}`] || ""}</textarea></label>` : ""}
        ${recorderHTML(recKey(task, n), { recording: isRecording(recKey(task, n)), i18n: I })}
        <p>
          <button
            type="button"
            class="btn btn-secondary"
            data-dl-aloud="${n}"
            aria-pressed="${ts.aloud === true}"
          >
            ${I.T("I said my answer aloud to a partner", "Dije mi respuesta en voz alta a un compañero")}
          </button>
        </p>
        ${status.responded ? checks : html`<p class="fine">${I.T("After you respond, a self-check appears.", "Después de responder, aparece una autoevaluación.")}</p>`}
        <div class="dl-actions">
          <button
            type="button"
            class="btn btn-primary"
            data-dl-next-turn="${n}"
            ${status.ready ? "" : raw("disabled")}
          >
            ${n === total - 1 ? I.T("Finish the conversation", "Terminar la conversación") : I.T("Next turn", "Siguiente turno")}
            ${icon("arrow-right")}
          </button>
        </div>`,
      { label: I.T("Your turn", "Tu turno") },
    )}
    <div class="dl-feedback" data-dl-feedback>${fb}</div>`;
}

// ── Writing ──────────────────────────────────────────────────────────────────
const field = (I, id, label, value, { rows = 2, input = false, note = "" } = {}) =>
  html`<label class="dl-field dl-f-${id.replace(/[^a-z0-9]/gi, "")}"
    ><span>${label}</span
    >${note ? html`<span class="fine">${note}</span>` : ""}${input ? html`<input class="lp-control" type="text" data-dl-text="${id}" value="${value || ""}" placeholder=" " autocomplete="off" />` : html`<textarea class="lp-control" rows="${rows}" data-dl-text="${id}" placeholder=" ">${value || ""}</textarea>`}</label
  >`;

export function checklistHTML(I, task, text) {
  const list = writingChecks(task, text);
  return html`<ul
    class="dl-checklist"
    aria-label="${I.S("Writing checklist", "Lista de escritura")}"
  >
    ${list.map((c) => html`<li class="${c.ok ? "is-ok" : "is-todo"}"><span class="dl-mark" aria-hidden="true">${c.ok ? "✓" : "○"}</span> <span>${I.T(c.en, c.es)}</span> <span class="visually-hidden">${c.ok ? I.S("done", "hecho") : I.S("not yet", "todavía no")}</span></li>`)}
  </ul>`;
}

export function writingText(task, state) {
  const t = { ...state.text };
  if (task.kind === "sequence") t.__order = state.order || task.events.map((e) => e.id);
  return t;
}

export function writingHTML(I, task, state) {
  const v = state.text;
  let plan;
  switch (task.kind) {
    case "expand":
      plan = html`<p class="dl-kernel">
          <span class="fine">${I.T("Kernel sentence", "Oración base")}</span>
          <strong>${task.kernel}</strong>
        </p>
        <div class="dl-grid">
          ${task.questions.map((q) => field(I, q.id, q.ask, v[q.id], { input: true }))}
        </div>
        ${field(I, "final", I.S("Write one expanded sentence", "Escribe una oración ampliada"), v.final, { rows: 3 })}`;
      break;
    case "bbs":
      plan = html`${["because", "but", "so"].map(
        (k) =>
          html`<div class="dl-bbs">
            <p class="dl-stem"><strong>${task.stem}</strong> <em>${k}</em> …</p>
            ${field(I, k, task.prompts[k], v[k])}
          </div>`,
      )}
      ${
        ["because", "but", "so"].some((k) => v[k])
          ? html`<div class="dl-preview">
              <p class="fine">${I.T("Your three sentences:", "Tus tres oraciones:")}</p>
              ${["because", "but", "so"]
                .filter((k) => v[k])
                .map(
                  (k) =>
                    html`<p>
                      ${task.stem} ${k}
                      ${String(v[k])
                        .trim()
                        .replace(/[.!?]$/, "")}.
                    </p>`,
                )}
            </div>`
          : ""
      }`;
      break;
    case "appositive":
      plan = html`<p class="dl-kernel">
          <span class="fine">${I.T("Sentence", "Oración")}</span> <strong>${task.sentence}</strong>
        </p>
        <div class="dl-facts">
          <p class="fine">${I.T(`Facts about ${task.noun}:`, `Datos sobre ${task.noun}:`)}</p>
          <ul>
            ${task.facts.map((f) => html`<li>${f}</li>`)}
          </ul>
        </div>
        ${field(I, "phrase", I.S(`Write an appositive for ${task.noun}`, `Escribe una aposición para ${task.noun}`), v.phrase, { input: true, note: I.S("A noun phrase, for example: a brave leader", "Una frase nominal, por ejemplo: a brave leader") })}
        ${field(I, "final", I.S("Rewrite the sentence with your appositive", "Reescribe la oración con tu aposición"), v.final, { rows: 2 })}`;
      break;
    case "sequence":
      plan = html`${orderListHTML(I, task.events, state.order || task.events.map((e) => e.id), { legend: I.S("1. Put the steps in order", "1. Pon los pasos en orden") })}
      ${field(I, "final", I.S("2. Write the steps as a paragraph with time words", "2. Escribe los pasos como un párrafo con palabras de tiempo"), v.final, { rows: 5 })}`;
      break;
    case "spo":
      plan = html`<p class="dl-kernel">
          <span class="fine">${I.T("Topic", "Tema")}</span> <strong>${task.topic}</strong>
        </p>
        ${field(I, "ts", I.S("T.S. Topic sentence (a full sentence)", "O.T. Oración temática (completa)"), v.ts, { input: true })}
        ${["d1", "d2", "d3"].map((d, i) => field(I, d, I.S(`Detail ${i + 1} (notes: words and phrases)`, `Detalle ${i + 1} (notas: palabras y frases)`), v[d], { input: true }))}
        ${field(I, "cs", I.S("C.S. Concluding sentence (a full sentence)", "O.C. Oración de cierre (completa)"), v.cs, { input: true })}
        <details class="dl-tips">
          <summary>${I.T("Need note ideas?", "¿Necesitas ideas para notas?")}</summary>
          <ul>
            ${task.noteTips.map((n) => html`<li>${n}</li>`)}
          </ul>
        </details>
        ${field(I, "final", I.S("Write your paragraph from the outline", "Escribe tu párrafo a partir del esquema"), v.final, { rows: 7 })}`;
      break;
    case "claim":
      plan = html`<p class="dl-kernel">
          <span class="fine">${I.T("Question", "Pregunta")}</span> <strong>${task.question}</strong>
        </p>
        ${zoneHTML(
          I,
          "stimulus",
          html`<ol class="passage dl-source">
            ${task.source.map((s) => html`<li>${s}</li>`)}
          </ol>`,
          { label: I.T("Source text", "Texto fuente") },
        )}
        ${field(I, "claim", I.S("Claim: your answer in one sentence", "Afirmación: tu respuesta en una oración"), v.claim)}
        ${field(I, "e1", I.S("Evidence 1 from the text", "Evidencia 1 del texto"), v.e1)}
        ${field(I, "e2", I.S("Evidence 2 from the text", "Evidencia 2 del texto"), v.e2)}
        ${field(I, "reason", I.S("Reasoning: how does the evidence support your claim?", "Razonamiento: ¿cómo apoya la evidencia tu afirmación?"), v.reason, { rows: 3 })}`;
      break;
    case "revise":
      plan = html`${zoneHTML(I, "stimulus", html`<p class="passage">${task.draft.join(" ")}</p>`, { label: I.T("Draft", "Borrador") })}
      ${field(I, "final", I.S("Your revision", "Tu revisión"), v.final ?? task.draft.join(" "), { rows: 6 })}`;
      break;
    default:
      plan = "";
  }
  const model =
    task.model && typeof task.model === "string"
      ? html`<details class="dl-model">
          <summary>
            ${I.T("See a model on a different topic", "Ver un modelo sobre otro tema")}
          </summary>
          <p>${task.model}</p>
        </details>`
      : task.model
        ? html`<details class="dl-model">
            <summary>
              ${I.T("See a model on a different topic", "Ver un modelo sobre otro tema")}
            </summary>
            <p>${task.model.stem} <em>because</em> ${task.model.because}.</p>
            <p>${task.model.stem} <em>but</em> ${task.model.but}.</p>
            <p>${task.model.stem} <em>so</em> ${task.model.so}.</p>
          </details>`
        : "";
  const text = writingText(task, state);
  const complete = writingComplete(task, text);
  const fb = !state.checked
    ? ""
    : complete
      ? feedbackPanelHTML(I, {
          status: "right",
          why: I.S(
            "Every line on the checklist is in your writing.",
            "Cada línea de la lista está en tu escritura.",
          ),
          next: I.S(
            "Read it aloud. Change one word to make it more precise.",
            "Léelo en voz alta. Cambia una palabra para que sea más precisa.",
          ),
          actions: newBtn(I),
        })
      : feedbackPanelHTML(I, {
          status: "partly",
          why: I.S(
            "Some checklist lines are not in your writing yet (marked ○).",
            "Algunas líneas de la lista todavía no están en tu escritura (marcadas ○).",
          ),
          next: I.S(
            "Pick one ○ line and revise for it. The checklist updates as you type.",
            "Elige una línea ○ y revisa para cumplirla. La lista se actualiza mientras escribes.",
          ),
        });
  return html`${zoneHTML(I, "response", html`<div class="dl-bricks dl-plan-${task.kind}">${plan}</div>${model}`, { label: I.T("Plan and write", "Planea y escribe") })}
    <section class="dl-live" aria-labelledby="dl-check-h">
      <h3 id="dl-check-h">${I.T("Checklist", "Lista")}</h3>
      <p class="fine">
        ${I.T("The checklist only notices what it can see, such as words and punctuation. It does not grade your ideas.", "La lista solo nota lo que puede ver, como palabras y puntuación. No califica tus ideas.")}
      </p>
      <div data-dl-checklist>${checklistHTML(I, task, text)}</div>
    </section>
    <div class="dl-actions">
      <button type="button" class="btn btn-primary" data-dl-check="1">
        ${icon("check")} ${I.T("Check my writing", "Revisar mi escritura")}
      </button>
    </div>
    <div class="dl-feedback" tabindex="-1" data-dl-feedback>${fb}</div>
    ${state.checked && !complete ? hintLadderHTML(I, task.hints, { used: state.hints, id: `dl-hints-${task.id}` }) : ""}`;
}
