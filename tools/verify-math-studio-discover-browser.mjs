// The opening investigations in a real browser, played the way a student plays them: cover, a wrong test, the right one,
// a wrong prediction then the right one, the new problem, a reload part-way, Spanish, keyboard, phone width, axe.
//   node tools/verify-math-studio-discover-browser.mjs [--shots=<dir>]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { SCENES, transferAnswer } from "../assets/math-studio/discover-scenes.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";
import { serveRepo } from "./lib/serve-repo.mjs";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
const DIR = join(REPO_ROOT, "data/math-studio/discover");
const all = readdirSync(DIR).map((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")));
const { server, base } = await serveRepo();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.log(`SKIP verify-math-studio-discover-browser: no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 3);
}
const failures = [];
let checks = 0;
const ok = (cond, id, msg) => {
  checks++;
  if (!cond) failures.push(`${id}: ${msg}`);
};

/** Press the controls a student would press to solve the hands-on task. */
async function solve(page, d) {
  const press = async (key, n) => {
    for (let i = 0; i < n; i++) await page.click(`[data-key="${key}"][data-by="1"]`);
  };
  if (d.scene === "mix") await press("juice", 3), await press("water", 2);
  if (d.scene === "cover") await press("w", 3), await press("h", 2);
  if (d.scene === "depth") await press("diver", 6), await press("bird", 3);
  if (d.scene === "balance") await press("x", 6);
  if (d.scene === "level")
    for (const to of [0, 0, 0, 3]) {
      await page.click('[data-tap="2"]');
      await page.click(`[data-tap="${to}"]`);
    }
}
async function noOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
}

async function playThrough(d, { width, height, es, reduced }) {
  const id = `${d.lesson} ${width}px${es ? " es" : ""}`;
  const ctx = await browser.newContext({
    viewport: { width, height },
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000); // a loaded machine can take 10 s per step
  page.on("pageerror", (e) => failures.push(`${id}: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !/404/.test(m.text())) failures.push(`${id}: ${m.text()}`);
  });
  if (es) await ctx.addInitScript(() => localStorage.setItem("ewl:math-studio:lang", "es"));
  const shot = (name) =>
    shots
      ? page.screenshot({ path: `${shots}/${d.lesson}-${width}${es ? "-es" : ""}-${name}.png` })
      : null;
  const axe = async (name) => {
    await page.evaluate(() => scrollTo(0, 0)); // nothing under the sticky bar
    const r = await new AxeBuilder({ page })
      .include("#understand")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    ok(
      !r.violations.length,
      id,
      `axe ${name}: ${r.violations.map((v) => `${v.id} ${v.nodes[0].target}`).join("; ")}`,
    );
  };
  const say = page.locator(".dsc-say");
  await page.goto(`${base}/math/studio/${d.lesson}/`);
  const root = page.locator("#ms-discover");
  await page.locator("#ms-discover[data-ready]").waitFor();
  ok(
    await page.locator("[data-ustep]").first().isVisible(),
    id,
    "the lesson cards show under the cover",
  );
  ok(await noOverflow(page), id, "cover overflows");
  await shot("1-cover");
  await axe("cover");

  await page.click("[data-start]");
  ok(!(await page.locator("[data-ustep]").first().isVisible()), id, "cards hide while it is open");
  ok(
    await page.evaluate(() => document.activeElement.className === "dsc-ask"),
    id,
    "focus on the task",
  );
  await page.click("[data-test]");
  await page.locator('.dsc-say[data-ok="false"]').waitFor();
  await shot("2-miss");
  ok(
    !(await page.locator('[data-phase="predict"]').count()),
    id,
    "a miss does not open the next part",
  );
  await solve(page, d);
  ok((await say.textContent()) === "", id, "changing a number clears the old result");
  await page.click("[data-test]");
  await page.locator('.dsc-say[data-ok="true"]').waitFor();
  await shot("3-match");
  await axe("play");
  ok(await noOverflow(page), id, "play overflows");

  await page.click('[data-phase="predict"]');
  const scene = SCENES[d.scene];
  const right = d.predict.choices.findIndex((c) => scene.isRight(d.predict.task, c));
  const wrong = d.predict.choices.findIndex((_, i) => i !== right);
  await shot("4-predict");
  const before = await page.locator(".dsc-scene svg").getAttribute("aria-label");
  ok(await page.locator("[data-lock]").isDisabled(), id, "no lock-in before a choice");
  await page.check(`[name="dsc-guess"][value="${right}"]`);
  ok(
    (await page.locator(".dsc-scene svg").getAttribute("aria-label")) === before,
    id,
    "picking an answer reveals nothing",
  );
  await page.check(`[name="dsc-guess"][value="${wrong}"]`);
  await page.click("[data-lock]");
  await page.locator('.dsc-say[data-ok="false"]').waitFor();
  await shot("5-wrong-prediction");
  await axe("predict");

  await page.waitForTimeout(250);
  await page.reload();
  await page.locator("#ms-discover[data-ready]").waitFor();
  ok((await page.locator("[data-start]").textContent()).includes("Keep going"), id, "resumes");
  await page.click("[data-start]");
  ok(
    await page.locator(`[name="dsc-guess"][value="${wrong}"]`).isDisabled(),
    id,
    "first guess kept",
  );
  await page.check(`[name="dsc-guess"][value="${right}"]`);
  await page.click("[data-lock]");
  await page.locator('.dsc-say[data-ok="true"]').waitFor();
  await shot("6-right-prediction");

  // Closing the tab before "Next" must lead on to the new problem, not back to a used-up list.
  await page.waitForTimeout(250);
  await page.reload();
  await page.locator("#ms-discover[data-ready]").waitFor();
  await page.click("[data-start]");
  ok(await page.locator(".dsc-form").isVisible(), id, "a right prediction survives a reload");
  const want = transferAnswer(d.transfer);
  if (d.transfer.choices) {
    await page.check(`[name="dsc-own"][value="${(want + 1) % d.transfer.choices.length}"]`);
    await page.dblclick(".dsc-form [type=submit]");
    await page.locator('.dsc-say[data-ok="false"]').waitFor();
    await page.check(`[name="dsc-own"][value="${want}"]`);
  } else {
    const fill = async (v) => {
      for (const [i, n] of [v].flat().entries()) await page.fill(`#dsc-in${i}`, String(n));
    };
    await fill(d.transfer.mistakes[0].answer);
    await page.dblclick(".dsc-form [type=submit]");
    await page.locator('.dsc-say[data-ok="false"]').waitFor();
    await fill(want);
  }
  await shot("7-own");
  await axe("transfer");
  await page.click(".dsc-form [type=submit]");
  await page.locator('.dsc-say[data-ok="true"]').waitFor();
  await page.waitForTimeout(250);
  await page.reload();
  await page.locator("#ms-discover[data-ready]").waitFor();
  await page.click("[data-start]");
  ok((await root.textContent()).includes("second try"), id, "reports the second try honestly");
  await shot("8-found");
  await axe("found");
  ok(await noOverflow(page), id, "found overflows");
  const record = () =>
    page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)).discover,
      `ewl:math-studio:v1:${d.lesson}`,
    );
  await page.click("[data-again]");
  await page.waitForTimeout(250);
  const replay = await record();
  ok(replay.guess === wrong && replay.result === "second", id, "a replay keeps the first record");
  await page.click("[data-leave]");
  await page.click("[data-start]");
  await page.click("[data-leave]");
  ok(await page.locator("[data-ustep]").first().isVisible(), id, "the lesson cards come back");
  await shot("9-strip");
  await page.click('.ms-stagebar [data-stage-link="reflect"]');
  ok(
    await page.locator("#ms-discover-callback").isVisible(),
    id,
    "Reflect brings the question back",
  );
  await shot("10-reflect");

  // Start over erases it.
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("details")) el.open = true;
  });
  await page.click("#ms-reset");
  await page.click("#ms-reset");
  await page.waitForLoadState("load");
  await page.goto(`${base}/math/studio/${d.lesson}/`);
  await page.locator("#ms-discover[data-ready]").waitFor();
  ok(!(await page.locator(".dsc-cover--small").count()), id, "Start over brings the cover back");
  await ctx.close();
}

/** Returning students, direct links and other lessons. */
async function edges() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(`${base}/math/studio/3-2/`);
  ok(!(await page.locator("#ms-discover").count()), "3-2", "a lesson without data is unchanged");
  await page.goto(`${base}/math/studio/3-1/#practice`);
  await page.locator("#ms-discover[data-ready]").waitFor({ state: "attached" });
  ok(!(await page.locator("#ms-discover").isVisible()), "3-1", "#practice skips the cover");
  // Seeded in a fresh page: leaving a lab saves its state, which would overwrite a seed made there.
  await page.goto(`${base}/math/studio/3-2/`);
  await page.evaluate(() =>
    localStorage.setItem(
      "ewl:math-studio:v1:3-1",
      JSON.stringify({
        version: 1,
        lessonId: "3-1",
        stage: "understand",
        visited: ["understand"],
        updatedAt: 1,
        understand: { step: 2, at: 2, answer: "", checks: {} },
      }),
    ),
  );
  await page.goto(`${base}/math/studio/3-1/`);
  await page.locator("#ms-discover[data-ready]").waitFor();
  ok(await page.locator(".dsc-cover--small").count(), "3-1", "old saved work gets the small strip");
  ok(
    (await page.locator(".ms-uprogress__text").textContent()).includes("Step 3"),
    "3-1",
    "old step kept",
  );
  // Keyboard only, with motion on.
  await page.focus("[data-start]");
  await page.keyboard.press("Enter");
  await page.focus('[data-key="juice"][data-by="1"]');
  await page.keyboard.press("Enter");
  ok(
    (await page.locator('[data-value="juice"]').textContent()) === "1",
    "3-1",
    "keyboard sets amounts",
  );
  ok(
    await page.evaluate(() => document.activeElement.dataset.key === "juice"),
    "3-1",
    "focus stays on the control",
  );
  // Tapping the picture does the same job.
  await page.locator('.dsc-scene [data-hit="water"]').click();
  ok(
    (await page.locator('[data-value="water"]').textContent()) === "1",
    "3-1",
    "tapping the carton pours",
  );
  // Dragging the corner of the grass resizes it.
  await page.goto(`${base}/math/studio/5-1/`);
  await page.click("[data-start]");
  const box = await page.locator(".dsc-scene .dsc-drag circle").boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y - 60, { steps: 6 });
  await page.mouse.up();
  ok(
    Number(await page.locator('[data-value="w"]').textContent()) > 4,
    "5-1",
    "dragging widens the grass",
  );
  ok(
    Number(await page.locator('[data-value="h"]').textContent()) > 2,
    "5-1",
    "dragging raises the grass",
  );
  await ctx.close();
}

await Promise.all([
  ...all.map(async (d) => {
    for (const view of [
      { width: 1366, height: 768, reduced: false },
      { width: 390, height: 844, es: true, reduced: true },
    ])
      await playThrough(d, view).catch((e) =>
        failures.push(`${d.lesson} ${view.width}px: ${e.message}`),
      );
  }),
  edges().catch((e) => failures.push(`edges: ${e.message}`)),
]);
await browser.close();
server.close();
if (failures.length) {
  console.error(
    `Opening investigations: ${failures.length} problem(s)\n  ${failures.join("\n  ")}`,
  );
  process.exit(1);
}
console.log(`Opening investigations: ${all.length} lessons, ${checks} checks passed.`);
