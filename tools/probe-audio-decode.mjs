import { readFileSync } from "node:fs";
import { chromium } from "playwright";
const b64 = readFileSync("access-practice-lab/tests/fixtures/whisper/synthetic-en.wav").toString("base64");
const browser = await chromium.launch({ headless: true, args: ["--disable-background-networking"] });
const page = await browser.newPage();
await page.goto("about:blank");
console.log(await page.evaluate(async (b64) => {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const ctx = new AudioContext();
  const buf = await ctx.decodeAudioData(bytes.buffer.slice(0));
  const ch = buf.getChannelData(0);
  let s = 0; for (const v of ch) s += v * v;
  return JSON.stringify({ rate: buf.sampleRate, len: buf.length, dur: buf.duration, rms: Math.sqrt(s / ch.length), cores: navigator.hardwareConcurrency, ua: navigator.userAgent });
}, b64));
await browser.close();
