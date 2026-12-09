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
import { html, icon } from "../util.js";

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
            ${words.map((w) => html`<button type="button" class="fl-tile" data-fl-tile="${w}">${w}</button>`)}
          </div>`
        : ""
    }
  </div>`;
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
      <p class="fl-echo-target" aria-live="polite">
        ${m ? m.words.map((w) => html`<span class="fl-echo-word${w.hit ? " is-hit" : ""}">${w.shown}</span> `) : target}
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

/** Time Machine: slide through the student's own words across the mission. */
export function timeMachineHTML(I, frames, at = frames.length - 1) {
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
    <blockquote class="fl-tm-text" aria-live="polite" data-fl-time-text>“${f.text}”</blockquote>
  </div>`;
}

export const TIME_LABELS = FRAME_LABEL;
