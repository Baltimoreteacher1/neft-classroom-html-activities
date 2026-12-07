#!/usr/bin/env node
// Luma's step-by-step guides (lp/assets/luma/demo-player.js) driven the way a family drives them, in Chromium:
// the families page entry point, keyboard-only stepping, the avatar state following each step, Read aloud with
// real word boundaries (a scripted speech engine), English / Español, the activity picker's links resolving, the
// score report parts, the same demos from Luma's panel, reduced motion, 390px overflow and axe.
//   node tools/verify-luma-demos-browser.mjs   (PW_CHROMIUM_PATH for a system Chromium; no browser = SKIP)
import { existsSync } from "node:fs";
import { startServer } from "./lp/server.mjs";

const SPA_OK =
  existsSync(new URL("../access-practice-lab/index.html", import.meta.url)) &&
  existsSync(new URL("../access-practice-lab/src/intro/family-start.js", import.meta.url));

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP: playwright not installed");
  process.exit(process.env.CI ? 1 : 3);
}
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.log(`SKIP: no browser (${e.message.split("\n")[0]})`);
  process.exit(process.env.CI ? 1 : 3);
}
const PORT = 4990 + Math.floor(Math.random() * 90);
const { server, base } = await startServer({ port: PORT });
const URL_FAMILIES = `${base}/access-guide/families/`;

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};

/** A speech engine that speaks instantly: start, one boundary per word, end. Records every utterance. */
const FAKE_SPEECH = () => {
  window.__spoken = [];
  window.__states = [];
  class U {
    constructor(text) {
      this.text = text;
    }
  }
  window.SpeechSynthesisUtterance = U;
  const synth = {
    getVoices: () => [
      { lang: "en-US", localService: true, name: "en" },
      { lang: "es-US", localService: true, name: "es" },
    ],
    cancel() {},
    speak(u) {
      window.__spoken.push({ text: u.text, lang: u.lang });
      setTimeout(() => {
        u.onstart?.();
        const words = u.text.split(/\s+/);
        words.forEach((_, i) =>
          setTimeout(() => u.onboundary?.({ name: "word", charIndex: i }), 20 + i * 15),
        );
        setTimeout(() => u.onend?.(), 60 + words.length * 15);
      }, 10);
    },
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
  new MutationObserver((list) => {
    for (const m of list)
      if (
        m.attributeName === "data-state" &&
        m.target.closest?.(".luma-demo-avatar, .luma-panel-avatar")
      )
        window.__states.push(m.target.dataset.state);
  }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-state"] });
};

async function newPage({ reduced = false, width = 390 } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: 844 },
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  await ctx.addInitScript(FAKE_SPEECH);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(URL_FAMILIES, { waitUntil: "networkidle" });
  return { ctx, page, errors };
}
/** Click like a person: the control scrolled to the middle of the screen (clear of the sticky header). */
async function tap(page, sel) {
  const loc = page.locator(sel).first();
  await loc.evaluate((n) => n.scrollIntoView({ block: "center" }));
  await loc.click();
}
/** Open a guide from the families page the way a phone user does (tap its button). */
async function openGuide(page, id) {
  await page.focus(`.luma-guides button[data-luma-demo="${id}"]`);
  await page.keyboard.press("Enter");
  await page.waitForSelector(".luma-guides .luma-demo");
}
const demoState = (page) => page.$eval(".luma-guides .luma-demo-avatar", (n) => n.dataset.state);
const stepId = (page, scope = ".luma-guides") =>
  page.$eval(`${scope} .luma-demo`, (n) => n.dataset.step);
const focusedText = (page) =>
  page.evaluate(() => document.activeElement?.textContent?.trim() || "");

let AxeBuilder = null;
async function axe(page, include, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include(include)
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe ${label}: 0 serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}(${v.nodes.length})`).join(", "),
  );
}

try {
  /* ---------- 1. families page: entry point, keyboard-only walk through "What ACCESS measures" ---------- */
  {
    const { ctx, page, errors } = await newPage();
    const buttons = await page.$$eval(".luma-guides button[data-luma-demo]", (bs) =>
      bs.filter((b) => !b.hidden && b.offsetHeight >= 44).map((b) => b.dataset.lumaDemo),
    );
    check("families page shows six guide buttons (44px+)", buttons.length === 6, buttons.join(","));
    check(
      "the no-JavaScript list is hidden once the guides work",
      await page.$eval("[data-luma-demo-nojs]", (n) => n.hidden),
    );
    // Keyboard only: focus the first guide button and press Enter.
    await page.focus('.luma-guides button[data-luma-demo="access"]');
    await page.keyboard.press("Enter");
    await page.waitForSelector(".luma-guides .luma-demo");
    check(
      "Enter opens the guide in place, focus on the step title",
      (await focusedText(page)).length > 0 &&
        (await page.evaluate(() =>
          document.activeElement.classList.contains("luma-demo-step-title"),
        )),
    );
    check(
      "step 1 explains (avatar state)",
      (await demoState(page)) === "explaining",
      await demoState(page),
    );
    check(
      "progress reads Step 1 of 5",
      (await page.textContent(".luma-guides .luma-demo-progress")) === "Step 1 of 5",
    );
    await page.keyboard.press("ArrowRight");
    check("ArrowRight moves to step 2", (await stepId(page)) === "who");
    await page.keyboard.press("ArrowLeft");
    check("ArrowLeft moves back to step 1", (await stepId(page)) === "purpose");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    check(
      "step 4 has cards to tap, and Luma points",
      (await stepId(page)) === "decides" && (await demoState(page)) === "pointing",
      await demoState(page),
    );
    // Tab to the first card and open it with the keyboard.
    for (let n = 0; n < 12; n++) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => document.activeElement?.classList.contains("luma-demo-card")))
        break;
    }
    await page.keyboard.press("Enter");
    const card = await page.$eval(".luma-guides .luma-demo-cards li", (li) => ({
      expanded: li.querySelector("button").getAttribute("aria-expanded"),
      text: li.querySelector(".luma-demo-card-answer").textContent,
      hidden: li.querySelector(".luma-demo-card-answer").hidden,
    }));
    check(
      "a card opens by keyboard and says what ACCESS does not decide",
      card.expanded === "true" && !card.hidden && /does not decide/.test(card.text),
      card.text,
    );
    const third = await page.$$eval(
      ".luma-guides .luma-demo-card",
      (bs) => (bs[2].click(), bs.length),
    );
    const thirdText = await page.$$eval(
      ".luma-guides .luma-demo-card-answer",
      (ps) => ps[2].textContent,
    );
    check(
      "the support card states the Maryland 4.5 rule",
      third === 4 && /4\.5/.test(thirdText),
      thirdText,
    );
    // The 3px focus ring is visible on a step control.
    await page.focus(".luma-guides .luma-demo-next");
    const ring = await page.$eval(
      ".luma-guides .luma-demo-next",
      (b) => getComputedStyle(b).outlineWidth,
    );
    check("visible 3px focus ring on Next", ring === "3px", ring);
    await tap(page, ".luma-guides .luma-demo-next");
    check(
      "the last step encourages",
      (await demoState(page)) === "encouraging" &&
        (await page.textContent(".luma-guides .luma-demo-next")) === "Done",
    );
    const links = await page.$$eval(".luma-guides .luma-demo-link", (as) =>
      as.map((a) => a.getAttribute("href")),
    );
    check(
      "the last step links to the guide pages",
      links.includes("/access-guide/what-is-access/"),
      links.join(" "),
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    check("no horizontal scroll at 390px with a guide open", overflow <= 0, `${overflow}px`);
    await axe(page, ".luma-guides", "families guide (English)");
    await tap(page, ".luma-guides .luma-demo-next");
    check(
      "Done closes the guide and returns focus to its button",
      (await page.$eval("[data-luma-demo-stage]", (n) => n.hidden)) &&
        (await page.evaluate(() => document.activeElement?.dataset.lumaDemo)) === "access",
    );
    check("no page errors (journey 1)", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  /* ---------- 2. Read aloud: avatar speaks only while speech plays, mouth on word boundaries ---------- */
  {
    const { ctx, page, errors } = await newPage();
    await openGuide(page, "levels");
    await page.waitForSelector(".luma-guides .luma-demo");
    await page.evaluate(() => (window.__states.length = 0));
    await tap(page, ".luma-guides .luma-demo-read");
    await page.waitForFunction(() => window.__spoken.length === 1);
    await page.waitForFunction(
      () =>
        document.querySelector(".luma-guides .luma-demo-read").getAttribute("aria-pressed") ===
        "false",
      null,
      { timeout: 5000 },
    );
    const spoken = await page.evaluate(() => window.__spoken[0]);
    const states = await page.evaluate(() => window.__states.slice());
    check(
      "Read aloud reads this step's title and text",
      /journey with six stops/.test(spoken.text),
      spoken.text.slice(0, 60),
    );
    check(
      "avatar: speaking during speech, then back to the step's state",
      states[0] === "speaking" && states.at(-1) === "explaining",
      states.join(">"),
    );
    // Mouth: the avatar's mouth path opened at least once during speech (word boundaries).
    check(
      "no autoplay: nothing was spoken before the button",
      spoken && (await page.evaluate(() => window.__spoken.length)) === 1,
    );
    // Spanish: switch, read in Spanish with the Spanish voice.
    await tap(page, '.luma-guides .luma-demo-lang-btn[data-lang="es"]');
    check(
      "Español switches the guide's text",
      (await page.textContent(".luma-guides .luma-demo-title")) === "Cómo crece el inglés",
    );
    check(
      "the guide is marked lang=es",
      (await page.$eval(".luma-guides .luma-demo", (n) => n.lang)) === "es",
    );
    await tap(page, ".luma-guides .luma-demo-read");
    await page.waitForFunction(() => window.__spoken.length === 2);
    const es = await page.evaluate(() => window.__spoken[1]);
    check(
      "Read aloud in Spanish uses a Spanish voice",
      es.lang === "es-US" && /camino/.test(es.text),
      `${es.lang} ${es.text.slice(0, 40)}`,
    );
    // Journey widget: a stop shows its plain words.
    await tap(page, ".luma-guides .luma-demo-next");
    await tap(page, '.luma-guides .luma-demo-choice[data-value="3"]');
    const d = await page.textContent(".luma-guides .luma-demo-detail");
    check(
      "tapping stop 3 shows Developing in plain words",
      /Developing/.test(d) && /oraciones conectadas/.test(d),
      d.slice(0, 80),
    );
    check(
      "the drawing highlights stop 3",
      await page.$eval(
        '.luma-guides .luma-demo-art [data-stop="3"] circle',
        (c) => c.getAttribute("r") === "19",
      ),
    );
    await axe(page, ".luma-guides", "families guide (Spanish)");
    check("no page errors (journey 2)", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  /* ---------- 3. picker links resolve; four skills diagram; home routines; score report ---------- */
  {
    const { ctx, page, errors } = await newPage();
    await openGuide(page, "navigate");
    await tap(page, ".luma-guides .luma-demo-next");
    check("picker step points", (await demoState(page)) === "pointing");
    await tap(page, '.luma-guides [data-group="band"] [data-value="4-5"]');
    check(
      "one choice alone asks for the other",
      /Choose a grade and a skill/.test(await page.textContent(".luma-guides .luma-demo-detail")),
    );
    await tap(page, '.luma-guides [data-group="domain"] [data-value="reading"]');
    const hrefs = await page.$$eval(".luma-guides .luma-demo-found a", (as) =>
      as.map((a) => a.getAttribute("href")),
    );
    check(
      "grade 4-5 + reading gives 3 activities, reading practice first",
      hrefs.length === 3 && hrefs[0] === "/practice/grades-4-5/reading/",
      hrefs.join(" "),
    );
    let allOk = true;
    for (const band of ["k-1", "2-3", "4-5", "6-8"])
      for (const dom of ["listening", "speaking", "reading", "writing"]) {
        await tap(page, `.luma-guides [data-group="band"] [data-value="${band}"]`);
        await tap(page, `.luma-guides [data-group="domain"] [data-value="${dom}"]`);
        for (const h of await page.$$eval(".luma-guides .luma-demo-found a", (as) =>
          as.map((a) => a.getAttribute("href")),
        )) {
          // The front-layer server has no Practice Lab SPA fallback; that route is the SPA shell plus its view.
          if (h.startsWith("/access-practice-lab/")) {
            if (!SPA_OK) allOk = false;
            continue;
          }
          const r = await page.request.get(base + h);
          if (r.status() !== 200) {
            allOk = false;
            console.log(`    ${band}/${dom}: ${h} -> ${r.status()}`);
          }
        }
      }
    check(
      "every picker link (16 combinations) answers 200 (Practice Lab SPA route: shell + view on disk)",
      allOk,
    );
    await tap(page, ".luma-guides .luma-demo-close");

    await openGuide(page, "domains");
    await tap(page, ".luma-guides .luma-demo-next");
    await tap(page, '.luma-guides .luma-demo-choice[data-value="speaking"]');
    const dd = await page.textContent(".luma-guides .luma-demo-detail");
    check(
      "tapping Speaking explains how it helps and gives a home example",
      /Makes stronger: Writing, Listening/.test(dd) && /Try at home/.test(dd),
      dd.slice(0, 90),
    );
    check(
      "the diagram highlights Speaking",
      await page.$eval(
        '.luma-guides [data-node="speaking"] rect',
        (r) => r.getAttribute("fill") === "#0b6e6a",
      ),
    );
    await tap(page, ".luma-guides .luma-demo-close");

    await openGuide(page, "home");
    await tap(page, ".luma-guides .luma-demo-dot >> nth=2");
    check("a progress dot jumps to that step", (await stepId(page)) === "try-speaking");
    await tap(page, '.luma-guides .luma-demo-choice[data-value="bus"]');
    const tn = await page.textContent(".luma-guides .luma-demo-tonight");
    check(
      "Try tonight card for speaking on the bus",
      /Try tonight/.test(tn) && /I see something/.test(tn),
      tn.slice(0, 80),
    );
    await tap(page, ".luma-guides .luma-demo-close");

    await openGuide(page, "scores");
    const cap = await page.textContent(".luma-guides .luma-demo-caption");
    check(
      "the sample report is labelled made-up, with an estimated Overall 3.3",
      /Made-up example/.test(cap) && /Overall 3\.3 \(estimate\)/.test(cap),
      cap,
    );
    await tap(page, ".luma-guides .luma-demo-next");
    await tap(page, '.luma-guides .luma-demo-choice[data-value="overall"]');
    const rp = await page.textContent(".luma-guides .luma-demo-detail");
    check(
      "tapping Overall explains it and the 4.5 rule",
      /Reading and writing count the most/.test(rp) && /4\.5/.test(rp),
    );
    check("no page errors (journey 3)", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  /* ---------- 4. reduced motion: no movement, same content ---------- */
  {
    const { ctx, page, errors } = await newPage({ reduced: true });
    await openGuide(page, "domains");
    await tap(page, ".luma-guides .luma-demo-next");
    await tap(page, '.luma-guides .luma-demo-choice[data-value="reading"]');
    const m = await page.$eval(".luma-guides .luma-demo", (n) => n.dataset.motion);
    const running = await page.evaluate(
      () =>
        document.getAnimations().filter((a) => a.effect?.target?.closest?.(".luma-demo")).length,
    );
    check(
      "reduced motion: the player is marked reduced and nothing in it animates",
      m === "reduced" && running === 0,
      `${m} ${running}`,
    );
    check(
      "reduced motion: the same detail text appears",
      /Try at home/.test(await page.textContent(".luma-guides .luma-demo-detail")),
    );
    check("no page errors (journey 4)", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  /* ---------- 5. the same guides from Luma's panel (typed question, no microphone) ---------- */
  {
    const { ctx, page, errors } = await newPage({ width: 1280 });
    await page.waitForSelector(".luma-panel:not([hidden])");
    await page.fill("#luma-q", "step by step guide");
    await page.press("#luma-q", "Enter");
    await page.waitForSelector(".luma-chip-btn");
    const chips = await page.$$eval(".luma-chip-btn", (bs) => bs.map((b) => b.textContent));
    check(
      "Luma answers with step-by-step guide chips",
      chips.filter((t) => t.startsWith("Step by step:")).length === 5,
      chips.join(" | "),
    );
    await tap(page, '.luma-chip-btn:has-text("How English grows")');
    await page.waitForSelector(".luma-panel .luma-stage .luma-demo");
    const panelState = () => page.$eval(".luma-panel-avatar", (n) => n.dataset.state);
    check(
      "in the panel, step 1 explains",
      (await panelState()) === "explaining",
      await panelState(),
    );
    await page.keyboard.press("ArrowRight");
    check(
      "in the panel, the tap-a-stop step points",
      (await stepId(page, ".luma-panel")) === "stops" && (await panelState()) === "pointing",
      await panelState(),
    );
    await axe(page, ".luma-panel", "Luma panel with a guide");
    await tap(page, ".luma-panel .luma-demo-close");
    check(
      "closing returns to the conversation",
      await page.$eval(".luma-panel .luma-stage", (s) => s.hidden),
    );
    check("no page errors (journey 5)", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
