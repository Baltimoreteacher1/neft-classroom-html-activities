// English Essentials (/essentials): a calm, self-paced newcomer course. Course map → lesson (one item per screen)
// → stars → next lesson. A finished topic earns a sticker and a printable certificate. Progress stays on this device.
//   /essentials[?skill=Listening]          course map (a skill link marks where to start for that skill)
//   /essentials/<lessonId>[?review=1]      a lesson, or only the items missed last time
//   /essentials/certificate/<topicId|all>  printable certificate
// Content: src/content/essentials.js. Rules: src/essentials/engine.js. Item markup: src/essentials/items.js.
import { COURSE_PIC, LESSONS, LESSON_BY_ID, TOPICS, TOPIC_BY_ID } from "../content/essentials.js";
import {
  STORE_KEY,
  SCORED,
  courseDone,
  finishItem,
  isRight,
  lessonState,
  nextLesson,
  norm,
  readRecord,
  restartLesson,
  sentenceTiles,
  topicDone,
  topicStars,
  totalStars,
  writingChecks,
} from "../essentials/engine.js";
import { directionsOf, itemBodyHTML, picHTML } from "../essentials/items.js";
import { i18nFor } from "../i18n.js";
import * as rec from "../recorder.js";
import { playRecording } from "../speech.js";
import {
  BASE,
  CORE_DOMAINS,
  DOMAIN_META,
  announce,
  ensureStylesheet,
  html,
  icon,
  raw,
  storage,
  toHtml,
} from "../util.js";

const NAME_KEY = "accessPracticeLab:v1:essentials-name";
const load = () => readRecord(storage.get(STORE_KEY));
const save = (r) => storage.set(STORE_KEY, JSON.stringify(r));

// The screen the learner is on. Rebuilt whenever the route changes; events change it and repaint the stage only.
let S = null;
const freshUi = () => ({
  out: [],
  solved: false,
  misses: 0,
  sel: [],
  matched: [],
  first: null,
  word: null,
  text: "",
  checked: false,
  msg: null,
  showModel: false,
  reveal: false,
});

/** A solid star (the sprite's star is an outline, and a sprite symbol cannot be filled from CSS). */
const STAR = raw('<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17 6.6 19.9l1.1-6.1-4.5-4.2 6.1-.8z"/></svg>');

const RIGHT = [
  ["Yes! That's right.", "¡Sí! Correcto."],
  ["Great job!", "¡Muy bien!"],
  ["You got it!", "¡Lo lograste!"],
  ["Nice work!", "¡Buen trabajo!"],
];

/** A fresh screen for an item; a writing item picks up its saved draft. */
function uiFor(item) {
  const ui = freshUi();
  if (item?.kind === "write") ui.text = storage.get(`${STORE_KEY}:draft:${item.key}`) || "";
  return ui;
}

function itemOf(lesson, index) {
  const item = lesson.items[index];
  return item ? { ...item, key: `${lesson.id}.${index}` } : null;
}

// ---- course map -----------------------------------------------------------------------------------------------

function starsHTML(I, n, max = 3, cls = "") {
  return html`<span
    class="es-stars ${cls}"
    role="img"
    aria-label="${I.S(`${n} of ${max} stars`, `${n} de ${max} estrellas`)}"
    >${Array.from({ length: max }, (_, i) => html`<span class="es-star${i < n ? " is-on" : ""}">${STAR}</span>`)}</span
  >`;
}

function lessonRowHTML(I, lesson, r, skill, start) {
  const st = lessonState(r, lesson.id);
  const inProgress = !st.done && st.at > 0;
  const status = st.done
    ? starsHTML(I, st.best)
    : inProgress
      ? html`<span class="es-status"
          >${I.T(`${st.at} of ${lesson.items.length}`, `${st.at} de ${lesson.items.length}`)}</span
        >`
      : html`<span class="es-status"
          >${I.T(`${lesson.items.length} steps`, `${lesson.items.length} pasos`)}</span
        >`;
  const match = skill && lesson.skills.includes(skill);
  return html`<li
    class="es-lesson${st.done ? " is-done" : ""}${match ? " is-match" : ""}${start ? " is-start" : ""}"
  >
    <a href="${BASE}/essentials/${lesson.id}" data-es-lesson="${lesson.id}">
      <span class="es-lesson-ico" aria-hidden="true"
        >${icon(st.done ? "check" : inProgress ? "bookmark" : "play")}</span
      >
      <span class="es-lesson-body"
        ><strong lang="en">${lesson.en}</strong
        >${I.spanish || I.bilingual ? html`<span class="es-gloss" lang="es">${lesson.es}</span>` : ""}
        <span class="es-skills"
          >${lesson.skills.map((s) => html`<span class="es-skill is-${s.toLowerCase()}">${I.T(DOMAIN_META[s].name, DOMAIN_META[s].es)}</span>`)}</span
        ></span
      >
      ${start ? html`<span class="es-start-flag">${I.T("Start here", "Empieza aquí")}</span>` : status}
    </a>
  </li>`;
}

function topicHTML(I, topic, r, skill, startId) {
  const done = topicDone(r, topic);
  const stars = topicStars(r, topic);
  return html`<li class="es-topic${done ? " is-done" : ""}">
    <div class="es-topic-head">
      <span class="es-sticker${done ? " is-earned" : ""}">${picHTML(topic.pic, "")}</span>
      <div>
        <h2 lang="en">${topic.en}</h2>
        ${I.spanish || I.bilingual ? html`<p class="es-gloss" lang="es">${topic.es}</p>` : ""}
        <p class="es-topic-stars">
          ${starsHTML(I, stars ? 1 : 0, 1)}
          <span
            >${I.T(`${stars} of ${topic.lessons.length * 3} stars`, `${stars} de ${topic.lessons.length * 3} estrellas`)}</span
          >
        </p>
      </div>
      ${done ? html`<a class="btn btn-small" href="${BASE}/essentials/certificate/${topic.id}" data-es-cert="${topic.id}">${icon("medal")} ${I.T("Certificate", "Certificado")}</a>` : ""}
    </div>
    <ol class="es-lessons" role="list">
      ${topic.lessons.map((l) => lessonRowHTML(I, l, r, skill, l.id === startId))}
    </ol>
  </li>`;
}

function mapHTML(I, ctx) {
  const r = load();
  const skill = CORE_DOMAINS.includes(ctx.route.skill) ? ctx.route.skill : "";
  const next = nextLesson(r, skill) || nextLesson(r);
  const started = LESSONS.some((l) => lessonState(r, l.id).at > 0 || lessonState(r, l.id).done);
  const all = courseDone(r);
  return html`<article class="es-page" aria-labelledby="esTitle">
    <header class="es-hero">
      <div>
        <h1 id="esTitle" tabindex="-1">${I.T("English Essentials", "Inglés esencial")}</h1>
        <p>
          ${I.T("Short lessons for new English learners. Listen, read, speak and write, one step at a time.", "Lecciones cortas para quienes empiezan a aprender inglés. Escucha, lee, habla y escribe, paso a paso.")}
        </p>
        ${skill ? html`<p class="es-skill-note">${I.T(`Lessons with ${DOMAIN_META[skill].name.toLowerCase()} practice are marked.`, `Las lecciones con práctica de ${DOMAIN_META[skill].es.toLowerCase()} están marcadas.`)}</p>` : ""}
      </div>
      <div class="es-hero-side">
        <p class="es-total">
          ${icon("star")} <strong>${totalStars(r)}</strong>
          <span>${I.T("stars", "estrellas")}</span>
        </p>
        ${next ? html`<a class="btn btn-primary es-go" href="${BASE}/essentials/${next.id}" data-es-continue>${started ? I.T("Continue", "Continuar") : I.T("Start", "Empezar")}: <span lang="en">${next.en}</span> ${icon("arrow-right")}</a>` : ""}
        ${all ? html`<a class="btn btn-primary es-go" href="${BASE}/essentials/certificate/all">${icon("medal")} ${I.T("Course certificate", "Certificado del curso")}</a>` : ""}
      </div>
    </header>
    <ol class="es-topics" role="list">
      ${TOPICS.map((t) => topicHTML(I, t, r, skill, next?.id))}
    </ol>
    <details class="es-teacher">
      <summary>
        ${icon("teacher")} ${I.T("For teachers and families", "Para docentes y familias")}
      </summary>
      <p>
        ${I.T("Six topics, eighteen lessons, about ten minutes each. Every lesson mixes listening, reading, speaking and writing at WIDA levels 1 and 2: hear and choose, picture words, sentence frames, labeling a scene, building words and sentences, short dialogues, dictation, picture talk and picture writing.", "Seis temas, dieciocho lecciones, unos diez minutos cada una. Cada lección combina escuchar, leer, hablar y escribir en los niveles 1 y 2 de WIDA: escuchar y elegir, palabras con imágenes, marcos de oración, rotular una escena, formar palabras y oraciones, diálogos cortos, dictado, hablar y escribir sobre una imagen.")}
      </p>
      <p>
        ${I.T("Nothing is timed. A wrong answer is ruled out, never shown. Stars count first tries; speaking and writing never cost a star. Progress and recordings stay on this device.", "Nada tiene tiempo límite. Una respuesta incorrecta se descarta; la respuesta nunca se muestra. Las estrellas cuentan los primeros intentos; hablar y escribir nunca quitan estrellas. El progreso y las grabaciones se quedan en este dispositivo.")}
      </p>
    </details>
  </article>`;
}

// ---- lesson ---------------------------------------------------------------------------------------------------

function micState() {
  const key = S ? `es:${S.lessonId}:${S.index}` : "";
  return {
    key,
    can: rec.canRecord(),
    recording: rec.isRecording(key),
    has: rec.takesFor(key).length > 0,
  };
}

function feedbackHTML(I, ui) {
  if (!ui.msg) return html`<div class="es-feedback" role="status" aria-live="polite"></div>`;
  return html`<div class="es-feedback is-${ui.msg.tone}" role="status" aria-live="polite">
    ${icon(ui.msg.tone === "right" ? "check" : "bulb")}
    <p>${I.T(ui.msg.en, ui.msg.es)}</p>
  </div>`;
}

function stageHTML(I) {
  const lesson = LESSON_BY_ID[S.lessonId];
  if (S.complete) return completeHTML(I, lesson);
  const index = S.review ? S.queue[S.qi] : S.index;
  const item = itemOf(lesson, index);
  const total = S.review ? S.queue.length : lesson.items.length;
  const step = (S.review ? S.qi : S.index) + 1;
  const [den, des] = directionsOf(item);
  return html`<div
      class="es-progress"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="${total}"
      aria-valuenow="${step - 1}"
      aria-label="${I.S(`Step ${step} of ${total}`, `Paso ${step} de ${total}`)}"
    >
      <span style="width:${Math.round(((step - 1) / total) * 100)}%"></span>
    </div>
    <section class="es-item is-${item.kind}" aria-labelledby="esItemTitle">
      <h2 id="esItemTitle" class="es-directions" tabindex="-1">
        <span class="es-step">${I.T(`${step} of ${total}`, `${step} de ${total}`)}</span>
        ${I.T(den, des)}
        <button
          type="button"
          class="es-say-dir"
          data-say="${den}"
          aria-label="${I.S("Hear the directions", "Escuchar las instrucciones")}"
        >
          ${icon("volume")}
        </button>
      </h2>
      ${itemBodyHTML(I, item, S.ui, micState())} ${feedbackHTML(I, S.ui)}
      ${S.ui.reveal ? html`<p class="es-reveal">${I.T("The answer is:", "La respuesta es:")} <strong lang="en">${item.answer}</strong>. ${I.T("Type it to go on.", "Escríbela para seguir.")}</p>` : ""}
      ${S.ui.solved ? html`<button type="button" class="btn btn-primary es-next" data-es-next>${step < total ? I.T("Next", "Siguiente") : I.T("Finish", "Terminar")} ${icon("arrow-right")}</button>` : ""}
    </section>`;
}

function completeHTML(I, lesson) {
  const r = load();
  const st = lessonState(r, lesson.id);
  const topic = lesson.topic;
  const i = LESSONS.findIndex((l) => l.id === lesson.id);
  const next = LESSONS[i + 1];
  const topicJustDone = topicDone(r, topic) && topic.lessons.at(-1).id === lesson.id;
  const stars = S.review ? 0 : st.stars;
  return html`<section class="es-complete" aria-labelledby="esDoneTitle">
    <div class="es-burst" aria-hidden="true">${starsHTML(I, stars || 3, 3, "is-big")}</div>
    <h2 id="esDoneTitle" tabindex="-1">
      ${S.review ? I.T("Practice done!", "¡Práctica terminada!") : I.T("Lesson complete!", "¡Lección terminada!")}
    </h2>
    ${S.review ? html`<p>${I.T("You practiced the ones that were hard. Well done.", "Practicaste las que fueron difíciles. Bien hecho.")}</p>` : html`<p>${stars === 3 ? I.T("Every answer right on the first try!", "¡Todas correctas al primer intento!") : I.T("Practice the hard ones to grow even more.", "Practica las difíciles para crecer aún más.")}</p>`}
    ${
      topicJustDone && !S.review
        ? html`<div class="es-earned">
            <span class="es-sticker is-earned is-big">${picHTML(topic.pic, "")}</span>
            <p>
              <strong>${I.T("New sticker!", "¡Nueva calcomanía!")}</strong>
              ${I.T("You finished", "Terminaste")} <span lang="en">${topic.en}</span>.
            </p>
            <a class="btn" href="${BASE}/essentials/certificate/${topic.id}"
              >${icon("medal")} ${I.T("Get my certificate", "Obtener mi certificado")}</a
            >
          </div>`
        : ""
    }
    <div class="es-row is-center">
      ${next ? html`<a class="btn btn-primary" href="${BASE}/essentials/${next.id}" data-es-next-lesson>${I.T("Next lesson", "Siguiente lección")}: <span lang="en">${next.en}</span> ${icon("arrow-right")}</a>` : html`<a class="btn btn-primary" href="${BASE}/essentials/certificate/all">${icon("medal")} ${I.T("Course certificate", "Certificado del curso")}</a>`}
      ${!S.review && st.missed.length ? html`<a class="btn" href="${BASE}/essentials/${lesson.id}?review=1">${icon("retry")} ${I.T("Practice the hard ones", "Practicar las difíciles")}</a>` : ""}
      <button type="button" class="btn" data-es-again>
        ${icon("replay")} ${I.T("Play again", "Jugar otra vez")}
      </button>
      <a class="btn btn-ghost" href="${BASE}/essentials"
        >${I.T("All lessons", "Todas las lecciones")}</a
      >
    </div>
  </section>`;
}

function lessonHTML(I, lesson) {
  return html`<article class="es-page is-lesson" aria-labelledby="esLessonTitle">
    <header class="es-lesson-head">
      <a class="es-back" href="${BASE}/essentials"
        >${icon("arrow-left")} ${I.T("English Essentials", "Inglés esencial")}</a
      >
      <h1 id="esLessonTitle">
        <span lang="en">${lesson.en}</span
        >${I.spanish || I.bilingual ? html` <span class="es-gloss" lang="es">${lesson.es}</span>` : ""}
      </h1>
    </header>
    <div class="es-stage" data-es-stage>${stageHTML(I)}</div>
  </article>`;
}

// ---- certificate ----------------------------------------------------------------------------------------------

function certificateHTML(I, id) {
  const r = load();
  const topic = TOPIC_BY_ID[id];
  const earned = topic ? topicDone(r, topic) : courseDone(r);
  const title = topic ? topic.en : "English Essentials";
  const stars = topic ? topicStars(r, topic) : totalStars(r);
  const name = storage.get(NAME_KEY) || "";
  return html`<article class="es-page is-cert" aria-labelledby="esCertTitle">
    <a class="es-back no-print" href="${BASE}/essentials"
      >${icon("arrow-left")} ${I.T("English Essentials", "Inglés esencial")}</a
    >
    ${
      earned
        ? html`<label class="es-cert-name no-print"
              >${I.T("Your name on the certificate", "Tu nombre en el certificado")}
              <input type="text" data-es-name value="${name}" maxlength="40" autocomplete="off"
            /></label>
            <div class="es-cert" lang="en">
              <p class="es-cert-kicker">Certificate of Achievement</p>
              <h1 id="esCertTitle">${title}</h1>
              <p>This certifies that</p>
              <p class="es-cert-who" data-es-name-out>${name || "____________________"}</p>
              <p>
                finished
                ${topic ? `the topic “${topic.en}”` : "all six topics of English Essentials"} and
                earned
              </p>
              <p class="es-cert-stars">
                ${starsHTML(I, Math.min(stars, 3))} <strong>${stars}</strong> stars
              </p>
              <p class="es-cert-date">
                ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                · The Language Page
              </p>
              <span class="es-cert-seal" aria-hidden="true"
                >${picHTML(topic ? topic.pic : COURSE_PIC, "")}</span
              >
            </div>
            <button type="button" class="btn btn-primary no-print" data-es-print>
              ${icon("print")} ${I.T("Print", "Imprimir")}
            </button>
            <p class="fine no-print">
              ${I.T("Your name is saved only on this device.", "Tu nombre se guarda solo en este dispositivo.")}
            </p>`
        : html`<h1 id="esCertTitle">${I.T("Not yet!", "¡Todavía no!")}</h1>
            <p>
              ${I.T("Finish every lesson in this topic to get the certificate.", "Termina todas las lecciones de este tema para obtener el certificado.")}
            </p>
            <a class="btn btn-primary" href="${BASE}/essentials"
              >${I.T("Back to the lessons", "Volver a las lecciones")}</a
            >`
    }
  </article>`;
}

// ---- view lifecycle -------------------------------------------------------------------------------------------

export async function render(ctx) {
  await ensureStylesheet("essentials.css");
  const I = i18nFor(ctx);
  const id = ctx.route.id || "";
  const title = I.S("English Essentials", "Inglés esencial");
  if (id === "certificate") {
    S = null;
    return { title, html: certificateHTML(I, ctx.route.sub || "all") };
  }
  const lesson = LESSON_BY_ID[id];
  if (!lesson) {
    S = null;
    return { title, html: mapHTML(I, ctx) };
  }
  const r = load();
  const st = lessonState(r, id);
  const review = ctx.route.q?.review === "1" && st.missed.length > 0;
  if (!S || S.lessonId !== id || S.review !== review) {
    const atEnd = st.at >= lesson.items.length;
    S = {
      lessonId: id,
      review,
      queue: review ? [...st.missed].sort((a, b) => a - b) : [],
      qi: 0,
      index: atEnd ? 0 : st.at,
      complete: false,
      ui: freshUi(),
    };
    if (atEnd && !review) save(restartLesson(r, id));
  }
  return { title: `${lesson.en} · ${title}`, html: lessonHTML(I, lesson) };
}

/** Repaint only the stage, then move focus where the learner needs it. */
function paint(ctx, focus = "") {
  const stage = document.querySelector("[data-es-stage]");
  if (!stage || !S) return;
  const active = document.activeElement;
  const keep = !focus && active && stage.contains(active) ? keySelector(active) : "";
  stage.innerHTML = toHtml(stageHTML(i18nFor(ctx)));
  const target = (focus ? stage.querySelector(focus) : null) || (keep ? stage.querySelector(keep) : null);
  target?.focus({ preventScroll: false });
}
function keySelector(el) {
  for (const attr of el.getAttributeNames())
    if (attr.startsWith("data-es-") || attr === "data-say")
      return `[${attr}="${CSS.escape(el.getAttribute(attr))}"]`;
  return "";
}

const currentItem = () => {
  const lesson = LESSON_BY_ID[S.lessonId];
  return itemOf(lesson, S.review ? S.queue[S.qi] : S.index);
};

function solve(ctx, I, item) {
  const ui = S.ui;
  ui.solved = true;
  const [en, es] = SCORED.has(item.kind)
    ? RIGHT[(S.index + ui.misses) % RIGHT.length]
    : ["Well done!", "¡Bien hecho!"];
  ui.msg = { tone: "right", en, es };
  if (!S.review) save(finishItem(load(), S.lessonId, S.index, ui.misses));
  paint(ctx, "[data-es-next]");
  announce(I.S(en, es), { toast: false });
}

function miss(ctx, I, en, es, focus = "") {
  S.ui.misses += 1;
  S.ui.msg = { tone: "notyet", en, es };
  paint(ctx, focus);
  announce(I.S(en, es), { toast: false });
}

const hintFor = (item) =>
  ["hear", "dialog", "dictate"].includes(item.kind) || item.listen
    ? [
        "Not yet. Listen again, then try another one.",
        "Todavía no. Escucha otra vez y prueba otra.",
      ]
    : ["Not yet. Look again, then try another one.", "Todavía no. Mira otra vez y prueba otra."];

function onChoice(ctx, I, item, i) {
  if (S.ui.solved || S.ui.out.includes(i)) return;
  if (isRight(item, i)) return solve(ctx, I, item);
  S.ui.out.push(i);
  miss(ctx, I, ...hintFor(item));
}

function onTiles(ctx, I, item, tiles) {
  if (
    isRight(
      item,
      S.ui.sel.map((ti) => tiles[ti]),
    )
  )
    return solve(ctx, I, item);
  let keep = 0;
  while (keep < tiles.length && tiles[S.ui.sel[keep]] === tiles[keep]) keep++;
  S.ui.sel = S.ui.sel.slice(0, keep);
  const msg = keep
    ? [
        `Not yet. The first ${keep} ${keep === 1 ? "piece is" : "pieces are"} right. Try the rest.`,
        `Todavía no. ${keep === 1 ? "La primera parte está bien" : `Las primeras ${keep} partes están bien`}. Prueba el resto.`,
      ]
    : [
        "Not yet. Think about the first piece again.",
        "Todavía no. Piensa otra vez en la primera parte.",
      ];
  miss(ctx, I, ...msg, "[data-es-tile]:not([disabled])");
}

async function onRecord(ctx) {
  const { key } = micState();
  try {
    await rec.start(key, { maxSeconds: 45, onStop: () => paint(ctx, "[data-es-play]") });
    paint(ctx, "[data-es-stop]");
  } catch {
    S.ui.msg = {
      tone: "notyet",
      en: "The microphone is not available. Say your answer out loud, then tap I said it.",
      es: "El micrófono no está disponible. Di tu respuesta en voz alta y luego toca Ya lo dije.",
    };
    paint(ctx, "[data-es-said]");
  }
}

export function onClick(e, ctx) {
  const t = e.target;
  if (t.closest("[data-es-print]")) return (window.print(), true);
  if (!S) return false;
  const I = i18nFor(ctx);
  if (t.closest("[data-es-again]")) {
    save(restartLesson(load(), S.lessonId));
    S = { ...S, review: false, queue: [], qi: 0, index: 0, complete: false, ui: freshUi() };
    paint(ctx, "#esItemTitle");
    return true;
  }
  if (!t.closest("[data-es-stage]")) return false;
  const item = currentItem();
  if (!item) return false;
  const ui = S.ui;
  const btn = t.closest("button");
  if (!btn || btn.getAttribute("aria-disabled") === "true") return false;
  const d = btn.dataset;
  if (d.esNext !== undefined) {
    const lesson = LESSON_BY_ID[S.lessonId];
    rec.stop();
    if (S.review ? S.qi + 1 < S.queue.length : S.index + 1 < lesson.items.length) {
      if (S.review) S.qi += 1;
      else S.index += 1;
      S.ui = uiFor(currentItem());
      paint(ctx, "#esItemTitle");
    } else {
      S.complete = true;
      paint(ctx, "#esDoneTitle");
    }
    return true;
  }
  if (d.esChoice !== undefined) return (onChoice(ctx, I, item, Number(d.esChoice)), true);
  if (d.esTile !== undefined) {
    ui.sel.push(Number(d.esTile));
    ui.msg = null;
    const tiles = item.kind === "build" ? sentenceTiles(item.sentence) : item.tiles;
    paint(
      ctx,
      ui.sel.length === tiles.length ? "[data-es-check]" : "[data-es-tile]:not([disabled])",
    );
    return true;
  }
  if (d.esUnplace !== undefined) {
    ui.sel = ui.sel.filter((n) => n !== Number(d.esUnplace));
    paint(ctx, "[data-es-tile]:not([disabled])");
    return true;
  }
  if (d.esClear !== undefined) return ((ui.sel = []), paint(ctx, "[data-es-tile]"), true);
  if (d.esCheck !== undefined)
    return (
      onTiles(ctx, I, item, item.kind === "build" ? sentenceTiles(item.sentence) : item.tiles),
      true
    );
  if (d.esPair !== undefined) {
    const [side, n] = d.esPair.split(":");
    const i = Number(n);
    if (!ui.first || ui.first.side === side) {
      ui.first = { side, i };
      ui.msg = null;
      return (paint(ctx, `[data-es-pair="${side}:${i}"]`), true);
    }
    const ok = ui.first.i === i;
    ui.first = null;
    if (!ok)
      return (
        miss(
          ctx,
          I,
          "Not a pair. Try again.",
          "No son pareja. Inténtalo otra vez.",
          "[data-es-pair]:not([disabled])",
        ),
        true
      );
    ui.matched.push(i);
    if (ui.matched.length === item.pairs.length) return (solve(ctx, I, item), true);
    ui.msg = { tone: "right", en: "A pair!", es: "¡Una pareja!" };
    return (paint(ctx, "[data-es-pair]:not([disabled])"), true);
  }
  if (d.esWord !== undefined)
    return (
      (ui.word = Number(d.esWord)),
      (ui.msg = null),
      paint(ctx, `[data-es-word="${d.esWord}"]`),
      true
    );
  if (d.esSpot !== undefined) {
    if (ui.word == null)
      return (
        (ui.msg = { tone: "notyet", en: "First tap a word.", es: "Primero toca una palabra." }),
        paint(ctx, "[data-es-word]:not([disabled])"),
        true
      );
    const i = Number(d.esSpot);
    if (i !== ui.word)
      return (
        (ui.word = null),
        miss(
          ctx,
          I,
          "Not that place. Look at the picture again.",
          "Ese no es el lugar. Mira la imagen otra vez.",
          "[data-es-word]:not([disabled])",
        ),
        true
      );
    ui.matched.push(i);
    ui.word = null;
    if (ui.matched.length === item.spots.length) return (solve(ctx, I, item), true);
    ui.msg = {
      tone: "right",
      en: "Yes! Now the next word.",
      es: "¡Sí! Ahora la siguiente palabra.",
    };
    return (paint(ctx, "[data-es-word]:not([disabled])"), true);
  }
  if (btn.type === "submit" && item.kind === "dictate") {
    e.preventDefault();
    if (isRight(item, ui.text)) return (solve(ctx, I, item), true);
    if (ui.misses >= 2) ui.reveal = true;
    const first = norm(item.answer)[0];
    const msg =
      ui.misses >= 1
        ? [`Listen again. It starts with “${first}”.`, `Escucha otra vez. Empieza con “${first}”.`]
        : [
            "Not yet. Listen again and check the spelling.",
            "Todavía no. Escucha otra vez y revisa la ortografía.",
          ];
    miss(ctx, I, ...msg, "[data-es-typed]");
    return true;
  }
  if (d.esRecord !== undefined) return (onRecord(ctx), true);
  if (d.esStop !== undefined) return (rec.stop(), true);
  if (d.esPlay !== undefined) {
    const take = rec.takesFor(micState().key).at(-1);
    if (take) playRecording([take.url]);
    return true;
  }
  if (d.esSaid !== undefined) return ((ui.showModel = true), solve(ctx, I, item), true);
  if (d.esCheckWriting !== undefined) {
    ui.checked = true;
    const c = writingChecks(ui.text, item);
    ui.msg = c.enough
      ? {
          tone: "right",
          en: "Good writing! Fix anything on the list, then tap I am done.",
          es: "¡Buena escritura! Corrige lo de la lista y luego toca Terminé.",
        }
      : {
          tone: "notyet",
          en: `Keep going. Write ${item.min - c.count} more ${item.min - c.count === 1 ? "sentence" : "sentences"}.`,
          es: `Sigue. Escribe ${item.min - c.count} ${item.min - c.count === 1 ? "oración" : "oraciones"} más.`,
        };
    paint(ctx, c.enough ? "[data-es-done-writing]" : "[data-es-text]");
    return true;
  }
  if (d.esDoneWriting !== undefined) {
    storage.remove(`${STORE_KEY}:draft:${item.key}`);
    return (solve(ctx, I, item), true);
  }
  return false;
}

export function onInput(e) {
  const t = e.target;
  if (t.matches("[data-es-name]")) {
    storage.set(NAME_KEY, t.value.slice(0, 40));
    const out = document.querySelector("[data-es-name-out]");
    if (out) out.textContent = t.value.trim() || "____________________";
    return;
  }
  if (!S) return;
  if (t.matches("[data-es-typed]")) S.ui.text = t.value;
  if (t.matches("[data-es-text]")) {
    S.ui.text = t.value;
    storage.set(`${STORE_KEY}:draft:${currentItem().key}`, t.value);
  }
}

export function unmount() {
  rec.stop();
  S = null;
}
