// Opt-in, browser-only transcription orchestration. The model adapter is injected so importing this module never
// loads ML code or downloads model files. Call transcribe() only from a learner-initiated control.
export const WHISPER_MODEL = Object.freeze({
  id: "onnx-community/whisper-tiny",
  revision: "ff4177021cc41f7db950912b73ea4fdf7d01d8e7",
  languages: Object.freeze(["en", "es"]),
  approximateDownloadMb: 60,
});

const transitions = Object.freeze({
  idle: ["loading"],
  loading: ["processing", "cancelled", "error"],
  processing: ["done", "cancelled", "error"],
  done: ["loading"],
  cancelled: ["loading"],
  error: ["loading"],
});

function abortError() {
  return new DOMException("Transcription cancelled", "AbortError");
}

/**
 * Create an opt-in transcriber. `loadModel` must perform only model/runtime GETs and local inference; audio and
 * transcript values are passed only in memory and are never stored or sent by this module.
 */
export function createLocalTranscriber({ loadModel, onState = () => {} } = {}) {
  if (typeof loadModel !== "function") throw new TypeError("loadModel is required");
  let state = "idle";
  let controller = null;
  let generation = 0;
  let modelPromise = null;

  function emit(next, detail = {}) {
    if (!transitions[state]?.includes(next)) return false;
    state = next;
    onState({ state, ...detail });
    return true;
  }

  async function transcribe(blob, language, { onProgress = () => {} } = {}) {
    if (!(blob instanceof Blob) || !blob.size) throw new TypeError("A non-empty audio Blob is required");
    if (!WHISPER_MODEL.languages.includes(language)) throw new RangeError("Choose English or Spanish");
    if (controller) throw new Error("Transcription is already running");

    const mine = ++generation;
    controller = new AbortController();
    const { signal } = controller;
    emit("loading", { progress: null });
    const current = () => mine === generation && !signal.aborted;
    const progress = (event) => {
      if (current()) onProgress(event);
    };

    try {
      // Model/runtime construction happens only on this explicit call; successful loading is reused in memory.
      modelPromise ||= Promise.resolve().then(() => loadModel({ signal, onProgress: progress, model: WHISPER_MODEL }));
      const model = await Promise.race([
        modelPromise,
        new Promise((_, reject) => signal.addEventListener("abort", () => reject(abortError()), { once: true })),
      ]);
      if (!current()) throw abortError();
      emit("processing");
      const result = await Promise.race([
        model.transcribe(blob, { language, signal }),
        new Promise((_, reject) => signal.addEventListener("abort", () => reject(abortError()), { once: true })),
      ]);
      if (!current()) throw abortError();
      const text = String(typeof result === "string" ? result : result?.text || "").trim();
      emit("done");
      return { text, language, scored: false, reviewed: false };
    } catch (error) {
      if (signal.aborted || error?.name === "AbortError") {
        if (state === "loading" || state === "processing") emit("cancelled");
        throw abortError();
      }
      modelPromise = null;
      emit("error", { error: String(error?.message || "Transcription failed") });
      throw error;
    } finally {
      if (mine === generation) controller = null;
    }
  }

  function cancel() {
    if (!controller) return false;
    controller.abort();
    generation += 1;
    controller = null;
    modelPromise = null;
    if (state === "loading" || state === "processing") emit("cancelled");
    return true;
  }

  function dispose() {
    cancel();
    generation += 1;
    const loaded = modelPromise;
    modelPromise = null;
    loaded?.then((model) => model?.dispose?.()).catch(() => {});
  }

  return Object.freeze({ transcribe, cancel, dispose, get state() { return state; } });
}
