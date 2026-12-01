// Worker bridge imported only after the learner chooses local transcription.
function abortError() {
  return new DOMException("Transcription cancelled", "AbortError");
}

async function localAudio(blob) {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  const OfflineCtx = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!Ctx || !OfflineCtx) throw new Error("This browser cannot prepare audio for local transcription.");
  const ctx = new Ctx();
  try {
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    if (!buffer.duration || buffer.duration > 120) throw new Error("Choose a recording shorter than two minutes.");
    const rate = 16000;
    const offline = new OfflineCtx(1, Math.ceil(buffer.duration * rate), rate);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.connect(offline.destination);
    source.start();
    return (await offline.startRendering()).getChannelData(0);
  } finally {
    await ctx.close().catch(() => {});
  }
}

export async function loadWhisper({ signal, onProgress = () => {} } = {}) {
  if (typeof Worker !== "function") throw new Error("This browser does not support a local transcription worker.");
  const worker = new Worker("/access-practice-lab/vendor/whisper/whisper-worker.js", {
    type: "module",
    name: "access-whisper-local",
  });
  let sequence = 0;
  let stopped = false;
  const pending = new Map();
  const send = (type, payload = {}, transfer = []) => new Promise((resolve, reject) => {
    if (stopped || signal?.aborted) return reject(abortError());
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, type, ...payload }, transfer);
  });
  const stop = () => {
    if (stopped) return;
    stopped = true;
    worker.terminate();
    for (const { reject } of pending.values()) reject(abortError());
    pending.clear();
  };
  worker.onmessage = ({ data }) => {
    if (data.type === "progress") {
      onProgress(data.progress);
      return;
    }
    const request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (data.type === "error") request.reject(new Error(data.message));
    else request.resolve(data.result);
  };
  worker.onerror = (event) => {
    const error = new Error(event.message || "Local transcription worker failed");
    for (const { reject } of pending.values()) reject(error);
    pending.clear();
  };
  signal?.addEventListener("abort", stop, { once: true });
  try {
    await send("init");
    return {
      async transcribe(blob, { language, signal: inferSignal } = {}) {
        if (stopped || inferSignal?.aborted) throw abortError();
        const samples = await localAudio(blob);
        if (stopped || inferSignal?.aborted) throw abortError();
        return send("transcribe", { samples, language }, [samples.buffer]);
      },
      dispose: stop,
    };
  } catch (error) {
    stop();
    throw error;
  }
}
