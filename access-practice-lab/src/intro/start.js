// Teacher start (/start and its pages). One stable, shareable place that answers "where do I start?" with four
// teacher tasks and one short grouped list, then hands each choice to its own page:
//   /start          four tasks + grouped links /start/tour      teacher tour (4 parts, learn by doing)
//   /start/explore  Try It. Adapt It. Use It.   /start/guide     quick guide (printable)
//   /start/lesson   featured lesson             (the presenter view was taken down 2026-11-11; PD files live off-site)
// The route names avoid the word "teacher": Pages gates any path containing it behind the teacher password.
import { i18nFor } from "../i18n.js";
import { audienceMapHTML } from "../sitemap-ui.js";
import { html, icon } from "../util.js";
import { onBandClick, pickFromParam, teacherPick } from "./band.js";
import { START_CHOICES } from "./data.js";
import { bindGuide } from "./guide.js";
import { loadIntro } from "./state.js";
import { tourStatus } from "./tour/model.js";
import { K1_PICKS, K1_ROUTE, k1Status } from "./tour-k1-data.js";
import { onOverviewClick, overviewHTML, tourHref } from "./start-overview.js";
import { familyRoute } from "./start-resources.js";
import { teacherBand } from "./shell.js";
import { labHref } from "./ui.js";

const PAGES = {
  tour: () => import("./tour.js"),
  "tour-k1": () => import("./tour-k1.js"),
  explore: () => import("./explore.js"),
  guide: () => import("./quick-guide.js"),
  lesson: () => import("./lesson.js"),
  activities: () => import("./activities.js"),
  "quick-start": () => import("./quick-start.js"),
};

let current = null;

// Kindergarten and Grade 1 have their own tour (tour-k1.js); the tour choice names it for those grades.
const isK1 = (pick) => K1_PICKS.includes(pick);

/** The four big jobs a teacher comes here for. Each opens the page that does the job. */
const TASKS = [
  {
    id: "lesson",
    href: "/access-teacher/classroom/",
    icon: "classroom",
    name: ["Find an activity for my lesson", "Buscar una actividad para mi lección"],
    detail: ["Pick your unit and lesson, then open a ready activity.", "Elija su unidad y lección, y abra una actividad lista."],
  },
  {
    id: "access",
    route: "/access-prep",
    icon: "tests",
    name: ["Prepare for the ACCESS test", "Preparar el examen ACCESS"],
    detail: ["Practice for all four parts: Listening, Speaking, Reading and Writing.", "Práctica para las cuatro partes: escuchar, hablar, leer y escribir."],
  },
  {
    id: "class",
    route: "/class",
    icon: "launch",
    name: ["Share practice with my class", "Compartir práctica con mi clase"],
    detail: ["Send one link or code. Students need no account.", "Envíe un enlace o código. Los estudiantes no necesitan cuenta."],
  },
  {
    id: "data",
    href: "/access-teacher/predictive/?demo=1",
    icon: "growth",
    name: ["See my class data", "Ver los datos de mi clase"],
    detail: ["Scores, growth and what to teach next. Try it with a sample class.", "Puntajes, progreso y qué enseñar después. Pruébelo con una clase de ejemplo."],
  },
];

function tasksHTML(I) {
  return html`<section class="ts-tasks" aria-labelledby="tsTasksTitle">
    <h2 id="tsTasksTitle">${I.T("What do you want to do?", "¿Qué quiere hacer?")}</h2>
    <ul class="in-choices ts-task-list">
      ${TASKS.map(
        (t) => html`<li>
          <a class="in-choice is-${t.id}" href="${t.href || labHref(t.route)}" data-start-task="${t.id}">
            <span class="in-ic" aria-hidden="true">${icon(t.icon)}</span>
            <span class="in-choice-text"><strong>${I.T(...t.name)}</strong><span>${I.T(...t.detail)}</span></span>
            <span class="in-go" aria-hidden="true">${icon("arrow-right")}</span>
          </a>
        </li>`,
      )}
    </ul>
  </section>`;
}

/** Everything else a teacher reaches for, in three short groups. Each row is listed once. */
const linkGroups = (pick, resume) => {
  const k1 = isK1(pick);
  const tour = START_CHOICES.find((c) => c.id === "tour");
  const tourName = k1
    ? resume
      ? ["Continue the K–1 Teacher Tour", "Continuar el recorrido K–1"]
      : ["Take the K–1 Teacher Tour", "Hacer el recorrido K–1"]
    : resume
      ? ["Continue the Teacher Tour", "Continuar el recorrido"]
      : [tour.name, "Hacer el recorrido para maestros"];
  const choice = (id, es) => {
    const c = START_CHOICES.find((x) => x.id === id);
    return { id, href: labHref(c.route), name: [c.name, es[0]], detail: [c.detail, es[1]] };
  };
  return [
    {
      id: "learn",
      title: ["Learn the site", "Conocer el sitio"],
      links: [
        {
          id: "tour",
          href: k1 ? `${labHref(K1_ROUTE)}?grades=${pick}` : tourHref(pick),
          name: tourName,
          detail: [tour.detail, "Pruebe una actividad como estudiante y luego prepare una para su clase. Unos 8 minutos."],
        },
        choice("explore", ["Explorar por 20 minutos", "Elija una destreza, pruebe una actividad y planéela."]),
        choice("guide", ["Abrir la guía rápida", "Dos páginas para imprimir o guardar, más la guía de actividades."]),
        { id: "site-guide", href: labHref("/site-guide"), name: ["Site Guide", "Guía del sitio"], detail: ["Everything on the site, by section.", "Todo el sitio, por sección."] },
      ],
    },
    {
      id: "plan",
      title: ["Plan and teach", "Planear y enseñar"],
      links: [
        { id: "lesson-builder", href: labHref("/lesson-builder"), name: ["Lesson Builder", "Creador de lecciones"], detail: ["Build a lesson from real activities.", "Arme una lección con actividades reales."] },
        { id: "twr", href: labHref("/twr"), name: ["TWR writing", "Escritura TWR"], detail: ["Sentence-first writing practice for every grade band.", "Práctica de escritura que empieza por la oración, para cada grado."] },
        { id: "write", href: labHref("/write/start"), name: ["Writing options", "Opciones de escritura"], detail: ["Choose TWR or the Writing Lab.", "Elija TWR o el Laboratorio de escritura."] },
        { id: "goals", href: "/access-teacher/predictive/?demo=1&tab=toolkit&tool=goals", name: ["Goal-setting form", "Formulario de metas"], detail: ["Pick a grade, skill and goal. Print, save as PDF or Word.", "Elija grado, destreza y meta. Imprima o guarde en PDF o Word."] },
      ],
    },
    {
      id: "class",
      title: ["Your class", "Su clase"],
      links: [
        { id: "hub", href: "/access-teacher/", name: ["Teacher Hub", "Centro para maestros"], detail: ["Your class, assignments and evidence.", "Su clase, tareas y evidencia."] },
        { id: "families", href: labHref(familyRoute(pick)), name: ["Family practice page", "Página de práctica para familias"], detail: ["Send one link home, in English or Spanish.", "Envíe un enlace a casa, en inglés o español."] },
      ],
    },
  ];
};

function linksHTML(I, pick, resume) {
  return html`<section class="ts-links" aria-labelledby="tsLinksTitle">
    <h2 id="tsLinksTitle">${I.T("More for teachers", "Más para maestros")}</h2>
    <div class="ts-link-groups">
      ${linkGroups(pick, resume).map(
        (g) => html`<div class="ts-link-group" data-start-group="${g.id}">
          <h3>${I.T(...g.title)}</h3>
          <ul>
            ${g.links.map(
              (l) => html`<li>
                <a href="${l.href}" data-start-link="${l.id}"><strong>${I.T(...l.name)}</strong><span>${I.T(...l.detail)}</span></a>
              </li>`,
            )}
          </ul>
        </div>`,
      )}
    </div>
    <p class="fine k1t-start-link">
      ${
        isK1(pick)
          ? html`${I.T("Teach Grades 3–8 too?", "¿También enseña los grados 3 a 8?")} <a href="${tourHref("4-5")}">${I.T("Take the Teacher Tour for Grades 3–8", "Hacer el recorrido para los grados 3 a 8")}</a>.`
          : html`${I.T("Teach Kindergarten or Grade 1?", "¿Enseña kínder o 1.er grado?")} <a href="${labHref(K1_ROUTE)}">${I.T("Take the K–1 Teacher Tour", "Hacer el recorrido K–1")}</a>.`
      }
    </p>
  </section>`;
}

const CHIPS = [
  ["Kindergarten to Grade 8", "De kínder a 8.º grado"],
  ["No student accounts", "Sin cuentas de estudiante"],
  ["Students choose their help", "Los estudiantes eligen su ayuda"],
  ["Feedback, never scores", "Comentarios, nunca calificaciones"],
];
const TITLE = "Start here: The Language Page for teachers";

// Order: what the site is, four big tasks, one short grouped list, then every longer section folded (domains with
// the grade picker, Mr. Neft, how it teaches, resources, families, sharing, Grades 6–8 extras, the full toolkit).
function hubHTML(ctx) {
  const I = i18nFor(ctx);
  const pick = teacherPick(ctx);
  const intro = loadIntro();
  const resume = (isK1(pick) ? k1Status(intro) : tourStatus(intro)).state === "continue";
  return html`<article class="in-page in-hub" aria-labelledby="introTitle">
    ${teacherBand({
      active: "overview",
      size: "hub",
      eyebrow: I.T("For teachers · The Language Page", "Para maestros · The Language Page"),
      title: TITLE,
      lead: I.T(
        "Classroom practice in listening, speaking, reading and writing for multilingual learners, Kindergarten to Grade 8.",
        "Práctica para el salón en escuchar, hablar, leer y escribir para estudiantes multilingües, de kínder a 8.º grado.",
      ),
      meta: html`<ul class="ts-chips" aria-label="${I.S("At a glance", "De un vistazo")}">
        ${CHIPS.map((c) => html`<li>${I.T(...c)}</li>`)}
      </ul>`,
    })}
    ${tasksHTML(I)} ${linksHTML(I, pick, resume)}
    ${overviewHTML(pick, I)}
    ${audienceMapHTML(I, ctx.band, "teacher", {
      id: "teacherToolkit",
      fold: true,
      title: [
        "Your teacher toolkit: every part of the site",
        "Su caja de herramientas: cada parte del sitio",
      ],
      lead: [
        "Grouped the same way as the menu at the top. Each section opens its own page with filters.",
        "Agrupado igual que el menú de arriba. Cada sección abre su propia página con filtros.",
      ],
    })}
  </article>`;
}

const hub = {
  render: async (ctx) => ({ title: TITLE, html: hubHTML(ctx) }),
  mount: () => bindGuide(),
  onClick: (e, ctx) => onBandClick(e, ctx) || onOverviewClick(e),
};

/** /start/tour with ?grades=K or 1 (the Start page's domain cards) opens the K–1 tour; 3–8 links are unchanged. */
const pageId = (route) =>
  route.id === "tour" && isK1(pickFromParam(route.grades)) ? "tour-k1" : route.id || "";

export async function render(ctx) {
  const loader = PAGES[pageId(ctx.route)];
  const page = loader ? await loader() : hub;
  if (page !== current) current?.unmount?.();
  current = page;
  return page.render(ctx);
}

export const mount = (root, ctx) => current?.mount?.(root, ctx);
export const unmount = () => {
  current?.unmount?.();
  current = null;
};
export const onClick = (e, ctx) => current?.onClick?.(e, ctx) ?? false;
export const onChange = (e, ctx) => current?.onChange?.(e, ctx);
export const onInput = (e, ctx) => current?.onInput?.(e, ctx);
export const onKey = (e, ctx) => current?.onKey?.(e, ctx);
