// Student Hub navigation pieces (src/views/students.js): the inline grade switcher, the grade chooser and the
// secondary doors into the rest of the lab. Every choice is a URL so browser Back always works.
import { isEarlyBand } from "../bands.js";
import { GRADE_PICKS, pickLabel } from "../grade-bands.js";
import { ACCESS_LAB_FLAGS } from "../lang/feature-flags.js";
import { DEST_BY_ID, SECTION_BY_ID } from "../sitemap.js";
import { BASE, html, icon } from "../util.js";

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

/** One-tap grade switcher bar so students of any grade (K–8) can change grades without leaving the hub. */
export function gradeSwitcherHTML(I, activePick, skill = "") {
  return html`<nav class="stu-grade-bar" aria-label="${I.S("My grade", "Mi grado")}">
    <span class="stu-grade-bar-label" aria-hidden="true">${I.T("Grade:", "Grado:")}</span>
    <ul class="stu-grade-pills" role="list">
      ${GRADE_PICKS.map((p) => {
        const b = p.content[0];
        const extra = skill ? { skill } : {};
        const label = p.id === "K" ? ["K", "K"] : p.name;
        return html`<li>
          <a
            class="stu-grade-pill"
            href="${hubUrl(p.id, b, extra)}"
            data-student-grade-pill="${p.id}"
            aria-current="${p.id === activePick ? "true" : "false"}"
            aria-label="${I.S(...pickLabel(p))}"
            title="${I.S(p.name[0], p.name[1])}"
            >${I.T(label[0], label[1])}</a
          >
        </li>`;
      })}
    </ul>
  </nav>`;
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
      ${I.T("Tap your grade to start. You do not need a name or an account.", "Toca tu grado para empezar. No necesitas nombre ni cuenta.")}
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
