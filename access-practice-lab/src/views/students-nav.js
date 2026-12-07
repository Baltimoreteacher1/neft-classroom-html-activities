// Student Hub navigation pieces (src/views/students.js): the compact step bar, breadcrumb, inline grade switcher,
// grade chooser with "what you will find" preview, and secondary doors into the rest of the lab.
// Every step and choice is a URL so browser Back always works.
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

/** Secondary doors below the main domain/games picker, each into a place that already exists. */
export const doors = (band) => {
  const list = [
    {
      id: "play",
      icon: "play",
      href: sectionHref("play", band),
      name: ["All games & worlds", "Todos los juegos y mundos"],
      line: ["Word games and worlds.", "Juegos de palabras y mundos."],
    },
    {
      id: "practice",
      icon: "reading",
      href: sectionHref("practice", band),
      name: ["All practice rooms", "Todas las salas de práctica"],
      line: ["Every skill and studio.", "Cada destreza y estudio."],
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
      href: isEarlyBand(band) ? `${BASE}/early/picture-writing?grades=${band}` : destHref("book-studio", band),
      name: isEarlyBand(band) ? ["Picture to Sentence", "Del dibujo a la oración"] : ["Create a book", "Crear un libro"],
      line: isEarlyBand(band)
        ? ["Say, build, and write your idea.", "Di, construye y escribe tu idea."]
        : ["Write and draw your own.", "Escribe y dibuja el tuyo."],
    },
    {
      id: "progress",
      icon: "passport",
      href: sectionHref("progress", band),
      name: ["My progress", "Mi progreso"],
      line: ["Your Passport and stamps.", "Tu pasaporte y tus sellos."],
    },
  ];
  if (isEarlyBand(band)) {
    list.push({
      id: "early-hub",
      icon: "sparkle",
      href: `${BASE}/early?grades=${band}`,
      name: ["Full K–3 Early Hub", "Centro completo K–3"],
      line: ["Pepita's garden and extra K–3 pages.", "El huerto de Pepita y páginas extra de K–3."],
    });
  }
  return list.filter((d) => d.href && (d.id !== "story" || ACCESS_LAB_FLAGS.readingPathEnabled));
};

const STEPS = [
  ["Grade", "Grado"],
  ["Pick", "Elige"],
  ["Start", "Empieza"],
];

/** Where the learner is: 1 no grade yet, 2 grade chosen (pick a domain or games), 3 domain or games open (pick an activity). */
export const stepFor = ({ band, skill }) => (!band ? 1 : skill ? 3 : 2);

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

/** Home / Students / Grade / (chosen domain or Games). */
export function crumbsFor(I, { pick, band, gradeName, skill, skillLabel }) {
  const items = [[I.S("Home", "Inicio"), `${BASE}/`]];
  if (!band) return crumbsHTML([...items, [I.S("Students", "Estudiantes"), null]], { i18n: I });
  items.push([I.S("Students", "Estudiantes"), `${BASE}/students?pick=choose&grades=${band}`]);
  items.push([I.S(gradeName[0], gradeName[1]), skill ? hubUrl(pick, band) : null]);
  if (skill) items.push([skillLabel, null]);
  return crumbsHTML(items, { i18n: I });
}

/** One-tap grade switcher bar so students of any grade (K–8) can change grades without leaving the hub. */
export function gradeSwitcherHTML(I, activePick, skill = "") {
  return html`<nav class="stu-grade-bar" aria-label="${I.S("My grade", "Mi grado")}">
    <span class="stu-grade-bar-label" aria-hidden="true">${I.T("Grade:", "Grado:")}</span>
    <ul class="stu-grade-pills" role="list">
      ${GRADE_PICKS.map((p) => {
        const b = p.content[0];
        const extra = skill ? { skill } : {};
        return html`<li>
          <a
            class="stu-grade-pill"
            href="${hubUrl(p.id, b, extra)}"
            data-student-grade-pill="${p.id}"
            aria-current="${p.id === activePick ? "true" : "false"}"
            aria-label="${I.S(p.name[0], p.name[1])}"
            >${p.short[0]}</a
          >
        </li>`;
      })}
    </ul>
  </nav>`;
}

/** One Back link to the previous step; nothing on step 1 (the breadcrumb leads home). */
export function backHTML(I, { pick, band, skill }) {
  if (!band) return "";
  const href = skill ? hubUrl(pick, band) : `${BASE}/students?pick=choose&grades=${band}`;
  const label = skill
    ? I.T("All domains & games", "Todas las destrezas y juegos")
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

/** Step 1: five picture cards, one per grade pick. Every grade (K–8) opens right here in the unified Student Hub. */
export function gradePickerHTML(I, chosen) {
  return html`<section class="stu-step stu-grade" aria-labelledby="stuGradeLabel">
    <h2 class="stu-step-title" id="stuGradeLabel">
      ${I.T("First, what grade are you in?", "Primero, ¿en qué grado estás?")}
    </h2>
    <ul class="stu-grade-btns" role="list">
      ${GRADE_PICKS.map((p) => {
        const band = p.content[0];
        const href = hubUrl(p.id, band);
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
  Reading: ["Read a short text, then answer.", "Lee un texto corto y responde."],
  Speaking: ["Plan, record and listen back.", "Planea, graba y escúchate."],
  Writing: ["Build sentences with word help.", "Escribe oraciones con ayuda."],
};

/** What is inside, shown on the grade step so the page is never a picker floating on an empty screen. */
export function previewHTML(I) {
  return html`<section class="stu-preview" aria-labelledby="stuPreviewTitle">
    <h2 id="stuPreviewTitle">${I.T("What you can do here", "Qué puedes hacer aquí")}</h2>
    <p>
      ${I.T("Pick Listening, Reading, Speaking, Writing, or Games — then tap any activity to start right away.", "Elige Escuchar, Leer, Hablar, Escribir o Juegos, y luego toca cualquier actividad para empezar al instante.")}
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
      <li class="is-games">
        <span class="stu-preview-ico" aria-hidden="true">${icon("play")}</span>
        <strong>${I.T("Games", "Juegos")}</strong>
        <span>${I.T("Play word games and worlds.", "Juega juegos de palabras y mundos.")}</span>
      </li>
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
