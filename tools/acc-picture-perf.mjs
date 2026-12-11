#!/usr/bin/env node
// First-screen timing for the assessment simulator on the BUNDLED build (what production serves), cold cache,
// Chromebook profile: CPU 4x slowdown, "Fast 3G" (1.6 Mbps down, 750 kbps up, 562 ms RTT).
//   node tools/acc-picture-perf.mjs [dist]       run `npm run build` first
// Reports, per set, with ?pictures=off and on: ms until the intro's Start button is interactive (the first activity
// screen), ms from pressing Start until the first question is drawn, and JS/CSS bytes transferred.
import { chromium } from "playwright";
import { serveAccess } from "./lib/access-serve.mjs";

const root = process.argv[2] || "dist";
const { server, base } = await serveAccess({ root });
const browser = await chromium.launch();
const runs = 3;
const out = [];
for (const set of ["b35-listen-01", "b35-speak-01", "b35-read-01"]) {
  for (const flag of ["off", "on"]) {
    const t = [];
    for (let r = 0; r < runs; r++) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 562.5,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
      });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      let bytes = 0;
      cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
      const t0 = Date.now();
      await page.goto(`${base}/access-practice-lab/assess/${set}?mode=formative&pictures=${flag}`, {
        waitUntil: "commit",
      });
      await page.locator("[data-act=begin]:not([disabled])").waitFor({ timeout: 120000 });
      const ready = Date.now() - t0;
      const bytesIntro = bytes;
      const t1 = Date.now();
      await page.locator("[data-act=begin]").click();
      await page.locator(".acc-stem").waitFor({ timeout: 120000 });
      if (flag === "on") await page.locator(".has-pictures").waitFor();
      t.push({
        ready,
        toQuestion: Date.now() - t1,
        kbIntro: Math.round(bytesIntro / 1024),
        kbTotal: Math.round(bytes / 1024),
      });
      await ctx.close();
    }
    const med = (k) => t.map((x) => x[k]).sort((a, b) => a - b)[Math.floor(runs / 2)];
    out.push({
      set,
      pictures: flag,
      readyMs: med("ready"),
      startToQuestionMs: med("toQuestion"),
      kbIntro: med("kbIntro"),
      kbTotal: med("kbTotal"),
    });
  }
}
console.table(out);
await browser.close();
server.close();
