import { sequenceEntryHTML } from "../sequence/entry.js";
// Family Hub (/family-start): where the home's "Families" door and the Families nav link land.
//
// One calm page, top to bottom (2026-12-09 rebuild): a short header with a one-tap switch to the other language and the
// ONE grade picker (every card below follows it, and it is remembered as the Family Setup grade), then four task cards
// (the reasons a family comes here: a parent-teacher conference, 5 minutes of practice together, a ready plan for
// today, what my child practiced), questions to ask about the school day, ready notes to send the teacher, one short
// "More ways to help" list, the FAQ, and the step-by-step path folded at the end. Every link goes to a page written for families, never a student catalog or a
// teacher tool (Joel, 2026-12-08: "clicks around to wrong pages, the family conference part is hard to find").
// The grade comes from ?pick= (this page's grade buttons), else the grade this family chose before (prefs.family.grade).
// The lab adds ?grades= to every link and the header select has a default band, so neither counts as a family's choice. The Family
// Tour is one link among several, never the only door (Joel, 2026-11-17: "it shouldn't just go to tour").
//
// Quick start reuses the family planner's sessions (src/family/plan.js): unfinished work first, skills spread
// evenly, trimmed to the length chosen here (5 / 10 / 15 minutes, default 5). The length is the family planner's own
// preference (prefs.family.minutes), so the two pages never disagree. Minutes are estimates, never a countdown.
import { rememberAudience } from "../audience.js";
import { isEarlyBand, normalizeBand } from "../bands.js";
import { bandRows } from "../content.js";
import { familyTourHost } from "../family-tour-host.js";
import { playlistHref, sessionMinutes, sessionOptions } from "../family/plan.js";
import { MINUTES, familyPatch, getFamily } from "../family/state.js";
import { GRADE_PICKS } from "../grade-bands.js";
import { i18nFor } from "../i18n.js";
import { BASE, ensureStylesheet, html, icon } from "../util.js";
import { voices } from "../family/ui.js";
import { familyFaqHTML } from "./family-help.js";
import { familyMessagesHTML, onMessagesClick, onMessagesInput } from "./family-messages.js";
import {
  mountPathfinders,
  pathfinderHostHTML,
  unmountPathfinders,
} from "../views/home-pathfinder.js";

export const DEFAULT_QUICK_MINUTES = 5;

const pickFrom = (value) => (GRADE_PICKS.some((p) => p.id === value) ? value : "");
/** The grade picker id for a saved content band ("3-5" is served by the 4–5 pick). */
export const pickForBand = (band) => GRADE_PICKS.find((p) => p.content.includes(band))?.id || "";
/** The grade on this page: the button just pressed (?pick=), else the grade this family chose before. */
export const familyPick = (route, prefs) =>
  pickFrom(route?.pick) || pickForBand(getFamily(prefs).grade);
const P = (en, es) => [en, es];

/** Short lines a family can act on, shown beside the choices they fit. */
export const FAMILY_TIPS = Object.freeze({
  alone: P(
    "Your child can try this independently.",
    "Su hijo o hija puede intentarlo solo o sola.",
  ),
  explain: P(
    "Ask your child to explain their answer.",
    "Pida a su hijo o hija que explique su respuesta.",
  ),
  listen: P(
    "Listen together, then let your child try.",
    "Escuchen juntos y luego deje que su hijo o hija lo intente.",
  ),
  again: P("It is okay to practice again.", "Está bien practicar otra vez."),
});

/** The quick-start length: the family planner's saved length when it is 5, 10 or 15, else 5. */
export const quickMinutes = (prefs) => getFamily(prefs).minutes || DEFAULT_QUICK_MINUTES;

/** The family guide pages (/access-guide/families/*) name grades k-1, 2-3, 4-5, 6-8. */
export function guideGrade(pick) {
  if (!pick) return "";
  return ["K", "1"].includes(pick) ? "k-1" : pick === "3-5" ? "4-5" : pick;
}
const guideHref = (path, pick) => {
  const g = guideGrade(pick);
  return `/access-guide/families/${path}/${g ? `?grade=${encodeURIComponent(g)}` : ""}`;
};

/**
 * What the Family Hub offers, in the order families see it. `main` is the four big task cards (the reasons a family
 * comes here); `more` is one short list of other family pages. Every page here is written for families: nothing
 * drops a parent into a student catalog or a teacher tool. Lab links carry ?grades=<pick>; guide links ?grade=.
 */
export function familyChoices(pick, { tourHost = familyTourHost() } = {}) {
  const q = pick ? `?grades=${pick}` : "";
  const early = pick ? isEarlyBand(normalizeBand(pick)) : false;
  const main = [
    {
      id: "conference",
      icon: "speaking",
      href: guideHref("conference-guide", pick),
      name: P("Parent–teacher conference", "Conferencia con el maestro o la maestra"),
      detail: P(
        "Five steps on your phone: what is on your mind, questions to ask, talk with your child, notes in the meeting, and a plan to take home.",
        "Cinco pasos en su teléfono: qué le preocupa, preguntas para hacer, hablar con su hijo o hija, notas en la reunión y un plan para llevar a casa.",
      ),
      action: P("Open the conference kit", "Abrir el kit para la conferencia"),
    },
    {
      id: "quick",
      icon: "play",
      href: `${BASE}/family/practice${q}`,
      name: P("Practice together for 5 minutes", "Practiquen juntos 5 minutos"),
      detail: P(
        "Short English practice for your child's grade. It starts with work your child has not done yet.",
        "Práctica corta de inglés para el grado de su hijo o hija. Empieza con lo que todavía no ha hecho.",
      ),
      action: P("Choose a practice session", "Elegir una sesión de práctica"),
      tip: FAMILY_TIPS.alone,
    },
    {
      id: "today",
      icon: "families",
      href: `${BASE}/family/today${q}`,
      name: P("A 10-minute plan for today", "Un plan de 10 minutos para hoy"),
      detail: P(
        "One question to talk about, five new words, one short activity and a story to read aloud.",
        "Una pregunta para conversar, cinco palabras nuevas, una actividad corta y un cuento para leer en voz alta.",
      ),
      action: P("Open today's plan", "Abrir el plan de hoy"),
      tip: FAMILY_TIPS.listen,
    },
    {
      id: "progress",
      icon: "growth",
      href: `${BASE}/family/progress${q}`,
      name: P("See what my child practiced", "Ver lo que practicó mi hijo o hija"),
      detail: P(
        "What your child worked on and what to try next, in plain words. It is practice, not a test score.",
        "En qué trabajó su hijo o hija y qué probar después, en palabras sencillas. Es práctica, no un puntaje.",
      ),
      action: P("See our practice", "Ver nuestra práctica"),
      tip: FAMILY_TIPS.again,
    },
  ];
  const more = [
    // Grades K–3 read in their own Story Time (/early); the Reading Room is written for grades 3–8.
    {
      id: "read",
      icon: "reading",
      href: early ? `${BASE}/early${q}` : `${BASE}/reading-room${q}`,
      name: P("Read together", "Leer juntos"),
      detail: P("Short stories to read and talk about.", "Cuentos cortos para leer y comentar."),
    },
    {
      id: "talk-table",
      icon: "conversation",
      href: `${BASE}/talk-table${q}`,
      name: P("Talk Table", "Mesa de conversación"),
      detail: P(
        "A conversation game for the dinner table.",
        "Un juego de conversación para la mesa.",
      ),
    },
    {
      id: "resources",
      icon: "print",
      href: guideHref("resources", pick),
      name: P("Printable guides for families", "Guías imprimibles para familias"),
      detail: P(
        "What your child learns this year, home helpers and school words.",
        "Lo que su hijo o hija aprende este año, ideas para casa y palabras de la escuela.",
      ),
    },
    {
      id: "tour",
      icon: "road",
      href: tourHost ? `${BASE}/family-tour/${q}` : `${BASE}/practice-together${q}`,
      name: P("Take the Family Tour", "Hacer el recorrido familiar"),
      detail: P(
        "A guided walk through the site. About 8 minutes.",
        "Un recorrido guiado por el sitio. Unos 8 minutos.",
      ),
    },
    {
      id: "museum",
      icon: "worlds",
      href: `${BASE}/museum${pick ? q : "?choose=1"}`,
      name: P("Explore the Language Museum", "Explorar el Museo del Lenguaje"),
      detail: P("Discover something together.", "Descubran algo juntos."),
    },
    {
      id: "help",
      icon: "help",
      href: `${BASE}/family/help${q}`,
      name: P("Family help", "Ayuda para familias"),
      detail: P(
        "Saving work, the microphone and phones.",
        "Guardar el trabajo, el micrófono y los teléfonos.",
      ),
    },
  ];
  return { main, more };
}

/** The quick-start set for a band and length: the family planner's recommended session. */
async function quickSet(ctx, band, minutes) {
  const rows = await bandRows(band).catch(() => []);
  if (!rows.length) return [];
  return sessionOptions({ rows, band, minutes, tiers: ctx.prefs.tiers }).recommended;
}

/** The page's one grade picker. Every card below follows it. */
function pickerHTML(I, pick) {
  const chosen = GRADE_PICKS.find((p) => p.id === pick);
  return html`<div
    class="tb-picker fs-picker"
    id="fsPick"
    role="group"
    aria-labelledby="fsPickLabel"
    tabindex="-1"
  >
    <p class="tb-picker-label" id="fsPickLabel">
      ${
        chosen
          ? I.T(
              `Your child's grade: ${chosen.name[0]}`,
              `Grado de su hijo o hija: ${chosen.name[1]}`,
            )
          : I.T("First, choose your child's grade", "Primero, elija el grado de su hijo o hija")
      }
    </p>
    <div class="tb-picker-btns">
      ${GRADE_PICKS.map(
        (p) =>
          html`<a
            class="tb-pick"
            href="${BASE}/family-start?pick=${p.id}&grades=${p.id}"
            aria-current="${p.id === pick ? "true" : "false"}"
            aria-label="${I.S(p.name[0], p.name[1])}"
            ><span class="tb-pick-short" aria-hidden="true">${p.short[0]}</span></a
          >`,
      )}
    </div>
  </div>`;
}

/** One tap to the other language: the full three-way switch stays in the site header. */
function langNudgeHTML(I) {
  if (I.mode === "bi") return "";
  const toEs = I.mode === "en";
  return html`<p class="fs-lang-nudge">
    <button
      type="button"
      class="btn btn-secondary"
      data-lang-mode="${toEs ? "es" : "en"}"
      lang="${toEs ? "es" : "en"}"
    >
      ${icon("language")} ${toEs ? "Ver esta página en español" : "View this page in English"}
    </button>
  </p>`;
}

const tipHTML = (I, tip) =>
  tip ? html`<p class="fs-tip">${icon("bulb")} ${I.T(tip[0], tip[1])}</p>` : "";

/** The practice card's own controls: length, then one Start button. Without a grade it points up to the picker. */
function quickControlsHTML(I, choice, quick) {
  if (!quick)
    return html`<a class="btn btn-secondary fs-task-go" href="#fsPick" data-fs-to-pick
      >${icon("arrow-right")} ${I.T("Choose the grade first", "Primero elija el grado")}</a
    >`;
  const { set, minutes, band, gradeName } = quick;
  const title = I.S(`Family practice · ${gradeName[0]}`, `Práctica en familia · ${gradeName[1]}`);
  const about = set.length ? sessionMinutes(set) : minutes;
  return html`<div class="fs-len" role="group" aria-labelledby="fsLenLabel">
      <span class="fs-len-label" id="fsLenLabel">${I.T("How long?", "¿Cuánto tiempo?")}</span>
      ${MINUTES.map(
        (m) =>
          html`<button
            type="button"
            class="band-btn"
            data-fs-minutes="${m}"
            aria-pressed="${String(m === minutes)}"
          >
            ${I.T(`${m} min`, `${m} min`)}
          </button>`,
      )}
    </div>
    <a
      class="btn btn-primary btn-big fs-go fs-task-go"
      href="${set.length ? playlistHref(set, title, band) : choice.href}"
      data-family-start="quick"
      >${icon("play")}
      ${set.length ? I.T(`Start · about ${about} min`, `Empezar · unos ${about} min`) : I.T(choice.action[0], choice.action[1])}</a
    >
    ${set.length ? html`<a class="fs-task-alt" href="${choice.href}" data-family-start="quick-choose">${I.T("Or choose another session", "O elija otra sesión")}</a>` : ""}`;
}

function taskHTML(I, c, quick) {
  const body = html`<span class="fs-task-ic" aria-hidden="true">${icon(c.icon)}</span>
    <h3 id="fsTask-${c.id}">${I.T(c.name[0], c.name[1])}</h3>
    <p>${I.T(c.detail[0], c.detail[1])}</p>`;
  if (c.id === "quick")
    return html`<li class="fs-task is-quick" aria-labelledby="fsTask-${c.id}">
      ${body} ${quickControlsHTML(I, c, quick)} ${tipHTML(I, c.tip)}
    </li>`;
  return html`<li class="fs-task is-${c.id}" aria-labelledby="fsTask-${c.id}">
    ${body}
    <a
      class="btn ${c.id === "conference" ? "btn-primary" : "btn-secondary"} fs-task-go"
      href="${c.href}"
      data-family-start="${c.id}"
      >${I.T(c.action[0], c.action[1])} ${icon("arrow-right")}</a
    >
    ${tipHTML(I, c.tip)}
  </li>`;
}

function moreHTML(I, more) {
  return html`<section class="fs-more-list" aria-labelledby="fsMoreTitle">
    <h2 id="fsMoreTitle">${I.T("More ways to help at home", "Más maneras de ayudar en casa")}</h2>
    <ul class="fs-more-links">
      ${more.map(
        (c) =>
          html`<li>
            <a href="${c.href}" data-family-start="${c.id}"
              ><span class="fs-more-ic" aria-hidden="true">${icon(c.icon)}</span
              ><span
                ><strong>${I.T(c.name[0], c.name[1])}</strong
                ><span>${I.T(c.detail[0], c.detail[1])}</span></span
              ></a
            >
          </li>`,
      )}
    </ul>
  </section>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  const pick = familyPick(ctx.route, ctx.prefs);
  const band = (pick && normalizeBand(pick)) || ctx.band;
  const { main, more } = familyChoices(pick);
  let quick = null;
  if (pick) {
    const minutes = quickMinutes(ctx.prefs);
    const set = await quickSet(ctx, band, minutes);
    quick = { set, minutes, band, pick, gradeName: GRADE_PICKS.find((p) => p.id === pick).name };
  }
  const [{ subjectCardsHTML }] = await Promise.all([
    import("../subjects/cards.js"),
    ensureStylesheet("subjects.css"),
    ensureStylesheet("family-hub.css"),
  ]);
  const school = html`<section
    class="sub-family"
    id="fsSchool"
    aria-labelledby="fsSchoolTitle"
    tabindex="-1"
  >
    <h2 id="fsSchoolTitle">${I.T("Ask about the school day", "Pregunte por el día escolar")}</h2>
    <p>
      ${I.T(
        "Pick a class. You get three questions to ask your child. Ask them in any language your family speaks.",
        "Elija una clase. Verá tres preguntas para hacerle a su hijo o hija. Hágalas en el idioma que hablen en casa.",
      )}
    </p>
    ${subjectCardsHTML(I, band, { compact: true, family: true })}
  </section>`;
  return {
    title: I.S("Families: start here", "Familias: empiecen aquí"),
    html: html`<article class="in-page in-hub fs-page" aria-labelledby="fsTitle">
      <header class="fs-head fam-page">
        <div class="fs-head-copy">
          <p class="atlas-eyebrow">
            <span class="atlas-quad" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            ${I.T("For families", "Para familias")}
          </p>
          <h1 id="fsTitle" class="atlas-display" tabindex="-1">
            ${voices(I, "Help Your Child Learn English at Home", "Ayude a su hijo a aprender inglés en casa", { tag: false })}
          </h1>
          <p class="lead atlas-lede">
            ${voices(I, "You do not need to speak perfect English to help.", "No necesita hablar inglés perfecto para ayudar.", { tag: false })}
          </p>
          ${langNudgeHTML(I)} ${pickerHTML(I, pick)}
        </div>
        <div class="fs-head-art" aria-hidden="true">
          <img
            src="${BASE}/pictures/atlas/scene-families.svg"
            alt=""
            width="1200"
            height="520"
            decoding="async"
          />
        </div>
      </header>
      ${sequenceEntryHTML(I, { band: pick ? band : "", role: "family" })}
      <section class="fs-tasks" aria-labelledby="fsTasksTitle">
        <h2 id="fsTasksTitle">${I.T("What do you need today?", "¿Qué necesita hoy?")}</h2>
        <ul class="fs-task-grid">
          ${main.map((c) => taskHTML(I, c, quick))}
        </ul>
      </section>
      ${school} ${familyMessagesHTML(I)} ${moreHTML(I, more)} ${familyFaqHTML(I, pick)}
      ${pathfinderHostHTML(I, { kinds: ["family"] })}
    </article>`,
  };
}

/** This page is the families' hub: remember the audience (a per-device convenience, never identity). */
let luma = null;
export function mount(root, ctx) {
  rememberAudience("family");
  // A grade pressed on this page becomes the family's grade, so the next visit (and Family Setup) starts there.
  const pressed = pickFrom(ctx.route?.pick);
  if (pressed) {
    const grade = normalizeBand(pressed);
    if (grade && getFamily(ctx.prefs).grade !== grade)
      ctx.setPrefs(familyPatch(ctx.prefs, { grade }));
  }
  void mountPathfinders(root, ctx);
  // Luma, the family guide (lp/assets/luma), greets families here. Loaded only by this view, so it never reaches a
  // student activity; unmount() takes it away again.
  luma ||= import("/lp/assets/luma/luma.js").catch(() => null);
  void luma.then((m) => m?.showLuma());
}
export function unmount() {
  unmountPathfinders();
  void luma?.then((m) => m?.hideLuma());
}

export const onInput = (e) => onMessagesInput(e);

export function onClick(e, ctx) {
  if (onMessagesClick(e, i18nFor(ctx))) return true;
  const toPick = e.target.closest?.("[data-fs-to-pick]");
  if (toPick) {
    e.preventDefault();
    const target = document.getElementById("fsPick");
    target?.scrollIntoView({ block: "center" });
    target?.focus({ preventScroll: true });
    return true;
  }
  const len = e.target.closest?.("[data-fs-minutes]");
  if (!len) return false;
  const minutes = Number(len.dataset.fsMinutes);
  if (!MINUTES.includes(minutes)) return false;
  ctx.setPrefs(familyPatch(ctx.prefs, { minutes }));
  ctx.rerender();
  return true;
}
