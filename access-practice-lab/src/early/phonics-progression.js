// Phonics Word-Builder (/early/progression): Level 1 (CVC & short vowels) -> Level 2 (digraphs & blends) ->
// Level 3 (silent-e & vowel teams). Same blocks and sound boxes as Sound Builder (ph-ui.js). A wrong block goes
// back and the next sound is said again; nothing is filled in for the child; there are no timers.
import { i18nFor } from "../i18n.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { announce, BASE, html, icon, safeJson, storage } from "../util.js";
import { SOUNDS } from "./phonics.js";
import { blockHTML, kindOf, legendHTML, pictureHTML, segmentsHTML, speakerHTML, stepsHTML } from "./ph-ui.js";

const KEY = "accessPracticeLab:v1:phonics-progression";

// Sounds are said the way teachers say them, with a key word, never as letter names (SOUNDS in phonics.js).
const SILENT = "silent e: it says nothing";
const soundLine = (g, said) => said || SOUNDS[g]?.[0] || g;

const w = (word, graphemes, es, pic, says = {}) => ({ word, graphemes, es, pic, says });

export const PHONICS_LEVELS = [
  {
    id: "cvc",
    level: 1,
    title: ["Level 1: CVC & Short Vowels", "Nivel 1: CVC y vocales cortas"], // ES-REVIEW
    desc: [
      "Tap each sound box, then build the word from left to right.",
      "Toca cada caja de sonido y luego forma la palabra de izquierda a derecha.",
    ], // ES-REVIEW
    words: [
      w("cat", ["c", "a", "t"], "gato", "🐱"),
      w("sun", ["s", "u", "n"], "sol", "☀️"),
      w("bed", ["b", "e", "d"], "cama", "🛏️"),
      w("pig", ["p", "i", "g"], "cerdo", "🐷"),
      w("map", ["m", "a", "p"], "mapa", "🗺️"),
      w("dog", ["d", "o", "g"], "perro", "🐶"),
      w("cup", ["c", "u", "p"], "taza", "🥤"),
      w("box", ["b", "o", "x"], "caja", "📦"),
      w("hen", ["h", "e", "n"], "gallina", "🐔"),
      w("bus", ["b", "u", "s"], "autobús", "🚌"),
    ],
  },
  {
    id: "digraphs",
    level: 2,
    title: ["Level 2: Digraphs & Blends", "Nivel 2: Dígrafos y grupos consonánticos"], // ES-REVIEW
    desc: [
      "Two letters can work together to make one sound (sh, ch) or blend smoothly (fr, st, cl).",
      "Dos letras pueden unirse para hacer un sonido (sh, ch) o mezclarse suavemente (fr, st, cl).",
    ], // ES-REVIEW
    words: [
      w("ship", ["sh", "i", "p"], "barco", "🚢"),
      w("frog", ["f", "r", "o", "g"], "rana", "🐸"),
      w("clap", ["c", "l", "a", "p"], "aplaudir", "👏"),
      w("flag", ["f", "l", "a", "g"], "bandera", "🚩"),
      w("drum", ["d", "r", "u", "m"], "tambor", "🥁"),
      w("chip", ["ch", "i", "p"], "papita", "🍟"),
      w("stop", ["s", "t", "o", "p"], "alto", "🛑"),
      w("swim", ["s", "w", "i", "m"], "nadar", "🏊"),
      w("crab", ["c", "r", "a", "b"], "cangrejo", "🦀"),
      w("chin", ["ch", "i", "n"], "barbilla", "🧔"),
    ],
  },
  {
    id: "silent-e",
    level: 3,
    title: ["Level 3: Silent-e & Vowel Teams", "Nivel 3: E muda y pares de vocales"], // ES-REVIEW
    desc: [
      "Silent e and vowel teams (ai, oa, ee, oo) help a vowel say its long sound.",
      "La e muda y los pares de vocales (ai, oa, ee, oo) ayudan a que la vocal suene larga.",
    ], // ES-REVIEW
    words: [
      w("cake", ["c", "a", "k", "e"], "pastel", "🎂", { a: "ay, as in cake", e: SILENT }),
      w("boat", ["b", "oa", "t"], "bote", "⛵"),
      w("rain", ["r", "ai", "n"], "lluvia", "🌧️"),
      w("tree", ["t", "r", "ee"], "árbol", "🌳"),
      w("moon", ["m", "oo", "n"], "luna", "🌙"),
      w("bike", ["b", "i", "k", "e"], "bicicleta", "🚲", { i: "eye, as in bike", e: SILENT }),
      w("home", ["h", "o", "m", "e"], "hogar", "🏠", { o: "oh, as in home", e: SILENT }),
      w("seed", ["s", "ee", "d"], "semilla", "🌱"),
      w("goat", ["g", "oa", "t"], "cabra", "🐐"),
      w("kite", ["k", "i", "t", "e"], "cometa", "🪁", { i: "eye, as in kite", e: SILENT }),
    ],
  },
];

let activeLevel = 0;
let wordIndex = 0;
let built = [];
let message = null;
let missTile = "";

const loadDone = () => safeJson(storage.get(KEY), {}) || {};
function markDone(word) {
  storage.set(KEY, JSON.stringify({ ...loadDone(), [word]: true }));
}

/** Blocks offered for a word: its own sounds plus three that are not in it, in a fixed order that never spells it. */
export function tilePoolFor(item) {
  const extras = ["a", "e", "i", "o", "u", "m", "s", "t", "sh", "ee", "oa"]
    .filter((g) => !item.graphemes.includes(g))
    .slice(0, 3);
  const all = [
    ...item.graphemes.map((g, i) => ({ id: `g-${i}`, g })),
    ...extras.map((g, i) => ({ id: `x-${i}`, g })),
  ];
  let seed = [...item.word].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
  for (let i = all.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [all[i], all[j]] = [all[j], all[i]];
  }
  if (all.slice(0, item.graphemes.length).every((t, i) => t.g === item.graphemes[i])) all.push(all.shift());
  return all;
}

const sayOf = (item, idx) => soundLine(item.graphemes[idx], item.says[item.graphemes[idx]]);
const reset = (level = activeLevel, index = 0) => {
  activeLevel = level;
  wordIndex = index;
  built = [];
  message = null;
  missTile = "";
};

export function renderProgression(ctx) {
  const I = i18nFor(ctx);
  const lvl = PHONICS_LEVELS[activeLevel] || PHONICS_LEVELS[0];
  const item = lvl.words[wordIndex] || lvl.words[0];
  const pool = tilePoolFor(item);
  const doneMap = loadDone();
  const flags = lvl.words.map((x) => Boolean(doneMap[x.word]));
  const solved = built.length === item.graphemes.length;
  const doneCount = flags.filter(Boolean).length;

  return {
    title: I.S("Phonics Word-Builder", "Constructor de palabras fonético"),
    html: html`<article class="ph ph-builder" aria-labelledby="ppTitle">
      <header class="ph-head">
        <a class="ph-back" href="${BASE}/early?grades=${ctx.band}"
          >${icon("arrow-left")} ${I.T("Early & Phonics Home", "Inicio de fonética")}</a
        >
        <p class="ph-kicker">${I.T("Phonics Path · no timers", "Camino de fonética · sin cronómetro")}</p>
        <h1 id="ppTitle" tabindex="-1">${I.T("Phonics Word-Builder", "Constructor de palabras")}</h1>
        ${segmentsHTML(
          PHONICS_LEVELS.map((l) => I.T(...l.title)),
          activeLevel,
          { attr: "data-pp-level", label: I.S("Phonics levels", "Niveles de fonética") },
        )}
      </header>
      <p class="ph-level-note">
        ${I.T(...lvl.desc)}
        <strong>${doneCount} ${I.T(`of ${lvl.words.length} words built`, `de ${lvl.words.length} palabras formadas`)}</strong>
      </p>
      ${stepsHTML(lvl.words.length, wordIndex, flags, I, "data-pp-word")}
      <section class="ph-stage ${solved ? "is-complete" : ""}" aria-labelledby="ppWordTitle">
        <h2 id="ppWordTitle" class="visually-hidden">
          ${I.T(`Word ${wordIndex + 1} of ${lvl.words.length}`, `Palabra ${wordIndex + 1} de ${lvl.words.length}`)}
        </h2>
        <div class="ph-card">
          ${pictureHTML(item.pic, item.word, { reveal: solved })}
          <p class="ph-count">
            ${I.T(`Word ${wordIndex + 1} of ${lvl.words.length}`, `Palabra ${wordIndex + 1} de ${lvl.words.length}`)}
            ${I.mode !== "en" ? html`· ${item.es}` : ""}
          </p>
          <button type="button" class="btn btn-primary early-big ph-hear" data-pp-hear-word="${item.word}">
            ${icon("volume")} ${I.T("Hear the word", "Escuchar la palabra")}
          </button>
        </div>
        <div class="ph-work">
          <ol class="ph-slots" aria-label="${I.S("Sound boxes", "Cajas de sonidos")}">
            ${item.graphemes.map((g, idx) => {
              const placed = built[idx]?.g;
              const state = placed
                ? `is-filled ${idx === built.length - 1 ? "is-pop" : ""}`
                : idx === built.length
                  ? "is-next"
                  : "";
              return html`<li class="ph-slot ${state}">
                ${placed
                  ? html`<span class="ph-letter is-${kindOf(placed)}">${placed}</span>`
                  : speakerHTML(I.S(`Hear sound ${idx + 1}`, `Escuchar el sonido ${idx + 1}`), `data-pp-sound="${idx}"`)}
                <span class="ph-slot-dot" aria-hidden="true"></span>
              </li>`;
            })}
          </ol>
          <div class="ph-rail" aria-hidden="true"><span></span></div>
          <div class="ph-tray" role="group" aria-label="${I.S("Sound blocks", "Fichas de sonidos")}">
            ${pool.map((t) =>
              blockHTML(t.g, {
                attrs: `data-pp-tile="${t.id}" data-pp-g="${t.g}"`,
                cls: `${missTile === t.id ? "is-miss" : ""} ${built.some((b) => b.id === t.id) ? "is-used" : ""}`,
                disabled: built.some((b) => b.id === t.id) || solved,
              }),
            )}
          </div>
          ${legendHTML(I)}
          ${message
            ? html`<div class="ph-feedback ${solved ? "is-right" : "is-again"}" role="status"><p>${I.T(...message)}</p></div>`
            : ""}
          <p class="ph-actions">
            <button type="button" class="btn early-big" data-pp-blend>${icon("volume")} ${I.T("Say it sound by sound", "Dilo sonido por sonido")}</button>
            <button type="button" class="btn early-big" data-pp-reset>${icon("retry")} ${I.T("Start this word again", "Empezar esta palabra otra vez")}</button>
            <button type="button" class="btn btn-primary early-big" data-pp-next>${I.T("Next word", "Siguiente palabra")} ${icon("arrow-right")}</button>
          </p>
        </div>
      </section>
      <p class="ph-honest">
        ${I.T(
          "No timer and no points to lose. A block that does not fit goes back, and you hear the sound again.",
          "Sin reloj y sin puntos que perder. Una ficha que no encaja vuelve y escuchas el sonido otra vez.",
        )}
      </p>
    </article>`,
  };
}

export async function onProgressionClick(e, ctx) {
  const t = e.target;
  const lvlBtn = t.closest("[data-pp-level]");
  if (lvlBtn) {
    reset(Number(lvlBtn.dataset.ppLevel) || 0);
    ctx.rerender();
    return true;
  }
  const wordBtn = t.closest("[data-pp-word]");
  if (wordBtn) {
    reset(activeLevel, Number(wordBtn.dataset.ppWord) || 0);
    ctx.rerender();
    return true;
  }
  const lvl = PHONICS_LEVELS[activeLevel] || PHONICS_LEVELS[0];
  const item = lvl.words[wordIndex] || lvl.words[0];

  const hearBtn = t.closest("[data-pp-hear-word]");
  if (hearBtn) {
    stopSpeech();
    await speak(item.word, { rate: 0.9 });
    return true;
  }
  const sndBtn = t.closest("[data-pp-sound]");
  if (sndBtn) {
    stopSpeech();
    await speak(sayOf(item, Number(sndBtn.dataset.ppSound)), { rate: 0.85 });
    return true;
  }
  if (t.closest("[data-pp-blend]")) {
    stopSpeech();
    for (let i = 0; i < item.graphemes.length; i++) await speak(sayOf(item, i), { rate: 0.85 });
    await speak(item.word, { rate: 0.92 });
    return true;
  }
  const tileBtn = t.closest("[data-pp-tile]");
  if (tileBtn) {
    const idx = built.length;
    if (idx >= item.graphemes.length) return true;
    const g = tileBtn.dataset.ppG;
    if (g === item.graphemes[idx]) {
      built.push({ id: tileBtn.dataset.ppTile, g });
      missTile = "";
      if (built.length === item.graphemes.length) {
        markDone(item.word);
        message = [`Great! You built "${item.word}"!`, `¡Genial! ¡Construiste "${item.word}"!`]; // ES-REVIEW
        announce(`Great! You built ${item.word}!`);
        speak(item.word, { rate: 0.92 });
      } else {
        message = null;
        speak(sayOf(item, idx), { rate: 0.9 });
      }
    } else {
      missTile = tileBtn.dataset.ppTile;
      message = ["Not that one. Listen to the next sound and try another block.", "Esa no. Escucha el siguiente sonido y prueba otra ficha."]; // ES-REVIEW
      speak(sayOf(item, idx), { rate: 0.85 });
    }
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-pp-reset]")) {
    reset(activeLevel, wordIndex);
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-pp-next]")) {
    reset(activeLevel, (wordIndex + 1) % lvl.words.length);
    ctx.rerender();
    return true;
  }
  return false;
}

export function unmountProgression() {
  stopSpeech();
}
