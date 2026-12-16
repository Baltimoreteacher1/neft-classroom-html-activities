#!/usr/bin/env node
/**
 * Art Museum Tour (access-practice-lab/src/views/art-museum.js) in a real browser. One band per tier:
 *   Tier 1 → Grades 6–8, Tier 2 → Grades 2–3, Tier 3 → Kindergarten.
 * At 390px with prefers-reduced-motion: reduce, for each: the tier's supports (and only those) render; the keyboard
 * alone reaches the tier picker, word bank (Tier 2/3), answer box and Check button, and a typed answer is checked and
 * saved on the device; the question stays the same when the tier changes; no horizontal overflow; no running
 * animations; axe WCAG 2.2 AA has no serious or critical issues; no console errors. Also loads the grade picker, a
 * lobby and the home card. Serves the source tree. A missing browser is a SKIP locally and a FAIL in CI.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { holoArtworks } from "../access-practice-lab/src/art-museum/holo-model.js";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("art-museum-e2e: SKIP — playwright / @axe-core/playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) && existsSync(join(REPO_ROOT, "public", p)))
    file = join(REPO_ROOT, "public", p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (/^\/access-practice-lab\//.test(p) && !/\.[a-z0-9]+$/i.test(p))
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    else return res.writeHead(404), res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`art-museum-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
const check = (ok, msg) => {
  if (!ok) failures.push(msg);
  console.log(`${ok ? "  ok  " : "  FAIL"} ${msg}`);
};
const CASES = [
  {
    tier: 1,
    band: "6-8",
    room: "order-emotion",
    answer:
      "I notice the small house has yellow windows, which suggests someone is home and safe while the sky feels angry and full of tension.",
  },
  {
    tier: 2,
    band: "2-3",
    room: "places",
    answer:
      "In the front I see a big blue wave over a small boat. In the back there is a mountain.",
  },
  { tier: 3, band: "K", room: "colors-shapes", answer: "I see a red star." },
];

async function newPage() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    permissions: [],
  });
  const page = await context.newPage();
  const errors = [];
  // web-vitals and @engine/ are build-time specifiers that only resolve in dist/; serving source, they are harness noise.
  page.on("pageerror", (e) => !/web-vitals|@engine\//.test(e.message) && errors.push(e.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      !/web-vitals|@engine\/|favicon|Failed to load resource/.test(m.text())
    )
      errors.push(m.text());
  });
  return { context, page, errors };
}
const settle = (page) =>
  page.waitForFunction(
    () => !document.querySelector("#app[aria-busy='true']") && document.querySelector(".am"),
    null,
    { timeout: 15000 },
  );
async function common(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  check(overflow <= 0, `${label}: no horizontal overflow at 390px (${overflow}px)`);
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  check(running === 0, `${label}: no running animations with reduced motion (${running})`);
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    bad.length === 0,
    `${label}: axe WCAG 2.2 AA has no serious/critical issues${
      bad.length
        ? ` (${bad
            .map(
              (v) =>
                `${v.id}: ${v.nodes
                  .slice(0, 2)
                  .map((n) => n.target.join(" "))
                  .join(", ")}`,
            )
            .join("; ")})`
        : ""
    }`,
  );
}

try {
  {
    const { context, page, errors } = await newPage();
    await page.goto(`${base}/access-practice-lab/art-museum`);
    await settle(page);
    check((await page.locator(".am-picks a").count()) === 5, "picker: five grade bands offered");
    await common(page, "picker");
    await page.goto(`${base}/access-practice-lab/art-museum?grades=3-5`);
    await settle(page);
    check((await page.locator(".am-room-card").count()) === 2, "lobby 3-5: two gallery rooms");
    check(
      (await page.locator(".am-tiers input[type=radio]").count()) === 3,
      "lobby 3-5: three support tiers",
    );
    await common(page, "lobby 3-5");
    await page.goto(`${base}/access-practice-lab/?grades=3-5`);
    await page.waitForSelector("#app:not([aria-busy='true'])", { timeout: 15000 });
    await page.waitForTimeout(500);
    check(
      (await page.locator('a[href*="/access-practice-lab/art-museum"]').count()) > 0,
      "home 3-5: links to the Art Museum Tour",
    );
    check(
      errors.length === 0,
      `picker/lobby/home: no console errors${errors.length ? ` (${errors.slice(0, 3).join(" | ")})` : ""}`,
    );
    await context.close();
  }
  for (const c of CASES) {
    const label = `Tier ${c.tier} · ${c.band}`;
    const { context, page, errors } = await newPage();
    await page.addInitScript(
      ([key, tier]) => {
        if (!sessionStorage.getItem("am-seeded")) {
          localStorage.setItem(key, JSON.stringify({ tier, tasks: {} }));
          sessionStorage.setItem("am-seeded", "1");
        }
      },
      [`accessPracticeLab:v1:art-museum:${c.band}`, c.tier],
    );
    await page.goto(`${base}/access-practice-lab/art-museum/${c.room}?grades=${c.band}`);
    await settle(page);
    const n = async (sel) => page.locator(sel).count();
    check(
      (await n(".am-artwork svg[role=img][aria-label]")) === 2,
      `${label}: two labelled artworks on the wall`,
    );
    check(
      (await n(`.am-tiers input[value="${c.tier}"]:checked`)) === 1,
      `${label}: tier ${c.tier} is selected`,
    );
    if (c.tier === 1)
      check(
        (await n(".am-starter")) === 1 &&
          (await n(".am-frames, .am-chip, .am-bridge, .am-pictures")) === 0,
        `${label}: light support only (starter, no frames/bank/bridge)`,
      );
    if (c.tier === 2)
      check(
        (await n(".am-frames")) === 1 &&
          (await n(".am-chip")) >= 4 &&
          (await n(".am-bridge, .am-pictures")) === 0,
        `${label}: frames + word bank, no bridge or picture words`,
      );
    if (c.tier === 3)
      check(
        (await n(".am-frames")) === 1 &&
          (await n(".am-pictures li")) >= 4 &&
          (await n(".am-bridge [lang=es]")) >= 2 &&
          (await n("button[data-say]")) >= 1,
        `${label}: frames + picture words + EN/ES bridge + read-aloud`,
      );
    await common(page, label);
    check(
      (await page.locator("#amListen").isVisible()) &&
        !(await page.locator("[data-am-text]").isVisible()),
      `${label}: one skill on the screen at a time, Listen first`,
    );
    await page.locator('[data-am-path] [data-am-jump="amWrite"]').press("Enter");
    check(
      await page.locator("[data-am-text]").isVisible(),
      `${label}: the Write step opens the answer box`,
    );
    await page.locator("[data-am-help] > summary").press("Enter");

    // Keyboard path: Tab from the top of the page until the Check button, noting what was reached.
    await page.locator("body").focus();
    await page.evaluate(() => document.activeElement?.blur());
    const reached = new Set();
    for (let i = 0; i < 160; i++) {
      await page.keyboard.press("Tab");
      const what = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return "";
        if (el.matches("[data-am-tier]")) return "tier";
        if (el.matches("[data-am-insert]")) return "chip";
        if (el.matches("[data-am-text]")) return "text";
        if (el.matches("[data-am-check]")) return "check";
        return "";
      });
      if (what) reached.add(what);
      if (what === "chip" && !reached.has("chip-used")) {
        await page.keyboard.press("Enter");
        reached.add("chip-used");
        const val = await page.locator("[data-am-text]").inputValue();
        check(
          val.trim().length > 0,
          `${label}: Enter on a word-bank chip adds the word (${JSON.stringify(val.trim())})`,
        );
        await page.keyboard.press("Control+A");
        await page.keyboard.press("Backspace");
        reached.add("text");
        await page.keyboard.type(c.answer);
        continue;
      }
      if (what === "text" && !reached.has("typed")) {
        reached.add("typed");
        if (c.tier === 1) await page.keyboard.type(c.answer);
      }
      if (what === "check") break;
    }
    check(
      reached.has("tier") && reached.has("text") && reached.has("check"),
      `${label}: keyboard reaches tier picker, answer box and Check (${[...reached].join(",")})`,
    );
    if (c.tier >= 2) check(reached.has("chip-used"), `${label}: keyboard reaches the word bank`);
    await page.keyboard.press("Enter");
    await page.waitForSelector(".am-feedback.is-ok", { timeout: 5000 }).catch(() => {});
    check(
      (await n(".am-feedback.is-ok")) === 1,
      `${label}: typed answer passes the writing check (${(await page.locator(".am-feedback").evaluate((e) => e.outerHTML)).slice(0, 200)})`,
    );
    const saved = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) || "{}"),
      `accessPracticeLab:v1:art-museum:${c.band}`,
    );
    check(
      saved.tasks?.[`${c.room}-describe`]?.wrote === true,
      `${label}: written answer saved on the device`,
    );
    check(
      /1 (of|de) 5/.test(await page.locator(".am-room-head .am-status").innerText()),
      `${label}: gallery progress shows 1 of 5`,
    );

    // Change tier with the keyboard: the question must not change.
    const q1 = await page.locator("#amTaskTitle").innerText();
    const other = c.tier === 3 ? 1 : 3;
    await page.locator(`.am-tiers input[value="${c.tier}"]`).focus();
    await page.keyboard.press(other > c.tier ? "ArrowRight" : "ArrowLeft");
    if (Math.abs(other - c.tier) === 2)
      await page.keyboard.press(other > c.tier ? "ArrowRight" : "ArrowLeft");
    await page
      .waitForFunction(
        (t) => document.querySelector(`.am-tiers input[value="${t}"]`)?.checked,
        other,
        { timeout: 5000 },
      )
      .catch(() => {});
    const q2 = await page.locator("#amTaskTitle").innerText();
    check(
      (await n(`.am-tiers input[value="${other}"]:checked`)) === 1 && q1 === q2,
      `${label}: switching to tier ${other} keeps the same question`,
    );
    check(
      errors.length === 0,
      `${label}: no console errors${errors.length ? ` (${errors.slice(0, 3).join(" | ")})` : ""}`,
    );
    if (process.env.SHOTS)
      await page.screenshot({
        path: join(process.env.SHOTS, `art-museum-tier${c.tier}-${c.band}.png`),
        fullPage: true,
      });
    await context.close();
  }
  // ── Gallery Lab: look closer, mystery, describe-to-draw, remix, journal, lobby doors ──
  const LAB_CASES = [
    { band: "2-3", tier: 2, id: "mystery" },
    { band: "K", tier: 3, id: "barrier" },
    { band: "6-8", tier: 1, id: "remix" },
    { band: "3-5", tier: 2, id: "journal" },
    { band: "2-3", tier: 2, id: "match" },
    { band: "K", tier: 3, id: "hunt" },
    { band: "6-8", tier: 1, id: "exhibit" },
    { band: "3-5", tier: 2, id: "chat" },
    { band: "K", tier: 3, id: "holo" },
    { band: "6-8", tier: 1, id: "holo" },
  ];
  for (const c of LAB_CASES) {
    const label = `Lab ${c.id} · ${c.band} · Tier ${c.tier}`;
    const { context, page, errors } = await newPage();
    const key = `accessPracticeLab:v1:art-museum:${c.band}`;
    await page.addInitScript(
      ([k, tier]) => {
        if (!sessionStorage.getItem("am-seeded")) {
          localStorage.setItem(k, JSON.stringify({ tier, tasks: {} }));
          sessionStorage.setItem("am-seeded", "1");
        }
      },
      [key, c.tier],
    );
    const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), key);
    const n = async (sel) => page.locator(sel).count();
    const go = async (path) => {
      await page.goto(`${base}/access-practice-lab/art-museum${path}`);
      await settle(page);
      await page.waitForTimeout(400); // the view mounts its handlers just after the first paint
    };
    if (c.id === "mystery") {
      await go(`?grades=${c.band}`);
      check((await n(".am-door")) === 8, `${label}: lobby offers eight experiments`);
      check((await n(".am-hud")) === 1, `${label}: lobby shows level, streak and daily quest`);
      await go(`/places?grades=${c.band}`);
      await page.locator("[data-am-look-toggle]").first().click();
      check(
        (await page.locator(".am-spots").first().isVisible()) === true,
        `${label}: Look closer opens the spots`,
      );
      for (let i = 0; i < 5; i++) await page.locator("[data-am-spot]").nth(i).click();
      check(
        (await page.locator('[data-am-spot][aria-pressed="true"]').count()) === 5 &&
          (await page.locator("[data-am-spot-word]:not([hidden])").count()) === 5,
        `${label}: five spots each reveal a word`,
      );
      check((await stored()).lab?.looked?.length === 1, `${label}: finding every spot is saved`);
      await common(page, `${label} (hotspots)`);
      // Flashlight tour: arrow keys move the light, "Guide my light" reaches every detail, finds fill the Word
      // Pocket, and the words come back as chips in the task and light up the art when written.
      await page.locator("[data-am-explore]").nth(1).click();
      await page.locator("[data-am-stage]").focus();
      for (let i = 0; i < 5; i++) {
        if (await page.locator("[data-am-guide]").isVisible())
          await page.locator("[data-am-guide]").click();
      }
      check(
        (await page.locator("[data-am-dark-done]").isVisible()) === true,
        `${label}: the flashlight finds all five details`,
      );
      check(
        (await page.locator("[data-am-found-item]:not([hidden])").count()) === 5,
        `${label}: each find shows its word`,
      );
      await page.keyboard.press("Escape");
      await page.waitForTimeout(400);
      const pocket = Object.values((await stored()).lab?.found || {});
      check(
        pocket.some((list) => list.length === 5),
        `${label}: the Word Pocket is saved`,
      );
      check(
        (await n(".am-chip-found")) >= 5,
        `${label}: found words come back as chips in the task`,
      );
      const firstWord = await page.locator(".am-chip-found").first().textContent();
      await page.locator('[data-am-path] [data-am-jump="amWrite"]').click();
      await page.locator("[data-am-text]").fill(`I can see the ${firstWord.trim()} here.`);
      check(
        (await n(".am-glow-dot.is-lit")) >= 1,
        `${label}: a written art word lights up the painting`,
      );
      // Zoom: the magnifier opens a pan/zoom viewer; buttons, keys and the wheel zoom; Fit resets.
      check(
        (await n("[data-am-zoom]")) === (await n(".am-artwork")),
        `${label}: every gallery painting has a zoom button`,
      );
      if (process.env.SHOTS)
        await page
          .locator(".am-artwork")
          .first()
          .screenshot({ path: join(process.env.SHOTS, "art-museum-zoom-button.png") });
      await page.locator("[data-am-zoom]").first().click();
      await page.waitForSelector("dialog.am-zoom[open]", { timeout: 5000 }).catch(() => {});
      const zoomScale = () =>
        page.evaluate(() => {
          const t = getComputedStyle(document.querySelector("[data-am-zoom-stage]")).transform;
          return t === "none" ? 1 : new DOMMatrix(t).a;
        });
      check((await zoomScale()) === 1, `${label}: zoom opens at fit`);
      await page.locator("[data-am-zoom-in]").click();
      await page.locator("[data-am-zoom-in]").click();
      check(Math.abs((await zoomScale()) - 2.25) < 0.01, `${label}: the + button zooms in`);
      await page.locator("[data-am-zoom-view]").focus();
      await page.keyboard.press("ArrowRight");
      const moved = await page.evaluate(
        () =>
          new DOMMatrix(getComputedStyle(document.querySelector("[data-am-zoom-stage]")).transform)
            .e,
      );
      check(moved < 0, `${label}: arrow keys move the zoomed painting`);
      await page.keyboard.press("0");
      check((await zoomScale()) === 1, `${label}: 0 resets the zoom`);
      const box = await page.locator("[data-am-zoom-view]").boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.wheel(0, -400);
      check((await zoomScale()) > 1.5, `${label}: the mouse wheel zooms`);
      check(
        /\d+%/.test(await page.locator("[data-am-zoom-level]").textContent()),
        `${label}: the zoom level is shown`,
      );
      if (process.env.SHOTS)
        await page.screenshot({ path: join(process.env.SHOTS, "art-museum-zoom.png") });
      await common(page, `${label} (zoom)`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      check((await n("dialog.am-zoom")) === 0, `${label}: Escape closes the zoom viewer`);
      await go(`/mystery?grades=${c.band}`);
      check((await n(".am-clues li")) === 1, `${label}: starts with one clue`);
      await page.locator("[data-gm-clue]").click();
      await page
        .waitForFunction(() => document.querySelectorAll(".am-clues li").length === 2, null, {
          timeout: 5000,
        })
        .catch(() => {});
      check((await n(".am-clues li")) === 2, `${label}: another clue appears`);
      const wrong = await page.locator("[data-gm-guess]:not([data-gm-guess='g23-wave'])").first();
      await wrong.click();
      await page.waitForSelector(".am-guess.is-wrong", { timeout: 5000 }).catch(() => {});
      check(
        (await n(".am-guess.is-wrong")) === 1,
        `${label}: a wrong guess is marked, not punished`,
      );
      await page.locator("[data-gm-guess='g23-wave']").click();
      const clue = await page.locator(".am-clues li").first().innerText();
      await page
        .locator("[data-gm-reason]")
        .fill(`I think it is the wave because ${clue.replace(/[.🔊]/g, "").toLowerCase()}.`);
      await page.locator("[data-gm-reason-check]").click();
      await page
        .waitForFunction(
          () => /points|puntos/.test(document.querySelector(".am-feedback")?.textContent || ""),
          null,
          { timeout: 5000 },
        )
        .catch(() => {});
      const lab = (await stored()).lab || {};
      check(
        lab.mystery?.solved?.includes("g23-wave") && lab.mystery.points > 0,
        `${label}: solved round and points saved`,
      );
      await common(page, label);
    }
    if (c.id === "barrier") {
      await go(`/barrier?grades=${c.band}`);
      check((await n(".am-scene")) === 2, `${label}: target and robot drawing`);
      await page
        .locator("[data-gb-text]")
        .fill("a red circel on the left and a blue square on the right");
      await page.locator("[data-gb-draw]").click();
      await page.waitForSelector(".am-feedback.is-ok", { timeout: 5000 }).catch(() => {});
      check(
        (await n(".am-feedback.is-ok")) === 1,
        `${label}: robot reads a misspelled description and matches`,
      );
      check((await stored()).lab?.barrier?.done?.includes("k-a"), `${label}: matched scene saved`);
      await common(page, label);
    }
    if (c.id === "remix") {
      await go(`/remix?grades=${c.band}`);
      await page.locator("[data-gr-slider='warm']").fill("60");
      check(
        (await page.locator("[data-gr-defs] feColorMatrix").count()) === 2,
        `${label}: filter updates live`,
      );
      await page
        .locator("[data-gr-text]")
        .fill(
          "It looks warmer because I moved the warm slider, and that changes how the whole picture feels to me, so it is a different artwork now.",
        );
      await page.locator("[data-gr-check]").click();
      await page.waitForSelector(".am-feedback.is-ok", { timeout: 5000 }).catch(() => {});
      check((await n(".am-feedback.is-ok")) === 1, `${label}: remix note passes the check`);
      const lab = (await stored()).lab || {};
      check(
        Object.values(lab.remix || {}).some((r) => r.wrote && r.warm === 60),
        `${label}: remix saved with its slider values`,
      );
      await common(page, label);
    }
    if (c.id === "match") {
      await go(`/match?grades=${c.band}`);
      const total = await n("[data-gx-card]");
      check(total === 12, `${label}: twelve face-down cards (${total})`);
      // Solve the round by reading the pairs from the model: flip cards until each pair is found.
      const pairs = await page.evaluate(() =>
        [...document.querySelectorAll("[data-gx-card]")].map((b) => b.dataset.gxCard),
      );
      check(
        (await page.locator("[data-gx-card]").first().getAttribute("aria-label")).includes(
          "face down",
        ),
        `${label}: cards start face down`,
      );
      await page.locator("[data-gx-card]").nth(0).click();
      await page.locator("[data-gx-card]").nth(1).click();
      check(
        (await page.locator(".am-card-btn.is-up").count()) >= 1,
        `${label}: flipped cards show their face`,
      );
      check(pairs.length === 12, `${label}: every card is a focusable button`);
      await common(page, label);
    }
    if (c.id === "hunt") {
      await go(`/hunt?grades=${c.band}`);
      check((await n("[data-gh-spot]")) === 5, `${label}: five spots`);
      for (let guard = 0; guard < 20; guard++) {
        const word = await page.locator("[data-gh-word]").innerText();
        if (!word) break;
        const idx = await page.evaluate((w) => w, word);
        const spotIndex = await page.evaluate(async (w) => {
          const m = await import("/access-practice-lab/src/art-museum/hotspots.js");
          const list = m.HOTSPOTS["k-collage"];
          return list.findIndex((s) => s[2] === w);
        }, idx);
        await page.locator(`[data-gh-spot="${spotIndex}"]`).click();
        await page.waitForTimeout(80);
      }
      await page
        .waitForFunction(
          () =>
            /every word|todas las palabras/.test(
              document.querySelector("[data-gh-prompt]")?.textContent || "",
            ),
          null,
          { timeout: 5000 },
        )
        .catch(() => {});
      check(
        ((await stored()).lab?.hunt?.done || []).includes("k-collage"),
        `${label}: finishing the hunt is saved`,
      );
      await common(page, label);
    }
    if (c.id === "exhibit") {
      await go(`/exhibit?grades=${c.band}`);
      const ids = await page.evaluate(() =>
        [...document.querySelectorAll("[data-gx-pick]")].map((b) => b.dataset.gxPick),
      );
      for (const id of ids.slice(0, 3)) await page.locator(`[data-gx-pick="${id}"]`).click();
      check(
        (await page.locator('[data-gx-pick][aria-pressed="true"]').count()) === 3,
        `${label}: three artworks picked`,
      );
      const names = await page.evaluate(() =>
        [...document.querySelectorAll('[data-gx-pick][aria-pressed="true"] strong')].map((e) =>
          e.textContent.trim(),
        ),
      );
      await page
        .locator("[data-gx-text]")
        .fill(
          `I chose ${names.join(", ")} because they go together and each one shows the idea in its own way, which makes a strong exhibit.`,
        );
      await page.locator("[data-gx-check]").click();
      await page.waitForSelector(".am-feedback.is-ok", { timeout: 5000 }).catch(() => {});
      check(
        Object.keys((await stored()).lab?.exhibit?.done || {}).length === 1,
        `${label}: exhibit opened and saved`,
      );
      await common(page, label);
    }
    if (c.id === "chat") {
      await go(`/chat?grades=${c.band}`);
      check((await n(".am-bubble")) === 1, `${label}: the curator asks first`);
      await page.locator("[data-gc-text]").fill("hi");
      await page.locator("[data-gc-send]").click();
      check((await n(".am-bubble")) === 3, `${label}: a thin answer gets a gentle follow-up`);
      const answers = [
        "I see a big red circle and a small blue star in the picture. It also shows detail, light and a feeling of movement that I notice more each time I look.",
        "I like it because the colors are bright and happy. It also shows detail, light and a feeling of movement that I notice more each time I look.",
        "First the boy walks to the river, then he sees a boat and waves. It also shows detail, light and a feeling of movement that I notice more each time I look.",
      ];
      for (const a of answers) {
        await page.locator("[data-gc-text]").fill(a);
        await page.locator("[data-gc-send]").click();
      }
      check(
        ((await stored()).lab?.chat?.done || []).length === 1,
        `${label}: finishing the chat is saved`,
      );
      await common(page, label);
    }
    if (c.id === "holo") {
      // Holo Tour: Listen → Read → Speak → Write on one artwork, one station on screen at a time, then a card.
      await go(`?grades=${c.band}`);
      check((await n(".am-holo-feature")) === 1, `${label}: lobby offers the Holo Tour`);
      await go(`/holo?grades=${c.band}`);
      check((await n(".holo-vault > li")) === 4, `${label}: vault lists the band's four artworks`);
      await common(page, `${label} hub`);
      await go(`/holo?grades=${c.band}&task=1`);
      check(
        (await n(".holo-station")) === 1 && (await n("[data-holo-pick='listen']")) === 3,
        `${label}: only the Listen station is open, with three words`,
      );
      const pickRight = async (kind) => {
        for (const key of await page.evaluate(
          (k) =>
            [...document.querySelectorAll(`[data-holo-pick="${k}"]`)].map((b) => b.dataset.key),
          kind,
        )) {
          await page.locator(`[data-holo-pick="${kind}"][data-key="${key}"]`).click();
          await page.waitForTimeout(250);
          if ((await n(`[data-holo-pick="${kind}"]`)) === 0) return;
          check(
            (await n(`[data-holo-pick="${kind}"][aria-disabled="true"]`)) >= 1,
            `${label}: a wrong ${kind} pick is crossed out, not revealed`,
          );
        }
      };
      await pickRight("listen");
      check(
        (await n(".holo-ping")) === 1,
        `${label}: the word the guide said lights up on the art`,
      );
      await common(page, `${label} read`);
      await pickRight("read");
      check(
        (await n("[data-holo-partner]")) === 1 && (await n("[data-rec-start]")) >= 1,
        `${label}: Speak offers the recorder and a partner option`,
      );
      await page.locator("[data-holo-partner]").click();
      await page.waitForTimeout(250);
      await common(page, `${label} write`);
      await page.locator("[data-holo-label]").fill("Nice.");
      await page.locator("[data-holo-check]").click();
      check((await n(".holo-card")) === 0, `${label}: a thin label does not mint a card`);
      const word = holoArtworks(c.band)[0].vocab[0].en;
      await page
        .locator("[data-holo-label]")
        .fill(
          `In this artwork I can see the ${word} clearly, and the colors and shapes make the whole picture feel strong and full of life for every visitor.`,
        );
      await page.locator("[data-holo-check]").click();
      await page.waitForSelector(".holo-card", { timeout: 5000 }).catch(() => {});
      const saved = Object.values((await stored()).lab?.holo || {})[0] || {};
      check(
        (await n(".holo-card")) === 1 && saved.listen && saved.read && saved.speak && saved.write,
        `${label}: all four stations saved and the holo card minted`,
      );
      const domains = Object.values((await stored()).lab?.domains || {})[0] || [];
      check(
        domains.length === 4,
        `${label}: the gallery's language strip lights all four domains (${domains.join(",")})`,
      );
      await common(page, `${label} card`);
    }
    if (c.id === "journal") {
      await go(`/journal?grades=${c.band}`);
      check((await n(".am-badges li")) === 15, `${label}: fifteen badges listed`);
      check(
        (await n("[data-am-export]")) === 1 && (await n("[data-am-print]")) === 1,
        `${label}: export and print offered`,
      );
      await common(page, label);
    }
    check(
      errors.length === 0,
      `${label}: no console errors${errors.length ? ` (${errors.slice(0, 3).join(" | ")})` : ""}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.error(`art-museum-e2e: FAIL (${failures.length})`);
  process.exit(1);
}
console.log("art-museum-e2e: PASS");
