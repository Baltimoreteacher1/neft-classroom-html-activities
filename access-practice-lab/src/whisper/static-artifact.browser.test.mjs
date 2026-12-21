// Static production artifact smoke. Serves `dist/` when it has been built.
// `npm test` runs BEFORE `npm run build` in CI (predeploy-verify.yml), and a module Worker whose script 404s fires a bare
// `error` event ("Static Whisper worker error: (no message) at ?:0"), so with no build this test failed on every main run
// without ever reaching the model. The vendored files are copied into `dist/` verbatim (the bytes are compared below
// whenever both exist), so with no build the same files are served from the source tree.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const ROOT = new URL("../../../", import.meta.url).pathname;
const ORIGIN = "http://127.0.0.1:5195";
const COMMIT = "ff4177021cc41f7db950912b73ea4fdf7d01d8e7";
const VENDOR = "access-practice-lab/vendor/whisper";
const VENDOR_FILES = ["whisper-worker.js", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"];
const built = VENDOR_FILES.every((name) => existsSync(`${ROOT}dist/${VENDOR}/${name}`));
if (built) {
  for (const name of VENDOR_FILES) {
    assert.ok(readFileSync(`${ROOT}dist/${VENDOR}/${name}`).equals(readFileSync(`${ROOT}${VENDOR}/${name}`)), `dist/${VENDOR}/${name} must be the vendored file, byte for byte`);
  }
}
const outDir = built ? "dist" : ".";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--outDir", outDir, "--host", "127.0.0.1", "--port", "5195", "--strictPort"], {
  cwd: ROOT,
  // CI forces colour, which splits the address with escape codes ("127.0.0.1:\x1b[1m5195") and the ready check never matches.
  env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let log = "";
server.stdout.on("data", (data) => (log += data));
server.stderr.on("data", (data) => (log += data));
let browser;

try {
  await Promise.race([
    new Promise((resolve, reject) => {
      const ready = () => /127\.0\.0\.1:5195/.test(log) && resolve();
      server.stdout.on("data", ready);
      server.stderr.on("data", ready);
      server.once("exit", (code) => reject(new Error(`Vite preview exited ${code}: ${log}`)));
    }),
    new Promise((_, reject) => setTimeout(() => reject(new Error(`Vite preview did not start: ${log}`)), 20000)),
  ]);
  browser = await chromium.launch({ headless: true, args: ["--disable-background-networking"] });
  const page = await browser.newPage();
  const requests = [];
  page.on("request", (request) => requests.push({ method: request.method(), url: request.url(), body: request.postData() || "" }));
  await page.goto(`${ORIGIN}/access-practice-lab/index.html`, { waitUntil: "domcontentloaded" });
  const outcome = await page.evaluate(async (workerUrl) => {
    const worker = new Worker(workerUrl, { type: "module" });
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { worker.terminate(); reject(new Error("Static Whisper worker init timed out")); }, 600000);
      worker.onmessage = ({ data }) => {
        if (data.type === "error") { clearTimeout(timeout); worker.terminate(); reject(new Error(data.message)); }
        if (data.type === "result" && data.result === true) {
          clearTimeout(timeout);
          worker.terminate();
          resolve("ready");
        }
      };
      worker.onerror = (error) => { clearTimeout(timeout); worker.terminate(); reject(new Error(`Static Whisper worker error: ${error.message || "(no message)"} at ${error.filename || "?"}:${error.lineno || 0}`)); };
      worker.postMessage({ id: 1, type: "init" });
    });
  }, `${ORIGIN}/access-practice-lab/vendor/whisper/whisper-worker.js`);
  assert.equal(outcome, "ready");
  assert.ok(requests.some((request) => request.url.endsWith("/vendor/whisper/ort-wasm-simd-threaded.wasm")), "static worker must load same-origin ONNX WASM");
  const remote = requests.filter((request) => request.url.includes("huggingface.co/onnx-community/whisper-tiny"));
  assert.ok(remote.length, "static worker must fetch its model from Hugging Face after explicit smoke init");
  assert.equal(remote.some((request) => request.url.includes("/resolve/main/")), false, "no mutable main-branch model request is allowed");
  assert.ok(remote.every((request) => request.url.includes(COMMIT)), "every static model/config URL must use the exact immutable snapshot");
  assert.equal(requests.some((request) => request.method !== "GET" || request.body), false, "no non-GET or body egress is allowed");
  console.log(JSON.stringify({ result: "PASS", artifact: `${built ? "dist/" : ""}${VENDOR}/whisper-worker.js`, modelRequests: remote.length, sameOriginWasm: true, nonGetOrBodyRequests: 0 }, null, 2));
} finally {
  await browser?.close();
  server.kill("SIGTERM");
  await once(server, "exit").catch(() => {});
}
