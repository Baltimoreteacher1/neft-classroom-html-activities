// The Intonation Mirror widget: hear a sentence, record it on this device, and see both pitch lines on one chart.
// Used by the standalone page (src/intonation/view.js) and the Speaking Studio panel (src/lang/prosody-mirror.js).
//
// Privacy (PLATFORM.md rule 3): audio is analysed in this tab and kept only as in-memory object URLs (up to three
// tries per sentence) that are revoked when cleared, replaced or the page closes. Nothing is uploaded or stored.
// Honesty (rule 1): no score, percent or rating. One shape-based observation, only when the pitch was clear.
import { beginRecording, endRecording, recordingType, takeType } from "../audio-session.js";
import { playRecording, speak, stop as stopSpeech } from "../speech.js";
import { announce, esc, html, icon, raw, rawText } from "../util.js";
import { ATTEMPT_STYLE, chartSVG } from "./chart.js";
import {
  classifyContour,
  contrastPattern,
  describeShape,
  guideContour,
  guideDots,
  isReliable,
  learnerContour,
  nucleusWord,
  observe,
  PATTERN_SHAPE,
  parseSyllables,
  stressDots,
} from "./contour.js";
import { analyzePitch, downsample, toSemitones, yinFrame } from "./pitch.js";

const MAX_SECONDS = 8;
const MAX_TRIES = 3;
const SENTENCES = new Map(); // id → sentence, filled by whoever renders a mirror
const STATES = new Map(); // host key → { attempts, mode, tap, note }
let session = null; // the one live recording

export const registerSentences = (list) => {
  for (const s of list || []) SENTENCES.set(s.id, s);
};

const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const canUseMic = () =>
  typeof navigator !== "undefined" &&
  Boolean(navigator.mediaDevices?.getUserMedia) &&
  typeof MediaRecorder !== "undefined";

function stateFor(key) {
  if (!STATES.has(key))
    STATES.set(key, {
      attempts: [],
      mode: canUseMic() ? "mic" : "tap",
      tap: null,
      note: null,
      sentenceId: "",
    });
  return STATES.get(key);
}

function clearAttempts(st) {
  for (const a of st.attempts) if (a.url) URL.revokeObjectURL(a.url);
  st.attempts = [];
  st.note = null;
}

// ── markup ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The sentence with its stressed syllables marked (bold; the main stress also underlined). */
function sentenceMarkup(s) {
  const syl = parseSyllables(s.syllables);
  const words = String(s.text).split(/\s+/);
  return words
    .map((word, w) => {
      const parts = syl.filter((x) => x.word === w);
      // Rebuild the written word from its syllables, keeping the original letters and punctuation.
      let rest = word;
      const out = [];
      for (const p of parts) {
        const len = p.text.replace(/[^\p{L}'’]/gu, "").length;
        let take = "";
        let n = 0;
        while (rest && n < len) {
          const ch = rest[0];
          take += ch;
          rest = rest.slice(1);
          if (/[\p{L}'’]/u.test(ch)) n++;
        }
        out.push(
          p.stress
            ? `<span class="im-syl${p.stress > 1 ? " is-main" : ""}">${esc(take)}</span>`
            : esc(take),
        );
      }
      return out.join("") + esc(rest);
    })
    .join(" ");
}

// One whole sentence per language, so bilingual mode shows two clean lines rather than interleaved fragments.
const line = (I, [enLead, esLead], d, end = ".") => I.T(`${enLead} ${d.en}${end}`, `${esLead} ${d.es}${end}`);

function legendHTML(I, st) {
  const n = st.attempts.length;
  return html`<ul class="im-legend" aria-hidden="true">
    <li><span class="im-key im-key-guide"></span>${I.T("Guide", "Guía")}</li>
    ${st.attempts.map((_, i) => {
      const age = n - 1 - i;
      const s = ATTEMPT_STYLE[age] || ATTEMPT_STYLE.at(-1);
      return html`<li>
        <span
          class="im-key im-key-try"
          style="opacity:${s.opacity}"
          data-dash="${s.dash ? "1" : ""}"
        ></span
        >${
          age === 0
            ? I.T(`Your voice (try ${i + 1})`, `Tu voz (intento ${i + 1})`)
            : I.T(`Try ${i + 1}`, `Intento ${i + 1}`)
        }
      </li>`;
    })}
  </ul>`;
}

/** Visible, screen-reader-ready description of every line on the chart. */
function descriptionHTML(I, s, st, id) {
  const guide = describeShape(PATTERN_SHAPE[s.pattern] || "fall", nucleusWord(s));
  return html`<div class="im-desc" id="${id}">
    <p class="visually-hidden">${I.T("Pitch chart.", "Gráfica de la entonación.")}</p>
    <ul>
      <li>
        ${line(I, ["Guide: the voice", "Guía: la voz"], guide)}
      </li>
      ${st.attempts.map(
        (a, i) =>
          html`<li>
            ${
              a.reliable
                ? line(I, [`Try ${i + 1}: your voice`, `Intento ${i + 1}: tu voz`], describeShape(a.shape))
                : I.T(
                    `Try ${i + 1}: the pitch line was not clear enough to describe.`,
                    `Intento ${i + 1}: la línea no fue lo bastante clara para describirla.`,
                  )
            }
          </li>`,
      )}
    </ul>
  </div>`;
}

function tapHTML(I, s, st, key) {
  const other = { ...s, pattern: contrastPattern(s.pattern) };
  const guideFirst = [...s.id].reduce((h, c) => h + c.charCodeAt(0), 0) % 2 === 0;
  const opts = guideFirst ? [s, other] : [other, s];
  const picked = st.tap;
  const right = picked != null && opts[picked] === s;
  return html`<div class="im-tap">
    <p class="im-tap-q" id="${key}-tapq">
      ${I.T("Listen to the sentence. Which line matches the voice you heard?", "Escucha la oración. ¿Qué línea se parece a la voz que oíste?")}
    </p>
    <div class="im-tap-opts" role="group" aria-labelledby="${key}-tapq">
      ${opts.map((o, i) => {
        const letter = i === 0 ? "A" : "B";
        const d = describeShape(PATTERN_SHAPE[o.pattern] || "fall");
        return html`<button
          type="button"
          class="im-tap-opt"
          data-im-tap="${i}"
          aria-pressed="${picked === i}"
        >
          <span class="im-tap-letter">${I.T(`Line ${letter}`, `Línea ${letter}`)}</span>
          ${raw(chartSVG({ guide: guideContour(o), guideDots: guideDots(o), compact: true }))}
          <span class="im-tap-shape">${line(I, ["The voice", "La voz"], d, "")}</span>
        </button>`;
      })}
    </div>
    ${
      picked == null
        ? ""
        : html`<p class="im-tap-fb ${right ? "is-yes" : "is-again"}">
            ${
              right
                ? I.T(
                    `Yes. The voice ${describeShape(PATTERN_SHAPE[s.pattern]).en} here.`,
                    `Sí. Aquí la voz ${describeShape(PATTERN_SHAPE[s.pattern]).es}.`,
                  )
                : I.T(
                    "Listen once more and follow the end of each line.",
                    "Escucha otra vez y fíjate en el final de cada línea.",
                  )
            }
          </p>`
    }
  </div>`;
}

/** Inner markup of one mirror (re-rendered in place on every change). */
export function mirrorInner(I, s, st, key, { recording = false } = {}) {
  const descId = `${key}-desc`;
  const attempts = st.attempts.filter((a) => a.pts);
  const latest = st.attempts.at(-1);
  const mic = st.mode === "mic";
  return html`
    <div class="im-sentence-card">
      <p class="im-sentence" lang="en">${raw(sentenceMarkup(s))}</p>
      ${I.spanish || I.bilingual ? html`<p class="im-gloss" lang="es">${s.es}</p>` : ""}
      <p class="im-tip">
        <span class="im-tip-label">${I.T("Listen for", "Escucha")}</span> ${I.T(s.tip.en, s.tip.es)}
      </p>
    </div>
    ${
      mic
        ? html`<figure class="im-chart${recording ? " is-recording" : ""}">
            <div class="im-plot">
              <span class="im-axis im-axis-hi" aria-hidden="true"
                >${I.S("higher", "más alto")}</span
              >
              <span class="im-axis im-axis-lo" aria-hidden="true">${I.S("lower", "más bajo")}</span>
              ${raw(chartSVG({ guide: guideContour(s), guideDots: guideDots(s), attempts: attempts.map((a) => ({ pts: a.pts, dots: a.dots })), labelledBy: descId, drawNew: st.justAdded }))}
              <canvas
                class="im-live"
                data-im-live
                width="600"
                height="220"
                aria-hidden="true"
                ${recording ? "" : "hidden"}
              ></canvas>
            </div>
            <figcaption>${legendHTML(I, st)} ${descriptionHTML(I, s, st, descId)}</figcaption>
          </figure>`
        : tapHTML(I, s, st, key)
    }
    <div class="im-controls">
      <button type="button" class="btn btn-secondary" data-im-hear>
        ${icon("volume")} ${I.T("Hear the sentence", "Escuchar la oración")}
      </button>
      ${
        mic
          ? html`<button
                type="button"
                class="btn btn-primary im-rec${recording ? " is-on" : ""}"
                data-im-rec
                aria-describedby="${key}-status"
              >
                <span class="im-rec-dot" aria-hidden="true"></span>${
                  recording
                    ? I.T("Stop recording", "Detener la grabación")
                    : st.attempts.length
                      ? I.T("Try again", "Intentar otra vez")
                      : I.T("Record my voice", "Grabar mi voz")
                }
              </button>
              ${latest?.url && !recording ? html`<button type="button" class="btn btn-secondary" data-im-play>${icon("play")} ${I.T("Play my last try", "Escuchar mi último intento")}</button>` : ""}
              ${st.attempts.length && !recording ? html`<button type="button" class="btn ghost" data-im-clear>${I.T("Clear my tries", "Borrar mis intentos")}</button>` : ""}`
          : canUseMic()
            ? html`<button type="button" class="btn ghost" data-im-mode="mic">
                ${I.T("Use the microphone", "Usar el micrófono")}
              </button>`
            : ""
      }
      ${mic && !recording ? html`<button type="button" class="btn ghost" data-im-mode="tap">${I.T("Listen and tap instead", "Mejor escuchar y tocar")}</button>` : ""}
    </div>
    <p class="im-status" id="${key}-status" role="status" aria-live="polite">
      ${statusText(I, st, recording)}
    </p>
  `;
}

function statusText(I, st, recording) {
  if (recording)
    return I.T(
      `Recording. Say the sentence, then press Stop (up to ${MAX_SECONDS} seconds).`,
      `Grabando. Di la oración y luego pulsa Detener (hasta ${MAX_SECONDS} segundos).`,
    );
  if (st.note) return I.T(st.note.en, st.note.es);
  if (st.mode === "tap") return "";
  return I.T(
    "Press Hear the sentence, then record your own. Your recording stays on this device.",
    "Pulsa Escuchar la oración y luego graba la tuya. Tu grabación se queda en este dispositivo.",
  );
}

/** A whole mirror host. `key` must be unique on the page and stable across re-renders. */
export function mirrorHTML(I, s, key) {
  registerSentences([s]);
  const st = stateFor(key);
  if (st.sentenceId && st.sentenceId !== s.id) clearAttempts(st);
  st.sentenceId = s.id;
  const recording = session?.key === key;
  return html`<div class="im-mirror" data-im-host="${key}" data-im-sentence="${s.id}">
    ${mirrorInner(I, s, st, key, { recording })}
  </div>`;
}

function refresh(host, I, { focus = "" } = {}) {
  const key = host.dataset.imHost;
  const s = SENTENCES.get(host.dataset.imSentence);
  if (!s) return;
  const st = stateFor(key);
  host.innerHTML = rawText(mirrorInner(I, s, st, key, { recording: session?.key === key }));
  st.justAdded = false;
  if (focus) host.querySelector(focus)?.focus();
}

// ── recording ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** Stop and release everything: recorder, tracks, AudioContext, animation frame, timers. Safe to call anytime. */
export function disposeSession() {
  const s = session;
  if (!s) return;
  session = null;
  cancelAnimationFrame(s.raf);
  clearTimeout(s.limit);
  clearInterval(s.tick);
  s.cancelled = true;
  try {
    if (s.recorder?.state !== "inactive") s.recorder?.stop();
  } catch {}
  s.stream?.getTracks().forEach((t) => t.stop());
  s.ctx?.close().catch(() => {});
  if (s.began) endRecording();
}

/** Release the recording and every kept try (object URLs). Call on unmount. */
export function disposeAll() {
  disposeSession();
  for (const st of STATES.values()) clearAttempts(st);
  STATES.clear();
}

if (typeof window !== "undefined") window.addEventListener("pagehide", disposeAll);

function hostFor(key) {
  return typeof document === "undefined"
    ? null
    : document.querySelector(`[data-im-host="${CSS.escape(key)}"]`);
}

async function startRecording(host, I) {
  const key = host.dataset.imHost;
  const st = stateFor(key);
  disposeSession();
  stopSpeech();
  const s = {
    key,
    began: false,
    raf: 0,
    limit: 0,
    tick: 0,
    chunks: [],
    live: [],
    liveRef: 0,
    started: 0,
    cancelled: false,
  };
  session = s;
  try {
    beginRecording();
    s.began = true;
    s.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true },
    });
  } catch (error) {
    if (session === s) disposeSession();
    st.mode = "tap";
    st.note =
      error?.name === "NotAllowedError" || error?.name === "SecurityError"
        ? {
            en: "The microphone is not allowed, so here is a listening version. Listen and tap the line that matches.",
            es: "El micrófono no tiene permiso, así que aquí hay una versión para escuchar. Escucha y toca la línea correcta.",
          }
        : {
            en: "No microphone was found, so here is a listening version. Listen and tap the line that matches.",
            es: "No se encontró un micrófono, así que aquí hay una versión para escuchar. Escucha y toca la línea correcta.",
          };
    refresh(hostFor(key) || host, I, { focus: "[data-im-hear]" });
    announce(I.S(st.note.en, st.note.es), { toast: false });
    return;
  }
  if (session !== s) {
    s.stream.getTracks().forEach((t) => t.stop());
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  s.ctx = new Ctx();
  if (s.ctx.state === "suspended") s.ctx.resume().catch(() => {});
  const analyser = s.ctx.createAnalyser();
  analyser.fftSize = 2048;
  s.ctx.createMediaStreamSource(s.stream).connect(analyser);
  const asked = recordingType();
  try {
    s.recorder = asked
      ? new MediaRecorder(s.stream, { mimeType: asked })
      : new MediaRecorder(s.stream);
  } catch {
    s.recorder = new MediaRecorder(s.stream);
  }
  s.recorder.addEventListener("dataavailable", (e) => e.data.size && s.chunks.push(e.data));
  s.recorder.addEventListener("stop", () => finishRecording(s, I, asked));
  s.recorder.start(250);
  s.started = performance.now();
  st.note = null;
  refresh(hostFor(key) || host, I, { focus: "[data-im-rec]" });
  announce(I.S("Recording. Say the sentence.", "Grabando. Di la oración."), { toast: false });
  s.limit = setTimeout(() => stopRecording(), MAX_SECONDS * 1000);
  const buf = new Float32Array(analyser.fftSize);
  const motion = !reducedMotion();
  const loop = () => {
    if (session !== s) return;
    const live = hostFor(key);
    // The host left the page (navigation or a re-render without the mirror): release the microphone.
    if (!live) return disposeSession();
    analyser.getFloatTimeDomainData(buf);
    const { samples, sampleRate } = downsample(buf, s.ctx.sampleRate);
    const r = yinFrame(samples, sampleRate);
    const t = (performance.now() - s.started) / 1000;
    if (r.f0) {
      if (!s.liveRef) s.liveRef = r.f0;
      s.liveRef = s.liveRef * 0.97 + r.f0 * 0.03; // slow running centre, so the trace stays in view
    }
    s.live.push({ t, f0: r.f0, rms: r.rms });
    if (motion) drawLive(live.querySelector("[data-im-live]"), s);
    s.raf = requestAnimationFrame(loop);
  };
  s.raf = requestAnimationFrame(loop);
}

function drawLive(canvas, s) {
  if (!canvas?.getContext) return;
  const g = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  g.clearRect(0, 0, w, h);
  const span = MAX_SECONDS;
  const css = getComputedStyle(canvas);
  g.lineWidth = 4;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = css.getPropertyValue("--im-live").trim() || "#b45309";
  g.beginPath();
  let pen = false;
  for (const f of s.live) {
    if (!f.f0 || !s.liveRef) {
      pen = false;
      continue;
    }
    const st = Math.max(-7, Math.min(7, toSemitones(f.f0, s.liveRef)));
    const x = 14 + (f.t / span) * (w - 28);
    const y = h / 2 - (st / 7) * (h / 2 - 18);
    if (pen) g.lineTo(x, y);
    else g.moveTo(x, y);
    pen = true;
  }
  g.stroke();
  const now = s.live.at(-1);
  if (now) {
    const x = 14 + (now.t / span) * (w - 28);
    g.fillStyle = g.strokeStyle;
    g.globalAlpha = 0.25;
    g.fillRect(x - 1, 0, 2, h);
    g.globalAlpha = 1;
  }
}

export function stopRecording() {
  const s = session;
  if (!s?.recorder) return disposeSession();
  clearTimeout(s.limit);
  cancelAnimationFrame(s.raf);
  try {
    if (s.recorder.state !== "inactive") s.recorder.stop();
  } catch {
    disposeSession();
  }
}

async function finishRecording(s, I, asked) {
  if (s.cancelled) return;
  const key = s.key;
  const st = stateFor(key);
  const blob = new Blob(s.chunks, { type: takeType(s.recorder, s.chunks, asked) });
  let analysis = null;
  try {
    const audio = await s.ctx.decodeAudioData(await blob.arrayBuffer());
    analysis = analyzePitch(audio.getChannelData(0), audio.sampleRate);
  } catch {
    // Some browsers cannot decode their own recording format: fall back to the live frames (coarser, still on device).
    const { cleanTrack } = await import("./pitch.js");
    const { frames } = cleanTrack(s.live.map((f) => ({ ...f, aperiodicity: 0 })));
    const voiced = frames.filter((f) => f.st !== null);
    analysis = {
      frames,
      voicedCount: voiced.length,
      span: [voiced[0]?.t ?? 0, voiced.at(-1)?.t ?? 0],
    };
  }
  // Release the microphone and audio graph now that the take is analysed.
  if (session === s) session = null;
  s.stream?.getTracks().forEach((t) => t.stop());
  s.ctx?.close().catch(() => {});
  if (s.began) endRecording();
  const sentence = SENTENCES.get(st.sentenceId);
  const reliable = isReliable(analysis);
  const pts = learnerContour(analysis.frames);
  const stressCount = sentence
    ? parseSyllables(sentence.syllables).filter((x) => x.stress).length
    : 2;
  const attempt = {
    url: blob.size ? URL.createObjectURL(blob) : "",
    pts: reliable ? pts : null,
    dots: reliable ? stressDots(analysis, stressCount) : [],
    reliable,
    shape: reliable && pts ? classifyContour(pts) : "",
  };
  st.attempts.push(attempt);
  while (st.attempts.length > MAX_TRIES) {
    const old = st.attempts.shift();
    if (old.url) URL.revokeObjectURL(old.url);
  }
  st.justAdded = Boolean(attempt.pts);
  const obs = sentence ? observe(sentence, attempt.pts, reliable) : null;
  st.note =
    obs ||
    (reliable
      ? null
      : {
          en: "The pitch line was hard to see this time. Try again a little closer to the microphone, in a quiet spot.",
          es: "Esta vez la línea fue difícil de ver. Intenta otra vez un poco más cerca del micrófono, en un lugar tranquilo.",
        });
  const host = hostFor(key);
  if (host) refresh(host, I, { focus: "[data-im-rec]" });
  if (st.note) announce(I.S(st.note.en, st.note.es), { toast: false });
}

// ── clicks (both hosts route here) ────────────────────────────────────────────────────────────────────────────────

/** Handle a click inside any mirror. Returns true when the click belonged to a mirror. */
export async function onMirrorClick(e, I) {
  const host = e.target.closest?.("[data-im-host]");
  if (!host) return false;
  const key = host.dataset.imHost;
  const st = stateFor(key);
  const s = SENTENCES.get(host.dataset.imSentence);
  if (!s) return false;
  if (e.target.closest("[data-im-hear]")) {
    if (session?.key === key) stopRecording();
    speak(s.text, { rate: 0.85 });
    return true;
  }
  if (e.target.closest("[data-im-rec]")) {
    if (session?.key === key) stopRecording();
    else await startRecording(host, I);
    return true;
  }
  if (e.target.closest("[data-im-play]")) {
    const url = st.attempts.at(-1)?.url;
    if (url) playRecording(url);
    return true;
  }
  if (e.target.closest("[data-im-clear]")) {
    clearAttempts(st);
    refresh(host, I, { focus: "[data-im-rec]" });
    announce(I.S("Your tries were cleared.", "Se borraron tus intentos."), { toast: false });
    return true;
  }
  const mode = e.target.closest("[data-im-mode]");
  if (mode) {
    disposeSession();
    st.mode = mode.dataset.imMode === "tap" ? "tap" : "mic";
    st.note = null;
    st.tap = null;
    refresh(host, I, { focus: st.mode === "tap" ? "[data-im-tap]" : "[data-im-rec]" });
    return true;
  }
  const tap = e.target.closest("[data-im-tap]");
  if (tap) {
    st.tap = Number(tap.dataset.imTap);
    refresh(host, I, { focus: `[data-im-tap="${st.tap}"]` });
    const fb = host.querySelector(".im-tap-fb");
    if (fb) announce(fb.textContent.trim(), { toast: false });
    return true;
  }
  return false;
}
