/**
 * Family Math Mission: the one path through a family homework page.
 *
 * Five steps, in this order, on every lesson and session: Look & Learn -> Try Together -> Your Turn ->
 * Check & Improve -> Finish. Everything else the page offers (the grown-up talk guide, a new
 * challenge, key words, games, the photobooth, the full set of practice problems) is optional and
 * lives behind "Explore more", never in the path.
 *
 * Step ids double as panel ids (`hw_panel_<id>`). They keep the historical ids of the six-stage
 * mission (`connect`, `explore`, `check`, `done`) so saved progress, deep links and the Check/Done
 * machinery keep working; the family sees the step LABELS below. `improve` is the one new panel. Route ids stay `quick` and `full` for the same reason (`?route=quick` links and
 * QR codes already in the wild); their labels are "Today's mission" and "Extended practice".
 */

import { readFileSync } from "node:fs";
import {
  familyLesson,
  familyStudioHref,
  familyWorlds,
} from "../../curriculum/family-connections/math-studio/lesson-context.js";
import { icon } from "./family-icons.mjs";
import { act } from "./homework-actions.mjs";
import { stepHead } from "./homework-flow.mjs";
import { missionModelFor } from "./homework-mission-models.mjs";
import { LESSON_PAGE_IDS } from "./homework-sequence.mjs";

/** Practice items in today's mission. The goal, the "N problems" copy and the route limit all read this. */
export const MISSION_PRACTICE_COUNT = 5;

/**
 * The mission's three levels over its practice problems, in order. `size` is how many problems the level
 * holds; the last level takes whatever is left of MISSION_PRACTICE_COUNT. One table: the level strip, the
 * level-up celebration and the Finish badges all read it (client copy in homework-levels-js.mjs).
 */
export const MISSION_LEVELS = [
  { id: "warmup", size: 2, en: "Warm-up", es: "Calentamiento", icon: "🔥" },
  { id: "build", size: 2, en: "Build", es: "Construir", icon: "🧱" },
  { id: "apply", size: 3, en: "Apply", es: "Aplicar", icon: "🚀" },
];

/** Route times, one source for the start card, the Explore more sheet and the hub. */
export const ROUTE_TIMES = { quick: "5", full: "25–35" };

/** The route a first visit lands on. Keep in step with HOMEWORK_ROUTE_DEFAULT in homework-guided-notes.mjs. */
export const DEFAULT_ROUTE = "quick";

export const MISSION_STAGES = [
  { id: "connect", icon: "", en: "Discover", es: "Descubrir" },
  { id: "explore", icon: "", en: "Build", es: "Construir" },
  { id: "check", icon: "", en: "Practice", es: "Practicar" },
  { id: "improve", icon: "", en: "Improve", es: "Mejorar" },
  { id: "done", icon: "", en: "Celebrate", es: "Celebrar" },
];

/** Optional destinations: panels that exist but are not steps. */
export const OPTIONAL_STOPS = [
  {
    id: "talk",
    icon: "💬",
    en: "Family talk guide",
    es: "Guía para conversar",
    blurbEn: "Short prompts for a grown-up: what to ask, what to look for",
    blurbEs: "Preguntas cortas para el adulto: qué preguntar y qué observar",
  },
  {
    id: "apply",
    icon: "🌎",
    en: "A new challenge",
    es: "Un nuevo reto",
    blurbEn: "A fresh situation and a mystery to crack, if you want more",
    blurbEs: "Una situación nueva y un misterio por resolver, si quieren más",
  },
  {
    id: "words",
    icon: "📚",
    en: "Key words",
    es: "Palabras clave",
    blurbEn: "Cards and a short quiz for tonight's vocabulary",
    blurbEs: "Tarjetas y un repaso corto del vocabulario de hoy",
  },
  {
    id: "play",
    icon: "🎮",
    en: "Math games",
    es: "Juegos de matemáticas",
    blurbEn: "Games that practice tonight's idea. No timers.",
    blurbEs: "Juegos que practican la idea de hoy. Sin cronómetro.",
  },
  {
    id: "photobooth",
    icon: "📸",
    en: "Photobooth",
    es: "Fotos",
    blurbEn: "Optional: take a picture of tonight's math work",
    blurbEs: "Opcional: toma una foto del trabajo de matemáticas de hoy",
  },
];

const curiosityManifest = JSON.parse(
  readFileSync(new URL("../../data/practice-studio/curiosity.json", import.meta.url), "utf8"),
);

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const bi = (en, es) =>
  `<span class="lang-en">${esc(en)}</span><span class="lang-es" lang="es">${esc(es)}</span>`;

export function renderFamilyInvestigation(lessonId, manifest = curiosityManifest) {
  const lesson = familyLesson(manifest, lessonId);
  if (!lesson) return "";
  const { record } = lesson;
  const contextLinks = Object.entries(familyWorlds)
    .map(([world, label]) =>
      ["en", "es"]
        .map((lang) => {
          const href = familyStudioHref(lesson.id, world, lang);
          return `<a class="lang-${lang} fm-btn fm-btn--block hw-next-link" lang="${lang}" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-family-world="${world}">${esc(label[lang])}</a>`;
        })
        .join(""),
    )
    .join("");
  return `<div class="fp-card" data-family-investigation>
          <h3 class="fp-label">${bi(record.context.en, record.context.es)}</h3>
          <p>${bi(record.household.en, record.household.es)}</p>
          <p>${bi(record.caregiver.en, record.caregiver.es)}</p>
          <p>${bi("Try it together or on your own. The Studio opens in a new tab.", "Pruébenlo juntos o hazlo por tu cuenta. El Estudio se abre en otra pestaña.")}</p>
          <div class="hw-next-actions fp-actions">${contextLinks}</div>
        </div>`;
}

/**
 * The hero's one action: a brief time choice, one primary button, and a quiet optional path menu.
 */
export function renderMissionStart() {
  return `
      <section class="hw-mission-start fm-hero__action" aria-labelledby="hw_mission_title">
        <h2 id="hw_mission_title" class="fm-hero__q">${bi("Today's Family Practice", "La práctica familiar de hoy")}</h2>
        <div class="hw-tonight-time" data-family-time-picker role="group" aria-label="How much time tonight?" data-aria-en="How much time tonight?" data-aria-es="¿Cuánto tiempo hoy?"><p class="hw-time-question"><span class="lang-en">How much time tonight?</span><span class="lang-es" lang="es">¿Cuánto tiempo hoy?</span></p><div class="hw-time-options"><button type="button" class="hw-time-choice" data-family-time="3" aria-pressed="false" data-act="selectFamilyPracticeTime" data-args='[3]'>3 <span class="lang-en">min</span><span class="lang-es" lang="es">min</span></button><button type="button" class="hw-time-choice is-selected" data-family-time="5" aria-pressed="true" data-act="selectFamilyPracticeTime" data-args='[5]'>5 <span class="lang-en">min</span><span class="lang-es" lang="es">min</span></button><button type="button" class="hw-time-choice" data-family-time="10" aria-pressed="false" data-act="selectFamilyPracticeTime" data-args='[10]'>10 <span class="lang-en">min</span><span class="lang-es" lang="es">min</span></button></div><p id="hw_time_summary" class="hw-time-summary" role="status" aria-live="polite"><span class="lang-en">5 minutes · up to 5 practice problems</span><span class="lang-es" lang="es">5 minutos · hasta 5 problemas de práctica</span></p></div>
        <noscript><style>[data-family-time-picker]{display:none}</style><p class="hw-time-nojs"><span class="lang-en">The time choices need JavaScript. The printable practice below is ready to use without it.</span><span class="lang-es" lang="es">Las opciones de tiempo requieren JavaScript. La práctica imprimible de abajo está lista para usar sin él.</span></p></noscript>
        <details class="hw-path-more"><summary><span class="lang-en">More ways to practice</span><span class="lang-es" lang="es">Más opciones de práctica</span></summary><div class="hw-path-picker" data-family-path-picker data-quick-claim="One example and ${MISSION_PRACTICE_COUNT} problems" role="group" aria-label="Choose a learning path" data-aria-en="Choose a learning path" data-aria-es="Elige una ruta de aprendizaje"></div></details>
        <button type="button" id="hw_start_button" class="fm-btn fm-btn--primary fm-btn--lg fm-btn--block" ${act("startFamilyPath")}><span class="lang-en">Start Quick Practice</span><span class="lang-es" lang="es">Empezar práctica rápida</span></button>
        <div class="hw-session-routes" id="hw_session_routes"></div>
        <p class="hw-route-promise fm-hero__promise"><span class="lang-en">Optional. No grades, no account. Saved on this device.</span><span class="lang-es" lang="es">Opcional. Sin calificaciones ni cuenta. Se guarda aquí.</span></p>
        <p class="hw-route-note fm-sr" id="hw_route_note" aria-live="polite"></p>
        <p id="hw_resume_note" class="fm-hero__resume" role="status" aria-live="polite"></p>
      </section>`;
}

/**
 * "Explore more": the level-3 sheet. Extended practice, key words, games, photobooth. Opening one
 * closes the sheet and moves the family there; none of them is needed to finish the mission.
 */
export function renderExploreMoreSheet() {
  const row = (actHtml, ico, en, es, descEn, descEs, extra = "") => `
        <li><button type="button" class="fm-btn fm-btn--block hw-explore-row" ${actHtml}${extra}>
          <span class="hw-explore-ico" aria-hidden="true">${ico}</span>
          <span class="hw-explore-copy"><strong>${bi(en, es)}</strong><small>${bi(descEn, descEs)}</small></span>
        </button></li>`;
  const stops = OPTIONAL_STOPS.map((s) =>
    row(act("openOptionalStop", s.id), s.icon, s.en, s.es, s.blurbEn, s.blurbEs),
  ).join("");
  return `<dialog class="fm-sheet hw-explore-sheet" id="hw_explore_sheet" aria-labelledby="hw_explore_title">
      <span class="fm-sheet__grab" aria-hidden="true"></span>
      <div class="fm-sheet__head"><h2 id="hw_explore_title" class="fm-card__title">${bi("Explore more", "Explorar más")}</h2><button type="button" class="fm-btn fm-btn--icon" data-close aria-label="Close" data-aria-en="Close" data-aria-es="Cerrar">${icon("close")}</button></div>
      <div class="fm-sheet__body">
        <p class="hw-explore-lead">${bi("Everything here is optional. The five steps are already enough.", "Todo esto es opcional. Los cinco pasos ya son suficientes.")}</p>
        <ul class="hw-explore-list">
        ${row(act("chooseExtendedPractice"), "🏋️", "Extended practice", "Práctica extendida", `All the practice problems, about ${ROUTE_TIMES.full} minutes`, `Todos los problemas de práctica, unos ${ROUTE_TIMES.full} minutos`, " data-hw-extended-row")}
        ${stops}
        </ul>
      </div>
    </dialog>`;
}

/**
 * Connect: one noticing prompt. The family looks at the case and the picture above, then says (or
 * types, optionally) what they notice and wonder. Saved on this device by the mission script;
 * never graded, never required.
 */
export function renderNoticeWonder() {
  const field = (id, labelEn, labelEs, phEn, phEs) => `
        <label class="hw-nw-field" for="${id}"><span class="hw-nw-label">${bi(labelEn, labelEs)}</span>
          <textarea id="${id}" rows="2" maxlength="280" data-mission-note="${id}" placeholder="${esc(phEn)}" data-placeholder-en="${esc(phEn)}" data-placeholder-es="${esc(phEs)}"></textarea></label>`;
  return `
    <section class="mission-block hw-nw" id="hw_notice_wonder" aria-labelledby="hw_nw_title">
      <h2 class="hw-nw-title" id="hw_nw_title">${bi("What do you notice?", "¿Qué notas?")}</h2>
      <p>${bi("Look at the picture and the story. Say it out loud, or type a few words. There is no wrong answer here.", "Mira el dibujo y la historia. Dilo en voz alta o escribe unas palabras. Aquí no hay respuestas incorrectas.")}</p>
      ${field("hw_notice", "I notice…", "Noto que…", "I notice…", "Noto que…")}
      ${field("hw_wonder", "I wonder…", "Me pregunto…", "I wonder…", "Me pregunto…")}
    </section>`;
}

/**
 * Explore: the mount point for the lesson's interactive model. The model engine loads lazily
 * (`/assets/family-mission/models/index.mjs`) the first time this stage opens, so a family that
 * never reaches Explore never downloads it. Empty when the lesson has no model family yet; the
 * static picture and labs still render beside it.
 */
export function renderMissionModelHost(config) {
  const spec = missionModelFor(config);
  if (!spec) return "";
  return `
    <section class="hw-mission-model" id="hw_mission_model" aria-labelledby="hw_mm_title" data-mission-model data-family="${esc(spec.family)}" data-config="${esc(JSON.stringify(spec.config))}">
      <div class="hw-mm-head">
        <span class="hw-mm-badge">${bi("Hands-on model", "Modelo para tocar")}</span>
        <h2 class="hw-mm-title" id="hw_mm_title">${bi("Try it yourself", "Pruébalo tú")}</h2>
      </div>
      <p class="hw-mm-lead">${bi(spec.leadEn, spec.leadEs)}</p>
      <p class="hw-mm-howto">
        ${bi("Change one value. Watch what changes in the picture and answer.", "Cambia un valor. Mira qué cambia en el dibujo y la respuesta.")}
        <span class="hw-mm-frame">${bi("Say: “When ___ changes, ___ changes.”", "Di: “Cuando ___ cambia, ___ cambia.”")}</span>
      </p>
      <div class="hw-mm-stage" data-mission-stage></div>
      <p class="hw-mm-status" role="status" aria-live="polite" data-mission-status></p>
      <div class="hw-mm-transition">
        <p class="hw-mm-predict">${bi("Before you go on: say one thing the model showed you.", "Antes de seguir: digan una cosa que les mostró el modelo.")}</p>
        <button type="button" class="fm-btn fm-btn--primary" ${act("switchHomeworkTab", "check")}>${/^(1|10)-/.test(config.lessonId || "") ? bi("Ready for Your Turn →", "Listo para Tu turno →") : bi("Go to Practice →", "Ir a Practicar →")}</button>
      </div>
    </section>`;
}

/**
 * Finish (step 5): what was practiced, one strength and one next step (filled by the mission script
 * from what the family actually did), one family question, then where to go next. Saved-on-device is
 * stated, because it is true and the teacher is not sent this. Everything past the first row of
 * actions is optional and folded.
 */
export function renderReflect({ lessonId, next, prereq, question, studio = "" }) {
  /* The lesson page, only when it exists: a family is never sent to a 404. */
  const base = lessonId.replace(/-part2$/, "");
  const lessonPage = LESSON_PAGE_IDS.has(base) ? `/lessons/${base}/` : "";
  const link = (href, en, es, cls = "", extra = "") =>
    `<a class="fm-btn fm-btn--block hw-next-link${cls}" href="${esc(href)}"${extra}><span class="lang-en">${esc(en)}</span><span class="lang-es" lang="es">${esc(es)}</span></a>`;
  const pairText = (p) => bi(p?.en, p?.es);
  const investigation = renderFamilyInvestigation(lessonId);
  /* Units 1 and 10 keep the full list; elsewhere one next step is in view and the rest is folded. */
  const calm = !/^(1|10)-/.test(lessonId);
  const all = [
    `<button type="button" class="fm-btn fm-btn--block fm-btn--primary" data-celebrate-mission ${act("openOptionalStop", "apply")}><span aria-hidden="true">🌎</span> <span class="lang-en">Launch Family Math Mission (3-stage challenge)</span><span class="lang-es" lang="es">Iniciar Misión Matemática Familiar (reto de 3 etapas)</span></button>`,
    `<button type="button" class="fm-btn fm-btn--block fm-btn--primary" data-celebrate-photo ${act("openOptionalStop", "photobooth")}><span aria-hidden="true">📸</span> <span class="lang-en">Take your victory photo</span><span class="lang-es" lang="es">Tomen su foto de victoria</span></button>`,
    `<button type="button" class="fm-btn fm-btn--block fm-btn--primary" data-celebrate-games ${act("openOptionalStop", "play")}><span aria-hidden="true">🎮</span> <span class="lang-en">Play a practice game</span><span class="lang-es" lang="es">Jugar un juego de práctica</span></button>`,
    `<button type="button" class="fm-btn fm-btn--block" data-celebrate-challenge ${act("hwStartChallengeRound")}><span aria-hidden="true">⭐</span> <span class="lang-en">Challenge round (deeper problems)</span><span class="lang-es" lang="es">Ronda de reto (problemas más profundos)</span></button>`,
    `${studio ? link(studio, "Practice Studio: interactive practice at three levels", "Estudio de práctica: práctica interactiva en tres niveles", "", " data-practice-studio") : ""}`,
    `<button type="button" class="fm-btn fm-btn--block" ${act("fpPracticeMore")}><span class="lang-en">Practice more (new problems)</span><span class="lang-es" lang="es">Más práctica (problemas nuevos)</span></button>`,
    `${next ? link(next.href, `Next lesson: ${next.en}`, `Siguiente lección: ${next.es}`, " fm-btn--primary", ` data-next-lesson="${esc(next.id)}"`) : ""}`,
    `${prereq ? link(prereq.href, `Review first: ${prereq.en}`, `Repasar primero: ${prereq.es}`, "", " data-mission-prereq hidden") : ""}`,
    `${lessonPage ? link(lessonPage, "Back to the lesson", "Volver a la lección") : ""}`,
    `${link("/families/", "All lessons", "Todas las lecciones")}`,
  ];
  const shown = [all[6], all[7], all[2], all[8]];
  const folded = [all[0], all[1], all[3], all[4], all[5], all[9]];
  const rows = (list) => list.filter(Boolean).join("\n        ");
  return `
    <section class="mission-block hw-reflect fp-finish" id="hw_reflect" aria-labelledby="hw_reflect_title">
      ${stepHead(5, "Finish", "Terminar", "Celebrate what you did, see what it showed, then take one next step or stop here.", "Celebren lo que hicieron, vean lo que mostró y den un siguiente paso o paren aquí.")}
      <div class="fm-celebrate" id="hw_celebrate" data-celebrate aria-live="polite"></div>
      <div class="hw-evidence fp-card" data-mission-evidence hidden>
        <h3 class="fp-label" id="hw_reflect_title">${bi("What happened today", "Lo que pasó hoy")}</h3>
        <div id="hw_mission_summary" class="hw-mission-summary" role="status" aria-live="polite"></div>
        <p class="hw-saved-note">${bi("Saved only on this device. Your teacher has not received it.", "Se guarda solo en este dispositivo. Su maestro o maestra no lo ha recibido.")}</p>
      </div>
      ${/^(1|10)-/.test(lessonId) ? `<div class="hw-math-win fp-card" id="hw_math_win" data-math-win hidden></div>` : "" /* "What happened today" already says this in plain words, from what was recorded */}
      ${question?.en ? `<aside class="fp-family" aria-label="Family question"${/^(1|10)-/.test(lessonId) ? "" : ' data-aria-en="Family question" data-aria-es="Pregunta para la familia"'}><p class="fp-label">${bi("Talk about it (optional)", "Conversen (opcional)")}</p><p>${pairText(question)}</p></aside>` : ""}
      <div class="hw-next-actions fp-actions">
        ${rows(calm ? shown : all)}
      </div>
      <details class="fp-optional fp-more">
        <summary>${bi("More to do (optional)", "Más para hacer (opcional)")}</summary>
        ${investigation ? `${investigation}\n        ` : ""}<div class="hw-next-actions fp-actions">
          ${calm ? rows(folded) : ""}
          <button type="button" class="fm-btn fm-btn--block hw-next-link" ${act("switchHomeworkTab", "check")}>${bi("Practice again", "Practicar otra vez")}</button>
          <button type="button" class="fm-btn fm-btn--block hw-next-link" data-open-sheet="hw_explore_sheet" aria-haspopup="dialog">${bi("Explore more", "Explorar más")}</button>
          ${investigation ? "" : `${link(`/curriculum/family-connections/math-studio/?lesson=${encodeURIComponent(lessonId)}`, "Family Math Studio: build and test an idea", "Estudio familiar: crear y probar una idea")}\n          `}<button type="button" class="fm-btn fm-btn--block hw-next-link" ${act("resetWorksheet")}>${bi("Start this practice over", "Empezar esta práctica de nuevo")}</button>
        </div>
      </details>
    </section>`;
}
