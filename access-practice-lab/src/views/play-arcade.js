// The student-facing front of Games & Worlds (/explore/play): a game arcade instead of a filter directory.
// Quick games link straight into the Language Game Studio (src/games/registry.js, with their scene art);
// every story world, conversation world and studio comes from the Games & Worlds rows of src/sitemap.js,
// so nothing listed here can drift from the site map. The full filterable directory stays below it.
import { isEarlyBand } from "../bands.js";
import { scene, mascot } from "../games/art.js";
import { GAME } from "../games/registry.js";
import { loadGames } from "../games/state.js";
import { DESTINATIONS } from "../sitemap.js";
import { worldScene } from "./play-arcade-art.js";
import { BASE, html, icon } from "../util.js";

const SHELF_PREVIEW = 4;
const expandedShelves = new Set();

export function expandArcadeShelf(id) {
  if (id) expandedShelves.add(id);
}

// Quick games per band, in the order a student should meet them: an easy win first, then variety of skill.
// Kindergarten to Grade 3 share one list: the studio games that have their own content for those grades.
const EARLY_QUICK = [
  "lantern-harbor",
  "tidepool-twins",
  "moonlight-bakery",
  "match-mania",
  "word-bingo",
  "word-search-adventure",
  "direction-dash",
  "sound-word-studio",
  "vocab-quest",
];
const QUICK = {
  K: EARLY_QUICK,
  1: EARLY_QUICK,
  "2-3": EARLY_QUICK,
  "3-5": [
    "vocab-quest",
    "word-search-adventure",
    "mystery-word",
    "match-mania",
    "grammar-jungle",
    "spelling-expedition",
    "language-arcade",
    "sound-word-studio",
    "word-bingo",
    "story-detective",
    "read-along-theater",
    "fluency-echo",
  ],
  "6-8": [
    "mystery-word",
    "word-search-adventure",
    "language-arcade",
    "evidence-hunt",
    "connector-climb",
    "spelling-expedition",
    "grammar-jungle",
    "word-jeopardy",
    "sentence-strategy",
    "story-detective",
    "sound-word-studio",
    "fluency-echo",
  ],
};

// Shelves of bigger places. Each row: [sitemap id, scene art key, [3-5 blurb], [6-8 blurb]] (blurbs are [en, es]).
const SHELVES = [
  {
    id: "stories",
    title: [
      ["Story adventures", "Aventuras de cuentos"],
      ["Story campaigns", "Campañas de historias"],
    ],
    lead: [
      [
        "Big stories you play in missions. Your choices change what happens.",
        "Grandes historias que juegas en misiones. Tus decisiones cambian lo que pasa.",
      ],
      [
        "Stories with many chapters. Your reading, writing and speaking decide the ending.",
        "Historias con muchos capítulos. Lo que lees, escribes y dices decide el final.",
      ],
    ],
    rows: [
      [
        "adventure-worlds",
        "museum",
        [
          "Find a missing compass. Explore a volcano island. Run a newsroom. Solve a case in every mission.",
          "Busca una brújula perdida. Explora una isla con volcán. Dirige un noticiero. Resuelve un caso en cada misión.",
        ],
        [
          "Six worlds of missions. Follow clues in a museum heist. Measure a volcano. Write a news story.",
          "Seis mundos de misiones. Sigue pistas de un robo en un museo. Mide un volcán. Escribe una noticia.",
        ],
      ],
      [
        "language-games",
        "vault",
        [
          "Escape a locked room. Solve a detective case. Talk with people in real places.",
          "Escapa de un cuarto cerrado. Resuelve un caso de detectives. Habla con personas en lugares reales.",
        ],
        [
          "An escape room, a detective case, real conversations and a newsroom. There is no clock.",
          "Un cuarto de escape, un caso de detectives, conversaciones reales y un noticiero. No hay reloj.",
        ],
      ],
      [
        "quest",
        "portal",
        [
          "Nine worlds where what you say and write changes the story.",
          "Nueve mundos donde lo que dices y escribes cambia la historia.",
        ],
        [
          "Nine worlds. Look for clues, argue, build words and tell stories. You change what happens.",
          "Nueve mundos. Busca pistas, argumenta, forma palabras y cuenta historias. Tú cambias lo que pasa.",
        ],
      ],
      [
        "signal-quest",
        "island",
        [
          "Explore an island. Do four language challenges to bring its signal back.",
          "Explora una isla. Haz cuatro retos de lenguaje para recuperar su señal.",
        ],
        [
          "Do four language challenges to fix an island's signal.",
          "Haz cuatro retos de lenguaje para arreglar la señal de una isla.",
        ],
      ],
      [
        "adventures",
        "path",
        ["Nine story worlds to explore.", "Nueve mundos de cuentos para explorar."],
        [
          "Nine story worlds to explore with language.",
          "Nueve mundos de cuentos para explorar con el lenguaje.",
        ],
      ],
      [
        "reality",
        "stage",
        [
          "Go inside a story. Ask questions. Find clues. Change what characters do.",
          "Entra en una historia. Haz preguntas. Busca pistas. Cambia lo que hacen los personajes.",
        ],
        [
          "Talk to witnesses. Compare city plans. Persuade a council.",
          "Habla con testigos. Compara planes para la ciudad. Convence a un concejo.",
        ],
      ],
    ],
  },
  {
    id: "talk",
    title: [
      ["Talk your way through", "Habla para avanzar"],
      ["Real-world talk", "Conversaciones reales"],
    ],
    lead: [
      [
        "Walk into a place. Meet someone. Use English to get things done.",
        "Entra en un lugar. Conoce a alguien. Usa inglés para lograr lo que necesitas.",
      ],
      [
        "Ask, explain, fix a mix-up and persuade. Talk with people as you do in real life.",
        "Pregunta, explica, arregla una confusión y convence. Habla con personas como en la vida real.",
      ],
    ],
    rows: [
      [
        "city",
        "city",
        [
          "Six buildings, twelve missions: order at the café, find a library book, catch the train.",
          "Seis edificios, doce misiones: pide en el café, busca un libro, toma el tren.",
        ],
        [
          "Six buildings, twelve missions: ask, answer and fix a misunderstanding.",
          "Seis edificios, doce misiones: pregunta, responde y aclara un malentendido.",
        ],
      ],
      [
        "scenarios",
        "talk",
        [
          "Short scenes from school and everyday life. Choose what to say. See what happens.",
          "Escenas cortas de la escuela y la vida diaria. Elige qué decir. Mira qué pasa.",
        ],
        [
          "Choose your words in a conversation. See what people say back.",
          "Elige tus palabras en una conversación. Mira qué te responden.",
        ],
      ],
      [
        "worlds",
        "map",
        [
          "Signal Station, Evidence City, Conversation Quest and a Science Lab.",
          "Estación de señales, Ciudad de la evidencia, Misión de conversación y un laboratorio.",
        ],
        [
          "Linked missions. Read or listen. Decide with evidence. Explain. Then try it alone.",
          "Misiones conectadas. Lee o escucha. Decide con evidencia. Explica. Luego inténtalo por tu cuenta.",
        ],
      ],
      [
        "exhibition",
        "beans",
        [
          "One science fair, four tasks: listen, read, speak and write.",
          "Una feria de ciencias, cuatro tareas: escuchar, leer, hablar y escribir.",
        ],
        [
          "One science fair. Four linked tasks: listen, read, speak and write.",
          "Una feria de ciencias. Cuatro tareas conectadas: escuchar, leer, hablar y escribir.",
        ],
      ],
    ],
  },
  {
    id: "more",
    title: [
      ["More game studios", "Más estudios de juegos"],
      ["More game studios", "Más estudios de juegos"],
    ],
    lead: [
      [
        "Puzzles, word games and story makers.",
        "Acertijos, juegos de palabras y creadores de cuentos.",
      ],
      [
        "Puzzles, word labs and story makers.",
        "Acertijos, laboratorios de palabras y creadores de historias.",
      ],
    ],
    rows: [
      ["puzzles", "strategy", null, null],
      ["studio-app-stories", "creator", null, null],
      ["studio-app-games", "jeopardy", null, null],
      ["language-studio", "factory", null, null],
      ["learning-studios", "world", null, null],
    ],
  },
];

const SKILL_ES = {
  Listening: "Escuchar",
  Reading: "Leer",
  Speaking: "Hablar",
  Writing: "Escribir",
  Integrated: "Integrado",
};

const destHref = (d, band) =>
  d.href.startsWith("/")
    ? d.href
    : `${BASE}/${d.href}${d.href.includes("?") ? "&" : "?"}grades=${band}`;
const gameHref = (id, band, extra = "") => `${BASE}/games/${id}?grades=${band}${extra}`;
const bi = (band) => (band === "6-8" ? 1 : 0);

// Today's pick turns over once a day, so a class that opens the page together sees the same game.
function todaysPick(band) {
  const list = QUICK[band] || QUICK["3-5"];
  const d = new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  return list[day % list.length];
}

function inProgress(band) {
  let games;
  try {
    games = loadGames();
  } catch {
    return [];
  }
  return Object.values(games.sessions || {})
    .filter(
      (s) => s.band === band && (s.phase === "play" || s.phase === "transfer") && GAME[s.game],
    )
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, 3);
}

function gameTile(id, band, I) {
  const g = GAME[id];
  if (!g) return "";
  return html`<li class="pa-game">
    <a class="pa-game-link" href="${gameHref(id, band)}">
      <span class="pa-game-art" aria-hidden="true">${scene(g.art, band)}</span>
      <span class="pa-game-body">
        <span class="pa-game-title">${I.T(...g.title)}</span>
        <span class="pa-game-text">${I.T(...(isEarlyBand(band) ? g.obj[band] : g.tag))}</span>
        <span class="pa-meta">
          <span class="pa-chip"
            >${icon("clock")}${I.T(`${g.minutes} min`, `${g.minutes} min`)}</span
          >
          <span class="pa-chip">${I.T(g.skill, SKILL_ES[g.skill] || g.skill)}</span>
        </span>
      </span>
    </a>
  </li>`;
}

function placeCard(row, band, I) {
  const [id, art, blurb35, blurb68] = row;
  const d = DESTINATIONS.find((x) => x.id === id);
  if (!d) return "";
  const blurb = (band === "6-8" ? blurb68 : blurb35) || d.text;
  const verb = d.kind === "world" ? I.T("Enter", "Entrar") : I.T("Play", "Jugar");
  return html`<li class="pa-place">
    <a class="pa-place-link" href="${destHref(d, band)}">
      <span class="pa-place-art" aria-hidden="true">${worldScene(art, band) || scene(art, band)}</span>
      <span class="pa-place-body">
        <span class="pa-place-title">${I.T(...d.title)}</span>
        <span class="pa-place-text">${I.T(...blurb)}</span>
        <span class="pa-place-go" aria-hidden="true">${verb}${icon("arrow-right")}</span>
      </span>
    </a>
  </li>`;
}

/** Play destinations no shelf names still get a card, so a new sitemap row is never hidden. */
function shelvesFor(band, inBand) {
  const named = new Set(SHELVES.flatMap((s) => s.rows.map((r) => r[0])));
  const extra = DESTINATIONS.filter(
    (d) => d.section === "play" && inBand(d) && !named.has(d.id) && d.id !== "games",
  ).map((d) => [d.id, "quest", null, null]);
  return SHELVES.map((s) => ({
    ...s,
    rows: [
      ...s.rows.filter((r) => DESTINATIONS.some((d) => d.id === r[0] && inBand(d))),
      ...(s.id === "more" ? extra : []),
    ],
  })).filter((s) => s.rows.length);
}

export function arcadeHTML(I, band, inBand) {
  const b = bi(band);
  const pick = todaysPick(band);
  const pickGame = GAME[pick];
  const pool = (QUICK[band] || QUICK["3-5"]).filter((id) => id !== pick);
  const surprise = pool[Math.floor(Math.random() * pool.length)];
  const live = inProgress(band);
  const total = Object.values(GAME).filter((g) => g.obj[band]).length;
  return html`<div class="pa pa-band-${band}">
    <section class="pa-hero" aria-labelledby="pa-pick-h">
      <div class="pa-hero-copy">
        <p class="pa-kicker">
          ${icon("sparkle")}${b ? I.T("Today's challenge", "El reto de hoy") : I.T("Today's game", "El juego de hoy")}
        </p>
        <h2 id="pa-pick-h" class="pa-hero-title">${I.T(...pickGame.title)}</h2>
        <p class="pa-hero-text">${I.T(...(isEarlyBand(band) ? pickGame.obj[band] : pickGame.tag))}</p>
        <div class="pa-hero-actions">
          <a class="btn btn-primary btn-big" href="${gameHref(pick, band)}"
            >${icon("play")}${I.T("Play now", "Jugar ahora")}</a
          >
          <a class="btn btn-big" href="${gameHref(surprise, band)}"
            >${icon("sparkle")}${I.T("Surprise me", "Sorpréndeme")}</a
          >
        </div>
        <p class="pa-hero-fine">
          ${I.T("No timers. Open a hint when you want one. Your progress is saved on this device.", "Sin reloj. Abre una pista cuando quieras. Tu progreso se guarda en este dispositivo.")}
        </p>
      </div>
      <div class="pa-hero-art" aria-hidden="true">
        ${scene(pickGame.art, band)}
        <span class="pa-hero-guide">${mascot(b ? "juno" : "pip", band, "cheer", 92)}</span>
      </div>
    </section>

    ${
      live.length
        ? html`<section class="pa-shelf pa-resume" aria-labelledby="pa-resume-h">
            <h2 id="pa-resume-h" class="pa-shelf-title">
              ${icon("replay")}${I.T("Keep playing", "Sigue jugando")}
            </h2>
            <ul class="pa-resume-list" role="list">
              ${live.map((s) => html`<li><a class="btn" href="${gameHref(s.game, band)}">${icon("play")}${I.T(...GAME[s.game].title)}</a></li>`)}
            </ul>
          </section>`
        : ""
    }

    <section class="pa-shelf" data-pa-shelf="quick" tabindex="-1" aria-labelledby="pa-quick-h">
      <div class="pa-shelf-head">
        <h2 id="pa-quick-h" class="pa-shelf-title">
          ${icon("play")}${b ? I.T("Quick games · 8–12 minutes", "Juegos rápidos · 8–12 minutos") : I.T("Quick games · about 10 minutes", "Juegos rápidos · unos 10 minutos")}
        </h2>
        <a class="pa-all" href="${BASE}/games?grades=${band}#gs-all"
          >${I.T(`All ${total} games`, `Los ${total} juegos`)}${icon("arrow-right")}</a
        >
      </div>
      ${(() => {
        const list = QUICK[band] || QUICK["3-5"];
        const expanded = expandedShelves.has("quick");
        const visible = expanded ? list : list.slice(0, SHELF_PREVIEW);
        return html`<ul class="pa-games" role="list">
            ${visible.map((id) => gameTile(id, band, I))}
          </ul>
          ${
            !expanded && list.length > SHELF_PREVIEW
              ? html`<p class="pa-more">
                  <button type="button" class="btn small" data-pa-more="quick">
                    ${I.T(`Show all ${list.length}`, `Mostrar los ${list.length}`)} ${icon("chevron-down")}
                  </button>
                </p>`
              : ""
          }`;
      })()}
    </section>

    ${shelvesFor(band, inBand).map((s) => {
      const expanded = expandedShelves.has(s.id);
      const visible = expanded ? s.rows : s.rows.slice(0, SHELF_PREVIEW);
      return html`<section class="pa-shelf pa-shelf-${s.id}" data-pa-shelf="${s.id}" tabindex="-1" aria-labelledby="pa-${s.id}-h">
        <div class="pa-shelf-head">
          <h2 id="pa-${s.id}-h" class="pa-shelf-title">${I.T(...s.title[b])}</h2>
          <p class="pa-shelf-lead">${I.T(...s.lead[b])}</p>
        </div>
        <ul class="pa-places" role="list">
          ${visible.map((r) => placeCard(r, band, I))}
        </ul>
        ${
          !expanded && s.rows.length > SHELF_PREVIEW
            ? html`<p class="pa-more">
                <button type="button" class="btn small" data-pa-more="${s.id}">
                  ${I.T(`Show all ${s.rows.length}`, `Mostrar los ${s.rows.length}`)} ${icon("chevron-down")}
                </button>
              </p>`
            : ""
        }
      </section>`;
    })}
  </div>`;
}
