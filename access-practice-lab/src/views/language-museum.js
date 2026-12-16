// Language Museum — five K–8 exhibits, integrated natively into the ACCESS Practice Lab.
// Content is ported from the Language Page AI Studio export (see lang/language-studio-data.js).
// All interaction is client-side. Listening uses Speech Synthesis with a graceful text fallback;
// there is no microphone capture here (the Speaking Studio owns recording), so every oral task ends
// in a typed self-check. Progress is stored under the lab's own prefix so site Save/Resume carries it.
import { labBarHTML, labHref, onBarClick } from "../future-language/lab-bar.js";
import { i18nFor } from "../i18n.js";
import {
  PREFIXES,
  ROOTS,
  SUFFIXES,
  MORPHOLOGY_DICTIONARY,
  FLASHLIGHT_HOTSPOTS,
  HARBOR_CLUES,
  GREENHOUSE_PUZZLES,
  SOUND_SIGNAL_TRACKS,
} from "../lang/language-studio-data.js";
import { studioArtHTML } from "../lang/studio-art.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { BASE, announce, ensureStylesheet, html, icon, storage } from "../util.js";

const IMG = `${BASE}/pictures/language-studio`;
const KEY = "accessPracticeLab:v1:language-studio:museum";
const LABS = [
  { id: "flashlight", icon: "reading", title: "Light & Motion Flashlight Tour", blurb: "Reveal words in a twilight harbor painting and craft a vivid sentence." },
  { id: "harbor", icon: "detective", title: "Harbor Clues", blurb: "Read evidence at five stations, then answer an inference question." },
  { id: "greenhouse", icon: "writing", title: "Syntax Conservatory", blurb: "Assemble sentence parts into one clear, complete sentence." },
  { id: "sound", icon: "listening", title: "Sound Signal Studio", blurb: "Listen to a curator's note, answer a question, then say it back." },
  { id: "wordmachine", icon: "words", title: "Academic Word Machine", blurb: "Build words from prefixes, roots and suffixes — and meet cognates." },
];
const BANDS = ["K–1", "2–3", "4–5", "6–8"];
const BAND_OF = { K: "K–1", 1: "K–1", "2-3": "2–3", "3-5": "4–5", "6-8": "6–8" };

let S = { lab: "flashlight", band: "4–5", visited: [], harbor: {}, sound: {}, morph: { prefix: "none", root: "none", suffix: "none" } };
let shown = false;

function load() {
  try {
    const saved = JSON.parse(storage.get(KEY) || "null");
    if (saved && typeof saved === "object") S = { ...S, ...saved, morph: { ...S.morph, ...(saved.morph || {}) } };
  } catch { /* keep defaults */ }
}
function save() {
  try { storage.set(KEY, JSON.stringify(S)); } catch { /* volatile */ }
}

function bandChips(ctx) {
  return html`<div class="lsx-bands no-print" role="group" aria-label="Grade band">
    ${BANDS.map(
      (b) => html`<button type="button" class="lsx-chip${S.band === b ? " is-on" : ""}" data-lsx-band="${b}"
        aria-pressed="${S.band === b ? "true" : "false"}">Grades ${b}</button>`,
    )}
  </div>`;
}

function labNav() {
  return html`<nav class="lsx-labs" aria-label="Museum exhibits">
    ${LABS.map(
      (l) => html`<button type="button" class="lsx-lab${S.lab === l.id ? " is-on" : ""}" data-lsx-lab="${l.id}"
        aria-pressed="${S.lab === l.id ? "true" : "false"}"><span class="lsx-lab-ico">${icon(l.icon)}</span><strong>${l.title}</strong></button>`,
    )}
  </nav>`;
}

function frameBlock(label, text, cls = "") {
  return html`<div class="lsx-frame ${cls}"><p class="lsx-frame-label">${label}</p><p class="lsx-frame-text">${text}</p></div>`;
}

function cognatesRow(c = {}) {
  const parts = [["Spanish", c.es], ["French", c.fr], ["Arabic", c.ar]].filter(([, v]) => v);
  if (!parts.length) return "";
  return html`<dl class="lsx-cognates">${parts.map(([l, v]) => html`<div><dt>${l}</dt><dd dir="${l === "Arabic" ? "rtl" : "ltr"}" lang="${l === "Spanish" ? "es" : l === "French" ? "fr" : l === "Arabic" ? "ar" : "en"}">${v}</dd></div>`)}</dl>`;
}

/* ── 1. Flashlight Tour ─────────────────────────────────────────────────────── */
function flashlight() {
  const active = S.visited.length ? S.visited[S.visited.length - 1] : null;
  const spot = FLASHLIGHT_HOTSPOTS.find((h) => h.id === active) || null;
  return html`
    <p class="lsx-lead">Move the flashlight over the painting. Tap each glowing point to learn a word. Open all five to finish.</p>
    <div class="lsx-tour">
      <div class="lsx-canvas">
        <img src="${IMG}/museum_light_motion_1797162200347.jpg" width="1376" height="768" alt="Luminist painting of a harbor at golden dusk with a lighthouse beam, sailboats, pier lanterns and seabirds" />
        ${FLASHLIGHT_HOTSPOTS.map(
          (h) => html`<button type="button" class="lsx-hotspot${S.visited.includes(h.id) ? " is-seen" : ""}${active === h.id ? " is-active" : ""}"
            style="left:${h.x}%;top:${h.y}%" data-lsx-spot="${h.id}" aria-label="${h.label}" aria-pressed="${active === h.id ? "true" : "false"}"><span></span></button>`,
        )}
      </div>
      ${spot
        ? html`<article class="lsx-focus" aria-live="polite">
            <p class="lsx-eyebrow">${icon("star")} ${spot.label}</p>
            <h3 class="lsx-word">${spot.word} <span class="lsx-pos">${spot.partOfSpeech}</span></h3>
            <p>${spot.definition}</p>
            ${cognatesRow(spot.cognates)}
            <p class="lsx-prompt"><strong>Look closely:</strong> ${spot.observationPrompt}</p>
            ${frameBlock("Sentence frame", spot.sentenceFrame)}
            ${frameBlock("Mentor example", spot.mentorExample, "is-mentor")}
            <div class="lsx-meta"><span>${S.visited.length} of ${FLASHLIGHT_HOTSPOTS.length} points found</span></div>
          </article>`
        : html`<aside class="lsx-hint">${icon("info")} <p>Tap a glowing point on the painting. You will see a word and a sentence starter.</p></aside>`}
    </div>
    ${S.visited.length === FLASHLIGHT_HOTSPOTS.length
      ? html`<p class="lsx-done">${icon("check")} You finished! Pick a word you found. Write your own sentence with it in your notebook.</p>`
      : ""}`;
}

/* ── 2. Harbor Clues ────────────────────────────────────────────────────────── */
function harbor() {
  const state = S.harbor;
  return html`
    <p class="lsx-lead">There are five clues here. Read each one. Then answer the question.</p>
    <div class="lsx-harbor">
      <div class="lsx-canvas">
        <img src="${IMG}/museum_harbor_clues_1797162201349.jpg" width="1200" height="896" alt="Watercolor harbor research station with numbered crates, a weather vane, a tidepool, a research vessel and an approaching ferry" />
        ${HARBOR_CLUES.map(
          (c) => html`<button type="button" class="lsx-hotspot is-clue${state[c.id]?.correct ? " is-seen" : ""}" style="left:${c.x}%;top:${c.y}%"
            data-lsx-clue="${c.id}" aria-label="${c.title}"><span></span></button>`,
        )}
      </div>
      <div class="lsx-clue-list">
        ${HARBOR_CLUES.map((c, i) => {
          const st = state[c.id] || {};
          const open = st.open;
          return html`<article class="lsx-clue">
            <button type="button" class="lsx-clue-head" data-lsx-clue="${c.id}" aria-expanded="${open ? "true" : "false"}">
              <span class="lsx-num">${i + 1}</span><strong>${c.title}</strong>
              <span class="lsx-state">${st.correct ? icon("check") + " Solved" : open ? "Open" : "Read"}</span>
            </button>
            ${open
              ? html`<div class="lsx-clue-body">
                  <p><strong>Evidence:</strong> ${c.evidenceNote}</p>
                  <blockquote>${c.fieldLogQuote}</blockquote>
                  <p class="lsx-q">${c.question}</p>
                  <div class="lsx-opts" role="group" aria-label="${c.title}">
                    ${c.options.map((o) => {
                      const picked = st.pick === o.id;
                      const cls = picked ? (o.isCorrect ? " is-right" : " is-wrong") : "";
                      return html`<button type="button" class="lsx-opt${cls}" data-lsx-answer="${c.id}:${o.id}" data-lsx-clueid="${c.id}">${o.text}</button>`;
                    })}
                  </div>
                  ${st.pick ? html`<p class="lsx-fb${st.correct ? " is-right" : " is-wrong"}">${c.options.find((o) => o.id === st.pick)?.explanation || ""}</p>` : ""}
                </div>`
              : ""}
          </article>`;
        })}
      </div>
    </div>
    <p class="lsx-meta">${HARBOR_CLUES.filter((c) => state[c.id]?.correct).length} of ${HARBOR_CLUES.length} clues solved</p>`;
}

/* ── 3. Syntax Conservatory ─────────────────────────────────────────────────── */
function greenhouse() {
  const puzzle = GREENHOUSE_PUZZLES.find((p) => p.gradeBand === S.band) || GREENHOUSE_PUZZLES[0];
  const chosen = S.gh && S.gh.id === puzzle.id ? S.gh.order : [];
  const complete = chosen.length === puzzle.orderedTiles.length;
  const byId = Object.fromEntries(chosen.map((id) => [id, true]));
  return html`
    <p class="lsx-lead">Build a full sentence. Pick the parts in order: who or what, the action, then more detail.</p>
    <article class="lsx-gh">
      <div class="lsx-gh-art"><img src="${IMG}/museum_greenhouse_syntax_1797162202076.jpg" width="1200" height="896" alt="Editorial botanical illustration of a glass conservatory with citrus trees, ferns and terracotta pots" /></div>
      <div class="lsx-gh-body">
        <p class="lsx-eyebrow">${puzzle.specimenName} · ${puzzle.focusSkill}</p>
        <p>${puzzle.instruction}</p>
        <p class="lsx-frame-label">Your sentence so far</p>
        <p class="lsx-build" aria-live="polite">${chosen.length ? chosen.map((id) => puzzle.orderedTiles.find((t) => t.id === id)?.text).join(" ") : "…"}</p>
        <div class="lsx-tiles" role="group" aria-label="Sentence parts">
          ${puzzle.orderedTiles.map(
            (t) => html`<button type="button" class="lsx-tile${byId[t.id] ? " is-used" : ""}" data-lsx-tile="${puzzle.id}:${t.id}" ${byId[t.id] ? "disabled" : ""}>
              <span>${t.text}</span><small>${t.role}</small></button>`,
          )}
        </div>
        <div class="row-actions no-print">
          <button type="button" class="btn" data-lsx-tile-reset>${icon("retry")} Start over</button>
          <button type="button" class="btn btn-primary" data-lsx-tile-check ${complete ? "" : "disabled"}>${icon("check")} Check my sentence</button>
        </div>
        ${S.gh?.checked && S.gh.id === puzzle.id
          ? html`<p class="lsx-fb${S.gh.right ? " is-right" : " is-wrong"}">${S.gh.right
              ? html`${icon("check")} Exactly. ${puzzle.grammarTip}`
              : html`Not yet. Look at the order. First say who or what. Then say what happens. Try again.`}</p>`
          : ""}
        <p class="lsx-tip">${icon("info")} ${puzzle.grammarTip}</p>
      </div>
    </article>`;
}

/* ── 4. Sound Signal Studio ─────────────────────────────────────────────────── */
function sound(grades) {
  const track = SOUND_SIGNAL_TRACKS.find((t) => t.gradeBand === S.band) || SOUND_SIGNAL_TRACKS[0];
  const st = S.sound[track.id] || {};
  return html`
    <p class="lsx-lead">Listen to the museum guide. Answer one question. Then say the idea in your own words.</p>
    ${studioArtHTML(track.id, { grades })}
    <article class="lsx-sound">
      <header class="lsx-sound-head">
        <p class="lsx-eyebrow">${track.domain} · ${track.speakerRole}</p>
        <h3>${track.title}</h3>
      </header>
      <div class="lsx-player no-print">
        <button type="button" class="btn btn-primary" data-lsx-say="${track.transcript}">${icon("listening")} Play the curator's note</button>
        <button type="button" class="btn" data-lsx-stop>${icon("close")} Stop</button>
        <span class="lsx-dur">${track.durationLabel}</span>
      </div>
      <details class="lsx-transcript"><summary>Read the transcript</summary><p>${track.transcript}</p></details>
      <div class="lsx-vocab"><p class="lsx-frame-label">Key words</p>
        <dl>${track.keyVocab.map((v) => html`<div><dt>${v.word}</dt><dd>${v.meaning}</dd></div>`)}</dl>
      </div>
      <fieldset class="lsx-quiz"><legend>${track.comprehensionQuestion}</legend>
        ${track.options.map((o) => {
          const picked = st.pick === o.id;
          return html`<button type="button" class="lsx-opt${picked ? (o.isCorrect ? " is-right" : " is-wrong") : ""}" data-lsx-sound="${track.id}:${o.id}">${o.text}</button>`;
        })}
      </fieldset>
      ${st.pick ? html`<p class="lsx-fb${st.ok ? " is-right" : " is-wrong"}">${st.ok ? "That matches what the curator said." : "Listen again for the clue. You can replay the note above."}</p>` : ""}
      <div class="lsx-speak">
        <p class="lsx-frame-label">Say it back</p>
        <p class="lsx-prompt">${track.speakingPrompt}</p>
        ${frameBlock("Speaking frame", track.speakingFrame)}
        <label class="lsx-field">Type what you said
          <textarea rows="2" data-lsx-sound-text="${track.id}" placeholder="Write your sentence here…">${st.text || ""}</textarea>
        </label>
        <div class="row-actions no-print">
          <button type="button" class="btn btn-primary" data-lsx-sound-save="${track.id}">${icon("check")} Save my answer</button>
          <button type="button" class="btn" data-lsx-say="${track.speakingFrame}">${icon("speaking")} Hear the frame</button>
        </div>
        ${st.saved ? html`<p class="lsx-fb is-right">${icon("check")} Saved on this device. Tomorrow, try this question again without the sentence starter.</p>` : ""}
      </div>
    </article>`;
}

/* ── 5. Academic Word Machine ───────────────────────────────────────────────── */
function wordmachine(grades) {
  const m = S.morph;
  const opt = (list) => list.map((x) => html`<option value="${x.id}" ${m[list === PREFIXES ? "prefix" : list === ROOTS ? "root" : "suffix"] === x.id ? "selected" : ""}>${x.part}${x.meaning && x.meaning !== "Base form" && x.meaning !== "Base root only" ? ` — ${x.meaning}` : ""}</option>`);
  const match = MORPHOLOGY_DICTIONARY.find((d) => d.prefixId === m.prefix && d.rootId === m.root && d.suffixId === m.suffix);
  return html`
    <p class="lsx-lead">Pick a beginning (prefix), a middle (root) and an ending (suffix). See the word you built. See words like it in other languages.</p>
    ${studioArtHTML(`root:${m.root}`, { grades })}
    <div class="lsx-machine">
      <div class="lsx-slots">
        <label>Prefix<select data-lsx-morph="prefix">${opt(PREFIXES)}</select></label>
        <label>Root<select data-lsx-morph="root">${opt(ROOTS)}</select></label>
        <label>Suffix<select data-lsx-morph="suffix">${opt(SUFFIXES)}</select></label>
      </div>
      <div class="lsx-out" aria-live="polite">
        ${match
          ? html`<p class="lsx-word">${match.word}</p>
              <p class="lsx-syl">${match.syllables} · ${match.partOfSpeech} · Grades ${match.gradeBand}</p>
              <p>${match.definition}</p>
              ${cognatesRow(match.cognates)}
              ${frameBlock("Example sentence", match.exampleSentence, "is-mentor")}`
          : html`<p class="lsx-hint-md">${icon("info")} These parts do not make a word in this dictionary yet. Change one part and watch the word change. There are ${MORPHOLOGY_DICTIONARY.length} words to find.</p>`}
      </div>
    </div>`;
}

const BODY = { flashlight, harbor, greenhouse, sound, wordmachine };

export async function render(ctx) {
  await Promise.all([ensureStylesheet("language-studio.css"), ensureStylesheet("studio-art.css"), ensureStylesheet("fl-bar.css")]);
  if (!shown) { load(); shown = true; }
  if (!S.bandSet) { S.band = BAND_OF[ctx.band] || "4–5"; S.bandSet = true; }
  const lab = LABS.find((l) => l.id === S.lab) || LABS[0];
  return {
    title: "Language Museum",
    html: html`
      ${labBarHTML(i18nFor(ctx), {
        back: { href: labHref(ctx.band), en: "Future Language Lab", es: "Laboratorio de Lenguaje del Futuro" },
        trail: [["Lab", `${BASE}/?grades=${ctx.band}`], ["Language Museum", `${BASE}/museum?grades=${ctx.band}`], ["Studio Wing", null]],
        tools: "",
      })}
      <section class="lsx-hero">
        <img class="lsx-hero-art" src="${IMG}/hero_language_atelier_1797162205577.jpg" width="1376" height="768" alt="Sunlit language museum atelier with ash tables, botanical notebooks and a glass conservatory beyond" />
        <div class="lsx-hero-copy">
          <p class="lsx-eyebrow">K–8 · Language Museum</p>
          <h1>Five rooms. Five ways to grow a word.</h1>
          <p>Walk through the Light &amp; Motion Tour, Harbor Clues, the Syntax Conservatory, the Sound Signal Studio and the Academic Word Machine. Art, listening and sentence building — all on this device.</p>
          <p><a class="btn btn-primary" href="#lxLabTitle">Start: ${lab.title}</a></p>
          ${bandChips(ctx)}
        </div>
      </section>
      ${labNav()}
      <section class="lsx-panel" aria-labelledby="lxLabTitle">
        <header class="lsx-panel-head">
          <h2 id="lxLabTitle">${lab.title}</h2>
          <p>${lab.blurb}</p>
        </header>
        ${BODY[S.lab](ctx.band)}
      </section>
      <div class="row-actions no-print">
        <button type="button" class="btn" data-print>${icon("print")} Print this exhibit</button>
        <a class="btn" href="${BASE}/write?grades=${ctx.band}">${icon("writing")} Take it to the Writing Studio</a>
      </div>`,
  };
}

export function onClick(e, ctx) {
  if (onBarClick(e)) return true;
  const t = e.target;
  const labBtn = t.closest("[data-lsx-lab]");
  if (labBtn) {
    S.lab = labBtn.dataset.lsxLab;
    save();
    ctx.rerender();
    return true;
  }
  const band = t.closest("[data-lsx-band]");
  if (band) {
    S.band = band.dataset.lsxBand;
    save();
    ctx.rerender();
    return true;
  }
  const spot = t.closest("[data-lsx-spot]");
  if (spot) {
    const id = spot.dataset.lsxSpot;
    S.visited = [...S.visited.filter((v) => v !== id), id];
    save();
    ctx.rerender();
    return true;
  }
  const clue = t.closest("[data-lsx-clue]");
  if (clue) {
    const id = clue.dataset.lsxClue;
    S.harbor[id] = { ...(S.harbor[id] || {}), open: !S.harbor[id]?.open };
    save();
    ctx.rerender();
    return true;
  }
  const ans = t.closest("[data-lsx-answer]");
  if (ans) {
    const [clueId, optId] = ans.dataset.lsxAnswer.split(":");
    const item = HARBOR_CLUES.find((c) => c.id === clueId);
    const option = item?.options.find((o) => o.id === optId);
    S.harbor[clueId] = { ...(S.harbor[clueId] || {}), open: true, pick: optId, correct: Boolean(option?.isCorrect) };
    save();
    announce(option?.isCorrect ? "Correct. " + (option.explanation || "") : "Not yet. Read the evidence again.");
    ctx.rerender();
    return true;
  }
  const tile = t.closest("[data-lsx-tile]");
  if (tile) {
    const [pid, tid] = tile.dataset.lsxTile.split(":");
    const puzzle = GREENHOUSE_PUZZLES.find((p) => p.id === pid);
    if (!puzzle) return true;
    const order = S.gh?.id === pid ? [...S.gh.order] : [];
    if (!order.includes(tid)) order.push(tid);
    S.gh = { id: pid, order, checked: false, right: false };
    save();
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-lsx-tile-reset]")) {
    S.gh = null;
    save();
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-lsx-tile-check]")) {
    const puzzle = GREENHOUSE_PUZZLES.find((p) => p.id === S.gh?.id);
    if (!puzzle) return true;
    const right = puzzle.orderedTiles.every((tileItem, i) => S.gh.order[i] === tileItem.id);
    S.gh.checked = true;
    S.gh.right = right;
    save();
    announce(right ? "Correct sentence." : "Not yet. Try the parts in a new order.");
    ctx.rerender();
    return true;
  }
  const soundAns = t.closest("[data-lsx-sound]");
  if (soundAns) {
    const [tid, oid] = soundAns.dataset.lsxSound.split(":");
    const track = SOUND_SIGNAL_TRACKS.find((x) => x.id === tid);
    const ok = Boolean(track?.options.find((o) => o.id === oid)?.isCorrect);
    S.sound[tid] = { ...(S.sound[tid] || {}), pick: oid, ok };
    save();
    announce(ok ? "Correct." : "Not yet. Listen once more.");
    ctx.rerender();
    return true;
  }
  const soundSave = t.closest("[data-lsx-sound-save]");
  if (soundSave) {
    const tid = soundSave.dataset.lsxSoundSave;
    const ta = document.querySelector(`[data-lsx-sound-text="${CSS.escape(tid)}"]`);
    S.sound[tid] = { ...(S.sound[tid] || {}), text: ta?.value || "", saved: true };
    save();
    announce("Answer saved on this device.");
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-lsx-stop]")) {
    stopSpeech();
    return true;
  }
  const say = t.closest("[data-lsx-say]");
  if (say) {
    speak(say.dataset.lsxSay, { rate: ctx.prefs.rate });
    return true;
  }
  return false;
}

export function onChange(e, ctx) {
  const sel = e.target.closest("[data-lsx-morph]");
  if (!sel) return;
  S.morph = { ...S.morph, [sel.dataset.lsxMorph]: sel.value };
  save();
  ctx.rerender();
}

export function unmount() { stopSpeech(); }
