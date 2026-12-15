import assert from "node:assert/strict";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { evidenceFromLedger, skillIdFor } from "../access-practice-lab/src/lang/skill-graph.js";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";
import { exitSkipped } from "./lib/skip-exit.mjs";

const contentLessons = JSON.parse(
  readFileSync(join(REPO_ROOT, "access-practice-lab/content/reading-room/lessons.json"), "utf8"),
).lessons;
const lessonCount = contentLessons.length;
const gradeCounts = contentLessons.reduce(
  (m, l) => ((m[l.gradeCluster || "3-5-local"] = (m[l.gradeCluster || "3-5-local"] || 0) + 1), m),
  {},
);
let chromium, AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
} catch {
  if (process.env.CI) throw new Error("Playwright required in CI");
  exitSkipped(
    "Playwright unavailable",
    "Install the repo-supported Playwright browser to run Reading Room browser coverage.",
  );
}
try {
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {}
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://local").pathname);
  let f = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(f) || statSync(f).isDirectory()) {
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      f = join(REPO_ROOT, "access-practice-lab/index.html");
    else {
      res.writeHead(404);
      return res.end();
    }
  }
  res.writeHead(200, {
    "content-type":
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
        ".json": "application/json",
      }[extname(f)] || "application/octet-stream",
  });
  createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => {
    if (!/web-vitals/.test(e.message)) errors.push(e.message);
  });
  await page.goto(`http://localhost:${server.address().port}/access-practice-lab/reading-room`);
  await page.getByRole("heading", { name: "Reading Room" }).waitFor();
  await page.locator(".rr-book").first().waitFor();
  await page.getByLabel("Search texts").fill("Surviving a Tide");
  await page.waitForFunction(() => document.querySelectorAll(".rr-book").length === 1);
  await page.getByLabel("Search texts").fill("");
  await page.waitForFunction(
    (expected) =>
      Number(document.querySelector(".rr-count")?.textContent.match(/\d+/)?.[0]) === expected,
    lessonCount,
  );
  const sustainedCount = contentLessons.filter(
    (lesson) => lesson.readingPath === "sustained",
  ).length;
  await page.getByLabel("Reading length").selectOption("sustained");
  await page.waitForFunction(
    (expected) =>
      Number(document.querySelector(".rr-count")?.textContent.match(/\d+/)?.[0]) === expected,
    sustainedCount,
  );
  assert.equal(sustainedCount, 7, "the library should offer the seven authored sustained reads");
  assert.ok(
    (await page.getByText(/Sustained read · 4\d\d words|Sustained read · 5\d\d words/).count()) >=
      7,
  );
  await page.getByLabel("Reading length").selectOption("");
  await page.waitForFunction(
    (expected) =>
      Number(document.querySelector(".rr-count")?.textContent.match(/\d+/)?.[0]) === expected,
    lessonCount,
  );
  await page.locator("[data-rr-genre]").selectOption("Informational science with data");
  await page.waitForFunction(() => document.querySelectorAll(".rr-book").length === 1);
  await page.locator("[data-rr-genre]").selectOption("");
  // The shelf opens with twelve texts; "Show more" adds twelve at a time until every match is on the page.
  await page.waitForFunction(() => document.querySelectorAll(".rr-book").length === 12);
  while (await page.locator("[data-rr-more]").count()) await page.locator("[data-rr-more]").click();
  await page.waitForFunction(
    (expected) => document.querySelectorAll(".rr-book").length === expected,
    lessonCount,
  );
  console.log("PASS shelf and filter");
  await page.getByLabel("Search texts").fill("Blue Chalk");
  await page.waitForFunction(() => document.querySelectorAll(".rr-book").length === 1);
  await page
    .getByRole("link", { name: /Open lesson/ })
    .first()
    .click();
  await page.getByRole("heading", { name: "Who Took the Blue Chalk?" }).waitFor();
  console.log("PASS reader open");
  await page.getByRole("button", { name: "Starter", exact: true }).click();
  await page.getByRole("heading", { name: "Model the reading move" }).waitFor();
  await page.getByRole("button", { name: "Stretch", exact: true }).click();
  assert.equal(await page.locator(".rr-vocabulary").count(), 0);
  assert.equal(await page.locator(".rr-guide").count(), 0);
  assert.equal(await page.getByText("Teacher guide", { exact: true }).count(), 0);
  await page.locator("[data-rr-mark]").first().selectOption("Evidence");
  await page.getByRole("button", { name: "Save reading place" }).first().click();
  await page.getByLabel("Your note for paragraph 1").fill("This is my evidence note.");
  await page.getByRole("button", { name: /Bookmark/ }).click();
  // The key's position is shuffled per question, so pick the key by its text, never by slot.
  const lessonDoc = JSON.parse(
    readFileSync("access-practice-lab/content/reading-room/lessons.json", "utf8"),
  );
  const firstChoice = lessonDoc.lessons
    .find((x) => x.id === "rr1-night-library")
    .activities.find((x) => x.type === "choice");
  await page
    .locator("label.rr-option", {
      hasText: firstChoice.choices.find((c) => c.id === firstChoice.answerId).text,
    })
    .first()
    .locator("input")
    .check();
  await page.getByRole("button", { name: "Check answer" }).first().click();
  await page.getByRole("status").filter({ hasText: "supported" }).waitFor();
  await page.getByRole("button", { name: "Core", exact: true }).click();
  await page.locator(".rr-vocab summary").first().click();
  await page.getByRole("button", { name: "Save to Word Notebook" }).first().click();
  await page.getByRole("button", { name: "Saved to Word Notebook" }).first().waitFor();
  const lens = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("accessPracticeLab:v1:word-encounters") || "null"),
  );
  const met = Object.values(lens?.words || {})[0];
  assert.ok(
    met && met.n.saw === 1 && met.s.reading === 1 && !met.n.chose && !met.n.wrote,
    "saving a Reading Room word records it as seen, never as used",
  );
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/words`,
  );
  await page.getByRole("heading", { name: "Reading Word Notebook" }).waitFor();
  assert.ok((await page.locator(".rr-book").count()) > 0);
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/rr1-night-library`,
  );
  await page.locator(".rr-organizers > summary").click();
  assert.equal(await page.locator("details.rr-organizer").count(), 14);
  await page.getByText("Claim · Evidence · Reasoning", { exact: true }).click();
  await page
    .locator("[data-rr-organizer=claim]")
    .fill("A helpful act can make a shared place welcoming.");
  await page.getByText("Vocabulary Concept Map", { exact: true }).click();
  await page.locator("[data-rr-organizer=conceptWord]").fill("welcoming");
  await page.reload();
  await page.getByLabel("Your note for paragraph 1").waitFor();
  assert.equal(
    await page.getByLabel("Your note for paragraph 1").inputValue(),
    "This is my evidence note.",
  );
  assert.equal(await page.locator("[data-rr-mark]").first().inputValue(), "Evidence");
  assert.equal(
    await page.locator("[data-rr-organizer=claim]").inputValue(),
    "A helpful act can make a shared place welcoming.",
  );
  assert.equal(await page.locator("[data-rr-organizer=conceptWord]").inputValue(), "welcoming");
  console.log("PASS response and reload");
  if (AxeBuilder) {
    const result = await new AxeBuilder({ page }).include(".rr-shell").analyze();
    assert.deepEqual(
      result.violations.map((v) => `${v.id}: ${v.help}`),
      [],
      "Reading Room axe violations",
    );
  }
  await page.goto(`http://localhost:${server.address().port}/access-practice-lab/reading-room`);
  await page.getByRole("button", { name: "Show bookmarks only" }).click();
  await page.waitForFunction(() => document.querySelectorAll(".rr-book").length === 1);
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/rr45-park-cools-block`,
  );
  await page.getByRole("table").waitFor();
  const tableLesson = JSON.parse(
    readFileSync("access-practice-lab/content/reading-room/lessons.json", "utf8"),
  ).lessons.find((x) => x.id === "rr45-park-cools-block");
  assert.equal(
    await page.getByRole("table").getByRole("row").count(),
    tableLesson.table.rows.length + 1,
  );
  assert.equal(await page.getByRole("button", { name: "Read passage aloud" }).count(), 1);
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/teacher`,
  );
  await page.getByRole("heading", { name: "Reading evidence" }).waitFor();
  assert.equal(await page.locator("table").first().locator("tbody tr").count(), lessonCount);
  assert.equal(
    await page
      .getByRole("table", {
        name: "Reading Adventure checkpoint evidence · local counts, not mastery",
      })
      .getByRole("row")
      .count(),
    5,
  );
  assert.match(await page.locator("tbody tr").first().innerText(), /1/);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download report CSV" }).click();
  const csvDownload = await downloadPromise;
  const csvText = readFileSync(await csvDownload.path(), "utf8");
  assert.match(csvText, /\"lesson_id\",\"title\",\"completed_on_device\"/);
  assert.match(csvText, /Who Took the Blue Chalk?/);
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/workshop?cluster=6-8`,
  );
  await page.getByRole("heading", { name: "Weekly Reading Workshop" }).waitFor();
  assert.equal(await page.locator(".rr-workshop-days li").count(), 5);
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/family`,
  );
  await page.getByRole("heading", { name: "Family Reading" }).waitFor();
  await page.getByText(/no es necesario hablar inglés/i).waitFor();
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/pathways`,
  );
  await page.getByRole("heading", { name: "Choose a way to read" }).waitFor();
  await page.getByRole("link", { name: /Open a read-together lesson/ }).click();
  await page.getByRole("button", { name: "Read together" }).waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Read together" }).getAttribute("aria-pressed"),
    "true",
  );
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/conference`,
  );
  await page.getByRole("heading", { name: "Reading Conference Notes" }).waitFor();
  await page.getByLabel("Observed strength").fill("Returns to the passage before explaining.");
  await page.reload();
  assert.equal(
    await page.getByLabel("Observed strength").inputValue(),
    "Returns to the passage before explaining.",
  );
  await page.goto(`http://localhost:${server.address().port}/access-practice-lab/reading-room`);
  await page.locator("[data-rr-grade]").selectOption("9-12");
  await page.waitForFunction(
    (expected) =>
      Number(document.querySelector(".rr-count")?.textContent.match(/\d+/)?.[0]) === expected,
    gradeCounts["9-12"],
  );
  await page.locator("[data-rr-grade]").selectOption("6-8");
  await page.waitForFunction(
    (expected) =>
      Number(document.querySelector(".rr-count")?.textContent.match(/\d+/)?.[0]) === expected,
    gradeCounts["6-8"],
  );
  await page.locator("[data-rr-grade]").selectOption("");
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/rr-existing-68c-r-street-trees-evidence`,
  );
  await page.getByRole("table").waitFor();
  await page.getByRole("tab", { name: /2 · Investigate/ }).click();
  await page.locator('[data-rr-multi="source-item"]').first().waitFor();
  await page.locator('[data-rr-multi="source-item"][value="s2"]').check();
  await page.getByRole("button", { name: "Check selection" }).click();
  await page.getByRole("status").filter({ hasText: "matches the source key" }).waitFor();
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/rr-existing-68c-r-tardigrade-cloze`,
  );
  await page.getByRole("tab", { name: /2 · Investigate/ }).click();
  for (const [blank, word] of Object.entries({
    b1: "withstand",
    b2: "extreme",
    b3: "dormant",
    b4: "returns",
    b5: "resilient",
  }))
    await page.locator(`[data-rr-cloze="source-item"][data-blank="${blank}"]`).selectOption(word);
  await page.getByRole("button", { name: "Check words" }).click();
  await page.getByRole("status").filter({ hasText: "fit the context" }).waitFor();
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/rr68-heat-island`,
  );
  await page.getByRole("heading", { name: "Why Some Blocks Stay Hotter" }).waitFor();
  await page.getByRole("tab", { name: /3 · Apply/ }).click();
  await page
    .locator('[data-rr-cloze="vocabulary-context"][data-blank="word-1"]')
    .selectOption("shade");
  await page.getByRole("button", { name: "Check words" }).click();
  await page.getByRole("status").filter({ hasText: "fit the context" }).waitFor();
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/rr912-data-privacy`,
  );
  await page.getByRole("heading", { name: "The Trade-Off in a Campus Wi-Fi Map" }).waitFor();
  await page.getByRole("tab", { name: /3 · Apply/ }).click();
  await page.locator('[data-rr-structured="classify-evidence"]').first().waitFor();
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/adventures`,
  );
  await page.getByRole("heading", { name: "Reading Adventures" }).waitFor();
  assert.equal(await page.locator(".rr-adventure-card").count(), 4);
  await page
    .getByRole("link", { name: /Start story/ })
    .first()
    .click();
  await page.getByRole("heading", { name: "The Map in the Margins" }).waitFor();
  await page
    .locator('[data-adv-response="prediction"]')
    .fill("The map may lead to a community garden because it marks a blue door.");
  await page.getByLabel(/The library card shows a 1988/).check();
  await page.getByRole("button", { name: "Check my thinking" }).click();
  await page.getByRole("status").filter({ hasText: "That fits the evidence" }).waitFor();
  await page
    .locator('[data-adv-response="evidence"]')
    .fill("The old borrowing date suggests the map was made years ago.");
  await page
    .locator('[data-adv-response="recap"]')
    .fill("The cousins find a map and wonder what it shows.");
  await page.getByRole("button", { name: "Next chapter" }).click();
  await page.getByRole("heading", { name: "Three marks" }).waitFor();
  await page.reload();
  await page.getByRole("heading", { name: "Three marks" }).waitFor();
  assert.equal(await page.locator('[data-adv-nav="1"]').getAttribute("aria-current"), "step");
  await page
    .locator('[data-adv-response="prediction"]')
    .fill("The stones may mark the original garden.");
  await page.locator('[data-adv-nav="5"]').click();
  await page.getByRole("heading", { name: "A map for the future" }).waitFor();
  await page.locator('[data-adv-nav="0"]').click();
  assert.match(
    await page.locator('[data-adv-response="prediction"]').inputValue(),
    /community garden/,
  );
  const growthLedger = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("accessPracticeLab:v1:ledger") || "{}"),
  );
  assert.ok(
    growthLedger.entries?.some(
      (entry) => entry.id === "reading-adventure:the-map-in-the-margins:chapter-1",
    ),
    "checked adventure evidence should reach the shared Language Growth Engine ledger",
  );
  assert.ok(
    evidenceFromLedger(growthLedger.entries).some(
      (item) =>
        item.skillId === "reading.evidence" &&
        item.responseId === "reading-adventure:the-map-in-the-margins:chapter-1",
    ),
    "the shared skill graph should resolve the adventure checkpoint into reading-evidence skill data",
  );
  if (AxeBuilder) {
    const adventureAxe = await new AxeBuilder({ page }).include(".rr-shell").analyze();
    assert.deepEqual(
      adventureAxe.violations.map((violation) => `${violation.id}: ${violation.help}`),
      [],
      "Reading Adventure axe violations",
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
    false,
    "390px Reading Adventure horizontal overflow",
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/adventures`,
  );
  await page.getByText("Chapter 1 of 6 · saved").waitFor();
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/strategies`,
  );
  await page.getByRole("heading", { name: "Reading Strategy Academy" }).waitFor();
  assert.equal(await page.locator(".rr-strategy-card").count(), 26);
  await page.getByLabel("Strategy strand").selectOption("predict-connect");
  await page.waitForFunction(() => document.querySelectorAll(".rr-strategy-card").length === 6);
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/strategy-predict-weather-station`,
  );
  await page.getByRole("heading", { name: "1. Watch: a reader thinks aloud" }).waitFor();
  const explanation = page.locator('[data-strategy-explanation="guided"]');
  const guidedCheck = page.locator('[data-strategy-check="guided"]');
  await page.locator('[data-strategy-choice="guided"]').nth(1).check();
  await explanation.fill("This is my thinking because the passage says so.");
  await guidedCheck.click();
  await page.getByRole("status").filter({ hasText: "Revisit the clue" }).waitFor();
  await page.getByRole("button", { name: "Try this question again" }).click();
  await page.locator('[data-strategy-choice="guided"]').first().check();
  await page
    .locator('[data-strategy-explanation="guided"]')
    .fill("The wind is moving toward the pinwheel, so it may start to turn.");
  await page.locator('[data-strategy-check="guided"]').click();
  await page.getByRole("heading", { name: "3. Try independently: new passage" }).waitFor();
  assert.equal(
    await page.locator(".rr-strategy-stage").count(),
    1,
    "independent stage should fade the model and guided passage",
  );
  await page.locator('[data-strategy-choice="independent"]').first().check();
  await page
    .locator('[data-strategy-explanation="independent"]')
    .fill("The guide points west because it is clear there.");
  await page.locator('[data-strategy-check="independent"]').click();
  await page.getByRole("heading", { name: "Independent transfer complete" }).waitFor();
  await page.reload();
  await page.getByRole("heading", { name: "Independent transfer complete" }).waitFor();
  const strategyLedger = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("accessPracticeLab:v1:ledger") || "{}"),
  );
  assert.ok(
    strategyLedger.entries?.some(
      (entry) => entry.id === "reading-strategy:predict-weather-station:guided",
    ),
  );
  assert.ok(
    strategyLedger.entries?.some(
      (entry) => entry.id === "reading-strategy:predict-weather-station:independent",
    ),
  );
  const strategyEvidence = evidenceFromLedger(strategyLedger.entries).filter(
    (item) => item.activityId === "reading-strategy:predict-weather-station:independent",
  );
  assert.equal(strategyEvidence[0]?.skillId, "reading.prediction");
  assert.equal(strategyEvidence[0]?.independenceLevel, "independent");
  assert.equal(
    skillIdFor("Reading", "inference"),
    "reading.explain-evidence",
    "legacy inference tags keep their previous skill mapping",
  );
  assert.equal(
    skillIdFor("Reading", "inference-strategy"),
    "reading.inference-strategy",
    "strategy-specific inference has its own graph skill",
  );
  if (AxeBuilder) {
    const strategyAxe = await new AxeBuilder({ page }).include(".rr-shell").analyze();
    assert.deepEqual(
      strategyAxe.violations.map((violation) => `${violation.id}: ${violation.help}`),
      [],
      "Strategy Academy axe violations",
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
    false,
    "390px Strategy Academy horizontal overflow",
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/reading-room/teacher`,
  );
  await page
    .getByRole("table", { name: "Reading Strategy Academy evidence · local counts" })
    .getByText("Read the sky before the hike")
    .waitFor();
  console.log(
    "PASS Reading Strategy Academy filtering, feedback/retry, independent transfer, local resume, LGE mapping, teacher evidence, axe, and 390px reflow",
  );
  console.log(
    "PASS serialized adventure response, checkpoint feedback, chapter resume, and shared language-evidence ledger",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  assert.equal(overflow, false, "390px horizontal overflow");
  assert.deepEqual(errors, [], "browser runtime errors");
  console.log(
    `Reading Room e2e: passed shelf and grade filtering across ${lessonCount} lessons, Learn/Practice/Independent/Read-together modes, answer feedback, stable paragraph marks, position, annotation and organizer persistence, local teacher/family/workshop/conference views, 14 organizers and CSV export, Word Notebook, semantic data visual, bookmark, axe, and 390px reflow.`,
  );
} finally {
  await browser?.close();
  server.close();
}
