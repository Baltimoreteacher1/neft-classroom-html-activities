// Homepage pathfinders: a flow chart for teachers and one for families, each inside its own card.
// Grade band → subject → (grade) → the page. The tree is built at build time from the site's own unit list, so a
// new unit appears in the chart on the next build; every destination is a live route (tools/lp/pathfinder-e2e.mjs
// checks them). lp/assets/pathfinder.js draws one step at a time. Without JavaScript a short map of links shows.
import { icon } from "./icons.mjs";
import { html, jsonBlock, raw } from "./util.mjs";

const b = (en, es) => ({ en, es });
const BANDS = [
  {
    id: "k-1",
    cluster: null,
    grades: [0, 1],
    l: b("Grades K–1", "Grados K–1"),
    s: b("Kindergarten and Grade 1", "Kínder y 1.º grado"),
  },
  {
    id: "2-3",
    cluster: "grades-2-3",
    grades: [2, 3],
    l: b("Grades 2–3", "Grados 2–3"),
    s: b("Second and third grade", "Segundo y tercer grado"),
  },
  {
    id: "4-5",
    cluster: "grades-4-5",
    grades: [4, 5],
    l: b("Grades 4–5", "Grados 4–5"),
    s: b("Fourth and fifth grade", "Cuarto y quinto grado"),
  },
  {
    id: "6-8",
    cluster: "grades-6-8",
    grades: [6, 7, 8],
    l: b("Grades 6–8", "Grados 6–8"),
    s: b("Middle school", "Escuela intermedia"),
  },
];
const SUBJECTS = [
  { area: "math", l: b("Math", "Matemáticas"), i: "ruler" },
  { area: "science", l: b("Science", "Ciencias"), i: "beaker" },
  { area: "ela", l: b("English Language Arts", "Lengua y literatura (ELA)"), i: "book" },
  { area: "social-studies", l: b("Social Studies", "Estudios sociales"), i: "globe" },
];
const DOMAINS = [
  { d: "listening", l: b("Listening", "Escuchar"), i: "ear" },
  { d: "reading", l: b("Reading", "Leer"), i: "book" },
  { d: "speaking", l: b("Speaking", "Hablar"), i: "mouth" },
  { d: "writing", l: b("Writing", "Escribir"), i: "pencil" },
];
const gradeName = (g) => (g === 0 ? b("Kindergarten", "Kínder") : b(`Grade ${g}`, `${g}.º grado`));
const unitCount = (n) =>
  b(`${n} ${n === 1 ? "unit" : "units"}`, `${n} ${n === 1 ? "unidad" : "unidades"}`);
const pickPage = b("Pick a page", "Elija una página");
const pickTool = b("Pick a tool", "Elija una herramienta");
const pickUnit = b("Pick a unit", "Elija una unidad");

/* ---------- destinations used in several places ---------- */
const TOOL = {
  frames: {
    l: b("Write objectives and sentence frames", "Escribir objetivos y marcos de oraciones"),
    s: b("Three proficiency levels", "Tres niveles de dominio"),
    i: "frames",
    h: "/tools/frame-generator/",
  },
  scaffold: {
    l: b("Make a reading easier", "Hacer más fácil una lectura"),
    s: b(
      "Chunked text, simpler directions, a glossary",
      "Texto en partes, instrucciones sencillas, glosario",
    ),
    i: "layers",
    h: "/tools/scaffold-generator/",
  },
  organizers: {
    l: b("Print a graphic organizer", "Imprimir un organizador gráfico"),
    s: b("Matched to the Key Language Use", "Según el uso clave del lenguaje"),
    i: "organizer",
    h: "/tools/graphic-organizers/",
  },
  warmups: {
    l: b("Project a 5-minute warm-up", "Proyectar un calentamiento de 5 minutos"),
    s: b("Ready to start class", "Listo para empezar la clase"),
    i: "sunrise",
    h: "/tools/warm-ups/",
  },
  game: {
    l: b("Turn my word list into a game", "Convertir mis palabras en un juego"),
    s: b("Six game styles", "Seis estilos de juego"),
    i: "game",
    h: "/tools/game-maker/",
  },
  activity: {
    l: b("Build a speaking or writing activity", "Crear una actividad de hablar o escribir"),
    s: b("Pair talk, stations and more", "Conversación en parejas, estaciones y más"),
    i: "blocks",
    h: "/tools/activity-builder/",
  },
  cards: {
    l: b("Print vocabulary cards", "Imprimir tarjetas de vocabulario"),
    s: b("Frayer or picture cards, with Spanish", "Tarjetas Frayer o con imágenes, con español"),
    i: "cards",
    h: "/tools/vocabulary-cards/",
  },
  playlist: {
    l: b("Make a practice playlist", "Crear una lista de práctica"),
    s: b("Share one link or QR code. No accounts", "Comparta un enlace o código QR. Sin cuentas"),
    i: "qr",
    h: "/tools/playlist-maker/",
  },
  readiness: {
    l: b("ACCESS readiness kit", "Kit de preparación para ACCESS"),
    s: b("Practice the test formats", "Practicar los formatos de la prueba"),
    i: "checklist",
    h: "/tools/readiness-kit/",
  },
  scores: {
    l: b("Make sense of ACCESS scores", "Entender los puntajes de ACCESS"),
    s: b("Groups and a family letter", "Grupos y una carta para la familia"),
    i: "score",
    h: "/tools/score-interpreter/",
  },
  early: {
    l: b("Early Language Path", "Ruta de lenguaje inicial"),
    s: b("Stories, sounds and pictures, with audio", "Cuentos, sonidos e imágenes, con audio"),
    i: "star",
    h: "/practice/early-primary/",
  },
  together: {
    l: b("Practice together in English", "Practicar juntos en inglés"),
    s: b("A guided start for families", "Un comienzo guiado para familias"),
    i: "people",
    h: "/access-practice-lab/family-start",
  },
  luma: {
    l: b("Open Luma full screen", "Abrir a Luma en pantalla completa"),
    s: b("Letters, meetings, homework and English", "Cartas, reuniones, tarea e inglés"),
    i: "star",
    h: "/access-guide/families/luma/",
  },
  lumaShare: {
    l: b("Share Luma with families", "Compartir a Luma con las familias"),
    s: b("A family guide in English and Spanish", "Una guía para familias en inglés y español"),
    i: "star",
    h: "/access-guide/families/luma/",
  },
};
/**
 * A step that opens Luma, the family guide, right on the page instead of going somewhere: `a` is the topic Luma
 * starts on (an intent id in lp/assets/luma/knowledge.js, or "together" / "school" / "hub"). tools/lp/pathfinder-e2e.mjs
 * checks each one is a topic Luma knows.
 */
const askLuma = (a, l, s) => ({ l, s, i: "star", a });
const domainLeaves = (band) =>
  DOMAINS.map((d) => ({ l: d.l, s: band.l, i: d.i, h: `/practice/${band.cluster}/${d.d}/` }));

const unitsOf = (units, area, grade) => units.filter((u) => u.area === area && u.grade === grade);
const unitLeaves = (units, area, grade) =>
  unitsOf(units, area, grade).map((u) => ({
    l: b(u.title, u.title),
    s: gradeName(grade),
    i: "content",
    h: `/content/${area}/grade-${grade}/${u.slug}/`,
  }));

function subjectNode(units, band, sub) {
  const grades = band.grades.filter((g) => unitsOf(units, sub.area, g).length);
  const n = grades.reduce((t, g) => t + unitsOf(units, sub.area, g).length, 0);
  if (!n)
    return {
      l: sub.l,
      s: b(
        "No unit for these grades yet: tools for any lesson",
        "Aún no hay unidad para estos grados: herramientas para cualquier clase",
      ),
      i: sub.i,
      q: pickTool,
      k: [
        TOOL.frames,
        TOOL.scaffold,
        TOOL.organizers,
        {
          l: b(`All ${sub.l.en} units`, `Todas las unidades de ${sub.l.es}`),
          s: b("Other grades", "Otros grados"),
          i: "content",
          h: `/content/${sub.area}/`,
        },
      ],
    };
  if (grades.length === 1)
    return {
      l: sub.l,
      s: unitCount(n),
      i: sub.i,
      q: pickUnit,
      k: unitLeaves(units, sub.area, grades[0]),
    };
  return {
    l: sub.l,
    s: unitCount(n),
    i: sub.i,
    q: b("Which grade?", "¿Qué grado?"),
    k: grades.map((g) => ({
      l: gradeName(g),
      s: unitCount(unitsOf(units, sub.area, g).length),
      i: "school",
      q: pickUnit,
      k: [
        {
          l: b(
            `Every ${gradeName(g).en} ${sub.l.en.toLowerCase()} unit`,
            `Todas las unidades de ${sub.l.es.toLowerCase()} de ${gradeName(g).es}`,
          ),
          s: b("One page with all of them", "Una página con todas"),
          i: "layers",
          h: `/content/${sub.area}/grade-${g}/`,
        },
        ...unitLeaves(units, sub.area, g),
      ],
    })),
  };
}

/** Teacher: band → subject → (grade) → unit; or band → English practice / classroom tools → page. */
function teacherTree(units) {
  return {
    q: b("Which grades do you teach?", "¿Qué grados enseña?"),
    k: BANDS.map((band) => ({
      l: band.l,
      s: band.s,
      i: "teacher",
      q: b("Which subject?", "¿Qué materia?"),
      k: [
        ...SUBJECTS.map((sub) => subjectNode(units, band, sub)),
        {
          l: b("English language practice", "Práctica del inglés"),
          s: b("Listening, reading, speaking, writing", "Escuchar, leer, hablar, escribir"),
          i: "practice",
          q: pickPage,
          k: band.cluster
            ? [...domainLeaves(band), TOOL.playlist, TOOL.readiness, TOOL.scores, TOOL.lumaShare]
            : [TOOL.early, TOOL.playlist, TOOL.warmups, TOOL.lumaShare],
        },
        {
          l: b("Any subject: classroom tools", "Cualquier materia: herramientas"),
          s: b("Warm-ups, games, frames, cards", "Calentamientos, juegos, marcos, tarjetas"),
          i: "tools",
          q: pickTool,
          k: [
            TOOL.warmups,
            TOOL.game,
            TOOL.activity,
            TOOL.cards,
            TOOL.frames,
            TOOL.scaffold,
            TOOL.organizers,
            TOOL.lumaShare,
          ],
        },
      ],
    })),
  };
}

/** Family: band → what you want help with → page (pages that know the grade open on it). */
function familyTree() {
  return {
    q: b("What grade is your child in?", "¿En qué grado está su hijo o hija?"),
    k: [
      ...BANDS.map(familyBand),
      askLuma(
        "explore",
        b("Not sure? Ask Luma", "¿No está seguro? Pregunte a Luma"),
        b(
          "The family guide answers by voice or text, in your language",
          "La guía para familias responde por voz o texto, en su idioma",
        ),
      ),
    ],
  };
}

function familyBand(band) {
  return {
    l: band.l,
    s: band.s,
    i: "family",
    q: b("What do you want help with?", "¿Con qué quiere ayuda?"),
    k: [
      {
        l: b("Practice English at home", "Practicar inglés en casa"),
        s: b("Short, calm practice together", "Práctica corta y tranquila, juntos"),
        i: "house",
        q: pickPage,
        k: [
          askLuma(
            "learn-english",
            b("Practice English with Luma", "Practicar inglés con Luma"),
            b(
              "Short lessons and conversations, out loud",
              "Lecciones cortas y conversaciones, en voz alta",
            ),
          ),
          ...(band.cluster ? [TOOL.together, ...domainLeaves(band)] : [TOOL.early, TOOL.together]),
        ],
      },
      {
        l: b("Math at home", "Matemáticas en casa"),
        s: b("Practice, and what your child learns", "Práctica, y lo que aprende su hijo o hija"),
        i: "ruler",
        q: pickPage,
        k: [
          askLuma(
            "math-home",
            b("Ask Luma for math ideas", "Pedir a Luma ideas de matemáticas"),
            b(
              "Quick ways to practice with things at home",
              "Formas rápidas de practicar con cosas de la casa",
            ),
          ),
          {
            l: b("Practice math together", "Practicar matemáticas juntos"),
            s: b("Math facts games for home", "Juegos de operaciones para la casa"),
            i: "blocks",
            h: "/math/fluency-lab/family/",
          },
          ...band.grades.map((g) => ({
            l: b(
              `What ${gradeName(g).en} learns in math`,
              `Lo que se aprende en matemáticas en ${gradeName(g).es}`,
            ),
            s: b("The math units for this grade", "Las unidades de matemáticas de este grado"),
            i: "content",
            h: `/content/math/grade-${g}/`,
          })),
        ],
      },
      {
        l: b("Talk with the school", "Hablar con la escuela"),
        s: b("Meetings, letters and your rights", "Reuniones, cartas y sus derechos"),
        i: "school",
        q: pickPage,
        k: [
          askLuma(
            "school-letter",
            b("Read a school letter with Luma", "Leer una carta de la escuela con Luma"),
            b("Luma explains it in plain words", "Luma la explica en palabras sencillas"),
          ),
          askLuma(
            "conference",
            b("Plan a teacher meeting with Luma", "Planear una reunión con Luma"),
            b("Questions to ask, in your language", "Preguntas para hacer, en su idioma"),
          ),
          askLuma(
            "interpreter",
            b("Ask Luma about an interpreter", "Preguntar a Luma por un intérprete"),
            b("What to say, and your right to one", "Qué decir, y su derecho a tener uno"),
          ),
          {
            l: b("Get ready for a teacher meeting", "Prepararse para una reunión con el maestro"),
            s: band.l,
            i: "checklist",
            h: `/access-guide/families/conference-guide/?grade=${band.id}`,
          },
          {
            l: b("Family Resources for these grades", "Recursos para familias de estos grados"),
            s: b("Routines, learning and rights", "Rutinas, aprendizaje y derechos"),
            i: "heart",
            h: `/access-guide/families/resources/?grade=${band.id}`,
          },
          TOOL.luma,
        ],
      },
      {
        l: b("The ACCESS test", "La prueba ACCESS"),
        s: b("What it is and what scores mean", "Qué es y qué significan los puntajes"),
        i: "guide",
        q: pickPage,
        k: [
          askLuma(
            "scores",
            b("Ask Luma about your child's scores", "Preguntar a Luma por los puntajes"),
            b("A plain answer about each number", "Una respuesta sencilla sobre cada número"),
          ),
          {
            l: b("What the ACCESS test is", "Qué es la prueba ACCESS"),
            s: b("In plain language", "En lenguaje sencillo"),
            i: "question",
            h: "/access-guide/what-is-access/",
          },
          {
            l: b("Read your child's score report", "Leer el informe de puntajes"),
            s: b("What each number means", "Qué significa cada número"),
            i: "score",
            h: "/access-guide/scores/",
          },
          {
            l: b("Help on test day", "Ayudar el día de la prueba"),
            s: b("Sleep, breakfast and calm", "Dormir, desayunar y calma"),
            i: "sunrise",
            h: "/access-guide/test-day/",
          },
          {
            l: b("The guide for families", "La guía para familias"),
            s: b("Everything in English and Spanish", "Todo en inglés y español"),
            i: "family",
            h: "/access-guide/families/",
          },
        ],
      },
      {
        l: b("Homework help", "Ayuda con la tarea"),
        s: b("Help without doing it for them", "Ayudar sin hacerla por ellos"),
        i: "pencil",
        q: pickPage,
        k: [
          askLuma(
            "help-child",
            b("Get homework help from Luma", "Recibir ayuda con la tarea de Luma"),
            b(
              "Directions explained, without doing the work",
              "Instrucciones explicadas, sin hacer el trabajo",
            ),
          ),
          {
            l: b("Use AI to help with homework", "Usar IA para ayudar con la tarea"),
            s: b("Steps that keep your child thinking", "Pasos que mantienen a su hijo pensando"),
            i: "computer",
            h: "/access-guide/families/ai-help/",
          },
          TOOL.luma,
        ],
      },
    ],
  };
}

export const pathfinderTrees = (units) => ({ teacher: teacherTree(units), family: familyTree() });

/** Every Luma topic in both trees (for the e2e test). */
export function pathfinderLumaTopics(units) {
  const out = [];
  const walk = (n) => (n.a ? out.push(n.a) : (n.k || []).forEach(walk));
  for (const t of Object.values(pathfinderTrees(units))) walk(t);
  return out;
}

/** Every destination in both trees (for the route test). */
export function pathfinderLinks(units) {
  const out = [];
  const walk = (n) => (n.h ? out.push(n.h) : (n.k || []).forEach(walk));
  for (const t of Object.values(pathfinderTrees(units))) walk(t);
  return out;
}

/** Every icon the trees use (each must exist in the sprite). */
export function pathfinderIcons(units) {
  const out = new Set();
  const walk = (n) => (n.i && out.add(n.i), (n.k || []).forEach(walk));
  for (const t of Object.values(pathfinderTrees(units))) walk(t);
  return [...out];
}

/** Interface words for the charts (merged into the site's i18n strings). */
export function pathfinderStrings() {
  return {
    "pf.title": b("Find your way", "Encuentre su camino"),
    "pf.lede": b(
      "Start with the grade. Each step narrows it down until you reach the right page.",
      "Empiece con el grado. Cada paso le acerca a la página correcta.",
    ),
    "pf.teacher": b("Teacher path", "Ruta para docentes"),
    "pf.family": b("Family path", "Ruta para familias"),
    "pf.back": b("Back", "Atrás"),
    "pf.open": b("Open", "Abrir"),
    "pf.start": b("Start over", "Empezar de nuevo"),
  };
}

const ic = (name) => raw(icon(name, { cls: "fyw-ic" }));

/** A short map of links for readers without JavaScript (the live chart replaces it). */
function fallback(kind) {
  const rows =
    kind === "teacher"
      ? BANDS.map(
          (band) =>
            html`<li><strong>${band.l.en}:</strong> ${band.cluster ? html`<a href="/practice/${band.cluster}/">English practice</a>` : html`<a href="/practice/early-primary/">Early practice</a>`} · ${band.grades.map((g, i) => html`${i ? " · " : ""}<a href="/content/math/grade-${g}/">${gradeName(g).en} math</a>`)}</li>`,
        )
      : BANDS.map(
          (band) =>
            html`<li><strong>${band.l.en}:</strong> <a href="/access-guide/families/resources/?grade=${band.id}">Family Resources</a> · <a href="/access-guide/families/conference-guide/?grade=${band.id}">Teacher meeting</a></li>`,
        );
  return html`<ul class="fyw-fallback">${rows}</ul>`;
}

function card(kind) {
  return html`<article class="fyw-card fyw-card--${kind}" data-pf="${kind}" aria-labelledby="pf-${kind}-title">
<header class="fyw-head"><span class="fyw-badge">${ic(kind)}</span><h3 id="pf-${kind}-title" data-i18n="pf.${kind}">${kind === "teacher" ? "Teacher path" : "Family path"}</h3></header>
<div class="fyw-chart" data-fyw-chart></div>
${fallback(kind)}
</article>`;
}

/** The section that goes on the homepage, after the three doors. */
export function pathfinderSection(data, assets = {}) {
  return html`<section class="section fyw-wrap" aria-labelledby="pf-title">
<link rel="stylesheet" href="/lp/assets/pathfinder.css${assets.pathfinderCss ? `?v=${assets.pathfinderCss}` : ""}">
<h2 id="pf-title" data-i18n="pf.title">Find your way</h2>
<p class="fyw-lede" data-i18n="pf.lede">Start with the grade. Each step narrows it down until you reach the right page.</p>
<div class="fyw-cards">${card("teacher")}${card("family")}</div>
${raw(`<script type="application/json" id="pf-data">${jsonBlock(pathfinderTrees(data.units))}</script>`)}
</section>`;
}
