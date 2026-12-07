// Student Hub (/students): the seamless, all-grade (K–8) student front door.
//   1. Choose your grade (K, 1, 2–3, 4–5, 6–8) — always switchable in one tap at the top.
//   2. Pick one of 5 big choices: Listening, Reading, Speaking, Writing, or Games (plus a 1-tap Quick Mix).
//   3. Immediately pick any activity or game in that domain right below — zero extra gating hoops.
// Every state lives in the URL (?pick=&grades=&skill=&support=), so browser Back always works.
import { keepInView } from "../keep-in-view.js";
import { rememberAudience } from "../audience.js";
import { isEarlyBand } from "../bands.js";
import { bandDomains, findActivity, loadStudioIndex } from "../content.js";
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
import { continueTarget, recentRoom } from "./home-start.js";
import {
  backHTML,
  crumbsFor,
  doorHTML,
  doors,
  gradePickerHTML,
  gradeSwitcherHTML,
  hubUrl,
  previewHTML,
  stepFor,
  stepsHTML,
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
    line: ["Make choices in a story, then speak and write about them.", "Toma decisiones en un cuento y luego habla y escribe sobre ellas."],
  },
  {
    id: "studios",
    href: "/studios/language",
    name: ["Language Studios", "Estudios del lenguaje"],
    line: ["Build words, rehearse ideas, and revise your writing.", "Forma palabras, ensaya ideas y revisa tu escritura."],
  },
];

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

/** Curated, grade-matched studio/activity cards for each domain (K–3 and 3–8). */
function domainActivitiesFor(domain, band) {
  const q = `?grades=${band}`;
  if (isEarlyBand(band)) {
    const map = {
      Listening: [
        { id: "rhyme", href: `${BASE}/early/rhyme${q}`, icon: "listening", name: ["Rhyme & Rhythm Pond", "Estanque de rimas"], line: ["Match rhyming pictures and clap beats.", "Empareja rimas y aplaude sílabas."] },
        { id: "phonics", href: `${BASE}/early/phonics${q}`, icon: "sparkle", name: ["Sound Builder", "Construye con sonidos"], line: ["Hear the sounds and build the word.", "Escucha los sonidos y forma la palabra."] },
        { id: "words", href: `${BASE}/early/words${q}`, icon: "words", name: ["Picture Word Cards", "Tarjetas con dibujos"], line: ["Tap a picture to hear the word.", "Toca un dibujo para escuchar la palabra."] },
        { id: "discover", href: `${BASE}/early/discover${q}`, icon: "worlds", name: ["Wonder Worlds", "Mundos de asombro"], line: ["Listen and explore Science, Math & Arts.", "Escucha y explora Ciencias, Mate y Arte."] },
      ],
      Reading: [
        ...(band === "K"
          ? [{ id: "story", href: `${BASE}/early/story${q}`, icon: "reading", name: ["Story Time Library", "Biblioteca Hora del cuento"], line: ["Read-aloud picture books with questions.", "Libros ilustrados en voz alta."] }]
          : [{ id: "phonics-path", href: `${BASE}/science-of-reading/path${q}`, icon: "reading", name: ["Phonics Path", "Ruta de fonética"], line: ["Build, sort, spell, and read one sound at a time.", "Construye, clasifica, deletrea y lee."] }]),
        { id: "sight-words", href: `${BASE}/early/sight-words${q}`, icon: "star", name: ["Sight Word Treasures", "Tesoros de palabras"], line: ["Hear sight words and collect stars.", "Escucha palabras frecuentes y gana estrellas."] },
        { id: "reading-path", href: `${BASE}/reading-path${q}`, icon: "library", name: ["Reading Path", "Camino de lectura"], line: ["Picture stories and letter cards.", "Cuentos con dibujos y tarjetas de letras."] },
        { id: "words", href: `${BASE}/early/words${q}`, icon: "words", name: ["Picture Word Cards", "Tarjetas con dibujos"], line: ["Tap a picture to hear and read the word.", "Toca un dibujo para escuchar y leer."] },
      ],
      Speaking: [
        { id: "discover", href: `${BASE}/early/discover${q}`, icon: "worlds", name: ["Wonder Worlds", "Mundos de asombro"], line: ["Talk about Science, Math & Community.", "Habla de Ciencias, Mate y Comunidad."] },
        { id: "words", href: `${BASE}/early/words${q}`, icon: "words", name: ["Picture Word Cards", "Tarjetas con dibujos"], line: ["Say the word out loud with Pepita.", "Di la palabra en voz alta con Pepita."] },
        { id: "choice-boards", href: `${BASE}/choice-boards${q}`, icon: "grid", name: ["Choice Boards", "Tableros de opciones"], line: ["Pick 3 in a row to talk and share.", "Elige 3 en línea para hablar y compartir."] },
        ...(band === "2-3"
          ? [{ id: "learn", href: `${BASE}/learn${q}`, icon: "bulb", name: ["Interactive Learn Hub", "Centro de aprendizaje"], line: ["Notice a language move and say your idea.", "Observa un recurso y di tu idea."] }]
          : []),
      ],
      Writing: [
        { id: "picture-writing", href: `${BASE}/early/picture-writing${q}`, icon: "writing", name: ["Picture to Sentence", "Del dibujo a la oración"], line: ["Say your idea, build it, then write it.", "Di tu idea, constrúyela y escríbela."] },
        { id: "sentences", href: `${BASE}/early/sentences${q}`, icon: "writing", name: ["Sentence & Story Maker", "Creador de oraciones"], line: ["Tap picture tiles to build a sentence.", "Toca fichas para formar una oración."] },
        { id: "twr", href: `${BASE}/twr${q}`, icon: "writing", name: ["TWR Sentences", "Oraciones TWR"], line: ["Build strong sentences one step at a time.", "Construye oraciones paso a paso."] },
        { id: "progression", href: `${BASE}/early/progression${q}`, icon: "level", name: ["Phonics Word-Builder", "Constructor de palabras"], line: ["Tap each sound and build words.", "Toca cada sonido y forma palabras."] },
      ],
    };
    return map[domain] || [];
  }

  const ids = {
    Listening: ["voice", "conversation", "listening"],
    Reading: ["reading-room", "content-studio", "ladder", "reading-path", "science-of-reading"],
    Speaking: ["speak", "talk-characters", "arena", "communication", "teach-back"],
    Writing: ["write", "book-studio", "twr", "sentences", "newsroom", "evidence"],
  }[domain] || [];
  return ids.map((id) => sitemapCard(id, band)).filter(Boolean);
}

/** Curated, grade-matched games & playful worlds (K–3 and 3–8). */
function gamesFor(band) {
  const q = `?grades=${band}`;
  if (isEarlyBand(band)) {
    return [
      { id: "phonics", href: `${BASE}/early/phonics${q}`, icon: "sparkle", name: ["Sound Builder Game", "Juego Construye con sonidos"], line: ["Hear sounds, build words, and grow a garden.", "Escucha sonidos, forma palabras y haz crecer un huerto."] },
      { id: "swap", href: `${BASE}/early/swap${q}`, icon: "retry", name: ["Sound Swap", "Cambia el sonido"], line: ["Change one sound to make a brand-new word.", "Cambia un sonido para formar una palabra nueva."] },
      { id: "rhyme", href: `${BASE}/early/rhyme${q}`, icon: "listening", name: ["Rhyme & Rhythm Pond", "Estanque de rimas y ritmo"], line: ["Hop the frog by matching rhyming pictures.", "Haz saltar a la rana con dibujos que riman."] },
      { id: "sight-words", href: `${BASE}/early/sight-words${q}`, icon: "star", name: ["Sight Word Treasures", "Tesoros de palabras"], line: ["Play Treasure Hunt and collect stars.", "Juega Búsqueda del tesoro y junta estrellas."] },
      { id: "discover", href: `${BASE}/early/discover${q}`, icon: "worlds", name: ["Wonder Worlds", "Mundos de asombro"], line: ["Explore Science, Math, Community & Arts.", "Explora Ciencias, Mate, Comunidad y Arte."] },
      { id: "choice-boards", href: `${BASE}/choice-boards${q}`, icon: "grid", name: ["Choice Boards", "Tableros de opciones"], line: ["Pick 3 fun squares in a row.", "Elige 3 casillas divertidas en línea."] },
      sitemapCard("activity-arcade", band, ["Fast, fun language mini-games.", "Minijuegos rápidos de lenguaje."]),
      sitemapCard("curiosity", band, ["Picture discovery and adventures.", "Descubrimientos y aventuras con dibujos."]),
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
    ? I.T(`Goal reached: ${w.done} of ${w.goal} practice days. Nice steady work!`, `Meta alcanzada: ${w.done} de ${w.goal} días de práctica. ¡Buen trabajo constante!`)
    : w.any
      ? I.T(`${w.done} of ${w.goal} practice days this week`, `${w.done} de ${w.goal} días de práctica esta semana`)
      : I.T(`Your week starts with one activity. Goal: ${w.goal} days.`, `Tu semana empieza con una actividad. Meta: ${w.goal} días.`);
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
            ? html`<p class="fine">${I.T("All four skills this week. Pick any one to keep going.", "Las cuatro destrezas esta semana. Elige una para seguir.")}</p>`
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

/** One activity card inside the immediate domain/games shelf. */
function shelfCardHTML(I, item, { tone = "" } = {}) {
  return html`<li class="stu-act-item">
    <a class="stu-act-card${tone ? ` is-${tone}` : ""}" href="${item.href}" data-student-activity="${item.id}">
      <span class="stu-act-ico" aria-hidden="true">${icon(item.icon || "play")}</span>
      <span class="stu-act-text">
        <strong>${I.T(item.name[0], item.name[1])}</strong>
        <span>${I.T(item.line[0], item.line[1])}</span>
      </span>
      <span class="stu-act-go" aria-hidden="true">${icon("arrow-right")}</span>
    </a>
  </li>`;
}

/** The immediate activity shelf below the 5 big choices (Listening, Reading, Speaking, Writing, Games). */
function shelfHTML(I, { pick, band, skill, support, pool }) {
  if (!skill) return "";
  if (skill === "games") {
    const games = gamesFor(band);
    return html`<div class="stu-shelf is-games" id="stuShelf" tabindex="-1">
      <div class="stu-shelf-head">
        <div class="stu-shelf-title">
          <span class="stu-shelf-ico" aria-hidden="true">${icon("play")}</span>
          <div>
            <h3>${I.T("Pick a game to play", "Elige un juego para jugar")}</h3>
            <p>${I.T("Tap any game to start right away.", "Toca cualquier juego para empezar al instante.")}</p>
          </div>
        </div>
        <a class="btn stu-shelf-all" href="${BASE}/explore/play?grades=${band}">${I.T("All games", "Todos los juegos")} ${icon("arrow-right")}</a>
      </div>
      <ul class="stu-act-grid" role="list">
        ${games.map((g) => shelfCardHTML(I, g, { tone: "games" }))}
      </ul>
    </div>`;
  }

  const activeLevel = support || pool.level || "A";
  const domainRows = pool.atLevel.filter((r) => r.domain === skill && r.type !== "worksheet");
  const ordered = [
    ...domainRows.filter((r) => !pool.isDone(r)),
    ...domainRows.filter((r) => pool.isDone(r)),
  ];
  const quickSet = pickSet(pool.atLevel, pool.isDone, { domain: skill });
  const quickTitle = I.S(
    `Quick practice · ${DOMAIN_META[skill].name}`,
    `Práctica rápida · ${DOMAIN_META[skill].es}`,
  );
  const studios = domainActivitiesFor(skill, band);
  const meta = CHOICE_META[skill];

  return html`<div class="stu-shelf is-${skill}" id="stuShelf" tabindex="-1">
    <div class="stu-shelf-head">
      <div class="stu-shelf-title">
        <span class="stu-shelf-ico" aria-hidden="true">${icon(meta.icon)}</span>
        <div>
          <h3>${I.T(`${meta.label[0]} activities`, `Actividades de ${meta.label[1]}`)}</h3>
          <p>${I.T("Tap any activity below to start.", "Toca cualquier actividad abajo para empezar.")}</p>
        </div>
      </div>
      ${
        quickSet.length
          ? html`<a
              class="btn btn-primary stu-start"
              ${jumpSetAttrs(band, quickSet, quickTitle)}
              data-student-start
              >${icon("play")} ${I.T(`Quick ${quickSet.length}-activity set`, `Práctica rápida (${quickSet.length})`)}</a
            >`
          : ""
      }
    </div>

    ${
      pool.levels.length > 1
        ? html`<div class="stu-support-bar" role="group" aria-label="${I.S("How much help?", "¿Cuánta ayuda?")}">
            <span class="stu-support-label">${I.T("Help level:", "Nivel de ayuda:")}</span>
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

    ${
      ordered.length
        ? html`<div class="stu-shelf-group">
            <div class="stu-shelf-subhead">
              <h4>${I.T("Practice activities", "Actividades de práctica")}</h4>
              <a class="stu-shelf-more" href="${BASE}/${skill}/${activeLevel}?grades=${band}"
                >${I.T(`See all (${ordered.length})`, `Ver todas (${ordered.length})`)} ${icon("arrow-right")}</a
              >
            </div>
            <ul class="stu-practice-list" role="list">
              ${ordered.slice(0, 6).map((r) => {
                const done = pool.isDone(r);
                const mins = Number(r.minutes) || 5;
                return html`<li>
                  <a
                    class="stu-practice-card${done ? " is-done" : ""}"
                    href="${BASE}/${skill}/${activeLevel}/${r.id}?grades=${band}"
                    data-student-practice-item="${r.id}"
                  >
                    <span class="stu-practice-title" lang="en">${r.title || r.id}</span>
                    <span class="stu-practice-meta">
                      ${done ? html`<span class="stu-done-badge">✓ ${I.T("Done", "Hecho")}</span>` : html`<span>${I.T(`~${mins} min`, `~${mins} min`)}</span>`}
                      ${icon("arrow-right")}
                    </span>
                  </a>
                </li>`;
              })}
            </ul>
          </div>`
        : ""
    }

    ${
      studios.length
        ? html`<div class="stu-shelf-group">
            <div class="stu-shelf-subhead">
              <h4>${I.T("Studios & tools", "Estudios y herramientas")}</h4>
            </div>
            <ul class="stu-act-grid" role="list">
              ${studios.map((s) => shelfCardHTML(I, s, { tone: skill }))}
            </ul>
          </div>`
        : ""
    }
  </div>`;
}

/** The main 5-choice stage: Listening, Reading, Speaking, Writing, and Games, plus the immediate shelf below. */
function pickerStageHTML(I, { pick, band, skill, support, pool, quick }) {
  const early = isEarlyBand(band);
  return html`<section class="stu-smart" id="stuSmart" aria-labelledby="stuSmartTitle">
    <div class="stu-smart-head">
      <h2 id="stuSmartTitle">${I.T("Choose a domain or play a game", "Elige una destreza o juega un juego")}</h2>
      ${
        quick.length
          ? html`<a
              class="btn stu-mix-btn"
              ${jumpSetAttrs(band, quick, I.S("Quick practice · all four skills", "Práctica rápida · las cuatro destrezas"))}
              data-student-quick
              >${icon("sparkle")} ${I.T("Quick 5-activity mix", "Mezcla rápida de 5")}</a
            >`
          : ""
      }
    </div>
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
    </div>
    ${shelfHTML(I, { pick, band, skill, support, pool })}
  </section>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  await ensureStylesheet("students.css");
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
  const gradeName = GRADE_PICKS.find((p) => p.id === pick)?.name || ["", ""];
  const head = html`<header class="stu-head">
    <h1 id="stuTitle" tabindex="-1">
      ${band ? I.T("What do you want to do?", "¿Qué quieres hacer?") : I.T("What do you want to do today?", "¿Qué quieres hacer hoy?")}
    </h1>
    ${band ? "" : html`<p class="lead">${I.T("Choose your grade to begin. You can switch anytime.", "Elige tu grado para empezar. Puedes cambiarlo cuando quieras.")}</p>`}
  </header>`;
  const title = I.S(
    "Students: what do you want to do today?",
    "Estudiantes: ¿qué quieres hacer hoy?",
  );
  if (!band)
    return {
      title,
      html: html`<article class="stu-page" aria-labelledby="stuTitle">
        ${crumbsFor(I, { pick, band, gradeName })}
        ${stepsHTML(I, 1)}
        ${head}
        ${gradePickerHTML(I, pick)}
        ${previewHTML(I)}
      </article>`,
    };

  const weekStyles = Promise.all([ensureStylesheet("my-week.css"), ensureStylesheet("subjects.css")]);
  const { subjectCardsHTML } = await import("../subjects/cards.js");
  const pool = await practicePool({ band, prefs: ctx.prefs }, { level: route.support });
  const support = pool.levels.includes(route.support) ? route.support : "";
  const quick = pickSet(pool.atLevel, pool.isDone);
  const resume = await resumeTarget(I, ctx, band);
  const last = getEngagement(ctx.prefs).lastSession;
  const lastItems = last?.band === band
    ? (await Promise.all((last.ids || []).map((id) => findActivity(id).catch(() => null)))).filter(Boolean)
    : [];
  const lastItem = lastItems.reverse().find((item) => {
    const result = loadRecord(item.band, item.domain, item.level).results?.[item.activity.id];
    return result?.date && Date.parse(result.date) >= Date.parse(last.started) && !needsReview(result);
  });
  const step = stepFor({ band, skill });
  const skillLabel = skill
    ? I.S(CHOICE_META[skill].label[0], CHOICE_META[skill].label[1])
    : "";
  await weekStyles;

  const continueBar = resume
    ? html`<section class="stu-now" aria-label="${I.S("Continue", "Continuar")}">
        <a class="stu-now-main" href="${resume.href}" data-student-door="continue">
          <span class="stu-now-text"><strong>${I.T("Continue where I left off", "Seguir donde lo dejé")}</strong><span>${resume.title}</span></span>
          <span class="stu-now-go" aria-hidden="true">${icon("arrow-right")}</span>
        </a>
      </section>`
    : "";

  return {
    title,
    html: html`<article class="stu-page${isEarlyBand(band) ? " is-early" : ""}" aria-labelledby="stuTitle">
      ${crumbsFor(I, { pick, band, gradeName, skill, skillLabel })}
      <div class="stu-top">
        ${stepsHTML(I, step)}
        ${gradeSwitcherHTML(I, pick, skill)}
      </div>
      ${head}
      ${backHTML(I, { pick, band, skill })}
      ${continueBar}
      ${pickerStageHTML(I, { pick, band, skill, support, pool, quick })}
      ${lastItem ? transferHTML(I, lastItem.domain, lastItem.activity.title) : ""}
      <section class="stu-library" aria-labelledby="stuLibraryTitle">
        <h2 id="stuLibraryTitle">${I.T("More ways to learn", "Más formas de aprender")}</h2>
        <ul class="stu-doors" role="list">
          ${[...doors(band), FIND_DOOR(band)].map((d) => doorHTML(I, d))}
        </ul>
      </section>
      <details class="stu-more">
        <summary id="stuMoreTitle">${I.T("Classes, My week & more", "Mis clases, mi semana y más")}</summary>
        <div class="stu-more-body">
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
    </article>`,
  };
}

/** When a domain or Games is selected, smoothly bring the inline Activity Shelf into view. */
export function mount(root, ctx) {
  const r = ctx.route || {};
  if (!r.skill) return;
  const shelf = root.querySelector("#stuShelf");
  if (shelf) keepInView(shelf);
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
