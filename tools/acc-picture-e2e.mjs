#!/usr/bin/env node
/**
 * Picture layer end to end, in a real browser, one flagship per domain plus the switches.
 *   Listening  b35-listen-01: scene, picture cards by keyboard, evidence lens in the transcript, "Hear" makes it
 *              supported, sequence strip, test simulation keeps pictures but drops every support
 *   Reading    b35-read-01: inline figure, word help (Spanish only on request), "look again" paragraph after a miss,
 *              picture zones in matching
 *   Speaking   b35-speak-01: story panels, partner bubble holds the question, recorder steps, helpers open at early band
 *   Writing    b35-write-02: starter tiles add text only when pressed, planning strip ticks, checklist while writing
 *   Switches   ?pictures=off draws the old simulator; a sitting started with pictures off resumes with them on
 *   Quality    axe WCAG 2.2 AA (serious/critical) on every screen, 375px no overflow, reduced motion, contrast theme,
 *              no console errors
 * A missing browser is a SKIP locally and a FAIL in CI.
 */
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("acc-picture-e2e: SKIP — playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const SPEECH = `Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speaking: false, paused: false, getVoices: () => [], addEventListener() {}, removeEventListener() {}, cancel() {}, pause() {}, resume() {}, speak(u) { window.__spoken = (window.__spoken || []).concat(u.text); setTimeout(() => u.onend && u.onend({}), 50); } } });`;

const { server, base } = await serveAccess();
const browser = await chromium.launch({
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const ROOT = `${base}/access-practice-lab`;

async function fresh({ width = 1280, height = 900, reduced = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  await ctx.addInitScript(SPEECH);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals|@engine\//.test(e.message) && errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/web-vitals|favicon|Failed to load resource/.test(m.text()) &&
      errors.push(m.text()),
  );
  return { ctx, page, errors };
}
async function open(page, set, mode, query = "") {
  await page.goto(`${ROOT}/assess/${set}?mode=${mode}${query}`, { waitUntil: "networkidle" });
  await page.locator("[data-act=begin]").waitFor();
  if (await page.locator("#accTimer").count()) await page.locator("#accTimer").uncheck();
  await page.locator("[data-act=begin]").click();
  await page.locator(".acc-stem").waitFor();
}
const goto = async (page, n) => {
  await page
    .locator(".acc-qdot")
    .nth(n - 1)
    .click();
  await page.locator(".acc-stem").waitFor();
};
async function axe(page, label) {
  const r = await new AxeBuilder({ page })
    .include("#accCanvas")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  ok(
    bad.length === 0,
    `axe: no serious or critical violations (${label})${bad.length ? `: ${bad.map((v) => `${v.id} ${v.nodes[0]?.target}`).join("; ")}` : ""}`,
  );
}
const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

// ── Listening ────────────────────────────────────────────────────────────────
{
  const { ctx, page, errors } = await fresh();
  await open(page, "b35-listen-01", "formative");
  ok(
    await page.locator(".has-pictures").count(),
    "listening: the canvas carries the picture layer",
  );
  ok(
    (await page.locator(".acc-stim svg.acc-scene[role=img]").getAttribute("aria-label"))?.includes(
      "red kite",
    ),
    "listening: the clip's scene is an image with alt text",
  );
  ok(
    (await page.locator(".acc-choices--cards.is-large .acc-choice.has-art").count()) === 4,
    "listening: early item shows four large picture cards",
  );
  ok(
    (await page.locator(".acc-choice-art svg[aria-hidden=true]").count()) === 4,
    "listening: card pictures are decorative (the text names each choice)",
  );
  ok(
    (await page.locator(".acc-hear-choice").count()) === 4,
    "listening: learning mode offers Hear on each choice",
  );
  ok(
    (await page.locator(".acc-tools-details[open]").count()) === 0,
    "shell: tools wait behind their summary",
  );
  ok(
    (await page.locator("[data-support-tier]").allInnerTexts()).join("|") ===
      "1. Hint|2. Sentence starter|3. See an example",
    "shell: supports have plain names",
  );
  await axe(page, "listening question");
  // keyboard: arrow from A to B, check
  await page.locator(".acc-choice input").first().focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  ok(
    await page.locator(".acc-choice input[value=b]").isChecked(),
    "listening: picture cards answer by keyboard",
  );
  await page.locator("[data-act=check]").click();
  await page.locator(".acc-feedback").waitFor();
  ok(
    /on your own/i.test(await page.locator(".acc-feedback-title").innerText()),
    "listening: no help used, so correct on your own",
  );
  ok(
    await page.locator(".acc-transcript[open] mark.acc-evidence").count(),
    "listening: the evidence lens opens the transcript and marks the sentence",
  );
  ok(
    /wind was too weak/.test(await page.locator("mark.acc-evidence").first().innerText()),
    "listening: the marked words are the evidence",
  );
  ok(
    await page.locator(".acc-choice.is-right").count(),
    "listening: the right card is highlighted",
  );
  // help is honest: item 3 with Hear used
  await goto(page, 3);
  await page.locator(".acc-hear-choice").first().click();
  ok(
    (await page.evaluate(() => window.__spoken || [])).some((t) => /Proud/.test(t)),
    "listening: Hear reads the choice aloud",
  );
  await page.locator(".acc-choice input[value=d]").check();
  await page.locator("[data-act=check]").click();
  await page.locator(".acc-feedback").waitFor();
  ok(
    /with support/i.test(await page.locator(".acc-feedback-title").innerText()),
    "listening: a choice read aloud makes a right answer supported, not on your own",
  );
  // sequence strip
  await goto(page, 2);
  ok(
    (await page.locator(".acc-strip .acc-order-row.has-art").count()) === 4,
    "listening: ordering becomes a picture strip",
  );
  const firstBefore = await page.locator(".acc-order-row").first().getAttribute("data-id");
  await page.locator(".acc-order-row").first().locator("button", { hasText: "Down" }).click();
  ok(
    (await page.locator(".acc-order-row").nth(1).getAttribute("data-id")) === firstBefore,
    "listening: strip steps move with the Down button",
  );
  // matching tokens with pictures
  await goto(page, 5);
  ok(
    (await page.locator(".acc-token.has-art").count()) === 3,
    "listening: matching tokens carry object pictures",
  );
  await page.locator(".acc-scene-figure summary").click();
  await page.locator("[data-spot=clip]").click();
  ok(
    await page.locator("svg.acc-scene.has-spotlight [data-object=clip].is-spotlit").count(),
    "listening: a hotspot lights its object in the scene",
  );
  await axe(page, "listening matching with hotspots");
  {
    const [play, scene] = await page.evaluate(() =>
      [
        document.querySelector("[data-act=listen-play]"),
        document.querySelector(".acc-stim .acc-scene"),
      ].map((e) => e.getBoundingClientRect().top),
    );
    ok(play < scene, "desktop: Play comes before the listening picture");
    ok(
      await page.evaluate(() =>
        Boolean(
          document
            .querySelector("[data-act=listen-play]")
            .compareDocumentPosition(document.querySelector(".acc-stim .acc-scene")) & 4,
        ),
      ),
      "listening: Play precedes the picture in reading and Tab order too",
    );
  }
  ok(errors.length === 0, `listening: no console errors${errors.length ? `: ${errors[0]}` : ""}`);
  await ctx.close();
}

// test simulation: pictures stay, supports go
{
  const { ctx, page, errors } = await fresh();
  await open(page, "b35-listen-01", "summative");
  ok(
    (await page.locator(".acc-choice.has-art").count()) === 4,
    "test simulation: the item's own picture cards stay",
  );
  ok(
    (await page
      .locator(".acc-hear-choice, .acc-spots-wrap, .acc-transcript, .acc-helpers")
      .count()) === 0,
    "test simulation: no read-aloud, hotspots, transcript or helpers",
  );
  await goto(page, 2);
  ok(
    (await page.locator(".acc-order-row.has-art").count()) === 4,
    "test simulation: the picture strip stays",
  );
  ok(errors.length === 0, "test simulation: no console errors");
  await ctx.close();
}

// ── Reading ─────────────────────────────────────────────────────────────────
{
  const { ctx, page, errors } = await fresh();
  await open(page, "b35-read-01", "formative");
  const fig = page.locator(".acc-para").first().locator("xpath=following-sibling::*[1]");
  ok(
    (await fig.getAttribute("class"))?.includes("acc-scene-figure"),
    "reading: the figure sits right after paragraph 1",
  );
  ok(
    (await page.locator(".acc-gloss-word").count()) >= 4,
    "reading: glossed words are marked in the passage",
  );
  await page.locator(".acc-wordhelp summary").click();
  await page.locator(".acc-wordhelp-list button", { hasText: "blurry" }).click();
  ok(
    /not clear/.test(await page.locator(".acc-gloss-card").innerText()),
    "reading: word help shows a plain definition",
  );
  ok(
    await page.locator(".acc-gloss-es").isHidden(),
    "reading: Spanish stays hidden until asked for",
  );
  await page.locator(".acc-gloss-card button", { hasText: "Show in Spanish" }).click();
  ok(
    (await page.locator(".acc-gloss-es").innerText()) === "borroso",
    "reading: Spanish appears on request",
  );
  await axe(page, "reading with word help open");
  await goto(page, 3);
  for (const sel of await page.locator(".acc-cloze select").all())
    await sel.selectOption({ index: 2 });
  await page.locator("[data-act=check]").click();
  await page.locator(".acc-feedback").waitFor();
  ok(
    await page.locator(".acc-para.is-look-here").count(),
    "reading: after a miss the paragraph holding the evidence is outlined",
  );
  ok(
    (await page.locator("mark.acc-evidence").count()) === 0,
    "reading: a miss with tries left does not mark the answer sentence",
  );
  await goto(page, 7);
  ok(
    (await page.locator(".acc-zone.has-art").count()) === 4,
    "reading: matching destinations carry pictures",
  );
  ok(errors.length === 0, `reading: no console errors${errors.length ? `: ${errors[0]}` : ""}`);
  await ctx.close();
}

// ── Speaking ────────────────────────────────────────────────────────────────
{
  const { ctx, page, errors } = await fresh();
  await open(page, "b35-speak-01", "formative");
  ok(
    (await page.locator(".acc-panels[aria-hidden=true] .acc-panel svg").count()) === 4 &&
      /Scene 1: Amara/.test(await page.locator(".acc-stim").innerText()),
    "speaking: four scene pictures, hidden from screen readers because the prompt describes each one",
  );
  ok(
    await page.locator(".acc-partner .acc-bubble .acc-stem").count(),
    "speaking: the question sits in the partner's bubble",
  );
  ok((await page.locator(".acc-stem").count()) === 1, "speaking: the question is not duplicated");
  await page.locator("[data-act=hear-question]").click();
  ok(
    (await page.evaluate(() => window.__spoken || [])).some((t) => /red mitten/.test(t)),
    "speaking: Hear the question reads it aloud",
  );
  ok(
    (await page.locator(".acc-steps li").count()) === 5 &&
      (await page.locator('.acc-steps li[aria-current="step"]').innerText()) === "Get ready",
    "speaking: recorder steps start at Get ready",
  );
  ok(
    await page.locator("details.acc-helpers[open] [data-word=mitten]").count(),
    "speaking: early band opens helpers with key words",
  );
  ok(
    await page.locator(".acc-mycheck").count(),
    "speaking: the checklist is there while preparing",
  );
  await axe(page, "speaking");
  ok(errors.length === 0, `speaking: no console errors${errors.length ? `: ${errors[0]}` : ""}`);
  await ctx.close();
}

// ── Writing ─────────────────────────────────────────────────────────────────
{
  const { ctx, page, errors } = await fresh();
  await open(page, "b35-write-02", "formative");
  await goto(page, 7); // early: the rectangle
  ok(
    (await page.locator(".acc-stim svg.acc-scene").getAttribute("aria-label"))?.includes(
      "4 centimeters",
    ),
    "writing: the rectangle the prompt describes is drawn with its labels",
  );
  const ta = page.locator(".acc-textarea");
  ok((await ta.inputValue()) === "", "writing: nothing is put into the writing by itself");
  ok(
    (await page.locator("details.acc-helpers:not([open]) .acc-starter").count()) > 0 &&
      (await ta.evaluate((e) => e.getBoundingClientRect().top < innerHeight)),
    "writing: starter tiles wait behind one tap, so the writing box stays on the first screen",
  );
  await page.locator("details.acc-helpers summary").click();
  await page.locator(".acc-starter").first().click();
  await page.locator("[data-word=perimeter]").click();
  const v = await ta.inputValue();
  ok(v.length > 5 && /perimeter/.test(v), "writing: tiles add text at the cursor when pressed");
  ok(
    /\d+ words?/.test(await page.locator(".acc-write .acc-hint").innerText()) &&
      !/^0 words/.test(await page.locator(".acc-write .acc-hint").innerText()),
    "writing: the word count follows tile text",
  );
  ok(
    (await page.locator(".acc-plan").count()) === 0,
    "writing: no planning strip at the early band",
  );
  await goto(page, 6); // building: Omar's four pictures
  ok(
    (await page.locator(".acc-panels .acc-panel").count()) === 4,
    "writing: the four pictures are shown",
  );
  ok(
    await page.locator("details.acc-helpers:not([open])").count(),
    "writing: building band keeps helpers closed",
  );
  await page.locator(".acc-plan summary").click();
  await page.locator('[data-plan="Who"]').fill("Omar kitten");
  ok(
    !(await page.locator('[data-slot="Who"].is-used').count()),
    "writing: a plan note is not ticked before the writing uses it",
  );
  await page.locator(".acc-textarea").fill("One rainy day Omar saw a kitten.");
  ok(
    await page.locator('[data-slot="Who"].is-used').count(),
    "writing: the plan note ticks once the writing uses it",
  );
  await page.locator(".acc-mycheck input").first().check();
  await axe(page, "writing with plan open");
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("[data-act=begin]").click();
  await page.locator(".acc-stem").waitFor();
  ok(
    (await page.locator('[data-plan="Who"]').inputValue()) === "Omar kitten",
    "writing: plan notes survive a reload",
  );
  ok(
    await page.locator(".acc-mycheck input").first().isChecked(),
    "writing: checklist ticks survive a reload",
  );
  ok(errors.length === 0, `writing: no console errors${errors.length ? `: ${errors[0]}` : ""}`);
  await ctx.close();
}

// ── Switches and compatibility ───────────────────────────────────────────────
{
  const { ctx, page, errors } = await fresh();
  await open(page, "b35-listen-01", "formative", "&pictures=off");
  ok(
    (await page.locator(".has-pictures, svg.acc-scene, .acc-choice-art").count()) === 0,
    "switch: ?pictures=off draws the simulator without pictures",
  );
  ok(
    await page.locator(".acc-tools-details[open]").count(),
    "switch: with pictures off the tools open as before",
  );
  await page.locator(".acc-choice input[value=b]").check();
  // A sitting started without the layer resumes with it.
  await page.goto(`${ROOT}/assess/b35-listen-01?mode=formative&pictures=on`, {
    waitUntil: "networkidle",
  });
  ok(
    /Resume/.test(await page.locator("[data-act=begin]").innerText()),
    "compatibility: a sitting saved before the layer offers to resume",
  );
  await page.locator("[data-act=begin]").click();
  await page.locator(".acc-stem").waitFor();
  ok(
    await page.locator(".acc-choice.has-art input[value=b]").isChecked(),
    "compatibility: it resumes with the same answer, now with pictures",
  );
  ok(errors.length === 0, "switch: no console errors");
  await ctx.close();
}

// ── Spanish interface ───────────────────────────────────────────────────────
{
  const { ctx, page, errors } = await fresh();
  await ctx.addInitScript(() =>
    localStorage.setItem(
      "accessPracticeLab:v1:prefs",
      JSON.stringify({ lang: "es", langChosen: true, band: "3-5" }),
    ),
  );
  await page.goto(`${ROOT}/assess/b35-speak-01?mode=formative`, { waitUntil: "networkidle" });
  await page.locator("[data-act=begin]").click();
  await page.locator(".acc-stem").waitFor();
  await page.waitForTimeout(300);
  ok(
    (await page.locator(".acc-partner-name").innerText()).toLowerCase() === "tu compañero pregunta",
    "spanish: the partner label is translated",
  );
  ok(
    (await page.locator('.acc-steps li[aria-current="step"]').innerText()) === "Prepárate",
    "spanish: recorder steps are translated",
  );
  ok(
    (await page.locator("[data-word=mitten]").innerText()) === "mitten",
    "spanish: key words stay English (practice content)",
  );
  ok(
    (await page.locator(".acc-stem").getAttribute("lang")) === "en" ||
      (await page.locator(".acc-stem").evaluate((e) => e.closest("[lang]")?.lang)) === "en" ||
      /mitten/.test(await page.locator(".acc-stem").innerText()),
    "spanish: the question stays English",
  );
  await page.goto(`${ROOT}/assess/b35-read-01?mode=formative`, { waitUntil: "networkidle" });
  await page.locator("[data-act=begin]").click();
  await page.locator(".acc-stem").waitFor();
  await page.waitForTimeout(300);
  ok(
    /ayuda con palabras/i.test(await page.locator(".acc-wordhelp summary").innerText()),
    "spanish: word help is translated inside the passage pane",
  );
  ok(
    /qué hay en la imagen/i.test(await page.locator(".acc-spots-wrap summary").innerText()),
    "spanish: picture names summary is translated",
  );
  ok(errors.length === 0, "spanish: no console errors");
  await ctx.close();
}

// ── Phone, reduced motion, contrast ──────────────────────────────────────────
for (const [set, n] of [
  ["b35-listen-01", 1],
  ["b35-read-01", 1],
  ["b35-speak-01", 1],
  ["b35-write-02", 6],
]) {
  const { ctx, page, errors } = await fresh({ width: 375, height: 812, reduced: true });
  await open(page, set, "formative");
  if (n > 1) await goto(page, n);
  ok(await noOverflow(page), `phone 375px: no sideways scroll (${set})`);
  if (set === "b35-listen-01") {
    const [play, scene] = await page.evaluate(() =>
      [
        document.querySelector("[data-act=listen-play]"),
        document.querySelector(".acc-stim .acc-scene"),
      ].map((e) => e.getBoundingClientRect().top),
    );
    ok(play < scene, "phone: Play comes before the listening picture");
  }
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "#accCanvas button, #accCanvas summary, #accCanvas .acc-choice-label",
      ),
    ]
      .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5)
      .map((b) => b.className || b.tagName),
  );
  ok(
    small.length === 0,
    `phone 375px: every control is at least 44px tall (${set})${small.length ? `: ${small.slice(0, 3).join(", ")}` : ""}`,
  );
  const anim = await page.evaluate(() =>
    [...document.querySelectorAll(".has-pictures *")].some(
      (e) =>
        getComputedStyle(e).animationName !== "none" &&
        getComputedStyle(e).animationDuration !== "0s",
    ),
  );
  ok(!anim, `reduced motion: nothing animates (${set})`);
  await page.evaluate(() =>
    document.documentElement.setAttribute("data-comfort-theme", "contrast"),
  );
  await axe(page, `contrast theme, phone (${set})`);
  ok(errors.length === 0, `phone: no console errors (${set})`);
  await ctx.close();
}

await browser.close();
server.close();
if (failures.length) {
  console.error(`\nacc-picture-e2e: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("\nacc-picture-e2e: all checks passed");
