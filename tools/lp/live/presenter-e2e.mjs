#!/usr/bin/env node
// Presenter Toolkit in a real browser (access-practice-lab/src/presenter/). Run by hand before a ship:
//   node tools/lp/live/presenter-e2e.mjs      SHOTS=<dir> saves pictures.
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { startStatic } from "./harness.mjs";

const SHOTS = process.env.SHOTS;
let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed++;
  console.log(`ok   ${what}`);
};
const { origin, stop } = await startStatic();
const browser = await chromium.launch();
const PAGE = `${origin}/access-practice-lab/reading/b?grades=3-5&pilot=pilot-all`;
async function open(audience, { width = 1280, height = 720, url = PAGE, ...more } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...more });
  await context.addInitScript(
    (a) => a && localStorage.setItem("accessPracticeLab:v1:audience", a),
    audience,
  );
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (m) => /presenter/.test(m.text()) && console.log(m.text()));
  page.on("pageerror", (e) => /web-vitals/.test(e.message) || page.errors.push(e.message));
  page.setDefaultTimeout(10_000);
  await page.goto(url);
  await page.locator("#app h1").first().waitFor();
  return page;
}
const shot = async (page, name) =>
  SHOTS &&
  (await page.waitForTimeout(500), await page.screenshot({ path: `${SHOTS}/${name}.png` }));
async function clean(page, what) {
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page })
    .include(".pt")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    violations.map((v) => `${v.id}: ${v.nodes[0].target} ${v.nodes[0].any[0]?.message || ""}`),
    [],
    `axe: ${what}`,
  );
  const small = await page.evaluate(() =>
    [...document.querySelectorAll(".pt button")]
      .filter((b) => b.checkVisibility() && (b.offsetHeight < 43.5 || b.offsetWidth < 43.5))
      .map((b) => b.outerHTML.slice(0, 80)),
  );
  assert.deepEqual(small, [], `44px: ${what}`);
  assert.ok(
    (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0,
    `${what} scrolls sideways`,
  );
  const out = await page.evaluate(() =>
    [...document.querySelectorAll(".pt-bar, .pt-panel")].some((el) => {
      const r = el.getBoundingClientRect();
      return r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
    }),
  );
  assert.ok(!out, `${what} leaves the screen`);
  ok(true, `clean for axe, reflow and target size: ${what}`);
}

try {
  for (const [who, url] of [
    ["student", PAGE],
    ["", PAGE],
    ["teacher", PAGE.replace("&pilot=pilot-all", "")],
  ]) {
    const page = await open(who, { url });
    await page.waitForTimeout(1200);
    ok(
      (await page.locator(".pt").count()) === 0,
      `no toolkit for ${who || "a new visitor"}${url.includes("pilot") ? "" : " without the flag"}`,
    );
    await page.context().close();
  }

  const page = await open("teacher");
  const toggle = page.locator(".pt-toggle");
  await toggle.waitFor();
  const size = await toggle.boundingBox();
  ok(size.width === 48 && size.height === 48, "closed, the toolkit is one 48px button");
  await shot(page, "toolkit-closed-1280");

  // Everything below is done with the keyboard.
  await toggle.focus();
  await page.keyboard.press("Enter");
  await page.locator(".pt-tools").waitFor();
  await shot(page, "toolkit-open-1280");
  await clean(page, "toolbar at 1280");
  const press = async (sel) => {
    await page.locator(sel).first().focus();
    await page.keyboard.press("Enter");
  };
  await press('[data-pt="timer"]');
  await press('[data-pt-minutes="2"]');
  ok(
    /^(2:00|1:5\d)$/.test(await page.locator("[data-timer-n]").textContent()),
    "the timer starts when the teacher asks",
  );
  ok(
    (await page.locator('[data-pt="sound"]').getAttribute("aria-pressed")) === "false",
    "sound is off until the teacher turns it on",
  );
  await press('[data-pt="pause"]');
  const held = await page.locator("[data-timer-n]").textContent();
  await page.waitForTimeout(1300);
  ok((await page.locator("[data-timer-n]").textContent()) === held, "the timer can be paused");
  await shot(page, "toolkit-timer-1280");

  await press('[data-pt="names"]');
  await page.locator("#ptNames").fill("Ana\nBen\nCam\nana");
  const called = [];
  for (let i = 0; i < 3; i++) {
    await press('[data-pt="pick"]');
    await page.waitForTimeout(1400);
    called.push((await page.locator("[data-pt-picked]").textContent()).trim());
  }
  ok(new Set(called).size === 3, "every name is picked once before a name repeats");
  ok(
    await page.evaluate(
      () =>
        !Object.values(localStorage).some((v) => v.includes("Ben")) &&
        Object.values(sessionStorage).some((v) => v.includes("Ben")),
    ),
    "the names stay in this tab only",
  );
  await shot(page, "toolkit-names-1280");
  await clean(page, "name picker at 1280");

  await press('[data-pt="teams"]');
  ok(
    (await page.locator("[data-pt-team]").count()) === 0,
    "team points are off until the teacher turns them on",
  );
  await press('[data-pt-board="3"]');
  await press('[data-pt-team="triangle"]');
  await press('[data-pt-team="triangle"]');
  ok(
    (await page.locator('[data-pt-team="triangle"] b').textContent()) === "2",
    "a tap adds a point",
  );
  await shot(page, "toolkit-teams-1280");
  await clean(page, "team points at 1280");
  await page.keyboard.press("Escape");
  ok(
    (await page.locator(".pt-panel").count()) === 0 &&
      (await page.locator('[data-pt="teams"]').evaluate((b) => b === document.activeElement)),
    "Escape closes the panel and gives the focus back",
  );

  await press('[data-present="on"]');
  await page.locator("html[data-present]").waitFor();
  const before = await page.evaluate(() =>
    document.documentElement.style.getPropertyValue("--present-scale"),
  );
  await press('[data-present="larger"]');
  ok(
    (await page.evaluate(() =>
      document.documentElement.style.getPropertyValue("--present-scale"),
    )) > before,
    "Project and larger text reuse presentation mode",
  );
  ok(!(await page.locator("#presentBar").isVisible()), "only one set of projecting controls shows");
  await shot(page, "toolkit-project-1280");
  await press('[data-present="off"]');
  await page.locator("html:not([data-present])").waitFor();

  const was = await page.locator(".pt").getAttribute("data-corner");
  await press('[data-pt="move"]');
  ok(
    (await page.locator(".pt").getAttribute("data-corner")) !== was,
    "the toolkit moves to another corner",
  );
  await page.emulateMedia({ media: "print" });
  ok(!(await page.locator(".pt").isVisible()), "the toolkit does not print");
  await page.emulateMedia({ media: "screen" });
  assert.deepEqual(page.errors, []);
  await page.context().close();

  // ── freeze on a real activity ──
  const id = await (await fetch(`${origin}/access-practice-lab/content/index.json`))
    .json()
    .then((x) => x.bands["3-5"].domains.Reading.levels.B.activities[0][0]);
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
  ]) {
    const act = await open("teacher", {
      width,
      height,
      url: `${origin}/access-practice-lab/reading/b/${id}?grades=3-5&pilot=pilot-all`,
      reducedMotion: "reduce",
    });
    await act.locator(".pt-toggle").click();
    await act.locator(".pt-tools").waitFor();
    await shot(act, `toolkit-activity-${width}`);
    await clean(act, `toolbar on an activity at ${width}`);
    await act.locator('[data-pt="freeze"]').click();
    await act.locator(".pt-toggle").click();
    await act
      .locator("#app")
      .evaluate((app) =>
        app
          .querySelector(".lab-main, main, div")
          .insertAdjacentHTML(
            "beforeend",
            '<p class="feedback is-right" id="probe">Correct</p><button class="choice is-right" id="probe2">B</button>',
          ),
      );
    ok(
      await act.locator("#probe").evaluate((el) => getComputedStyle(el).visibility === "hidden"),
      `frozen: feedback is hidden at ${width}`,
    );
    await shot(act, `toolkit-frozen-${width}`);
    await act.locator(".pt-chip").click();
    ok(
      await act.locator("#probe").evaluate((el) => getComputedStyle(el).visibility === "visible"),
      `Reveal answers shows it again at ${width}`,
    );
    const covered = await act.evaluate(() => {
      const t = document.querySelector(".pt-toggle").getBoundingClientRect();
      return [...document.querySelectorAll("#app .btn-primary")].some((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.width && r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top
        );
      });
    });
    ok(!covered, `the button covers no main action at ${width}`);
    assert.deepEqual(act.errors, []);
    await act.context().close();
  }
  console.log(`presenter e2e: ${passed} checks passed`);
} finally {
  await browser.close();
  stop();
}
