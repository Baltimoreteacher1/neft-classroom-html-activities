// Tonight's Game in a real browser: from the hub to the last screen and back, alone and with a grown-up, in English and
// Spanish, on a small phone, with the keyboard only, and with every screen checked by axe.
import assert from "node:assert/strict";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const MIME = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer((request, response) => {
  let file = normalize(join(ROOT, decodeURIComponent(new URL(request.url, "http://x").pathname)));
  if (file.startsWith(ROOT) && existsSync(file) && statSync(file).isDirectory())
    file = join(file, "index.html");
  if (!file.startsWith(ROOT) || !existsSync(file)) return response.writeHead(404).end();
  response.setHeader("content-type", MIME[extname(file)] || "application/octet-stream");
  createReadStream(file).pipe(response);
});
let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  skipExit(`no browser: ${error.message.split("\n")[0]}`);
}
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

async function open(path, options = {}) {
  const { time, ...rest } = options;
  const context = await browser.newContext({
    viewport: { width: 375, height: 667 },
    reducedMotion: "reduce",
    ...rest,
  });
  const page = await context.newPage();
  const errors = [];
  // The source tree has no bundler, so a bare `web-vitals` import (Vite resolves it in production) is not a page fault.
  page.on("pageerror", (error) => !/web-vitals/.test(error.message) && errors.push(error.message));
  if (time) await page.clock.setFixedTime(new Date(time));
  await page.goto(`${origin}${path}`, { waitUntil: "load" });
  return { context, page, errors };
}
const ready = (page) => page.waitForSelector("#fg_game[open] .fg-screen", { timeout: 20000 });

/** What is on screen, and anything a family could not use: sideways scroll, small targets, leftover code words. */
const look = () => {
  const g = document.querySelector("#fg_game");
  if (!g?.open) return null;
  const stage = g.querySelector(".fg-stage");
  const shown = [...g.querySelectorAll("button, summary")].filter(
    (b) => b.getClientRects().length && !b.classList.contains("hw-term"),
  );
  return {
    title: g.querySelector(".fg-title").innerText.replace(/\s+/g, " "),
    focused: g.contains(document.activeElement),
    wide: stage.scrollWidth - stage.clientWidth,
    small: shown
      .filter(
        (b) => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5,
      )
      .map((b) => b.innerText || b.className),
    odd: /undefined|\bnull\b|NaN|\[object/.test(g.innerText),
  };
};

/** Take the next step the way a family would. Returns what was pressed, or null when nothing can be. */
const step = ([solo, n]) => {
  const g = document.querySelector("#fg_game");
  const all = [...g.querySelectorAll(".fg-stage button:not(:disabled)")].filter(
    (b) => b.getClientRects().length && !b.matches(".fs-listen, .hw-term, .fg-chip"),
  );
  const foot = all.filter((b) => b.closest(".fg-actions"));
  const answers = all.filter(
    (b) =>
      b.matches(".fg-answer, .fg-word, .fg-moment-card") &&
      b.getAttribute("aria-pressed") !== "true",
  );
  let pick = null;
  const players = g.querySelectorAll(".fg-actions .fg-row[role=group] button");
  if (players.length === 2) pick = players[solo ? 1 : 0];
  else if (g.querySelector(".fg-moment-card:not(:disabled)")) pick = answers[0];
  else
    pick =
      all.find((b) => b.matches(".is-main")) ||
      answers[n % (answers.length || 1)] ||
      foot[n % (foot.length || 1)];
  if (!pick) return null;
  pick.dataset.pressed = "1";
  pick.focus();
  return pick.innerText || "button";
};

async function axe(page, where) {
  if (!(await page.evaluate(() => Boolean(window.axe)))) await page.evaluate(AXE);
  const found = await page.evaluate(async () => {
    const r = await window.axe.run("#fg_game", {
      runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
    });
    return r.violations.map(
      (v) =>
        `${v.id}: ${v.nodes
          .slice(0, 2)
          .map((x) => `${x.html.slice(0, 120)} ${x.any[0]?.message || ""}`)
          .join(" | ")}`,
    );
  });
  assert.deepEqual(found, [], where);
}

/** Play to the last screen with the keyboard only. */
const scanned = new Set();
async function play(page, { solo, where }) {
  for (let n = 0; n < 90; n++) {
    const s = await page.evaluate(look);
    assert.ok(s, `${where}: the game closed early`);
    assert.ok(s.wide <= 0, `${where} "${s.title}": scrolls sideways by ${s.wide}`);
    assert.deepEqual(s.small, [], `${where} "${s.title}": small targets`);
    assert.equal(s.odd, false, `${where} "${s.title}": code words on screen`);
    assert.ok(s.focused, `${where} "${s.title}": keyboard focus was lost`);
    if (!scanned.has(s.title)) {
      scanned.add(s.title); // each kind of screen once in each language
      await axe(page, `${where} "${s.title}"`);
    }
    if (
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem(`fs_game_${location.pathname.split("/")[2]}`) || "{}")
            .done && !document.querySelector(".fg-tiles"),
      )
    )
      return;
    assert.ok(await page.evaluate(step, [solo, n]), `${where} "${s.title}": nothing to press`);
    await page.keyboard.press("Enter");
  }
  assert.fail(`${where}: no end after 90 steps`);
}

try {
  // Together these lessons play all six rounds, across units, both ways and in every language mode.
  const runs = [
    ["4-2", "en", false],
    ["4-3", "es", false],
    ["2-6", "bilingual", false],
    ["6-3-part2", "es", true],
    ["7-3", "en", true, true],
    ["8-4", "bilingual", true],
    ["9-2", "es", false],
    ["5-4", "en", true],
    ["1-2", "es", true],
    ["1-review", "en", false],
    ["10-1-part2", "bilingual", false],
    ["10-3", "es", false],
    ["10-4", "en", true],
    ["10-6", "es", true],
  ];
  const play1 = async ([lesson, lang, solo, quick = false]) => {
    const where = `${lesson} ${lang} ${solo ? "solo" : "two"}`;
    const { context, page, errors } = await open(
      `/lessons/${lesson}/homework.html?play=1&lang=${lang === "bilingual" ? "en" : lang}`,
    );
    await ready(page);
    assert.equal(
      new URL(page.url()).searchParams.get("play"),
      null,
      "a reload would open the game again",
    );
    if (lang === "bilingual") {
      await page.locator("#fg_game [data-mode=bilingual]").click();
      await page.locator("#fg_game .fg-title").focus();
    }
    if (quick) await page.locator('.fg-mode[data-quick="true"]').press("Enter");
    await play(page, { solo, where });
    assert.deepEqual(errors, [], where);
    await context.close();
  };
  // Slips a family makes: a double tap, two taps while it loads, and a damaged saved record.
  const slips = async () => {
    const { context, page, errors } = await open("/lessons/4-2/homework.html");
    // Held until both taps are in: a timed delay let a busy machine open the game between them,
    // and the second tap then waited for a button the game was covering.
    let load;
    const held = new Promise((done) => (load = done));
    await page.route("**/data/family-homework-notes/4-2.json", async (route) => {
      await held;
      await route.continue();
    });
    const start = page.locator("[data-fg-open]");
    await start.waitFor();
    await start.click();
    await start.click();
    load();
    await ready(page);
    assert.equal(await page.locator("dialog.fg-game").count(), 1, "two games opened");
    await context.close();

    const kept = (value) =>
      `localStorage.setItem("fs_game_4-2", ${JSON.stringify(JSON.stringify(value))})`;
    const again = await browser.newContext({ viewport: { width: 375, height: 667 } });
    const p = await again.newPage();
    p.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
    const url = `${origin}/lessons/4-2/homework.html`;
    await p.goto(url, { waitUntil: "load" });
    for (const bad of [null, { at: -1 }, { at: "x" }, { at: 1.5, plays: "no" }]) {
      await p.evaluate(kept(bad));
      await p.goto(`${url}?play=1`, { waitUntil: "load" });
      await ready(p);
      assert.match(await p.locator(".fg-title").innerText(), /mystery/, JSON.stringify(bad));
    }
    await p.evaluate(kept({ at: 3 }));
    await p.goto(`${url}?play=1`, { waitUntil: "load" });
    await ready(p);
    await p.waitForTimeout(450);
    await p.locator(".fg-answer").first().click();
    await p.locator(".fg-actions .is-main").click();
    await p.waitForTimeout(450);
    await p.locator(".fg-actions .is-main").dblclick();
    assert.match(await p.locator(".fg-title").innerText(), /mystery answer/, "skipped a screen");
    assert.equal(await p.locator(".fg-chip").first().isVisible(), false, "answered before opening");
    await p.waitForTimeout(450);
    await p.locator(".fg-actions .is-main").dblclick();
    assert.match(await p.locator(".fg-title").innerText(), /Mystery solved/, "skipped the answer");
    await p.waitForTimeout(450);
    const chip = p.locator(".fg-chip").first();
    await chip.click();
    assert.equal(await chip.getAttribute("aria-pressed"), "true", "the guess button does nothing");
    assert.match(await p.locator(".fg-line[role=status]").innerText(), /first next time/);
    assert.deepEqual(errors, []);
    await again.close();
  };

  // Straight Face: a double tap on the true answer must not also choose what to say.
  // Truth, Straight Face and Change My Mind: the choices are on the card, so the answer can be judged.
  const cards = async () => {
    const { context, page } = await open("/lessons/4-3/homework.html?play=1", {
      viewport: { width: 412, height: 915 },
    });
    await ready(page);
    let options = 0;
    let doubled = false;
    for (let n = 0; n < 60 && !doubled; n++) {
      options += await page.locator(".fg-options li").count();
      const right = await page.evaluate(async () => {
        if (!/^Your secret/.test(document.querySelector(".fg-title").innerText)) return null;
        const { dealGame } = await import("/assets/family-studio/game-deck.mjs");
        const notes = await fetch("/data/family-homework-notes/4-3.json").then((r) => r.json());
        return dealGame(notes, [], "4-3", 0).rounds.find((r) => r.kind === "face").items[1].correct;
      });
      if (right !== null) {
        await page.waitForTimeout(450);
        await page.locator(`.fg-answer[data-i="${right}"]`).dblclick();
        assert.match(
          await page.locator(".fg-title").innerText(),
          /Your secret/,
          "a double tap chose",
        );
        doubled = true;
      } else {
        await page.evaluate(step, [false, n]);
        await page.keyboard.press("Enter");
      }
    }
    assert.ok(doubled, "4-3 never reached the student's secret");
    assert.ok(options >= 3, "the choices are not on the card");
    await context.close();
  };

  const waiting = runs.slice();
  await Promise.all([
    slips(),
    cards(),
    ...[1, 2, 3].map(async () => {
      while (waiting.length) await play1(waiting.shift());
    }),
  ]);

  // Close in the middle, come back to the same round, and land on the button that opened it.
  {
    const { context, page } = await open("/lessons/4-2/homework.html");
    const button = page.locator("[data-fg-open]");
    await button.waitFor();
    await button.click();
    await ready(page);
    await page.waitForTimeout(450); // taps in a new screen's first moment are ignored
    await page.locator(".fg-actions .fg-row[role=group] button").first().click();
    const title = (await page.evaluate(look)).title;
    await page.keyboard.press("Escape");
    assert.equal(
      await page.evaluate(() => document.activeElement.hasAttribute("data-fg-open")),
      true,
      "focus did not go back",
    );
    assert.match(await button.innerText(), /Keep playing/);
    await page.reload({ waitUntil: "load" });
    await button.waitFor();
    await button.click();
    await ready(page);
    assert.equal((await page.evaluate(look)).title, title, "did not come back to the same round");
    await context.close();
  }

  // A Unit 1 night: the game leads, and the other link opens the page as usual (it has no problem-first start).
  {
    const { context, page, errors } = await open("/curriculum/family-connections/", {
      time: "2026-08-24T18:00:00",
    });
    const links = page.locator(".tonight-actions a");
    await links.first().waitFor();
    assert.match(await links.first().getAttribute("href"), /\/lessons\/1-[^/]+\/homework.*play=1/);
    assert.doesNotMatch(await links.nth(1).getAttribute("href"), /start=problem|play=1/);
    assert.match(
      await page.locator(".tonight-caregiver").innerText(),
      /you don’t need to know the math/i,
    );
    assert.deepEqual(errors, []);
    await context.close();
  }

  // From the hub and back: tonight shows as done, no problem is marked solved, and one night is counted.
  {
    const { context, page, errors } = await open("/curriculum/family-connections/?lang=es", {
      time: "2026-11-13T18:00:00",
    });
    await page.locator('.tonight-actions a[href*="play=1"]').click();
    await page.waitForURL(/\/homework\.html/);
    await ready(page);
    const id = new URL(page.url()).pathname.split("/")[2];
    await play(page, { solo: false, where: "from the hub" });
    const kept = await page.evaluate(
      (lesson) => [
        localStorage.getItem(`hw_exp_${lesson}_solved`),
        localStorage.getItem(`hw_exp_${lesson}_goal_met`),
      ],
      id,
    );
    assert.ok(!kept[0] || kept[0] === "{}", "the game marked problems solved");
    assert.equal(kept[1], null, "the game marked the problem goal met");
    await page.goto(`${origin}/curriculum/family-connections/?lang=es`, { waitUntil: "load" });
    await page.locator(".tonight-actions a").first().waitFor();
    assert.equal(
      await page.locator('.tonight-actions a[href*="play=1"]').count(),
      0,
      "the hub still offers a finished game",
    );
    assert.deepEqual(errors, []);
    await context.close();
  }

  // When the game cannot load, the lesson still opens and the page says so.
  {
    const { context, page } = await open("/lessons/4-2/homework.html");
    await page.route("**/family-studio/game.mjs", (route) => route.abort());
    await page.locator("[data-fg-open]").click();
    await page.locator(".fg-note:has-text('did not load')").waitFor();
    await context.close();

    // A stylesheet that fails once is fetched again, so the second try is not an unstyled game.
    const css = await open("/lessons/4-2/homework.html");
    await css.page.route("**/family-studio/game.css", (route) => route.abort(), { times: 1 });
    await css.page.locator("[data-fg-open]").click();
    await css.page.locator(".fg-note:has-text('did not load')").waitFor();
    await css.page.locator("[data-fg-open]").click();
    await ready(css.page);
    assert.equal(
      await css.page.evaluate(() => getComputedStyle(document.querySelector(".fg-bar")).display),
      "flex",
      "the second try has no styles",
    );
    await css.context.close();
  }
  console.log("family game: ok");
} finally {
  await browser.close();
  server.close();
}
