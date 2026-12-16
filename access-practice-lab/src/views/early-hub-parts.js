// Section builders for the K–3 band home (src/views/early-hub.js): the quick-jump bar, "Start here", My Wonder Garden,
// the grouped page cards, the subject worlds, practice by skill, and the folded studios list. Pure markup: no state.
import { BAND_INFO } from "../bands.js";
import { DISCOVER_WORLDS } from "../content/early.js";
import { guideSVG } from "../early/scenes.js";
import { loadRecord } from "../store.js";
import { BASE, esc, html, icon, raw } from "../util.js";

const DOMAIN_ES = {
  Listening: "Escuchar",
  Reading: "Leer",
  Speaking: "Hablar",
  Writing: "Escribir",
};
const DOMAIN_SAY = {
  Listening: [
    "Listen to a short story. Then tap a picture.",
    "Escucha un cuento corto. Luego toca un dibujo.",
  ],
  Reading: [
    "Read along. Tap any sentence to hear it.",
    "Lee conmigo. Toca una oración para escucharla.",
  ],
  Speaking: ["Hear a friend. Then say it your way.", "Escucha a un amigo. Luego dilo a tu manera."],
  Writing: ["Print a page and write with a pencil.", "Imprime una página y escribe con lápiz."],
};
const LEVEL_NAME = {
  A: ["Starting", "Comenzando"],
  B: ["Growing", "Creciendo"],
  C: ["Expanding", "Ampliando"],
};

/** The page-level sections, in reading order. `id` is the heading id a quick-jump link targets. */
export const SECTION_NAV = [
  { id: "earlyStart", icon: "play", nav: ["Start here", "Empieza aquí"] },
  { id: "earlyProgress", icon: "star", nav: ["My garden", "Mi huerto"] },
  { id: "earlyPhonics", icon: "sparkle", nav: ["Phonics", "Fonética"] },
  { id: "earlyRead", icon: "reading", nav: ["Read", "Lee"] },
  { id: "earlyWrite", icon: "writing", nav: ["Write", "Escribe"] },
  { id: "earlySubjects", icon: "worlds", nav: ["Subjects", "Materias"] },
  { id: "earlyTogether", icon: "families", nav: ["Together", "En familia"] },
  { id: "earlySkills", icon: "listening", nav: ["Skills", "Destrezas"] },
  { id: "earlyMore", icon: "grid", nav: ["More", "Más"] },
];

const GROUP_SECTION = {
  phonics: "earlyPhonics",
  read: "earlyRead",
  write: "earlyWrite",
  subjects: "earlySubjects",
  together: "earlyTogether",
};

/** A "Hear it" attribute: Spanish text goes through the Spanish voice path, English through the page voice. */
const sayAttr = (I, en, es) =>
  raw(I.mode === "es" ? `data-say-es="${esc(es)}"` : `data-say="${esc(en)}"`);

const hearButton = (I, en, es, label) =>
  html`<button type="button" class="ehub-hear" ${sayAttr(I, en, es)} aria-label="${label}">
    ${icon("volume")}
  </button>`;

function headHTML(I, { id, ico, title, intro, tone = "navy" }) {
  const say = [`${title[0]}. ${intro[0]}`, `${title[1]}. ${intro[1]}`];
  return html`<div class="ehub-head" data-tone="${tone}">
    <span class="ehub-head-ico" aria-hidden="true">${icon(ico)}</span>
    <div class="ehub-head-text">
      <h2 id="${id}" tabindex="-1">${I.T(...title)}</h2>
      <p>${I.T(...intro)}</p>
    </div>
    ${hearButton(I, say[0], say[1], I.S(`Hear: ${title[0]}`, `Escuchar: ${title[1]}`))}
  </div>`;
}

/** The sticky bar of one-tap links to every section (plain anchors; src/main.js scrolls and focuses the heading). */
export function navHTML(I) {
  return html`<nav
    class="ehub-nav"
    aria-label="${I.S("Jump to a part of this page", "Ir a una parte de esta página")}"
  >
    <ul>
      ${SECTION_NAV.map(
        (s) =>
          html`<li>
            <a class="ehub-chip" href="#${s.id}" data-ehub-jump="${s.id}"
              >${icon(s.icon)}<span>${I.T(...s.nav)}</span></a
            >
          </li>`,
      )}
    </ul>
  </nav>`;
}

/** Pepita's line, the big "Start here" tiles come from quick-start.js (jumpInHTML) and are passed in as `tiles`. */
export function startHTML(I, band, tiles) {
  const line = [
    "Tap Play a mix to begin. Or pick a door.",
    "Toca Jugar una mezcla para empezar. O elige una puerta.",
  ];
  return html`<section class="ehub-sec ehub-start" aria-labelledby="earlyStart">
    <div class="ehub-pepita">
      <div class="ehub-pepita-art">${raw(guideSVG())}</div>
      <div class="ehub-bubble">
        <h2 id="earlyStart" tabindex="-1">${I.T("Start here", "Empieza aquí")}</h2>
        <p>${I.T(...line)}</p>
      </div>
      ${hearButton(I, `Start here. ${line[0]}`, `Empieza aquí. ${line[1]}`, I.S("Hear: Start here", "Escuchar: Empieza aquí"))}
    </div>
    ${tiles}
  </section>`;
}

/** Phonics and Play: two more big doors that sit in the same grid as Play a mix, Listen, Read, Talk and Write. */
export function doorTilesHTML(I, band) {
  const q = `?grades=${BAND_INFO[band].picker}`;
  const door = (key, href, ico, name, meta, say) =>
    html`<li class="jump-tile ehub-door is-${key}">
      <a href="${href}">
        <span class="ehub-door-ico" aria-hidden="true">${icon(ico)}</span>
        <strong>${I.T(...name)}</strong>
        <span class="jump-meta">${I.T(...meta)}</span>
      </a>
      <button
        type="button"
        class="jump-hear"
        data-say="${say}"
        aria-label="${I.S(`Hear: ${say}`, `Escuchar: ${say}`)}"
      >
        ${icon("volume")}
      </button>
    </li>`;
  return html`${door("phonics", `${BASE}/early/phonics${q}`, "sparkle", ["Phonics", "Fonética"], ["Sounds and words", "Sonidos y palabras"], "Phonics")}${door("play", `${BASE}/explore/play${q}`, "play", ["Play", "Jugar"], ["Games and worlds", "Juegos y mundos"], "Play")}`;
}

export function progressHTML(I, prog) {
  const tiles = [
    ["sparkle", prog.plants, ["Plants grown", "Plantas crecidas"]],
    ["words", prog.words, ["Words spoken", "Palabras dichas"]],
    ["star", prog.sight, ["Sight stars", "Estrellas"]],
    ["listening", prog.rhymes, ["Rhymes & beats", "Rimas y golpes"]],
    ["worlds", prog.worlds, ["Subject worlds", "Mundos"]],
  ];
  return html`<section class="ehub-sec ehub-prog" aria-labelledby="earlyProgress">
    <h2 id="earlyProgress" tabindex="-1">${I.T("My Wonder Garden", "Mi huerto de asombro")}</h2>
    <ul class="ehub-prog-tiles">
      ${tiles.map(
        ([ico, n, label]) =>
          html`<li>${icon(ico)}<strong>${n}</strong><span>${I.T(...label)}</span></li>`,
      )}
    </ul>
  </section>`;
}

const cardHTML = (I, x, q) =>
  html`<li>
    <a class="ehub-card" href="${BASE}/${x.href || `early/${x.id}`}${q}">
      <span class="ehub-card-ico" aria-hidden="true">${icon(x.icon)}</span>
      <span class="ehub-card-text">
        <strong>${I.T(x.title, x.es)}</strong>
        <span class="ehub-card-blurb">${I.T(x.blurb, x.blurbEs)}</span>
        ${x.tag ? html`<span class="ehub-tag">${I.T(x.tag, x.tagEs)}</span>` : ""}
      </span>
    </a>
  </li>`;

function leadCardHTML(I, x, q) {
  return html`<a class="ehub-lead" href="${BASE}/${x.href || `early/${x.id}`}${q}">
    <span class="ehub-lead-ico" aria-hidden="true">${icon(x.icon)}</span>
    <span class="ehub-tag">${I.T(x.tag, x.tagEs)}</span>
    <strong>${I.T(x.title, x.es)}</strong>
    <span class="ehub-card-blurb">${I.T(x.blurb, x.blurbEs)}</span>
    <span class="ehub-lead-go">${I.T("Play", "Jugar")} ${icon("arrow-right")}</span>
  </a>`;
}

/** One group of page cards. A group with a `lead` page shows it as one big card beside the rest. */
export function groupHTML(I, group, extras, q) {
  const byId = new Map(extras.map((x) => [x.id, x]));
  const items = group.ids.map((id) => byId.get(id)).filter(Boolean);
  if (!items.length) return "";
  const id = GROUP_SECTION[group.id];
  const lead = group.lead && byId.get(group.lead);
  const rest = lead ? items.filter((x) => x !== lead) : items;
  return html`<section
    class="ehub-sec ehub-group${lead ? " has-lead" : ""}"
    data-tone="${group.tone}"
    aria-labelledby="${id}"
  >
    ${headHTML(I, { id, ico: group.icon, title: group.title, intro: group.intro, tone: group.tone })}
    <div class="ehub-group-body">
      ${lead ? leadCardHTML(I, lead, q) : ""}
      <ul class="ehub-cards">
        ${rest.map((x) => cardHTML(I, x, q))}
      </ul>
    </div>
  </section>`;
}

/** Subjects: the four Wonder Worlds, plus the page that holds them all. */
export function subjectsHTML(I, group, extras, q) {
  const all = extras.find((x) => x.id === "discover");
  return html`<section class="ehub-sec ehub-group" data-tone="${group.tone}" aria-labelledby="earlySubjects">
    ${headHTML(I, { id: "earlySubjects", ico: group.icon, title: group.title, intro: group.intro, tone: group.tone })}
    <ul class="early-worlds-row">
      ${DISCOVER_WORLDS.map(
        (w) =>
          html`<li>
            <a class="early-extra early-world-pill is-${w.color}" href="${BASE}/early/discover${q}">
              <span class="early-extra-top">
                ${icon(w.icon)}
                <span class="early-emoji" aria-hidden="true">${w.miniIcon}</span>
              </span>
              <strong>${I.T(w.title[0], w.title[1])}</strong>
              <span>${I.T(w.tagline[0], w.tagline[1])}</span>
            </a>
          </li>`,
      )}
    </ul>
    ${all ? html`<p class="ehub-all"><a href="${BASE}/early/discover${q}">${I.T("Open every Wonder World", "Abrir todos los mundos de asombro")} ${icon("arrow-right")}</a></p>` : ""}
  </section>`;
}

function skillCards(band, domains, I) {
  return Object.entries(domains)
    .filter(([d]) => DOMAIN_ES[d])
    .map(([domain, d]) => {
      const levels = Object.entries(d.levels || {});
      return html`<li class="early-skill d-${domain.toLowerCase()}">
        <h3>${icon(domain.toLowerCase())} ${I.T(domain, DOMAIN_ES[domain])}</h3>
        <p>${I.T(...DOMAIN_SAY[domain])}</p>
        <ul class="early-levels">
          ${levels.map(([lk, L]) => {
            const ids = L.activities.map((row) => row[0]);
            const rec = loadRecord(band, domain, lk);
            const done = ids.filter((id) => rec.complete.includes(id)).length;
            const next = ids.find((id) => !rec.complete.includes(id)) || ids[0];
            return html`<li>
              <a
                class="btn early-big"
                href="${BASE}/${domain}/${lk}/${next}?grades=${BAND_INFO[band].picker}"
              >
                <span>${I.T(LEVEL_NAME[lk]?.[0] || lk, LEVEL_NAME[lk]?.[1] || lk)}</span>
                <span class="early-count"
                  >${I.T(`${done} of ${ids.length} done`, `${done} de ${ids.length} hechas`)}</span
                ></a
              >
            </li>`;
          })}
        </ul>
        <a class="early-all" href="${BASE}/${domain}/A?grades=${BAND_INFO[band].picker}"
          >${I.T("See every activity", "Ver todas las actividades")}</a
        >
      </li>`;
    });
}

export function skillsHTML(I, band, domains) {
  if (!Object.keys(domains).length) return "";
  return html`<section class="ehub-sec ehub-group" aria-labelledby="earlySkills">
    ${headHTML(I, {
      id: "earlySkills",
      ico: "listening",
      title: ["Practice by skill", "Practica por destreza"],
      intro: [
        "Pick a skill. Then pick how much help you want.",
        "Elige una destreza. Luego elige cuánta ayuda quieres.",
      ],
    })}
    <ul class="early-skills">
      ${skillCards(band, domains, I)}
    </ul>
  </section>`;
}

/** The adult-sized studio list, folded so it stays one tap away without leading the page. */
export function studiosHTML(I, strip, open) {
  return html`<details class="ehub-more" ${open ? raw("open") : ""}>
    <summary id="earlyMore">
      ${icon("grid")}
      ${I.T("More practice studios and tools", "Más estudios y herramientas de práctica")}
    </summary>
    ${strip}
  </details>`;
}

/** The Families and Teachers lens panels (the Kids lens shows nothing extra). */
export function lensPanelHTML(lens, band, q, I) {
  if (lens === "families") {
    return html`<section class="panel early-lens-panel" aria-labelledby="lensFamTitle">
      <h2 id="lensFamTitle">${icon("families")} ${I.T("Family Quick-Start (5 minutes a day)", "Guía rápida para familias (5 minutos al día)")}</h2>
      <p>
        ${I.T(
          "You do not need to speak English to help your child succeed. Talking, singing, and asking questions in your home language builds the thinking that English words attach to.",
          "No necesita hablar inglés para ayudar a su hijo a tener éxito. Hablar, cantar y hacer preguntas en su idioma del hogar construye las ideas a las que se unen las palabras en inglés.",
        )}
      </p>
      <div class="early-lens-grid">
        <a class="early-extra" href="${BASE}/early/story${q}">
          ${icon("reading")}
          <strong>${I.T("1. Read & Talk Together", "1. Lean y conversen juntos")}</strong>
          <span>${I.T("Open Story Time Library, tap Read the page, and ask the grown-up question.", "Abra Hora del cuento, toque Leer la página y haga la pregunta para adultos.")}</span>
        </a>
        <a class="early-extra" href="${BASE}/early/family${q}">
          ${icon("families")}
          <strong>${I.T("2. Zero-Prep Home Games", "2. Juegos en casa sin preparación")}</strong>
          <span>${I.T("12 bilingual 5-minute activities for the kitchen, walk, or bedtime.", "12 actividades bilingües de 5 minutos para la cocina, el paseo o antes de dormir.")}</span>
        </a>
        <a class="early-extra" href="${BASE}/family-tour/?grades=${BAND_INFO[band].picker}&lang=${I.spanish ? "es" : "en"}">
          ${icon("road")}
          <strong>${I.T("3. Take the Family Tour", "3. Recorrido familiar")}</strong>
          <span>${I.T("A friendly 2-minute walkthrough of how to use this site at home.", "Un recorrido amigable de 2 minutos sobre cómo usar este sitio en casa.")}</span>
        </a>
      </div>
    </section>`;
  }
  if (lens === "teachers") {
    return html`<section class="panel early-lens-panel" aria-labelledby="lensTeaTitle">
      <h2 id="lensTeaTitle">${icon("teacher")} ${I.T("Teacher Quick-Start & Small-Group Stations", "Guía rápida docente y estaciones en grupos pequeños")}</h2>
      <p>
        ${I.T(
          "Built for K–2 emerging bilinguals: 64px+ touch targets, zero timers, audio-first directions, and content-integrated language practice aligned to WIDA ELD Standards.",
          "Diseñado para estudiantes bilingües emergentes de K–2: botones grandes de 64px+, sin reloj, instrucciones con audio y práctica integrada al currículo.",
        )}
      </p>
      <div class="early-lens-grid">
        <a class="early-extra" href="${BASE}/early/story${q}">
          ${icon("classroom")}
          <strong>${I.T("Whole-Class Projector Story", "Cuento en proyector para toda la clase")}</strong>
          <span>${I.T("Turn on Class mode in Story Time for large-print shared reading and oral retell.", "Active el Modo clase en Hora del cuento para lectura compartida y recuento oral.")}</span>
        </a>
        <a class="early-extra" href="${BASE}/early/discover${q}">
          ${icon("worlds")}
          <strong>${I.T("15-Min Subject Stations", "Estaciones por materia (15 min)")}</strong>
          <span>${I.T("Pair tablets with paper notebooks in Science, Math, Community, and Arts.", "Combine tabletas con cuadernos de papel en Ciencias, Matemáticas, Comunidad y Arte.")}</span>
        </a>
        <a class="early-extra" href="/access-teacher/">
          ${icon("checkin")}
          <strong>${I.T("Open Teacher Hub", "Abrir Centro docente")}</strong>
          <span>${I.T("Create class share links, live quizzes, and review K–2 pathways.", "Cree enlaces para la clase, cuestionarios en vivo y revise rutas de K–2.")}</span>
        </a>
      </div>
    </section>`;
  }
  return "";
}

/** Marks the quick-jump chip of the section being read (aria-current="location"). Returns a stop function. */
export function watchSections(root) {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const chips = new Map(
    [...root.querySelectorAll("[data-ehub-jump]")].map((a) => [a.dataset.ehubJump, a]),
  );
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const [id, chip] of chips)
          chip.setAttribute("aria-current", id === entry.target.id ? "location" : "false");
      }
    },
    { rootMargin: "-25% 0px -65% 0px" },
  );
  for (const id of chips.keys()) {
    const target = root.querySelector(`#${id}`);
    if (target) io.observe(target);
  }
  return () => io.disconnect();
}
