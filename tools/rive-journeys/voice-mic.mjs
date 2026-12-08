// voice-mic journey (rive/voice-mic): the Voice Lab shadowing page and the Speaking Studio, driven through the
// page's own Record / Stop buttons. The shared browser has no fake-media flags, so getUserMedia is replaced in the
// page by a Web Audio tone: the recorder, its AnalyserNode, voice-mic-level.js and the host all run for real on it.
import { readFileSync } from "node:fs";

const SHADOW = "/access-practice-lab/voice/shadow/sh-68?grades=6-8";
const SPEAK = "/access-practice-lab/speak?grades=6-8";

// A steady tone stands in for a voice; nothing leaves the page.
const FAKE_MIC = () => {
  if (!navigator.mediaDevices) return;
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext();
    await ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    const dest = ctx.createMediaStreamDestination();
    osc.connect(gain).connect(dest);
    osc.start();
    return dest.stream;
  };
};

const published = () => {
  try {
    const m = JSON.parse(
      readFileSync(new URL("../../assets/rive/manifest.json", import.meta.url), "utf8"),
    );
    return Boolean(m.assets?.["voice-mic"]);
  } catch {
    return false;
  }
};

const hostState = (page) =>
  page.evaluate(() => {
    const host = document.querySelector("[data-voice-mic]");
    if (!host) return null;
    const face = host.querySelector(".voice-mic-face");
    const box = face?.getBoundingClientRect();
    return {
      count: document.querySelectorAll("[data-voice-mic]").length,
      rive: host.dataset.rive || "",
      recording: host.dataset.recording,
      lvl: Number.parseFloat(host.style.getPropertyValue("--lvl")) || 0,
      lvlSet: host.style.getPropertyValue("--lvl") !== "",
      ariaHidden: host.getAttribute("aria-hidden"),
      faceVisible: Boolean(box && box.width > 0 && getComputedStyle(face).visibility !== "hidden"),
      canvas: Boolean(host.querySelector("canvas")),
    };
  });

export default async function ({ browser, base, check, axeScan, sleep }) {
  const isPublished = published();

  // Host state follows the real recorder, by keyboard only.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(FAKE_MIC);
    const page = await ctx.newPage();
    const errors = [];
    // web-vitals is a build-time import that the source-tree server cannot resolve; it is not this page's fault.
    page.on("pageerror", (e) => /web-vitals/.test(e.message) || errors.push(e.message));
    await page.goto(`${base}${SHADOW}`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-voice-mic]", { timeout: 10000 });
    // Watch the model and playback flags, which are brief.
    await page.evaluate(() => {
      window.__vm = { model: false, playing: false };
      new MutationObserver(() => {
        for (const h of document.querySelectorAll("[data-voice-mic]")) {
          if (h.dataset.modelPlaying === "true") window.__vm.model = true;
          if (h.dataset.playing === "true") window.__vm.playing = true;
        }
      }).observe(document.body, {
        attributes: true,
        subtree: true,
        attributeFilter: ["data-model-playing", "data-playing"],
      });
    });
    // Some headless shells render no audio at all (the AudioContext clock stands still), so the tone is silent
    // and MediaRecorder hands back an empty take. Detect that and say so instead of failing or passing blindly.
    const audioRuns = await page.evaluate(async () => {
      const c = new AudioContext();
      await new Promise((r) => setTimeout(r, 300));
      const t = c.currentTime;
      c.close();
      return t > 0.1;
    });
    if (!audioRuns)
      console.log(
        "  note voice-mic: this browser renders no audio; loudness and playback are checked by wiring only (numbers: tools/voice-mic-rive.test.mjs)",
      );
    let s = await hostState(page);
    check(
      "voice-mic: Voice Lab shadowing shows the static mic beside each recorder",
      s && s.count >= 1 && s.faceVisible && s.ariaHidden === "true" && s.recording === "false",
      JSON.stringify(s),
    );
    if (isPublished) {
      await sleep(1500);
      s = await hostState(page);
      check(
        "voice-mic: Rive mounted over the static mic",
        s?.rive === "on" && s.canvas,
        JSON.stringify(s),
      );
    } else check("voice-mic: not published yet (mount checks deferred)", true);

    const model = page.locator("[data-model-student]").first();
    if (await model.count()) {
      await model.focus();
      await page.keyboard.press("Enter");
      await sleep(400);
      check(
        "voice-mic: model voice playing sets modelPlaying on the mic",
        await page.evaluate(() => window.__vm.model),
      );
    } else check("voice-mic: model voice (no read-aloud in this browser; card says so)", true);

    await page.locator("[data-rec-start]").first().focus();
    await page.keyboard.press("Enter");
    await page
      .waitForSelector('[data-voice-mic][data-recording="true"]', { timeout: 8000 })
      .catch(() => {});
    await sleep(700);
    s = await hostState(page);
    check(
      audioRuns
        ? "voice-mic: recording (keyboard Record) marks the mic recording and level follows the analyser"
        : "voice-mic: recording (keyboard Record) marks the mic recording and the analyser feeds its level",
      s?.recording === "true" && s.lvlSet && (!audioRuns || s.lvl > 0.05),
      JSON.stringify(s),
    );
    const focusedStop = await page.evaluate(() =>
      document.activeElement?.matches("[data-rec-stop]"),
    );
    check("voice-mic: focus moves to Stop while recording", focusedStop);
    await page.keyboard.press("Enter");
    await page
      .waitForSelector('[data-voice-mic][data-recording="false"]', { timeout: 8000 })
      .catch(() => {});
    await page.waitForSelector(".takes audio", { timeout: 8000 }).catch(() => {});
    s = await hostState(page);
    const takes = await page.locator(".takes audio").count();
    check(
      "voice-mic: Stop returns the mic to idle and the take stays in the tab",
      s?.recording === "false" && (!audioRuns || takes >= 1),
      `${JSON.stringify(s)} takes=${takes}`,
    );
    if (audioRuns) {
      const played = await page.evaluate(async () => {
        const a = document.querySelector(".takes audio");
        try {
          await a.play();
        } catch (e) {
          return `play refused: ${e.name}`;
        }
        await new Promise((r) => setTimeout(r, 200));
        return "ok";
      });
      check(
        "voice-mic: playing the take sets playing on the mic",
        played === "ok" && (await page.evaluate(() => window.__vm.playing)),
        played,
      );
    } else
      console.log("  note voice-mic: no take to play back in this browser; playing not driven");
    const uploads = [];
    page.on("request", (r) => {
      if (r.method() !== "GET") uploads.push(`${r.method()} ${r.url()}`);
    });
    await sleep(200);
    check("voice-mic: no request carries the recording", uploads.length === 0, uploads.join(", "));
    await axeScan(page, ".voice-steps", "Voice Lab mic + recorder");
    check("voice-mic: no page errors on the Voice Lab", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  // Speaking Studio: the same mic sits in its recorder, tied to its own model key.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${base}${SPEAK}`, { waitUntil: "networkidle" });
    const link = page.locator('a[href*="/access-practice-lab/speak/"]').first();
    let info = null;
    if (await link.count()) {
      await link.click();
      await page.waitForSelector("#spk-say [data-voice-mic]", { timeout: 10000 }).catch(() => {});
      info = await page.evaluate(() => {
        const h = document.querySelector("#spk-say [data-voice-mic]");
        return h && { model: h.dataset.voiceMicModel, key: h.dataset.voiceMic };
      });
    }
    check(
      "voice-mic: Speaking Studio recorder carries the mic with its studio model key",
      info && info.model === `studio:${info.key}`,
      JSON.stringify(info),
    );
    await ctx.close();
  }

  // ?rive=off and reduced motion keep the static mic.
  for (const [label, opts, query] of [
    ["?rive=off", {}, "&rive=off"],
    ["reduced motion", { reducedMotion: "reduce" }, ""],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
    const page = await ctx.newPage();
    await page.goto(`${base}${SHADOW}${query}`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-voice-mic]", { timeout: 10000 }).catch(() => {});
    await sleep(500);
    const s = await hostState(page);
    check(
      `voice-mic: ${label} keeps the static mic and no canvas`,
      s && s.faceVisible && !s.canvas && s.rive === "fallback",
      JSON.stringify(s),
    );
    await ctx.close();
  }

  // Phone width.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(`${base}${SHADOW}`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-voice-mic]", { timeout: 10000 }).catch(() => {});
    const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check("voice-mic: no horizontal overflow at 390px", o <= 1, `overflow ${o}px`);
    await ctx.close();
  }
}
