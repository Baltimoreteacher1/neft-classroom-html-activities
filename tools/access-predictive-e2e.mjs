#!/usr/bin/env node
/**
 * The WIDA Data Intelligence Studio (/access-teacher/predictive/), driven in a real browser: the Teacher Hub
 * card (Open Data Studio, Try with Sample Data); real mode with no data shows no forecast numbers; the import
 * wizard (sample file -> map -> validate -> review with a corrected error -> save -> analyze), manual entry,
 * undo; the scale-reset refusal; MODEL to ACCESS refuses a number; stale demo results never produce forecasts
 * for school years that have already passed; Teacher tour Part 2 walks every section; keyboard tabs; the
 * Data Explorer answers a supported question and refuses an unsupported one; every section is axe-clean
 * (no serious/critical) with no horizontal overflow at 1280px and 390px in both modes. Serves the source
 * tree; a missing browser is a SKIP locally and a FAIL in CI.
 */
import { templateCsv } from "../access-teacher/predictive/import-template.js";
import { openHubSections } from "./lib/access-hub.mjs";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder = null;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-predictive-e2e: SKIP — playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
try {
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn(
    "access-predictive-e2e: @axe-core/playwright is not installed; skipping axe checks.",
  );
}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
let server = null;
let origin = process.env.BASE;
if (!origin) {
  const s = await serveAccess();
  server = s.server;
  origin = s.base;
}
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`access-predictive-e2e: SKIP — no browser (${error.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}

const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const problems = [];
const noise = /web-vitals|Failed to load resource|ERR_ABORTED|nt-usage|speechSynthesis/i;
page.on("pageerror", (e) => !noise.test(e.message) && problems.push(`pageerror: ${e.message}`));
page.on(
  "console",
  (m) => m.type() === "error" && !noise.test(m.text()) && problems.push(`console: ${m.text()}`),
);

const WS = "/access-teacher/predictive/";
const TABS = [
  "today",
  "glance",
  "overview",
  "students",
  "growth",
  "forecasts",
  "charts",
  "classroom",
  "analysis",
  "lab",
  "planner",
  "reports",
  "toolkit",
];
const open = async (q = "") => {
  await page.goto(`${origin}${WS}${q}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[role="tablist"]', { timeout: 15000 });
};
const DEST = {
  today: "overview",
  glance: "overview",
  overview: "overview",
  ask: "overview",
  students: "students",
  evidence: "students",
  growth: "growth",
  forecasts: "growth",
  charts: "growth",
  analysis: "growth",
  lab: "growth",
  classroom: "planning",
  groups: "planning",
  planner: "planning",
  plans: "planning",
  documents: "documents",
  reports: "documents",
  toolkit: "documents",
};
const tab = async (id) => {
  // Five destinations, each with a row of sections: open the destination first when the section is not showing.
  if (!(await page.locator(`#pi-tab-${id}`).count())) await page.click(`#pi-dest-${DEST[id]}`);
  await page.click(`#pi-tab-${id}`);
  await page.waitForSelector(`#pi-tab-${id}[aria-selected="true"]`);
};
const sub = (id) => page.click(`[data-subnav="${id}"]`);
const numbers = () => page.locator("[data-pi-number]").count();

async function sweep(label) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of TABS) {
      await tab(id);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      const offenders =
        over > 1
          ? await page.evaluate(() =>
              [...document.querySelectorAll("body *")]
                .map((el) => ({
                  name: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${typeof el.className === "string" && el.className ? `.${el.className.trim().replace(/\s+/g, ".")}` : ""}`,
                  right: Math.round(el.getBoundingClientRect().right),
                }))
                .filter((el) => el.right > innerWidth + 1)
                .slice(0, 8)
                .map((el) => `${el.name} right=${el.right}`)
                .join(", "),
            )
          : "";
      ok(
        over <= 1,
        `${label} ${id} @${width}: no horizontal overflow (${over}px)${offenders ? ` — ${offenders}` : ""}`,
      );
      if (!AxeBuilder) continue;
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      ok(
        !bad.length,
        `${label} ${id} @${width}: axe has no serious/critical violations${bad.length ? ` — ${bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join(" | ")}` : ""}`,
      );
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

// 1. Teacher Hub's dedicated Data Studio card exposes the studio and its sample-data route.
await page.goto(`${origin}/access-teacher/`, { waitUntil: "domcontentloaded" });
await openHubSections(page);
const moreTasks = page.locator(".tc-more-tasks");
if (!(await moreTasks.getAttribute("open"))) await moreTasks.locator("summary").click();
const dataAction = page.locator("#tc-tab-data");
if ((await dataAction.getAttribute("aria-expanded")) !== "true") await dataAction.click();
await page.locator("#tcData").waitFor();
ok(
  (await page.locator(`#tcData a[href="${WS}"]`).count()) > 0,
  "Analyze ACCESS Data card opens WIDA Data Studio",
);
ok(
  (await page.locator(`#tcData a[href="${WS}?demo=1"]`).count()) > 0,
  "Analyze ACCESS Data card keeps the sample-data entry point",
);

// 2. First visit opens the sample class; My class with no data shows the welcome screen.
await open();
ok(
  (await page.locator('[data-mode-btn="demo"][aria-pressed="true"]').count()) === 1,
  "a first visit with no class data opens the sample class",
);
ok(
  (await page.locator('#pi-tab-today[aria-selected="true"]').count()) === 1 &&
    (await page.locator('#pi-dest-overview[aria-selected="true"]').count()) === 1,
  "the studio opens on Overview > Today, which leads with next actions",
);
ok(
  (await page.locator('[data-testid="actions"] .pi-action').count()) > 0,
  "Today lists evidence-based next actions for the sample class",
);
const sampleReviewLabel = await page.evaluate(() => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toLocaleDateString([], { month: "short", day: "numeric" });
});
const reviewDateText = await page.locator(".pi-grid-2 .pi-card").allTextContents();
ok(
  reviewDateText.some(
    (text) => text.startsWith("Review dates you set") && text.includes(sampleReviewLabel),
  ),
  "sample review dates move with the current planning date",
);
await tab("glance");
ok(
  (await page.locator("[data-student-row]").count()) === 12 &&
    (await page.locator("th[aria-sort]").count()) >= 8,
  "Class at a glance shows a sortable row for each of the 12 sample students",
);
await page.locator(".pi-gl-name").first().click();
ok(
  await page.evaluate(() => document.getElementById("piDrawer")?.open === true),
  "a student name opens the spotlight drawer",
);
await page.keyboard.press("Escape");
await tab("overview");
ok(
  (await page.locator(".pi-strip [data-student]").count()) === 12,
  "the sample class has 12 students to pick from",
);
ok(
  (await page.locator(".pi-dtile").count()) === 4 &&
    (await page.locator(".pi-gauge").count()) === 1,
  "the student overview shows a gauge and four domain tiles",
);
await page.click('[data-mode-btn="real"]');
ok(
  (await page.locator('[data-welcome="sample"]').count()) === 1,
  "My class with no data shows the welcome choices",
);
await tab("forecasts");
ok((await numbers()) === 0, "real mode with no data shows no forecast numbers");

// 3. Keyboard tabs.
// The growth row is Growth, Forecasts, Cohorts, Charts, Analysis, Deeper tools. This assertion named Charts
// until 2026-12-13, when Cohorts had already been sitting between them: the app was right and the expectation
// was a tab out of date. Charts is also the row's lazy view, so the second hop proves focus survives the
// re-render a lazily loaded leaf triggers.
await page.focus("#pi-tab-forecasts");
await page.keyboard.press("ArrowRight");
ok(
  (await page.evaluate(() => document.activeElement?.id)) === "pi-tab-cohorts",
  "ArrowRight moves to the next section in the row",
);
await page.keyboard.press("ArrowRight");
await page.waitForFunction(() => Boolean(document.getElementById("pi-tab-charts")));
ok(
  (await page.evaluate(() => document.activeElement?.id)) === "pi-tab-charts",
  "ArrowRight reaches the lazily loaded Charts tab and keeps focus there",
);
await page.focus("#pi-dest-growth");
await page.keyboard.press("ArrowDown");
ok(
  (await page.evaluate(() => document.activeElement?.id)) === "pi-dest-classdata",
  "ArrowDown moves to the next destination",
);

// 4. Import wizard with the fictional sample file; one value is corrected in review.
await page.click("#piImportBtn");
await page.click("[data-sample]");
await page.click("[data-wizard-next]");
await page.click("[data-wizard-next]");
ok(
  /2\s*results/.test(await page.locator("[data-import-summary]").innerText()),
  "validation counts both sample rows",
);
await page.click("[data-wizard-next]");
const cellL = () => page.locator('[data-review-row="0"] input').nth(4);
await cellL().fill("7.2");
await cellL().press("Tab");
ok(
  (await page.locator('[data-review-row="0"].is-error').count()) === 1,
  "an out-of-range level is flagged in review",
);
await cellL().fill("3.4");
await cellL().press("Tab");
ok(
  (await page.locator('[data-review-row="0"].is-error').count()) === 0,
  "the corrected value passes",
);
await page.click("[data-wizard-next]");
await page.check("#piVerified");
await page.click("[data-confirm-import]");
ok(/2 result/.test(await page.locator("[data-import-done]").innerText()), "two results are saved");
const stores = await page.evaluate(() => ({
  official: JSON.parse(localStorage.getItem("accessTeacher:v1:officialResults") || "{}"),
  interim: JSON.parse(localStorage.getItem("accessTeacher:v1:predictive:interim") || "{}"),
}));
const sid = "import|Sample student (fictional)";
ok(
  stores.official[sid]?.[0]?.assessment === "ACCESS" &&
    stores.official[sid][0].provenance?.record?.kind === "csv-import",
  "ACCESS goes to the hub's official store with provenance",
);
ok(
  stores.interim[sid]?.[0]?.assessment === "MODEL_ONLINE",
  "MODEL goes to the studio's interim store",
);
await page.click("[data-open-analysis]");
ok(
  (await page.locator('[data-kpi="latest"]').count()) === 1,
  "Analyze opens the student's overview",
);

// 5. MODEL to ACCESS never invents a number.
await tab("forecasts");
await sub("concordance");
ok(
  /No validated prediction is available/.test(await page.locator("[data-concordance]").innerText()),
  "MODEL to ACCESS states that no validated prediction is available",
);

// 6. Manual entry of a post-reset result, then the reset refusal on Growth.
await page.click("#piImportBtn");
await page.click('[data-source="manual"]');
await page.fill("#piAsYear", "2025-26");
await page.click("[data-wizard-next]");
const row = () => page.locator('[data-review-row="0"] input');
await row().nth(0).fill("Sample student (fictional)");
await row().nth(0).press("Tab");
for (const [i, v] of [
  [4, "4.0"],
  [6, "3.2"],
  [8, "3.8"],
  [10, "3.0"],
  [12, "3.5"],
]) {
  await row().nth(i).fill(v);
  await row().nth(i).press("Tab");
}
await page.click("[data-wizard-next]");
await page.click("[data-confirm-import]");
await page.click("[data-open-analysis]");
await tab("growth");
ok(
  /reset/.test(
    await page
      .locator("[data-not-comparable]")
      .first()
      .innerText()
      .catch(() => ""),
  ),
  "growth refuses to compare across the 2025-26 scale reset",
);
await tab("forecasts");
await sub("forecast");
ok((await numbers()) === 0, "no forecast numbers for real data");

// 7. Undo the manual entry.
await page.click("#piImportBtn");
await page.click("[data-undo-import]");
const afterUndo = await page.evaluate(() =>
  JSON.parse(localStorage.getItem("accessTeacher:v1:officialResults") || "{}"),
);
ok(
  !afterUndo["import|Sample student (fictional)"]?.some((r) => r.year === "2025-26"),
  "undo removes what the last import added",
);

// 7b. Phase 2 import path: template downloads, friendly refusals, then the synthetic 25-student workbook
// (two sheets, SEM on some rows) through every step, and the student card's margin of error.
await page.click("#piImportBtn");
const startOver = page.getByRole("button", { name: "Start over" });
if (await startOver.count()) await startOver.first().click();
const [xlsxDl] = await Promise.all([
  page.waitForEvent("download"),
  page.click('[data-template="xlsx"]'),
]);
ok(xlsxDl.suggestedFilename() === "wida-score-template.xlsx", "the Excel template downloads");
const [csvDl] = await Promise.all([
  page.waitForEvent("download"),
  page.click('[data-template="csv"]'),
]);
ok(csvDl.suggestedFilename() === "wida-score-template.csv", "the CSV template downloads");
await page.setInputFiles("#piImportFile", {
  name: "empty.csv",
  mimeType: "text/csv",
  buffer: Buffer.from("student,listening_level\n"),
});
ok(
  /No student rows were found/.test(await page.locator("[data-import-error]").innerText()),
  "a file with no student rows is refused in plain words (role=alert)",
);
await page.setInputFiles("#piImportFile", {
  name: "wida-score-template.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(templateCsv()),
});
ok(
  await page
    .waitForFunction(() =>
      /only has the template's example rows/.test(
        document.querySelector("[data-import-error]")?.textContent || "",
      ),
    )
    .then(
      () => true,
      () => false,
    ),
  "the untouched template says it only has example rows",
);
await page.setInputFiles("#piImportFile", "tools/fixtures/access-class-25.xlsx");
await page.waitForSelector("[data-wizard-next]");
await page.click("[data-wizard-next]");
await page.click("[data-wizard-next]");
await page.waitForSelector("[data-import-problems]");
ok(
  /Nothing to fix/.test(await page.locator("[data-import-problems]").innerText()),
  "the 25-student workbook validates with nothing to fix",
);
ok(
  /supplied on 51 of 75 rows/.test(await page.locator("[data-found]").innerText()),
  "the summary says how many rows carry an SEM",
);
ok(
  /75\s*results/.test(await page.locator("[data-import-summary]").innerText()),
  "all 75 results are counted",
);
await page.click("[data-wizard-next]");
await page.click("[data-wizard-next]");
await page.check("#piVerified");
await page.click("[data-confirm-import]");
ok(/75 result/.test(await page.locator("[data-import-done]").innerText()), "75 results are saved");
await tab("students");
await page.click('[data-student="import|Student 01"]');
ok(
  (await page
    .locator('[data-student-card] [data-card-score="Listening"] [data-margin="shown"]')
    .count()) === 1 &&
    /±/.test(await page.locator('[data-card-score="Listening"] [data-margin="shown"]').innerText()),
  "a student with an SEM shows the score with a plus-or-minus margin",
);
ok(
  (await page.locator("[data-card-growth] [data-growth-row]").count()) >= 1,
  "the card shows growth sentences",
);
await page.click('[data-student="import|Student 18"]');
ok(
  (await page.locator('[data-student-card] [data-margin="shown"]').count()) === 0 &&
    (await page.locator('[data-student-card] [data-margin="none"]').count()) >= 1 &&
    /No measurement error was supplied/.test(await page.locator("[data-margin-note]").innerText()),
  "a student without an SEM shows no range and says so",
);
await page.click("#piImportBtn");
await page.click("[data-undo-import]");
ok(
  Object.keys(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem("accessTeacher:v1:officialResults") || "{}"),
    ),
  ).every((k) => !k.startsWith("import|Student 0")),
  "undo removes the 25-student import",
);

// 8. Synthetic demonstration mode.
await open("?demo=1");
await page.waitForSelector("#piDemoBanner");
ok(
  /Sample class/.test(await page.locator("#piDemoBanner").innerText()),
  "the sample class is labelled as fictional",
);
await tab("overview");
await page.click('[data-subnav="class"]');
ok(
  (await page.locator(".pi-heat").count()) >= 1 && (await page.locator(".pi-cols").count()) === 1,
  "the class overview shows the heatmap and weekly practice",
);
await tab("students");
await sub("practice");
ok(
  (await page.locator(".pi-cols").count()) === 1 && (await page.locator(".pi-indep").count()) === 1,
  "practice activity shows weekly practice and independence charts",
);
await sub("kid");
ok(
  (await page.locator(".pi-kidcard").count()) === 4 &&
    (await page.locator(".pi-ladder .is-here").count()) >= 3,
  "the student view shows a ladder per domain",
);
await tab("forecasts");
await sub("forecast");
ok(
  (await page.locator('#piOverviewTable [data-pi-number="expected"]').count()) === 0 &&
    (await page.locator("#piOverviewTable tr[data-pi-row]").count()) === 5 &&
    (await page.locator("#piOverviewTable").innerText()).includes(
      "school year that has already passed",
    ),
  "stale demo results do not produce forecasts for past school years",
);
await sub("scenarios");
ok(
  (await page.locator('[data-kind="hypothetical"]').count()) === 1,
  "scenarios are labelled hypothetical",
);
ok(
  (await page.locator("#piScenarioOverallTitle").innerText()) ===
    "Overall score with these changes",
  "scenario slider area states the Overall score outcome and its limits",
);
await page.locator('[data-scenario="Reading:level"]').evaluate((el) => {
  el.value = "0.5";
  el.dispatchEvent(new Event("change", { bubbles: true }));
});
ok(
  (await page.locator('[data-scenario="Reading:level"]').inputValue()) === "0.5" &&
    (await page.locator("[data-scenario-overall]").count()) === 1,
  "changing a domain score recalculates the hypothetical Overall result",
);
await page.click("[data-scenario-reset]");
await tab("lab");
ok((await page.locator(".pi-lab-card").count()) === 6, "Deeper tools offers six questions");
for (const id of ["groups", "together", "unusual", "speed", "project"]) {
  await page.click(`[data-lab="${id}"]`);
  // Tools built on a year-to-year level change refuse, with the reason, when every pair crosses a tested grade
  // (WIDA levels are grade-specific). Check the refusal itself rather than waiting for a headline that cannot exist.
  if (["speed", "project"].includes(id) && (await page.locator(".pi-lab-answer.is-wait").count())) {
    const why = await page.locator(".pi-lab-answer.is-wait").textContent();
    ok(
      /grade-specific/.test(why) && /Growth/.test(why),
      `Deeper tool "${id}" explains that level change is not compared across grades and points to Growth`,
    );
    await page.click(".pi-lab-top .btn");
    continue;
  }
  await page.waitForSelector(".pi-lab-headline");
  const text = await page.locator(".pi-lab").textContent();
  ok(
    ["What this means", "What to try", "How sure to be"].every((t) => text.includes(t)) &&
      !/NaN|undefined|Infinity/.test(text),
    `Deeper tool "${id}" answers in plain lines with no broken numbers`,
  );
  if (AxeBuilder) {
    const r = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    ok(
      !bad.length,
      `Deeper tool "${id}": axe has no serious/critical violations${bad.length ? ` — ${bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join(" | ")}` : ""}`,
    );
  }
  await page.click(".pi-lab-top .btn");
}
await tab("analysis");
// The analysis view is a lazy chunk (87d0a83c2b): the tab turns selected before its panels render.
await page.waitForSelector("#piAnalysisCompare");
ok(
  (await page.locator("#piAnalysisDistribution").count()) === 1 &&
    (await page.locator("#piAnalysisCompare").count()) === 1,
  "Statistical Lab shows a cohort summary and matched domain analysis",
);
ok(
  (await page.locator("#piAnalysisDomainResult").innerText()).includes("minus") &&
    ((await page.locator("#piAnalysisGrowthResult").count()) === 1 ||
      /grade-specific/.test(await page.locator("[data-growth-refusal]").innerText())),
  "domain analysis explains its paired comparison",
);
ok(
  !(
    await page.evaluate(() => localStorage.getItem("accessTeacher:v1:officialResults") || "")
  ).includes("DEMO"),
  "demo data is never written to the real store",
);

// 8b. Outlook, practice links, class outlook, toolkit.
await tab("overview");
await page.click('[data-subnav="student"]');
ok((await page.locator("[data-outlook]").count()) >= 1, "each student has an Outlook card");
const acts = await page.$$eval(".pi-practice [data-activity]", (x) =>
  x.map((a) => a.getAttribute("href")),
);
ok(
  acts.length >= 3 && acts.every((u) => /^\/access-practice-lab\/.+grades=/.test(u)),
  "Practice next links go to Language Page activities at the student's grade band",
);
await page.waitForSelector('.pi-practice [data-activity^="act:"]', { timeout: 15000 });
const exactActs = await page.$$eval('.pi-practice [data-activity^="act:"]', (x) =>
  x.map((a) => a.getAttribute("href")),
);
ok(
  exactActs.length >= 2 &&
    exactActs.every((u) =>
      /^\/access-practice-lab\/(Listening|Speaking|Reading|Writing)\/[ABC]\/[\w:-]+\?grades=/.test(
        u,
      ),
    ),
  "Practice next links straight to specific activities at the student's support level",
);
await page.click('[data-student="DEMO-0002"]');
ok(
  (await page.locator('[data-outlook="concordance"]').count()) === 1,
  "Bao's MODEL Online score shows WIDA's concordance estimate",
);
await tab("forecasts");
await sub("outlook");
ok((await page.locator(".pi-ranges").count()) === 1, "Class outlook draws every student's range");
await sub("concordance");
ok(
  (await page.locator('[data-concordance="available"]').count()) === 1,
  "MODEL to ACCESS shows the WIDA estimate for an applicable result",
);
await tab("toolkit");
ok(
  (await page.locator("[data-tool]").count()) === 9,
  "the Toolkit offers nine tools (goal form added 2026-11-17)",
);
for (const t of [
  "levels",
  "words",
  "families",
  "conference",
  "library",
  "year",
  "official",
  "templates",
]) {
  await page.click(`[data-tool="${t}"]`);
  ok(
    (await page.locator("#pi-panel .pi-error").count()) === 0 &&
      (await page.locator("[data-toolkit-back]").count()) === 1,
    `Toolkit: ${t} opens`,
  );
  await page.click("[data-toolkit-back]");
}

// 8c. Live class (sample), exit criterion, story report, whole-class print.
await tab("classroom");
await sub("patterns");
ok(
  (await page.locator('[data-class-live="ok"]').count()) === 1,
  "the sample class shows live class practice",
);
ok(
  (await page.locator("[data-exit]").count()) === 1,
  "Classroom Insights shows the state exit criterion panel",
);
ok(
  (await page.locator("[data-assign-class]").count()) >= 1,
  "group playlists offer Assign to my class",
);
await tab("reports");
await sub("story");
ok(
  (await page.locator(".pi-story-era").count()) >= 1,
  "the Language story groups results into comparable eras",
);
await sub("family");
const familyText = page.locator("[data-family-message]");
await familyText.fill("We will celebrate the ideas your child shares in class.");
ok(
  (await page.locator("[data-family-preview]").innerText()) ===
    "We will celebrate the ideas your child shares in class.",
  "a teacher can review a custom family message in the report preview",
);
ok(
  /does not measure your child's intelligence/i.test(await page.locator("#piReport").innerText()) &&
    /home language is a strength/i.test(await page.locator("#piReport").innerText()),
  "the family report explains what ACCESS does not measure and values the home language",
);
await page.click('[data-subnav="es"]');
ok(
  /not been reviewed by a native speaker/i.test(await page.locator("#piReport").innerText()),
  "Spanish family copy remains clearly marked as a draft for teacher review",
);
await page.click('[data-subnav="en"]');
ok(
  (await page.locator("[data-family-message]").inputValue()) ===
    "We will celebrate the ideas your child shares in class.",
  "family messages persist separately by language on this device",
);
const familyDrafts = await page.evaluate(() => {
  const state = JSON.parse(localStorage.getItem("accessTeacher:v1:predictive:demo") || "{}");
  return Object.values(state.familyMessages || {}).some((entry) => entry.en);
});
ok(familyDrafts, "family message draft is saved in the synthetic demo workspace");
await page.click('[data-subnav="all"]');
ok(
  (await page.locator(".pi-bulk-page").count()) === 12 &&
    (await page.locator("#piReport").count()) === 1,
  "Whole class prints one family page per student with one report root",
);
await page.click('[data-subnav="one"]');

// 9. Data Explorer.
await tab("classroom");
await sub("explorer");
await page.fill("#pi-q", "Who is struggling with independent writing?");
await page.click(".pi-ask button[type=submit]");
const ans = page.locator('[data-answer="independent-struggle"]');
ok(
  (await ans.count()) === 1 && /Uncertainty/.test(await ans.innerText()),
  "Data Explorer answers a supported question with its uncertainty",
);
await page.fill("#pi-q", "What will the weather be?");
await page.click(".pi-ask button[type=submit]");
ok(
  (await page.locator('[data-answer="unsupported"]').count()) === 1,
  "Data Explorer refuses an unsupported question",
);

// 10. Teacher tour, Part 2.
await open("?demo=1&tour=1");
await page.waitForSelector("#piTour");
let steps = 1;
while (await page.locator('[data-tour="next"]').count()) {
  await page.click('[data-tour="next"]');
  steps++;
}
ok(
  steps === 11 && (await page.locator('#pi-tab-toolkit[aria-selected="true"]').count()) === 1,
  "Part 2 walks eleven steps and ends on the Toolkit",
);
await page.click('[data-tour="finish"]');
ok((await page.locator("#piTour").count()) === 0, "finishing closes the tour");
await sweep("demo");

ok(
  !problems.length,
  `no console errors${problems.length ? ` — ${problems.slice(0, 3).join(" | ")}` : ""}`,
);
await browser.close();
server?.close();
if (failures.length) {
  console.error(`\naccess-predictive-e2e: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("\naccess-predictive-e2e: all checks passed");
