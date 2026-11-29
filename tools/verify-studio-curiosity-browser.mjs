import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";
import { curiosityManifest } from "../scripts/lib/curiosity-content.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const graph = JSON.parse(
  readFileSync(resolve(REPO_ROOT, "data/practice-studio/skill-graph.json"), "utf8"),
);
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

const root = resolve(REPO_ROOT);
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  let file = resolve(root, "." + path);
  if (!file.startsWith(root + "/")) return void res.writeHead(403).end();
  if (!existsSync(file)) file = resolve(root, "public/." + path);
  if (!existsSync(file) || !statSync(file).isFile()) return void res.writeHead(404).end();
  res.writeHead(200, {
    "Content-Type": mime[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = "http://127.0.0.1:" + server.address().port;
const executablePath = process.env.PW_CHROMIUM_PATH;
let browser;

function route(id, variant = "standard") {
  return graph.lessons.find((lesson) => lesson.id === id).source[variant];
}

const figures = {
  "3-8": ["3/2", "2.0"],
  "4-4": ["6", "5", "34", "15"],
  "6-6": [],
};
const scope = "[data-curiosity-workspace]";
const next = "[data-curiosity-reason]";
const open = "[data-studio-curiosity] > details > summary";

function requiredState(page) {
  return page.evaluate(() => {
    // The Unit 4 lab embed defines StudioRT.api without state; only the generated runtime has both.
    const api = window.StudioRT?.api;
    const practice = api?.state && api.data?.lesson ? api : undefined;
    if (!practice) return window.U4Studio.withCfg((cfg) => JSON.stringify(cfg.state));
    return JSON.stringify({
      state: Object.fromEntries(
        [
          "activeTab",
          "idx",
          "play",
          "solved1",
          "solved2",
          "solved3",
          "solved4",
          "solved5",
          "stats",
          "pathway",
          "hints",
          "att",
          "owed",
          "proof",
        ].map((key) => [key, practice.state[key]]),
      ),
      learner: localStorage.getItem("neft_studio_learner_v1"),
    });
  });
}

async function solveOptional(page, id, lang, { touch = false, probe } = {}) {
  const item = curiosityManifest.lessons[id];
  const workspace = page.locator(scope);
  const invite = page.locator(open);
  const label = lang === "en" ? (english, _spanish) => english : (_english, spanish) => spanish;
  if (touch) await invite.tap();
  else {
    await invite.focus();
    await invite.press("Enter");
  }
  await workspace.locator("form").waitFor();
  assert.equal(await workspace.getAttribute("lang"), lang);
  const prediction = workspace.locator("input[type=radio]").nth(item.predict.expected);
  if (touch) await prediction.tap();
  else await prediction.press("Space");
  const test = workspace.getByRole("button", {
    name: label("Test my prediction", "Prueba mi predicción"),
  });
  if (touch) await test.tap();
  else await test.press("Enter");
  const input = workspace.locator("input[type=number]");
  const result = workspace.locator(".curiosity-result");
  const text = await result.textContent();
  assert.ok(text.trim(), "a readable result accompanies the model");
  const table = workspace.getByRole("table");
  assert.ok(await table.getByRole("columnheader").count());
  const originalTable = await table.innerText();
  await input.fill("");
  await workspace
    .getByRole("button", { name: label("Try a fresh example", "Prueba un ejemplo nuevo") })
    .click();
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  assert.notEqual(await workspace.locator(".curiosity-status").textContent(), "");
  await input.fill(String(item.param.initial + 1));
  assert.notEqual(await result.textContent(), text, "changing one parameter updates the readout");
  assert.notEqual(await table.innerText(), originalTable, "the table and readout share state");
  await workspace
    .getByRole("button", { name: label("Reset the number", "Restablecer el número") })
    .click();
  assert.equal(await input.inputValue(), String(item.param.initial));
  await workspace
    .getByRole("button", { name: label("Try a fresh example", "Prueba un ejemplo nuevo") })
    .click();
  const transfer = workspace.locator(".curiosity-transfer");
  assert.ok((await transfer.innerText()).includes(item.transfer.prompt[lang]));
  let numeric = 0;
  const fields = transfer.locator(".curiosity-question");
  for (const [index, question] of item.transfer.questions.entries()) {
    const field = fields.nth(index);
    if (question.kind === "choice") await field.locator("input").nth(question.expected).check();
    else await field.locator("input").fill(figures[id][numeric++]);
  }
  await transfer
    .getByRole("button", { name: label("Check this example", "Comprueba este ejemplo") })
    .click();
  await transfer
    .getByRole("heading", { name: label("Your check matches", "Tu comprobación coincide") })
    .waitFor();
  const overflow = await workspace.evaluate((el) => el.scrollWidth - el.clientWidth);
  assert.ok(overflow <= 2, id + " exploration overflows by " + overflow + "px");
  // Prediction, model input and transfer have all been used by now.
  if (probe) await probe();
  await workspace
    .getByRole("button", { name: label("Back to practice", "Volver a la práctica") })
    .click();
  assert.equal(await invite.evaluate((el) => el === document.activeElement), true);
}

try {
  browser = await chromium.launch(executablePath ? { executablePath } : {});
  for (const id of ["3-8", "4-4", "6-6"]) {
    const itemSets = [];
    for (const variant of ["standard", "challenge"]) {
      const touch = variant === "standard";
      const lang = touch ? "en" : "es";
      const context = await browser.newContext({
        viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 768 },
        isMobile: touch,
        hasTouch: touch,
      });
      const page = await context.newPage();
      await page.goto(origin + route(id, variant) + (lang === "es" ? "?lang=es" : ""), {
        waitUntil: "domcontentloaded",
      });
      await page.locator(open).waitFor({ timeout: 6000 });
      itemSets.push(
        await page.evaluate(
          () =>
            window.StudioRT?.api?.data?.sections?.map((section) =>
              section.items.map((item) => item.id),
            ) ?? window.U4Studio.withCfg((cfg) => Object.values(cfg.totals)),
        ),
      );
      const before = await requiredState(page);
      if (id === "3-8" && touch) await context.setOffline(true);
      await solveOptional(page, id, lang, { touch });
      assert.equal(
        await requiredState(page),
        before,
        id + " optional work changed legacy credit or progress",
      );
      if (id === "3-8" && touch) await context.setOffline(false);
      await page.reload({ waitUntil: "domcontentloaded" });
      assert.equal(
        await page.evaluate(
          ({ id, variant }) =>
            localStorage.getItem(
              "neft_studio_curiosity_seen_v1_" +
                id +
                "_" +
                (variant === "standard" ? "practice" : "challenge"),
            ),
          { id, variant },
        ),
        "1",
        id + " remembers check exposure after reload",
      );
      if (id === "3-8" && touch) {
        await page.evaluate(() => {
          const api = window.StudioCuriosity;
          window.StudioCuriosity = {
            ...api,
            mount(root, item, options) {
              return api.mount(root, item, {
                ...options,
                onComplete(result) {
                  window.optionalOutcome = result.outcome;
                  options.onComplete(result);
                },
              });
            },
          };
        });
        await solveOptional(page, id, lang);
        assert.equal(await page.evaluate(() => window.optionalOutcome), "repaired");
      }
      await context.close();
    }
    assert.notDeepEqual(itemSets[0], itemSets[1], id + " retains its distinct challenge item set");
  }

  // The optional subtree is outside the shared save-resume record; assignment capture still works.
  for (const id of ["3-8", "4-4", "6-6"]) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await context.newPage();
    await page.goto(origin + route(id), { waitUntil: "load" });
    await page.locator(open).waitFor({ timeout: 6000 });
    await page.waitForFunction(() => window.NeftSaveResume?._started);
    await page.evaluate(() => window.NeftSaveResume.startNew("Curiosity Check", "T"));
    assert.equal(
      await page.locator("[data-studio-curiosity][data-nsr-ignore]").count(),
      1,
      id + " marks the optional subtree",
    );
    // A real assignment field, outside the optional subtree and the save-resume panel.
    // The first "show your work" box of the assignment, opened the way a student opens it.
    const field = page
      .locator(
        "xpath=//textarea[starts-with(@id,'work_')][not(ancestor::*[@data-studio-curiosity or @id='nsr-root'])]",
      )
      .first();
    await field.evaluate((el) => {
      const details = el.closest("details");
      if (details) details.open = true;
    });
    await field.waitFor({ timeout: 6000 });
    const fieldId = await field.evaluate((el) => el.id || el.name || "assignment-field");
    const typed = "assignment-evidence-" + id;
    await page.evaluate(() => {
      window.NeftSaveResume._dirty = false;
    });
    await field.fill(typed);
    assert.equal(
      await page.evaluate(() => window.NeftSaveResume._dirty),
      true,
      id + " assignment input still marks the record dirty",
    );
    const captured = () =>
      page.evaluate(() => {
        const fields = window.NeftSaveResume._captureState().fields;
        return { keys: Object.keys(fields).sort(), values: Object.values(fields).map((f) => f.v) };
      });
    const baseline = await captured();
    assert.ok(baseline.values.includes(typed), id + " assignment field is captured");
    // Leaving the assignment field fires its own change event; settle it before the optional flow.
    await field.evaluate((el) => el.blur());
    await page.evaluate(() => {
      window.NeftSaveResume._dirty = false;
    });
    await solveOptional(page, id, "en", {
      probe: async () => {
        assert.equal(
          await page.evaluate(() => window.NeftSaveResume._dirty),
          false,
          id + " optional prediction, model and transfer never mark the record dirty",
        );
        const during = await captured();
        assert.deepEqual(during.keys, baseline.keys, id + " optional controls are not captured");
        assert.deepEqual(during.values, baseline.values, id + " optional values are not captured");
      },
    });
    await page.evaluate(() => window.NeftSaveResume.save("regression"));
    await page.waitForTimeout(400);
    const saved = await page.evaluate(() =>
      JSON.stringify(window.NeftSaveResume.getState()?.fields ?? {}),
    );
    assert.ok(saved.includes(typed), id + " assignment answer is saved");
    assert.ok(!saved.includes("curiosity"), id + " no optional control reaches the saved record");
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => window.NeftSaveResume?._started);
    await page.waitForFunction(
      (value) => [...document.querySelectorAll("textarea, input")].some((el) => el.value === value),
      typed,
      { timeout: 6000 },
    );
    assert.ok(fieldId, id + " assignment answer resumes after reload");
    await context.close();
  }

  {
    const page = await browser.newPage();
    await page.goto(origin + route("3-3"), { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("[data-studio-curiosity]").count(), 0);
    assert.ok(
      await page.locator("[data-path-entry]").count(),
      "fallback retains the original diagnostic",
    );
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto(origin + route("3-8"), { waitUntil: "domcontentloaded" });
    await page.locator(".focus-more-btn").click();
    await page.locator("[data-path-entry]").click();
    await page.getByRole("button", { name: "Compare $6 and $8 directly." }).click();
    assert.equal(await page.locator(".pathway-item [data-mc]:enabled").count(), 0);
    await page.getByRole("button", { name: "Next check" }).click();
    await page.getByRole("button", { name: "Bars per dollar" }).click();
    await page.getByRole("button", { name: "See my suggested route" }).click();
    const card = page.locator(next);
    assert.equal(await card.getAttribute("data-curiosity-reason"), "closed-diagnostic");
    assert.equal(await card.getByRole("link").getAttribute("href"), route("3-2"));
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(
      await card.getAttribute("data-curiosity-reason"),
      "closed-diagnostic",
      "closed evidence resumes without a repeat",
    );
    await page.close();
  }

  {
    const page = await browser.newPage();
    await page.goto(origin + route("3-8") + "?s=4&i=1&assignmentId=synthetic", {
      waitUntil: "domcontentloaded",
    });
    assert.equal(await page.locator("#panel-4").getAttribute("class"), "tab-panel active");
    assert.equal(await page.locator("[data-studio-curiosity] details").getAttribute("open"), null);
    await page.close();
  }

  {
    const page = await browser.newPage();
    await page.goto(origin + route("3-8", "challenge"), { waitUntil: "domcontentloaded" });
    const pick = async (choice) => {
      const data = await page.evaluate((choice) => {
        const api = window.StudioRT.api;
        for (const [tab, section] of api.sections.entries()) {
          const index = section.items.findIndex((item) => item.c?.includes(choice));
          if (index < 0) continue;
          api.state.idx[tab + 1] = index;
          api.selectTab(tab + 1);
          api.render(tab + 1);
          return { tab: tab + 1, choiceIndex: section.items[index].c.indexOf(choice) };
        }
        return null;
      }, choice);
      assert.ok(data, choice + " is an actual authored option");
      await page.locator("#stage-" + data.tab + " [data-mc='" + data.choiceIndex + "']").click();
    };
    await pick("Can Y, since a bigger can costs less per liter");
    assert.equal(
      await page.locator(next).count(),
      0,
      "broad tag does not name a specific misunderstanding",
    );
    await pick("Neither. Sander B finished more boards in total, so B wins.");
    assert.equal(
      await page.locator(next).getAttribute("data-curiosity-reason"),
      "authored-misconception",
    );
    assert.match(await page.locator(next).innerText(), /matches a pattern worth checking/);
    await page.close();
  }

  // Unit 4 embeds a lab that also defines StudioRT.api (without state), so it must still take the
  // Unit 4 path: a real tagged wrong answer repairs, and finishing every section continues.
  for (const variant of ["standard", "challenge"]) {
    let page = await browser.newPage();
    await page.goto(origin + route("4-4", variant), { waitUntil: "domcontentloaded" });
    await page.locator(open).waitFor({ timeout: 6000 });
    assert.deepEqual(
      await page.evaluate(() => ({
        labApi: Boolean(window.StudioRT?.api),
        generated: Boolean(window.StudioRT?.api?.state && window.StudioRT?.api?.data?.lesson),
      })),
      { labApi: true, generated: false },
      "4-4 " + variant + " is the Unit 4 engine, not the generated runtime",
    );
    await page.locator("#tab-5").click();
    const stage = page.locator("#t5-stage-card");
    let tagged = false;
    for (let question = 0; question < 10 && !tagged; question++) {
      const choices = stage.locator("[data-t5-mc], button[data-mc]");
      const count = await choices.count();
      for (let choice = 0; choice < count && !tagged; choice++) {
        await choices.nth(choice).click();
        tagged = (await page.locator(next).count()) > 0;
        if (await stage.locator(".choice-btn.correct, [data-mc].correct").count()) break;
      }
      if (!tagged) await stage.getByRole("button", { name: /next/i }).first().click();
    }
    assert.equal(
      await page.locator(next).getAttribute("data-curiosity-reason"),
      "authored-misconception",
      "4-4 " + variant + " names the authored misconception on a real wrong answer",
    );
    // Finishing every section on a fresh visit (the guessed answers above rightly do not count as done):
    // the same signal U4Studio sets for its own exit card.
    await page.close();
    page = await browser.newPage();
    await page.goto(origin + route("4-4", variant), { waitUntil: "domcontentloaded" });
    await page.locator(open).waitFor({ timeout: 6000 });
    await page.evaluate(() => {
      const U4 = window.U4Studio;
      U4.withCfg((cfg) => {
        for (const tab of [1, 2, 3, 4, 5]) {
          const need = (cfg.need || cfg.totals)[tab];
          cfg.state["solved" + tab] = Object.fromEntries(
            Array.from({ length: need }, (_, i) => ["done-" + tab + "-" + i, true]),
          );
        }
      });
      // The page's own sequence after a solved item: the section sync and the header counter
      // (updateProgressHeader is closure-private, so write the counter the way it does).
      // sync() records one newly finished section per call, as it does when a student finishes them.
      for (let section = 0; section < 8; section++) U4.sync();
      const counter = document.getElementById("header-progress-count");
      const total = [1, 2, 3, 4, 5].reduce(
        (sum, tab) => sum + U4.withCfg((cfg) => (cfg.need || cfg.totals)[tab]),
        0,
      );
      counter.textContent = total + " / " + total;
    });
    await page
      .locator(next + '[data-curiosity-reason="finished-practice"]')
      .waitFor({ timeout: 4000 });
    assert.match(
      await page.locator(next).innerText(),
      /./,
      "4-4 " + variant + " offers a continuation when every section is complete",
    );
    await page.close();
  }
  console.log(
    "Verified six pilot practice routes, fallback, assigned deep links, specific authored repair, and optional evidence isolation.",
  );
} finally {
  await browser?.close();
  await new Promise((done) => server.close(done));
}
