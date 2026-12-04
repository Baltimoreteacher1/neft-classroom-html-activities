// Student Hub navigation pieces (src/views/students.js): the three-step bar, the breadcrumb and Back link, the grade
// chooser with its "what you will find" preview, and the coloured doors into the rest of the lab.
// Steps: 1 Grade, 2 Pick (a skill and how much help), 3 Start. Every step is its own URL, so Back always works.
import { crumbsHTML } from "../components.js";
import { isEarlyBand } from "../bands.js";
import { GRADE_PICKS } from "../grade-bands.js";
import { ACCESS_LAB_FLAGS } from "../lang/feature-flags.js";
import { DEST_BY_ID, SECTION_BY_ID } from "../sitemap.js";
import { BASE, CORE_DOMAINS, DOMAIN_META, html, icon, raw } from "../util.js";

const sectionHref = (id, band) => (SECTION_BY_ID[id] ? `${BASE}/explore/${id}?grades=${band}` : "");
const destHref = (id, band) => {
  const d = DEST_BY_ID[id];
  if (!d) return "";
  return d.href.startsWith("/")
    ? d.href
    : `${BASE}/${d.href}${d.href.includes("?") ? "&" : "?"}grades=${band}`;
};

export const hubUrl = (pick, band, extra = {}) =>
  `${BASE}/students?${new URLSearchParams({ pick, grades: band, ...extra })}`;

/** The ways in, each into a place that already exists. `tone` picks the door's colour in students.css. */
export const doors = (band) =>
  [
    {
      id: "play",
      icon: "play",
      href: sectionHref("play", band),
      name: ["Play a game", "Jugar un juego"],
      line: ["Word games and worlds.", "Juegos de palabras y mundos."],
    },
    {
      id: "practice",
      icon: "reading",
      href: sectionHref("practice", band),
      name: ["Practice English", "Practicar inglés"],
      line: ["All the practice rooms.", "Todas las salas de práctica."],
    },
    {
      id: "story",
      icon: "library",
      href: destHref("reading-path", band),
      name: ["Explore a story", "Explorar un cuento"],
      line: ["Read a picture story.", "Lee un cuento con dibujos."],
    },
    {
      id: "book",
      icon: "writing",
      href: destHref("book-studio", band),
      name: ["Create a book", "Crear un libro"],
      line: ["Write and draw your own.", "Escribe y dibuja el tuyo."],
    },
    {
      id: "progress",
      icon: "passport",
      href: sectionHref("progress", band),
      name: ["My progress", "Mi progreso"],
      line: ["Your Passport and stamps.", "Tu pasaporte y tus sellos."],
    },
  ].filter((d) => d.href && (d.id !== "story" || ACCESS_LAB_FLAGS.readingPathEnabled));

const STEPS = [
  ["Grade", "Grado"],
  ["Pick", "Elige"],
  ["Start", "Empieza"],
];

/** Where the learner is: 1 no grade yet, 2 grade chosen (pick a skill and help), 3 skill and help chosen (Start). */
export const stepFor = ({ band, skill, support }) => (!band ? 1 : skill && support ? 3 : 2);

export function stepsHTML(I, step) {
  return html`<ol class="lp-step-bar stu-steps" aria-label="${I.S("Steps", "Pasos")}">
    ${STEPS.map(
      ([en, es], i) =>
        html`<li
          class="${i + 1 === step ? "is-current" : i + 1 < step ? "is-done" : ""}"
          ${i + 1 === step ? raw('aria-current="step"') : ""}
        >
          <span class="lp-step-num" aria-hidden="true">${i + 1 < step ? "✓" : i + 1}</span>
          <span>${I.T(en, es)}</span>
        </li>`,
    )}
  </ol>`;
}

/** Home / Students / Grade / (step 3). The grade crumb is a link once a later step is open. */
export function crumbsFor(I, { pick, band, gradeName, skill, support, skillLabel }) {
  const items = [[I.S("Home", "Inicio"), `${BASE}/`]];
  if (!band) return crumbsHTML([...items, [I.S("Students", "Estudiantes"), null]], { i18n: I });
  items.push([I.S("Students", "Estudiantes"), `${BASE}/students?pick=choose&grades=${band}`]);
  const deep = skill && support;
  items.push([I.S(gradeName[0], gradeName[1]), deep ? hubUrl(pick, band) : null]);
  if (deep) items.push([skillLabel, null]);
  return crumbsHTML(items, { i18n: I });
}

/** One Back link to the step before this one; nothing on step 1 (the breadcrumb leads home). */
export function backHTML(I, { pick, band, skill, support }) {
  if (!band) return "";
  const href = support
    ? hubUrl(pick, band, { skill })
    : skill
      ? hubUrl(pick, band)
      : `${BASE}/students?pick=choose&grades=${band}`;
  const label = support
    ? I.T("Back to help choices", "Volver a las opciones de ayuda")
    : skill
      ? I.T("Back to skills", "Volver a las destrezas")
      : I.T("Change grade", "Cambiar grado");
  return html`<a class="stu-back" href="${href}" data-student-back
    >${icon("arrow-left")} ${label}</a
  >`;
}

const GRADE_ART = {
  K: "grade-k-1",
  1: "grade-k-1",
  "2-3": "grade-2-3",
  "4-5": "grade-4-5",
  "6-8": "grade-6-8",
};

/** Step 1: five picture cards, one per grade pick. K to 3 open their own early hub. */
export function gradePickerHTML(I, chosen) {
  return html`<section class="stu-step stu-grade" aria-labelledby="stuGradeLabel">
    <h2 class="stu-step-title" id="stuGradeLabel">
      ${I.T("First, what grade are you in?", "Primero, ¿en qué grado estás?")}
    </h2>
    <ul class="stu-grade-btns" role="list">
      ${GRADE_PICKS.map((p) => {
        const band = p.content[0];
        const href = isEarlyBand(band)
          ? `${BASE}/early?grades=${band}`
          : `${BASE}/students?pick=${p.id}&grades=${band}`;
        return html`<li>
          <a
            class="stu-grade-card"
            href="${href}"
            data-student-grade="${p.id}"
            aria-current="${p.id === chosen ? "true" : "false"}"
          >
            <img
              src="${BASE}/pictures/atlas/${GRADE_ART[p.id]}.svg"
              alt=""
              width="640"
              height="400"
              loading="lazy"
              decoding="async"
            />
            <span class="stu-grade-text"
              ><strong>${p.short[0]}</strong><span>${I.T(p.name[0], p.name[1])}</span></span
            >
          </a>
        </li>`;
      })}
    </ul>
  </section>`;
}

const PREVIEW_LINE = {
  Listening: ["Hear it, then answer.", "Escucha y responde."],
  Speaking: ["Plan, record and listen back.", "Planea, graba y escúchate."],
  Reading: ["Read a short text, then answer.", "Lee un texto corto y responde."],
  Writing: ["Build sentences with word help.", "Escribe oraciones con ayuda."],
};

/** What is inside, shown on the grade step so the page is never a picker floating on an empty screen. */
export function previewHTML(I) {
  return html`<section class="stu-preview" aria-labelledby="stuPreviewTitle">
    <h2 id="stuPreviewTitle">${I.T("What you can do here", "Qué puedes hacer aquí")}</h2>
    <p>
      ${I.T("Short practice in all four language skills, then games, stories and a book you write yourself.", "Práctica corta en las cuatro destrezas del lenguaje, y luego juegos, cuentos y un libro que escribes tú.")}
    </p>
    <ul class="stu-preview-skills" role="list">
      ${CORE_DOMAINS.map(
        (d) =>
          html`<li class="is-${d}">
            <span class="stu-preview-ico" aria-hidden="true">${icon(DOMAIN_META[d].icon)}</span>
            <strong>${I.T(DOMAIN_META[d].name, DOMAIN_META[d].es)}</strong>
            <span>${I.T(...PREVIEW_LINE[d])}</span>
          </li>`,
      )}
    </ul>
  </section>`;
}

/** One coloured door card. `extra` replaces the one-line description when a caller has something truer to say. */
export function doorHTML(I, d, extra = "") {
  return html`<li class="stu-door is-${d.id}">
    <a href="${d.href}" data-student-door="${d.id}">
      <span class="stu-door-ico" aria-hidden="true">${icon(d.icon || "arrow-right")}</span>
      <span class="stu-door-text"
        ><strong>${I.T(...d.name)}</strong><span>${extra || I.T(...d.line)}</span></span
      >
      <span class="stu-go" aria-hidden="true">${icon("chevron-right")}</span>
    </a>
  </li>`;
}
