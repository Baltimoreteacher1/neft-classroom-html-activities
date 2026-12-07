// CI probe: transcribe the English fixture with three ways of producing 16 kHz samples and print each result.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
const ORIGIN = "http://127.0.0.1:5196";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", "5196", "--strictPort"], {
  env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"],
});
await new Promise((res) => { const f = (d) => /127\.0\.0\.1:5196/.test(String(d)) && res(); server.stdout.on("data", f); server.stderr.on("data", f); });
const b64 = readFileSync("access-practice-lab/tests/fixtures/whisper/synthetic-en.wav").toString("base64");
const browser = await chromium.launch({ headless: true, args: ["--disable-background-networking"] });
const page = await browser.newPage();
await page.goto(`${ORIGIN}/access-practice-lab/index.html`, { waitUntil: "domcontentloaded" });
const out = await page.evaluate(async (b64) => {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const worker = new Worker("/access-practice-lab/vendor/whisper/whisper-worker.js", { type: "module" });
  const call = (msg) => new Promise((resolve, reject) => {
    const id = Math.random();
    worker.onmessage = ({ data }) => { if (data.id === id) data.type === "error" ? reject(new Error(data.message)) : resolve(data.result); };
    worker.onerror = (e) => reject(new Error(e.message || "worker error"));
    worker.postMessage({ id, ...msg });
  });
  await call({ type: "init" });
  const variants = {};
  // A: what the product does (decode at the device rate, then resample through an OfflineAudioContext)
  { const ctx = new AudioContext(); const buf = await ctx.decodeAudioData(bytes.buffer.slice(0)); const off = new OfflineAudioContext(1, Math.ceil(buf.duration * 16000), 16000); const s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start(); variants.A = (await off.startRendering()).getChannelData(0); }
  // B: decode straight at 16 kHz
  { const off = new OfflineAudioContext(1, 1, 16000); const buf = await off.decodeAudioData(bytes.buffer.slice(0)); variants.B = buf.getChannelData(0).slice(); }
  // C: read the PCM directly
  { const dv = new DataView(bytes.buffer); let p = 12, data; while (p < bytes.length) { const id = String.fromCharCode(...bytes.slice(p, p + 4)); const size = dv.getUint32(p + 4, true); if (id === "data") { data = new Int16Array(bytes.buffer.slice(p + 8, p + 8 + size)); break; } p += 8 + size; } variants.C = Float32Array.from(data, (v) => v / 32768); }
  const res = {};
  for (const [k, samples] of Object.entries(variants)) {
    let s = 0; for (const v of samples) s += v * v;
    const r = await call({ type: "transcribe", language: "en", samples });
    res[k] = { len: samples.length, rms: Math.sqrt(s / samples.length), text: r.text };
  }
  return res;
}, b64);
console.log(JSON.stringify(out, null, 1));
await browser.close(); server.kill();
