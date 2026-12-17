import { sequenceEntryHTML } from "../sequence/entry.js";
// Student Hub (/students): the one screen a K–8 student needs, in this order:
//   1. Work from the teacher (or one box for a class code or link), see students-assigned.js, and anything left open.
//   2. Five big choices: Listening, Reading, Speaking, Writing, Games. Picture cards open right below.
//   3. Everything else, folded under "More".
// Every state lives in the URL (?pick=&grades=&skill=&support=), so browser Back always works.
import { keepInView } from "../keep-in-view.js";
import { rememberAudience } from "../audience.js";
import { isEarlyBand } from "../bands.js";
import { bandDomains, findActivity, loadStudioIndex } from "../content.js";
import { engageFlags } from "../engage/flags.js";
import { getEngagement, myWeek, saveEngagement } from "../engagement.js";
import { activeGradeFocus } from "../grade-focus.js";
import { GRADE_PICKS, currentPick, resolvePick } from "../grade-bands.js";
import { latestModuleResume } from "../home-resume.js";
import { i18nFor } from "../i18n.js";
import { loadStudio } from "../lang/studio.js";
import { jumpSetAttrs, pickSet, practicePool } from "../quick-start.js";
import { DEST_BY_ID } from "../sitemap.js";
import { loadRecord, needsReview } from "../store.js";
import { BASE, CORE_DOMAINS, DOMAIN_META, TIERS, ensureStylesheet, esc, html, icon, raw } from "../util.js";
import { clusterForBand } from "../wida/store.js";
import { continueTarget, recentRoom } from "./home-start.js";
import {
  doorHTML,
  doors,
  gradePickerHTML,
  gradeSwitcherHTML,
  hubUrl,
} from "./students-nav.js";

export { doors };

const CHOICES = [...CORE_DOMAINS, "games"];
const SUPPORT_LABEL = {
  A: ["More support", "Más apoyo"],
  B: ["Some support", "Algo de apoyo"],
  C: ["On my own", "Por mi cuenta"],
};

/** Where a band's classic Student Hub is: the early hub for K–3, this page for grades 3–8. */
export const studentHubHref = (band) =>
  isEarlyBand(band) ? `${BASE}/early?grades=${band}` : `${BASE}/students?grades=${band}`;

/** A ?pick= value: a picker id ("4-5"), or a content band a shared link may carry ("3-5" opens Grades 4–5). */
export function pickFrom(value) {
  if (GRADE_PICKS.some((p) => p.id === value)) return value;
  return GRADE_PICKS.find((p) => p.content.includes(value))?.id || "";
}

const FIND_DOOR = (band) => ({
  id: "find",
  icon: "search",
  href: `${BASE}/search?for=student&grades=${band}`,
  name: ["Find all activities", "Buscar todas las actividades"],
  line: ["Search every activity.", "Busca todas las actividades."],
});

const MORE_PLACES = [
  {
    id: "adventures",
    href: "/language-adventures/",
    name: ["Story Adventures", "Aventuras con cuentos"],
    line: ["Make choices in a story. Then speak and write about them.", "Toma decisiones en una historia. Luego habla y escribe sobre ellas."],
  },
  {
    id: "studios",
    href: "/studios/language",
    name: ["Language Studios", "Estudios del lenguaje"],
    line: ["Build words. Say your ideas. Make your writing better.", "Forma palabras. Di tus ideas. Mejora tu escritura."],
  },
];

/** The WIDA Practice Tests card: a full card in the main grid, beside the four skills and Games. */
export function widaCardHTML(I, band) {
  const cluster = clusterForBand(band);
  if (!cluster) return "";
  const kinder = cluster === "K";
  return html`<div class="stu-choice-wrap">
    <a class="stu-skill is-wida" href="${BASE}/wida-tests?cluster=${cluster}" data-student-door="wida-tests">
      <span class="stu-skill-ico" aria-hidden="true">${icon("tests")}</span>
      <strong>${I.T("WIDA Practice Tests", "Pruebas de práctica WIDA")}</strong>
      <span class="stu-skill-line">${kinder ? I.T("Practice ACCESS with a grown-up", "Practica ACCESS con un adulto") : I.T("Full tests like ACCESS", "Pruebas completas como ACCESS")}</span>
    </a>
  </div>`;
}

export function transferStep(domain) {
  if (domain === "Speaking" || domain === "Writing") return MORE_PLACES[1];
  return MORE_PLACES[0];
}

export function transferHTML(I, domain, title = "") {
  const place = transferStep(domain);
  const domainName = DOMAIN_META[domain];
  return html`<section class="stu-transfer panel" aria-labelledby="stuTransferTitle">
    <div>
      <h2 id="stuTransferTitle">${I.T("Use what you practiced", "Usa lo que practicaste")}</h2>
      <p>${title ? html`${I.T("You worked on", "Trabajaste en")} <span lang="en">${title}</span>. ` : ""}${domainName ? I.T(`Now try ${domainName.name.toLowerCase()} in a different activity.`, `Ahora prueba ${domainName.es.toLowerCase()} en otra actividad.`) : I.T("Try a new kind of language activity.", "Prueba otra actividad de lenguaje.")}</p>
    </div>
    <a class="btn btn-primary" href="${place.href}" data-transfer-step>${I.T(...place.name)} ${icon("arrow-right")}</a>
  </section>`;
}

/** Resolve a sitemap destination id into a card object for the given grade band, or null if not for that band. */
function sitemapCard(id, band, customLine = null) {
  const d = DEST_BY_ID[id];
  if (!d) return null;
  if (d.bands && !d.bands.includes(band)) return null;
  const href = d.href.startsWith("/")
    ? d.href
    : `${BASE}/${d.href}${d.href.includes("?") ? "&" : "?"}grades=${band}`;
  return {
    id: d.id,
    href,
    icon: d.icon || "arrow-right",
    name: d.title,
    line: customLine || d.blurb || ["Open activity.", "Abrir actividad."],
  };
}

/** English Essentials, opened at the lessons for this skill: first in every skill's row of places. */
const essentialsPlace = (domain) => ({
  id: "essentials",
  href: `${BASE}/essentials?skill=${domain}`,
  icon: "star",
  name: ["English Essentials", "Inglés esencial"],
  line: ["Short lessons for new English learners.", "Lecciones cortas para quienes empiezan inglés."],
});

/** Curated, grade-matched studio/activity cards for each domain (K–3 and 3–8). */
function domainActivitiesFor(domain, band) {
  return [essentialsPlace(domain), ...domainPlaces(domain, band)];
}

function domainPlaces(domain, band) {
  const q = `?grades=${band}`;
  if (isEarlyBand(band)) {
    const map = {
      Listening: [
        { id: "rhyme", href: `${BASE}/early/rhyme${q}`, icon: "listening", name: ["Rhyme & Rhythm Pond", "Estanque de rimas"], line: ["Match pictures that rhyme. Clap the beats.", "Une dibujos que riman. Da palmadas con el ritmo."] },
        { id: "phonics", href: `${BASE}/early/phonics${q}`, icon: "sparkle", name: ["Sound Builder", "Construye con sonidos"], line: ["Hear the sounds and build the word.", "Escucha los sonidos y forma la palabra."] },
        { id: "words", href: `${BASE}/early/words${q}`, icon: "words", name: ["Picture Word Cards", "Tarjetas con dibujos"], line: ["Tap a picture to hear the word.", "Toca un dibujo para escuchar la palabra."] },
        { id: "discover", href: `${BASE}/early/discover${q}`, icon: "worlds", name: ["Wonder Worlds", "Mundos de asombro"], line: ["Listen and explore Science, Math & Arts.", "Escucha y explora Ciencias, Mate y Arte."] },
      ],
      Reading: [
        ...(band === "K"
          ? [{ id: "story", href: `${BASE}/early/story${q}`, icon: "reading", name: ["Story Time Library", "Biblioteca Hora del cuento"], line: ["Read-aloud picture books with questions.", "Libros ilustrados en voz alta."] }]
          : [{ id: "phonics-path", href: `${BASE}/science-of-reading/path${q}`, icon: "reading", name: ["Phonics Path", "Ruta de fonética"], line: ["Learn one sound at a time. Build, sort, spell and read.", "Aprende un sonido a la vez. Forma, clasifica, deletrea y lee."] }]),
        { id: "sight-words", href: `${BASE}/early/sight-words${q}`, icon: "star", name: ["Sight Word Treasures", "Tesoros de palabras"], line: ["Hear sight words. Get stars.", "Escucha palabras frecuentes. Gana estrellas."] },
        { id: "reading-path", href: `${BASE}/reading-path${q}`, icon: "library", name: ["Reading Path", "Camino de lectura"], line: ["Picture stories and letter cards.", "Cuentos con dibujos y tarjetas de letras."] },
        { id: "words", href: `${BASE}/early/words${q}`, icon: "words", name: ["Picture Word Cards", "Tarjetas con dibujos"], line: ["Tap a picture to hear and read the word.", "Toca un dibujo para escuchar y leer."] },
      ],
      Speaking: [
        { id: "discover", href: `${BASE}/early/discover${q}`, icon: "worlds", name: ["Wonder Worlds", "Mundos de asombro"], line: ["Talk about Science, Math & Community.", "Habla de Ciencias, Mate y Comunidad."] },
        { id: "words", href: `${BASE}/early/words${q}`, icon: "words", name: ["Picture Word Cards", "Tarjetas con dibujos"], line: ["Say the word out loud with Pepita.", "Di la palabra en voz alta con Pepita."] },
        { id: "choice-boards", href: `${BASE}/choice-boards${q}`, icon: "grid", name: ["Choice Boards", "Tableros de opciones"], line: ["Pick 3 in a row to talk and share.", "Elige 3 en línea para hablar y compartir."] },
        ...(band === "2-3"
          ? [{ id: "learn", href: `${BASE}/learn${q}`, icon: "bulb", name: ["Interactive Learn Hub", "Centro de aprendizaje"], line: ["See how a sentence works. Say your idea.", "Mira cómo funciona una oración. Di tu idea."] }]
          : []),
      ],
      Writing: [
        { id: "picture-writing", href: `${BASE}/early/picture-writing${q}`, icon: "writing", name: ["Picture to Sentence", "Del dibujo a la oración"], line: ["Say your idea. Build it. Then write it.", "Di tu idea. Fórmala. Luego escríbela."] },
        { id: "sentences", href: `${BASE}/early/sentences${q}`, icon: "writing", name: ["Sentence & Story Maker", "Creador de oraciones"], line: ["Tap picture tiles to build a sentence.", "Toca fichas para formar una oración."] },
        { id: "twr", href: `${BASE}/twr${q}`, icon: "writing", name: ["TWR Sentences", "Oraciones TWR"], line: ["Build strong sentences one step at a time.", "Construye oraciones paso a paso."] },
        { id: "grammar", href: `${BASE}/grammar${q}`, icon: "writing", name: ["Grammar", "Gramática"], line: ["Learn how sentences work with pictures.", "Aprende con dibujos cómo funcionan las oraciones."] },
        { id: "progression", href: `${BASE}/early/progression${q}`, icon: "level", name: ["Phonics Word-Builder", "Constructor de palabras"], line: ["Tap each sound. Build words.", "Toca cada sonido. Forma palabras."] },
      ],
    };
    return map[domain] || [];
  }

  const ids = {
    Listening: ["voice", "conversation", "listening"],
    Reading: ["reading-room", "content-studio", "ladder", "reading-path", "science-of-reading"],
    Speaking: ["speak", "talk-characters", "arena", "communication", "teach-back"],
    Writing: ["write", "grammar", "book-studio", "twr", "sentences", "newsroom", "evidence"],
  }[domain] || [];
  return ids.map((id) => sitemapCard(id, band)).filter(Boolean);
}

/** Curated, grade-matched games & playful worlds (K–3 and 3–8). */
function gamesFor(band) {
  const q = `?grades=${band}`;
  if (isEarlyBand(band)) {
    return [
      { id: "phonics", href: `${BASE}/early/phonics${q}`, icon: "sparkle", name: ["Sound Builder Game", "Juego Construye con sonidos"], line: ["Hear sounds. Build words. Grow a garden.", "Escucha sonidos. Forma palabras. Cultiva un jardín."] },
      { id: "swap", href: `${BASE}/early/swap${q}`, icon: "retry", name: ["Sound Swap", "Cambia el sonido"], line: ["Change one sound to make a brand-new word.", "Cambia un sonido para formar una palabra nueva."] },
      { id: "rhyme", href: `${BASE}/early/rhyme${q}`, icon: "listening", name: ["Rhyme & Rhythm Pond", "Estanque de rimas y ritmo"], line: ["Match pictures that rhyme. The frog hops.", "Une dibujos que riman. La rana salta."] },
      { id: "sight-words", href: `${BASE}/early/sight-words${q}`, icon: "star", name: ["Sight Word Treasures", "Tesoros de palabras"], line: ["Play Treasure Hunt. Get stars.", "Juega a la búsqueda del tesoro. Gana estrellas."] },
      { id: "discover", href: `${BASE}/early/discover${q}`, icon: "worlds", name: ["Wonder Worlds", "Mundos de asombro"], line: ["Explore Science, Math, Community & Arts.", "Explora Ciencias, Mate, Comunidad y Arte."] },
      { id: "choice-boards", href: `${BASE}/choice-boards${q}`, icon: "grid", name: ["Choice Boards", "Tableros de opciones"], line: ["Pick 3 fun squares in a row.", "Elige 3 casillas divertidas en línea."] },
      sitemapCard("activity-arcade", band, ["Short, fun language games.", "Juegos de lenguaje cortos y divertidos."]),
      sitemapCard("curiosity", band, ["Explore pictures and go on adventures.", "Explora imágenes y vive aventuras."]),
    ].filter(Boolean);
  }
  const ids = [
    "activity-arcade",
    "language-games",
    "games",
    "puzzles",
    "signal-quest",
    "adventure-worlds",
    "quest",
    "city",
    "daily-discovery",
    "adventures",
  ];
  return ids.map((id) => sitemapCard(id, band)).filter(Boolean);
}

/** Real unfinished work on this device for the band, or null (never a made-up "continue"). */
async function resumeTarget(I, ctx, band) {
  const engagement = getEngagement(ctx.prefs);
  const resume = engagement.activeSession?.band === band ? engagement.activeSession : null;
  const studio = loadStudio();
  const idx = await loadStudioIndex().catch(() => null);
  const open = Object.entries(studio.missions || {})
    .filter(([, m]) => m.started && !m.done)
    .sort(
      ([, a], [, b]) =>
        (Date.parse(b.updatedAt || b.started || "") || 0) -
        (Date.parse(a.updatedAt || a.started || "") || 0),
    )[0];
  const domains = await bandDomains(band).catch(() => ({}));
  const target = continueTarget(I, {
    band,
    resume,
    openMission: open
      ? { id: open[0], started: open[1].started, updatedAt: open[1].updatedAt }
      : null,
    journey: null,
    recent: recentRoom(band, domains, activeGradeFocus(ctx.prefs, band)),
    moduleResume: latestModuleResume({ band, studio, index: idx || {} }),
  });
  return target && target.kind !== "start" && target.href?.startsWith(BASE) ? target : null;
}

/** "My week": practice days against the learner's own goal, the skills touched, and one next skill. */
function weekHTML(I, w, { pick, band }) {
  const goalLine = w.reached
    ? I.T(`You met your goal: ${w.done} of ${w.goal} practice days. Good work!`, `Llegaste a tu meta: ${w.done} de ${w.goal} días de práctica. ¡Buen trabajo!`)
    : w.any
      ? I.T(`${w.done} of ${w.goal} practice days this week`, `${w.done} de ${w.goal} días de práctica esta semana`)
      : I.T(`Do one activity to start your week. Goal: ${w.goal} days.`, `Haz una actividad para empezar tu semana. Meta: ${w.goal} días.`);
  const dayLabel = (d) =>
    `${I.S(d.name[0], d.name[1])}: ${d.done ? I.S("practiced", "practicaste") : d.future ? I.S("not yet", "todavía no") : I.S("no practice", "sin práctica")}`;
  return html`<section class="stu-week" aria-labelledby="stuWeekTitle">
    <div class="stu-week-head">
      <h2 id="stuWeekTitle">${I.T("My week", "Mi semana")}</h2>
      <p class="stu-week-goal" data-week-line>${goalLine}</p>
    </div>
    <ol class="stu-week-days" aria-label="${I.S("Practice days this week", "Días de práctica esta semana")}">
      ${w.week.map(
        (d) => html`<li class="stu-day${d.done ? " is-done" : ""}${d.today ? " is-today" : ""}" title="${dayLabel(d)}"
          ><span aria-hidden="true">${I.S(d.letter[0], d.letter[1])}</span
          ><span class="visually-hidden">${dayLabel(d)}</span></li
        >`,
      )}
    </ol>
    <ul class="stu-week-skills" role="list" aria-label="${I.S("Skills practiced this week", "Destrezas practicadas esta semana")}">
      ${CORE_DOMAINS.map((d) => {
        const n = w.skills[d];
        return html`<li class="stu-week-skill is-${d.toLowerCase()}${n ? " is-done" : ""}"
          >${icon(DOMAIN_META[d].icon)}<span
            ><strong>${I.T(DOMAIN_META[d].name, DOMAIN_META[d].es)}</strong
            ><span>${n ? I.T(`${n} this week`, `${n} esta semana`) : I.T("not yet", "todavía no")}</span></span
          ></li
        >`;
      })}
    </ul>
    <div class="stu-week-foot">
      ${
        w.next
          ? html`<a class="btn btn-primary stu-week-next" href="${hubUrl(pick, band, { skill: w.next })}" data-week-next="${w.next}"
              >${I.T(`Next: try ${DOMAIN_META[w.next].name}`, `Siguiente: prueba ${DOMAIN_META[w.next].es}`)} ${icon("arrow-right")}</a
            >`
          : w.any
            ? html`<p class="fine">${I.T("You did all four skills this week. Pick any skill to keep going.", "Practicaste las cuatro destrezas esta semana. Elige cualquiera para seguir.")}</p>`
            : ""
      }
      <label class="stu-week-pick"
        ><span>${I.T("My goal", "Mi meta")}</span
        ><select data-week-goal>
          ${[3, 4, 5, 7].map((n) => html`<option value="${n}" ${n === w.goal ? raw("selected") : ""}>${I.T(`${n} days a week`, `${n} días por semana`)}</option>`)}
        </select></label
      >
    </div>
  </section>`;
}

const CHOICE_META = {
  Listening: { icon: "listening", early: ["Listen", "Escucha"], label: ["Listening", "Escuchar"], line: ["Hear and understand", "Escucha y entiende"] },
  Reading: { icon: "reading", early: ["Read", "Lee"], label: ["Reading", "Leer"], line: ["Read and think", "Lee y piensa"] },
  Speaking: { icon: "speaking", early: ["Talk", "Habla"], label: ["Speaking", "Hablar"], line: ["Say it out loud", "Dilo en voz alta"] },
  Writing: { icon: "writing", early: ["Write", "Escribe"], label: ["Writing", "Escribir"], line: ["Write your ideas", "Escribe tus ideas"] },
  games: { icon: "play", early: ["Games", "Juegos"], label: ["Games", "Juegos"], line: ["Play and practice", "Juega y practica"] },
};

/** One picture card: an activity or a game. `attr` names the data hook for its kind. */
function cardHTML(I, { href, art, title, meta, done = false, attr }) {
  return html`<li>
    <a class="stu-card${done ? " is-done" : ""}" href="${href}" ${raw(attr)}>
      ${art}
      <span class="stu-card-body">
        <strong>${title}</strong>
        <span class="stu-card-meta">${done ? html`<span class="stu-done-badge">✓ ${I.T("Done", "Hecho")}</span>` : meta}</span>
      </span>
    </a>
  </li>`;
}

/** Other places for the same skill, as one quiet row of links under the cards. */
function placesHTML(I, label, places) {
  if (!places.length) return "";
  return html`<div class="stu-places">
    <h4>${label}</h4>
    <ul role="list">
      ${places.map(
        (p) => html`<li><a href="${p.href}" data-student-activity="${p.id}">${icon(p.icon || "arrow-right")}<span>${I.T(p.name[0], p.name[1])}</span></a></li>`,
      )}
    </ul>
  </div>`;
}

const TYPE_LABEL = {
  multipleChoice: ["Choose", "Elige"],
  multiSelect: ["Choose all", "Elige todas"],
  sort: ["Sort", "Clasifica"],
  order: ["Put in order", "Ordena"],
  cloze: ["Fill in", "Completa"],
  hotText: ["Find clues", "Busca pistas"],
  constructed: ["Speak or write", "Habla o escribe"],
};
const SHELF_SIZE = 6;

async function gamesShelfHTML(I, { band }) {
  const places = gamesFor(band);
  const art = await import("./students-art.js");
  const early = isEarlyBand(band);
  const games = early ? [] : await art.playableGames(band, SHELF_SIZE);
  const cards = early
    ? places.map((g) =>
        cardHTML(I, {
          href: g.href,
          art: art.iconCover("games", g.icon),
          title: I.T(g.name[0], g.name[1]),
          meta: I.T(g.line[0], g.line[1]),
          attr: `data-student-activity="${g.id}"`,
        }),
      )
    : games.map((g) =>
        cardHTML(I, {
          href: g.href,
          art: g.art,
          title: I.T(g.name[0], g.name[1]),
          meta: I.T(`About ${g.minutes} min`, `Unos ${g.minutes} min`),
          attr: `data-student-activity="${g.id}"`,
        }),
      );
  return html`<div class="stu-shelf is-games" id="stuShelf" tabindex="-1">
    <div class="stu-shelf-head">
      <h3>${I.T("Pick a game", "Elige un juego")}</h3>
      <a class="btn stu-shelf-all" href="${BASE}/${early ? "explore/play" : "games"}?grades=${band}">${I.T("All games", "Todos los juegos")} ${icon("arrow-right")}</a>
    </div>
    <ul class="stu-cards" role="list">${cards}</ul>
    ${early ? "" : placesHTML(I, I.T("Story worlds and puzzles", "Mundos de cuentos y acertijos"), places.filter((p) => p.id !== "games"))}
  </div>`;
}

/** The picture cards below the five choices. */
async function shelfHTML(I, { pick, band, skill, support, pool }) {
  if (!skill) return "";
  if (skill === "games") return gamesShelfHTML(I, { band });

  const activeLevel = support || pool.level || "A";
  const domainRows = pool.atLevel.filter((r) => r.domain === skill && r.type !== "worksheet");
  const ordered = [
    ...domainRows.filter((r) => !pool.isDone(r)),
    ...domainRows.filter((r) => pool.isDone(r)),
  ];
  const { activityCover } = await import("./students-art.js");
  const shown = await Promise.all(
    ordered.slice(0, SHELF_SIZE).map(async (r) => ({ ...r, art: await activityCover(r) })),
  );
  const meta = CHOICE_META[skill];

  return html`<div class="stu-shelf is-${skill}" id="stuShelf" tabindex="-1">
    <div class="stu-shelf-head">
      <h3>${I.T(`Pick a ${meta.label[0].toLowerCase()} activity`, `Elige una actividad para ${meta.label[1].toLowerCase()}`)}</h3>
      ${
        pool.levels.length > 1
          ? html`<div class="stu-support-bar" role="group" aria-label="${I.S("How much help?", "¿Cuánta ayuda?")}">
              ${pool.levels.map(
                (l) => html`<a
                  class="stu-support-pill"
                  href="${hubUrl(pick, band, { skill, support: l })}"
                  aria-current="${l === activeLevel ? "true" : "false"}"
                  data-student-support="${l}"
                  title="${I.S(TIERS[l].name, TIERS[l].es)}"
                  >${I.T(...SUPPORT_LABEL[l])}</a
                >`,
              )}
            </div>`
          : ""
      }
    </div>
    <ul class="stu-cards" role="list">
      ${shown.map((r) =>
        cardHTML(I, {
          href: `${BASE}/${skill}/${activeLevel}/${r.id}?grades=${band}`,
          art: r.art,
          title: html`<span lang="en">${r.title || r.id}</span>`,
          meta: html`${TYPE_LABEL[r.type] ? html`${I.T(...TYPE_LABEL[r.type])} · ` : ""}${Number(r.minutes) || 5} min`,
          done: pool.isDone(r),
          attr: `data-student-practice-item="${r.id}"`,
        }),
      )}
    </ul>
    ${
      ordered.length > SHELF_SIZE
        ? html`<a class="btn stu-shelf-all" href="${BASE}/${skill}/${activeLevel}?grades=${band}">${I.T(`See all ${ordered.length}`, `Ver las ${ordered.length}`)} ${icon("arrow-right")}</a>`
        : ""
    }
    ${placesHTML(I, I.T("Studios", "Estudios"), domainActivitiesFor(skill, band))}
  </div>`;
}

/** One tap into a mixed set, under the choices or the map. */
const quickMixHTML = (I, band, quick) =>
  quick.length
    ? html`<a
        class="btn stu-mix-btn"
        ${jumpSetAttrs(band, quick, I.S("Quick practice · all four skills", "Práctica rápida · las cuatro destrezas"))}
        data-student-quick
        >${icon("sparkle")} ${I.T("Surprise me: 5 quick activities", "Sorpréndeme: 5 actividades rápidas")}</a
      >`
    : "";

/** The illustrated map (src/world-map/) in place of the choice cards, for grades 3-8 while flag world_map is on; else "". */
async function worldMapHTML(I, { band, prefs, openHref }) {
  if (isEarlyBand(band) || !(await engageFlags()).world_map) return "";
  try {
    const [{ worldHTML }, { weeksFinished }] = await Promise.all([import("../world-map/index.js"), import("../world-map/road-state.js")]);
    return await worldHTML(I, {
      band,
      cluster: clusterForBand(band),
      weeks: await weeksFinished(band),
      openHref,
      nextSkill: myWeek({ bands: [band], prefs }).next,
    });
  } catch {
    return ""; // the map could not load: the choice cards still do the job
  }
}

/** The main 5-choice stage: Listening, Reading, Speaking, Writing, and Games, plus the immediate shelf below. */
function pickerStageHTML(I, { pick, band, skill, support, shelf, quick }) {
  const early = isEarlyBand(band);
  return html`<section class="stu-smart" id="stuSmart" aria-labelledby="stuSmartTitle">
    <h2 id="stuSmartTitle" class="visually-hidden">${I.S("Pick a skill or a game", "Elige una destreza o un juego")}</h2>
    <div class="stu-choices" role="group" aria-labelledby="stuSmartTitle">
      ${CHOICES.map((id) => {
        const m = CHOICE_META[id];
        const label = early ? m.early : m.label;
        const active = id === skill;
        const href = active
          ? hubUrl(pick, band)
          : hubUrl(pick, band, { skill: id, ...(support && id !== "games" ? { support } : {}) });
        const sayText = I.mode === "es" ? label[1] : label[0];
        return html`<div class="stu-choice-wrap">
          <a
            class="stu-skill is-${id}"
            href="${href}"
            aria-current="${active ? "true" : "false"}"
            data-student-skill="${id}"
          >
            <span class="stu-skill-ico" aria-hidden="true">${icon(m.icon)}</span>
            <strong>${I.T(label[0], label[1])}</strong>
            <span class="stu-skill-line">${I.T(m.line[0], m.line[1])}</span>
          </a>
          ${
            early
              ? html`<button
                  type="button"
                  class="stu-hear-btn"
                  ${raw(I.mode === "es" ? `data-say-es="${esc(sayText)}"` : `data-say="${esc(sayText)}"`)}
                  aria-label="${I.S(`Hear: ${label[0]}`, `Escuchar: ${label[1]}`)}"
                >${icon("volume")}</button>`
              : ""
          }
        </div>`;
      })}
      ${widaCardHTML(I, band)}
    </div>
    ${shelf}
    ${skill ? "" : quickMixHTML(I, band, quick)}
  </section>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  const [{ deviceNoteHTML }, { openSampleRun, sampleHref, samplesFor }] = await Promise.all([
    import("../start/device-reset.js"),
    import("../start/lesson-runs.js"),
    ensureStylesheet("students.css"),
    ensureStylesheet("role-start.css"),
  ]);
  rememberAudience("student");
  const route = ctx.route || {};
  const asked = route.pick === "choose";
  const fromUrl = pickFrom(route.pick);
  const pick = asked
    ? ""
    : fromUrl || (ctx.prefs.gradePick ? currentPick(ctx.band, ctx.prefs.gradePick, ctx.bands) : "");
  if (fromUrl && fromUrl !== ctx.prefs.gradePick) ctx.setPrefs({ gradePick: fromUrl });
  const band = pick ? resolvePick(pick, ctx.bands).band : "";
  const skill = CHOICES.includes(route.skill) ? route.skill : "";
  const head = html`<h1 id="stuTitle" tabindex="-1">
    ${band ? I.T("What do you want to do?", "¿Qué quieres hacer?") : I.T("What grade are you in?", "¿En qué grado estás?")}
  </h1>`;
  const { assignedHTML } = await import("./students-assigned.js");
  const assigned = html`<div data-student-assigned>${await assignedHTML(I)}</div>`;
  const title = I.S(
    "Students: what do you want to do today?",
    "Estudiantes: ¿qué quieres hacer hoy?",
  );
  // What is already open on this device comes first, whatever grade it was started in.
  const active = getEngagement(ctx.prefs).activeSession;
  const resume = await resumeTarget(I, ctx, band || active?.band || ctx.band);
  const run = resume ? null : openSampleRun();
  const open = resume || (run && { href: sampleHref(run.id), title: I.T(...run.name) });
  const continueBar = open
    ? html`<section class="stu-now" aria-label="${I.S("Continue", "Continuar")}">
        <a class="stu-now-main" href="${open.href}" data-student-door="continue">
          <span class="stu-now-text"><strong>${I.T("Continue my activity", "Continuar mi actividad")}</strong><span>${open.title}</span></span>
          <span class="stu-now-go" aria-hidden="true">${icon("arrow-right")}</span>
        </a>
      </section>`
    : "";
  const samples = samplesFor(pick);
  const samplesRow = samples.length
    ? html`<section class="rs-samples" aria-labelledby="stuSamplesTitle">
        <h2 id="stuSamplesTitle">${I.T("Try an interactive lesson", "Prueba una lección interactiva")}</h2>
        <ul role="list">${samples.map((l) => html`<li><a class="btn" href="${sampleHref(l.id)}" data-sample-lesson="${l.id}">${icon("play")} ${I.T(`${l.name[0]} · ${l.grade[0]}`, `${l.name[1]} · ${l.grade[1]}`)}</a></li>`)}</ul>
      </section>`
    : "";
  const foot = html`${samplesRow}${deviceNoteHTML(I, "student")}`;
  if (!band)
    return {
      title,
      html: html`<article class="stu-page" aria-labelledby="stuTitle">
        <header class="stu-head">${head}</header>
        ${continueBar}
        ${gradePickerHTML(I, pick)}
        ${assigned}
        ${foot}
      </article>`,
    };

  const weekStyles = Promise.all([ensureStylesheet("my-week.css"), ensureStylesheet("subjects.css")]);
  const { subjectCardsHTML } = await import("../subjects/cards.js");
  const pool = await practicePool({ band, prefs: ctx.prefs }, { level: route.support });
  const support = pool.levels.includes(route.support) ? route.support : "";
  const quick = pickSet(pool.atLevel, pool.isDone);
  const last = getEngagement(ctx.prefs).lastSession;
  const lastItems = last?.band === band
    ? (await Promise.all((last.ids || []).map((id) => findActivity(id).catch(() => null)))).filter(Boolean)
    : [];
  const lastItem = lastItems.reverse().find((item) => {
    const result = loadRecord(item.band, item.domain, item.level).results?.[item.activity.id];
    return result?.date && Date.parse(result.date) >= Date.parse(last.started) && !needsReview(result);
  });
  const shelf = await shelfHTML(I, { pick, band, skill, support, pool });
  const world = await worldMapHTML(I, { band, prefs: ctx.prefs, openHref: open?.href });
  await weekStyles;

  return {
    title,
    html: html`<article class="stu-page${isEarlyBand(band) ? " is-early" : ""}" aria-labelledby="stuTitle">
      <header class="stu-head">
        ${head}
        ${gradeSwitcherHTML(I, pick, skill)}
      </header>
      ${assigned}
      ${continueBar}
      ${world ? html`${world}${shelf}${skill ? "" : quickMixHTML(I, band, quick)}` : pickerStageHTML(I, { pick, band, skill, support, shelf, quick })}
      ${sequenceEntryHTML(I, { band })}
      ${lastItem ? transferHTML(I, lastItem.domain, lastItem.activity.title) : ""}
      <details class="stu-more">
        <summary id="stuMoreTitle">${I.T("More: stories, books, my progress", "Más: cuentos, libros, mi progreso")}</summary>
        <div class="stu-more-body">
          <ul class="stu-doors" role="list">
            ${[...doors(band), FIND_DOOR(band)].map((d) => doorHTML(I, d))}
          </ul>
          ${
            !isEarlyBand(band)
              ? html`<section class="sub-row" aria-labelledby="stuClassesTitle">
                  <h2 id="stuClassesTitle">${I.T("English for my classes", "Inglés para mis clases")}</h2>
                  <p>${I.T("Words, sentence starters and practice for math, science, social studies and reading.", "Palabras, inicios de oración y práctica para matemáticas, ciencias, estudios sociales y lectura.")}</p>
                  ${subjectCardsHTML(I, band, { compact: true })}
                </section>`
              : ""
          }
          ${weekHTML(I, myWeek({ bands: [band], prefs: ctx.prefs }), { pick, band })}
          <ul class="stu-more-links" role="list">${MORE_PLACES.map((place) => html`<li><a href="${place.href}" data-student-place="${place.id}"><strong>${I.T(...place.name)}</strong><span>${I.T(...place.line)}</span></a></li>`)}</ul>
        </div>
      </details>
      ${foot}
    </article>`,
  };
}

/** When a domain or Games is selected, smoothly bring the inline Activity Shelf into view. */
export function mount(root, ctx) {
  const host = root.querySelector("[data-student-assigned]");
  import("./students-assigned.js").then((m) => m.mountAssigned(host, ctx)).catch(() => {});
  import("../start/open-assignment.js").then((m) => m.mountOpenAssignment(host, i18nFor(ctx))).catch(() => {});
  if (root.querySelector("[data-world-map]")) import("../world-map/index.js").then((m) => m.mountWorld(root)).catch(() => {});
  const r = ctx.route || {};
  if (!r.skill) return;
  const shelf = root.querySelector("#stuShelf");
  if (shelf) keepInView(shelf);
}

export function onClick(e, ctx) {
  if (!e.target.closest?.("[data-device-reset]")) return false;
  void import("../start/device-reset.js").then((m) => m.openDeviceReset("student", { I: i18nFor(ctx), after: `${BASE}/students` }));
  return true;
}

/** The weekly goal is the learner's own: changing it here is the same setting as on the band home. */
export function onChange(e, ctx) {
  if (!e.target.matches("[data-week-goal]")) return false;
  const n = Number(e.target.value);
  if (![3, 4, 5, 7].includes(n)) return false;
  saveEngagement(ctx, { weeklyGoal: n });
  Promise.resolve(ctx.rerender?.()).then(() =>
    document.querySelector("[data-week-goal]")?.focus({ preventScroll: true }),
  );
  return true;
}
