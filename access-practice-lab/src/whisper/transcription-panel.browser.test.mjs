// Real ACCESS route + local-only Whisper smoke/performance test. Run: node access-practice-lab/src/whisper/transcription-panel.browser.test.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";

const ROOT = new URL("../../../", import.meta.url).pathname;
const ORIGIN = "http://127.0.0.1:5194";
const BASE = "/access-practice-lab/voice/retell/water-filter?grades=6-8";
const COMMIT = "ff4177021cc41f7db950912b73ea4fdf7d01d8e7";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5194", "--strictPort"], {
  cwd: ROOT,
  // CI forces colour, which splits the address with escape codes ("127.0.0.1:\x1b[1m5195") and the ready check never matches.
  env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (data) => (serverLog += data));
server.stderr.on("data", (data) => (serverLog += data));
let browser;

async function enterRoute(page, lang) {
  const query = lang === "es" ? "&whisperTestSpeech=es" : "&whisperTestSpeech=en";
  await page.goto(`${ORIGIN}/access-practice-lab/index.html`, { waitUntil: "domcontentloaded" });
  await page.evaluate((path) => {
    history.replaceState({}, "", path);
    dispatchEvent(new PopStateEvent("popstate"));
  }, `${BASE}${query}`);
  await page.locator('input[data-retell-mode][value="rehearsal"]').check();
  await page.getByRole("button", { name: "Check my microphone" }).click();
  await page.waitForFunction(() => document.querySelector(".acc-mic")?.dataset.state === "ready", null, { timeout: 10000 });
  await page.getByRole("button", { name: /Start planning/ }).click();
  await page.getByRole("button", { name: /Start recording now/ }).click();
  await page.waitForFunction(() => document.querySelector(".acc-speak")?.dataset.state === "RECORDING");
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Stop recording" }).click();
  await page.waitForFunction(() => document.querySelector(".acc-speak")?.dataset.state === "REVIEWING", null, { timeout: 15000 });
  await page.locator(".acc-local-transcription").waitFor({ state: "visible" });
}

try {
  await Promise.race([
    new Promise((resolve, reject) => {
      const ready = () => /Local:.*5194/.test(serverLog) && resolve();
      server.stdout.on("data", ready);
      server.stderr.on("data", ready);
      server.once("exit", (code) => reject(new Error(`Vite exited ${code}: ${serverLog}`)));
    }),
    new Promise((_, reject) => setTimeout(() => reject(new Error(`Vite did not start: ${serverLog}`)), 20000)),
  ]);
  browser = await chromium.launch({ headless: true, args: ["--disable-background-networking"] });
  const context = await browser.newContext();
  const page = await context.newPage();
  const observed = [];
  page.on("request", (request) => observed.push({ method: request.method(), url: request.url(), body: request.postData() || "" }));
  page.on("response", (response) => {
    const url = response.url();
    if (url.includes("huggingface.co") || url.includes("xethub") || url.includes("/vendor/whisper/")) {
      const headers = response.headers();
      const size = Number(headers["x-linked-size"] || headers["content-length"] || 0);
      observed.push({ asset: url, bytes: size });
    }
  });
  page.on("websocket", (socket) => observed.push({ websocket: socket.url() }));
  await page.addInitScript(() => {
    const mediaDevices = navigator.mediaDevices;
    class SyntheticRecorder extends EventTarget {
      constructor() { super(); this.state = "inactive"; this.mimeType = "audio/wav"; }
      static isTypeSupported() { return false; }
      start() { this.state = "recording"; }
      stop() {
        if (this.state === "inactive") return;
        this.state = "inactive";
        setTimeout(() => {
          this.dispatchEvent(new BlobEvent("dataavailable", { data: window.__speechFixtureBlob }));
          this.dispatchEvent(new Event("stop"));
        }, 0);
      }
    }
    Object.defineProperty(window, "MediaRecorder", { configurable: true, value: SyntheticRecorder });
    Object.defineProperty(mediaDevices, "getUserMedia", {
      configurable: true,
      value: async () => {
        const lang = new URL(location.href).searchParams.get("whisperTestSpeech") || "en";
        const path = `/access-practice-lab/tests/fixtures/whisper/synthetic-${lang}.wav`;
        const bytes = await (await fetch(path)).arrayBuffer();
        window.__speechFixtureBlob = new Blob([bytes], { type: "audio/wav" });
        const ctx = new AudioContext();
        await ctx.resume();
        const destination = ctx.createMediaStreamDestination();
        const oscillator = ctx.createOscillator();
        oscillator.frequency.value = 440;
        oscillator.connect(destination);
        oscillator.start();
        return destination.stream;
      },
    });
  });

  // Fresh browser context and cache make this a first-use route check.
  await enterRoute(page, "en");
  const startButton = page.getByRole("button", { name: /Download and transcribe on this device/ });
  assert.equal(await startButton.isVisible(), true, "the model must load only after the learner presses the labelled control");
  assert.match(await page.locator(".acc-local-transcription p").first().textContent(), /60 MB.*Hugging Face/);
  assert.equal(observed.some((request) => request.url?.includes("huggingface.co/onnx-community/whisper-tiny")), false, "model requests must wait for explicit learner action");
  await page.addStyleTag({ content: ".lab-top, #labToast { display: none !important; }" });
  await page.locator(".acc-local-transcription").screenshot({ path: `${ROOT}/docs/language-page/screenshots/2026-12-01/access-whisper-opt-in.png` });

  const initStart = Date.now();
  await startButton.click();
  await page.getByRole("button", { name: /Cancel/ }).waitFor({ state: "visible" });
  await page.waitForFunction(() => document.querySelector(".acc-local-transcription")?.dataset.state === "processing", null, { timeout: 600000 });
  const initMs = Date.now() - initStart;
  // Cancel during actual CPU inference. The dedicated Worker is terminated, so WASM execution stops immediately.
  await page.getByRole("button", { name: /Cancel/ }).click();
  await page.getByRole("status").filter({ hasText: /Cancelled/ }).waitFor({ state: "visible" });
  assert.equal(await page.locator("#acc-local-transcription-draft").isVisible(), false, "a cancelled result must not populate a transcript");

  await page.getByRole("button", { name: /Download and transcribe on this device/ }).click();
  await page.getByRole("status").filter({ hasText: /Transcribing locally on this device/ }).waitFor({ state: "visible", timeout: 600000 });
  const englishInferenceStart = Date.now();
  await page.waitForFunction(() => document.querySelector("#acc-local-transcription-draft")?.hidden === false, null, { timeout: 180000 });
  const englishInferenceMs = Date.now() - englishInferenceStart;
  const draft = page.locator("#acc-local-transcription-draft");
  const english = (await draft.inputValue()).toLowerCase();
  assert.match(english, /seed|plant|water|sunlight/, `synthetic English speech should be recognized, got: ${english}`);
  await draft.fill("The seed grew into a strong plant.");
  await page.getByRole("button", { name: /I reviewed this draft/ }).click();
  assert.match(await page.locator(".acc-local-transcription [role=status]").textContent(), /still unscored/i);
  await page.locator(".acc-local-transcription").screenshot({ path: `${ROOT}/docs/language-page/screenshots/2026-12-01/access-whisper-reviewed.png` });

  await enterRoute(page, "es");
  await page.locator("#acc-local-transcription-language").selectOption("es");
  await page.getByRole("button", { name: /Download and transcribe on this device/ }).click();
  await page.getByRole("status").filter({ hasText: /Transcribing locally on this device/ }).waitFor({ state: "visible", timeout: 180000 });
  const spanishInferenceStart = Date.now();
  await page.waitForFunction(() => document.querySelector("#acc-local-transcription-draft")?.hidden === false, null, { timeout: 180000 });
  const spanishInferenceMs = Date.now() - spanishInferenceStart;
  const spanish = (await page.locator("#acc-local-transcription-draft").inputValue()).toLowerCase();
  assert.match(spanish, /semilla|agua|crecer|planta/, `synthetic Spanish speech should be recognized, got: ${spanish}`);

  const forbiddenRequests = observed.filter((request) => request.method && (request.method !== "GET" || request.body.length));
  assert.deepEqual(forbiddenRequests, [], "audio and transcript must not be sent in a request body");
  assert.deepEqual(observed.filter((request) => request.websocket && !request.websocket.startsWith("ws://127.0.0.1:5194/")), [], "no external WebSocket may carry learner content");
  assert.equal(observed.some((request) => request.url?.includes(encodeURIComponent("The seed grew into a strong plant."))), false, "transcript must not be placed in a request URL");
  const wasmResponses = observed.filter((request) => request.asset?.includes("/vendor/whisper/"));
  assert.ok(wasmResponses.some((request) => request.asset.endsWith("ort-wasm-simd-threaded.wasm")), "the same-origin ONNX WASM binary must load");
  const pinnedRequests = observed.filter((request) => request.url?.includes(COMMIT));
  assert.ok(pinnedRequests.length, "model files must come from the pinned snapshot revision");
  assert.equal(observed.some((request) => request.url?.includes("/resolve/main/")), false, "no mutable main-branch model request is allowed");
  const persisted = await page.evaluate(() => {
    const values = [localStorage, sessionStorage].flatMap((store) => Object.keys(store).map((key) => store.getItem(key) || ""));
    return values.some((value) => value.includes("The seed grew into a strong plant."));
  });
  assert.equal(persisted, false, "transcripts must remain in memory, not browser key/value storage");
  assert.match(await page.locator("#acc-local-transcription-note").textContent(), /unscored/i);

  const modelResponses = observed.filter((request) => request.asset?.includes("onnx-community/whisper-tiny") || request.asset?.includes("xethub"));
  const transferBytes = modelResponses.reduce((sum, request) => sum + request.bytes, 0);
  console.log(JSON.stringify({
    result: "PASS",
    route: "/access-practice-lab/voice/retell/water-filter",
    english,
    spanish,
    cancelledInference: true,
    modelInitMs: initMs,
    englishCpuInferenceMs: englishInferenceMs,
    spanishCpuInferenceMs: spanishInferenceMs,
    observedModelAndWasmBytes: transferBytes,
    modelAndWasmResponses: modelResponses.concat(wasmResponses).map(({ asset, bytes }) => ({ asset, bytes })),
    forbiddenEgressRequests: forbiddenRequests.length,
    transcriptPersisted: persisted,
  }, null, 2));
} finally {
  await browser?.close();
  server.kill("SIGTERM");
  await once(server, "exit").catch(() => {});
}
