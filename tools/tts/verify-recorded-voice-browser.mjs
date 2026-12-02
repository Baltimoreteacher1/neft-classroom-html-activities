#!/usr/bin/env node
/**
 * verify-recorded-voice-browser.mjs: the Recorded voice choice, driven in a real browser.
 *
 * Serves the Language Page front layer with tools/lp/server.mjs, whose /audio/ route is the real
 * functions/audio Pages Function reading the rendered clips from $AWS_CREDITS_STATE/tts (or --audio-dir).
 * Checks, on a practice page with sample-answer buttons (data-say):
 *   1. the access profile panel's Voice list offers "Recorded voice", never selected by default;
 *   2. with the default (device) voice, a read-aloud button speaks with the device voice and requests no clip;
 *   3. choosing Recorded voice saves it in lp:a11y, and the same button plays /audio/<key>.mp3 (HTTP 200,
 *      audio/mpeg, immutable cache) with the audio element actually advancing, and no device speech;
 *   4. text with no clip falls back to the device voice, with the Recorded voice choice still on, and the
 *      browser never requests it (the clip index answers first: no 404 in the console);
 *   5. choosing a device voice again returns to device speech; no console errors throughout;
 *   6. the same choice in the ACCESS lab: the panel's "Hear a sample" plays the sample clip.
 * A missing browser or no rendered clip is reported and exits 3 (never a silent pass).
 *
 *   node tools/tts/verify-recorded-voice-browser.mjs [--audio-dir <dir>]
 */
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { ttsKey } from "../../assets/tts/tts-key.js";
import { onRequest as audioRoute } from "../../functions/audio/[name].js";
import { serveAccess } from "../lib/access-serve.mjs";
import { startServer } from "../lp/server.mjs";

const require = createRequire(import.meta.url);
const arg = (n, d) => {
  const i = process.argv.indexOf(n);
  return i < 0 ? d : process.argv[i + 1];
};
const audioDir =
  arg("--audio-dir") ||
  join(process.env.AWS_CREDITS_STATE || join(homedir(), "neft-backups", "aws-credits"), "tts");
const PAGE = "/practice/grades-2-3/speaking/morning-at-school/";
const SAY = "Bus. School. Kids.";
const mp3 = `${ttsKey(SAY, "en-US")}.mp3`;
if (!existsSync(join(audioDir, mp3))) {
  console.error(`SKIP: clip for "${SAY}" is not rendered in ${audioDir}`);
  process.exit(3);
}

let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("SKIP: playwright is not installed");
  process.exit(3);
}
// A free port: other sessions run local servers on this machine.
const port = await new Promise((resolve) => {
  const probe = createServer().listen(0, "127.0.0.1", () => {
    const { port: p } = probe.address();
    probe.close(() => resolve(p));
  });
});
const { server, base } = await startServer({ port, audioDir });
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures.push(what);
};

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  await ctx.addInitScript(() => {
    window.__spoken = [];
    const synth = {
      speaking: false,
      pending: false,
      getVoices: () => [],
      addEventListener() {},
      cancel() {},
      resume() {},
      speak(u) {
        window.__spoken.push(u.text);
        setTimeout(() => u.onend?.({}), 20);
      },
    };
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
    // Remember the element a clip plays on (the player's element is detached from the page).
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...a) {
      if (!this.src.startsWith("blob:")) window.__clipEl = this;
      return play.apply(this, a);
    };
  });
  const page = await ctx.newPage();
  const errors = [];
  // Every failed request is an error: with the clip index, no text without a clip is ever requested. Two things
  // only the local servers do are not the feature's: there is no /api here (the signals beacon 404s), and the
  // lab's dev server does not map the bare "web-vitals" import.
  const localOnly = (text) => /\/api\/signals\/|"web-vitals"/.test(text);
  // The console line for a failed request has no URL; the response listener below reports each one by URL.
  const logged = (m) => m.type() === "error" && !/^Failed to load resource/.test(m.text());
  page.on("console", (m) => logged(m) && !localOnly(m.text()) && errors.push(m.text()));
  page.on(
    "response",
    (r) => r.status() >= 400 && !localOnly(r.url()) && errors.push(`${r.status()} ${r.url()}`),
  );
  page.on("pageerror", (e) => !localOnly(e.message) && errors.push(e.message));
  const clipRequests = [];
  const clipResponses = [];
  page.on("request", (r) => /\/audio\//.test(r.url()) && clipRequests.push(r.url()));
  page.on("response", (r) => /\/audio\//.test(r.url()) && clipResponses.push(r));
  const openPanel = async (p) => {
    await p.locator("[data-a11y-open]").first().click();
    await p.locator("dialog.a11y-dialog").waitFor({ state: "visible" });
  };
  const closePanel = (p) => p.keyboard.press("Escape");
  const savedVoice = (p, key = "voice") =>
    p.evaluate((k) => JSON.parse(localStorage.getItem("lp:a11y") || "{}")[k] || "", key);

  await page.goto(`${base}${PAGE}`);
  await page.locator("summary").first().click();
  const say = page.locator(`[data-say="${SAY}"]`);
  await openPanel(page);
  const options = await page
    .locator("#a11y-voice option")
    .evaluateAll((os) =>
      os.map((o) => ({ value: o.value, text: o.textContent, selected: o.selected })),
    );
  const rec = options.find((o) => o.value === "recorded");
  check(
    Boolean(rec),
    `Voice list offers Recorded voice (${options.map((o) => o.value).join(", ")})`,
  );
  check(!rec?.selected, "Recorded voice is not selected by default");
  await closePanel(page);

  await say.click();
  await page.waitForTimeout(300);
  check(
    (await page.evaluate(() => window.__spoken)).includes(SAY),
    "default: the device voice speaks the text",
  );
  check(clipRequests.length === 0, "default: no clip is requested");

  await openPanel(page);
  await page.selectOption("#a11y-voice", "recorded");
  check(
    (await savedVoice(page)) === "recorded",
    "choosing Recorded voice saves it (lp:a11y.voice)",
  );
  await closePanel(page);
  await page.evaluate(() => {
    window.__spoken.length = 0;
  });
  await say.click();
  await page.waitForTimeout(1200);
  const clip = clipResponses.find((r) => r.url().endsWith(mp3));
  check(
    Boolean(clip) && clip.status() === 200,
    "Recorded voice: the clip is fetched with HTTP 200",
  );
  check(clip?.headers()["content-type"] === "audio/mpeg", "clip is served as audio/mpeg");
  check(/immutable/.test(clip?.headers()["cache-control"] || ""), "clip is cached as immutable");
  check(
    (await page.evaluate(() => window.__spoken.length)) === 0,
    "Recorded voice: the device voice does not also speak",
  );
  const played = await page.evaluate(() => ({
    src: window.__clipEl?.src || "",
    time: window.__clipEl?.currentTime || 0,
    error: window.__clipEl?.error?.message || "",
    duration: window.__clipEl?.duration || 0,
  }));
  check(
    played.src.endsWith(mp3) && !played.error,
    "the audio element loaded the clip without error",
  );
  check(
    played.time > 0 && played.duration > 0.5,
    `the clip really played (${played.time.toFixed(2)}s of ${played.duration.toFixed(2)}s)`,
  );

  // Text with no clip: the device voice reads it, with Recorded voice still chosen, and nothing is requested.
  const NONE = "A sentence that was never rendered as a clip.";
  const requestsBefore = clipRequests.length;
  await page.evaluate(async (text) => {
    await window.lpA11y.loadExtras();
    await window.lpA11y.speak(text, { lang: "en" });
  }, NONE);
  check(
    (await page.evaluate(() => window.__spoken)).includes(NONE),
    "no clip for this text: falls back to the device voice",
  );
  check(
    clipRequests.length === requestsBefore,
    "no clip for this text: nothing is requested (no 404)",
  );

  await openPanel(page);
  await page.selectOption("#a11y-voice", "");
  await closePanel(page);
  const before = clipRequests.length;
  await page.evaluate(() => {
    window.__spoken.length = 0;
  });
  await say.click();
  await page.waitForTimeout(300);
  check(
    (await page.evaluate(() => window.__spoken)).includes(SAY),
    "back to a device voice: it speaks again",
  );
  check(clipRequests.length === before, "back to a device voice: no new clip request");

  // ACCESS Practice Lab: the Reading voice panel offers Recorded voice, and its Hear button plays the sample clip.
  const lab = await serveAccess({ port: 0 });
  const labBase = `http://localhost:${lab.server.address().port}`;
  const labPage = await ctx.newPage();
  const labClips = [];
  await labPage.route("**/audio/*", async (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    const out = await audioRoute({
      request: new Request(route.request().url()),
      env: {
        DOWNLOADS: {
          async get(key) {
            const file = join(audioDir, key.replace(/^audio\//, ""));
            if (!existsSync(file)) return null;
            const body = readFileSync(file);
            return { body, size: body.length, httpEtag: '"x"' };
          },
        },
      },
      params: { name },
    });
    labClips.push(`${out.status} ${name}`);
    await route.fulfill({
      status: out.status,
      headers: Object.fromEntries(out.headers),
      body: Buffer.from(await out.arrayBuffer()),
    });
  });
  const labErrors = [];
  labPage.on("console", (m) => logged(m) && !localOnly(m.text()) && labErrors.push(m.text()));
  labPage.on("pageerror", (e) => !localOnly(e.message) && labErrors.push(e.message));
  await labPage.goto(`${labBase}/access-practice-lab/`);
  await openPanel(labPage);
  const labOptions = await labPage
    .locator("#a11y-voice option")
    .evaluateAll((os) => os.map((o) => o.value));
  check(labOptions.includes("recorded"), "Lab panel offers Recorded voice (English)");
  check(
    (
      await labPage.locator("#a11y-voiceEs option").evaluateAll((os) => os.map((o) => o.value))
    ).includes("recorded"),
    "and for Spanish",
  );
  check(
    (await savedVoice(labPage)) !== "recorded",
    "Recorded voice is not the default in the lab either",
  );
  await labPage.selectOption("#a11y-voice", "recorded");
  await labPage.locator("[data-a11y-hear]").click();
  await labPage.waitForTimeout(1500);
  const sample = `${ttsKey("Hello! This is how I will read to you.", "en-US")}.mp3`;
  check(
    labClips.some((c) => c === `200 ${sample}`),
    `Hear a sample plays the sample clip (${labClips.join(", ") || "no request"})`,
  );
  await labPage.selectOption("#a11y-voice", "");
  const seen = labClips.length;
  await labPage.locator("[data-a11y-hear]").click();
  await labPage.waitForTimeout(500);
  check(labClips.length === seen, "choosing Automatic again requests no clip");
  check(
    labErrors.length === 0,
    `lab: no console errors${labErrors.length ? `: ${labErrors[0]}` : ""}`,
  );
  await lab.server.close?.();
  check(errors.length === 0, `no console errors${errors.length ? `: ${errors[0]}` : ""}`);
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.error(`${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("recorded voice: all browser checks passed");
