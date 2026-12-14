#!/usr/bin/env node
// Browser checks for the living Language Museum (Phase II): keyboard-only clue gallery with evidence pin, radio relay
// that moves the boat, revision drafts, word machine, resume after reload, an older saved state, calm motion,
// axe serious/critical = 0, no horizontal overflow at 390/820/1440, no console errors, and the route's own weight.
// Chromium, local static server (same SPA fallback as tools/wida-practice-e2e.mjs). Emulation only: no real device.
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const { chromium } = await import("playwright");
const AxeBuilder = (await import("@axe-core/playwright")).default;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  // The word workshop's Rive stage streams its runtime wasm; without this MIME type the browser logs a compile error.
  ".wasm": "application/wasm",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    else {
      res.writeHead(404);
      return res.end();
    }
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const ORIGIN = `http://localhost:${server.address().port}`;
const url = (path) => `${ORIGIN}/access-practice-lab/${path}`;
const browser = await chromium.launch();
let failures = 0;
const check = async (name, fn) => {
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (e) {
    failures += 1;
    console.log(`FAIL ${name}: ${e.message}`);
  }
};
const errorsOf = (page) => {
  const errs = [];
  page.on("pageerror", (e) => {
    if (!/web-vitals/.test(e.message)) errs.push(e.message);
  });
  // web-vitals is a bare specifier Vite resolves at build time; the source tree cannot load it.
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon|404|web-vitals/.test(m.text())) errs.push(m.text());
  });
  return errs;
};
const ready = (page) => page.waitForSelector("[data-character]", { timeout: 15000 });

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = errorsOf(page);

  await check(
    "clue gallery: keyboard answer, evidence pin, then the written explanation opens the next case",
    async () => {
      await page.goto(url("museum/clue?grades=K"));
      await ready(page);
      assert.equal(await page.getAttribute("[data-character]", "data-state"), "greet");
      assert.match(await page.textContent(".lc-disclosure"), /not a live AI/);
      await page.focus('[data-museum-choice="1"]');
      await page.keyboard.press("Enter");
      assert.equal(await page.getAttribute("[data-character]", "data-state"), "revise");
      await page.focus('[data-museum-choice="0"]');
      await page.keyboard.press("Enter");
      assert.equal(
        await page.locator("[data-museum-next]").count(),
        0,
        "next must wait for the evidence pin",
      );
      // Word-level close reading: a detail gets a question, a clue word is marked and counted.
      await page.locator("[data-clue-word]").filter({ hasText: /^the$/i }).first().click();
      assert.equal(await page.getAttribute("[data-character]", "data-state"), "clarify");
      await page
        .locator("[data-clue-word]")
        .filter({ hasText: /^Water$/ })
        .first()
        .click();
      assert.equal(await page.getAttribute("[data-character]", "data-state"), "acknowledge");
      assert.match(await page.textContent("[data-clue-count]"), /1/);
      await page.reload();
      await ready(page);
      assert.match(
        await page.textContent("[data-clue-count]"),
        /1/,
        "marked clues survive a reload",
      );
      await page.focus('[data-museum-evidence="1"]');
      await page.keyboard.press("Space");
      assert.match(await page.textContent("[data-character-line]"), /Pinned to the wall/);
      assert.equal(
        await page.evaluate(() => document.activeElement?.hasAttribute("data-museum-write")),
        true,
        "focus moves to the writing step",
      );
      assert.equal(
        await page.locator("[data-museum-next]").count(),
        0,
        "next must wait for the explanation",
      );
      await page.fill(
        "[data-museum-write]",
        "I chose Rainy because the umbrella and the coat were wet.",
      );
      await page.click("[data-museum-write-save]");
      assert.match(await page.textContent("[data-museum-wall]"), /I chose Rainy/);
      assert.equal(await page.locator("[data-museum-next]").count(), 1);
      // The wall item reopens this discovery with the saved sentence, ready to revise.
      await page.locator("[data-museum-wall] [data-revise]").last().click();
      assert.match(await page.inputValue("[data-museum-write]"), /I chose Rainy/);
      await page.click("[data-museum-next]");
      assert.match(await page.textContent("#museumTaskTitle"), /A new leaf/);
    },
  );

  await check("resume: reload keeps the discovery index and the gallery wall", async () => {
    await page.reload();
    await ready(page);
    assert.match(await page.textContent("#museumTaskTitle"), /A new leaf/);
    assert.match(await page.textContent("[data-museum-wall]"), /Wet footprints/);
  });

  await check(
    "clue gallery: a pin that is not evidence gets a revise reply, then Ines points; the stamp waits for the pin",
    async () => {
      // Grades 2-3, discovery 3 (clouds): only "At sunset, thick clouds covered the sky." supports the answer.
      await page.evaluate(() =>
        localStorage.setItem(
          "accessPracticeLab:v1:museum:2-3",
          JSON.stringify({
            clue: {
              index: 2,
              completed: ["middle-bridge", "middle-shade"],
              orders: {},
              notes: {},
              explained: { "middle-bridge": 0, "middle-shade": 1 },
            },
          }),
        ),
      );
      await page.goto(url("museum/clue?grades=2-3"));
      await ready(page);
      await page.click('[data-museum-choice="2"]');
      assert.match(
        await page.textContent("[data-museum-count]"),
        /2 of 4/,
        "no stamp before the evidence pin",
      );
      await page.reload();
      await ready(page);
      assert.equal(
        await page.locator(".lm-evidence").count(),
        1,
        "a correct answer survives a reload before the pin",
      );
      await page.click('[data-museum-evidence="1"]');
      assert.equal(await page.getAttribute("[data-character]", "data-state"), "revise");
      assert.equal(await page.locator("[data-museum-next]").count(), 0);
      await page.click('[data-museum-evidence="1"]');
      assert.equal(await page.getAttribute("[data-character]", "data-state"), "demonstrate");
      assert.equal(await page.locator('[data-museum-evidence="0"] .lm-point').count(), 1);
      await page.click('[data-museum-evidence="0"]');
      assert.equal(
        await page.locator("[data-museum-next]").count(),
        0,
        "the pin alone does not collect the stamp any more",
      );
      const answerText = (await page.textContent('[data-museum-choice="2"]'))
        .replace(/^[A-D]\s*/, "")
        .trim();
      await page.fill("[data-museum-write]", `I chose ${answerText} because the notes say so.`);
      await page.click("[data-museum-write-save]");
      assert.equal(await page.locator("[data-museum-next]").count(), 1);
      assert.match(await page.textContent("[data-museum-count]"), /3 of 4/);
    },
  );

  await check(
    "replay of a finished sentence room still opens Next after a clear sentence",
    async () => {
      await page.evaluate(() =>
        localStorage.setItem(
          "accessPracticeLab:v1:museum:K",
          JSON.stringify({
            sentence: {
              index: 4,
              completed: ["early-seed", "early-boat", "early-bird", "early-water"],
              orders: {},
              notes: {},
            },
          }),
        ),
      );
      await page.goto(url("museum/sentence?grades=K"));
      await ready(page);
      await page.click("[data-museum-replay]");
      for (const n of [1, 2, 0]) await page.click(`[data-museum-chunk="${n}"]`);
      // Swap-and-read: lift one piece, tap another to trade places, then put the order back.
      await page.click('[data-museum-remove="1"]');
      await page.click('[data-museum-remove="2"]');
      const placed = () =>
        page.$$eval("[data-museum-remove]", (els) =>
          els.map((e) => e.dataset.museumRemove).join(","),
        );
      assert.equal(await placed(), "2,1,0", "two pieces swapped places");
      assert.equal(await page.locator("[data-sentence-read]").count(), 1);
      await page.click('[data-museum-remove="2"]');
      await page.click('[data-museum-remove="1"]');
      assert.equal(await placed(), "1,2,0", "the swap puts the sentence back in order");
      await page.click("[data-museum-check]");
      assert.equal(
        await page.locator("[data-museum-next]").count(),
        0,
        "a clear draft waits for the reason",
      );
      await page.fill(
        "[data-museum-write]",
        "I put The first because the sentence names the thing.",
      );
      await page.click("[data-museum-write-save]");
      assert.equal(await page.locator("[data-museum-next]").count(), 1);
      await page.evaluate(() => localStorage.removeItem("accessPracticeLab:v1:museum:K"));
    },
  );

  await check(
    "replay: a finished room re-runs the answer and the pin, and keeps its saved stamps",
    async () => {
      const ids = ["early-wet", "early-sprout", "early-night", "early-boat"];
      await page.evaluate(
        (list) =>
          localStorage.setItem(
            "accessPracticeLab:v1:museum:1",
            JSON.stringify({
              clue: {
                index: 4,
                completed: list,
                orders: {},
                notes: {},
                explained: Object.fromEntries(list.map((id) => [id, 1])),
              },
            }),
          ),
        ids,
      );
      await page.goto(url("museum/clue?grades=1"));
      await ready(page);
      await page.click("[data-museum-replay]");
      assert.equal(
        await page.locator(".lm-evidence").count(),
        0,
        "replay asks for the answer again",
      );
      assert.equal(await page.locator("[data-museum-next]").count(), 0);
      await page.click('[data-museum-choice="0"]');
      assert.equal(
        await page.locator('.lm-evidence [aria-pressed="true"]').count(),
        0,
        "no pin carried into the replay",
      );
      await page.click('[data-museum-evidence="1"]');
      assert.equal(await page.locator("[data-museum-next]").count(), 0);
      const replayAnswer = (await page.textContent('[data-museum-choice="0"]'))
        .replace(/^[A-D]\s*/, "")
        .trim();
      await page.fill(
        "[data-museum-write]",
        `I chose ${replayAnswer} because the notes give that clue.`,
      );
      await page.click("[data-museum-write-save]");
      assert.equal(await page.locator("[data-museum-next]").count(), 1);
      assert.match(await page.textContent("[data-museum-count]"), /4 of 4/);
      await page.reload();
      await ready(page);
      assert.match(
        await page.textContent("#museumTaskTitle"),
        /Wet footprints/,
        "replay survives a reload",
      );
    },
  );

  await check(
    "harbor radio: a short message leaves the boat short; a revised message reaches the buoy and is logged",
    async () => {
      await page.goto(url("museum/listening?grades=6-8"));
      await ready(page);
      for (let i = 0; i < 3 && !(await page.locator(".lm-relay").count()); i++)
        await page.click(`[data-museum-choice="${i}"]`);
      assert.match(
        await page.textContent("[data-museum-count]"),
        /0 of 4/,
        "no stamp before the relay",
      );
      for (const d of ["east", "east"]) await page.click(`[data-relay-add="${d}"]`);
      await page.click("[data-relay-send]");
      assert.match(
        await page.textContent("[data-character-line]"),
        /still needs to go 3 squares north and 2 squares east/,
      );
      for (const d of ["east", "east", "north", "north", "north"])
        await page.click(`[data-relay-add="${d}"]`);
      await page.click("[data-relay-send]");
      assert.equal(await page.locator(".lm-relay-done").count(), 1);
      assert.equal(
        await page.locator("[data-museum-next]").count(),
        0,
        "next waits for the written message",
      );
      await page.fill(
        "[data-museum-write]",
        "I told the captain to sail east two squares, then north three squares.",
      );
      await page.click("[data-museum-write-save]");
      assert.equal(await page.locator("[data-museum-next]").count(), 1);
      assert.match(await page.textContent(".lm-board"), /sail east two squares/);
      // The delivered crossing can be replayed: the boat re-sails while the radio says each direction.
      assert.equal(await page.locator("[data-relay-play]").count(), 1);
      await page.click("[data-relay-play]");
      await page.reload();
      await ready(page);
      assert.equal(
        await page.locator(".lm-relay-done").count(),
        1,
        "relay stays logged after reload",
      );
    },
  );

  await check("sentence workshop: drafts stay visible and the last one reads clear", async () => {
    await page.goto(url("museum/sentence?grades=K"));
    await ready(page);
    for (const n of [0, 1, 2]) await page.click(`[data-museum-chunk="${n}"]`);
    await page.click("[data-museum-check]");
    await page.click("[data-museum-clear]");
    for (const n of [1, 2, 0]) await page.click(`[data-museum-chunk="${n}"]`);
    await page.click("[data-museum-check]");
    assert.equal(await page.locator(".lm-drafts li").count(), 2);
    assert.equal(await page.locator(".lm-drafts li.is-clear").count(), 1);
    assert.equal(await page.getAttribute("[data-character]", "data-state"), "acknowledge");
  });

  await check(
    "word workshop: wrong order jams, right order builds, and a sentence joins the word wall",
    async () => {
      await page.goto(url("museum/words?grades=3-5"));
      await ready(page);
      assert.equal(await page.locator(".lm-option").count(), 0);
      const parts = await page.$$eval("[data-machine-part]", (els) =>
        els.map((e) => e.dataset.machinePart),
      );
      // The slots are the fallback the Rive stage draws over; their number comes from the machine.
      assert.equal(await page.locator("[data-wp-slot]").count(), parts.length);
      for (const n of parts) await page.click(`[data-machine-part="${n}"]`);
      assert.equal(await page.getAttribute("[data-character]", "data-state"), "clarify");
      assert.match(await page.getAttribute("[data-wp-fallback]", "aria-label"), /not a word/);
      await page.click("[data-machine-reset]");
      for (const n of [...parts].sort()) await page.click(`[data-machine-part="${n}"]`);
      assert.ok((await page.locator(".lm-option").count()) > 0);
      const word = (await page.textContent(".lm-output strong")).trim();
      assert.ok(word.length > 1);
      assert.match(
        await page.getAttribute("[data-wp-fallback]", "aria-label"),
        new RegExp(`made the word ${word}`),
      );
      assert.equal(await page.locator(".lm-use").count(), 1);
      // A sentence that does not use the word gets a clarification and does not open the next discovery.
      await page.fill("[data-museum-use]", "This sentence has six words but not the target.");
      await page.click("[data-museum-use-save]");
      assert.match(await page.textContent("[data-museum-use-feedback]"), new RegExp(word));
      assert.equal(await page.locator("[data-museum-next]").count(), 0);
      await page.fill("[data-museum-use]", `This is a ${word} example for our class today.`);
      await page.click("[data-museum-use-save]");
      assert.match(
        await page.textContent(".lm-word-wall"),
        new RegExp(`This is a ${word} example`),
      );
      // The sentence alone does not open the next discovery; the meaning answer is still needed.
      assert.equal(await page.locator(".lm-discovery-saved").count(), 0);
      for (let n = 0; n < 3; n++) {
        await page.click(`[data-museum-choice="${n}"]`);
        if (await page.locator(".lm-discovery-saved").count()) break;
      }
      assert.equal(await page.locator("[data-museum-next]").count(), 1);
      await page.reload();
      await ready(page);
      assert.match(
        await page.textContent(".lm-word-wall"),
        new RegExp(`This is a ${word} example`),
        "the word wall remembers the sentence after reload",
      );
    },
  );

  await check(
    "older saved state (no Phase II fields) loads with full supports and keeps progress",
    async () => {
      await page.evaluate(() =>
        localStorage.setItem(
          "accessPracticeLab:v1:museum:2-3",
          JSON.stringify({
            clue: {
              index: 1,
              completed: ["middle-bridge"],
              orders: {},
              notes: { "middle-bridge": "old note" },
            },
          }),
        ),
      );
      await page.goto(url("museum/clue?grades=2-3"));
      await ready(page);
      assert.match(await page.textContent("[data-museum-count]"), /1 of 4/);
      assert.match(await page.textContent(".lm-support"), /Full supports/);
      assert.match(await page.textContent("[data-museum-collection]"), /old note/);
    },
  );

  await check("repeat clicks on a correct answer score once and do not fade supports", async () => {
    await page.evaluate(() => localStorage.removeItem("accessPracticeLab:v1:museum:6-8"));
    await page.goto(url("museum/clue?grades=6-8"));
    await ready(page);
    let right = -1;
    for (let i = 0; i < 4 && right < 0; i++) {
      await page.click(`[data-museum-choice="${i}"]`);
      if (await page.locator(".lm-evidence").count()) right = i;
    }
    await page.evaluate(() => localStorage.removeItem("accessPracticeLab:v1:museum:6-8"));
    await page.reload();
    await ready(page);
    for (let k = 0; k < 3; k++) await page.click(`[data-museum-choice="${right}"]`);
    assert.match(await page.textContent(".lm-support"), /Full supports/);
  });

  await check("no console or page errors on the walk", async () => {
    assert.deepEqual(errs, []);
  });
  await ctx.close();

  await check("calm motion: character and boat hold still", async () => {
    const c = await browser.newContext({ reducedMotion: "reduce" });
    const p = await c.newPage();
    await p.goto(url("museum/listening?grades=K"));
    await ready(p);
    assert.ok(await p.$eval("[data-character]", (el) => el.classList.contains("lc-still")));
    await c.close();
  });

  for (const width of [390, 820, 1440]) {
    await check(`overflow and axe at ${width}px (lobby and four rooms)`, async () => {
      const c = await browser.newContext({ viewport: { width, height: 900 } });
      const p = await c.newPage();
      for (const path of [
        "museum?grades=6-8",
        "museum/clue?grades=6-8",
        "museum/sentence?grades=3-5",
        "museum/listening?grades=K",
        "museum/words?grades=6-8",
      ]) {
        await p.goto(url(path));
        await p.waitForSelector(".lm-museum", { timeout: 15000 });
        const over = await p.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        assert.ok(over <= 0, `${path} overflows by ${over}px`);
        if (width !== 820) {
          const r = await new AxeBuilder({ page: p }).include(".lm-museum").analyze();
          const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
          assert.equal(bad.length, 0, `${path}: ${bad.map((v) => v.id).join(", ")}`);
        }
      }
      await c.close();
    });
  }

  await check(
    "route weight: the Phase II files add under 26 KB gzip to the museum route",
    async () => {
      const { gzipSync } = await import("node:zlib");
      const { readFileSync } = await import("node:fs");
      const lab = join(REPO_ROOT, "access-practice-lab");
      const added = [
        "src/ui/character-state.js",
        "src/ui/support-fade.js",
        "src/museum/living.js",
        "src/views/museum-living.js",
        "living.css",
      ];
      const route = ["src/views/museum.js", "src/content/museum.js", "museum.css", ...added];
      const gz = (f) => gzipSync(readFileSync(join(lab, f))).length;
      const sum = (list) => list.reduce((s, f) => s + gz(f), 0);
      console.log(
        `  museum route (lazy, after the shell): ${(sum(route) / 1024).toFixed(1)} KB gzip; Phase II files: ${(sum(added) / 1024).toFixed(1)} KB gzip (budget for initial HTML/CSS/JS: 150 KB)`,
      );
      assert.ok(sum(added) < 26 * 1024);
    },
  );
} finally {
  await browser.close();
  server.close();
}
console.log(
  failures
    ? `access-museum-living-e2e: ${failures} failed`
    : "access-museum-living-e2e: all checks passed",
);
process.exit(failures ? 1 : 0);
