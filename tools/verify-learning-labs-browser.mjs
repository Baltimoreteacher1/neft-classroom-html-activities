// Browser verification, explicitly invoked; never starts on ordinary site builds.
// Usage: node tools/verify-learning-labs-browser.mjs [--full]

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { puzzle } from "../curriculum/learning-labs/shared/math.mjs";
import { unitMission } from "../curriculum/learning-labs/shared/unit-missions.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const full = process.argv.includes("--full");
const hubOnly = process.argv.includes("--hub-only");
const onlyLab = process.argv.find((arg) => arg.startsWith("--lab="))?.slice(6);
const selectedLabs = new Set(onlyLab ? onlyLab.split(",") : []);
const artifactDir = process.env.LAB_QA_OUTPUT || resolve(REPO_ROOT, "../lab-browser-qa");
mkdirSync(artifactDir, { recursive: true });
const catalog = JSON.parse(readFileSync(join(REPO_ROOT, "data/learning-labs.json"))).labs;
const types = {
  ".html": "text/html",
  ".json": "application/json",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".wasm": "application/wasm", // the Rive runtime; production serves this type, and a wrong one is a console error
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  let file = resolve(REPO_ROOT, `.${path}`);
  if (!file.startsWith(resolve(REPO_ROOT) + "/")) {
    res.writeHead(403).end();
    return;
  }
  if (!existsSync(file)) file = join(REPO_ROOT, "public", path);
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end("Not found");
    return;
  }
  res.writeHead(200, {
    "Content-Type": types[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;
/* One lab's full walk: every tab, every level's practice, the expedition and
 * the matching game. Labs share nothing (progress is stored per lab id), so
 * the sweep runs them in parallel across LAB_WORKERS isolated browser contexts;
 * walking all 46 in one tab took ~106s of the gate's serial browser lane. */
const LAB_WORKERS = Math.max(1, Number(process.env.LAB_WORKERS) || 4);
async function sweepLab(page, item) {
  const lab = JSON.parse(
    readFileSync(join(REPO_ROOT, "curriculum/learning-labs", item.id, "content.json")),
  );
  await page.goto(origin + item.href);
  try {
    await page.locator("#level").waitFor({ timeout: 8000 });
  } catch (error) {
    console.error("Failed page:", await page.locator("body").innerText());
    throw error;
  }
  for (const tab of ["brief", "learn", "investigate", "practice", "create", "games"]) {
    await page.locator(`#tab-${tab}`).click();
    await page.locator(`#panel-${tab}`).waitFor({ state: "visible" });
    report.tabs++;
    assert.ok(await page.locator(`#panel-${tab}`).innerText());
    if (item.unit >= 2 && item.unit <= 9 && (tab === "investigate" || tab === "games")) {
      const challenge = unitMission(lab).challenge;
      if (tab === "games") await page.locator(`[data-game="unit${item.unit}"]`).click();
      const card = page.locator(`#panel-${tab} .u${item.unit}-centerpiece`);
      assert.equal(await card.count(), 1, `${item.id}: distinct math challenge in ${tab}`);
      const input = card.locator(`[name="unit${item.unit}-answer"]`);
      await input.fill("wrong");
      await card.locator('[type="submit"]').click();
      const miss = await card.locator(`.u${item.unit}-result`).innerText();
      assert.ok(!miss.includes(challenge.answer), `${item.id}: miss must not print the answer`);
      await input.fill(challenge.answer);
      await card.locator('[type="submit"]').click();
      assert.equal(
        await card.locator(`.u${item.unit}-result`).getAttribute("data-result"),
        "correct",
      );
      if (tab === "games") await page.locator('[data-game="mission"]').click();
    }
    if (tab === "learn") {
      const taught = item.unit >= 2 && item.unit <= 9;
      assert.equal(
        await page.locator(".arc-predict").count(),
        taught ? 1 : 0,
        `${item.id}: source-backed Learn scope`,
      );
      if (taught) {
        const reveal = page.locator("[data-worked] [data-reveal]");
        assert.equal(
          await reveal.isDisabled(),
          true,
          `${item.id}: prediction comes before the next reveal`,
        );
        await page
          .locator(".arc-predict textarea")
          .fill("I predict the model relationship will stay visible.");
        assert.equal(
          await reveal.isEnabled(),
          true,
          `${item.id}: prediction unlocks a single step`,
        );
        await reveal.click();
        assert.match(await page.locator("[data-worked] .step-count").innerText(), /2 of/);
      }
    }
  }
  for (const level of ["support", "core", "stretch"]) {
    await page.selectOption("#level", level);
    report.levels++;
    await page.locator("#tab-practice").click();
    const bank = lab.practice[level];
    const selected = full
      ? bank
      : [
          bank[0],
          bank.find((q) => q.type === "number"),
          bank.find((q) => q.type === "repair"),
          bank.find((q) => q.type === "explain"),
        ].filter(Boolean);
    for (const q of selected) {
      await page.locator(`[data-question="${bank.indexOf(q)}"]`).click();
      if (item.id === "hundred-square-studio" && level === "core") {
        const summary = page.locator(".question .practice-model > summary");
        if (q.id === "core-model") {
          await summary.press("Enter");
          const control = page.locator(".question .practice-model [data-control='0']");
          const original = await control.inputValue();
          assert.equal(original, q.parameters[0].split(": ").at(-1));
          await control.fill(String(Number(original) + 1));
          await page.reload();
          assert.equal(await control.inputValue(), String(Number(original) + 1));
          await page.locator(".question .practice-model [data-reset]").click();
          assert.equal(await control.inputValue(), original);
          await summary.press("Enter");
        } else {
          assert.equal(await summary.count(), 0, "show only models with question quantities");
          if (q.type === "choice") {
            await page
              .locator(`.question input[value="${(q.answer + 1) % q.choices.length}"]`)
              .check();
            await page.locator('.question button[type="submit"]').click();
            assert.equal(await page.locator("[data-explain]").isVisible(), false);
            assert.equal(await page.locator(".question .explanation").isVisible(), false);
          }
        }
      }
      if (q.type === "choice" || q.type === "repair")
        await page.locator(`.question input[value="${q.answer}"]`).check();
      else
        await page
          .locator('.question [name="answer"]')
          .fill(
            q.type === "number"
              ? String(q.answer)
              : q.evidenceMode === "fresh-check"
                ? q.explanation
                : "I compared the given quantities, used a model, and checked my reasoning with the lesson.",
          );
      await page.locator('.question button[type="submit"]').click();
      const feedback = await page.locator(".practice-feedback").innerText();
      assert.match(
        feedback,
        q.type === "explain" ? /saved/ : /That works/,
        `${item.id} ${q.id}: ${feedback}`,
      );
      if (q.type === "explain") {
        assert.equal(
          await page.locator(`[data-question="${bank.indexOf(q)}"]`).getAttribute("class"),
          "is-tried",
          "a saved draft is not a reviewed explanation",
        );
        await page
          .locator("[data-comparison]")
          .fill(
            "My model shows the same quantities as the calculation, so the claim matches this case.",
          );
        await page.locator("[data-finish-comparison]").click();
        assert.match(
          await page.locator(".practice-feedback").innerText(),
          /not an automatic grade/i,
        );
        assert.equal(
          await page.locator(`[data-question="${bank.indexOf(q)}"]`).getAttribute("class"),
          "is-done",
        );
      }
      report.answers++;
    }
  }
  if (item.id === "hundred-square-studio") {
    await page.selectOption("#level", "core");
    await page.locator("#tab-practice").click();
    const bank = lab.practice.core;
    const fresh = bank.find((q) => q.evidenceMode === "fresh-check");
    if (fresh) {
      await page.locator(`[data-question="${bank.indexOf(fresh)}"]`).click();
      assert.equal(
        await page.locator("#panel-practice details.practice-model").count(),
        0,
        "a source problem should not open the lab model on unrelated values",
      );
      await page.locator('.question [name="answer"]').fill(fresh.explanation);
      await page.locator('.question button[type="submit"]').click();
      const key = `eduwonderlab:learning-lab:v1:${item.id}`;
      const first = await page.evaluate(
        ({ key, id }) => JSON.parse(localStorage.getItem(key)).practice[id].firstResponse,
        { key, id: fresh.id },
      );
      assert.equal(first.input, fresh.explanation);
      assert.equal(first.taskSupport, "No task support recorded");
      await page
        .locator("[data-comparison]")
        .fill("My quantities and calculation match the whole in this new case.");
      await page.reload();
      await page.locator("[data-comparison]").waitFor();
      assert.equal(
        await page.locator("[data-comparison]").inputValue(),
        "My quantities and calculation match the whole in this new case.",
      );
      await page.locator('.question [name="answer"]').fill(`Revised: ${fresh.explanation}`);
      await page.locator('.question button[type="submit"]').click();
      assert.deepEqual(
        await page.evaluate(
          ({ key, id }) => JSON.parse(localStorage.getItem(key)).practice[id].firstResponse,
          { key, id: fresh.id },
        ),
        first,
        "revision retains the original evidence",
      );
      await page.locator("[data-finish-comparison]").click();
      const downloadPromise = page.waitForEvent("download");
      await page.locator("#download").click();
      const downloaded = await downloadPromise;
      const text = readFileSync(await downloaded.path(), "utf8");
      assert.match(text, /First response:/);
      assert.match(text, /Comparison \/ revision evidence:/);
      assert.match(text, /Source: Reveal Lesson 4.1, Session 1/);

      await page.selectOption("#level", "support");
      const supported = lab.practice.support.find(
        (q) => q.evidenceMode === "fresh-check" && q.lesson !== fresh.lesson,
      );
      assert.ok(supported, "a second source check tests a first attempt with task support");
      await page.locator(`[data-question="${lab.practice.support.indexOf(supported)}"]`).click();
      await page.locator("[data-hint]").click();
      await page.locator('.question [name="answer"]').fill(supported.explanation);
      await page.locator('.question button[type="submit"]').click();
      const assisted = await page.evaluate(
        ({ key, id }) => JSON.parse(localStorage.getItem(key)).practice[id].firstResponse,
        { key, id: supported.id },
      );
      assert.equal(assisted.taskSupport, "Task support used");
    }
  }
  for (const gameLevel of full ? ["support", "core", "stretch"] : ["core"]) {
    await page.selectOption("#level", gameLevel);
    await page.locator("#tab-games").click();
    // The finale is a route-map expedition: start a fresh one if a previous
    // level already restored all three destinations, then restore them out
    // of order to exercise route choice.
    if (await page.locator("[data-replay]").isVisible())
      await page.locator("[data-replay]").click();
    for (const r of [2, 0, 1]) {
      await page.locator(`[data-site="${r}"]`).click();
      // The puzzle level adapts to the student (a clean restore raises the next one), so the
      // page states the level it built rather than the test re-deriving it.
      const tier = Number(await page.locator(".lab-expedition-deck").getAttribute("data-level"));
      assert.ok([0, 1, 2].includes(tier), `${item.id} game destination ${r} states its level`);
      const round = Number(await page.locator(".lab-expedition-deck").getAttribute("data-round"));
      const p = puzzle(lab.model, round, tier);
      if (lab.model.kind === "inequality") {
        // The default includes equality; choose an interior solution or counterexample.
        const threshold = p.start[0],
          pass = r % 2 === 0;
        const value =
          lab.model.mode === "entry" ? threshold + (pass ? 1 : -1) : threshold + (pass ? -1 : 1);
        await page.locator("#game-1").fill(String(value));
      } else await page.locator(`#game-${p.free}`).fill(String(p.goal[p.free]));
      await page.locator("[data-check]").click();
      assert.match(
        await page.locator(".game-feedback").innerText(),
        /restored(?: on [^.]+)?\./,
        `${item.id} game destination ${r}`,
      );
      await page.locator("[data-check]").click();
      report.puzzleRounds++;
    }
    assert.match(await page.locator(".lab-expedition-status").innerText(), /Expedition complete/);
    await page.locator('[data-game="match"]').click();
    const first = await page.locator("[data-card]").count();
    assert.ok(first >= 8);
    const revealed = new Map();
    // Read each card through the UI, including the mismatch/retry path.
    for (let i = 0; i < first; i += 2) {
      for (const j of [i, i + 1]) {
        await page.locator(`[data-card="${j}"]`).click();
        revealed.set(await page.locator(`[data-card="${j}"] span`).last().innerText(), j);
      }
      if (await page.locator("[data-clear]").isVisible())
        await page.locator("[data-clear]").click();
    }
    // Each round deals words drawn from the whole word bank, not its first few.
    const dealt = lab.vocabulary.filter((v) => revealed.has(v.term));
    assert.equal(dealt.length, gameLevel === "stretch" ? 6 : 4);
    for (const v of dealt) {
      const a = revealed.get(v.term),
        b = revealed.get(v.definition);
      assert.notEqual(a, undefined);
      assert.notEqual(b, undefined);
      if (await page.locator(`[data-card="${a}"]`).isDisabled()) continue;
      await page.locator(`[data-card="${a}"]`).click();
      await page.locator(`[data-card="${b}"]`).click();
    }
    assert.match(await page.locator(".match-status").innerText(), /All \d+ connections found/);
    report.matchingGames++;
  }
  report.labs++;
  if (report.labs % 10 === 0)
    console.log(
      `Browser sweep: ${report.labs}/${catalog.length} labs, ${report.answers} answers checked.`,
    );
}

let browser;
const report = {
  labs: 0,
  tabs: 0,
  levels: 0,
  answers: 0,
  puzzleRounds: 0,
  matchingGames: 0,
  accessibility: [],
  screenshots: [],
  errors: [],
};
try {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1365, height: 900 },
    reducedMotion: "reduce",
  });
  const watch = (p) => {
    p.on("pageerror", (error) => report.errors.push(error.message));
    p.on("console", (message) => {
      if (message.type() === "error") console.error("Browser console:", message.text());
    });
    return p;
  };
  const page = watch(await context.newPage());
  if (!hubOnly) {
    const queue = catalog.filter((item) => !selectedLabs.size || selectedLabs.has(item.id));
    let nextLab = 0;
    await Promise.all(
      Array.from({ length: Math.min(LAB_WORKERS, queue.length) }, async () => {
        const labContext = await browser.newContext({
          viewport: { width: 1365, height: 900 },
          reducedMotion: "reduce",
        });
        const labPage = watch(await labContext.newPage());
        try {
          while (nextLab < queue.length) await sweepLab(labPage, queue[nextLab++]);
        } finally {
          await labContext.close();
        }
      }),
    );
    // Keyboard tabs, resume, wrong-answer feedback, storage errors, export, print.
    await page.goto(origin + "/curriculum/learning-labs/recipe-remix/");
    await page.locator("#level").waitFor();
    await page.locator("#tab-brief").click();
    await page.locator("#tab-brief").focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#tab-learn").getAttribute("aria-selected"), "true");
    // Learn step: "Watch the model move" sweeps the controls and always restores the student's own values.
    await page.locator("#panel-learn .practice-model summary").first().click();
    const ctl = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("#panel-learn [data-control]")].map((e) => e.value),
      );
    await page.locator("#panel-learn [data-watch]").waitFor();
    const watchBefore = await ctl();
    await page.locator("#panel-learn [data-watch]").click();
    await page.waitForFunction(
      () =>
        /Done|Stopped/.test(document.querySelector("#panel-learn .watch-note")?.textContent || ""),
      null,
      { timeout: 40000 },
    );
    assert.deepEqual(await ctl(), watchBefore, "watch restores the student's values");
    await page.locator("#tab-create").click();
    await page
      .locator("#creation")
      .fill("QA sample: 3 parts juice to 2 parts water; 6 and 4 make an equivalent ratio.");
    await page.reload();
    await page.locator("#creation").waitFor();
    assert.match(await page.locator("#creation").inputValue(), /QA sample/);
    const downloadPromise = page.waitForEvent("download");
    await page.locator("#download").click();
    const file = await downloadPromise;
    assert.match(file.suggestedFilename(), /my-work.txt/);
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    assert.match(await page.locator("#print-report").textContent(), /QA sample/);
    await page.locator("#tab-investigate").click();
    await page.locator("#model-0").fill("");
    assert.match(await page.locator("#panel-investigate .model-error").innerText(), /Use/);
    await page.locator("#model-1").fill("4");
    assert.match(await page.locator("#panel-investigate .model-error").innerText(), /Use/);
    await page.locator("#panel-investigate [data-reset]").click();
    await page.locator("#tab-practice").click();
    const recipe = JSON.parse(
      readFileSync(join(REPO_ROOT, "curriculum/learning-labs/recipe-remix/content.json")),
    );
    const numeric = recipe.practice.core.find((q) => q.type === "number");
    await page.locator(`[data-question="${recipe.practice.core.indexOf(numeric)}"]`).click();
    await page.locator('.question [name="answer"]').fill("99999");
    await page.locator('.question button[type="submit"]').click();
    assert.match(await page.locator(".practice-feedback").innerText(), /another look/);
    await page.goto(origin + "/curriculum/learning-labs/wrap-lab/#investigate");
    await page.locator('#panel-investigate [data-shape="pyramid"]').click();
    await page.locator("#model-0").fill("6");
    await page.locator("#model-2").fill("5");
    assert.match(
      await page.locator("#panel-investigate .model-readout").innerText(),
      /96 square units/,
    );
    await page.locator("#model-2").fill("2");
    assert.match(
      await page.locator("#panel-investigate .model-readout").innerText(),
      /do not form/,
    );
    const offlineSave = await context.newPage();
    await offlineSave.addInitScript(() => {
      Storage.prototype.setItem = function () {
        throw new Error("Storage unavailable in this test");
      };
    });
    await offlineSave.goto(origin + "/curriculum/learning-labs/recipe-remix/");
    await offlineSave.locator("#level").waitFor();
    assert.match(await offlineSave.locator("#save-status").innerText(), /unavailable/);
    await offlineSave.locator("#tab-create").click();
    await offlineSave.locator("#creation").fill("Work remains usable without browser storage.");
    await offlineSave.locator("#tab-brief").click();
    await offlineSave.locator("#tab-create").click();
    assert.match(await offlineSave.locator("#creation").inputValue(), /remains usable/);
    await offlineSave.close();
    // Screenshots and accessibility checks across different workspaces and sizes.
    for (const [slug, width, height, tab] of [
      ["recipe-remix", 1365, 900, "investigate"],
      ["middle-ground", 1024, 768, "investigate"],
      ["packaging-workshop", 1365, 900, "investigate"],
      ["coordinate-couriers", 390, 844, "investigate"],
      ["balance-bureau", 390, 844, "practice"],
      ["hundred-square-studio", 1365, 900, "games"],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(`${origin}/curriculum/learning-labs/${slug}/#${tab}`);
      await page.reload();
      // On a phone the level and save tools sit in one disclosure.
      if (width <= 600) await page.locator(".lab-tools > summary").click();
      await page.locator("#level").waitFor();
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${slug} horizontal overflow`,
      );
      const filename = `${slug}-${width}-${tab}.png`;
      await page.screenshot({ path: join(artifactDir, filename), fullPage: true });
      if (tab === "investigate")
        await page
          .locator(".model-workspace")
          .screenshot({ path: join(artifactDir, `${slug}-${width}-model.png`) });
      report.screenshots.push(filename);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      report.accessibility.push({
        slug,
        width,
        violations: result.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.length,
          summary: v.nodes[0]?.failureSummary,
        })),
      });
    }
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${origin}/curriculum/learning-labs/hundred-square-studio/`);
    await page.locator("#tab-investigate").click();
    const percentInput = page
      .locator('#panel-investigate .model-workspace [data-control="0"]')
      .first();
    await percentInput.fill("150");
    assert.equal(
      await page.locator("#panel-investigate .model-picture rect.shape").first().count(),
      1,
    );
    assert.equal(await page.locator("#panel-investigate .model-picture rect.shape").count(), 150);
    assert.match(await page.locator("#panel-investigate .model-picture").innerText(), /150%/);
    await percentInput.fill("35");
    await page.locator("#panel-investigate .model-picture rect").nth(149).click();
    assert.equal(
      await percentInput.inputValue(),
      "150",
      "touching the second whole updates the percent control",
    );
    await page
      .locator("#panel-investigate .model-workspace")
      .first()
      .screenshot({ path: join(artifactDir, "hundred-square-studio-1024-150-percent.png") });
    await page.setViewportSize({ width: 1365, height: 900 });
    await page.goto(`${origin}/curriculum/learning-labs/`);
    assert.equal(await page.locator(".lab-card").count(), catalog.length);
    await page.screenshot({ path: join(artifactDir, "catalog.png"), fullPage: false });
    assert.deepEqual(report.errors, [], "New lab pages must have no runtime errors");
    assert.ok(
      report.accessibility.every((r) => r.violations.length === 0),
      JSON.stringify(report.accessibility),
    );
  }
  if (hubOnly || !process.argv.includes("--labs-only")) {
    const hub = await context.newPage();
    await hub.goto(origin + "/curriculum/units/");
    // A bare URL opens the unit being taught today (district pacing), not
    // necessarily Unit 1, so wait for whichever card the browser shows.
    await hub.locator(".unit-card:not([hidden])").first().waitFor();
    report.curriculumLinks = 0;
    for (const item of catalog) {
      // Navigate through the public unit picker before using that unit's lessons.
      await hub.locator("#units-browser-select").selectOption(String(item.unit));
      for (const lesson of item.lessons) {
        const card = hub.locator(".unit-card").nth(item.unit - 1);
        const options = await card
          .locator(".lesson-select option")
          .evaluateAll((nodes) => nodes.map((el) => ({ value: el.value, text: el.textContent })));
        // The picker prints the hub's "Lesson 3.1" numbering; ids are "3-1".
        const option = options.find((o) =>
          new RegExp(`\\b${lesson.replace("-", "[-.]")}\\b`).test(o.text),
        );
        assert.ok(
          option,
          `Lesson ${lesson} must appear in its unit selector: ${JSON.stringify(options)}`,
        );
        await card.locator(".lesson-select").selectOption(option.value);
        await card.locator(`.lesson-outline a[href="${item.href}"]`).waitFor();
        assert.match(
          await card.locator(".lesson-outline").innerText(),
          /Interactive Learning Labs/i,
        );
        report.curriculumLinks++;
      }
    }
    await hub.locator(".units-refine > summary").click();
    await hub.locator('[data-filter="learninglabs"]').click();
    assert.equal(
      await hub.locator('[data-filter="learninglabs"]').getAttribute("aria-pressed"),
      "true",
    );
    // Resource filters use paginated lesson cards; all matching lessons remain
    // in the result set and their materials expand through the public control.
    assert.equal(await hub.locator(".search-result-item").count(), report.curriculumLinks);
    assert.equal(await hub.locator(".search-result-item:visible").count(), 8);
    const firstResult = hub.locator(".search-result-item:visible").first();
    await firstResult.locator(".units-result-details > summary").click();
    await firstResult.locator('a[href^="/curriculum/learning-labs/"]:visible').first().waitFor();
    await hub.screenshot({
      path: join(artifactDir, "curriculum-learning-labs.png"),
      fullPage: false,
    });
    await hub.close();
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  writeFileSync(
    join(
      artifactDir,
      hubOnly
        ? "hub-report.json"
        : selectedLabs.size > 1
          ? "selected-labs-report.json"
          : onlyLab
            ? `${onlyLab}-report.json`
            : "report.json",
    ),
    JSON.stringify(report, null, 2),
  );
  await browser?.close();
  await new Promise((r) => server.close(r));
}
