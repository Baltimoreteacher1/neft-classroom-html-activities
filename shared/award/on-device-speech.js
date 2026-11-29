// Privacy-first On-Device Speech Engine (Hard Rule 4: COPPA/FERPA).
// IMPORTANT: NEVER calls browser window.SpeechRecognition / webkitSpeechRecognition,
// because Chrome's implementation streams child audio to a cloud service.
// Instead:
//   1. Opt-in in-browser WASM/ONNX local model (e.g. Whisper-tiny or Vosk-small, lazy-loaded
//      only after explicit user opt-in; audio stays 100% in browser memory).
//   2. Record-only mode using local MediaRecorder (audio stays on device, never uploaded).
//   3. Always-available typed fallback.

const MODEL_OPTIN_KEY = "accessPracticeLab:v1:award:localSpeechOptIn";

export const SPEECH_MODES = {
  TYPED: "typed",
  RECORD_ONLY: "record-only",
  LOCAL_WASM: "local-wasm",
};

export function getLocalSpeechOptIn(store = globalThis.localStorage) {
  try {
    return store?.getItem?.(MODEL_OPTIN_KEY) === "1";
  } catch {
    return false;
  }
}

export function setLocalSpeechOptIn(enabled, store = globalThis.localStorage) {
  try {
    store?.setItem?.(MODEL_OPTIN_KEY, enabled ? "1" : "0");
  } catch {}
  return Boolean(enabled);
}

/**
 * Inspect what on-device speech capabilities exist right now without sending any audio off-device.
 */
export function detectOnDeviceCapabilities(env = globalThis) {
  const hasMediaRecorder =
    typeof env?.MediaRecorder === "function" && Boolean(env?.navigator?.mediaDevices?.getUserMedia);
  const hasWasm =
    typeof env?.WebAssembly === "object" && typeof env?.WebAssembly?.instantiate === "function";
  const hasAudioContext = typeof (env?.AudioContext || env?.webkitAudioContext) === "function";
  const optedIn = getLocalSpeechOptIn(env?.localStorage);
  return {
    cloudSpeechBlocked: true,
    hasMediaRecorder,
    hasWasm,
    hasAudioContext,
    localModelOptedIn: optedIn,
    recommendedMode:
      optedIn && hasWasm && hasMediaRecorder
        ? SPEECH_MODES.LOCAL_WASM
        : hasMediaRecorder
          ? SPEECH_MODES.RECORD_ONLY
          : SPEECH_MODES.TYPED,
  };
}

/**
 * Lightweight local audio recorder that keeps blobs strictly in memory on this device.
 */
export function createLocalRecorder(env = globalThis) {
  let mediaRecorder = null;
  let stream = null;
  let chunks = [];

  return {
    async start() {
      if (!env?.navigator?.mediaDevices?.getUserMedia) {
        return { ok: false, reason: "no-mic-api" };
      }
      try {
        stream = await env.navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        mediaRecorder = new env.MediaRecorder(stream);
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        mediaRecorder.start();
        return { ok: true };
      } catch (err) {
        return { ok: false, reason: err?.name || "mic-denied" };
      }
    },
    stop() {
      return new Promise((resolve) => {
        if (!mediaRecorder || mediaRecorder.state === "inactive") {
          resolve({ ok: false, blob: null, url: "" });
          return;
        }
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: mediaRecorder.mimeType || "audio/webm" });
          const url = typeof URL?.createObjectURL === "function" ? URL.createObjectURL(blob) : "";
          try {
            stream?.getTracks?.().forEach((t) => t.stop());
          } catch {}
          resolve({ ok: true, blob, url });
        };
        mediaRecorder.stop();
      });
    },
  };
}

/**
 * Extract normalized waveform amplitude buckets (0..1) from an AudioBuffer or Float32Array
 * entirely on-device, for Say It Right Studio playback comparison.
 */
export function computeWaveformBuckets(samples, bucketCount = 48) {
  if (!samples || !samples.length || bucketCount <= 0) return [];
  const step = Math.max(1, Math.floor(samples.length / bucketCount));
  const out = [];
  for (let i = 0; i < bucketCount; i++) {
    const start = i * step;
    const end = Math.min(samples.length, start + step);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const v = Math.abs(samples[j]);
      if (v > peak) peak = v;
    }
    out.push(Number(Math.min(1, peak).toFixed(3)));
  }
  return out;
}

/**
 * Simple on-device acoustic / transcript matcher for Minimal-Pair Duel when local WASM recognizer
 * is loaded or when using typed/simulated local transcript. Surfaces uncertainty instead of a harsh score.
 */
export function matchMinimalPairLocally(transcript, wordA, wordB) {
  const clean = String(transcript || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim();
  const a = String(wordA || "").toLowerCase();
  const b = String(wordB || "").toLowerCase();
  if (!clean) return { heard: null, confident: false, status: "uncertain" };
  const tokens = clean.split(/\s+/);
  if (tokens.includes(a) && !tokens.includes(b))
    return { heard: wordA, confident: true, status: "matched" };
  if (tokens.includes(b) && !tokens.includes(a))
    return { heard: wordB, confident: true, status: "matched" };
  return { heard: null, confident: false, status: "uncertain" };
}
