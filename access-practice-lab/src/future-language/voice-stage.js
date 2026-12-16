// Future Language Lab — Voice-to-Meaning Laboratory stage (system "voice").
//
// Static first: two model cards (text split into words so a karaoke highlight can follow the real speech), a
// Meaning Constellation (one star per content concept, lit with a beam to the centre when the engine heard it) with
// a plain ✓/○ list as its text twin, a calm voice ribbon (static SVG wave; a canvas draws over it only while the
// microphone is really sending levels) and, when the student has two or more takes, a plain comparison of their
// length and pauses. Nothing here judges accent or pronunciation, and nothing is scored on speed.

import { html, icon, raw } from "../util.js";
import { reducedMotion } from "./stage-motion.js";

const INK = "#15324a";

const wordsHTML = (text) =>
  String(text || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => html`<span class="fl-word">${w}</span>`)
    .flatMap((w, i) => (i ? [" ", w] : [w]));

// ── Meaning Constellation ──────────────────────────────────────────────────────────────────────
function nodePos(i, n) {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
  return [Math.round(120 + 78 * Math.cos(a)), Math.round(120 + 78 * Math.sin(a))];
}

function constellationSVG(concepts, lit) {
  const nodes = concepts
    .map((c, i) => {
      const [x, y] = nodePos(i, concepts.length);
      const on = lit.includes(c.id);
      return `<g class="fl-con-node${on ? " is-lit" : ""}" data-fl-node="${c.id}">
        <line class="fl-con-beam" x1="${x}" y1="${y}" x2="120" y2="120" pathLength="100"/>
        <circle class="fl-con-halo" cx="${x}" cy="${y}" r="22"/>
        <circle class="fl-con-star" cx="${x}" cy="${y}" r="15"/>
        <text x="${x}" y="${y + 6}" text-anchor="middle" class="fl-con-num">${i + 1}</text>
      </g>`;
    })
    .join("");
  return raw(`<svg class="fl-constellation" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
    <circle class="fl-amb fl-amb--orbit" cx="120" cy="120" r="78" fill="none" stroke="#1fa6a2" stroke-width="1.5" stroke-dasharray="3 7" opacity=".55"/>
    <circle cx="120" cy="120" r="104" fill="none" stroke="#d5e0df" stroke-width="1"/>
    <path d="M120 10 L120 26 M120 214 L120 230 M10 120 L26 120 M214 120 L230 120" stroke="#d5e0df" stroke-width="2"/>
    ${nodes}
    <circle cx="120" cy="120" r="26" fill="#fafcff" stroke="${INK}" stroke-width="2.5"/>
    <path d="M120 104 L124 116 L136 120 L124 124 L120 136 L116 124 L104 120 L116 116 Z" fill="#f0b443" stroke="${INK}" stroke-width="1.5"/>
  </svg>`);
}

// ── Takes comparison (static SVG from the recorder's loudness envelope) ───────────────────────
const QUIET = 0.06;

/** Length in seconds and number of pauses (quiet runs of 0.4 s or more between sounds) of one take. */
export function takeShape(take) {
  const env = Array.isArray(take?.env) ? take.env : [];
  const fps = Number(take?.fps) || 20;
  const seconds = env.length
    ? Math.round((env.length / fps) * 10) / 10
    : Number(take?.seconds) || 0;
  const minRun = Math.round(0.4 * fps);
  let pauses = 0;
  let run = 0;
  let heard = false;
  for (const v of env) {
    if (v < QUIET) run++;
    else {
      if (heard && run >= minRun) pauses++;
      heard = true;
      run = 0;
    }
  }
  return { seconds, pauses, hasEnv: env.length > 0 };
}

function stripSVG(take) {
  const env = Array.isArray(take?.env) ? take.env : [];
  const bars = 48;
  const w = 240 / bars;
  let out = "";
  for (let i = 0; i < bars; i++) {
    const slice = env.slice(
      Math.floor((i * env.length) / bars),
      Math.floor(((i + 1) * env.length) / bars),
    );
    const v = slice.length ? Math.max(...slice.map((n) => Number(n) || 0)) : 0;
    const h = Math.max(2, Math.round(Math.min(1, v * 1.6) * 34));
    out += `<rect x="${(i * w + 0.5).toFixed(1)}" y="${20 - h / 2}" width="${(w - 1).toFixed(1)}" height="${h}" rx="1.5" fill="${v < QUIET ? "#d5e0df" : "#0d7a74"}"/>`;
  }
  return raw(
    `<svg class="fl-take-strip" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">${out}</svg>`,
  );
}

function takesCompareHTML(I, takes) {
  if (!Array.isArray(takes) || takes.length < 2) return "";
  const first = takes[0];
  const last = takes[takes.length - 1];
  const n = takes.length;
  const a = takeShape(first);
  const b = takeShape(last);
  const line = (label, s) =>
    s.hasEnv
      ? I.S(
          `${label.en}: ${s.seconds} seconds, ${s.pauses} ${s.pauses === 1 ? "pause" : "pauses"}.`,
          `${label.es}: ${s.seconds} segundos, ${s.pauses} ${s.pauses === 1 ? "pausa" : "pausas"}.`,
        )
      : I.S(`${label.en}: ${s.seconds} seconds.`, `${label.es}: ${s.seconds} segundos.`);
  const l1 = { en: "Recording 1", es: "Grabación 1" };
  const ln = { en: `Recording ${n}`, es: `Grabación ${n}` };
  return html`<details class="fl-take-compare">
    <summary>${I.T(`Compare recording 1 and recording ${n}`, `Comparar la grabación 1 y la grabación ${n}`)}</summary>
    <div class="fl-take-row">
      <span class="fl-take-label">${I.T(l1.en, l1.es)}</span>${stripSVG(first)}
    </div>
    <div class="fl-take-row">
      <span class="fl-take-label">${I.T(ln.en, ln.es)}</span>${stripSVG(last)}
    </div>
    <p class="fl-take-caption">
      ${line(l1, a)} ${line(ln, b)}
      ${I.T("Pauses can help listeners follow. Every accent is welcome.", "Las pausas ayudan a quien escucha. Todos los acentos son bienvenidos.")}
    </p>
  </details>`;
}

const STATIC_WAVE =
  raw(`<svg class="fl-voice-wave" viewBox="0 0 320 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <path d="M0 24 C20 14 40 34 60 24 S100 14 120 24 S160 34 180 24 S220 14 240 24 S280 34 320 24" fill="none" stroke="#0d7a74" stroke-width="3" opacity=".55"/>
  <path d="M0 24 C24 30 48 18 72 24 S120 30 144 24 S192 18 216 24 S264 30 320 24" fill="none" stroke="#f0b443" stroke-width="2.5" opacity=".7"/>
</svg>`);

/** Stage HTML for a voice mission. `triggered` = concept ids heard; `takes` = recorder takes for this mission. */
export function voiceStageHTML(mission, { I, triggered = [], takes = [] } = {}) {
  const concepts = mission.rubric?.contentConcepts || [];
  return html`<div class="fl-stage-card fl-voice-stage">
    <div class="fl-voice-models">
      <p class="fl-stage-hint">
        ${I.T("First, listen to two good examples. There is more than one good answer.", "Primero, escucha dos buenos ejemplos. Hay más de una buena respuesta.")}
      </p>
      <div class="fl-model-grid">
        ${(mission.models || []).map(
          (mod, i) =>
            html`<article class="fl-model-card" data-fl-model="${i}">
              <div class="fl-model-head">
                <strong>${I.T(mod.labelEn, mod.labelEs)}</strong>
                <button type="button" class="fl-mini-btn" data-fl-speak="${mod.text}">
                  ${icon("volume")} ${I.T("Listen", "Escuchar")}
                </button>
              </div>
              <p class="fl-model-text" lang="en">${wordsHTML(mod.text)}</p>
            </article>`,
        )}
      </div>
    </div>
    <div class="fl-voice-ribbon-wrap" aria-hidden="true">
      ${STATIC_WAVE}<canvas class="fl-voice-ribbon" aria-hidden="true"></canvas>
    </div>
    <div class="fl-meaning-radar fl-constellation-wrap">
      <strong
        >${I.T("Ideas you said so far. Every accent is welcome.", "Ideas que ya dijiste. Todos los acentos son bienvenidos.")}</strong
      >
      <div class="fl-constellation-row">
        ${constellationSVG(concepts, triggered)}
        <ol class="fl-constellation-list" aria-live="polite">
          ${concepts.map((con, ci) => {
            const hit = triggered.includes(con.id);
            return html`<li class="fl-radar-pill${hit ? " is-hit" : ""}" data-fl-con="${con.id}">
              <span class="fl-con-idx" aria-hidden="true">${ci + 1}</span>
              <span class="fl-con-mark" aria-hidden="true">${hit ? "✓" : "○"}</span>
              ${I.T(con.label.en, con.label.es)}<span class="visually-hidden" data-fl-con-sr data-on="${I.S(" (heard)", " (escuchado)")}" data-off="${I.S(" (not yet)", " (todavía no)")}"
                >${hit ? I.S(" (heard)", " (escuchado)") : I.S(" (not yet)", " (todavía no)")}</span
              >
            </li>`;
          })}
        </ol>
      </div>
    </div>
    ${takesCompareHTML(I, takes)}
  </div>`;
}

/** While typing: light the stars and update the text twin in place. No rerender. */
export function updateVoiceLive(rootEl, hitIds = []) {
  if (!rootEl?.querySelectorAll) return;
  for (const g of rootEl.querySelectorAll("[data-fl-node]")) {
    g.classList.toggle("is-lit", hitIds.includes(g.dataset.flNode));
  }
  for (const li of rootEl.querySelectorAll("[data-fl-con]")) {
    const on = hitIds.includes(li.dataset.flCon);
    if (li.classList.contains("is-hit") === on) continue;
    li.classList.toggle("is-hit", on);
    const mark = li.querySelector(".fl-con-mark");
    if (mark) mark.textContent = on ? "✓" : "○";
    const sr = li.querySelector("[data-fl-con-sr]");
    if (sr) sr.textContent = (on ? sr.dataset.on : sr.dataset.off) || "";
  }
}

// ── Voice ribbon (canvas over the static wave) ─────────────────────────────────────────────────
/**
 * Draw a warm two-colour ribbon from live microphone levels. `push(level)` takes 0..1 (recorder.start's onLevel);
 * frames are drawn only while levels keep arriving, then the loop stops on its own. Static under calm motion.
 */
export function createVoiceRibbon(canvas) {
  const noop = { push() {}, stop() {} };
  if (!canvas?.getContext || reducedMotion()) return noop;
  const ctx = canvas.getContext("2d");
  if (!ctx) return noop;
  const wrap = canvas.parentElement;
  const hist = new Array(64).fill(0);
  let raf = 0;
  let last = 0;
  let phase = 0;
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const size = () => {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 48;
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
    return { w: canvas.width, h: canvas.height };
  };
  const wave = (w, h, color, amp, offset, width) => {
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = (i / (hist.length - 1)) * w;
      const y = h / 2 + Math.sin(i * 0.45 + phase + offset) * hist[i] * amp * (h / 2);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const frame = () => {
    raf = 0;
    if (now() - last > 600) {
      wrap?.classList.remove("is-live");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const { w, h } = size();
    ctx.clearRect(0, 0, w, h);
    phase += 0.06;
    ctx.lineCap = "round";
    wave(w, h, "rgba(13,122,116,.85)", 0.9, 0, 3 * (w / 320));
    wave(w, h, "rgba(240,180,67,.9)", 0.6, 1.4, 2.4 * (w / 320));
    wave(w, h, "rgba(31,166,162,.45)", 0.4, 2.6, 1.6 * (w / 320));
    raf = requestAnimationFrame(frame);
  };
  return {
    push(level) {
      hist.shift();
      hist.push(Math.max(0, Math.min(1, Number(level) || 0)));
      last = now();
      wrap?.classList.add("is-live");
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      wrap?.classList.remove("is-live");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}

// ── Karaoke model playback ─────────────────────────────────────────────────────────────────────
/**
 * Speak `text` with `speakFn(text, { onBoundary })` (speech.js speak() signature) and highlight the card's
 * `.fl-word` spans on real word boundaries. Without boundary events (some voices send none), an even pulse timed by
 * text length moves the highlight instead, and it stops when the speech promise settles. Returns that promise.
 */
export function karaokeSpeak(cardEl, text, speakFn) {
  const words = [...(cardEl?.querySelectorAll?.(".fl-word") || [])];
  const starts = [];
  let pos = 0;
  for (const w of String(text || "")
    .split(/\s+/)
    .filter(Boolean)) {
    const at = String(text).indexOf(w, pos);
    starts.push(at);
    pos = at + w.length;
  }
  let current = -1;
  let gotBoundary = false;
  const mark = (i) => {
    if (i === current) return;
    words[current]?.classList.remove("is-speaking");
    current = i;
    words[i]?.classList.add("is-speaking");
  };
  cardEl?.classList?.add("is-playing");
  const onBoundary = (e) => {
    if (e?.name && e.name !== "word") return;
    gotBoundary = true;
    const ci = Number(e?.charIndex) || 0;
    let idx = 0;
    while (idx + 1 < starts.length && starts[idx + 1] <= ci) idx++;
    mark(idx);
  };
  const speech = Promise.resolve(speakFn?.(text, { onBoundary }));
  // Fallback pulse: ~0.36 s per word, starts only if no boundary arrives in the first 700 ms.
  let timer = 0;
  if (words.length) {
    const t0 = Date.now();
    const per = 360;
    const tick = () => {
      if (gotBoundary) return;
      const elapsed = Date.now() - t0;
      if (elapsed >= 0) mark(Math.min(words.length - 1, Math.floor(elapsed / per)));
      timer = setTimeout(tick, 120);
    };
    timer = setTimeout(tick, 700);
  }
  return speech.finally(() => {
    clearTimeout(timer);
    words[current]?.classList.remove("is-speaking");
    cardEl?.classList?.remove("is-playing");
  });
}
