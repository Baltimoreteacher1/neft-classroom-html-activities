import { sequenceEntryHTML } from "../sequence/entry.js";
// Family Hub (/family-start): where the home's "Families" door and the Families nav link land.
//
// Two steps (Joel, 2026-12-11: "they choose a child's grade (stays on page) and then they choose either family
// conference or one of the domains to practice which then leads to the activities which are organized, easy to
// follow, easy to access"). Step 1 is the ONE grade picker in the header (it reloads this page with ?pick= and is
// remembered as the Family Setup grade). Step 2 is the parent–teacher conference card beside the four skill cards
// (Listening, Reading, Speaking, Writing); each skill opens /family/practice?skill=<Domain>, that skill's activities
// in three steps (src/family/domain.js), and has its own Start button for a five-minute set. "Play together"
// (src/family/play, 2026-12-16) is six talking games played right on this page, opened by the button in the header.
// Below: one "More ways to help at home" list, questions about the school
// day, notes to the teacher, the FAQ. Every link goes to a page written for families, never a student catalog or a
// teacher tool (Joel, 2026-12-08: "clicks around to wrong pages, the family conference part is hard to find").
// The grade comes from ?pick=, else the grade this family chose before (prefs.family.grade). The lab adds ?grades=
// to every link and the header select has a default band, so neither counts as a family's choice. The Family Tour is
// one link among several, never the only door (Joel, 2026-11-17: "it shouldn't just go to tour").
import { rememberAudience } from "../audience.js";
import { isEarlyBand, normalizeBand } from "../bands.js";
import { bandRows } from "../content.js";
import { familyTourHost } from "../family-tour-host.js";
import { hasHistory } from "../family/plan.js";
import { mountPlay, playHTML } from "../family/play/table.js";
import { playlistHref, sessionMinutes, sessionOptions } from "../family/plan.js";
import { familyPatch, getFamily } from "../family/state.js";
import { GRADE_PICKS, pickLabel } from "../grade-bands.js";
import { i18nFor } from "../i18n.js";
import { BASE, ensureStylesheet, html, icon } from "../util.js";
import { withReturn } from "./return-bar.js";
import { voices } from "../family/ui.js";
import { familyFaqHTML } from "./family-help.js";
import { familyMessagesHTML, onMessagesClick, onMessagesInput } from "./family-messages.js";
import {
  mountPathfinders,
  pathfinderHostHTML,
  unmountPathfinders,
} from "../views/home-pathfinder.js";

const pickFrom = (value) => (GRADE_PICKS.some((p) => p.id === value) ? value : "");
/** The grade picker id for a saved content band ("3-5" is served by the 4–5 pick). */
export const pickForBand = (band) => GRADE_PICKS.find((p) => p.content.includes(band))?.id || "";
/** The grade on this page: the button just pressed (?pick=), else the grade this family chose before. */
export const familyPick = (route, prefs) =>
  pickFrom(route?.pick) || pickForBand(getFamily(prefs).grade);
const P = (en, es) => [en, es];

/** The family guide pages (/access-guide/families/*) name grades k-1, 2-3, 4-5, 6-8. */
export function guideGrade(pick) {
  if (!pick) return "";
  return ["K", "1"].includes(pick) ? "k-1" : pick === "3-5" ? "4-5" : pick;
}
const guideHref = (path, pick) => {
  const g = guideGrade(pick);
  return `/access-guide/families/${path}/${g ? `?grade=${encodeURIComponent(g)}` : ""}`;
};

/** The four skills a family can practice, in the order the lab lists them. */
export const FAMILY_DOMAINS = Object.freeze([
  {
    id: "Listening",
    icon: "listening",
    name: P("Listening", "Escuchar"),
    detail: P("Your child listens to a short talk and answers questions.", "Su hijo o hija escucha una charla corta y responde preguntas."),
    action: P("Practice listening", "Practicar escuchar"),
  },
  {
    id: "Reading",
    icon: "reading",
    name: P("Reading", "Leer"),
    detail: P("Your child reads a short text and answers questions.", "Su hijo o hija lee un texto corto y responde preguntas."),
    action: P("Practice reading", "Practicar lectura"),
  },
  {
    id: "Speaking",
    icon: "speaking",
    name: P("Speaking", "Hablar"),
    detail: P("Your child says answers out loud. You listen.", "Su hijo o hija dice sus respuestas en voz alta. Usted escucha."),
    action: P("Practice speaking", "Practicar hablar"),
  },
  {
    id: "Writing",
    icon: "writing",
    name: P("Writing", "Escribir"),
    detail: P("Your child writes a few sentences about a question.", "Su hijo o hija escribe unas oraciones sobre una pregunta."),
    action: P("Practice writing", "Practicar escritura"),
  },
]);

/**
 * The "welcome back" shortcut for step 2 once this device has a saved result or completion for the chosen grade.
 * Practice stays on this device, so the cue appears only when there is really something to return to.
 */
export function welcomeBackCue(pick, saved) {
  if (!pick || !saved) return null;
  return {
    href: `${BASE}/family/progress?grades=${pick}`,
    name: P("Welcome back.", "¡Hola de nuevo!"),
    note: P(
      "Practice on this device is saved.",
      "La práctica en este dispositivo está guardada.",
    ),
    action: P("See what your child practiced", "Ver lo que practicó mi hijo o hija"),
  };
}

/**
 * What the Family Hub offers (Joel, 2026-12-11): choose the grade, then either the parent–teacher conference or one
 * of the four skills, which leads to that skill's organized activities (/family/practice?skill=). `more` is one short
 * list of other family pages below. Every page here is written for families: nothing drops a parent into a student
 * catalog or a teacher tool. Lab links carry ?grades=<pick>; guide links ?grade=.
 */
export function familyChoices(pick, { tourHost = familyTourHost() } = {}) {
  const q = pick ? `?grades=${pick}` : "";
  const early = pick ? isEarlyBand(normalizeBand(pick)) : false;
  const conference = {
    id: "conference",
    icon: "speaking",
    href: guideHref("conference-guide", pick),
    name: P("Parent–teacher conference", "Conferencia con el maestro o la maestra"),
    detail: P(
      "Choose questions with your child, take notes during the meeting and make a plan for home.",
      "Elija preguntas con su hijo o hija, tome notas durante la reunión y haga un plan para casa.",
    ),
    action: P("Open the conference kit", "Abrir el kit para la conferencia"),
  };
  const domains = FAMILY_DOMAINS.map((d) => ({
    ...d,
    href: `${BASE}/family/practice?skill=${d.id}${pick ? `&grades=${pick}` : ""}`,
  }));
  const more = [
    {
      id: "quick",
      icon: "play",
      href: `${BASE}/family/practice${q}`,
      name: P("A short mixed session", "Una sesión corta y variada"),
      detail: P("5 to 15 minutes across all four skills.", "De 5 a 15 minutos con las cuatro destrezas."),
    },
    {
      id: "today",
      icon: "families",
      href: `${BASE}/family/today${q}`,
      name: P("A 10-minute plan for today", "Un plan de 10 minutos para hoy"),
      detail: P("A question, five words, an activity and a story.", "Una pregunta, cinco palabras, una actividad y un cuento."),
    },
    {
      id: "progress",
      icon: "growth",
      href: `${BASE}/family/progress${q}`,
      name: P("See what my child practiced", "Ver lo que practicó mi hijo o hija"),
      detail: P("Practice on this device, not a test score.", "La práctica en este dispositivo, no un puntaje."),
    },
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
      detail: P("A conversation game for the dinner table.", "Un juego de conversación para la mesa."),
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
      detail: P("A guided walk through the site. About 8 minutes.", "Un recorrido guiado por el sitio. Unos 8 minutos."),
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
      detail: P("Saving work, the microphone and phones.", "Guardar el trabajo, el micrófono y los teléfonos."),
    },
  ];
  return { conference, domains, more };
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
      <span class="fs-stepno" aria-hidden="true">1</span>${
        chosen
          ? I.T(`Your child's grade: ${chosen.name[0]}`, `Grado de su hijo o hija: ${chosen.name[1]}`)
          : I.T("Choose your child's grade", "Elija el grado de su hijo o hija")
      }
    </p>
    <div class="tb-picker-btns">
      ${GRADE_PICKS.map(
        (p) =>
          html`<a
            class="tb-pick"
            href="${BASE}/family-start?pick=${p.id}&grades=${p.id}"
            aria-current="${p.id === pick ? "true" : "false"}"
            aria-label="${I.S(...pickLabel(p))}"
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
      ${icon("language")} ${toEs ? "Ver en español" : "View in English"}
    </button>
  </p>`;
}

/** One big choice: the conference, or one of the four skills. Without a grade, a skill card points up to the picker. */
function conferenceHTML(I, c) {
  return html`<a class="fs-path fs-conf" href="${c.href}" data-family-start="conference">
    <span class="fs-path-ic" aria-hidden="true">${icon(c.icon)}</span>
    <h3 id="fsConfTitle">${I.T(c.name[0], c.name[1])}</h3>
    <p>${I.T(c.detail[0], c.detail[1])}</p>
    <span class="fs-path-go">${I.T(c.action[0], c.action[1])} ${icon("arrow-right")}</span>
  </a>`;
}

/** One skill: Start opens a short set picked for this device; the second link lists every activity in the skill. */
function domainCardHTML(I, d, pick, { count = 0, set = [], band = "" } = {}) {
  const ready = Boolean(pick);
  const href = set.length ? withReturn(playlistHref(set, I.S(...d.name), band), `fam${d.id}`) : d.href;
  return html`<li class="fs-path fs-domain d-${d.id.toLowerCase()}">
    <span class="fs-path-ic" aria-hidden="true">${icon(d.icon)}</span>
    <h3>${I.T(d.name[0], d.name[1])}</h3>
    <p>${I.T(d.detail[0], d.detail[1])}</p>
    <div class="fs-domain-acts">
      ${
        ready
          ? html`<a class="btn fs-domain-go" href="${href}" data-family-start="start-${d.id.toLowerCase()}"
                >${icon("play")} ${set.length ? I.T(`Start · ${sessionMinutes(set)} min`, `Empezar · ${sessionMinutes(set)} min`) : I.T("Start", "Empezar")}<span class="visually-hidden"> ${I.S(...d.name)}</span></a
              ><a class="fs-domain-all" href="${d.href}" data-family-start="${d.id.toLowerCase()}"
                >${count ? I.T(`See all ${count}`, `Ver las ${count}`) : I.T("See all", "Ver todas")}<span class="visually-hidden"> ${I.S(...d.action)}</span></a
              >`
          : html`<a class="btn fs-domain-go" href="#fsPick" data-family-start="${d.id.toLowerCase()}" data-fs-to-pick
              >${I.T("Choose the grade first", "Primero elija el grado")}<span class="visually-hidden"> ${I.S(...d.name)}</span></a
            >`
      }
    </div>
  </li>`;
}

function welcomeHTML(I, cue) {
  if (!cue) return "";
  return html`<div class="fs-welcome">
    <span class="fs-welcome-text"
      ><strong>${I.T(cue.name[0], cue.name[1])}</strong> ${I.T(cue.note[0], cue.note[1])}</span
    >
    <a href="${cue.href}">${I.T(cue.action[0], cue.action[1])} ${icon("arrow-right")}</a>
  </div>`;
}

function pathsHTML(I, { conference, domains }, pick, skills, welcome = null) {
  return html`<section class="fs-paths" aria-labelledby="fsPathsTitle">
    <h2 id="fsPathsTitle" tabindex="-1">
      <span class="fs-stepno" aria-hidden="true">2</span>${I.T("What would you like to do?", "¿Qué le gustaría hacer?")}
    </h2>
    ${pick
      ? ""
      : html`<p class="fs-paths-help">
          ${I.T(
            "First choose your child's grade in step 1. Then pick a skill below, or open the conference kit now.",
            "Primero elija el grado de su hijo o hija en el paso 1. Luego elija una destreza aquí abajo o abra el kit para la conferencia.",
          )}
        </p>`}
    ${welcomeHTML(I, welcome)}
    <div class="fs-paths-grid">
      <div class="fs-col">
        ${conferenceHTML(I, conference)}
      </div>
      <div class="fs-domains" role="group" aria-labelledby="fsDomainsTitle">
        <h3 class="visually-hidden" id="fsDomainsTitle">
          ${I.T("Choose a skill to practice", "Elija una destreza para practicar")}
        </h3>
        <ul class="fs-domain-grid">
          ${domains.map((d) => domainCardHTML(I, d, pick, skills[d.id]))}
        </ul>
      </div>
    </div>
  </section>`;
}

const moreLinkHTML = (I, c) => html`<li>
  <a href="${c.href}" data-family-start="${c.id}"
    ><span class="fs-more-ic" aria-hidden="true">${icon(c.icon)}</span
    ><span
      ><strong>${I.T(c.name[0], c.name[1])}</strong
      ><span>${I.T(c.detail[0], c.detail[1])}</span></span
    ></a
  >
</li>`;

// Shown first, in this order; the other pages wait in one fold.
const MORE_FIRST = ["read", "talk-table", "today", "progress", "resources", "quick"];

function moreHTML(I, more, extra = "") {
  const first = MORE_FIRST.map((id) => more.find((c) => c.id === id)).filter(Boolean);
  const rest = more.filter((c) => !first.includes(c));
  return html`<section class="fs-more-list" aria-labelledby="fsMoreTitle">
    <h2 id="fsMoreTitle">${I.T("More ways to help at home", "Más maneras de ayudar en casa")}</h2>
    <ul class="fs-more-links">${first.map((c) => moreLinkHTML(I, c))}</ul>
    <details class="fs-more-fold">
      <summary>${I.T("Tour, museum and help", "Recorrido, museo y ayuda")}</summary>
      <ul class="fs-more-links">${rest.map((c) => moreLinkHTML(I, c))}</ul>
    </details>
    ${extra}
  </section>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  const pick = familyPick(ctx.route, ctx.prefs);
  const band = (pick && normalizeBand(pick)) || ctx.band;
  const choices = familyChoices(pick);
  const welcome = welcomeBackCue(pick, pick ? hasHistory(band) : false);
  // Per skill for the chosen grade: how many activities there are, and a five-minute set this device has not finished.
  const skills = {};
  const rows = pick ? await bandRows(band).catch(() => []) : [];
  if (rows.length) {
    const sets = sessionOptions({ rows, band, minutes: 5, tiers: ctx.prefs.tiers }).oneSkill;
    for (const d of FAMILY_DOMAINS)
      skills[d.id] = { band, set: sets[d.id] || [], count: rows.filter((r) => r.domain === d.id).length };
  }
  const [{ subjectCardsHTML }, { deviceNoteHTML }] = await Promise.all([
    import("../subjects/cards.js"),
    import("../start/device-reset.js"),
    ensureStylesheet("role-start.css"),
    ensureStylesheet("subjects.css"),
    ensureStylesheet("family-hub.css"),
    ensureStylesheet("family-play.css"),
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
          <div class="fs-intro">
            <p class="atlas-eyebrow">
              <span class="atlas-quad" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
              ${I.T("For families", "Para familias")}
            </p>
            ${langNudgeHTML(I)}
          </div>
          <h1 id="fsTitle" class="atlas-display" tabindex="-1">
            ${voices(I, "Help your child learn English at home", "Ayude a su hijo a aprender inglés en casa", { tag: false })}
          </h1>
          <p class="lead atlas-lede">
            ${voices(I, "Use the language your family speaks at home.", "Usen el idioma que hablan en casa.", { tag: false })}
          </p>
          ${pickerHTML(I, pick)}
        </div>
        <button type="button" class="fs-play-now" data-fs-play aria-describedby="fsPlayNote">
          <img
            src="${BASE}/pictures/atlas/scene-families.svg"
            alt=""
            width="1200"
            height="520"
            decoding="async"
          />
          <span class="fs-play-text">
            <strong>${icon("play")} ${I.T("Play a game now", "Jugar ahora")}</strong>
            <span id="fsPlayNote">${I.T("5 minutes, with pictures", "5 minutos, con imágenes")}</span>
          </span>
        </button>
      </header>
      ${pathsHTML(I, choices, pick, skills, welcome)} ${playHTML(I, ctx.prefs)}
      ${moreHTML(I, choices.more, sequenceEntryHTML(I, { band: pick ? band : "", role: "family" }))}
      ${school} ${familyMessagesHTML(I)} ${familyFaqHTML(I, pick)}
      ${deviceNoteHTML(I, "family")}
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
    // The grade is step 1, so after a press take the family straight to step 2 (after the lab's own focus handling).
    requestAnimationFrame(() => {
      const next = document.getElementById("fsPathsTitle");
      next?.scrollIntoView({ block: "start" });
      next?.focus({ preventScroll: true });
    });
  }
  const table = root.querySelector("[data-family-play]");
  if (table) {
    const { open } = mountPlay(table, ctx, { grade: getFamily(ctx.prefs).grade });
    root.querySelector("[data-fs-play]")?.addEventListener("click", () => open("any"));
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
  if (e.target.closest?.("[data-device-reset]")) {
    void import("../start/device-reset.js").then((m) => m.openDeviceReset("family", { I: i18nFor(ctx), after: `${BASE}/family-start` }));
    return true;
  }
  return false;
}
