/**
 * Easy finish, on screen: the "Do this next" bar, the "still to do here" line, the step checkmarks and the
 * tap-to-write tools under each writing box. All decisions come from easy-finish.mjs; this file only draws them.
 */
import { FAMILY } from "./math.mjs";
import { countBlanks, firstBlank } from "./blanks.mjs";
import { readCompletion } from "./completion.mjs";
import { changeSentences, finishedStages, insertPiece, isEased, numberChips, remainingTasks, startersFor, taskTotal, wantsReason } from "./easy-finish.mjs";

const esc = (s) =>
  String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const STAGES_ES = ["Planear", "Construir", "Comprobar", "Mejorar", "Explicar"];
const LABELS_ES = {
  "Choose a setting and goal": "Elige un escenario y una meta",
  "Fix the design inputs": "Corrige los números del diseño",
  "Finish the math checks": "Termina las comprobaciones de matemáticas",
  "Explain your evidence": "Explica tu evidencia",
  "Save and change your design": "Guarda y cambia tu diseño",
  "Explain the change and limitation": "Explica el cambio y la limitación",
  "Write your recommendation": "Escribe tu recomendación",
  "Complete your self-review": "Completa tu autoevaluación",
};
const labelFor = (label, lang) => {
  if (lang !== "es") return label;
  const again = /^Recheck (\d+)/.exec(label);
  if (again) return `Revisa otra vez ${again[1]} ${again[1] === "1" ? "respuesta" : "respuestas"} de tu nuevo diseño`;
  return LABELS_ES[label] || label;
};
const go = (task, text, quiet = false) =>
  `<button type="button" class="${quiet ? "secondary small" : "small"}" data-return-stage="${task.stage}" data-return-target="${esc(task.target)}">${esc(text)}</button>`;

function setHTML(host, html) {
  if (!host || host._html === html) return;
  const focused = host.contains(document.activeElement);
  host._html = html;
  host.innerHTML = html;
  if (focused) host.querySelector("button")?.focus({ preventScroll: true });
}

/** Redraw the bar, the step checkmarks and the footer line from the current state. */
export function refreshEase({ project, state, p, stages }) {
  if (!isEased(project)) return;
  const es = state.lang === "es";
  const names = es ? STAGES_ES : stages;
  const tasks = remainingTasks(project, state, p);
  const total = taskTotal(project);
  const done = Math.max(0, total - tasks.length);
  const bar = document.querySelector("#next-step");
  if (bar) bar.lang = es ? "es" : "en";
  const meter = `<div class="next-meter"><progress value="${done}" max="${total}" aria-label="${es ? "Partes terminadas" : "Parts finished"}"></progress><span>${es ? `${done} de ${total} listas` : `${done} of ${total} done`}</span></div>`;
  const next = tasks[0];
  const recorded = !next && readCompletion(project.id);
  setHTML(bar, next
    ? `<div><p class="next-label">${es ? "Haz esto ahora" : "Do this next"}</p><p class="next-task"><strong>${esc(names[next.stage])}</strong> · ${esc(labelFor(next.label, state.lang))}</p></div>${meter}${go(next, next.stage === state.stage ? (es ? "Muéstrame" : "Show me") : es ? `Ir a ${names[next.stage]}` : `Go to ${names[next.stage]}`)}`
    : recorded
    ? `<div><p class="next-label">${es ? "Misión completa" : "Mission complete"}</p><p class="next-task">${es ? "Está en tu portafolio. Descarga tu informe para entregarlo." : "It is in your portfolio. Download your report to turn it in."}</p></div>${meter}${go({ stage: 4, target: '[data-action="report"]' }, es ? "Ver mi informe" : "Get my report")}`
    : `<div><p class="next-label">${es ? "Todo listo" : "Everything is done"}</p><p class="next-task">${es ? "Marca tu misión como completa y descarga tu informe." : "Mark your mission complete and download your report."}</p></div>${meter}${go({ stage: 4, target: "#completion-panel button" }, es ? "Terminar" : "Finish")}`);
  const finished = finishedStages(project, state, p);
  document.querySelectorAll(".journey [data-stage]").forEach((button) => {
    const on = finished[Number(button.dataset.stage)];
    button.classList.toggle("is-done", on);
    let mark = button.querySelector(".step-state");
    if (!mark) {
      mark = document.createElement("span");
      mark.className = "visually-hidden step-state";
      button.append(mark);
    }
    mark.textContent = on ? (es ? " (listo)" : " (done)") : "";
  });
  const here = tasks.find((task) => task.stage === state.stage);
  const line = document.querySelector("#stage-left");
  if (line) {
    line.lang = es ? "es" : "en";
    const quiet = state.stage === 1 && !finished[1];
    setHTML(line, here
      ? `<span>${es ? "Falta en este paso:" : "Still to do on this step:"} <strong>${esc(labelFor(here.label, state.lang))}</strong></span> ${go(here, es ? "Muéstrame" : "Show me", true)}`
      : quiet
        ? `<span>${es ? "Tu diseño funciona. Puedes seguir o cambiar los números." : "Your design works. Go on, or change the numbers first."}</span>`
        : `<span class="is-done">✓ ${es ? "Este paso está listo." : "This step is done."}</span>`);
  }
}

/** Starters, number and word chips for one box. They stay folded until the student uses the box. */
export function sentenceTools(project, state, key) {
  const starters = startersFor(project, key, state.lang, state);
  if (!starters.length) return "";
  const es = state.lang === "es";
  const lang = es ? "es" : "en";
  const facts = key === "critique" ? changeSentences(project, state) : [];
  const buttons = facts.length
    ? facts.map((line) => `<button type="button" class="secondary starter" data-piece-fact="${esc(line)}">${esc(line)}</button>`)
    : starters.map((line) => `<button type="button" class="secondary starter" data-piece-starter="${esc(line)}">${esc(line.replaceAll("___", "____"))}</button>`);
  const label = facts.length ? (es ? "Toca lo que cambió. Luego di por qué." : "Tap what changed. Then say why.") : es ? "Toca para empezar" : "Tap to start";
  return `<div class="sentence-tools" data-tools="${key}" lang="${lang}"><p class="tool-label">${label}</p>${buttons.join("")}<div class="chip-row" data-chips hidden></div><p class="blank-line" data-blanks role="status"></p></div>`;
}

function chipsHTML(project, state, key) {
  const es = state.lang === "es";
  const chip = (text, label = "") => `<button type="button" class="secondary piece" data-piece="${esc(text)}">${label ? `<span>${esc(label)}</span> ` : ""}<strong>${esc(text)}</strong></button>`;
  const numbers = numberChips(project, state, key);
  const words = FAMILY[project.family].vocab.map((pair) => String(pair[es ? 1 : 0]).toLowerCase());
  // Revise asks for the student's own reason and limitation; loose math words there only build nonsense.
  if (key === "revision" || (key === "critique" && changeSentences(project, state).length)) return "";
  return `${numbers.length ? `<p class="tool-label">${es ? "Mis números" : "My numbers"}</p><div class="pieces">${numbers.map(({ text, label }) => chip(text, label)).join("")}</div>` : ""}<p class="tool-label">${es ? "Palabras de matemáticas" : "Math words"}</p><div class="pieces">${words.map((word) => chip(word)).join("")}</div>`;
}

/** Wire every writing box in `root`. Changes go through the box's own input event, so saving has one path. */
export function bindSentenceTools(root, { project, getState }) {
  root?.querySelectorAll("[data-tools]").forEach((tools) => {
    const key = tools.dataset.tools;
    const box = root.querySelector(`#${key}`);
    if (!box) return;
    const chips = tools.querySelector("[data-chips]");
    const blanks = tools.querySelector("[data-blanks]");
    const update = () => {
      const left = countBlanks(box.value);
      const es = getState().lang === "es";
      tools.classList.toggle("has-text", box.value.trim().length > 0);
      const reason = wantsReason(box.value, box.selectionStart ?? 0);
      const html = left
        ? `<span>${es ? `${left} ${left === 1 ? "espacio" : "espacios"} por llenar.` : `${left} ${left === 1 ? "blank" : "blanks"} left to fill.`}</span> <button type="button" class="secondary small" data-next-blank>${es ? "Siguiente espacio" : "Next blank"}</button>${reason ? `<span>${es ? "Escribe la razón con tus propias palabras." : "Type the reason in your own words."}</span>` : ""}`
        : "";
      if (blanks.innerHTML !== html) blanks.innerHTML = html;
    };
    const open = () => {
      chips.innerHTML = chipsHTML(project, getState(), key);
      chips.hidden = false;
    };
    const put = (piece) => {
      const { value, selection } = insertPiece(box.value, box.selectionStart ?? 0, box.selectionEnd ?? 0, piece);
      if (value.length > box.maxLength) return;
      box.value = value;
      box.dispatchEvent(new Event("input", { bubbles: true }));
      box.focus();
      box.setSelectionRange(...selection);
      update();
    };
    box.addEventListener("focus", () => { if (chips.hidden) open(); });
    box.addEventListener("input", update);
    tools.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.pieceStarter) {
        const text = box.value.trimEnd();
        const value = text ? `${text} ${button.dataset.pieceStarter}` : button.dataset.pieceStarter;
        if (value.length > box.maxLength) return;
        box.value = value;
        box.dispatchEvent(new Event("input", { bubbles: true }));
        box.focus();
        box.setSelectionRange(...firstBlank(value, text.length));
        update();
      } else if (button.dataset.pieceFact) {
        // Replaces an unfinished "When I changed ___" line; tapping the same fact twice adds nothing.
        const fact = button.dataset.pieceFact;
        const kept = box.value.replace(/(When I changed|Cuando cambié)[^.\n]*___[^.\n]*\./g, "").trim();
        const value = kept.includes(fact) ? kept : `${kept} ${fact}`.trim();
        if (value.length > box.maxLength) return;
        box.value = value;
        box.dispatchEvent(new Event("input", { bubbles: true }));
        box.focus();
        box.setSelectionRange(value.length, value.length);
        update();
      } else if (button.dataset.piece) put(button.dataset.piece);
      else if (button.hasAttribute("data-next-blank")) {
        const spot = firstBlank(box.value, box.selectionEnd ?? 0) || firstBlank(box.value, 0);
        box.focus();
        if (spot) box.setSelectionRange(...spot);
        update();
      }
    });
    if (box.value.trim()) open();
    update();
  });
}
