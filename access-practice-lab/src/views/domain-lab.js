// Context Lab (/domain-lab[/<Domain>[/<taskId>]]): context activities for the four ACCESS domains, Grades 3-5
// and 6-8, inside the Practice Lab's routing, band choice, language modes and Save/Resume prefix.
//   Listening  animated SVG context scenes played with the lab's read-aloud; the outcome shows only after a right answer
//   Speaking   a conversation partner (the Future Language partner, Rive over SVG), turn-taking, fading frames,
//              the lab's local recorder, and a self-check (nothing is scored or uploaded)
//   Reading    text first, then an informational graphic the learner builds from the text
//   Writing    The Writing Revolution planning moves; the learner writes every word
import { directionsCardHTML, wireHintLadders } from "../activity-kit.js";
import { crumbsHTML } from "../components.js";
import {
  checkListening,
  checkReading,
  moveItem,
  startOrder,
  writingComplete,
  DL_DOMAINS,
} from "../domain-lab/model.js";
import {
  checklistHTML,
  listeningHTML,
  readingHTML,
  speakingHTML,
  writingHTML,
  writingText,
} from "../domain-lab/panels.js";
import {
  findTask,
  labBand,
  resetTask,
  saveTaskState,
  taskState,
  tasksFor,
} from "../domain-lab/store.js";
import { speakAsCharacter, startPartnerRive } from "../future-language/partner-rive.js";
import { i18nFor } from "../i18n.js";
import { speak } from "../speech.js";
import { dioramaHTML, glyphSVG, questArtSVG } from "../domain-lab/scenes.js";
import { studioEmblemString } from "../domain-studios/stage-3d.js";
import { disposeMyTools, helpForLevel, levelClick, levelHTML, mountMyTools, toolsSlot } from "../my-tools.js";
import { BASE, announce, ensureStylesheet, html, icon, raw, toHtml } from "../util.js";

const DOMAIN_ES = {
  Listening: "Escuchar",
  Speaking: "Hablar",
  Reading: "Leer",
  Writing: "Escribir",
};
const DOMAIN_ICON = {
  Listening: "listening",
  Speaking: "speaking",
  Reading: "reading",
  Writing: "writing",
};
const DOMAIN_LEAD = {
  Listening: [
    "Watch a scene, listen to the message, then answer. The picture never gives the answer away.",
    "Mira una escena, escucha el mensaje y responde. La imagen nunca da la respuesta.",
  ],
  Speaking: [
    "Talk with a partner. Take turns. Sentence starters help you at first.",
    "Habla con un compañero. Tomen turnos. Los inicios de oración te ayudan al principio.",
  ],
  Reading: [
    "Read the text first, then build a graphic from it.",
    "Lee primero el texto y luego construye un gráfico con él.",
  ],
  Writing: [
    "Plan with a writing move, then write your own sentences.",
    "Planea con una estrategia de escritura y luego escribe tus propias oraciones.",
  ],
};
const KIND_HOW = {
  scene: [
    "Press Play the message. Watch the scene while you listen.",
    "Choose your answer, or move the steps into order.",
    "Press Check.",
  ],
  partner: [
    "Hear your partner.",
    "Rehearse with a frame if you want.",
    "Record your answer or say it aloud, then do the self-check.",
  ],
  reading: [
    "Read the whole text.",
    "Choose what goes in each part of the graphic.",
    "Press Check. Change any part marked ✗.",
  ],
  writing: [
    "Plan with notes in each box.",
    "Write your sentence or paragraph.",
    "Watch the checklist, then press Check my writing.",
  ],
};

const COACH_START = {
  Listening: ["You can replay the message and take your time.", "Puedes volver a escuchar el mensaje y tomarte tu tiempo."],
  Reading: ["Look back at the text whenever you need evidence.", "Vuelve al texto cuando necesites buscar evidencia."],
  Speaking: ["Rehearse first, or say your answer without recording.", "Ensaya primero o di tu respuesta sin grabarla."],
  Writing: ["Use your notes to help build each sentence.", "Usa tus notas para ayudarte a escribir cada oración."],
};

export const dlHref = (domain, id) =>
  `${BASE}/domain-lab${domain ? `/${encodeURIComponent(domain)}` : ""}${id ? `/${encodeURIComponent(id)}` : ""}`;
const domainOf = (route) => (DL_DOMAINS.includes(route.labDomain) ? route.labDomain : "");
const howKey = (task) =>
  task.domain === "Listening"
    ? "scene"
    : task.domain === "Speaking"
      ? "partner"
      : task.domain === "Reading"
        ? "reading"
        : "writing";

function statusOf(band, task) {
  const s = taskState(band, task.id);
  if (s.done) return "done";
  return s.tries || s.read || s.played || s.turn || Object.keys(s.text).length ? "started" : "new";
}

// The WIDA Key Language Use each activity practices (named on completion; never a score or a level).
const KLU = {
  Narrate: ["Narrate", "Narrar", "telling what happened, in order", "contar lo que pasó, en orden"],
  Inform: ["Inform", "Informar", "giving clear facts about a topic", "dar datos claros sobre un tema"],
  Explain: [
    "Explain",
    "Explicar",
    "telling how or why something happens",
    "decir cómo o por qué pasa algo",
  ],
  Argue: [
    "Argue",
    "Argumentar",
    "taking a side and backing it with reasons",
    "tomar una postura y apoyarla con razones",
  ],
};
const KLU_BY_ID = {
  "g35-talk-lunchbox": "Inform",
  "g35-talk-plants": "Explain",
  "g35-talk-book": "Argue",
  "g68-talk-counselor": "Explain",
  "g68-talk-debate": "Argue",
  "g68-talk-lab-partner": "Explain",
  "g68-read-erie-canal": "Narrate",
  "g35-write-revise": "Narrate",
  "g68-write-revise": "Inform",
};
const KLU_BY_KIND = {
  "Classroom announcement": "Inform",
  "Science demonstration": "Explain",
  "Multistep directions": "Inform",
  "Collaborative problem solving": "Explain",
  "Reading:process": "Explain",
  "Reading:sequence": "Explain",
  "Reading:causeEffect": "Explain",
  "Reading:structure": "Inform",
  "Reading:vocab": "Inform",
  "Writing:expand": "Inform",
  "Writing:bbs": "Argue",
  "Writing:appositive": "Inform",
  "Writing:sequence": "Explain",
  "Writing:spo": "Argue",
  "Writing:claim": "Argue",
};
export const kluFor = (task) =>
  task.klu ||
  KLU_BY_ID[task.id] ||
  KLU_BY_KIND[task.domain === "Listening" ? task.context : `${task.domain}:${task.kind}`] ||
  "Inform";

const KIND_LABEL = {
  "Reading:process": ["Process diagram", "Diagrama de proceso"],
  "Reading:sequence": ["Timeline", "Línea de tiempo"],
  "Reading:causeEffect": ["Cause and effect", "Causa y efecto"],
  "Reading:structure": ["How the text is built", "Cómo está hecho el texto"],
  "Reading:vocab": ["Word meanings", "Significado de palabras"],
  "Writing:expand": ["Sentence expansion", "Ampliar una oración"],
  "Writing:bbs": ["Because, but, so", "Because, but, so (porque, pero, así que)"],
  "Writing:appositive": ["Appositive", "Aposición"],
  "Writing:sequence": ["Time-order paragraph", "Párrafo en orden de tiempo"],
  "Writing:spo": ["Paragraph outline", "Esquema de párrafo"],
  "Writing:claim": ["Claim and evidence", "Afirmación y evidencia"],
  "Writing:revise": ["Revision", "Revisión"],
};
const kicker = (I, t) => {
  const k = KIND_LABEL[`${t.domain}:${t.kind}`];
  return k ? I.T(...k) : t.context || t.setting || t.kind;
};
const statusText = (I, st) =>
  st === "done"
    ? I.T("✓ Done", "✓ Hecha")
    : st === "started"
      ? I.T("Started", "Empezada")
      : I.T("New", "Nueva");

/** The one obvious next step: the first started activity, else the first new one, else practice again. */
function nextAction(band, list) {
  const withSt = list.map((t) => ({ t, st: statusOf(band, t) }));
  const pick =
    withSt.find((x) => x.st === "started") ||
    withSt.find((x) => x.st === "new") ||
    (withSt[0] ? { ...withSt[0], again: true } : null);
  return pick;
}

function nextHTML(I, band, list) {
  const nx = nextAction(band, list);
  if (!nx) return "";
  const { t, st, again } = nx;
  const verb = again
    ? I.T("Practice again", "Practicar otra vez")
    : st === "started"
      ? I.T("Continue", "Continuar")
      : I.T("Start", "Empezar");
  return html`<a class="dl-next d-${t.domain.toLowerCase()}" href="${dlHref(t.domain, t.id)}">
    <span class="dl-next-glyph">${raw(glyphSVG(t))}</span>
    <span class="dl-next-copy"
      ><span class="dl-next-verb">${verb}:</span> <strong>${I.T(t.title, t.titleEs)}</strong
      ><span class="dl-next-meta"
        >${I.T(t.domain, DOMAIN_ES[t.domain])} · ${I.T(t.goal, t.goalEs)}</span
      ></span
    >
    <span class="dl-next-go" aria-hidden="true">${icon("arrow-right")}</span>
  </a>`;
}

function questHTML(I, band) {
  return html`<a class="dl-quest" href="${BASE}/four-domains?grades=${band}">
    ${raw(questArtSVG())}
    <span class="dl-quest-copy">
      <strong>${I.T("Listen, Speak, Read, Write Quest", "Misión: escuchar, hablar, leer y escribir")}</strong>
      <span
        >${I.T("One school story, four steps: listen, speak, read, then write. What you hear helps you in the next step.", "Una historia de la escuela, cuatro pasos: escucha, habla, lee y luego escribe. Lo que oyes te ayuda en el próximo paso.")}</span
      >
      <span class="dl-quest-go"
        >${I.T("Start the quest", "Empezar la misión")} ${icon("arrow-right")}</span
      >
    </span>
  </a>`;
}

function cardHTML(I, band, t) {
  const st = statusOf(band, t);
  return html`<li>
    <a class="dl-card dl-tile is-${st}" href="${dlHref(t.domain, t.id)}"
      ><span class="dl-card-top"
        ><span class="dl-glyph">${raw(glyphSVG(t))}</span
        ><span class="dl-card-kicker">${kicker(I, t)}</span></span
      ><strong>${I.T(t.title, t.titleEs)}</strong><span>${I.T(t.goal, t.goalEs)}</span
      ><span class="dl-status is-${st}">${statusText(I, st)}</span></a
    >
  </li>`;
}

function hubHTML(ctx, I, band, only) {
  const tasks = tasksFor(band);
  const domains = only ? [only] : DL_DOMAINS;
  const shown = tasks.filter((t) => domains.includes(t.domain));
  return html`${crumbsHTML(
      [
        [I.S("Home", "Inicio"), `${BASE}/`],
        [I.S("Context Lab", "Laboratorio en contexto"), only ? dlHref() : null],
        ...(only ? [[I.S(only, DOMAIN_ES[only]), null]] : []),
      ],
      { i18n: I },
    )}
    <header class="dl-hero ${only ? `d-${only.toLowerCase()}` : "is-all"}" data-dl-parallax>
      <div class="dl-hero-copy">
        <p class="eyebrow">
          ${I.T(`Grades ${band.replace("-", "–")}`, `Grados ${band.replace("-", "–")}`)}
        </p>
        <h1 tabindex="-1">
          ${only ? I.T(`${only} in context`, `${DOMAIN_ES[only]} en contexto`) : I.T("Context Lab", "Laboratorio en contexto")}
        </h1>
        <p class="lead">
          ${only ? I.T(...DOMAIN_LEAD[only]) : I.T("Practice listening, speaking, reading and writing at school. Your work is saved on this device.", "Practica escuchar, hablar, leer y escribir en la escuela. Tu trabajo se guarda en este dispositivo.")}
        </p>
        <p class="fine">
          ${I.T("Change grades with the grade switch at the top of the page.", "Cambia de grado con el selector de grado arriba en la página.")}
        </p>
      </div>
      ${raw(dioramaHTML(only || "all"))}
    </header>
    <div class="dl-start ${only ? "is-single" : ""}">
      <section class="dl-start-next" aria-labelledby="dl-next-h">
        <h2 id="dl-next-h" class="dl-start-h">${I.T("Your next step", "Tu siguiente paso")}</h2>
        ${nextHTML(I, band, shown)}
      </section>
      ${only ? "" : questHTML(I, band)}
    </div>
    ${domains.map((d) => {
      const list = tasks.filter((t) => t.domain === d);
      const done = list.filter((t) => statusOf(band, t) === "done").length;
      return html`<section class="dl-domain d-${d.toLowerCase()}" aria-labelledby="dl-h-${d}">
        <div class="dl-domain-head-row"><div class="dl-domain-head">
          <h2 id="dl-h-${d}">
            ${only ? I.T("Activities", "Actividades") : html`<a href="${dlHref(d)}">${icon(DOMAIN_ICON[d])} ${I.T(d, DOMAIN_ES[d])}</a>`}
            <span class="dl-count"
              >${I.T(`${done} of ${list.length} done`, `${done} de ${list.length} hechas`)}</span
            >
          </h2>
          <span class="dl-meter" aria-hidden="true"
            ><span style="inline-size:${Math.round((done / Math.max(1, list.length)) * 100)}%"></span
          ></span>
        </div>
        ${raw(studioEmblemString(d, { progress: list.length ? done / list.length : 0, stage: done === list.length && list.length ? 3 : done > 0 ? 1 : 0 }))}</div>
        ${only ? "" : html`<p>${I.T(...DOMAIN_LEAD[d])}</p>`}
        <ul class="dl-cards">
          ${list.map((t) => cardHTML(I, band, t))}
        </ul>
      </section>`;
    })}
    ${only ? html`<div class="dl-quest-line">${questHTML(I, band)}</div>` : ""}`;
}

/** Shown once an activity is finished: a short celebration and the Key Language Use practiced. No score. */
function celebrateHTML(I, task) {
  const [en, es, whatEn, whatEs] = KLU[kluFor(task)];
  return html`<section class="dl-celebrate" aria-labelledby="dl-cel-h">
    <span class="dl-burst" aria-hidden="true"
      >${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => html`<i style="--k:${i}"></i>`)}</span
    >
    <h2 id="dl-cel-h">${I.T("You finished this activity", "Terminaste esta actividad")}</h2>
    <p>
      ${I.T("What you practiced:", "Lo que practicaste:")}
      <strong class="dl-klu">${I.T(en, es)}</strong> — ${I.T(whatEn, whatEs)}.
    </p>
  </section>`;
}

function dlStudioState(task, state) {
  if (task.domain === "Listening") return { plays: state.played || 0, clues: state.hints || 0, answered: Boolean(state.pick || state.order?.length), checked: Boolean(state.checked), solved: Boolean(state.solved || state.done) };
  if (task.domain === "Reading") {
    const pins = Object.values(state.picks || {}).filter(Boolean).length;
    return { read: Boolean(state.read), pins, answered: pins > 0 || Boolean(state.order?.length), checked: Boolean(state.checked), solved: Boolean(state.solved || state.done) };
  }
  if (task.domain === "Speaking") {
    const turns = Object.values(state.turns || {});
    const checks = turns.reduce((n, t) => n + Object.values(t?.checks || {}).filter(Boolean).length, 0);
    return { planned: (state.turn || 0) > 0 || turns.length > 0, rehearsed: turns.some((t) => t?.aloud), turns: turns.filter((t) => t?.recorded || t?.aloud).length, checks, solved: Boolean(state.done) };
  }
  return { text: writingText(task, state), planned: Object.values(state.text || {}).some((v) => String(v || "").trim()), checked: Boolean(state.checked), solved: Boolean(state.solved || state.done) };
}

const openPracticeSupport = new Set();

function taskHTML(ctx, I, band, task) {
  const state = taskState(band, task.id);
  if ((task.answerType === "order" || task.kind === "sequence") && !state.order) {
    const ids = (task.steps || task.events).map((x) => x.id);
    state.order = startOrder(ids, task.id.length * 31 + ids.length);
    saveTaskState(band, task.id, state);
  }
  const body =
    task.domain === "Listening"
      ? listeningHTML(I, task, state, { rate: ctx.prefs.rate || 0.9 })
      : task.domain === "Reading"
        ? readingHTML(I, task, state)
        : task.domain === "Speaking"
          ? speakingHTML(I, task, state)
          : writingHTML(I, task, state);
  const list = tasksFor(band).filter((t) => t.domain === task.domain);
  const i = list.indexOf(task);
  const next = list[i + 1];
  return html`${crumbsHTML(
      [
        [I.S("Home", "Inicio"), `${BASE}/`],
        [I.S("Context Lab", "Laboratorio en contexto"), dlHref()],
        [I.S(task.domain, DOMAIN_ES[task.domain]), dlHref(task.domain)],
        [task.title, null],
      ],
      { i18n: I },
    )}
    <article class="dl-task d-${task.domain.toLowerCase()}" data-dl-task="${task.id}">
      <header class="dl-task-head" data-dl-parallax>
        <div class="dl-task-head-copy">
          <p class="eyebrow">
            ${I.T(task.domain, DOMAIN_ES[task.domain])} ·
            ${task.context || task.setting ? html`${task.context || task.setting} ·` : html`${kicker(I, task)} ·`}
            ${I.T(`Activity ${i + 1} of ${list.length}`, `Actividad ${i + 1} de ${list.length}`)}
          </p>
          <h1 tabindex="-1">${I.T(task.title, task.titleEs)}</h1>
          <ol class="dl-steps" aria-label="${I.S(`Activity ${i + 1} of ${list.length}`, `Actividad ${i + 1} de ${list.length}`)}">
            ${list.map((t, k) => html`<li class="${k === i ? "is-here" : statusOf(band, t) === "done" ? "is-done" : ""}" ${k === i ? raw('aria-current="step"') : ""}><span class="visually-hidden">${I.T(t.title, t.titleEs)}: ${k === i ? I.T("this activity", "esta actividad") : statusText(I, statusOf(band, t))}</span></li>`)}
          </ol>
        </div>
        ${raw(dioramaHTML(task.domain))}
      </header>
      <details class="dl-practice-support" ${openPracticeSupport.has(task.id) ? raw("open") : ""}>
        <summary>${I.T("Optional practice supports", "Apoyos opcionales para practicar")}</summary>
        <div class="dl-practice-support-body">${levelHTML(I)}${toolsSlot()}</div>
      </details>
      <div class="dl-coach-slot" data-dl-coach data-domain="${task.domain.toLowerCase()}" data-mood="${state.done || state.solved ? "celebrate" : state.checked && !state.solved ? "retry" : state.hints > 0 ? "hint" : state.played > 0 || state.read ? "thinking" : "ready"}" data-progress="${Math.round(((i + (state.done ? 1 : 0.25)) / Math.max(1, list.length)) * 100)}" data-msg="${state.done || state.solved ? I.S("Great language work! You completed this activity.", "¡Excelente trabajo! Completaste esta actividad.") : state.checked && !state.solved ? I.S("Good try! Read the feedback. Then fix your answer.", "¡Buen intento! Lee los comentarios. Luego corrige tu respuesta.") : I.S(...COACH_START[task.domain])}"></div>
      ${directionsCardHTML(I, { doThis: I.S(task.goal, task.goalEs), how: KIND_HOW[howKey(task)], id: `dl-dir-${task.id}` })}
      ${body}
      ${state.done ? celebrateHTML(I, task) : ""}
      <nav class="dl-nav" aria-label="${I.S("Activity navigation", "Navegación de actividades")}">
        <a class="btn btn-secondary" href="${dlHref(task.domain)}"
          >${icon("arrow-left")}
          ${I.T(`All ${task.domain} activities`, `Todas las actividades de ${DOMAIN_ES[task.domain]}`)}</a
        >
        ${next ? html`<a class="btn" href="${dlHref(task.domain, next.id)}">${I.T("Next activity", "Siguiente actividad")} ${icon("arrow-right")}</a>` : ""}
      </nav>
    </article>`;
}

export async function render(ctx) {
  await Promise.all([ensureStylesheet("domain-lab.css"), ensureStylesheet("domain-studios-3d.css"), ensureStylesheet("../shared/activity-tools/activity-tools.css")]);
  const I = i18nFor(ctx);
  const band = labBand(ctx.band);
  const domain = domainOf(ctx.route);
  const task = ctx.route.labId ? findTask(band, ctx.route.labId) : null;
  if (ctx.route.labId && !task)
    return {
      title: I.S("Activity not found", "Actividad no encontrada"),
      html: html`<section class="panel">
        <h1 tabindex="-1">
          ${I.T("That activity is not in this grade band.", "Esa actividad no está en este grupo de grados.")}
        </h1>
        <p>
          <a class="btn" href="${dlHref(domain)}"
            >${I.T("See the activities", "Ver las actividades")}</a
          >
        </p>
      </section>`,
    };
  if (task) return { title: I.S(task.title, task.titleEs), html: taskHTML(ctx, I, band, task) };
  return {
    title: I.S("Context Lab", "Laboratorio en contexto"),
    html: hubHTML(ctx, I, band, domain),
  };
}

// ── events ───────────────────────────────────────────────────────────────────
function current(ctx) {
  const band = labBand(ctx.band);
  const task = ctx.route.labId ? findTask(band, ctx.route.labId) : null;
  return task ? { band, task, state: taskState(band, task.id) } : null;
}
async function rerenderTo(ctx, selector) {
  await ctx.rerender();
  if (selector) document.querySelector(selector)?.focus({ preventScroll: false });
}

export function onListen(key) {
  // Called by the shell when a listen button plays; mark the scene as playing and count the play.
  const article = document.querySelector("[data-dl-task]");
  if (!article || !key.startsWith("dl-")) return;
  const wrap = document.querySelector(".dl-scene-wrap");
  wrap?.classList.add("is-playing");
  watchPlayer(wrap, key);
  dlCoach?.setMood("listening");
  dlCoach?.setTalking(true);
  lastCtx && bump(lastCtx);
}
let lastCtx = null;
let playerWatch = null;
/** The speaker "talks" (rings, mouth) only while the shell marks the player as playing; then it rests. */
function watchPlayer(wrap, key) {
  playerWatch?.disconnect();
  const player = document.querySelector(`.listen-player[data-player="${CSS.escape(key)}"]`);
  if (!wrap || !player || typeof MutationObserver === "undefined") return;
  const stop = () => {
    wrap.classList.remove("is-playing");
    dlCoach?.setTalking(false);
    playerWatch?.disconnect();
    playerWatch = null;
  };
  playerWatch = new MutationObserver(() => {
    if (!player.isConnected || !player.classList.contains("is-playing")) stop();
  });
  playerWatch.observe(player, { attributes: true, attributeFilter: ["class"] });
}

const motionOK = () =>
  document.documentElement.dataset.a11yMotion !== "reduce" &&
  !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Pointer depth: cards tilt toward the pointer and the header diorama layers shift (no motion when reduced). */
function wireDepth(root) {
  if (root.dataset.dlDepth) return;
  root.dataset.dlDepth = "1";
  root.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !motionOK()) return;
    const tile = e.target.closest?.(".dl-tile, .dl-next, .dl-quest");
    if (tile) {
      const r = tile.getBoundingClientRect();
      tile.style.setProperty("--tx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      tile.style.setProperty("--ty", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    }
    const scene = root.querySelector("[data-dl-parallax]");
    if (scene) {
      const r = scene.getBoundingClientRect();
      if (e.clientY > r.bottom + 200) return;
      scene.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      scene.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    }
  });
  root.addEventListener(
    "pointerout",
    (e) => {
      const tile = e.target.closest?.(".dl-tile, .dl-next, .dl-quest");
      if (tile && !tile.contains(e.relatedTarget)) {
        tile.style.removeProperty("--tx");
        tile.style.removeProperty("--ty");
      }
    },
    { passive: true },
  );
}

function bump(ctx) {
  const cur = current(ctx);
  if (!cur || cur.task.domain !== "Listening") return;
  cur.state.played += 1;
  saveTaskState(cur.band, cur.task.id, cur.state);
}

export function onRecorded(key, ctx) {
  const cur = current(ctx);
  if (!cur || cur.task.domain !== "Speaking") return;
  const n = Number(key.split("-t").pop());
  if (!Number.isInteger(n)) return;
  cur.state.turns[n] = { ...(cur.state.turns[n] || {}), recorded: true };
  saveTaskState(cur.band, cur.task.id, cur.state);
}

function judge(cur) {
  const { task, state } = cur;
  state.checked = true;
  state.tries += 1;
  if (task.domain === "Listening") state.solved = checkListening(task, state).ok;
  else if (task.domain === "Reading") state.solved = checkReading(task, state).ok;
  else if (task.domain === "Writing")
    state.solved = writingComplete(task, writingText(task, state));
  if (state.solved) state.done = true;
  return state.solved;
}

export async function onClick(e, ctx) {
  lastCtx = ctx;
  const t = e.target;
  const cur = current(ctx);
  if (!cur) return false;
  const { band, task, state } = cur;
  const I = i18nFor(ctx);
  const save = () => saveTaskState(band, task.id, state);
  const chosenLevel = levelClick(e);
  if (chosenLevel) {
    await rerenderTo(ctx, `[data-my-level="${chosenLevel}"]`);
    return true;
  }
  const pick = t.closest("[data-dl-pick]");
  if (pick) {
    state.pick = pick.dataset.dlPick;
    state.checked = false;
    save();
    await rerenderTo(ctx, `[data-dl-pick="${CSS.escape(state.pick)}"]`);
    return true;
  }
  const move = t.closest("[data-dl-move]");
  if (move) {
    const [id, dir] = move.dataset.dlMove.split(":");
    state.order = moveItem(state.order || [], id, Number(dir));
    state.checked = false;
    save();
    const pos = state.order.indexOf(id) + 1;
    announce(I.S(`Moved to position ${pos}.`, `Movido a la posición ${pos}.`), { toast: false });
    await ctx.rerender();
    const target =
      document.querySelector(
        `[data-dl-move="${CSS.escape(move.dataset.dlMove)}"]:not([disabled])`,
      ) || document.querySelector(`[data-dl-move="${CSS.escape(`${id}:${-Number(dir)}`)}"]`);
    target?.focus();
    if (task.domain === "Writing") refreshChecklist(I, task, state);
    return true;
  }
  if (t.closest("[data-dl-read]")) {
    state.read = true;
    save();
    await rerenderTo(ctx, "[data-dl-slot], [data-dl-move]");
    return true;
  }
  if (t.closest("[data-dl-check]")) {
    const ok = judge(cur);
    save();
    announce(
      ok
        ? I.S("Right. Well done.", "Correcto. Bien hecho.")
        : I.S("Not yet. Read the feedback.", "Todavía no. Lee la retroalimentación."),
      { toast: false },
    );
    await rerenderTo(ctx, "[data-dl-feedback]");
    return true;
  }
  if (t.closest("[data-dl-reset]")) {
    resetTask(band, task.id);
    await rerenderTo(ctx, "h1");
    return true;
  }
  const aloud = t.closest("[data-dl-aloud]");
  if (aloud) {
    const n = Number(aloud.dataset.dlAloud);
    state.turns[n] = { ...(state.turns[n] || {}), aloud: !(state.turns[n]?.aloud === true) };
    save();
    await rerenderTo(ctx, "[data-dl-aloud]");
    return true;
  }
  const nextTurn = t.closest("[data-dl-next-turn]");
  if (nextTurn) {
    const n = Number(nextTurn.dataset.dlNextTurn);
    if (n >= task.turns.length - 1) state.done = true;
    else state.turn = n + 1;
    save();
    await rerenderTo(ctx, state.done ? "[data-dl-feedback], h1" : "[data-dl-partner-say]");
    return true;
  }
  const say = t.closest("[data-dl-partner-say]");
  if (say) {
    const line = task.turns[Number(say.dataset.dlPartnerSay)]?.partner || "";
    speakAsCharacter(
      document.querySelector("[data-dl-partner]"),
      speak(line, { rate: ctx.prefs.rate || 0.9 }),
    );
    return true;
  }
  return false;
}

function refreshChecklist(I, task, state) {
  const box = document.querySelector("[data-dl-checklist]");
  if (box) box.innerHTML = toHtml(checklistHTML(I, task, writingText(task, state)));
}

export function onInput(e, ctx) {
  const el = e.target;
  if (!el.matches?.("[data-dl-text]")) return;
  const cur = current(ctx);
  if (!cur) return;
  cur.state.text[el.dataset.dlText] = el.value;
  if (cur.task.domain === "Writing") cur.state.checked = false;
  saveTaskState(cur.band, cur.task.id, cur.state);
  if (cur.task.domain === "Writing") refreshChecklist(i18nFor(ctx), cur.task, cur.state);
}

export async function onChange(e, ctx) {
  const el = e.target;
  const cur = current(ctx);
  if (!cur) return;
  if (el.matches?.("[data-dl-slot]")) {
    cur.state.picks[el.dataset.dlSlot] = el.value;
    cur.state.checked = false;
    saveTaskState(cur.band, cur.task.id, cur.state);
    await rerenderTo(ctx, `[data-dl-slot="${CSS.escape(el.dataset.dlSlot)}"]`);
  } else if (el.matches?.("[data-dl-selfcheck]")) {
    const n = Math.min(cur.state.turn, cur.task.turns.length - 1);
    const ts = cur.state.turns[n] || {};
    ts.checks = { ...(ts.checks || {}), [el.dataset.dlSelfcheck]: el.checked };
    cur.state.turns[n] = ts;
    saveTaskState(cur.band, cur.task.id, cur.state);
    await rerenderTo(ctx, `[data-dl-selfcheck="${CSS.escape(el.dataset.dlSelfcheck)}"]`);
  }
}

let dlCoach = null;
export function mount(root, ctx) {
  lastCtx = ctx;
  const now = current(ctx);
  if (now) {
    const { task } = now;
    const I = i18nFor(ctx);
    mountMyTools(root, I, { id: `dl-${task.id}`, words: task.vocabulary || [], frames: task.frames, domain: task.domain, omit: task.domain === "Speaking" ? ["say"] : [] });
    const support = root.querySelector(".dl-practice-support");
    support?.addEventListener("toggle", () => {
      if (support.open) openPracticeSupport.add(task.id);
      else openPracticeSupport.delete(task.id);
    });
    helpForLevel(root, I, `dl-${task.id}`, { folds: ".dl-task details:not(.dl-transcript)" });
  } else disposeMyTools();
  wireHintLadders(root, i18nFor(ctx));
  wireDepth(root);
  if (!root.dataset.dlHintWatch) {
    root.dataset.dlHintWatch = "1";
    root.addEventListener("ak:hint-used", (ev) => {
      const cur = lastCtx && current(lastCtx);
      if (!cur) return;
      cur.state.hints = Math.max(cur.state.hints, ev.detail?.used || 0);
      saveTaskState(cur.band, cur.task.id, cur.state);
      dlCoach?.setMood("hint");
    });
  }
  if (root.querySelector("[data-fl-char]")) startPartnerRive(root);
  dlCoach?.dispose();
  dlCoach = null;
  const coachHost = root.querySelector("[data-dl-coach]");
  if (coachHost) {
    import("/lp/assets/coach-stage.js")
      .then(({ mountCoach }) => {
        if (!coachHost.isConnected) return;
        dlCoach = mountCoach(coachHost, {
          domain: coachHost.dataset.domain || "reading",
          mood: coachHost.dataset.mood || "ready",
          progress: Number(coachHost.dataset.progress) || 20,
        });
        dlCoach.setMessage(coachHost.dataset.msg || "");
      })
      .catch(() => {});
  }
}

export function unmount() {
  playerWatch?.disconnect();
  playerWatch = null;
  dlCoach?.dispose();
  dlCoach = null;
  disposeMyTools();
}

