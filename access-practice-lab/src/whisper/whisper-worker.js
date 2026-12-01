// Runs model download/setup and ONNX inference off the UI thread. Terminating this worker is the hard cancel path.
import { env, pipeline } from "@huggingface/transformers";
import { WHISPER_MODEL } from "./local-transcription.js";

const WASM_ROOT = "/access-practice-lab/vendor/whisper/";
let asr = null;

function trackAssetDownloads(onProgress) {
  const original = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init = {}) => {
    const requestUrl = new URL(typeof input === "string" || input instanceof URL ? input : input.url, self.location.href);
    const remoteModel = requestUrl.origin === "https://huggingface.co" && requestUrl.pathname.startsWith("/onnx-community/whisper-tiny/resolve/");
    const localWasm = requestUrl.origin === self.location.origin && requestUrl.pathname.startsWith(WASM_ROOT);
    const headers = new Headers(init.headers || (typeof input !== "string" && !(input instanceof URL) ? input.headers : undefined));
    const response = await original(input, init);
    // Never count the registry's one-byte Range probes as model downloads.
    if ((!remoteModel && !localWasm) || headers.has("range") || !response.body || !response.ok) return response;
    const [forPipeline, forProgress] = response.body.tee();
    const reader = forProgress.getReader();
    const total = Number(response.headers.get("content-length") || 0);
    const file = decodeURIComponent(requestUrl.pathname.split("/").slice(-2).join("/"));
    (async () => {
      let loaded = 0;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          loaded += value.byteLength;
          onProgress({ status: "progress", file, loaded, total, progress: total ? (loaded / total) * 100 : null });
        }
      } catch {}
    })();
    return new Response(forPipeline, { status: response.status, statusText: response.statusText, headers: response.headers });
  };
}

env.backends.onnx.wasm.wasmPaths = {
  wasm: `${WASM_ROOT}ort-wasm-simd-threaded.wasm`,
  mjs: `${WASM_ROOT}ort-wasm-simd-threaded.mjs`,
};
env.backends.onnx.wasm.numThreads = 1;
env.allowLocalModels = false;
env.allowRemoteModels = true;
env.remoteHost = "https://huggingface.co/";
// Transformers.js 4.3.x has a default-main metadata probe during pipeline discovery; pin the template too,
// so even discovery and tokenizer/processor lookups resolve against the immutable commit.
env.remotePathTemplate = `{model}/resolve/${WHISPER_MODEL.revision}/`;
env.useBrowserCache = true;

self.onmessage = async ({ data }) => {
  try {
    if (data.type === "init") {
      trackAssetDownloads((progress) => self.postMessage({ type: "progress", progress }));
      const configUrl = `https://huggingface.co/${WHISPER_MODEL.id}/resolve/${WHISPER_MODEL.revision}/config.json`;
      const configResponse = await fetch(configUrl);
      if (!configResponse.ok) throw new Error(`Whisper model config download failed (${configResponse.status}).`);
      const pinnedConfig = await configResponse.json();
      asr = await pipeline("automatic-speech-recognition", WHISPER_MODEL.id, {
        revision: WHISPER_MODEL.revision,
        dtype: "q8",
        device: "wasm",
        config: pinnedConfig,
      });
      self.postMessage({ id: data.id, type: "result", result: true });
      return;
    }
    if (data.type === "transcribe") {
      if (!asr) throw new Error("The local speech model is not ready.");
      const result = await asr(data.samples, {
        language: data.language === "es" ? "spanish" : "english",
        task: "transcribe",
      });
      self.postMessage({ id: data.id, type: "result", result });
      return;
    }
    throw new Error("Unknown local transcription command.");
  } catch (error) {
    self.postMessage({ id: data.id, type: "error", message: String(error?.message || "Local transcription failed") });
  }
};
