// Sound Swap (/early/swap): change one sound to make a new word (hat -> cat -> cap -> map -> mop).
// The child hears the new word, taps the sound that has to change, then picks the block that makes it. This is
// phoneme manipulation, the step after building a word. No timer, no points lost: a wrong block goes back and the
// two words are said again so the child can hear what differs.
import { BAND_INFO } from "../bands.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { BASE, announce, html, icon, safeJson, storage } from "../util.js";
import { SOUNDS } from "./phonics.js";
import { blockHTML, kindOf, legendHTML, pictureHTML, segmentsHTML, speakerHTML, stepsHTML } from "./ph-ui.js";
import { SWAP_CHAINS, changedIndex, swapChoices } from "./swap-content.js";

const KEY = "accessPracticeLab:v1:early-swap";
const loadDone = () => safeJson(storage.get(KEY), {}) || {};
const saveDone = (id, n) => storage.set(KEY, JSON.stringify({ ...loadDone(), [id]: n }));

const chainsFor = (band) => SWAP_CHAINS.filter((c) => c.bands.includes(band));
const soundLine = (g) => SOUNDS[g]?.[0] || g;
const sayUnits = (word, rate) => speak([word.word, ...word.units.map(soundLine), word.word], { rate });

let s = { band: "", chain: 0, step: 0, pick: null, solved: false, miss: "", missTile: "" };

function open(band, chain, step) {
  const list = chainsFor(band);
  const c = list[chain] || list[0];
  const done = loadDone()[c.id] || 0;
  s = { band, chain, step: step ?? Math.min(done, c.words.length - 1), pick: null, solved: false, miss: "", missTile: "" };
  if (step == null && done >= c.words.length - 1) s.step = 0;
}
const current = () => {
  const c = chainsFor(s.band)[s.chain] || chainsFor(s.band)[0];
  return { c, from: c.words[s.step], to: c.words[s.step + 1] };
};

function headHTML(ctx, I, list) {
  const info = BAND_INFO[ctx.band] || {};
  return html`<header class="ph-head">
    <a class="ph-back" href="${BASE}/early?grades=${info.picker || ctx.band}"
      >${icon("arrow-left")} ${I.T("My practice home", "Mi página de práctica")}</a
    >
    <p class="ph-kicker">${I.T("Phonics", "Fonética")} · ${I.T(info.label || "", info.labelEs || "")}</p>
    <h1 id="swapTitle" tabindex="-1">${I.T("Sound Swap", "Cambia el sonido")}</h1>
    <p class="ph-lede">
      ${I.T(
        "Change one sound to make a new word. Hear the new word, tap the sound that has to change, then pick the block that fits.",
        "Cambia un sonido para formar una palabra nueva. Escucha la palabra nueva, toca el sonido que cambia y elige la ficha que encaja.",
      )}
    </p>
    ${segmentsHTML(
      list.map((c) => I.T(c.title[0], c.title[1])),
      s.chain,
      { attr: "data-sw-chain", label: I.S("Word chains", "Cadenas de palabras") },
    )}
  </header>`;
}

function ladderHTML(c, I, ctx) {
  return html`<section class="ph-win" role="status">
    <h2>${I.T("You swapped your way to the end!", "¡Cambiaste sonidos hasta el final!")}</h2>
    <ol class="ph-ladder" aria-label="${I.S("The word chain", "La cadena de palabras")}">
      ${c.words.map((w) => html`<li><span class="ph-ladder-pic" aria-hidden="true">${w.pic}</span><strong>${w.word}</strong></li>`)}
    </ol>
    <p>${I.T(`${c.words.length - 1} swaps, one sound each time.`, `${c.words.length - 1} cambios, un sonido cada vez.`)}</p>
    <div class="ph-win-actions">
      <button type="button" class="btn early-big" data-sw-again>${I.T("Swap this chain again", "Repetir esta cadena")}</button>
      <a class="btn btn-primary early-big" href="${BASE}/early/phonics?grades=${ctx.band}"
        >${I.T("Build words in Sound Builder", "Forma palabras en Construye con sonidos")} ${icon("arrow-right")}</a
      >
    </div>
  </section>`;
}

export function render(ctx, I) {
  if (s.band !== ctx.band) open(ctx.band, 0);
  const list = chainsFor(ctx.band);
  const head = headHTML(ctx, I, list);
  const title = I.S("Sound Swap", "Cambia el sonido");
  const { c, from, to } = current();
  const done = loadDone()[c.id] || 0;
  if (!to) return { title, html: html`<article class="ph ph-swap">${head}${ladderHTML(c, I, ctx)}</article>` };

  const at = changedIndex(from, to);
  const shown = s.solved ? to : from;
  const flags = c.words.slice(1).map((_, i) => i < done || (s.solved && i === s.step));
  const choices = s.pick != null ? swapChoices(from, at, to) : [];
  return {
    title,
    html: html`<article class="ph ph-swap" data-swap="${from.word}">
      ${head}
      <p class="ph-level-note">${I.T(`Chain: ${c.focus[0]}.`, `Cadena: ${c.focus[1]}.`)}</p>
      ${stepsHTML(c.words.length - 1, s.step, flags, I, "data-sw-step")}
      <section class="ph-stage ${s.solved ? "is-complete" : ""}" aria-labelledby="swapPrompt">
        <div class="ph-card">
          ${pictureHTML(to.pic, to.word, { reveal: s.solved })}
          <p class="ph-count">${I.T("Make this word", "Forma esta palabra")}</p>
          <button type="button" class="btn btn-primary early-big ph-hear" data-sw-hear>
            ${icon("volume")} ${I.T("Hear the new word", "Escuchar la palabra nueva")}
          </button>
        </div>
        <div class="ph-work">
          <h2 id="swapPrompt" class="ph-prompt">
            ${s.solved
              ? I.T(`${from.word} became ${to.word}!`, `¡${from.word} se convirtió en ${to.word}!`)
              : s.pick == null
                ? I.T(`Change ${from.word} into the picture. Which sound changes?`, `Cambia ${from.word} a la imagen. ¿Qué sonido cambia?`)
                : I.T("Which block makes the new word?", "¿Qué ficha forma la palabra nueva?")}
          </h2>
          <ol class="ph-slots" aria-label="${I.S("Sound boxes", "Cajas de sonidos")}">
            ${shown.units.map((g, i) => {
              const empty = s.pick === i && !s.solved;
              const state = empty ? "is-next" : `is-filled ${s.solved && i === at ? "is-pop" : ""}`;
              let inner;
              if (empty) inner = speakerHTML(I.S("Hear the new word", "Escuchar la palabra nueva"), "data-sw-hear");
              else if (s.pick == null && !s.solved)
                inner = blockHTML(g, { attrs: `data-sw-box="${i}" aria-label="${I.S(`Change sound ${i + 1}: ${g}`, `Cambiar el sonido ${i + 1}: ${g}`)}"`, cls: "ph-box" });
              else inner = html`<span class="ph-letter is-${kindOf(g)}">${g}</span>`;
              return html`<li class="ph-slot ${state}">${inner}<span class="ph-slot-dot" aria-hidden="true"></span></li>`;
            })}
          </ol>
          <div class="ph-rail" aria-hidden="true"><span></span></div>
          ${s.pick != null && !s.solved
            ? html`<div class="ph-tray" role="group" aria-label="${I.S("Sound blocks", "Fichas de sonidos")}">
                ${choices.map((t) => blockHTML(t.g, { attrs: `data-sw-tile="${t.g}"`, cls: s.missTile === t.g ? "is-miss" : "" }))}
              </div>
              ${legendHTML(I)}`
            : ""}
          ${s.miss
            ? html`<div class="ph-feedback is-again" role="status"><p>${s.miss}</p></div>`
            : ""}
          ${s.solved
            ? html`<div class="ph-feedback is-right" role="status">
                  <p><strong>${I.T(`You made ${to.word}!`, `¡Formaste ${to.word}!`)}</strong> ${I.T("Only one sound changed.", "Solo cambió un sonido.")}</p>
                </div>
                <p class="ph-actions">
                  <button type="button" class="btn early-big" data-sw-hear>${icon("volume")} ${I.T("Say it again", "Dilo otra vez")}</button>
                  <button type="button" class="btn btn-primary early-big" data-sw-next>
                    ${s.step + 2 >= c.words.length ? I.T("Finish the chain", "Terminar la cadena") : I.T("Next swap", "Siguiente cambio")} ${icon("arrow-right")}
                  </button>
                </p>`
            : ""}
        </div>
      </section>
      <p class="ph-honest">
        ${I.T("No timer and no points to lose. Tap a speaker any time to hear the new word again.", "Sin reloj y sin puntos que perder. Toca una bocina cuando quieras para escuchar la palabra nueva otra vez.")}
      </p>
    </article>`,
  };
}

export function onClick(e, ctx, I) {
  const t = e.target;
  const chain = t.closest("[data-sw-chain]");
  if (chain) {
    open(ctx.band, Number(chain.dataset.swChain) || 0);
    ctx.rerender();
    return true;
  }
  const stepBtn = t.closest("[data-sw-step]");
  if (stepBtn) {
    open(ctx.band, s.chain, Number(stepBtn.dataset.swStep) || 0);
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-sw-again]")) {
    saveDone(current().c.id, 0);
    open(ctx.band, s.chain, 0);
    ctx.rerender();
    return true;
  }
  const { c, from, to } = current();
  if (!to) return false;
  const rate = ctx.prefs.rate || 0.8;
  if (t.closest("[data-sw-hear]")) {
    stopSpeech();
    sayUnits(s.solved ? to : to, rate);
    return true;
  }
  const at = changedIndex(from, to);
  const box = t.closest("[data-sw-box]");
  if (box) {
    const i = Number(box.dataset.swBox);
    if (i === at) {
      s = { ...s, pick: i, miss: "", missTile: "" };
      speak(to.word, { rate });
    } else {
      s.miss = I.S(
        `Say both words: ${from.word}, ${to.word}. Listen for the sound that is different.`,
        `Di las dos palabras: ${from.word}, ${to.word}. Escucha el sonido que es diferente.`,
      );
      speak([from.word, to.word], { rate });
    }
    ctx.rerender();
    return true;
  }
  const tile = t.closest("[data-sw-tile]");
  if (tile && s.pick != null && !s.solved) {
    const g = tile.dataset.swTile;
    if (g === to.units[at]) {
      s = { ...s, solved: true, miss: "", missTile: "" };
      saveDone(c.id, Math.max(loadDone()[c.id] || 0, s.step + 1));
      announce(I.S(`You made ${to.word}!`, `¡Formaste ${to.word}!`));
      speak(to.word, { rate });
    } else {
      s.missTile = g;
      s.miss = I.S("Not that one. Listen to the new word and try another block.", "Esa no. Escucha la palabra nueva y prueba otra ficha.");
      speak(to.word, { rate });
    }
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-sw-next]")) {
    s = { ...s, step: s.step + 1, pick: null, solved: false, miss: "", missTile: "" };
    ctx.rerender();
    return true;
  }
  return false;
}

export function unmount() {
  stopSpeech();
  s.band = "";
}
