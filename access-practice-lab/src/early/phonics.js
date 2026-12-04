// Sound Builder (/early/phonics): a phonics game for Kindergarten to Grade 3. The device says a word and then each of
// its sounds; the child builds the word from sound tiles, left to right. Every finished word grows one plant in the
// child's garden; a full garden (every word in the set) wins the round.
// Supports multiple themed gardens per band (Starter Words, Nature, Science, Blends & Digraphs).
// House rules: no timer, no luck, no points lost. A wrong tile goes back and the sound for that box is said again;
// no tile is ever taken away, and the word is never filled in for the child.
import { BAND_INFO } from "../bands.js";
import { PHONICS_ROUNDS, SETS } from "../content/early.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { BASE, announce, html, icon, storage } from "../util.js";
import { blockHTML, gardenHTML, kindOf, legendHTML, pictureHTML, plantSVG, segmentsHTML, speakerHTML } from "./ph-ui.js";

const KEY = "accessPracticeLab:v1:early-phonics";

export { SETS };

/**
 * How each sound tile is said. Isolated sounds are said the way teachers stretch or tap them, plus a key word, so a
 * text-to-speech voice cannot turn a letter into its letter name.
 */
export const SOUNDS = {
  a: ["a, as in apple", "a"],
  e: ["e, as in egg", "e"],
  i: ["i, as in itch", "i"],
  o: ["o, as in octopus", "o"],
  u: ["u, as in up", "u"],
  b: ["buh", "b"],
  c: ["kuh", "c"],
  d: ["duh", "d"],
  f: ["fff", "f"],
  g: ["guh", "g"],
  h: ["huh", "h"],
  j: ["juh", "j"],
  k: ["kuh", "k"],
  l: ["lll", "l"],
  m: ["mmm", "m"],
  n: ["nnn", "n"],
  p: ["puh", "p"],
  r: ["rrr", "r"],
  s: ["sss", "s"],
  t: ["tuh", "t"],
  v: ["vvv", "v"],
  w: ["wuh", "w"],
  x: ["ks, as in fox", "x"],
  z: ["zzz", "z"],
  sh: ["shhh, as in ship", "sh"],
  ch: ["chuh, as in chin", "ch"],
  th: ["th, as in thumb", "th"],
  ck: ["kuh", "ck"],
  wh: ["whuh, as in whale", "wh"],
  ng: ["ng, as in ring", "ng"],
  ai: ["ay, as in rain", "ai"],
  oa: ["oh, as in boat", "oa"],
  ee: ["ee, as in tree", "ee"],
  oo: ["oo, as in moon", "oo"],
};

/** Tiles offered for a word: its own sounds plus distractors, in a fixed order that never spells the word. */
export function tilesFor(word, sounds) {
  const pool = ["a", "e", "i", "o", "u", "m", "s", "t", "b", "d", "sh", "ch", "r", "l"];
  const extras = pool
    .filter((s) => !sounds.includes(s))
    .filter((_, i) => (i + word.length) % 4 === 0)
    .slice(0, 3);
  const all = [
    ...sounds.map((s, i) => ({ id: `w${i}`, s })),
    ...extras.map((s, i) => ({ id: `x${i}`, s })),
  ];
  let seed = [...word].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 11);
  for (let i = all.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [all[i], all[j]] = [all[j], all[i]];
  }
  if (all.slice(0, sounds.length).every((t, i) => t.s === sounds[i])) all.push(all.shift());
  return all;
}

/** Place a tile in the next empty box. Returns { ok, placed } — a wrong tile is not placed and nothing is lost. */
export function place(sounds, placed, tile) {
  const at = placed.length;
  if (at >= sounds.length) return { ok: false, placed };
  if (tile.s !== sounds[at]) return { ok: false, placed };
  return { ok: true, placed: [...placed, tile.id] };
}

const loadState = () => {
  try {
    return JSON.parse(storage.get(KEY) || "{}") || {};
  } catch {
    return {};
  }
};
const saveState = (s) => storage.set(KEY, JSON.stringify(s));

let g = { band: "", roundIdx: 0, i: 0, placed: [], miss: null, missTile: "", won: false };

const roundsFor = (band) => PHONICS_ROUNDS[band] || PHONICS_ROUNDS.K;
const currentRound = (band) => {
  const rounds = roundsFor(band);
  return rounds[g.roundIdx % rounds.length] || rounds[0];
};
const roundKey = (band, roundIdx) => (roundIdx === 0 ? band : `${band}:${roundIdx}`);
const setFor = (band) => currentRound(band).words;

function syncBand(band) {
  if (g.band === band) return;
  const rounds = roundsFor(band);
  const roundIdx = 0;
  const done = loadState()[roundKey(band, roundIdx)]?.done || [];
  const set = rounds[roundIdx].words;
  const next = set.findIndex(([w]) => !done.includes(w));
  g = { band, roundIdx, i: next < 0 ? 0 : next, placed: [], miss: null, missTile: "", won: next < 0 };
}

const gardenItems = (set, done, latest) =>
  set.map(([w, , pic]) => ({ key: w, label: `${pic} ${w}`, done: done.includes(w), latest: w === latest }));

function headHTML(ctx, I, info, rounds) {
  return html`<header class="ph-head">
    <a class="ph-back" href="${BASE}/early?grades=${info.picker || ctx.band}"
      >${icon("arrow-left")} ${I.T("My practice home", "Mi página de práctica")}</a
    >
    <p class="ph-kicker">
      ${I.T("Phonics", "Fonética")} · ${I.T(info.label || "", info.labelEs || "")}
    </p>
    <h1 id="phonicsTitle" tabindex="-1">${I.T("Sound Builder", "Construye con sonidos")}</h1>
    <p class="ph-lede">
      ${I.T(
        "Hear the word and its sounds. Tap the blocks in order to build it. Every word you build grows a plant.",
        "Escucha la palabra y sus sonidos. Toca las fichas en orden para formarla. Cada palabra que formas hace crecer una planta.",
      )}
    </p>
    ${segmentsHTML(
      rounds.map((r) => I.T(r.title[0], r.title[1])),
      g.roundIdx,
      { attr: "data-ph-round", label: I.S("Gardens", "Huertos") },
    )}
  </header>`;
}

function winHTML(ctx, I, head, set, done) {
  const band = ctx.band;
  return html`<article class="ph ph-builder" data-ph-won>
    ${head}
    <section class="ph-win" role="status">
      <div class="ph-win-art" aria-hidden="true">${plantSVG(2)}${plantSVG(2)}${plantSVG(2)}</div>
      <h2>${I.T("You grew the whole garden!", "¡Hiciste crecer todo el huerto!")}</h2>
      <p>${I.T(`You built all ${set.length} words.`, `Formaste las ${set.length} palabras.`)}</p>
      <div class="ph-win-actions">
        <button type="button" class="btn btn-primary early-big" data-ph-again>
          ${I.T("Plant a new garden", "Sembrar un huerto nuevo")}
        </button>
        <a class="btn early-big" href="${BASE}/early/swap?grades=${band}"
          >${I.T("Try Sound Swap", "Prueba Cambia el sonido")} ${icon("arrow-right")}</a
        >
        <a class="btn early-big" href="${BASE}/early/rhyme?grades=${band}"
          >${I.T("Rhyme & Rhythm Pond", "Estanque de rimas")} ${icon("arrow-right")}</a
        >
      </div>
    </section>
    ${gardenHTML(gardenItems(set, done, ""), I)}
  </article>`;
}

export function render(ctx, I) {
  syncBand(ctx.band);
  const rounds = roundsFor(ctx.band);
  const set = currentRound(ctx.band).words;
  const done = loadState()[roundKey(ctx.band, g.roundIdx)]?.done || [];
  const info = BAND_INFO[ctx.band] || {};
  const head = headHTML(ctx, I, info, rounds);
  const title = I.S("Sound Builder", "Construye con sonidos");
  if (g.won) return { title, html: winHTML(ctx, I, head, set, done) };

  const [word, sounds, pic] = set[g.i];
  const tiles = tilesFor(word, sounds);
  const byId = Object.fromEntries(tiles.map((t) => [t.id, t]));
  const complete = g.placed.length === sounds.length;
  return {
    title,
    html: html`<article class="ph ph-builder" data-phonics="${word}">
      ${head}
      <section class="ph-stage ${complete ? "is-complete" : ""}" aria-labelledby="phWordTitle">
        <h2 id="phWordTitle" class="visually-hidden">
          ${I.T(`Word ${g.i + 1} of ${set.length}`, `Palabra ${g.i + 1} de ${set.length}`)}
        </h2>
        <div class="ph-card">
          ${pictureHTML(pic, word, { reveal: complete })}
          <p class="ph-count">${I.T(`Word ${g.i + 1} of ${set.length}`, `Palabra ${g.i + 1} de ${set.length}`)}</p>
          <button type="button" class="btn btn-primary early-big ph-hear" data-ph-hear>
            ${icon("volume")}
            ${I.T("Hear the word", "Escuchar la palabra")}
          </button>
        </div>
        <div class="ph-work">
          <ol class="ph-slots" aria-label="${I.S("Sound boxes", "Cajas de sonidos")}">
            ${sounds.map((s, i) => {
              const tile = byId[g.placed[i]];
              const state = tile
                ? `is-filled ${i === g.placed.length - 1 ? "is-pop" : ""}`
                : i === g.placed.length
                  ? "is-next"
                  : "";
              return html`<li class="ph-slot ${state}">
                ${tile
                  ? html`<span class="early-ph-letter ph-letter is-${kindOf(tile.s)}">${tile.s}</span>`
                  : speakerHTML(
                      I.S(`Hear sound ${i + 1}`, `Escuchar el sonido ${i + 1}`),
                      `data-ph-sound="${i}"`,
                      "early-hear",
                    )}
                <span class="ph-slot-dot" aria-hidden="true"></span>
              </li>`;
            })}
          </ol>
          <div class="ph-rail" aria-hidden="true"><span></span></div>
          <div class="ph-tray" role="group" aria-label="${I.S("Sound blocks", "Fichas de sonidos")}">
            ${tiles.map((t) =>
              blockHTML(t.s, {
                attrs: `data-ph-tile="${t.id}"`,
                cls: `early-ph-tile ${g.missTile === t.id ? "is-miss" : ""} ${g.placed.includes(t.id) ? "is-used" : ""}`,
                disabled: g.placed.includes(t.id) || complete,
              }),
            )}
          </div>
          ${legendHTML(I)}
          ${g.miss != null
            ? html`<div class="ph-feedback is-again" role="status">
                <p>
                  ${I.T(
                    "Not that one. Listen to the sound for this box and try again.",
                    "Esa no. Escucha el sonido de esta caja y vuelve a intentarlo.",
                  )}
                </p>
              </div>`
            : ""}
          ${complete
            ? html`<div class="ph-feedback is-right" role="status">
                  <p>
                    <strong>${I.T(`You built ${word}!`, `¡Formaste ${word}!`)}</strong>
                    ${I.T("A new plant is growing.", "Está creciendo una planta nueva.")}
                  </p>
                </div>
                <p class="ph-actions">
                  <button type="button" class="btn early-big" data-ph-hear>
                    ${icon("volume")} ${I.T("Say it again", "Dilo otra vez")}
                  </button>
                  <button type="button" class="btn btn-primary early-big" data-ph-next>
                    ${I.T("Next word", "Siguiente palabra")} ${icon("arrow-right")}
                  </button>
                </p>`
            : ""}
        </div>
      </section>
      ${gardenHTML(gardenItems(set, done, complete ? word : ""), I)}
      <p class="ph-honest">
        ${I.T(
          "No timer and no points to lose. Tap a speaker any time to hear a sound again.",
          "Sin reloj y sin puntos que perder. Toca una bocina cuando quieras para escuchar un sonido otra vez.",
        )}
      </p>
    </article>`,
  };
}

const soundLine = (s) => (SOUNDS[s] ? SOUNDS[s][0] : s);
const sayWord = (word, sounds, prefs) =>
  speak([word, ...sounds.map(soundLine), word], {
    rate: prefs.rate || 0.8,
    persona: "guide",
  });

export function onClick(e, ctx, I) {
  const t = e.target;
  const set = setFor(ctx.band);
  const [word, sounds] = set[g.i] || [];
  const rKey = roundKey(ctx.band, g.roundIdx);

  const roundBtn = t.closest("[data-ph-round]");
  if (roundBtn) {
    const idx = Number(roundBtn.dataset.phRound) || 0;
    const nextKey = roundKey(ctx.band, idx);
    const done = loadState()[nextKey]?.done || [];
    const nextSet = roundsFor(ctx.band)[idx]?.words || set;
    const next = nextSet.findIndex(([w]) => !done.includes(w));
    g = { band: ctx.band, roundIdx: idx, i: next < 0 ? 0 : next, placed: [], miss: null, missTile: "", won: next < 0 };
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-ph-hear]")) {
    sayWord(word, sounds, ctx.prefs);
    return true;
  }
  const one = t.closest("[data-ph-sound]");
  if (one) {
    speak(soundLine(sounds[Number(one.dataset.phSound)]), { rate: ctx.prefs.rate || 0.8 });
    return true;
  }
  const tileEl = t.closest("[data-ph-tile]");
  if (tileEl) {
    const tile = tilesFor(word, sounds).find((x) => x.id === tileEl.dataset.phTile);
    const r = place(sounds, g.placed, tile);
    if (r.ok) {
      g.placed = r.placed;
      g.miss = null;
      g.missTile = "";
      if (g.placed.length === sounds.length) {
        const s = loadState();
        const done = new Set(s[rKey]?.done || []);
        done.add(word);
        saveState({ ...s, [rKey]: { done: [...done] } });
        speak(word, { rate: ctx.prefs.rate || 0.8 });
        announce(I.S(`You built ${word}!`, `¡Formaste ${word}!`));
      } else speak(soundLine(tile.s), { rate: ctx.prefs.rate || 0.8 });
    } else {
      g.miss = g.placed.length;
      g.missTile = tile.id;
      speak(soundLine(sounds[g.placed.length]), { rate: ctx.prefs.rate || 0.8 });
      announce(I.S("Not that one. Try again.", "Esa no. Inténtalo otra vez."));
    }
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-ph-next]")) {
    const done = loadState()[rKey]?.done || [];
    const next = set.findIndex(([w]) => !done.includes(w));
    if (next < 0) g.won = true;
    else g = { ...g, i: next, placed: [], miss: null, missTile: "" };
    ctx.rerender();
    if (!g.won) sayWord(set[g.i][0], set[g.i][1], ctx.prefs);
    return true;
  }
  if (t.closest("[data-ph-again]")) {
    const s = loadState();
    saveState({ ...s, [rKey]: { done: [] } });
    g = { ...g, i: 0, placed: [], miss: null, missTile: "", won: false };
    ctx.rerender();
    return true;
  }
  return false;
}

export function unmount() {
  stopSpeech();
  g.band = "";
}
