// The top of the lab home: four audience doors (Student, Family, Classroom Teacher, ESOL Teacher), a compact "Find
// resources" search door beside the one district door, and at most one row of "pick up where you left off" shortcuts drawn from state that already exists on this
// device. No names, no identity: every shortcut is a place, not a person.
// A role door never opens a tour: the Teacher Hub and the family start page each offer the tour among other choices.
import { readAudience } from "../audience.js";
import { BAND_MAP, PATH_BANDS, pathBandOf } from "../bridge-city/model.js";
import { BASE, CORE_DOMAINS, DOMAIN_META, html, icon, raw, safeJson, storage } from "../util.js";

const BOOK_LAST_KEY = "accessPracticeLab:v1:book-last";
// Saved resources: the Resource Finder and Teacher Hub list (any of its stored shapes) and saved teacher pathways.
const SAVED_KEY = "accessPracticeLab:v1:saved";
const SAVED_PATHWAYS_KEY = "accessTeacher:v1:savedPathways";

function hasSavedResources(read) {
  const saved = safeJson(read(SAVED_KEY), null);
  const items = Array.isArray(saved) ? saved : saved?.items;
  if (Array.isArray(items) ? items.length : items && typeof items === "object" && Object.keys(items).length) return true;
  const pathways = safeJson(read(SAVED_PATHWAYS_KEY), []);
  return Array.isArray(pathways) && pathways.some((p) => p && typeof p.id === "string");
}
const ATLAS = `${BASE}/pictures/atlas`;

/**
 * The four doors, one per audience: Student, Family, Classroom Teacher, ESOL Teacher. Both teacher doors open the one
 * Teacher Hub; `?role=` tells it which tasks and resources to put first (src/audience.js TEACHER_ROLES), and a click
 * remembers that role on this device. The district door (BCPSS) sits under the doors as a plain link, beside search:
 * it serves one district's teachers, not a fifth audience (award audit C6).
 * `path` is the plain name of what the door is for (Teach, Practice, Practice at home), shown above the title.
 * `art` is existing lab illustration (pictures/), decorative: the card text carries the meaning.
 */
export const AUDIENCE_DOORS = Object.freeze([
  {
    id: "student",
    path: ["Practice", "Practicar"],
    title: ["I’m a Student", "Soy estudiante"],
    text: [
      "Choose a grade. Start short practice, use hints, and return to saved work.",
      "Elige tu grado. Practica en sesiones cortas, usa pistas y vuelve a tu trabajo guardado.",
    ],
    href: (grades) => `${BASE}/students${grades ? `?grades=${grades}` : ""}`,
    art: { src: `${ATLAS}/aud-student.svg`, w: 640, h: 400 },
  },
  {
    id: "family",
    path: ["Practice at home", "Practicar en casa"],
    title: ["I’m a Family Member", "Soy de la familia"],
    text: [
      "Find simple ways to practice at home. No account is needed; activities are in English and Spanish.",
      "Encuentre ideas sencillas para practicar en casa. No necesita una cuenta; hay actividades en inglés y español.",
    ],
    href: () => `${BASE}/family-start`,
    art: { src: `${ATLAS}/aud-family.svg`, w: 640, h: 400 },
  },
  {
    id: "teacher",
    path: ["Teach", "Enseñar"],
    role: "classroom",
    title: ["I’m a Classroom Teacher", "Soy docente de aula"],
    text: [
      "Find ready lessons, share practice, and see what your class can learn next.",
      "Encuentre lecciones listas, comparta prácticas y vea qué puede aprender su clase después.",
    ],
    href: () => "/access-teacher/classroom/",
    art: { src: `${ATLAS}/aud-educator.svg`, w: 640, h: 400 },
  },
  {
    id: "esol",
    path: ["Teach", "Enseñar"],
    role: "esol",
    title: ["I’m an ESOL Teacher", "Soy docente de ESOL"],
    text: [
      "Find WIDA materials by skill, classroom activities, and ACCESS practice.",
      "Encuentre materiales WIDA por destreza, actividades y práctica para ACCESS.",
    ],
    href: () => "/access-teacher/?role=esol",
    art: { src: `${ATLAS}/aud-esol-educator.svg`, w: 640, h: 400 },
  },
  {
    id: "future-language",
    title: ["The Future of Language Learning", "El futuro del aprendizaje de idiomas"],
    text: [
      "Pick a mission, visit a museum, practice a skill or play a game.",
      "Elige una misión, visita un museo, practica una destreza o juega.",
    ],
    href: () => `${BASE}/future-language`,
    art: { src: `${BASE}/pictures/future-language/missions.webp`, w: 800, h: 450 },
  },
  {
    id: "bridge-city",
    title: ["Bridge City", "Ciudad Puente"],
    text: [
      "Help a city rebuild its bridge. One short story and language task each day.",
      "Ayuda a una ciudad a reconstruir su puente. Una historia corta y una tarea de idioma cada día.",
    ],
    // Known grade: straight to that grade's city. No grade yet: the grade chooser, which then shows Today's episode.
    href: (grades) =>
      PATH_BANDS.some((b) => BAND_MAP[b].content.includes(grades))
        ? `${BASE}/path/${pathBandOf(grades)}?grades=${grades}`
        : `${BASE}/students`,
    art: { src: `${BASE}/pictures/bridge-city/door.webp`, w: 800, h: 450 },
  },
]);

/** One district's door: under the four audience doors, beside search. */
export const DISTRICT_DOOR = Object.freeze({
  id: "bcpss",
  title: ["Baltimore City teacher?", "¿Docente de Baltimore City?"],
  text: ["BCPSS curriculum language bridges", "Puentes de lenguaje del currículo de BCPSS"],
  href: "/bcpss-teachers",
});

/** The guided tour: last in the row beside search and the district door. Not an audience, so no data-audience-door. */
export const TOUR_LINK = Object.freeze({
  id: "tour",
  title: ["Take the tour", "Haz el recorrido"],
  text: ["A guided walk through the site", "Un recorrido guiado por el sitio"],
  href: "/tour/",
});

/**
 * Up to four shortcuts, each only when its state really exists on this device:
 * practice to continue (`practiceHref`), the hub this device last entered, the last Book Studio book, saved
 * teacher pathways. Pure apart from the injectable `read`.
 */
export function continueShortcuts({
  band = "",
  practiceHref = "",
  audience = readAudience(),
  read = (key) => storage.get(key),
} = {}) {
  const q = band ? `?grades=${band}` : "";
  const items = [];
  if (practiceHref)
    items.push({
      id: "practice",
      icon: "road",
      label: ["Continue my practice", "Continuar mi práctica"],
      href: practiceHref,
    });
  if (audience === "teacher")
    items.push({
      id: "teacher-hub",
      icon: "teacher",
      label: ["Return to Teacher Hub", "Volver al Centro docente"],
      href: "/access-teacher/",
    });
  if (read(BOOK_LAST_KEY))
    items.push({
      id: "book",
      icon: "writing",
      label: ["Continue my book", "Continuar mi libro"],
      href: `${BASE}/book-studio${q}`,
    });
  if (hasSavedResources(read))
    items.push({ id: "saved", icon: "bookmark", label: ["Open my saved resources", "Abrir mis recursos guardados"], href: "/access-practice-lab/search" });
  return items.slice(0, 4);
}

function shortcutsRowHTML(I, items) {
  if (!items.length) return "";
  return html`<nav
    class="lpa-continue"
    aria-label="${I.S("Pick up where you left off", "Sigue donde lo dejaste")}"
  >
    <span class="lpa-continue-label" aria-hidden="true"
      >${I.T("Welcome back", "Hola de nuevo")}</span
    >
    ${items.map(
      (it) =>
        html`<a class="lpa-chip" data-home-continue="${it.id}" href="${it.href}"
          >${icon(it.icon)}<span>${I.T(it.label[0], it.label[1])}</span></a
        >`,
    )}
  </nav>`;
}

// Each audience keeps one colour story from the Atlas domain ramps (student teal, family coral, teacher blue, ESOL amber).
const DOOR_TONE = { student: "d-listening", family: "d-speaking", teacher: "d-reading", esol: "d-writing", "future-language": "d-speaking", "bridge-city": "d-reading" };
const SKILL_ES = { Listening: "Escuchar", Reading: "Leer", Speaking: "Hablar", Writing: "Escribir" };

/** The four skills as linked tags in the hero: colour + glyph + word, each opening practice for that skill. */
function skillLegendHTML(I, grades = "") {
  const g = grades ? `&grades=${grades}` : "";
  return html`<ul class="lpa-skills" aria-label="${I.S("The four skills", "Las cuatro destrezas")}">
    ${CORE_DOMAINS.map(
      (d) =>
        html`<li><a class="atlas-domain-tag d-${d.toLowerCase()}" href="${BASE}/explore/practice?skill=${d}${g}">${icon(DOMAIN_META[d].icon)}<span>${I.T(d, SKILL_ES[d])}</span></a></li>`,
    )}
  </ul>`;
}

/**
 * The page's one h1 and its lead, inside the Harbor hero. tools/sync-access-shell.mjs also writes this into
 * index.html, so a visitor sees the real heading with the first paint; both must come from here.
 */
export function audienceHeadHTML(I) {
  return html`<div class="lpa-hero lpa-bleed atlas-band">
      <div class="lpa-head atlas-rise">
        <p class="atlas-eyebrow lpa-eyebrow">
          <span class="atlas-quad" aria-hidden="true"><i></i><i></i><i></i><i></i></span
          >${I.T("English for school · Grades K–8", "Inglés para la escuela · K–8")}
        </p>
        <h1 id="homeTitle" class="atlas-display" tabindex="-1">
          ${I.T("Where would you like to begin?", "¿Por dónde te gustaría empezar?")}
        </h1>
        <p class="lpa-lead atlas-lede">
          ${I.T("Practice English for school. Choose the role that fits you and we’ll point you to the right place.", "Practica inglés para la escuela. Elige la opción que mejor te describe y te mostraremos por dónde empezar.")}
        </p>
      </div>
      <div class="lpa-scene" aria-hidden="true">
        <div class="lpa-stage" data-hero-harbor>
          <img class="lpa-current" src="${BASE}/pictures/atlas/language-current.svg" alt="" decoding="async" fetchpriority="high" />
        </div>
      </div>
    </div>`;
}

/** The audience section leads with the four role doors and the language-futures exhibit beside ESOL. */
export function audienceHTML(I, { grades = "", shortcuts = [] } = {}) {
  const q = grades ? `?grades=${grades}` : "";
  return html`<section class="lpa" aria-labelledby="homeTitle">
    ${audienceHeadHTML(I)}
    <ul class="lpa-doors" id="homeDoors" role="list">
      ${AUDIENCE_DOORS.map(
        (d, i) =>
          html`<li class="lpa-door-item is-${d.id} ${DOOR_TONE[d.id]}" style="--i:${i + 1}">
            <a class="lpa-door is-${d.id}" data-audience-door="${d.id}" ${d.role ? raw(`data-door-role="${d.role}"`) : ""} href="${d.href(grades)}">
              <span class="lpa-door-art"
                ><img
                  src="${d.art.src}"
                  width="${d.art.w}"
                  height="${d.art.h}"
                  alt=""
                  decoding="async"
                  loading="${i === 0 ? "eager" : "lazy"}"
              /></span>
              <span class="lpa-door-text">
                ${d.path ? html`<span>${I.T(d.path[0], d.path[1])}</span>` : ""}
                <strong>${I.T(d.title[0], d.title[1])}</strong>
                <span>${I.T(d.text[0], d.text[1])}</span>
              </span>
              <span class="lpa-door-go" aria-hidden="true">${icon("arrow-right")}</span>
            </a>
          </li>`,
      )}
    </ul>
    <div class="lpa-skill-legend">${skillLegendHTML(I, grades)}</div>
    ${shortcutsRowHTML(I, shortcuts)}
    <div class="lpa-ways">
      <a class="lpa-search" data-audience-door="search" href="${BASE}/search${q}"
        >${icon("search")}<span
          ><strong>${I.T("Find resources", "Buscar recursos")}</strong>
          <span>${I.T("Search all resources", "Buscar en todos los recursos")}</span></span
        >${icon("arrow-right", "lpa-search-go")}</a
      >
      <a class="lpa-search lpa-district" data-audience-door="${DISTRICT_DOOR.id}" href="${DISTRICT_DOOR.href}"
        >${icon("classroom")}<span
          ><strong>${I.T(...DISTRICT_DOOR.title)}</strong>
          <span>${I.T(...DISTRICT_DOOR.text)}</span></span
        >${icon("arrow-right", "lpa-search-go")}</a
      >
      <a class="lpa-search lpa-tour" href="${TOUR_LINK.href}"
        >${icon("road")}<span
          ><strong>${I.T(...TOUR_LINK.title)}</strong>
          <span>${I.T(...TOUR_LINK.text)}</span></span
        >${icon("arrow-right", "lpa-search-go")}</a
      >
    </div>
  </section>`;
}
