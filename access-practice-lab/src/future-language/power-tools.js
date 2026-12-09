// Future Language Lab — interactive power tools that sit inside the existing five-step mission flow.
//   Word Tiles (Frame Forge): the mission's own sentence frame becomes blanks the student fills by tapping words or
//     typing. It is the easiest way in, so it is the default until a student chooses to write freely.
//   Voice Beam: speak instead of type (browser speech recognition through ../dictation-ui.js); words stay editable.
//   Word Scan: a three-word warm-up, match the meaning to the word. No timer, no score kept.
//   Echo Lab: hear a model sentence, say it back, and see which words came through.
//   Time Machine: after a mission, slide through first try, revision and new challenge.
// Pure helpers are exported for tools/future-language-power.test.mjs; nothing here scores a mission.

import { DICTATION_NOTE, canDictate } from "../stt.js";
import { dictating, dictationMode } from "../dictation-ui.js";
import { html, icon, raw } from "../util.js";
import { renderSimWorldSVG } from "./world-scenes.js";
import { simulateWorld } from "./world-sim.js";

const BLANK = /_{2,}/g;

/** Splits a frame like "Put it in the ___ so it can ___." into its fixed text parts (blanks sit between them). */
export function frameParts(frameText) {
  return String(frameText || "").split(BLANK);
}

export const blankCount = (frameText) => Math.max(0, frameParts(frameText).length - 1);

/** The sentence a student has built: fixed text plus each filled blank. Empty blanks drop out cleanly. */
export function fillFrame(frameText, values = []) {
  const parts = frameParts(frameText);
  let out = parts[0];
  for (let i = 1; i < parts.length; i++) out += `${String(values[i - 1] || "").trim()}${parts[i]}`;
  return out
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Puts a tapped word into a blank: fills an empty blank, otherwise adds the word to what is already there. */
export function dropWord(current, word) {
  const now = String(current || "").trim();
  return now ? `${now} ${word}` : String(word);
}

/** Word tiles for a mission: its vocabulary, in order, without repeats. */
export function tileWords(mission) {
  const seen = new Set();
  const out = [];
  for (const v of mission.vocabulary || []) {
    const w = String(v.word || "").trim();
    if (w && !seen.has(w.toLowerCase())) {
      seen.add(w.toLowerCase());
      out.push(w);
    }
  }
  return out;
}

// Academic connectors: words that join ideas (cause, order, contrast). Everything else is content vocabulary.
export const CONNECTORS = Object.freeze([
  "because", "so", "so that", "if", "then", "first", "next", "last", "finally", "however", "therefore",
  "although", "since", "but", "and", "or", "when", "after", "before", "while", "also", "as a result",
  "for example", "instead", "unless", "until", "consequently", "which", "that", "though", "yet",
]);

/** "connector" for linking words (because, first, however...), otherwise "content". */
export function tileRole(word) {
  const w = String(word || "").toLowerCase().trim().replace(/[.,!?;:]+$/, "");
  return CONNECTORS.includes(w) ? "connector" : "content";
}

const tokens = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean);

const QUOTED = /(?:^|[\s:(])["“‘']([^"”’]{8,}?)["”’'](?=[\s.,!?)]|$)/g;

/** Sentences worth saying aloud for a mission: quoted model cues, model answers, then vocabulary examples. Max 4. */
export function echoSentences(mission) {
  const found = [];
  for (const f of mission.rubric?.languageFeatures || []) {
    for (const m of String(f.modelCue?.en || "").matchAll(QUOTED)) found.push(m[1]);
  }
  for (const mod of mission.models || [])
    found.push(String(mod.text || "").split(/(?<=[.!?])\s/)[0]);
  for (const v of mission.vocabulary || []) found.push(v.example?.en || "");
  const seen = new Set();
  const out = [];
  for (const raw of found) {
    const s = raw.trim().replace(/^[^A-Za-z]+/, "");
    const n = tokens(s);
    // A quote mark inside means the cue quoted two fragments ("'because' or 'so that'"), not one sentence.
    if (n.length < 3 || n.length > 22 || s.includes("...") || s.includes("___") || /["“”‘’']\s|\s["“”‘’']/.test(s)) continue;
    const key = n.join(" ");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length === 4) break;
  }
  return out;
}

/** Which words of `target` came through in `said` (order-free, each spoken word counts once). */
export function echoMatch(target, said) {
  const pool = new Map();
  for (const w of tokens(said)) pool.set(w, (pool.get(w) || 0) + 1);
  const words = String(target || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((shown) => {
      const key = tokens(shown)[0] || "";
      const hit = Boolean(key) && (pool.get(key) || 0) > 0;
      if (hit) pool.set(key, pool.get(key) - 1);
      return { shown, hit };
    });
  const hits = words.filter((w) => w.hit).length;
  return {
    words,
    hits,
    total: words.length,
    pct: words.length ? Math.round((hits / words.length) * 100) : 0,
  };
}

/** Word Scan rounds: one per vocabulary word, each offering every mission word (rotated so the answer moves). */
export function scanRounds(mission) {
  const vocab = (mission.vocabulary || []).filter((v) => v.word && v.def?.en);
  if (vocab.length < 2) return [];
  const words = vocab.map((v) => v.word);
  return vocab.map((v, i) => {
    const shift = (i * 2 + 1) % words.length;
    return { word: v.word, def: v.def, choices: [...words.slice(shift), ...words.slice(0, shift)] };
  });
}

/** Time Machine frames from a finished mission's saved drafts: only the steps that really have words, in order. */
export function timelineFrames(draft = {}, transferText = "") {
  const frames = [
    ["first", draft.initialDraft],
    ["revised", draft.revisedDraft],
    ["transfer", transferText],
  ].filter(([, t]) => String(t || "").trim());
  return frames
    .filter(([, t], i) => i === 0 || String(t).trim() !== String(frames[i - 1][1]).trim())
    .map(([id, text]) => ({ id, text: String(text).trim() }));
}

// ── Markup ───────────────────────────────────────────────────────────────────────────

/** The speak-instead-of-type button, or nothing when this browser cannot recognize speech. */
export function voiceBtnHTML(I, id, { label } = {}) {
  if (!canDictate()) return "";
  const on = dictating(id);
  // The same disclosure the Speaking Studio shows: where recognition runs, said before and while it listens.
  const note = on ? DICTATION_NOTE[dictationMode()] || DICTATION_NOTE.standard : DICTATION_NOTE.standard;
  return html`<span class="fl-voice-wrap">
    <button type="button" class="fl-voice-btn${on ? " is-live" : ""}" data-fl-voice="${id}" aria-pressed="${on ? "true" : "false"}">
      <span class="fl-voice-orb" aria-hidden="true"></span>
      ${on ? I.T("Stop listening", "Dejar de escuchar") : label || I.T("Say it", "Dilo")}
    </button>
    <span class="fl-voice-note" role="status">${on ? I.T(...note) : I.T("Uses your browser's speech tool.", "Usa la herramienta de voz de tu navegador.")}</span>
  </span>`;
}

/** Word Tiles: the frame with fill-in blanks and the mission words to tap into them. */
export function forgeHTML(I, mission, values = []) {
  const frame = mission.scaffolds?.tier1?.en || "";
  const parts = frameParts(frame);
  const words = tileWords(mission);
  const filled = values.filter((v) => String(v || "").trim()).length;
  const total = parts.length - 1;
  return html`<div class="fl-forge" data-fl-forge>
    <p class="fl-forge-how">
      ${icon("bulb")}
      ${I.T("Tap a blank, then tap a word. You can also type in a blank.", "Toca un espacio y luego una palabra. También puedes escribir en el espacio.")}
      <span class="fl-forge-count" data-fl-forge-count
        >${I.T(`${filled} of ${total} filled`, `${filled} de ${total} completos`)}</span
      >
    </p>
    <p class="fl-forge-line">
      ${parts.map((p, i) =>
        i === 0
          ? html`<span>${p}</span>`
          : html`<input
                class="fl-forge-blank${String(values[i - 1] || "").trim() ? " is-filled" : ""}"
                type="text"
                data-fl-forge-blank="${i - 1}"
                value="${values[i - 1] || ""}"
                size="${Math.max(6, String(values[i - 1] || "").length + 2)}"
                autocomplete="off"
                aria-label="${I.S(`Blank ${i} of ${total}`, `Espacio ${i} de ${total}`)}"
              /><span>${p}</span>`,
      )}
    </p>
    ${
      words.length
        ? html`<div
            class="fl-forge-tiles"
            role="group"
            aria-label="${I.S("Word tiles", "Fichas de palabras")}"
          >
            ${words.map((w) => {
              const role = tileRole(w);
              return html`<button type="button" class="fl-tile" data-fl-tile="${w}" data-role="${role}" aria-describedby="flForgeDragHelp">
                <span class="fl-tile-dot" aria-hidden="true"></span>${w}<span class="visually-hidden"
                  >${role === "connector" ? I.S(", linking word", ", palabra de enlace") : I.S(", topic word", ", palabra del tema")}</span
                >
              </button>`;
            })}
          </div>
          ${
            words.some((w) => tileRole(w) === "connector") && words.some((w) => tileRole(w) === "content")
              ? html`<p class="fl-forge-legend" aria-hidden="true">
                  <span><span class="fl-tile-dot" style="background:#0d7a74"></span>${I.T("topic word", "palabra del tema")}</span>
                  <span><span class="fl-tile-dot" style="background:#f0b443"></span>${I.T("linking word", "palabra de enlace")}</span>
                </p>`
              : ""
          }
          <p class="visually-hidden" id="flForgeDragHelp">
            ${I.T("Drag a word onto a blank. Or press the left or right arrow to pick a blank, then Enter.", "Arrastra una palabra a un espacio. O usa las flechas para elegir un espacio y luego Enter.")}
          </p>
          <p class="visually-hidden" aria-live="polite" data-fl-forge-live></p>`
        : ""
    }
  </div>`;
}

const DRAG_THRESHOLD = 6; // px a pointer must travel before a press becomes a drag (a tap stays a click)
const MAGNET_RANGE = 90; // px from a blank's edge within which it pulls the dragged tile

/**
 * Drag a Word Tile onto a blank (Pointer Events), with keyboard parity: on a focused tile, ArrowLeft/ArrowRight
 * choose a target blank and Enter/Space drops the word there. A short press stays a normal click, so the view's
 * tap-to-fill keeps working; the click that follows a real drag is swallowed so the word is not added twice.
 * Delegated on `rootEl` (bind it to a container that survives re-renders). Returns an unbind function.
 * @param {Element} rootEl
 * @param {{ onDrop: (word: string, blankIndex: number, tileEl: Element, blankEl: Element) => void, I?: object }} opts
 */
export function bindTileDrag(rootEl, { onDrop, I } = {}) {
  if (!rootEl || typeof onDrop !== "function") return () => {};
  const say = (en, es) => (I?.S ? I.S(en, es) : en);
  const blanks = () => [...rootEl.querySelectorAll("[data-fl-forge-blank]")];
  const live = (msg) => {
    const el = rootEl.querySelector("[data-fl-forge-live]");
    if (el) el.textContent = msg;
  };
  const clear = (cls) => {
    for (const b of rootEl.querySelectorAll(`.${cls}`)) b.classList.remove(cls);
  };
  const land = (blank) => {
    blank.classList.remove("is-landed");
    void blank.getBoundingClientRect?.();
    blank.classList.add("is-landed");
  };
  let drag = null;
  let kbdTarget = -1;

  const nearest = (x, y) => {
    let best = null;
    let bestD = Number.POSITIVE_INFINITY;
    for (const b of blanks()) {
      const r = b.getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right);
      const dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = Math.hypot(dx, dy);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return bestD <= MAGNET_RANGE ? best : null;
  };
  const endDrag = (commit) => {
    if (!drag) return;
    const { tile, magnet, started, pointerId } = drag;
    try {
      tile.releasePointerCapture?.(pointerId);
    } catch {}
    tile.classList.remove("is-dragging");
    tile.style.transform = "";
    clear("is-magnet");
    if (started) {
      // The browser still fires a click on the tile after the drag: swallow exactly that one.
      const swallow = (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      rootEl.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => rootEl.removeEventListener("click", swallow, { capture: true }), 0);
      if (commit && magnet) {
        const idx = Number(magnet.dataset.flForgeBlank);
        onDrop(tile.dataset.flTile, idx, tile, magnet);
        land(magnet);
        live(say(`Dropped “${tile.dataset.flTile}” into blank ${idx + 1}.`, `Se puso “${tile.dataset.flTile}” en el espacio ${idx + 1}.`));
      }
    }
    drag = null;
  };
  const onDown = (e) => {
    const tile = e.target.closest?.("[data-fl-tile]");
    if (!tile || !rootEl.contains(tile) || (e.button ?? 0) !== 0) return;
    drag = { tile, x0: e.clientX, y0: e.clientY, started: false, magnet: null, pointerId: e.pointerId };
  };
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.started) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      drag.started = true;
      drag.tile.classList.add("is-dragging");
      try {
        drag.tile.setPointerCapture?.(drag.pointerId);
      } catch {}
    }
    e.preventDefault();
    drag.tile.style.transform = `translate(${dx}px, ${dy}px)`;
    const m = nearest(e.clientX, e.clientY);
    if (m !== drag.magnet) {
      drag.magnet?.classList.remove("is-magnet");
      m?.classList.add("is-magnet");
      drag.magnet = m;
    }
  };
  const onUp = (e) => {
    if (drag && e.pointerId === drag.pointerId) endDrag(true);
  };
  const onCancel = (e) => {
    if (drag && e.pointerId === drag.pointerId) endDrag(false);
  };
  const onKey = (e) => {
    const tile = e.target.closest?.("[data-fl-tile]");
    if (!tile || !rootEl.contains(tile)) return;
    const list = blanks();
    if (!list.length) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      kbdTarget = kbdTarget < 0 ? (step > 0 ? 0 : list.length - 1) : (kbdTarget + step + list.length) % list.length;
      clear("is-target");
      list[kbdTarget].classList.add("is-target");
      tile.classList.add("is-kbd-armed");
      live(say(`Target: blank ${kbdTarget + 1} of ${list.length}. Press Enter to drop “${tile.dataset.flTile}”.`, `Destino: espacio ${kbdTarget + 1} de ${list.length}. Presiona Enter para poner “${tile.dataset.flTile}”.`));
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && kbdTarget >= 0 && kbdTarget < list.length) {
      e.preventDefault();
      if (e.type === "keyup") return;
      const blank = list[kbdTarget];
      onDrop(tile.dataset.flTile, kbdTarget, tile, blank);
      land(blank);
      live(say(`Dropped “${tile.dataset.flTile}” into blank ${kbdTarget + 1}.`, `Se puso “${tile.dataset.flTile}” en el espacio ${kbdTarget + 1}.`));
    }
  };
  const onKeyUp = (e) => {
    // Space activates a button on keyup: stop that click when the key was used for a keyboard drop.
    if (e.key === " " && kbdTarget >= 0 && e.target.closest?.("[data-fl-tile]")) e.preventDefault();
  };
  const onFocusOut = (e) => {
    if (e.relatedTarget?.closest?.("[data-fl-tile]")) return;
    kbdTarget = -1;
    clear("is-target");
    clear("is-kbd-armed");
  };
  rootEl.addEventListener("pointerdown", onDown);
  rootEl.addEventListener("pointermove", onMove);
  rootEl.addEventListener("pointerup", onUp);
  rootEl.addEventListener("pointercancel", onCancel);
  rootEl.addEventListener("keydown", onKey);
  rootEl.addEventListener("keyup", onKeyUp);
  rootEl.addEventListener("focusout", onFocusOut);
  return () => {
    endDrag(false);
    rootEl.removeEventListener("pointerdown", onDown);
    rootEl.removeEventListener("pointermove", onMove);
    rootEl.removeEventListener("pointerup", onUp);
    rootEl.removeEventListener("pointercancel", onCancel);
    rootEl.removeEventListener("keydown", onKey);
    rootEl.removeEventListener("keyup", onKeyUp);
    rootEl.removeEventListener("focusout", onFocusOut);
  };
}

/** Word Scan warm-up. `scan` = { round, wrong, done } held by the view. */
export function scanHTML(I, mission, scan = {}) {
  const rounds = scanRounds(mission);
  if (!rounds.length) return "";
  const round = Math.min(scan.round || 0, rounds.length);
  const finished = round >= rounds.length;
  const r = rounds[round];
  const wrongDef = scan.wrong
    ? (mission.vocabulary.find((v) => v.word === scan.wrong)?.def ?? null)
    : null;
  return html`<details class="fl-scan" ${scan.open ? "open" : ""} data-fl-scan>
    <summary>
      ${icon("sparkle")} ${I.T("Warm-up: Word Scan", "Calentamiento: Escáner de palabras")}
      <span class="fl-scan-pips" aria-hidden="true"
        >${rounds.map((_, i) => html`<span class="fl-scan-pip${i < round ? " is-on" : ""}"></span>`)}</span
      >
    </summary>
    <div class="fl-scan-body" aria-live="polite">
      ${
        finished
          ? html`<p class="fl-scan-done">
              ${icon("medal")}
              ${I.T(`All ${rounds.length} words scanned. Use them in your idea!`, `¡Escaneaste las ${rounds.length} palabras! Úsalas en tu idea.`)}
              <button type="button" class="fl-mini-btn" data-fl-scan-restart>
                ${I.T("Again", "Otra vez")}
              </button>
            </p>`
          : html`<p class="fl-scan-q">
                <span
                  >${I.T(`Word ${round + 1} of ${rounds.length}. Which word means:`, `Palabra ${round + 1} de ${rounds.length}. ¿Qué palabra significa:`)}</span
                >
                <strong>“${I.T(r.def.en, r.def.es)}”</strong>
                <button type="button" class="fl-mini-btn" data-fl-speak="${r.def.en}">
                  ${icon("volume")}<span class="visually-hidden">${I.S("Listen", "Escuchar")}</span>
                </button>
              </p>
              <div class="fl-scan-choices">
                ${r.choices.map((w) => html`<button type="button" class="fl-scan-choice${scan.wrong === w ? " is-wrong" : ""}" data-fl-scan-pick="${w}">${w}</button>`)}
              </div>
              ${wrongDef ? html`<p class="fl-scan-hint">${I.T(`Not this one. “${scan.wrong}” means: ${wrongDef.en} Try another word.`, `Esta no. “${scan.wrong}” significa: ${wrongDef.es} Prueba otra palabra.`)}</p>` : ""}`
      }
    </div>
  </details>`;
}

/** Echo Lab: say a model sentence back. `echo` = { idx, said, open } held by the view. */
export function echoHTML(I, mission, echo = {}) {
  const list = echoSentences(mission);
  if (!list.length) return "";
  const idx = (echo.idx || 0) % list.length;
  const target = list[idx];
  const m = echo.said ? echoMatch(target, echo.said) : null;
  return html`<details class="fl-echo" ${echo.open ? "open" : ""} data-fl-echo>
    <summary>
      ${icon("speaking")}
      ${I.T("Echo Lab: say a strong sentence out loud", "Laboratorio de eco: di una oración fuerte en voz alta")}
    </summary>
    <div class="fl-echo-body">
      <p class="fl-echo-steps">
        ${I.T("1. Listen. 2. Say it back. 3. See which words came through.", "1. Escucha. 2. Repítela. 3. Mira qué palabras se oyeron.")}
      </p>
      <p class="fl-echo-target${m ? " fl-echo-cascade" : ""}" aria-live="polite">
        ${(m ? m.words : String(target).split(/\s+/).filter(Boolean).map((shown) => ({ shown, hit: null }))).map((w, i) => {
          const missed = w.hit === false;
          const bare = String(w.shown).replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "");
          return html`<span class="fl-echo-word${w.hit ? " is-hit" : missed ? " is-miss" : ""}" style="--i:${i}"
              >${w.shown}${w.hit ? html`<span class="visually-hidden">${I.S(" (heard)", " (se oyó)")}</span>` : ""}${
                missed && bare
                  ? html`<button type="button" class="fl-echo-say" data-fl-speak="${bare}" aria-label="${I.S(`Hear “${bare}”`, `Oír “${bare}”`)}">${icon("volume")}</button>`
                  : ""
              }</span
            > `;
        })}
      </p>
      <div class="fl-action-row">
        <button type="button" class="fl-mini-btn" data-fl-speak="${target}">
          ${icon("volume")} ${I.T("Listen", "Escuchar")}
        </button>
        ${voiceBtnHTML(I, "fl-echo", { label: I.T("Say it back", "Repítela") })}
        ${list.length > 1 ? html`<button type="button" class="fl-mini-btn" data-fl-echo-next>${I.T("Another sentence", "Otra oración")}</button>` : ""}
      </div>
      ${
        m
          ? html`<p class="fl-echo-result" role="status">
              ${
                m.hits === m.total
                  ? I.T(
                      `Every word came through. Clear speaking!`,
                      `Se oyeron todas las palabras. ¡Hablas claro!`,
                    )
                  : I.T(
                      `${m.hits} of ${m.total} words came through. Listen again for the dim words, then try once more.`,
                      `Se oyeron ${m.hits} de ${m.total} palabras. Escucha otra vez las palabras tenues y vuelve a intentar.`,
                    )
              }
            </p>`
          : canDictate()
            ? ""
            : html`<p class="fl-echo-result">
                ${I.T("Say it aloud to a partner or to yourself. Listen again and compare.", "Dila en voz alta a un compañero o a ti. Escucha otra vez y compara.")}
              </p>`
      }
    </div>
  </details>`;
}

const FRAME_LABEL = {
  first: ["First try", "Primer intento"],
  revised: ["Made stronger", "Mejorado"],
  transfer: ["New challenge", "Nuevo reto"],
};

/** Marks the words of `text` that were not in `previous` (each earlier word cancels one later copy). */
export function diffWords(previous, text) {
  const pool = new Map();
  for (const w of tokens(previous)) pool.set(w, (pool.get(w) || 0) + 1);
  return String(text || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((shown) => {
      const key = tokens(shown)[0] || "";
      const had = key && (pool.get(key) || 0) > 0;
      if (had) pool.set(key, pool.get(key) - 1);
      return { shown, added: Boolean(key) && !had };
    });
}

// A plant that grows with each version of the student's words (used when the mission has no world model).
function growthThumbSVG(step, total, transfer) {
  const h = 18 + Math.round((step / Math.max(1, total - 1)) * 46);
  const leaves = Array.from({ length: step + 1 }, (_, k) => {
    const y = 96 - 14 - k * 14;
    const side = k % 2 ? 1 : -1;
    return `<ellipse cx="${110 + side * 12}" cy="${y}" rx="12" ry="6" fill="#2fa36c" stroke="#15324a" stroke-width="1.5" transform="rotate(${side * -25} ${110 + side * 12} ${y})"/>`;
  }).join("");
  return `<svg viewBox="0 0 220 120" aria-hidden="true" focusable="false"><rect width="220" height="120" fill="#e3f2ee"/>
    <circle cx="186" cy="28" r="14" fill="#f0b443"/><rect y="96" width="220" height="24" fill="#d9c7a7"/>
    <path d="M110 96 v-${h}" stroke="#2a7f56" stroke-width="4" stroke-linecap="round"/>${leaves}
    ${transfer ? `<path d="M110 ${88 - h} l4 9 h10 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 h10 z" fill="#f0b443" stroke="#15324a" stroke-width="1.5"/>` : ""}
    <path d="M92 96 h36 l-5 18 h-26 z" fill="#c85a38" stroke="#15324a" stroke-width="1.5"/></svg>`;
}

function thumbFor(I, frames, i, mission, choice) {
  const f = frames[i];
  if (mission?.interaction && f.id !== "transfer") {
    try {
      const sim = simulateWorld(mission, f.text, { choice });
      return renderSimWorldSVG(mission, sim, { pick: I.S, statusText: "" });
    } catch {
      // Fall through to the growth picture.
    }
  }
  return raw(growthThumbSVG(i, frames.length, f.id === "transfer"));
}

/**
 * The part of the Time Machine that changes with the slider: a small picture of that moment and the student's
 * words with the words added since the previous version marked. Swap `[data-fl-tm-frame]` with this on input.
 */
export function timeMachineFrameHTML(I, frames, at, { mission = null, choice = "" } = {}) {
  if (!frames.length) return "";
  const i = Math.max(0, Math.min(at, frames.length - 1));
  const f = frames[i];
  const words = i > 0 ? diffWords(frames[i - 1].text, f.text) : diffWords("", f.text).map((w) => ({ ...w, added: false }));
  const added = words.filter((w) => w.added).length;
  return html`<div class="fl-tm-frame" data-fl-tm-frame>
    <div class="fl-tm-thumb" aria-hidden="true">${thumbFor(I, frames, i, mission, choice)}</div>
    <div>
      <blockquote class="fl-tm-text" aria-live="polite" data-fl-time-text>
        “${words.map((w, n) => html`${n ? " " : ""}${w.added ? html`<mark>${w.shown}</mark>` : w.shown}`)}”
      </blockquote>
      ${
        i > 0
          ? html`<p class="fl-tm-diffnote">
              ${added ? I.T(`${added} new ${added === 1 ? "word" : "words"} since ${FRAME_LABEL[frames[i - 1].id][0].toLowerCase()} (highlighted).`, `${added} ${added === 1 ? "palabra nueva" : "palabras nuevas"} desde ${FRAME_LABEL[frames[i - 1].id][1].toLowerCase()} (resaltadas).`) : I.T("Same words, used again.", "Las mismas palabras, usadas otra vez.")}
            </p>`
          : ""
      }
    </div>
  </div>`;
}

/** Time Machine: slide through the student's own words across the mission. */
export function timeMachineHTML(I, frames, at = frames.length - 1, { mission = null, choice = "" } = {}) {
  if (frames.length < 2) return "";
  const i = Math.max(0, Math.min(at, frames.length - 1));
  const f = frames[i];
  return html`<div class="fl-timemachine" data-fl-timemachine>
    <label class="fl-tm-label" for="flTimeSlider"
      >${icon("growth")}
      ${I.T("Time Machine: slide to see how your words grew", "Máquina del tiempo: desliza para ver cómo crecieron tus palabras")}</label
    >
    <input
      id="flTimeSlider"
      type="range"
      min="0"
      max="${frames.length - 1}"
      step="1"
      value="${i}"
      data-fl-time
      aria-valuetext="${I.S(FRAME_LABEL[f.id][0], FRAME_LABEL[f.id][1])}"
    />
    <ol class="fl-tm-ticks" aria-hidden="true">
      ${frames.map((fr, n) => html`<li class="${n === i ? "is-on" : ""}">${I.T(...FRAME_LABEL[fr.id])}</li>`)}
    </ol>
    ${timeMachineFrameHTML(I, frames, i, { mission, choice })}
  </div>`;
}

export const TIME_LABELS = FRAME_LABEL;
