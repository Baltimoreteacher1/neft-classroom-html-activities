// Lab chrome: brand mark, top navigation, "More" menu and footer. One place so the static shell in
// index.html and the live (bilingual) chrome never describe different navigation.
import { footerParts } from "../../shared/lp-review/labels.mjs";
import { isEarlyBand } from "./bands.js";
import { brandName, isLanguagePage, maker } from "./brand.js";
import { langSwitchHTML } from "./i18n.js";
import { CHROME } from "./acc/copy.js";
import { readTeacherRole, syncAudience } from "./audience.js";
import { registerFor } from "./register.js";
import { DESTINATIONS, SECTIONS, SKILLS, inBand, locate } from "./sitemap.js";
import { familyTourHost } from "./family-tour-host.js";
import { GRADE_PICKS } from "./grade-bands.js";
import { BASE, html, icon, raw } from "./util.js";
import { gradeSelectHTML } from "./wayfinding.js";

// The lab-wide review line in the footer: how many Spanish sets a person has reviewed. It lives here, not in
// review/mark.js, so first paint loads only the label text (shared/lp-review/labels.mjs). review/status.js upgrades it.
const footerMark = (I) =>
  html`<p class="lp-rv lp-rv-foot" data-lp-review-foot data-lp-mode="${I.mode}">${footerParts({ total: 0, reviewed: 0 }, I.mode).map(
    (p, i) => html`${i ? " · " : ""}<span lang="${p.lang}">${p.text}</span>`,
  )}</p>`;

export const LOGO = raw(
  `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x="2" y="2" width="17" height="17" rx="5.5" fill="#075568"/><rect x="21" y="2" width="17" height="17" rx="5.5" fill="#2e4a94"/><rect x="2" y="21" width="17" height="17" rx="5.5" fill="#8a3a5c"/><rect x="21" y="21" width="17" height="17" rx="5.5" fill="#9a4a26"/><path d="M6.5 14.5v-2a4 4 0 0 1 8 0v2" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M26 7.5h8M26 11h8M26 14.5h5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><rect x="8.3" y="25" width="4.4" height="7" rx="2.2" fill="#fff"/><path d="M26.5 33.5l7-7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
);

// The top row names the audiences, not the sections: Teachers · Students · Families · Find Resources · Help (Home is the wordmark).
// Which one is current comes from the route: a few views name their place directly, every other page is placed by
// its site-map section (src/sitemap.js), and anything left over by its visual register (src/register.js).
const VIEW_TOP = Object.freeze({
  home: "home",
  students: "students",
  early: "students",
  journey: "students",
  "session-done": "students",
  "family-start": "families",
  search: "find",
  "site-guide": "help",
  start: "teachers",
});
const SECTION_TO_TOP = { practice: "students", play: "students", progress: "students", prep: "students", teach: "teachers", family: "families", help: "help" };
const REGISTER_TO_TOP = { teacher: "teachers", family: "families", student: "students" };

export function currentTop(route = {}) {
  const view = route.view || "home";
  if (VIEW_TOP[view]) return VIEW_TOP[view];
  // /explore with no section is the whole-site directory: a way of finding resources.
  if (view === "explore") return route.id ? SECTION_TO_TOP[route.id] || "students" : "find";
  const here = locate(route);
  if (here && SECTION_TO_TOP[here.section]) return SECTION_TO_TOP[here.section];
  return REGISTER_TO_TOP[registerFor(view)];
}

/**
 * The five top-row destinations, the same for every grade band. Home is the wordmark (it opens the grade chooser, so
 * it stays bare), BCPSS Teachers sits in More. Students carries the band so the Student Hub can send K-3 learners
 * to their picture-first early home.
 */
export function primaryLinks(band, T) {
  const q = band ? `?grades=${band}` : "";
  const familyPick = GRADE_PICKS.find((pick) => pick.content.includes(band))?.id;
  const familyHref = familyPick
    ? `${BASE}/family-start?pick=${familyPick}${band ? `&grades=${band}` : ""}`
    : `${BASE}/family-start${q}`;
  return [
    { id: "esol", group: "teachers", role: "esol", icon: "teacher", label: T("ESOL", "ESOL"), full: T("ESOL teachers", "Docentes de ESOL"), href: "/access-teacher/?role=esol" },
    { id: "classroom", group: "teachers", role: "classroom", icon: "teacher", label: T("Classroom", "Aula"), full: T("Classroom teachers", "Docentes de aula"), href: "/access-teacher/?role=classroom" },
    { id: "students", icon: "reading", label: T("Students", "Estudiantes"), href: `${BASE}/students${q}` },
    { id: "families", icon: "families", label: T("Families", "Familias"), href: familyHref },
    { id: "find", icon: "search", label: T("Find Resources", "Buscar recursos"), href: `${BASE}/search${q}` },
    { id: "help", icon: "help", label: T("Help", "Ayuda"), href: `${BASE}/site-guide${q}` },
  ];
}

/**
 * Everything the top row held before the audience redesign, one click away at the top of More. Access Prep leads
 * (students and teachers look for it by name). K–3 bands get their early home, activity finder and Passport.
 */
export function formerTopLinks(band, T) {
  const q = `?grades=${band}`;
  const learner = isEarlyBand(band)
    ? [
        { id: "early", icon: "road", label: T("Early learners home", "Página de primeros grados"), href: `${BASE}/early${q}` },
        { id: "practice", icon: "library", label: T("Find an activity", "Buscar una actividad"), href: `${BASE}/library${q}` },
        { id: "growth", icon: "passport", label: T("My Passport", "Mi Pasaporte"), href: `${BASE}/passport${q}` },
      ]
    : [
        { id: "practice", icon: "reading", label: T("Practice", "Practicar"), href: `${BASE}/explore/practice${q}` },
        { id: "explore", icon: "sparkle", label: T("Games & Worlds", "Juegos y mundos"), href: `${BASE}/explore/play${q}` },
        { id: "growth", icon: "growth", label: T("My Progress", "Mi progreso"), href: `${BASE}/explore/progress${q}` },
      ];
  return [
    { id: "access-prep", icon: "tests", label: T("Access Prep", "Preparación ACCESS"), href: `${BASE}/access-prep${q}`, featured: true },
    ...learner,
    { id: "book-studio", icon: "writing", label: T("Create a Book", "Crear un libro"), href: `${BASE}/book-studio${q}` },
    { id: "bcpss", icon: "classroom", label: T("BCPSS Teachers", "Docentes de BCPSS"), href: "/bcpss-teachers" },
    { id: "site-guide", icon: "help", label: T("Site Guide", "Guía del sitio"), href: `${BASE}/site-guide${q}` },
  ];
}

function primaryMenuGroups(band, T) {
  const q = `?grades=${band}`;
  const link = (name, label, path) => ({
    icon: name,
    label,
    href: path.startsWith("/") && !path.startsWith(BASE) ? path : path.includes("grades=") ? `${BASE}/${path}` : `${BASE}/${path}${path.includes("?") ? `&grades=${band}` : q}`,
  });
  if (isEarlyBand(band)) return menuGroups(band, T);
  return [
    {
      title: T("Practice by skill", "Práctica por destreza"),
      items: [
        link("listening", T("Listening", "Escuchar"), "Listening"),
        link("reading", T("Reading", "Leer"), "Reading"),
        link("speaking", T("Speaking", "Hablar"), "Speaking"),
        link("writing", T("Writing", "Escribir"), "Writing"),
        link("library", T("Vocabulary", "Vocabulario"), "wordlab"),
      ],
      all: link("grid", T("See all", "Ver todo"), "explore/practice"),
    },
    {
      title: T("Journeys & support", "Recorridos y apoyo"),
      items: [
        link("road", T("My Journey Map", "Mi mapa de recorrido"), "journey/map"),
        link("road", T("My readiness plan", "Mi plan de preparación"), "ready-plan"),
        link("listening", T("Audio practice", "Práctica con audio"), "audio-practice/"),
        link("families", T("Family Corner", "Rincón de la familia"), "family"),
        link("teacher", T("Journey teacher guide", "Guía docente del recorrido"), "journey/guide"),
      ],
    },
  ];
}

function menuGroups(band, T) {
  const q = `?grades=${band}`;
  const link = (name, label, path) => ({
    icon: name,
    label,
    href: path.startsWith("/") && !path.startsWith(BASE) ? path : path.includes("grades=") ? `${BASE}/${path}` : `${BASE}/${path}${path.includes("?") ? `&grades=${band}` : q}`,
  });
  if (isEarlyBand(band))
    return [
      {
        title: T("My practice", "Mi práctica"),
        items: [
          link("home", T("Early learners home", "Página de primeros grados"), "early"),
          link("listening", T("Listening", "Escuchar"), "Listening"),
          link("reading", T("Reading", "Leer"), "Reading"),
          link("speaking", T("Speaking", "Hablar"), "Speaking"),
          link("writing", T("Writing", "Escribir"), "Writing"),
          link("library", T("Find an activity", "Buscar una actividad"), "library"),
        ],
      },
      {
        title: T("Families and teachers", "Familias y docentes"),
        items: [
          familyTourHost()
            ? link("families", T("Family Tour", "Recorrido familiar"), "family-tour/")
            : link("families", T("Families: Practice Together", "Familias: Practicar juntos"), "practice-together"),
          link("families", T("Family Corner", "Rincón de la familia"), "family"),
          link("passport", T("My Passport", "Mi Pasaporte"), "passport"),
          link("classroom", T("My class", "Mi clase"), "class"),
          link("classroom", T("Live class quiz", "Cuestionario de clase en vivo"), "class/quiz"),
          link("teacher", T("Teacher Hub", "Centro docente"), "/access-teacher/"),
          link("launch", T("Launch Studio", "Estudio de lanzamiento"), "launch-studio"),
          link("teacher", T("Activity Studio", "Estudio de actividades"), "activity-studio"),
          link("language", T("Content-Teacher ESOL Bridge", "Puente ESOL para docentes"), "content-bridge"),
        ],
      },
    ];
  // Every other band: one group per site-map section, `top` destinations only, then "See all" to that section's hub.
  // Practice is split by skill so no group is a wall of links.
  const dest = (d) => link(d.icon, T(...d.title), d.href);
  const groups = [];
  for (const sec of SECTIONS) {
    const items = DESTINATIONS.filter((d) => d.section === sec.id && d.top && inBand(d, band));
    if (sec.id === "practice") {
      for (const sk of SKILLS) {
        const list = items.filter((d) => d.skill === sk.id);
        if (list.length) groups.push({ title: html`${T(...sec.title)} · ${T(...sk.title)}`, items: list.map(dest), all: link("grid", T("See all", "Ver todo"), `explore/practice?skill=${sk.id}`) });
      }
    } else if (items.length) groups.push({ title: T(...sec.title), items: items.map(dest), all: link("grid", T("See all", "Ver todo"), `explore/${sec.id}`) });
  }
  return groups;
}

/**
 * A student's places, the same on every student page: one tap from any activity to any skill. Plain verbs, one icon
 * each. `on` marks where the student is now, from the site map.
 */
export function studentPlaces(ctx, T) {
  const route = ctx.route || {};
  const q = ctx.band ? `?grades=${ctx.band}` : "";
  const here = locate(route);
  const view = route.view || "home";
  const skill = here?.section === "practice" ? here.skill : "";
  const words = view === "wordlab" || view === "vocabulary" || /^(Words|Language|Vocabulary)/.test(skill || "");
  const on =
    view === "students" || view === "early" ? "home"
    : view === "class" ? "class"
    : here?.section === "play" || (view === "explore" && route.id === "play") ? "games"
    : words ? "words"
    : ["Listening", "Reading", "Speaking", "Writing"].includes(route.domain || skill) ? (route.domain || skill).toLowerCase()
    : "";
  const place = (id, name, en, es, path) => ({ id, icon: name, label: T(en, es), href: `${BASE}/${path}${q}`, on: id === on });
  return [
    place("home", "home", "Home", "Inicio", "students"),
    place("listening", "listening", "Listen", "Escuchar", "Listening"),
    place("reading", "reading", "Read", "Leer", "Reading"),
    place("speaking", "speaking", "Speak", "Hablar", "Speaking"),
    place("writing", "writing", "Write", "Escribir", "Writing"),
    place("words", "words", "Words", "Palabras", isEarlyBand(ctx.band) ? "library" : "wordlab"),
    place("games", "sparkle", "Games", "Juegos", "explore/play"),
    place("class", "classroom", "My class", "Mi clase", "class"),
  ];
}

/** The student's More menu: their own things, a few favourite places, then one link for adults. */
function studentMenuHTML(ctx, I, deviceGroup) {
  const { T } = I;
  const q = `?grades=${ctx.band}`;
  const row = (name, en, es, href) => html`<a href="${href}">${icon(name)}${T(en, es)}</a>`;
  return html`<div class="menu-group">
      <h2>${T("My work", "Mi trabajo")}</h2>
      ${row("growth", "My progress", "Mi progreso", `${BASE}/explore/progress${q}`)}
      ${row("road", "My journey map", "Mi mapa de recorrido", `${BASE}/journey/map${q}`)}
      ${row("passport", "My Passport", "Mi Pasaporte", `${BASE}/passport${q}`)}
      ${row("tests", "Get ready for ACCESS", "Prepárate para ACCESS", `${BASE}/access-prep${q}`)}
    </div>
    <div class="menu-group">
      <h2>${T("More to do", "Más para hacer")}</h2>
      ${row("worlds", "Future Language Lab", "Laboratorio de Lenguaje del Futuro", `${BASE}/future-language${q}`)}
      ${row("writing", "Make a book", "Crear un libro", `${BASE}/book-studio${q}`)}
      ${row("grid", "See all activities", "Ver todas las actividades", `${BASE}/explore${q}`)}
      ${row("help", "Help", "Ayuda", `${BASE}/site-guide${q}`)}
    </div>
    ${deviceGroup}
    <p class="menu-adults"><a href="${BASE}/?choose=1">${T("For teachers and families", "Para docentes y familias")} <span aria-hidden="true">→</span></a></p>`;
}

export function navHTML(ctx, I, { student = false } = {}) {
  const { T, S } = I;
  const band = ctx.band;
  const view = ctx.route?.view || "home";
  const current = currentTop(ctx.route);
  // Entering a hub remembers its audience for the "Back to <Hub>" link (src/audience.js); the shell renders the
  // navigation on every route, so this is the one place every lab page passes through.
  syncAudience(ctx.route);
  const topLink = (l) =>
    html`<a class="top-link top-aud top-aud-${l.id}" data-audience-link="${l.group || l.id}" ${l.full ? raw(`aria-label="${l.full}" title="${l.full}"`) : ""} ${l.role ? raw(`data-door-role="${l.role}"`) : ""} href="${l.href}" ${(l.group || l.id) === current && (!l.role || l.role === readTeacherRole()) ? raw('aria-current="page"') : ""}
      >${icon(l.icon)}<span>${l.label}</span></a
    >`;
  const focused = view === "test" || view === "assess";
  const q = band ? `?grades=${band}` : "";
  const early = isEarlyBand(band);
  const renderGroup = (g) =>
    html`<div class="menu-group">
      <h2>${g.title}</h2>
      ${g.items.map((i) => html`<a href="${i.href}">${icon(i.icon)}${i.label}</a>`)}
      ${g.all ? html`<a class="menu-all" href="${g.all.href}">${g.all.label} →</a>` : ""}
    </div>`;
  const deviceGroup = html`<div class="menu-group">
          <h2>${T("This device", "Este dispositivo")}</h2>
          <button type="button" class="menu-item" data-lab-save>
            ${icon("save")}${T("Save and resume", "Guardar y continuar")}
          </button>
          <span class="text-size" role="group" aria-label="${S("Text size", "Tamaño del texto")}"
            ><button
              type="button"
              class="ts-btn"
              data-text-size="-0.1"
              aria-label="${S("Smaller text", "Texto más pequeño")}"
            >
              A−</button
            ><button
              type="button"
              class="ts-btn"
              data-text-size="0.1"
              aria-label="${S("Bigger text", "Texto más grande")}"
            >
              A+
            </button></span
          >
        </div>`;
  const plain = student && !focused;
  return html`${plain ? html`<div class="top-places">${studentPlaces(ctx, T).map((p) => html`<a class="top-place" data-student-place="${p.id}" href="${p.href}" ${p.on ? raw('aria-current="page"') : ""}>${icon(p.icon)}<span>${p.label}</span></a>`)}</div>` : primaryLinks(band, T).map(topLink)}
    ${focused ? html`<span class="mode-flag">${icon("tests")}<span>${T("Focused practice mode", "Modo de práctica enfocada")}</span></span>` : ""}
    ${focused ? "" : gradeSelectHTML(ctx, I)}
    ${langSwitchHTML(I.mode)}
    <details class="lab-utilities">
      <summary>${icon("menu")}<span>${T("More", "Más")}</span></summary>
      <div class="lab-utilities-body">
        ${plain ? studentMenuHTML(ctx, I, deviceGroup) : html`<div class="menu-group menu-compact menu-go">
          <h2>${T("Go to", "Ir a")}</h2>
          ${formerTopLinks(band, T).map((l) => html`<a ${l.featured ? raw('class="menu-featured"') : ""} data-menu-link="${l.id}" href="${l.href}">${icon(l.icon)}${l.label}</a>`)}
        </div>
        ${primaryMenuGroups(band, T).map(renderGroup)}
        ${deviceGroup}
        <div class="menu-explore-row">
          <a class="menu-all menu-explore-all" href="${BASE}/explore${q}"
            >${icon("grid")}<span>${T("Everything on the site", "Todo el sitio")}</span><span aria-hidden="true"> →</span></a
          >
        </div>
        ${early
          ? ""
          : html`<details class="menu-more-all">
              <summary>${T("More destinations", "Más destinos")}</summary>
              <div class="menu-more-grid">${menuGroups(band, T).map(renderGroup)}</div>
            </details>`}`}
        <p class="fine menu-note" data-save-unavailable hidden>
          ${T("Site saving is unavailable. Use Passport to export your lab work.", "El guardado del sitio no está disponible. Usa Pasaporte para exportar tu trabajo.")}
        </p>
      </div>
    </details>`;
}

export function footerHTML(ctx, I) {
  const { T, S } = I;
  const band = ctx.band;
  const q = `?grades=${band}`;
  const col = (title, label, links) => html`<nav class="footer-links" aria-label="${label}">
    <h2>${title}</h2>
    ${links.map(([href, text]) => html`<a href="${href}">${text}</a>`)}
  </nav>`;
  return html`<div class="footer-brand">
      <strong>${brandName(T("ACCESS Practice Lab", "Laboratorio de práctica ACCESS"))}</strong>
      <p>
        ${isLanguagePage() ? T("Classroom practice in listening, reading, speaking and writing for multilingual learners from kindergarten to grade 8.", "Práctica de clase en comprensión auditiva, lectura, expresión oral y escritura para estudiantes multilingües de kínder a 8.º grado.") : T("Classroom practice in listening, reading, speaking and writing for multilingual learners from kindergarten to grade 8, by EduWonderLab.", "Práctica de clase en comprensión auditiva, lectura, expresión oral y escritura para estudiantes multilingües de kínder a 8.º grado, por EduWonderLab.")}
      </p>
      ${footerMark(I)}
    </div>
    <div class="footer-grid">
      ${col(T("Students", "Estudiantes"), S("For students", "Para estudiantes"), [
        [`${BASE}/students${q}`, T("Start practicing", "Empezar a practicar")],
        [`${BASE}/explore/practice${q}`, T("Practice by skill", "Práctica por destreza")],
        [`${BASE}/explore/play${q}`, T("Games and worlds", "Juegos y mundos")],
        [`${BASE}/book-studio${q}`, T("Create a Book", "Crear un libro")],
        [`${BASE}/ready-plan${q}`, T("My readiness plan", "Mi plan de preparación")],
        [`${BASE}/passport${q}`, T("My Passport and growth", "Mi pasaporte y progreso")],
      ])}
      ${col(T("Families", "Familias"), S("For families", "Para familias"), [
        [`${BASE}/family-start${q}`, T("Families: start here", "Familias: empiecen aquí")],
        familyTourHost()
          ? [`${BASE}/family-tour/`, T("Family Tour", "Recorrido familiar")]
          : [`${BASE}/practice-together${q}`, T("Practice together", "Practicar juntos")],
        [`${BASE}/family${q}`, T("Family Corner", "Rincón de la familia")],
      ])}
      ${col(T("Classroom teachers", "Docentes de aula"), S("For classroom teachers", "Para docentes de aula"), [
        ["/access-teacher/classroom/", T("Today's lesson kit", "Kit para la lección de hoy")],
        ["/bcpss-teachers", T("BCPSS curriculum bridges", "Puentes del currículo de BCPSS")],
        ["/access-teacher/?role=classroom", T("Teacher Hub", "Centro docente")],
        [`${BASE}/activity-studio${q}`, T("Activity Studio", "Estudio de actividades")],
        [`${BASE}/launch-studio${q}`, T("Launch Studio", "Estudio de lanzamiento")],
        [`${BASE}/start${q}`, T("Teacher start page and tour", "Inicio y recorrido para docentes")],
      ])}
      ${col(T("ESOL teachers", "Docentes de ESOL"), S("For ESOL teachers", "Para docentes de ESOL"), [
        ["/access-teacher/?role=esol", T("ESOL Teacher Hub", "Centro docente de ESOL")],
        [`${BASE}/access-prep${q}`, T("WIDA ACCESS preparation", "Preparación para WIDA ACCESS")],
        ["/access-teacher/predictive/", T("WIDA Data Studio", "Estudio de datos WIDA")],
        [`${BASE}/class${q}`, T("My class and class code", "Mi clase y código de clase")],
      ])}
    </div>
    <p class="footer-utility">
      <a href="${BASE}/site-guide${q}">${T("Site Guide", "Guía del sitio")}</a>
      <a href="${BASE}/explore${q}">${T("Everything on the site", "Todo el sitio")}</a>
      <a href="${BASE}/tools${q}">${T("Help and device check", "Ayuda y revisión del dispositivo")}</a>
      <a href="${BASE}/move${q}">${T("Move my progress", "Mover mi progreso")}</a>
      <a href="${BASE}/privacy${q}">${T("Privacy", "Privacidad")}</a>
      <a href="${BASE}/accessibility${q}">${T("Accessibility", "Accesibilidad")}</a>
      <a href="${BASE}/method${q}">${T("How it works", "Cómo funciona")}</a>
      <button type="button" class="footer-link-button" data-start-fresh>
        ${T("Start everything fresh", "Empezar todo de nuevo")}
      </button>
    </p>
    <p class="footer-legal">
      <strong>${T(CHROME.en.disclaimerLead, CHROME.es.disclaimerLead)}</strong>
      ${T(CHROME.en.disclaimer.replaceAll("EduWonderLab", maker()), CHROME.es.disclaimer.replaceAll("EduWonderLab", maker()))}
    </p>
    <p class="footer-build" id="labBuild"></p>`;
}
