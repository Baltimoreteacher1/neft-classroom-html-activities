// The four-domain path inside every Art Museum task (Listen → Read → Say → Write), the live writing meter, and the
// lobby's Language Passport. Items come from src/art-museum/domains-model.js (pure, tested). Everything works with
// the keyboard, without speech synthesis (the transcript can be shown) and without motion. Progress stays on device.
import { artSVG } from "../art-museum/art.js";
import {
  addWarm,
  domainTotals,
  isRight,
  keyUseOf,
  listenItem,
  pathState,
  readItem,
  writingMeter,
} from "../art-museum/domains-model.js";
import { roomOf } from "../art-museum/model.js";
import { canSpeak, speak, stop as stopSpeech } from "../speech.js";
import { html, raw, toHtml } from "../util.js";
import { markDomain } from "./art-museum-kit.js";

const STEPS = [
  { id: "listen", icon: "👂", en: "Listen", es: "Escucha", anchor: "amListen" },
  { id: "read", icon: "📖", en: "Read", es: "Lee", anchor: "amRead" },
  { id: "speak", icon: "🗣️", en: "Say", es: "Di", anchor: "amSay" },
  { id: "write", icon: "✏️", en: "Write", es: "Escribe", anchor: "amWrite" },
];

// One step of a task is on the screen at a time. The step changes only when the learner moves.
const openStep = new Map(); // task id -> "listen" | "read" | "speak" | "write"

/** The step to show: the one the learner chose, else the first one still to do. */
export function taskStep(progress, taskId) {
  if (!openStep.has(taskId)) {
    const st = pathState(progress, taskId);
    const fromLink = STEPS.find((s) => globalThis.location?.hash === `#${s.anchor}`);
    openStep.set(taskId, (fromLink || STEPS.find((s) => !st[s.id]) || STEPS[3]).id);
  }
  return openStep.get(taskId);
}

/** Back and Next between the four steps of one task. */
export function stepNavHTML(I, progress, task) {
  const at = STEPS.findIndex((s) => s.id === taskStep(progress, task.id));
  const prev = STEPS[at - 1];
  const next = STEPS[at + 1];
  return html`<div class="am-stepnav" data-am-stepnav>
    ${prev ? html`<button type="button" class="btn" data-am-jump="${prev.anchor}">← ${I.T("Back", "Atrás")}</button>` : html`<span></span>`}
    ${next ? html`<button type="button" class="btn btn-primary" data-am-jump="${next.anchor}">${I.T(`Next: ${next.en}`, `Siguiente: ${next.es}`)} →</button>` : ""}
  </div>`;
}

/** The four-step path at the top of a task, with its WIDA Key Language Use. */
export function pathHTML(I, progress, task) {
  const st = pathState(progress, task.id);
  const n = Object.values(st).filter(Boolean).length;
  const use = keyUseOf(task);
  const now = taskStep(progress, task.id);
  return html`<nav class="am-path" data-am-path aria-label="${I.S("Language path for this task", "Ruta de lenguaje de esta tarea")}">
    <ol>
      ${STEPS.map(
        (s, i) => html`<li class="am-path-step d-${s.id}${st[s.id] ? " is-done" : ""}${s.id === now ? " is-now" : ""}">
          <a href="#${s.anchor}" data-am-jump="${s.anchor}" ${s.id === now ? raw('aria-current="step"') : ""}
            ><span class="am-path-dot" aria-hidden="true">${st[s.id] ? "✓" : s.icon}</span
            ><span class="am-path-label"><small>${i + 1}</small> ${I.T(s.en, s.es)}</span
            >${st[s.id] ? html`<span class="visually-hidden">${I.S(" (done)", " (hecho)")}</span>` : ""}</a
          >
        </li>`,
      )}
    </ol>
    <p class="am-path-meta">
      <span class="am-use" title="${I.S("WIDA Key Language Use", "Uso clave del lenguaje de WIDA")}"
        >${I.T("Language use:", "Uso del lenguaje:")} <strong>${I.T(use.en, use.es)}</strong></span
      >
      <span class="am-path-count" aria-live="polite">${I.T(`${n} of 4 skills`, `${n} de 4 destrezas`)}${n === 4 ? " ⭐" : ""}</span>
    </p>
  </nav>`;
}

const artButton = (I, c, attrs, right = false) =>
  html`<button type="button" class="am-pick-art${right ? " is-right" : ""}" ${raw(attrs)}${right ? raw(' aria-pressed="true"') : ""} aria-label="${I.S(c.title.en, c.title.es)}"
    ><span class="am-pick-thumb" aria-hidden="true">${raw(artSVG(c.id))}</span
    ><span class="am-pick-name" lang="en">${c.title.en}</span></button
  >`;

/** Words of a passage as spans carrying their character offsets, so speech can highlight along. */
const karaoke = (text) => {
  let at = 0;
  return String(text)
    .split(/(\s+)/)
    .map((tok) => {
      const start = at;
      at += tok.length;
      return /\s/.test(tok) || !tok ? tok : `<span class="am-kw" data-c="${start}">${tok.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}</span>`;
    })
    .join("");
};

function listenCardHTML(I, band, task, done) {
  const it = listenItem(band, task);
  if (!it) return "";
  return html`<section class="am-warm-card d-listen${done ? " is-done" : ""}" id="amListen" data-am-listen="${task.id}" data-target="${it.targetId}" aria-labelledby="amListenTitle">
    <header>
      <span class="am-warm-ico" aria-hidden="true">👂</span>
      <div>
        <p class="am-warm-step">${I.T("Step 1 · Listening", "Paso 1 · Escuchar")}</p>
        <h3 id="amListenTitle">${I.T("Which artwork is the docent describing?", "¿Qué obra describe la guía?")}</h3>
      </div>
    </header>
    <div class="am-warm-play">
      <button type="button" class="btn btn-primary" data-am-play="listen" ${canSpeak() ? "" : raw("disabled")}>▶ ${I.T("Listen", "Escuchar")}</button>
      <button type="button" class="ghost small" data-am-play="listen" data-rate="0.7" ${canSpeak() ? "" : raw("disabled")}>🐢 ${I.T("Slower", "Más lento")}</button>
      <button type="button" class="ghost small" data-am-transcript aria-expanded="${done || !canSpeak() ? "true" : "false"}">${I.T("Show the words", "Mostrar las palabras")}</button>
    </div>
    <p class="am-transcript" lang="en" data-am-script ${done || !canSpeak() ? "" : raw("hidden")}>${raw(karaoke(it.script.en))}</p>
    <p class="am-fine">${I.T("Listen for colors, shapes and things. Then tap the picture.", "Escucha colores, formas y cosas. Luego toca la imagen.")}</p>
    <div class="am-pick-grid" role="group" aria-label="${I.S("Artworks", "Obras")}">
      ${it.choices.map((c) => artButton(I, c, `data-am-pick-listen="${c.id}"`, done && c.id === it.targetId))}
    </div>
    <p class="am-warm-fb" role="status" aria-live="polite">${done ? I.T("✓ You heard it. Listening counted.", "✓ Lo escuchaste. Escuchar contado.") : ""}</p>
  </section>`;
}

function readCardHTML(I, band, task, done) {
  const it = readItem(band, task);
  if (!it) return "";
  const heading = it.kind === "cloze"
    ? I.T("Read the museum card. Which word fits the blank?", "Lee la ficha del museo. ¿Qué palabra va en el espacio?")
    : I.T("Read the museum card. Which artwork is it about?", "Lee la ficha del museo. ¿De qué obra habla?");
  const passage = it.kind === "cloze"
    ? html`<p class="am-passage" lang="en" data-am-passage>${it.before}<span class="am-blank${done ? " is-filled" : ""}" data-am-blank>${done ? it.answer : html`<span aria-hidden="true">_____</span><span class="visually-hidden">${I.S("blank", "espacio")}</span>`}</span>${it.after}</p>`
    : html`<p class="am-passage" lang="en" data-am-passage>${it.full}</p>`;
  return html`<section class="am-warm-card d-read${done ? " is-done" : ""}" id="amRead" data-am-read="${task.id}" data-answer="${it.kind === "cloze" ? it.answer : it.artId}" aria-labelledby="amReadTitle">
    <header>
      <span class="am-warm-ico" aria-hidden="true">📖</span>
      <div>
        <p class="am-warm-step">${I.T("Step 2 · Reading", "Paso 2 · Leer")}</p>
        <h3 id="amReadTitle">${heading}</h3>
      </div>
    </header>
    ${passage}
    <div class="${it.kind === "cloze" ? "am-pick-words" : "am-pick-grid"}" role="group" aria-label="${I.S("Choices", "Opciones")}">
      ${it.kind === "cloze"
        ? it.choices.map((c) => html`<button type="button" class="am-pick-word${done && isRight(it.answer, c) ? " is-right" : ""}" data-am-pick-read="${c}" lang="en">${c}</button>`)
        : it.choices.map((c) => artButton(I, c, `data-am-pick-read="${c.id}"`, done && c.id === it.artId))}
    </div>
    <div class="am-warm-play">
      <button type="button" class="ghost small" data-am-play="read" ${done && canSpeak() ? "" : raw("hidden")}>🔊 ${I.T("Hear it and follow along", "Escúchalo y sigue la lectura")}</button>
    </div>
    <p class="am-warm-fb" role="status" aria-live="polite">${done ? I.T("✓ Read and understood. Reading counted.", "✓ Leído y entendido. Leer contado.") : ""}</p>
  </section>`;
}

/** Steps 1 and 2 of the path: the listening and reading checks for this task. */
export function warmupHTML(I, band, task, progress) {
  const st = pathState(progress, task.id);
  return html`<div class="am-warm" data-am-warm="${task.id}">
    ${listenCardHTML(I, band, task, st.listen)}${readCardHTML(I, band, task, st.read)}
  </div>`;
}

/** The live meter under the writing box: words against the target and the art words used. */
export function meterHTML(I, band, task, tier, text) {
  const m = writingMeter(band, task, tier, text);
  const minPct = Math.round((m.minWords / m.targetWords) * 100);
  return html`<div class="am-meter" data-am-meter="${task.id}">
    <div class="am-meter-bar${m.words >= m.minWords ? " is-enough" : ""}" role="meter" aria-valuemin="0" aria-valuemax="${m.targetWords}" aria-valuenow="${Math.min(m.words, m.targetWords)}" aria-label="${I.S("Words written", "Palabras escritas")}">
      <span class="am-meter-fill" style="width:${m.pct}%"></span><span class="am-meter-min" style="left:${minPct}%" aria-hidden="true"></span>
    </div>
    <p class="am-meter-copy">
      <strong>${I.T(`${m.words} words`, `${m.words} palabras`)}</strong>
      <span>${m.words >= m.targetWords ? I.T("You did it!", "¡Lo lograste!") : m.words >= m.minWords ? I.T(`Enough to check. Goal: ${m.targetWords}.`, `Suficiente para revisar. Meta: ${m.targetWords}.`) : I.T(`${m.minWords - m.words} more to check`, `${m.minWords - m.words} más para revisar`)}</span>
    </p>
    ${m.vocab.length ? html`<ul class="am-meter-words" aria-label="${I.S(`Art words used: ${m.used.length} of ${m.vocab.length}`, `Palabras de arte usadas: ${m.used.length} de ${m.vocab.length}`)}">
      ${m.vocab.map((v) => html`<li class="${m.used.includes(v) ? "is-used" : ""}" lang="en">${m.used.includes(v) ? "✓ " : ""}${v}</li>`)}
    </ul>` : ""}
  </div>`;
}

/** The lobby's Language Passport: the four domains across every task in this grade band, and the next best step. */
export function passportHTML(I, band, progress, hrefFor) {
  const t = domainTotals(band, progress);
  const next = t.next ? STEPS.find((s) => s.id === t.next) : null;
  const room = next ? roomOf(band, t[t.next].first.roomId) : null;
  return html`<section class="am-passport" aria-labelledby="amPassportTitle">
    <div class="am-passport-head">
      <div>
        <p class="am-kicker">${I.T("Language Passport · WIDA domains", "Pasaporte de lenguaje · dominios de WIDA")}</p>
        <h2 id="amPassportTitle">${I.T("Listen, read, speak and write about art", "Escucha, lee, habla y escribe sobre arte")}</h2>
        <p class="am-fine">${I.T(`Every task has four steps. ${t.full} of ${t.total} tasks have all four.`, `Cada tarea tiene cuatro pasos. ${t.full} de ${t.total} tareas tienen los cuatro.`)}</p>
      </div>
      ${next && room
        ? html`<a class="btn btn-primary am-passport-next" href="${hrefFor(band, room.id, t[t.next].first.index + 1)}#${next.anchor}">${next.icon} ${I.T(`Next: ${next.en} in ${room.title.en}`, `Siguiente: ${next.es} en ${room.title.es}`)}</a>`
        : html`<span class="am-status">${I.T("All four skills, every task ⭐", "Las cuatro destrezas, todas las tareas ⭐")}</span>`}
    </div>
    <ul class="am-passport-grid">
      ${STEPS.map((s) => {
        const d = t[s.id];
        const pct = d.total ? Math.round((d.count / d.total) * 100) : 0;
        return html`<li class="am-passport-cell d-${s.id}">
          <span class="am-passport-ico" aria-hidden="true">${s.icon}</span>
          <strong>${I.T({ listen: "Listening", read: "Reading", speak: "Speaking", write: "Writing" }[s.id], { listen: "Escuchar", read: "Leer", speak: "Hablar", write: "Escribir" }[s.id])}</strong>
          <progress max="${d.total}" value="${d.count}" aria-label="${I.S(`${s.en}: ${d.count} of ${d.total} tasks`, `${s.es}: ${d.count} de ${d.total} tareas`)}">${pct}%</progress>
          <small>${I.T(`${d.count} of ${d.total} tasks`, `${d.count} de ${d.total} tareas`)}</small>
        </li>`;
      })}
    </ul>
  </section>`;
}

/** Wire the path, the two checks, read-along speech and the meter for the task on screen. */
export function mountDomains(host, ctx, band, room, h, I) {
  const lang = I.mode === "es" ? "es" : "en";
  const say = (en, es) => (lang === "es" ? es : en);
  let karaokeOn = null;

  const refreshPath = (task) => {
    const nav = host.querySelector("[data-am-path]");
    if (nav) nav.outerHTML = toHtml(pathHTML(I, h.load(band), task));
    const steps = host.querySelector("[data-am-stepnav]");
    if (steps) steps.outerHTML = toHtml(stepNavHTML(I, h.load(band), task));
  };
  const record = (task, domain) => {
    const p = h.load(band);
    const warm = addWarm(p.lab.warm, task.id, domain);
    if (warm !== p.lab.warm) h.save(band, { ...p, lab: { ...p.lab, warm } });
    markDomain(h, band, room.id, domain, I);
    refreshPath(task);
  };
  const taskOf = (el) => room.tasks.find((t) => t.id === el?.dataset.amListen || t.id === el?.dataset.amRead);

  const play = async (card, text, rate) => {
    stopSpeech();
    const words = [...card.querySelectorAll(".am-kw")];
    karaokeOn = card;
    card.classList.add("is-playing");
    await speak(text, {
      rate,
      onBoundary: ({ charIndex }) => {
        if (karaokeOn !== card) return;
        let cur = null;
        for (const w of words) if (Number(w.dataset.c) <= charIndex) cur = w;
        for (const w of words) w.classList.toggle("is-now", w === cur);
      },
    });
    card.classList.remove("is-playing");
    for (const w of words) w.classList.remove("is-now");
  };

  host.addEventListener("click", (event) => {
    const jump = event.target.closest("[data-am-jump]");
    if (jump) {
      const target = host.querySelector(`#${jump.dataset.amJump}`);
      const box = host.querySelector(".am-task[data-am-step]");
      if (target && box) {
        event.preventDefault();
        stopSpeech();
        const step = STEPS.find((s) => s.anchor === jump.dataset.amJump).id;
        const task = room.tasks.find((t) => t.id === box.dataset.amTask);
        openStep.set(task.id, step);
        box.dataset.amStep = step;
        refreshPath(task);
        target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
      return;
    }
    const playBtn = event.target.closest("[data-am-play]");
    if (playBtn) {
      const card = playBtn.closest(".am-warm-card");
      const task = taskOf(card);
      if (!task) return;
      if (playBtn.dataset.amPlay === "listen") play(card, listenItem(band, task).script.en, Number(playBtn.dataset.rate) || undefined);
      else {
        const it = readItem(band, task);
        const p = card.querySelector("[data-am-passage]");
        if (p && !p.querySelector(".am-kw")) p.innerHTML = karaoke(it.full);
        play(card, it.full);
      }
      return;
    }
    const tr = event.target.closest("[data-am-transcript]");
    if (tr) {
      const open = tr.getAttribute("aria-expanded") !== "true";
      tr.setAttribute("aria-expanded", String(open));
      tr.closest(".am-warm-card").querySelector("[data-am-script]").hidden = !open;
      return;
    }
    const pickL = event.target.closest("[data-am-pick-listen]");
    if (pickL) {
      const card = pickL.closest("[data-am-listen]");
      const task = taskOf(card);
      const fb = card.querySelector(".am-warm-fb");
      if (pickL.dataset.amPickListen === card.dataset.target) {
        pickL.classList.add("is-right");
        pickL.setAttribute("aria-pressed", "true");
        card.classList.add("is-done");
        fb.textContent = say("✓ You heard it. Listening counted.", "✓ Lo escuchaste. Escuchar contado.");
        record(task, "listen");
      } else {
        pickL.classList.add("is-wrong");
        pickL.setAttribute("aria-disabled", "true");
        fb.textContent = say("Not that one. Listen again for the colors and shapes.", "Esa no. Escucha otra vez los colores y las formas.");
      }
      return;
    }
    const pickR = event.target.closest("[data-am-pick-read]");
    if (pickR) {
      const card = pickR.closest("[data-am-read]");
      const task = taskOf(card);
      const fb = card.querySelector(".am-warm-fb");
      if (isRight(card.dataset.answer, pickR.dataset.amPickRead)) {
        pickR.classList.add("is-right");
        const blank = card.querySelector("[data-am-blank]");
        if (blank) {
          blank.textContent = card.dataset.answer;
          blank.classList.add("is-filled");
        }
        card.classList.add("is-done");
        const hear = card.querySelector('[data-am-play="read"]');
        if (hear && canSpeak()) hear.hidden = false;
        fb.textContent = say("✓ Read and understood. Reading counted.", "✓ Leído y entendido. Leer contado.");
        record(task, "read");
      } else {
        pickR.classList.add("is-wrong");
        pickR.setAttribute("aria-disabled", "true");
        fb.textContent = say("Read the sentence again. Which word makes sense with the words around it?", "Lee la oración otra vez. ¿Qué palabra tiene sentido con las palabras de alrededor?");
      }
    }
  });

  host.addEventListener("input", (event) => {
    const box = event.target.closest("[data-am-text]");
    if (!box) return;
    const task = room.tasks.find((t) => t.id === box.dataset.amText);
    const meter = host.querySelector(`[data-am-meter="${CSS.escape(box.dataset.amText)}"]`);
    if (task && meter) meter.outerHTML = toHtml(meterHTML(I, band, task, h.load(band).tier, box.value));
  });

  return () => {
    karaokeOn = null;
    stopSpeech();
  };
}

/** Refresh the path after the view's own handlers record a spoken or written answer (no full re-render needed). */
export function refreshPathFor(band, roomId, taskId, h, I) {
  const room = roomOf(band, roomId);
  const task = room?.tasks.find((t) => t.id === taskId);
  const nav = document.querySelector("[data-am-path]");
  if (task && nav) nav.outerHTML = toHtml(pathHTML(I, h.load(band), task));
}
