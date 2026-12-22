#!/usr/bin/env node
// Real gameplay screenshots for the arcade page's Math Universe cards:
// assets/universe-shots/<id>.webp (640x360), one per game in registry.js.
// Every game is opened, started and moved for a moment in Chromium, so the card
// shows the game itself. Rerun after a game's look changes.
//
// Usage: node tools/universe/capture-shots.mjs [--only=ratio-rush,data-chase]
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GAMES } from "../../math/games/universe/registry.js";
import { launchBrowser, startStaticServer } from "../lib/lesson-gate-kit.mjs";

const sharp = createRequire(import.meta.url)("sharp");
const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const OUT = join(ROOT, "assets/universe-shots");
const only = (process.argv.find((a) => a.startsWith("--only=")) || "")
  .slice(7)
  .split(",")
  .filter(Boolean);
/** Ticks of travel before the picture, where the opening view is not the game's best. */
const TRAVEL = {
  "power-plant": 150,
  "balance-breakout": 120,
  "data-chase": 120,
  "ratio-rush": 200,
};

/**
 * The site shows no violet or indigo, and shaded navy in a photo of the canvas drifts there.
 * Move those pixels to the nearest allowed neighbour: blue ones to navy, reddish ones to terracotta.
 */
function grade(px) {
  for (let i = 0; i < px.length; i += 3) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    if (g >= r && g >= b) continue;
    const lo = Math.min(r, g, b);
    if (b >= r) px[i + 1] = Math.max(g, Math.round(lo + (b - lo) * 0.52));
    else if (b > g) px[i + 2] = g;
  }
  return px;
}

mkdirSync(OUT, { recursive: true });
const browser = await launchBrowser();
if (!browser) {
  console.error("FAIL no Chromium (set PW_CHROMIUM_PATH)");
  process.exit(1);
}
const server = await startStaticServer(ROOT);
const queue = GAMES.filter((g) => !only.length || only.includes(g.id));
async function worker() {
  for (let g = queue.shift(); g; g = queue.shift()) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`${server.base}${g.href}?seed=4242`, { waitUntil: "load" });
    await page.waitForFunction(() => window.__universe);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.waitForFunction(() => window.__universe.mode === "play");
    await page.evaluate((n) => window.__universe.stepFrames(n, 2), TRAVEL[g.id] || 30);
    await page.waitForTimeout(1500);
    const png = await page.screenshot();
    const { data, info } = await sharp(png)
      .resize(640, 360)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    await sharp(grade(data), { raw: { width: info.width, height: info.height, channels: 3 } })
      .webp({ quality: 82, smartSubsample: true })
      .toFile(join(OUT, `${g.id}.webp`));
    await page.close();
    console.log(`shot ${g.id}`);
  }
}
await Promise.all([worker(), worker(), worker()]);
await browser.close();
server.close?.();
process.exit(0);
