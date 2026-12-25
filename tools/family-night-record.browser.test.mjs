// A family that comes back to the same lesson on a second night must get that night ticked on the
// weekly sheet. Until 2026-12-24 a night was recorded only the first time a lesson's goal was ever met.
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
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

/** Picks the right choice and presses Check on each listed problem, the way a child does. */
async function check(page, indexes) {
  for (const n of indexes) {
    await page.evaluate((index) => {
      const box = document
        .getElementById(`problem_${index}`)
        ?.querySelector(".mc-options[data-correct]");
      if (!box) throw new Error(`problem_${index} is not a choice question`);
      // A solved problem's Check row is hidden by CSS, so a family cannot press it again.
      const row = box.closest(".problem-section").querySelector(".problem-check-row");
      if (getComputedStyle(row).display === "none")
        throw new Error(`problem_${index} shows no Check button to a family`);
      box.querySelector(`input[value="${box.dataset.correct}"]`).click();
      box.closest(".problem-section").querySelector("button.btn-check-one").click();
    }, n);
  }
}

/** The only way back to a solved problem: the button on the page, then its confirmation. */
async function startOver(page) {
  await page.evaluate(() => window.switchHomeworkTab("done"));
  const button = page.locator('[data-tab-panel="done"] [data-act="resetWorksheet"]').last();
  // It can sit inside a closed "more" section; a family opens that first.
  await button.evaluate((el) =>
    el.closest("details:not([open])")?.querySelector("summary").click(),
  );
  await button.click();
  await page.getByRole("button", { name: /Yes, reset/ }).click();
  await page.waitForFunction(() => !document.querySelector(".problem-section.correct"));
  await page.evaluate(() => window.switchHomeworkTab("check"));
}

/** Checks every problem Quick practice shows. */
async function practise(page) {
  await page
    .getByRole("button", { name: /Quick practice/ })
    .first()
    .click();
  const total = await page.evaluate(() => window.hwGoalSnapshot().goal);
  await check(
    page,
    Array.from({ length: total }, (_, n) => n),
  );
  return total;
}

async function open(context, day) {
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${day}T18:00:00`));
  await page.goto(`${origin}/lessons/6-6/homework.html`, { waitUntil: "load" });
  return page;
}
const nightsOn = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("hw_family_nights_v1") || "[]"));

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const stored = [];
  for (const [night, day] of ["2027-01-06", "2027-01-07"].entries()) {
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(`${day}T18:00:00`));
    await page.goto(`${origin}/lessons/6-6/homework.html`, { waitUntil: "load" });
    if (night > 0) await startOver(page);
    assert.equal(await practise(page), 5, "6-6 shows five problems in Quick practice");
    await page.waitForFunction(
      (date) => (localStorage.getItem("ws:v1:2027-01-04") || "").includes(date),
      day,
      { timeout: 5000 },
    );
    assert.equal(
      await page.locator("#hw_streak_banner").isVisible(),
      false,
      "no answer-streak banner on family practice",
    );
    stored.push(
      await page.evaluate(() => ({
        nights: JSON.parse(localStorage.getItem("hw_family_nights_v1")),
        week: JSON.parse(localStorage.getItem("ws:v1:2027-01-04")).done,
        line: document.getElementById("hw_nights_streak").textContent,
      })),
    );
    await page.close();
  }
  assert.deepEqual(stored[1].nights, ["2027-01-06", "2027-01-07"]);
  assert.deepEqual(stored[1].week, { "2027-01-06": true, "2027-01-07": true });
  assert.equal(stored[1].line, "2 nights this week");

  // A third night with a reload in the middle: four problems, reload, the fifth.
  let page = await open(context, "2027-01-08");
  await startOver(page);
  await check(page, [0, 1, 2, 3]);
  assert.equal((await nightsOn(page)).includes("2027-01-08"), false, "four is not a night yet");
  await page.reload({ waitUntil: "load" });
  await check(page, [4]);
  assert.ok((await nightsOn(page)).includes("2027-01-08"), "a reload lost tonight's work");
  await page.close();

  // One redone problem and a reload are not a night.
  page = await open(context, "2027-01-11");
  await startOver(page);
  await check(page, [0]);
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(500);
  assert.equal((await nightsOn(page)).includes("2027-01-11"), false, "one redo counted");
  await page.close();

  // Finishing the goal after starting over is a night, even when one of the five was redone earlier.
  page = await open(context, "2027-01-09");
  await check(page, [1, 2, 3, 4]);
  assert.ok((await nightsOn(page)).includes("2027-01-09"), "finished goal not saved");
  await page.close();

  // Once the Quick goal has been met, one problem is still not a night: not a "More practice" one, and not one
  // answered wrong and then right.
  page = await open(context, "2027-01-13");
  const extra = await page.evaluate(() =>
    Number(
      document
        .querySelector(".more-practice .problem-section .mc-options[data-correct]")
        ?.closest(".problem-section")
        .id.replace("problem_", "") ?? -1,
    ),
  );
  assert.ok(extra >= 0, "no More practice problem to test with");
  await check(page, [extra]);
  assert.equal((await nightsOn(page)).includes("2027-01-13"), false, "one extra problem counted");
  await startOver(page);
  await page.evaluate(() => {
    const box = document.querySelector("#problem_1 .mc-options[data-correct]");
    const wrong = [...box.querySelectorAll("input")].find((i) => i.value !== box.dataset.correct);
    wrong.click();
    document.querySelector("#problem_1 button.btn-check-one").click();
  });
  await check(page, [1]);
  assert.equal((await nightsOn(page)).includes("2027-01-13"), false, "wrong-then-right counted");
  await page.close();

  // The 3-minute choice asks for one problem, so redoing it on a later night counts.
  page = await open(context, "2027-01-14");
  await startOver(page);
  await page.evaluate(() => window.selectFamilyPracticeTime("3"));
  assert.equal(await page.evaluate(() => window.hwGoalSnapshot().goal), 1, "3-minute goal is one");
  await check(page, [0]);
  assert.ok((await nightsOn(page)).includes("2027-01-14"), "3-minute night not saved");
  await page.close();

  // Short night first, longer night later: fewer unsolved problems remain than the goal asks for.
  const fresh = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await open(fresh, "2027-01-06");
  await page.evaluate(() => window.selectFamilyPracticeTime("3"));
  await check(page, [0]);
  assert.deepEqual(await nightsOn(page), ["2027-01-06"], "3-minute night");
  await page.close();
  page = await open(fresh, "2027-01-07");
  await page.evaluate(() => window.selectFamilyPracticeTime("5"));
  await check(page, [1, 2, 3, 4]);
  assert.ok(
    (await nightsOn(page)).includes("2027-01-07"),
    "3 min then 5 min lost the second night",
  );
  await page.close();
  await fresh.close();

  // Extended practice after the Quick goal was met on an earlier night: the other problems count.
  page = await open(context, "2027-01-12");
  await page.evaluate(() => window.chooseExtendedPractice());
  const goal = await page.evaluate(() => window.hwGoalSnapshot().goal);
  assert.ok(goal > 5, `Extended practice should ask for more than five, asks for ${goal}`);
  const rest = await page.evaluate(() =>
    [...document.querySelectorAll(".problem-section")]
      .filter((s) => !s.closest(".more-practice") && s.querySelector(".mc-options[data-correct]"))
      .map((s) => Number(s.id.replace("problem_", "")))
      .filter((n) => n >= 5),
  );
  assert.ok(rest.length >= 5, "not enough further problems to test Extended practice");
  await check(page, rest);
  assert.ok((await nightsOn(page)).includes("2027-01-12"), "Extended practice night not saved");
  await page.close();

  // Quick, then 10 minutes, then Extended: each longer night adds only the problems still unsolved.
  const ladder = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const added = [];
  for (const [day, choose] of [
    ["2027-01-06", "5"],
    ["2027-01-07", "10"],
    ["2027-01-08", "extended"],
  ]) {
    page = await open(ladder, day);
    await page.evaluate((time) => {
      if (time === "extended") window.chooseExtendedPractice();
      else window.selectFamilyPracticeTime(time);
    }, choose);
    // Typed problems have no single right click, so every one is marked the way its checker does it.
    added.push(
      await page.evaluate(() => {
        let count = 0;
        for (const s of document.querySelectorAll(".problem-section")) {
          if (s.closest(".more-practice") || s.closest("[hidden]:not([data-tab-panel])")) continue;
          if (s.classList.contains("correct") || s.classList.contains("reviewed")) continue;
          s.classList.add("correct");
          window.hwNoteSolved(s);
          count++;
        }
        window.hwRenderGoal(true); // saves the solved list, as the checker does
        return count;
      }),
    );
    if (added.at(-1) > 0)
      assert.ok((await nightsOn(page)).includes(day), `${choose}: a finished night was lost`);
    await page.close();
  }
  console.log(`new problems per night: ${added.join(", ")}`);
  assert.ok(
    added.slice(1).some((n) => n > 0 && n < 5),
    "no short later night, so nothing here tests the first-time rule",
  );
  await ladder.close();
  // One extra problem after the goal was met on an earlier night is not a night.
  const extraCore = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await open(extraCore, "2027-01-06");
  await practise(page);
  await page.close();
  page = await open(extraCore, "2027-01-07");
  await page.evaluate(() => window.switchHomeworkTab("check"));
  await page
    .getByRole("button", { name: /Show \d+ more problems/ })
    .filter({ visible: true })
    .click();
  await check(page, [5]);
  assert.equal(
    (await nightsOn(page)).includes("2027-01-07"),
    false,
    "one extra core problem counted",
  );
  await page.close();
  await extraCore.close();

  // Start over, a short night, then the rest: the last night must not be lost.
  const again = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await open(again, "2027-01-06");
  await practise(page);
  await page.close();
  page = await open(again, "2027-01-07");
  await startOver(page);
  await page.evaluate(() => window.selectFamilyPracticeTime("3"));
  await check(page, [0]);
  await page.close();
  page = await open(again, "2027-01-08");
  await page.evaluate(() => window.selectFamilyPracticeTime("5"));
  await check(page, [1, 2, 3, 4]);
  assert.ok((await nightsOn(page)).includes("2027-01-08"), "night after start over was lost");
  await page.close();
  await again.close();
  console.log("family night record: OK (later nights, reload mid-way, Extended practice)");
} finally {
  await browser.close();
  server.close();
}
