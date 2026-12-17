#!/usr/bin/env node
// BCPSS pilot lessons in a real browser: the thinking path by keyboard only, reload, every step at three widths and three
// support levels with axe, a blocked microphone, the teacher's teach / share / print row, old links, and no submissions.
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { startStudioServer } from "./lib/bcpss-studio-serve.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const STUDIO = "/bcpss-teachers/language-studio/";
const PILOTS = ["g1-ela-u2", "g6-math-u2", "g8-sci-u1", "g8-ss-u1"];
let browser;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  process.exit(
    skipExit(
      `Chromium unavailable (${String(error.message).split("\n")[0]})`,
      "Install Playwright Chromium or set PW_CHROMIUM_PATH.",
    ),
  );
}
const server = await startStudioServer(ROOT);
const problems = [];
const sent = [];
const watch = (page) => {
  page.on("pageerror", (e) => /web-vitals/.test(e.message) || problems.push(e.message));
  page.on("request", (r) => {
    if (r.method() !== "GET" || !r.url().startsWith(server.origin))
      sent.push(`${r.method()} ${r.url()}`);
  });
  return page;
};
const lesson = (unit, q) =>
  `${server.origin}${STUDIO}?unit=${unit}&lesson=${unit}-${unit === "g1-ela-u2" ? "l07" : "l01"}&${q}`;
const ready = (page) =>
  page.locator(".sl-stage .st-kind > *").first().waitFor({ state: "attached", timeout: 15000 });
let screens = 0;
try {
  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [1366, 768],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const page = watch(await context.newPage());
    for (const unit of PILOTS)
      for (const level of ["l1_2", "l3_4", "l5_6"])
        for (const step of ["2", "4", "5", "6"]) {
          await page.goto(lesson(unit, `view=student&step=${step}&level=${level}`));
          await ready(page);
          screens++;
          const where = `${unit} step ${step} ${level} ${width}px`;
          const layout = await page.evaluate(() => {
            const steps = [...document.querySelectorAll(".sl-step")].map((b) =>
              b.getBoundingClientRect(),
            );
            // Words inside a sentence (.wp-word--inline, .ra-w) are exempt here, as in bcpss-studio-sweep.mjs.
            return {
              wide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
              overlap: steps.some((a, i) =>
                steps.some(
                  (b, j) =>
                    i < j &&
                    a.right > b.left + 1 &&
                    b.right > a.left + 1 &&
                    a.bottom > b.top + 1 &&
                    b.bottom > a.top + 1,
                ),
              ),
              small: [...document.querySelectorAll(".sl-stage button, .sl-stage summary, .sl-step")]
                .filter(
                  (b) =>
                    b.checkVisibility() &&
                    !b.closest("[inert]") &&
                    !b.matches(".ra-w, .wp-word--inline"),
                )
                .map((b) => [b.textContent.trim().slice(0, 30), b.getBoundingClientRect()])
                .filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5))
                .map(([t]) => t),
            };
          });
          if (layout.wide) problems.push(`${where}: sideways scroll`);
          if (layout.overlap) problems.push(`${where}: step buttons overlap`);
          if (layout.small.length)
            problems.push(`${where}: small targets ${layout.small.slice(0, 3)}`);
          if (level === "l3_4") {
            const axe = await new AxeBuilder({ page })
              .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "wcag21a"])
              .analyze();
            for (const v of axe.violations)
              problems.push(
                `${where}: ${v.id} ${v.nodes[0].target} ${v.nodes[0].failureSummary?.split("\n")[1] || ""}`,
              );
          }
        }
    await context.close();
  }

  // The whole thinking path with the keyboard, then a reload.
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = watch(await context.newPage());
  await page.goto(lesson("g6-math-u2", "view=student&step=5&level=l3_4"));
  await ready(page);
  const tabTo = async (match) => {
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      const hit = await page.evaluate((m) => document.activeElement?.matches(m), match);
      if (hit) {
        const ring = await page.evaluate(() => {
          const host = document.activeElement.closest(".ws-fact") || document.activeElement;
          const s = getComputedStyle(host);
          return s.outlineStyle !== "none" || s.boxShadow !== "none";
        });
        assert.ok(ring, `visible focus on ${match}`);
        return;
      }
    }
    assert.fail(`keyboard never reached ${match}`);
  };
  await tabTo("[data-key=idea0]");
  await page.keyboard.press("Enter");
  await tabTo("[data-key=fact0]");
  await page.keyboard.press("Space");
  await tabTo("[data-key=fact2]");
  await page.keyboard.press("Space");
  await tabTo("[data-key=proof]");
  await page.keyboard.press("Enter");
  for (const [i, text] of ["pepper plants", "4 to 11", "all the plants are 11"].entries()) {
    await tabTo(`#ws-${i}`);
    await page.keyboard.type(text);
  }
  await page.reload();
  await ready(page);
  assert.equal(
    await page.locator("#ws-1").inputValue(),
    "4 to 11",
    "work is restored after a reload",
  );
  assert.equal(await page.locator("[data-key=idea0]").getAttribute("aria-pressed"), "true");
  await page.locator("[data-key=idea1]").click();
  await page.getByRole("button", { name: "Compare with a model" }).click();
  assert.match(await page.locator(".ws-model").innerText(), /Your first draft[\s\S]*4 to 11/);
  // A hint opens below the writing, so the question does not move.
  const top = () =>
    page.locator(".ws-prompt").evaluate((n) => n.getBoundingClientRect().top + scrollY);
  const before = await top();
  for (let i = 0; i < 3; i++) await page.locator(".sg-hints__btn").click();
  assert.equal(await top(), before, "the task stays in place when hints open");
  await page.getByRole("button", { name: "I'm done" }).click();
  const card = await page.locator(".sl-win").innerText();
  assert.match(card, /did not check if your ideas are right/);
  assert.equal(await page.locator(".sl-win .st-stars").count(), 0, "open writing gets no stars");
  const record = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("bcpss-lesson:2026-12:g6-math-u2-l01")),
  );
  assert.ok(record.done.arc5, "the step is recorded on the device");

  // Transfer check: one wrong choice first.
  await page.goto(lesson("g6-math-u2", "view=student&step=6&level=l3_4"));
  await ready(page);
  await page.locator("[data-key=o0]").click();
  assert.match(await page.locator(".sg-feedback").innerText(), /cans, then bottles/);
  for (const right of [1, 2, 0]) {
    await page.locator(`[data-key=o${right}]`).click();
    await page.locator("[data-key=next]").click();
  }
  await page.locator("[data-key=by_myself]").click();
  await page.locator("[data-key=finish]").click();
  assert.match(await page.locator(".sl-win").innerText(), /2 of 3 right on the first try/);
  const tries = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("bcpss-lesson:2026-12:g6-math-u2-l01")).done.arc6.tries.first,
  );
  assert.deepEqual(tries, { first: 2, total: 3, retries: 1, hints: 0 });

  // No teacher text for students; teacher row, closed plan, old deep links.
  const studentText = await page.locator("main").innerText();
  assert.doesNotMatch(studentText, /Plan this lesson|Teach now|answer key|Teacher tip/i);
  await page.goto(lesson("g8-ss-u1", "level=l3_4"));
  await ready(page);
  assert.equal(await page.locator(".sl-teacher").getAttribute("open"), null, "plan starts closed");
  await page.getByRole("button", { name: "Teach now" }).click();
  assert.equal(await page.evaluate(() => document.activeElement.id), "slStepsH");
  await page.locator(".sl-teacher summary").click();
  assert.ok(await page.locator("#slListenH").isVisible());
  const teacherAxe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  for (const v of teacherAxe.violations)
    problems.push(`teacher page: ${v.id} ${v.nodes[0].target}`);
  for (const [q, want] of [
    ["track=newcomer&view=student", "Point and Say: Shared Power"],
    ["step=ext&level=l5_6", "Rebut the Critic"],
    ["step=3", "What Can a Source Show?"],
  ]) {
    await page.goto(lesson("g8-ss-u1", q));
    await ready(page);
    assert.equal(await page.locator(".sl-panel h3").first().innerText(), want, q);
  }
  await page.goto(
    `${server.origin}/bcpss-teachers/?grade=6&subject=Math&unit=g6-math-u2&wida=3_4&tab=studio`,
  );
  // The unit page's lesson card carries Teach, Student view and Print for the chosen lesson.
  const teach = page.getByRole("link", { name: /^Teach/ }).first();
  await teach.waitFor();
  assert.match(await teach.getAttribute("href"), /lesson=g6-math-u2-l01/);
  assert.match(
    await page
      .getByRole("link", { name: /Student view/ })
      .first()
      .getAttribute("href"),
    /lesson=g6-math-u2-l01&view=student/,
  );

  // The Display control's spoken name contains the words on it.
  await page.goto(`${server.origin}${STUDIO}?unit=g6-math-u2&level=l3_4`);
  const display = page.locator(".st-readable");
  const shown = (await display.innerText()).replace(/\s+/g, " ").trim();
  assert.ok(
    (await display.getAttribute("aria-label")).startsWith(shown),
    `name starts with "${shown}"`,
  );
  await context.close();

  // Microphone blocked: the activity still finishes.
  const quiet = await browser.newContext({ permissions: [] });
  const mic = watch(await quiet.newPage());
  await mic.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: () => Promise.reject(new DOMException("blocked", "NotAllowedError")) },
    });
  });
  await mic.goto(
    `${server.origin}${STUDIO}?unit=g6-math-u2&lesson=g6-math-u2-l03&view=student&step=5&level=l3_4`,
  );
  await ready(mic);
  const record2 = mic.locator("[data-key=record]").first();
  if (await record2.count()) {
    await record2.click();
    await mic.getByText(/microphone is off or blocked/).waitFor();
    assert.ok(
      await mic.locator("[data-key=finish]").isEnabled(),
      "finish works without a microphone",
    );
  } else problems.push("g6-math-u2-l03 step 5 has no recorder: point this check at another lesson");
  assert.deepEqual(sent, [], "no submissions and no outside requests");
} finally {
  await browser.close();
  await server.close();
}
assert.ok(screens >= 144, `only ${screens} screens opened`);
if (problems.length) {
  for (const p of [...new Set(problems)].slice(0, 40)) console.error(` - ${p}`);
  console.error(`FAIL bcpss-pilot-e2e: ${new Set(problems).size} problems`);
  process.exit(1);
}
console.log(
  `PASS bcpss-pilot-e2e: ${screens} student screens, keyboard path, reload, transfer, teacher row, blocked microphone`,
);
