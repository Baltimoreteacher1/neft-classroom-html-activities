import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { renderStatsDataLab } from "@eduwonderlab/engine/components/stats-data-lab.js";
import { uniqueTerms } from "@eduwonderlab/engine/core/vocab-identity.js";
import { JSDOM } from "jsdom";
import { selectTieredQuickCheckProblems } from "../scripts/homework-alignment.mjs";
import { familyGuidance } from "../scripts/homework-family-guidance.mjs";
import { exactFamilyMission, exactFamilySupport } from "../scripts/homework-family-support.mjs";
import { buildHomeworkGame } from "../scripts/homework-games.mjs";
import {
  FAMILY_GAME_BANKS,
  familyGameKey,
  getTopicPowerUp,
  HOMEWORK_TABS_JS,
  renderConceptExplainer,
  renderDoneTab,
  renderHomeworkTabs,
  renderPlayTabPanel,
  renderRefrigeratorSheet,
  renderWelcomeBanner,
  resolveKitchenTableActivity,
} from "../scripts/homework-guided-notes.mjs";
import { renderVisualMathLab, VISUAL_LABS_JS } from "../scripts/homework-visual-labs.mjs";
import { renderExperienceDialogs } from "../scripts/lib/homework-experience.mjs";
import { EXPERIENCE_JS } from "../scripts/lib/homework-experience-js.mjs";
import { MISSION_PRACTICE_COUNT, renderMissionStart } from "../scripts/lib/homework-mission.mjs";
import { inlineSharedFromDisk } from "../scripts/lib/homework-shared-assets.mjs";
import { renderStudioButtons } from "../scripts/lib/homework-studio.mjs";
import { LESSONS_DIR, lessonPath, loadLessonConfig } from "./lib/curriculum-source.mjs";

const config = loadLessonConfig;

test("all family lessons lead with a short bilingual idea and keep full steps optional", () => {
  const notesDir = "data/family-homework-notes";
  const files = readdirSync(notesDir).filter((name) => name.endsWith(".json"));
  const shipped = readdirSync(LESSONS_DIR, { withFileTypes: true }).filter(
    (d) => d.isDirectory() && existsSync(join(LESSONS_DIR, d.name, "homework.html")),
  ).length;
  assert.ok(shipped > 0, "expected shipped homework pages");
  assert.equal(
    files.length,
    shipped,
    "review page coverage when the family lesson inventory changes",
  );
  let interactiveModels = 0;
  for (const file of files) {
    const id = file.replace(/\.json$/, "");
    const notes = JSON.parse(readFileSync(`${notesDir}/${file}`, "utf8"));
    const plain = notes.v3?.standardPlain;
    assert.ok(plain?.en && plain?.es, `${id}: concise explanations must be bilingual`);
    assert.ok(plain.en.trim().split(/\s+/).length <= 20, `${id}: keep the first idea short`);

    const page = readFileSync(lessonPath(id, "homework.html"), "utf8");
    const firstIdea = page.indexOf('class="family-plain-start"');
    const fullExample = page.indexOf('class="fp-card fp-example"');
    assert.ok(
      firstIdea >= 0 && firstIdea < fullExample,
      `${id}: show the short idea before the full example`,
    );
    assert.match(page, /Show the full example, one step at a time/);
    assert.match(page, /Ver el ejemplo completo, paso a paso/);
    if (page.includes("data-mission-model")) {
      interactiveModels += 1;
      assert.match(page, /Change one value\. Watch what changes in the picture and answer\./);
      assert.match(page, /When ___ changes, ___ changes\./);
    }
  }
  assert.ok(
    interactiveModels > 140,
    `expected broad interactive model coverage, got ${interactiveModels}`,
  );
});

test("the printable practice record offers an optional practice partner, never a signature", () => {
  const d = new JSDOM(renderRefrigeratorSheet(config("4-4"), "4-4")).window.document;
  const slip = d.querySelector(".rf-slip-fields");
  assert.match(
    [...slip.querySelectorAll('.lang-es[lang="es"]')].map((item) => item.textContent).join(" "),
    /Acompañante de práctica \(opcional\)/,
  );
  assert.doesNotMatch(slip.textContent, /Firma/);
});

test("interactive model feedback and accessible names include accurate Spanish", () => {
  const dom = new JSDOM(renderVisualMathLab("exponents", { lessonId: "test-model" }), {
    url: "https://eduwonderlab.com/lessons/test-model/homework.html",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  dom.window.eval(VISUAL_LABS_JS);
  dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  const d = dom.window.document;
  const lab = d.querySelector("[data-visual-lab]");
  assert.equal(
    lab.querySelector("[data-lab-observation] .lang-es").textContent,
    "El exponente indica cuántos factores iguales se usan.",
  );
  assert.equal(
    lab.querySelector("[data-lab-status] .lang-es").textContent,
    "2 elevado a la potencia 3 es 8.",
  );
  const svg = lab.querySelector("[data-lab-stage] svg");
  assert.equal(svg.getAttribute("data-aria-es"), "Modelo matemático que representa: 2 × 2 × 2 = 8");
  for (const region of lab.querySelectorAll("[aria-label]")) {
    assert.ok(
      region.hasAttribute("data-aria-es"),
      `Spanish accessible name exists for ${region.getAttribute("aria-label")}`,
    );
  }
  dom.window.document.addEventListener = () => {};
  dom.window.eval(HOMEWORK_TABS_JS);
  dom.window.setLanguageMode("es");
  assert.equal(svg.getAttribute("aria-label"), svg.getAttribute("data-aria-es"));
  const exponent = lab.querySelector('[data-lab-input="power"]');
  exponent.value = "4";
  exponent.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.equal(
    lab.querySelector("[data-lab-stage] svg").getAttribute("aria-label"),
    "Modelo matemático que representa: 2 × 2 × 2 × 2 = 16",
  );
  dom.window.close();
});
function runtime(query = "") {
  const markup =
    renderMissionStart() +
    renderHomeworkTabs(
      '<div data-tab-panel="connect"></div><div class="practice-tier-warmup">' +
        '<section class="problem-section"></section>'.repeat(4) +
        '</div><div class="practice-tier-challenge"></div>' +
        renderDoneTab(config("3-2"), "3-2"),
      "",
      null,
      renderStudioButtons(),
    ) +
    '<a id="hw_text_link"></a><a id="hw_email_link"></a>' +
    renderExperienceDialogs();
  const dom = new JSDOM(markup, {
    url: "https://eduwonderlab.com/lessons/3-2/homework" + query,
    runScripts: "outside-only",
  });
  // Load the real runtime without its unrelated canvas/camera startup.
  dom.window.document.addEventListener = () => {};
  dom.window.eval(HOMEWORK_TABS_JS);
  dom.window.eval(EXPERIENCE_JS);
  dom.window.LESSON_ID = "3-2";
  // Notices are in-page toasts now (a native alert() can be blocked and only spoke English).
  dom.window.notice = () => dom.window.document.getElementById("hw_toast").textContent;
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  return dom;
}

test("share links retain the selected route and language without sharing local progress", () => {
  const dom = runtime();
  const w = dom.window;
  w.history.replaceState(
    null,
    "",
    "?route=quick&lang=es&section=class-1&responses=private&reflection=private&studentData=private",
  );
  w.localStorage.setItem("hw_lang_mode", "en");
  w.restoreHomeworkRoute();
  w.setLanguageMode(w.preferredLanguageMode());
  assert.equal(w.document.documentElement.lang, "es");
  assert.equal(w.document.body.dataset.homeworkRoute, "quick");
  // The stop button is named by its content: the visible label plus "stop N of M" in each language.
  assert.match(
    w.document.querySelector("#hw_tab_check .tab-stop-of .tab-es").textContent,
    /parada \d+ de \d+/,
  );
  const shared = new URL(w.homeworkShareUrl());
  assert.equal(shared.searchParams.get("route"), "quick");
  assert.equal(shared.searchParams.get("lang"), "es");
  assert.equal(shared.searchParams.get("section"), "class-1");
  assert.equal(w.activeHomeworkRoute().problemLimit, MISSION_PRACTICE_COUNT);
  assert.equal(w.localStorage.getItem("hw_route_3-2"), "quick");
  for (const key of [
    "answers",
    "responses",
    "reflection",
    "studentData",
    "work",
    "progress",
    "photo",
    "voiceMemo",
  ]) {
    assert.equal(shared.searchParams.has(key), false, `${key} is not included in shared links`);
  }

  w.setHomeworkRoute("full");
  assert.equal(w.document.getElementById("hw_tab_words").hidden, false);
  // "full" shows every core problem on the page (a limit of 0 means all of them), so the count follows the page.
  assert.equal(
    w.document.querySelectorAll(".problem-section:not([hidden])").length,
    w.document.querySelectorAll(".problem-section").length,
  );
  // The retired "core" route is Keep Going now: a saved or linked core choice opens Keep Going.
  w.setHomeworkRoute("core");
  assert.equal(w.document.body.dataset.homeworkRoute, "full");
  assert.equal(w.document.getElementById("hw_tab_words").hidden, false);
  assert.equal(w.localStorage.getItem("hw_route_3-2"), "full");

  w.history.replaceState(null, "", "?route=__proto__&lang=bad");
  w.localStorage.setItem("hw_route_3-2", "broken");
  w.restoreHomeworkRoute();
  assert.equal(w.document.body.dataset.homeworkRoute, "quick");
  dom.window.close();
});

test("Quick Practice is the default, migrates the old automatic paths, and retains explicit choices", () => {
  const dom = runtime();
  const w = dom.window;
  w.restoreHomeworkRoute();
  assert.equal(w.document.body.dataset.homeworkRoute, "quick");
  assert.ok(
    w.document.querySelector('.hw-fun-zone [data-open-sheet="hw_explore_sheet"]'),
    "Explore more is one tap away from every step",
  );
  // Earlier defaults were written without a choice: "core" and "full" both fall back to Quick.
  w.localStorage.setItem("hw_route_3-2", "core");
  w.restoreHomeworkRoute();
  assert.equal(w.document.body.dataset.homeworkRoute, "quick");
  w.localStorage.setItem("hw_route_3-2", "full");
  w.restoreHomeworkRoute();
  assert.equal(w.document.body.dataset.homeworkRoute, "quick");
  // An explicit choice is kept.
  w.setHomeworkRoute("full");
  assert.ok(
    w.document.querySelector('.hw-fun-zone [data-open-sheet="hw_explore_sheet"]'),
    "Explore more stays one tap away",
  );
  w.restoreHomeworkRoute();
  assert.equal(w.document.body.dataset.homeworkRoute, "full");
  w.setHomeworkRoute("core");
  assert.ok(
    w.document.querySelector('.hw-fun-zone [data-open-sheet="hw_explore_sheet"]'),
    "Explore more stays one tap away",
  );
  w.restoreHomeworkRoute();
  assert.equal(w.document.body.dataset.homeworkRoute, "full");
  dom.window.close();
});

test("the three family paths are bilingual, persist locally, and start at their existing lesson step", () => {
  const dom = runtime();
  const w = dom.window;
  w.mountFamilyPaths();
  const morePaths = w.document.querySelector(".hw-path-more");
  assert.ok(morePaths, "alternative paths remain available under More");
  assert.equal(morePaths.open, false, "Tonight Mode keeps the first screen focused");
  const cards = [...w.document.querySelectorAll("[data-family-path]")];
  assert.deepEqual(
    cards.map((card) => card.dataset.familyPath),
    ["quick", "together", "explore"],
  );
  assert.equal(cards[0].getAttribute("aria-pressed"), "true");

  w.selectFamilyPath("together");
  assert.equal(w.localStorage.getItem("hw_family_path_3-2"), "together");
  assert.equal(cards[1].getAttribute("aria-pressed"), "true");
  assert.match(w.document.getElementById("hw_start_button").textContent, /Start Learn Together/);

  let opened = "";
  w.switchHomeworkTab = (tab) => {
    opened = tab;
  };
  w.startHomework = () => {};
  w.startFamilyPath();
  assert.equal(opened, "connect");

  w.document.body.dataset.activeTab = "check";
  opened = "";
  w.startFamilyPath();
  assert.equal(opened, "", "the selected path resumes at the current step");

  w.selectFamilyPath("explore");
  w.startFamilyPath();
  assert.equal(opened, "explore");
  assert.equal(
    w.localStorage.getItem("hw_route_3-2"),
    null,
    "path choice does not reset the practice route",
  );
  dom.window.close();
});

test("Tonight Mode offers 3, 5, and 10-minute problem sets and remembers the local choice", () => {
  const dom = runtime();
  const w = dom.window;
  w.LESSON_ID = "3-2";
  w.restoreHomeworkRoute();
  const picker = w.document.querySelector("[data-family-time-picker]");
  const options = [...w.document.querySelectorAll("[data-family-time]")];
  assert.equal(picker.hidden, false);
  assert.deepEqual(
    options.map((option) => option.dataset.familyTime),
    ["3", "5", "10"],
  );
  assert.deepEqual(
    options.map((option) => option.getAttribute("aria-pressed")),
    ["false", "true", "false"],
  );
  assert.equal(
    w.localStorage.getItem("hw_practice_minutes_3-2"),
    null,
    "the default is not saved as an explicit choice",
  );

  const visibleCount = () =>
    w.document.querySelectorAll(".practice-tier-warmup .problem-section:not([hidden])").length;
  w.selectFamilyPracticeTime(3);
  assert.equal(visibleCount(), 1);
  assert.equal(w.localStorage.getItem("hw_practice_minutes_3-2"), "3");
  assert.match(
    w.document.getElementById("hw_time_summary").textContent,
    /3 minutes.*1 practice problem/,
  );

  w.selectFamilyPracticeTime(5);
  assert.equal(
    visibleCount(),
    4,
    "the 5-minute set is capped by authored problems available on the page",
  );
  w.selectFamilyPracticeTime(10);
  assert.equal(visibleCount(), 4, "the 10-minute set uses all four available test problems");
  assert.equal(w.document.body.dataset.homeworkRoute, "quick");
  dom.window.close();
});

test("Tonight Mode restores only valid local preferences and leaves print practice unblocked", () => {
  const dom = runtime();
  const w = dom.window;
  w.LESSON_ID = "3-2";
  w.localStorage.setItem("hw_practice_minutes_3-2", "10");
  w.restoreHomeworkRoute();
  assert.equal(w.document.body.dataset.familyPracticeMinutes, "10");
  assert.equal(
    w.document.querySelector('[data-family-time="10"]').getAttribute("aria-pressed"),
    "true",
  );
  w.localStorage.setItem("hw_practice_minutes_3-2", "999");
  w.restoreFamilyPracticeTime();
  assert.equal(w.document.body.dataset.familyPracticeMinutes, "5");
  const mission = w.document.querySelector(".hw-mission-start");
  assert.ok(mission.querySelector("noscript .hw-time-nojs"));
  assert.ok(w.document.querySelectorAll(".practice-tier-warmup .problem-section").length > 0);
  dom.window.close();
});

test("2.1 models statistical questions and handles the common classification misconceptions", () => {
  const dom = new JSDOM(readFileSync(lessonPath("2-1", "homework.html"), "utf8"), {
    runScripts: "outside-only",
  });
  const d = dom.window.document;
  dom.window.eval(VISUAL_LABS_JS);
  d.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  const lab = d.querySelector("[data-family-question-lab]");
  assert.ok(lab, "2.1 uses the question classifier, not a statistics calculator");
  assert.equal(d.querySelector("[data-lesson-model='stats-data-lab']"), null);
  const select = lab.querySelector("[data-question-case]");
  for (const [index, statistical] of [false, true, true, true, false, true].entries()) {
    select.value = String(index);
    select.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    const card = lab.querySelector(`[data-question-card='${index}']`);
    assert.equal(card.querySelector("[data-question-result]").hidden, true);
    lab.querySelector(`[data-question-choice='${!statistical}']`).click();
    assert.match(lab.querySelector("[data-question-verdict]").textContent, /Reconsider/);
    lab.querySelector(`[data-question-choice='${statistical}']`).click();
    assert.match(lab.querySelector("[data-question-verdict]").textContent, /Yes/);
    assert.equal(card.querySelector("[data-question-result]").hidden, false);
  }
  assert.match(lab.querySelector("[data-question-card='2']").textContent, /repeated observations/);
  assert.match(lab.querySelector("[data-question-card='5']").textContent, /Matching answers/);
  dom.window.close();
});

test("statistics model focus changes what is taught, not just the heading", () => {
  const dom = new JSDOM("<main></main>");
  const previousDocument = globalThis.document;
  globalThis.document = dom.window.document;
  try {
    const host = dom.window.document.querySelector("main");
    const mount = (cfg) => {
      host.innerHTML = "";
      renderStatsDataLab(host, cfg);
      return host;
    };
    let root = mount({ focus: "shape", data: [0, 2, 1, 2, 3, 2, 4, 1, 2, 3, 0, 2] });
    assert.equal(root.querySelectorAll(".sdlab-plot circle").length, 12);
    assert.doesNotMatch(root.querySelector(".sdlab-plot").textContent, /mean|median/);
    assert.deepEqual(
      [...root.querySelectorAll(".sdlab-mlabel")].map((x) => x.textContent),
      ["Observations"],
    );
    root = mount({ focus: "median", data: [52, 67, 58, 62, 55, 70], max: 100 });
    assert.equal(root.querySelector(".sdlab-mval").textContent, "60");
    assert.match(root.querySelector(".sdlab-note").textContent, /58 and 62/);
    assert.match(root.querySelector(".sdlab-plot").textContent, /median 60/);
    root = mount({ focus: "mean", data: [12, 18, 14, 16] });
    assert.deepEqual(
      [...root.querySelectorAll(".sdlab-mval")].map((x) => x.textContent),
      ["60", "4", "15"],
    );
    root.querySelector('[data-el="add"]').value = "20";
    root.querySelector('[data-el="addbtn"]').click();
    assert.deepEqual(
      [...root.querySelectorAll(".sdlab-mval")].map((x) => x.textContent),
      ["80", "5", "16"],
    );
    root = mount({ focus: "choose", data: [2, 4, 6, 8, 10, 12], measures: ["IQR"] });
    assert.equal(root.querySelector(".sdlab-mval").textContent, "6");
    assert.deepEqual(
      [...root.querySelectorAll(".sdlab-mlabel")].map((x) => x.textContent),
      ["IQR"],
    );
    root = mount({ focus: "spread", data: [6, 8, 10, 12], measures: ["Mean", "MAD"] });
    assert.deepEqual(
      [...root.querySelectorAll(".sdlab-mval")].map((x) => x.textContent),
      ["9", "2"],
    );
  } finally {
    globalThis.document = previousDocument;
    dom.window.close();
  }
});

test("later sessions use their own concept models instead of inherited first-session tasks", () => {
  for (const [id, selector] of [
    ["2-1-part2", "[data-family-static-model='dot-plot-shape']"],
    ["2-3-part2", "[data-family-static-model='even-median']"],
    ["2-8-part2", "[data-family-static-model='target-mean']"],
    ["2-9-part2", "[data-family-static-model='compare-mad']"],
    ["2-10-part2", "[data-family-static-model='choose-measures']"],
    ["4-1-part2", "[data-family-paper-model='percent-over-whole']"],
    ["4-5-part2", "[data-family-paper-model='missing-whole-equation']"],
    ["6-8-part2", "[data-lesson-model='algebra-expand']"],
  ]) {
    const dom = new JSDOM(readFileSync(lessonPath(id, "homework.html"), "utf8"));
    assert.ok(dom.window.document.querySelector(selector), `${id} uses the session-specific model`);
    dom.window.close();
  }
});

test("family homework is one five-step flow; games and photobooth stay on the rail, other extras behind Explore more", () => {
  for (const id of ["2-1", "3-3"]) {
    const page = readFileSync(lessonPath(id, "homework.html"), "utf8");
    const d = new JSDOM(page).window.document;
    assert.equal(d.querySelectorAll(".hw-route-option[data-route-mode]").length, 0, id);
    assert.deepEqual(
      [...d.querySelectorAll(".homework-tab-btn")].map((b) => b.dataset.tab),
      ["connect", "explore", "check", "improve", "done"],
      id,
    );
    const start = d.querySelector(".hw-mission-start").textContent;
    assert.ok(
      d.querySelector("[data-family-path-picker]").dataset.quickClaim.includes("5 problems"),
    );
    assert.match(HOMEWORK_TABS_JS, /15–20 min/);
    assert.match(HOMEWORK_TABS_JS, /10–15 min/);
    assert.match(HOMEWORK_TABS_JS, /5 min/);
    assert.match(start, /Start/);
    assert.ok(d.querySelector('.hw-fun-zone [data-open-sheet="hw_explore_sheet"]'), id);
    assert.match(d.querySelector("#hw_explore_sheet").textContent, /25–35/);
    assert.equal(d.querySelector("#hw_panel_together"), null, id);
    assert.equal(d.querySelectorAll("#hw_time_remaining").length, 0, id);
    assert.doesNotMatch(d.body.textContent, /time remaining|tiempo restante/i, id);
    assert.deepEqual(
      [...d.querySelectorAll(".hw-optional-stops .homework-tab-extra")].map((b) => b.dataset.tab),
      ["talk", "apply", "words"],
      id,
    );
    // Single Explore more entry point keeps extras in hw_explore_sheet instead of competing rail buttons.
    assert.equal(d.querySelectorAll(".hw-fun-zone .homework-tab-extra").length, 1, id);
    assert.ok(d.querySelector('.hw-fun-zone [data-open-sheet="hw_explore_sheet"]'), id);
    assert.ok(
      existsSync(new URL(`../data/family-homework-notes/${id}.json`, import.meta.url)),
      `${id}: notes sidecar`,
    );
    assert.ok(
      d.querySelector(".hw-session-banner a[href*='-part2/homework.html']"),
      `${id} links to its Part 2 family page`,
    );
    assert.ok(
      d.querySelector("#hw_panel_play [data-family-activity]"),
      `${id} keeps the home activity`,
    );
  }
});

test("Unit 4 family practice follows a bilingual step-by-step difficulty ramp", () => {
  const printable = (item) =>
    [
      "multiple-choice",
      "fill-table",
      "matching-game",
      "drag-sort",
      "error-analysis",
      "open-response",
    ].includes(item.type);

  for (const id of ["4-1", "4-2", "4-3", "4-4", "4-5"]) {
    const lesson = config(id);
    const notes = JSON.parse(
      readFileSync(new URL(`../data/family-homework-notes/${id}.json`, import.meta.url), "utf8"),
    );
    lesson.familyNotes = { ...notes, ...(lesson.familyNotes || {}) };

    assert.equal(lesson.familyNotes.practiceSequence, "approaching-to-on-level", id);
    const selected = selectTieredQuickCheckProblems(lesson.practice, lesson);
    assert.deepEqual(
      selected.warmup,
      lesson.practice.approaching.filter(printable).slice(0, 3),
      `${id} warm-up order`,
    );
    assert.deepEqual(
      selected.challenge,
      lesson.practice.onLevel.filter(printable).slice(0, 3),
      `${id} level-up order`,
    );

    assert.ok(lesson.familyNotes.conceptSteps.length >= 3, `${id} has a worked example`);
    for (const step of lesson.familyNotes.conceptSteps) {
      assert.ok(step.en && step.es, `${id} worked steps are bilingual`);
    }
    assert.ok(lesson.familyNotes.tryTogether.steps.length >= 3, `${id} has guided practice`);
    for (const step of lesson.familyNotes.tryTogether.steps) {
      assert.ok(
        step.en && step.es && step.hint && step.hintEs,
        `${id} guided prompt has bilingual hints`,
      );
      assert.ok(step.helpEn && step.helpEs, `${id} guided prompt has a bilingual worked answer`);
    }
  }

  const lesson44 = config("4-4");
  lesson44.familyNotes = JSON.parse(
    readFileSync(new URL("../data/family-homework-notes/4-4.json", import.meta.url), "utf8"),
  );
  const lesson44Check = selectTieredQuickCheckProblems(lesson44.practice, lesson44);
  const lesson44Stems = [...lesson44Check.warmup, ...lesson44Check.challenge].map(
    (item) => item.stem || item.prompt || item.instructions || "",
  );
  assert.ok(
    lesson44Stems.some((stem) => stem.includes("15% off") && stem.includes("240 tickets")),
    "4-4 builds to a less-familiar percent",
  );
  assert.ok(
    lesson44Stems.some((stem) => stem.includes("35%") && stem.includes("120 points")),
    "4-4 finishes with a scaffolded stretch",
  );
  assert.ok(
    !lesson44Stems.some((stem) => stem.includes("What percent of 50 is 15")),
    "4-4 does not jump to finding a percent from a part",
  );
});

test("all Unit 2–6 Part 1 and Part 2 pages have bilingual titles and a useful pair link", async () => {
  let checked = 0;
  for (let unit = 2; unit <= 6; unit++) {
    for (let lesson = 1; lesson <= 15; lesson++) {
      for (const id of [`${unit}-${lesson}`, `${unit}-${lesson}-part2`]) {
        const file = lessonPath(id, "homework.html");
        if (!existsSync(file)) continue;
        // JSDOM windows stay reachable until the current job ends, so 104 full pages in one sync loop exhaust the heap.
        await new Promise((resolve) => setImmediate(resolve));
        const d = new JSDOM(readFileSync(file, "utf8")).window.document;
        const titleEn = d.querySelector(".hw-hero-lesson-title .lang-en")?.textContent.trim();
        const titleEs = d.querySelector(".hw-hero-lesson-title .lang-es")?.textContent.trim();
        assert.ok(titleEn, `${id} has an English family-facing title`);
        assert.ok(titleEs, `${id} has a Spanish family-facing title`);
        assert.notEqual(titleEs, titleEn, `${id} Spanish title is not an English fallback`);
        const mate = id.endsWith("-part2") ? id.replace(/-part2$/, "") : `${id}-part2`;
        assert.equal(
          d.querySelector(`.hw-session-banner a[href="/lessons/${mate}/homework.html"]`) != null,
          existsSync(lessonPath(mate, "homework.html")),
          `${id} points to its matching family page when the pair exists`,
        );
        checked++;
      }
    }
  }
  assert.equal(checked, 104, "Units 2–6 currently contain 52 lesson pairs");
});

test("Words stop is cards, then a picture quiz, then matching — no filter bar or mastery stars", () => {
  const raw = readFileSync(lessonPath("3-3", "homework.html"), "utf8");
  const page = inlineSharedFromDisk(process.cwd(), raw);
  const d = new JSDOM(page).window.document;
  const panel = d.querySelector("#hw_panel_words");
  assert.equal(panel.querySelectorAll(".btn-filter, .vocab-master-toggle").length, 0);
  const order = [".vocab-container", "#vocab_quiz", "#vocab_match_shell"].map((sel) => {
    const el = panel.querySelector(sel);
    assert.ok(el, sel);
    return el;
  });
  order
    .slice(1)
    .forEach((el, i) =>
      assert.ok(
        order[i].compareDocumentPosition(el) & 4,
        "words stop keeps cards -> quiz -> match",
      ),
    );
  const items = JSON.parse(panel.querySelector("#vocab_quiz_data").textContent);
  // Every card stays (saved "known" marks are keyed by card position), but two
  // cards for one idea share a quiz item, so neither is offered as a wrong choice.
  const cards = [...panel.querySelectorAll(".vocab-card .vocab-speak-btn")].map((button) => ({
    term: JSON.parse(button.dataset.args)[0],
  }));
  assert.equal(cards.length, panel.querySelectorAll(".vocab-card").length);
  assert.deepEqual(
    items.map((i) => i.term),
    uniqueTerms(cards).map((c) => c.term),
  );
  assert.ok(items.every((i) => i.term && i.def && i.defEs));
});

test("statistical-question homework shows a concrete model and keeps reasons for feedback", () => {
  const page = readFileSync(lessonPath("2-1", "homework.html"), "utf8");
  const dom = new JSDOM(page);
  const d = dom.window.document;
  assert.match(d.querySelector(".concept-visual-caption").textContent, /One shelf has one count/);
  // The authored wording affects the deterministic problem order. Identify
  // the warm-up table by its task and content, not its displayed number.
  const table = [
    ...d.querySelectorAll('.practice-tier-warmup [data-problem-type="fill-table"] .fill-table'),
  ].find((candidate) =>
    /How many push-ups can each student do in one minute\?/.test(candidate.textContent),
  );
  assert.ok(table);
  assert.equal(table.querySelectorAll("input.table-input").length, 6);
  assert.ok([...table.querySelectorAll("input.table-input")].every((input) => input.value === ""));
  assert.equal(table.querySelectorAll('input[data-self-review="true"]').length, 3);
  assert.doesNotMatch(table.textContent, /Different students can do different amounts/);
  dom.window.close();
});

test("Finish keeps every optional activity together behind the one optional fold, never in the path", () => {
  const dom = runtime();
  const d = dom.window.document;
  const extras = d.querySelector(".homework-optional-extras");
  assert.equal(extras.tagName, "SECTION");
  assert.equal(extras.querySelectorAll(".homework-extra-actions .btn").length, 4);
  assert.ok(extras.querySelector('a[href^="/curriculum/family-connections/math-studio/"]'));
  for (const selector of [
    "#parent_name_input",
    "#parent_note_input",
    "#student_work_photo_input",
    "#btn_record_voice",
  ]) {
    assert.ok(d.querySelector(selector).closest(".homework-optional-extras"), selector);
  }
  assert.ok(d.querySelector(".homework-message-action").closest("details.fp-celebrate"));
  assert.equal(d.querySelector(".homework-message-action a").href, "https://home.classdojo.com/");
  assert.match(d.querySelector("#hw_panel_done").textContent, /no adult signature is needed/);
  assert.equal(d.querySelector("#submit_signoff_btn").disabled, false);
  dom.window.close();
});

test("ratio homework compares two recipes and updates both rates", () => {
  for (const id of ["3-5", "3-5-part2"]) {
    const dom = new JSDOM(readFileSync(lessonPath(id, "homework.html"), "utf8"), {
      runScripts: "outside-only",
    });
    const d = dom.window.document;
    dom.window.eval(VISUAL_LABS_JS);
    d.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
    const verdict = d.querySelector("[data-ratio-verdict]");
    assert.match(verdict.textContent, /35 ounces of milk.*21 tablespoons.*Tran uses 20/);
    const cocoa = d.querySelector("[data-ratio-b-cocoa]");
    cocoa.value = "5";
    cocoa.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    assert.match(verdict.textContent, /Tran uses 25.*Tran has more cocoa/);
    dom.window.close();
  }
});

test("graph and polygon family models match their lesson topics", () => {
  for (const [id, kind] of [
    ["3-4", "line-grapher"],
    ["7-7", "coordinate-plane"],
    ["9-2", "line-grapher"],
  ]) {
    for (const session of [id, `${id}-part2`]) {
      const page = readFileSync(lessonPath(session, "homework.html"), "utf8");
      const dom = new JSDOM(page);
      assert.equal(
        dom.window.document.querySelector(".family-visual-lab").dataset.lessonModel,
        kind,
      );
      dom.window.close();
    }
  }
});

test("the optional table activity uses the lesson's own math", () => {
  const withNotes = (id) => ({
    ...config(id),
    lessonId: id,
    familyNotes: JSON.parse(
      readFileSync(new URL(`../data/family-homework-notes/${id}.json`, import.meta.url), "utf8"),
    ),
  });
  const compare = resolveKitchenTableActivity(withNotes("3-5"));
  assert.match(compare.steps.join(" "), /Compare two (drink recipes|snack mixes)/);
  assert.match(
    compare.steps.join(" "),
    /cups|recipe|ratio/i,
    "the 3-5 activity is a ratio comparison",
  );
  const polygon = resolveKitchenTableActivity(withNotes("7-7"));
  assert.match(polygon.steps.join(" "), /coordinate|polygon|vertex|rectangle/i);
});

test("local reflection never implies a network send, can save without a guardian, and reports storage failure", () => {
  const dom = runtime();
  const w = dom.window;
  w.fetch = () => assert.fail("Local reflection must not send a request");
  w.navigator.sendBeacon = () => assert.fail("Local reflection must not send a beacon");
  w.document.getElementById("parent_note_input").value = "A question for later";
  w.saveParentSignoff();
  assert.equal(
    JSON.parse(w.localStorage.getItem("hw_parent_signoff_3-2")).note,
    "A question for later",
  );
  assert.equal(w.document.getElementById("signoff_confirmed_wrapper").hidden, false);
  w.editParentSignoff();
  Object.defineProperty(w, "localStorage", {
    value: {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
    },
  });
  w.saveParentSignoff();
  assert.equal(w.document.getElementById("signoff_confirmed_wrapper").hidden, true);
  assert.match(w.notice(), /could not be saved/);
  dom.window.close();
});

test("paper practice invokes a real print flow and makes no offline-download claim", () => {
  const dom = runtime();
  const w = dom.window;
  let printed = 0;
  w.print = () => printed++;
  w.preparePaperPractice();
  assert.equal(printed, 1);
  assert.match(w.notice(), /has not downloaded an offline copy/);
  assert.equal(w.localStorage.getItem("hw_offline_pack_3-2"), null);
  dom.window.close();
});

test("welcome has one bilingual H1 and tools are initially collapsed", () => {
  // The hero renders the lesson's own v3 hook, so the config carries its sidecar the way the generator builds it.
  const notes = JSON.parse(readFileSync("data/family-homework-notes/3-2.json", "utf8"));
  const dom = new JSDOM(renderWelcomeBanner({ ...config("3-2"), familyNotes: notes }, "3-2"));
  assert.equal(dom.window.document.querySelectorAll("h1").length, 1);
  assert.equal(
    dom.window.document.querySelector(".hw-hook").dataset.variant,
    { map: "map-pin", scoreboard: "scoreboard" }[notes.v3.hook.style] ?? notes.v3.hook.style,
  );
  assert.ok(dom.window.document.querySelector('h1 .lang-es[lang="es"]'));
  assert.equal(dom.window.document.querySelector(".hw-tools-menu").open, false);
  assert.ok(dom.window.document.getElementById("hw_start_button"));
  dom.window.close();
});

test("Unit 4 family pages keep the tab route while rotating their visual experience", () => {
  const expected = [
    ["4-1", "arcade", /Percent Arcade · Fill the Percent Meter/],
    ["4-2", "arcade", /Percent Arcade · Triple Match/],
    ["4-3", "case-file", /Percent Detective · Quick Estimate Case/],
    ["4-4", "case-file", /Percent Detective · Which Deal Wins\?/],
    ["4-5", "unlock", /Unlock the Whole · Work Backward/],
  ];
  let tabIds;
  for (const [id, style, title] of expected) {
    const dom = new JSDOM(readFileSync(lessonPath(id, "homework.html"), "utf8"));
    const d = dom.window.document;
    assert.equal(d.body.dataset.familyStyle, style, id);
    assert.match(d.querySelector(".hw-experience-banner")?.textContent || "", title, id);
    const currentTabIds = [...d.querySelectorAll(".homework-tab-btn, .homework-tab-extra")].map(
      (tab) => tab.id,
    );
    if (!tabIds) tabIds = currentTabIds;
    else assert.deepEqual(currentTabIds, tabIds, `${id} changed the tab navigation`);
    assert.ok(d.querySelector('[data-tab-panel="check"]'), `${id} lost core practice`);
    assert.ok(d.querySelector('[data-tab-panel="explore"]'), `${id} lost the explore panel`);
    dom.window.close();
  }

  const styles = readFileSync(
    new URL("../scripts/generate-homework-html.mjs", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(
    styles,
    /body\[data-family-style="(arcade|case-file|unlock)"\]/,
    "the three lesson styles no longer carry their own palettes; every lesson wears the family paper system",
  );
  assert.doesNotMatch(styles, /#7c3aed|#5b21b6|#ede9fe|#312e81|#4c3d7e|#7653b7|#f0eafd/);
  // The unit palette is the design system's: no per-unit !important override sheet in the generator,
  // and no violet anywhere in the body sheet (units draw --unit-accent from tokens.css).
  assert.doesNotMatch(styles, /--fp-unit-ink\) !important/);
  const body = readFileSync(new URL("../assets/design/family/body.css", import.meta.url), "utf8");
  assert.doesNotMatch(body, /#7c3aed|#5b21b6|#ede9fe|#312e81|#4c3d7e|#7653b7|#f0eafd/);
});

test("exact skills replace broad standard matches, keep one visible mission, and preserve later sessions", () => {
  for (const [id, expected] of [
    ["1-2", /6\/5 × 20 = 24/],
    ["2-3", /median \/ mediana = 5/],
    ["2-9", /\(3 \+ 1 \+ 1 \+ 3\) ÷ 4 = 2/],
    ["4-5", /6 ÷ 0.25 = 24/],
    ["5-2", /½bh/],
    ["5-3", /b₁ \+ b₂/],
    ["5-8", /4² \+ 4/],
    ["5-9", /½Pa/],
    ["6-1", /1½ ÷ ¼/],
    ["9-4", /y = 3x/],
  ]) {
    const c = config(id);
    assert.match(exactFamilySupport(c).equation, expected, id);
    const mission = exactFamilyMission(c);
    assert.ok(mission.steps.every((step) => step.en && step.es));
    const kitchen = resolveKitchenTableActivity(c);
    assert.equal(kitchen.title, "Use the math at home", id);
    assert.notDeepEqual(
      kitchen.steps,
      mission.steps.map((step) => step.en),
      id,
    );
    const dom = new JSDOM(renderPlayTabPanel(c, id));
    const cards = [...dom.window.document.querySelectorAll("[data-family-activity]")];
    assert.equal(cards.length, 1);
    assert.equal(cards[0].open, true);
    assert.equal(dom.window.document.querySelector(".family-mission-alternatives"), null);
    assert.doesNotMatch(
      dom.window.document.body.textContent,
      /A student solved a problem and made a common slip|Choose a side with your student/,
    );
    dom.window.close();
    const explainer = renderConceptExplainer(c);
    if (c.familyBigIdeaFormat === "simple-visual") {
      assert.ok(explainer.includes("family-big-idea-piece"));
      assert.ok(explainer.includes("family-big-idea-visual"));
    } else {
      assert.ok(explainer.includes("family-specific-model"));
    }
    if (id === "1-2") assert.match(getTopicPowerUp("fractions", c).qEn, /6\/5 × 20/);
    if (id === "5-2") assert.match(getTopicPowerUp("area", c).qEn, /triangle/);
    if (id === "5-8") assert.match(getTopicPowerUp("surface-area", c).qEn, /pyramid/);
  }
  assert.equal(exactFamilySupport({ ...config("5-2"), lessonId: "5-2-part2" }), null);
  assert.match(resolveKitchenTableActivity(config("4-3")).steps.join(" "), /25% discount/);
});

test("multiplication and two-variable quiz/game banks stay on their actual skills", () => {
  for (const [id, key] of [
    ["1-2", "fraction-multiply"],
    ["9-1", "two-variables"],
    ["9-3", "two-variables"],
  ]) {
    const c = config(id);
    assert.equal(familyGameKey(c), key);
    for (const bank of Object.values(FAMILY_GAME_BANKS)) assert.ok(bank[key]);
    const dom = new JSDOM(buildHomeworkGame(c).html);
    const rounds = JSON.parse(dom.window.document.querySelector("[data-rounds]").dataset.rounds);
    assert.ok(rounds.every((r) => r.choices.filter((ch) => ch.isCorrect).length === 1));
    if (id === "1-2") assert.ok(rounds.every((r) => /×/.test(r.q) && !/÷/.test(r.q)));
    else assert.ok(rounds.every((r) => /x/.test(r.q) && /y/.test(r.q)));
    dom.window.close();
  }
});

test("dollar amounts in family prose survive rendering instead of becoming regex captures", () => {
  const page = readFileSync(lessonPath("9-3-part2", "homework.html"), "utf8");
  assert.match(page, /\$16 an hour/);
  assert.match(page, /\$5 plus \$2 per hour/);
});

test("the Together practice ladder is gone from family homework", () => {
  const page = readFileSync(lessonPath("1-2", "homework.html"), "utf8");
  const d = new JSDOM(page).window.document;
  assert.equal(d.querySelector(".family-extra-ladder"), null);
  assert.equal(d.querySelector(".together-steps"), null);
});

test("plotting lessons get a plotting home task, distance lessons a distance task", () => {
  for (const id of ["7-5", "7-8", "7-8-part2"]) {
    assert.match(familyGuidance({ lessonId: id }).mission.en, /Plot a park at \(3, 2\)/);
  }
  assert.match(familyGuidance({ lessonId: "7-6" }).mission.en, /distance cannot be negative/);
});

test("Unit 4 family Big Ideas use a simple visual with no multi-step explanation", () => {
  for (const id of [
    "4-1",
    "4-1-part2",
    "4-2",
    "4-2-part2",
    "4-3",
    "4-3-part2",
    "4-4",
    "4-4-part2",
    "4-5",
    "4-5-part2",
  ]) {
    const notes = JSON.parse(readFileSync(`data/family-homework-notes/${id}.json`, "utf8"));
    const c = { ...config(id.replace("-part2", "")), lessonId: id, familyNotes: notes };
    const explainer = renderConceptExplainer(c);
    assert.ok(
      explainer.includes("family-big-idea-piece"),
      `${id} must have one simple family Big Idea panel`,
    );
    assert.ok(
      explainer.includes("family-big-idea-visual"),
      `${id} must have a clear family visual model`,
    );
    assert.doesNotMatch(
      explainer,
      /Start \/ Comienza|Show it \/ Muéstralo/,
      `${id} must not use vague start/show labels`,
    );
    assert.doesNotMatch(
      explainer,
      /guided-steps|step-cue-label/,
      `${id} should keep the explanation in one piece`,
    );
  }
});
