#!/usr/bin/env node
// The lesson games in a real browser (Secret Word, Roll and Talk, Sentence Bridge, What Is Hiding?), played to the end at
// two widths with axe and no sideways scroll; then the big question and the word collection across a whole lesson.
// SHOTS=<folder> also saves screenshots.
import assert from "node:assert/strict";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { loadLessons } from "../functions/_lib/bcpss/lessons.js";
import { startStudioServer } from "./lib/bcpss-studio-serve.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UNIT = "g1-math-u2";
const { lessons } = await loadLessons(UNIT);
const GAMES = ["secret_word", "talk_dice", "sentence_bridge", "picture_reveal"];
/** First lesson and step that carries a kind. */
const find = (kind) => {
  for (const l of lessons) {
    const at = l.arc.findIndex((s) => s.activity.kind === kind);
    if (at >= 0) return { lesson: l, step: at + 1, payload: l.arc[at].activity.payload };
  }
  throw new Error(`no lesson uses ${kind}`);
};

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
const url = (l, q) =>
  `${server.origin}/bcpss-teachers/language-studio/?unit=${UNIT}&lesson=${l.id}&${q}`;
const key = (page, k) => page.locator(`.st-kind [data-key="${k}"]`);

const PLAY = {
  async secret_word(page, { payload }, shot) {
    for (let i = 0; i < 4; i++) {
      await key(page, "open").click();
      const term = await page.locator(".lg-secretcard__term").textContent();
      if (i === 0) await shot("card");
      await key(page, "hide").click();
      assert.ok(
        !(await page.locator(".lg-secretcard").count()),
        "the secret is off the screen before the partner looks",
      );
      const wrong = payload.words.find((w) => w.term !== term).term;
      await page.getByRole("button", { name: wrong, exact: true }).click();
      if (i === 0) await shot("board");
      await page.locator(`[data-key="w-${term}"]`).click();
      await key(page, "next").click();
    }
  },
  async talk_dice(page, _f, shot) {
    for (let i = 0; i < 3; i++) {
      await key(page, "roll").click();
      if (i === 0) {
        await page.waitForTimeout(1300);
        await shot("rolled");
        const word = await page.locator(".lg-cube__name").first().textContent();
        await key(page, "keep-word").click();
        assert.equal(
          await page.locator(".lg-cube__name").first().textContent(),
          word,
          "keeping the word keeps it",
        );
      }
      await key(page, "said").click();
    }
    assert.ok(
      await page.locator(".sl-note--ok").isHidden(),
      "the model answer waits until it is asked for",
    );
    await key(page, "model").click();
    await shot("question");
    await key(page, "finish").click();
  },
  async sentence_bridge(page, { payload }, shot) {
    const tap = (text) =>
      page
        .locator(".lg-tray .lg-plankbtn", { hasText: text })
        .filter({ hasText: new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) })
        .first()
        .click();
    const texts = payload.chunks.map((c) => c.text);
    for (const t of [...texts].reverse()) await tap(t);
    await key(page, "walk").click();
    await page.locator(".lg-slot.is-stuck").waitFor();
    await shot("stopped");
    for (let i = texts.length - 1; i >= 0; i--) await key(page, `s${i}`).click();
    for (const t of texts) await tap(t);
    await key(page, "walk").click();
    await key(page, "c0").waitFor();
    await key(page, "c0").click();
    await page.locator("#lgOwn").fill("My own words");
    await shot("own");
    await key(page, "own-walk").click();
  },
  async picture_reveal(page, { payload }, shot) {
    for (const [i, r] of payload.rounds.entries()) {
      await page.locator(".lg-clue button").first().click();
      if (i === 0) {
        assert.ok(
          (await page.locator(".lg-tile.is-open").count()) === 3,
          "one clue opens three tiles",
        );
        await page.waitForTimeout(700);
        await shot("clue");
      }
      await page.locator(`[data-key="t-${r.term}"]`).click();
      if (i === 0) {
        await page.waitForTimeout(700);
        await shot("solved");
      }
      await key(page, "next").click();
    }
  },
};

try {
  for (const [name, width, height, reducedMotion] of [
    ["phone", 390, 844, "reduce"],
    ["laptop", 1280, 800, "no-preference"],
  ]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
    const page = await context.newPage();
    page.on(
      "pageerror",
      (e) => /web-vitals/.test(e.message) || problems.push(`${name}: ${e.message}`),
    );
    for (const kind of GAMES) {
      const f = find(kind);
      const shot = async (label) => {
        const where = `${kind} ${label} ${name}`;
        const wide = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        if (wide > 0) problems.push(`${where}: page scrolls sideways by ${wide}px`);
        const small = await page.evaluate(() =>
          [...document.querySelectorAll(".st-kind button:not(.wp-word--inline)")]
            .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5)
            .map((b) => b.textContent),
        );
        if (small.length) problems.push(`${where}: small targets ${small.join(" | ")}`);
        const { violations } = await new AxeBuilder({ page }).include(".sl").analyze();
        for (const v of violations)
          problems.push(
            `${where}: axe ${v.id} ${v.nodes[0].target} ${v.nodes[0].failureSummary?.split("\n")[1] || ""}`,
          );
        if (process.env.SHOTS)
          await page
            .locator(".sl-panel")
            .screenshot({ path: join(process.env.SHOTS, `${kind}-${label}-${name}.png`) });
      };
      await page.goto(url(f.lesson, `view=student&step=${f.step}&level=l3_4`));
      await page.locator(".st-kind > *").first().waitFor();
      await PLAY[kind](page, f, shot);
      await page.locator(".sl-win").waitFor({ timeout: 15000 });
      console.log(`✓ ${kind} played to the end (${name})`);
    }

    // Big question and word collection: the last open step of a lesson opens its pack, once.
    const l = find("picture_reveal").lesson;
    await page.evaluate(
      ([id, keys]) =>
        localStorage.setItem(
          `bcpss-lesson:2026-12:${id}`,
          JSON.stringify({
            last: "",
            done: Object.fromEntries(keys.map((k) => [k, { stars: 2 }])),
          }),
        ),
      [l.id, l.arc.map((_, i) => `arc${i + 1}`).filter((k) => k !== "arc2")],
    );
    await page.goto(url(l, "view=student&step=2&level=l3_4"));
    await page.locator("#lgFirst").fill("I think it is ten more.");
    if (process.env.SHOTS)
      await page.screenshot({ path: join(process.env.SHOTS, `lesson-top-${name}.png`) });
    await PLAY.picture_reveal(page, find("picture_reveal"), async () => {});
    await page.locator(".sl-win .lg-pack li").first().waitFor();
    assert.match(await page.locator(".lg-question__first").textContent(), /ten more/);
    assert.equal(
      await page.locator(".lg-collection .lg-pack li").count(),
      l.newcomer_path[0].payload.items.length,
    );
    if (process.env.SHOTS)
      await page.screenshot({
        path: join(process.env.SHOTS, `lesson-done-${name}.png`),
        fullPage: true,
      });
    await page.reload();
    await page.locator(".lg-collection .lg-pack li").first().waitFor();
    console.log(`✓ first idea, word pack and saved collection (${name})`);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
if (problems.length) {
  console.error(`${problems.length} problems\n - ${[...new Set(problems)].join("\n - ")}`);
  process.exit(1);
}
console.log("bcpss lesson games: all good");
