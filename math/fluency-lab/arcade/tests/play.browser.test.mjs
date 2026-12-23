// Plays every 3D world from start to finish through real controls: 3D with and without motion, the flat board,
// a phone screen with the picture scrolled away, and a browser with no WebGL at all.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { REPO_ROOT } from "../../../../tools/lib/curriculum-source.mjs";

const shots = process.env.ARCADE_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const only = process.env.ARCADE_ONLY?.split(",");
const runs = process.env.ARCADE_RUNS?.split(",");
const root = process.env.ARCADE_ROOT || REPO_ROOT;
let server;
let base = process.env.ARCADE_BASE;
if (!base) {
  server = await createServer({ root, logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
  await server.listen();
  base = `http://127.0.0.1:${server.httpServer.address().port}`;
}
const url = `${base}/math/fluency-lab/arcade/`;
const state = (page) => page.evaluate(() => document.querySelector(".ar-game").__game.state());
const finished = (page) => page.locator("[data-again]").isVisible();
const click = (page, selector) => page.locator(selector).first().click();

const PLAY = {
  async glider(page) {
    for (let turn = 0; turn < 40 && !(await finished(page)); turn += 1) {
      await page.waitForFunction(() => document.querySelector("[data-again]") || document.querySelector(".ar-game").__game.state().busy === false);
      if (await finished(page)) break;
      const { right, index } = await state(page);
      await click(page, `[data-gate="${right}"]`);
      await page.waitForFunction((i) => document.querySelector("[data-again]") || document.querySelector(".ar-game").__game.state().index !== i, index);
    }
  },
  async builder(page) {
    for (let at = 0; at < 5; at += 1) {
      await page.waitForFunction((n) => { const s = document.querySelector(".ar-game").__game.state(); return s.at === n && !s.locked; }, at);
      await click(page, '[data-do="check"]');
      assert.equal((await state(page)).misses, 0, "an empty floor is not marked wrong");
      await page.evaluate(() => document.querySelector(".ar-game").__game.solve());
      await click(page, '[data-do="check"]');
    }
  },
  async hopper(page) {
    for (let number = 0; number < 6; number += 1) {
      await page.waitForFunction((n) => { const s = document.querySelector(".ar-game").__game.state(); return s.number === n && !s.busy; }, number);
      for (const card of (await state(page)).best) await click(page, `[data-card="${card}"]`);
      await click(page, "[data-go]");
    }
  },
  async fusion(page) {
    for (let drops = 0; drops < 200 && !(await finished(page)); drops += 1) {
      await page.waitForFunction(() => document.querySelector("[data-again]") || document.querySelector(".ar-game").__game.state().busy === false);
      if (await finished(page)) break;
      const s = await state(page);
      const partner = (v) => v !== undefined && Math.abs((s.op === "+" ? s.now.value + v : s.now.value * v) - s.goal) < 1e-9;
      const heights = s.board.map((c) => c.length);
      let col = heights.findIndex((h, c) => h < 6 && [s.board[c][h - 1], s.board[c - 1]?.[h], s.board[c + 1]?.[h]].some(partner));
      if (col < 0) col = heights.indexOf(Math.min(...heights));
      await click(page, `[data-col="${col}"]`);
    }
  },
  async island(page) {
    for (let chest = 0; chest < 6; chest += 1) {
      await page.waitForSelector(`[data-chest="${chest}"]:not(:disabled)`);
      await click(page, `[data-chest="${chest}"]`);
      await page.waitForFunction((n) => document.querySelector(".ar-game").__game.state().near === n && document.querySelector("[data-lock]"), chest);
      const { answer, choice } = await state(page);
      if (await page.locator("#ar-in").count()) {
        await page.fill("#ar-in", String(answer));
        await page.locator("#ar-in").press("Enter");
      } else await click(page, `[data-pick="${choice}"]`);
    }
  },
  async claim(page) {
    await click(page, '[data-mode="0"]');
    for (let turn = 0; turn < 30 && !(await finished(page)); turn += 1) {
      await page.waitForFunction(() => {
        const s = document.querySelector(".ar-game").__game.state();
        return document.querySelector("[data-again]") || (s.who === 1 && s.phase === "place");
      });
      if (await finished(page)) break;
      let s = await state(page);
      const [l, w] = s.footprints[0];
      if (s.roll.mode === "area") {
        for (const [k, want] of [l, w].entries()) {
          while ((await state(page)).shape[k] !== want) await click(page, `[data-side="${k},${(await state(page)).shape[k] < want ? 1 : -1}"]`);
        }
      } else if (s.shape[0] !== l) await click(page, "[data-turn]");
      s = await state(page);
      const keys = [...Array(Math.max(0, s.open[0] - s.spot[0])).fill("Right"), ...Array(Math.max(0, s.spot[0] - s.open[0])).fill("Left"), ...Array(Math.max(0, s.open[1] - s.spot[1])).fill("Down"), ...Array(Math.max(0, s.spot[1] - s.open[1])).fill("Up")];
      for (const key of keys) await click(page, `[data-nudge="Arrow${key}"]`);
      await click(page, "[data-place]");
      if (await page.locator("#ar-in").count()) {
        await page.fill("#ar-in", String(s.area));
        await page.locator("#ar-in").press("Enter");
      }
      await page.waitForFunction((t) => document.querySelector("[data-again]") || document.querySelector(".ar-game").__game.state().turn !== t || document.querySelector(".ar-game").__game.state().who !== 1, s.turn);
    }
  },
};

const RUNS = [
  { name: "motion", viewport: { width: 1280, height: 800 }, grade: 4 },
  { name: "calm", viewport: { width: 1280, height: 800 }, grade: 6, reducedMotion: "reduce" },
  { name: "flat", viewport: { width: 390, height: 780 }, grade: 2, flat: true, reducedMotion: "reduce" },
  { name: "phone", viewport: { width: 390, height: 640 }, grade: 8 },
  // Headless browsers pick the basic tier on their own, so the full effect pipeline is asked for by name.
  { name: "full", viewport: { width: 640, height: 480 }, grade: 4, quality: "full" },
  { name: "nowebgl", viewport: { width: 320, height: 700 }, grade: 0, noWebgl: true, lang: "es", reducedMotion: "reduce" },
];

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const failures = [];
try {
  for (const run of RUNS.filter((r) => !runs || runs.includes(r.name))) {
    for (const id of Object.keys(PLAY).filter((k) => !only || only.includes(k))) {
      const page = await browser.newPage({ viewport: run.viewport, reducedMotion: run.reducedMotion, serviceWorkers: "block", hasTouch: run.viewport.width < 500 });
      page.setDefaultTimeout(90000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      if (run.noWebgl) await page.addInitScript(() => {
        const real = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return String(kind).includes("webgl") ? null : real.call(this, kind, ...rest); };
      });
      const label = `${run.name}/${id}`;
      const started = Date.now();
      try {
        await page.goto(`${url}?grade=${run.grade}&lang=${run.lang || "en"}${run.quality ? `&quality=${run.quality}` : ""}#play=${id}`, { waitUntil: "load", timeout: 120000 });
        await page.waitForSelector(`.ar-game[data-world="${id}"][data-ready]`);
        const toggle = page.locator("[data-flat]");
        if (run.flat && (await toggle.count()) && (await toggle.isVisible())) await toggle.click();
        await PLAY[id](page);
        await page.waitForSelector("[data-again]");
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(wide <= 0, `no sideways scrolling (${wide}px over)`);
        if (shots) await page.screenshot({ path: `${shots}/${run.name}-${id}.png`, timeout: 120000 });
        assert.deepEqual(errors, []);
        console.log("ok", label, `${Math.round((Date.now() - started) / 1000)}s`);
      } catch (error) {
        const where = await page.evaluate(() => JSON.stringify(document.querySelector(".ar-game")?.__game?.state?.())).catch(() => "");
        failures.push(label);
        console.log("FAIL", label, error.message.split("\n").slice(0, 14).join(" | "), where, errors.slice(0, 3));
        if (shots) await page.screenshot({ path: `${shots}/fail-${run.name}-${id}.png`, timeout: 120000 }).catch(() => {});
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
  await server?.close();
}
assert.deepEqual(failures, [], "every world plays to the end");
console.log("arcade play-through: all passed");
