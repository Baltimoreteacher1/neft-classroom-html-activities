#!/usr/bin/env node
// Future Language listen-loop missions in Chromium: the 90-second mission and the whole council mission, in English and
// Spanish at 320, 390, 768 and 1440, with axe, no sideways scroll, 44px controls, a keyboard-only run, microphone denied, WebGL blocked,
// reload, an older save, the mission's deep links and a connection lost mid-mission; also the front door and the finder. A missing browser is a SKIP, never a pass.
//   node tools/future-language-loop-e2e.mjs [--shots=<dir>]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { serveAccess } from "./lib/access-serve.mjs";

const shotDir = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shotDir) mkdirSync(shotDir, { recursive: true });
const { chromium } = await import("playwright").catch(() => ({}));
if (!chromium) {
  console.log("SKIP: playwright missing");
  process.exit(process.env.CI ? 1 : 3);
}
const AxeBuilder = (await import("@axe-core/playwright")).default;

let failed = 0;
let passed = 0;
const check = (name, ok, detail = "") => {
  ok ? passed++ : failed++;
  if (!ok) console.log(`  FAIL ${name}${detail ? `: ${detail}` : ""}`);
};

const { server, base } = await serveAccess();
const FL = `${base}/access-practice-lab/future-language`;
const COUNCIL = `${FL}/council/c68-heat-action-council?grades=6-8`;
const KEY = "accessPracticeLab:v1:futureLanguage";
const browser = await chromium.launch();

async function open({ width = 1440, reduced = "reduce", init, ...more } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 700 ? 800 : 900 },
    reducedMotion: reduced,
    hasTouch: width < 800,
    serviceWorkers: "block",
    ...more,
  });
  // No 3D on any run: the missions must not need it.
  await ctx.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : real.call(this, type, ...rest);
    };
  });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/Failed to load resource|web-vitals/.test(m.text()) &&
      errors.push(m.text()),
  );
  page.on(
    "request",
    (r) =>
      !r.url().startsWith(base) &&
      !/^(data|blob):/.test(r.url()) &&
      errors.push(`outside request ${r.url()}`),
  );
  return { ctx, page, errors };
}

const store = (page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
const tick = (page, id) => page.locator(`#${id}`).check({ force: true });
const seen = (page, sel) => page.waitForSelector(sel, { timeout: 15000 });

async function inspect(page, label) {
  const m = await page.evaluate(() => {
    const root = document.querySelector(".lp-page");
    const small = [
      ...root.querySelectorAll("button, a, summary, label.lp-choice, input[type=checkbox]"),
    ]
      .filter((el) => el.checkVisibility() && !el.closest("p, label") && el.getClientRects().length)
      .map((el) => [el.textContent.trim().slice(0, 30), el.getBoundingClientRect()])
      .filter(([, r]) => r.height < 43.5 || r.width < 43.5)
      .map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`);
    // Text under another control, or a table wider than the page shows.
    const box = (el) => el.getBoundingClientRect();
    const covered = [...root.querySelectorAll(".lp-lever")]
      .filter((row) => {
        const name = document.createRange();
        name.selectNodeContents(row.querySelector(".lp-lever-name strong"));
        const step = box(row.querySelector(".lp-step"));
        return [...name.getClientRects()].some(
          (r) =>
            r.right > step.left + 1 &&
            r.left < step.right &&
            r.bottom > step.top + 1 &&
            r.top < step.bottom - 1,
        );
      })
      .map((row) => row.className);
    const cut = [...root.querySelectorAll("table")]
      .filter(
        (t) =>
          t.getClientRects().length &&
          (box(t).right > box(root).right + 1 ||
            t.scrollWidth > t.clientWidth + 1 ||
            [...t.querySelectorAll("th, td")].some(
              (c) => c.scrollWidth > c.clientWidth + 1 || box(c).right > box(root).right,
            )),
      )
      .map((t) => t.className);
    return { covered, cut, wide: document.documentElement.scrollWidth - innerWidth, small };
  });
  check(`${label}: no sideways scroll`, m.wide <= 0, `${m.wide}px`);
  check(`${label}: no name under a button`, !m.covered.length, m.covered.join(" | "));
  check(`${label}: no table cut off`, !m.cut.length, m.cut.join(" | "));
  check(`${label}: 44px controls`, !m.small.length, m.small.join(" | "));
  // From the top of the page: mid-scroll, axe reports whatever happens to sit under the sticky header as covered.
  await page.evaluate(() => scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .include(".lp-page")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  check(
    `${label}: axe`,
    !axe.violations.length,
    axe.violations
      .map((v) => `${v.id} ${v.nodes[0].target} ${v.nodes[0].any.map((a) => a.message).join("; ")}`)
      .join(" | "),
  );
  if (shotDir)
    await page.screenshot({
      path: join(shotDir, `${label.replace(/\W+/g, "-")}.png`),
      fullPage: true,
    });
}

async function quick(width, lang) {
  const label = `quick ${width} ${lang}`;
  const { ctx, page, errors } = await open({ width });
  await page.goto(`${FL}?grades=6-8&lang=${lang}`);
  await seen(page, "[data-fl-root]");
  const saved = {
    activeMissionId: "w68-lunar-habitat",
    activeDrafts: { "w68-lunar-habitat": { draft: "Keep me." } },
    evidence: [],
  };
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(saved)]);
  await page.goto(`${FL}/quick?lang=${lang}`);
  await seen(page, "[data-lp-send]");
  await page.waitForTimeout(400);
  const before = await store(page);
  await inspect(page, `${label} build`);
  await page.click("[data-lp-send]");
  check(`${label}: an empty message goes nowhere`, !(await page.$("#lpShortReply")));
  await tick(page, "lp-lever-seats");
  await tick(page, "lp-fact-q-walk");
  await page.click("[data-lp-send]");
  check(`${label}: a fact that does not fit is held`, !(await page.$("#lpShortReply")));
  await tick(page, "lp-fact-q-full");
  await page.click("[data-lp-send]");
  await seen(page, "#lpShortReply");
  const reply = await page.textContent(".lp-reply");
  await inspect(page, `${label} reply`);
  await page.click("[data-lp-again=revise]");
  await tick(page, "lp-lever-shuttle");
  await tick(page, "lp-fact-q-walk");
  await page.click("[data-lp-send]");
  await seen(page, "#lpCompare");
  check(`${label}: a second listener reply`, reply !== (await page.textContent(".lp-reply")));
  await inspect(page, `${label} done`);
  check(`${label}: saved progress is byte-identical`, before === (await store(page)));
  check(`${label}: no errors`, !errors.length, errors.join(" | "));
  await ctx.close();
}

async function buildFirst(
  page,
  plan = [
    ["centers", 4],
    ["rides", 1],
    ["roofs", 3],
    ["trees", 2],
  ],
) {
  await tick(page, "lp-fact-a-calls");
  await page.click(".lp-foot [data-lp-go=plan]");
  for (const [l, n] of plan) for (let i = 0; i < n; i++) await page.click(`#lp-more-${l}`);
}
async function sendFirst(page) {
  await page.click(".lp-foot [data-lp-go=message]");
  await tick(page, "lp-claim-now");
  await tick(page, "lp-reason-r-wait");
  await page.click("[data-lp-send]");
  await seen(page, "#lpReply");
}
async function reviseAndSend(page) {
  await page.click("[data-lp-update]");
  await tick(page, "lp-fact-n-bus");
  await tick(page, "lp-decision-revise");
  await page.click("#lp-less-centers");
  await page.click("#lp-more-rides");
  await tick(page, "lp-why-w-way");
  await tick(page, "lp-claim-reach");
  await tick(page, "lp-reason-r-walk");
}

async function council(width, lang) {
  const label = `council ${width} ${lang}`;
  const { ctx, page, errors } = await open({ width });
  await page.goto(`${COUNCIL}&lang=${lang}`);
  await seen(page, "#lpStage");
  await inspect(page, `${label} hear`);
  await buildFirst(page);
  await inspect(page, `${label} plan`);
  await page.click(".lp-foot [data-lp-go=message]");
  await page
    .locator("details:has(#lpWords)")
    .first()
    .evaluate((d) => (d.open = true));
  await page.fill("#lpWords", "evidence because equity bus priority 30% ".repeat(20));
  await tick(page, "lp-claim-now");
  await tick(page, "lp-reason-r-like");
  await page.click("[data-lp-send]");
  await seen(page, "#lpHeld");
  check(`${label}: stuffing with a weak reason is held`, !(await page.$("#lpReply")));
  await inspect(page, `${label} held`);
  await tick(page, "lp-reason-r-wait");
  await page.click("[data-lp-send]");
  await seen(page, "#lpReply");
  await inspect(page, `${label} reply`);
  await reviseAndSend(page);
  await inspect(page, `${label} update`);
  await page.click("[data-lp-send]");
  await seen(page, "#lpDoc");
  await inspect(page, `${label} brief`);
  const text = () => page.locator(".lp-mission").innerText();
  const was = await text();
  await page.reload();
  await seen(page, "#lpDoc");
  check(`${label}: before and after are the same after a reload`, was === (await text()));
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-lp-export]")]);
  check(`${label}: the learner can save a copy`, /\.txt$/.test(file.suggestedFilename()));
  check(`${label}: no errors`, !errors.length, errors.join(" | "));
  await ctx.close();
}

/** The front door: three grade views, the finder, the Explore fold, Continue, and the way into the quick mission. */
async function landing(width, lang) {
  const label = `landing ${width} ${lang}`;
  const { ctx, page, errors } = await open({ width });
  for (const grades of ["6-8", "K"]) {
    await page.goto(`${FL}?grades=${grades}&lang=${lang}`);
    await seen(page, ".fl-door");
    await page.waitForTimeout(400);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`${label} ${grades}: no sideways scroll`, wide <= 0, `${wide}px`);
    const axe = await new AxeBuilder({ page })
      .include(".fl-page")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    check(
      `${label} ${grades}: axe`,
      !axe.violations.length,
      axe.violations.map((v) => `${v.id} ${v.nodes[0].target}`).join(" | "),
    );
    if (shotDir)
      await page.screenshot({
        path: join(shotDir, `landing-${width}-${lang}-${grades}.png`),
        fullPage: true,
      });
  }
  await page.goto(`${FL}?grades=6-8&lang=${lang}`);
  await seen(page, ".fl-cover-launch");
  const start = await page.locator(".fl-cover-launch").boundingBox();
  check(
    `${label}: Start your mission is on the first screen`,
    start.y + start.height <= page.viewportSize().height,
    JSON.stringify(start),
  );
  for (const [door, item] of [
    ["museums", ".fl-place"],
    ["practice", ".fl-place"],
    ["play", ".fl-place"],
    ["guides", ".fl-row"],
    ["missions", ".fl-mcard"],
  ]) {
    await page.click(`[data-fl-door="${door}"]`);
    await seen(page, item);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`${label} ${door}: no sideways scroll`, over <= 0, `${over}px`);
    const doorAxe = await new AxeBuilder({ page })
      .include("#app")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    check(
      `${label} ${door}: axe`,
      !doorAxe.violations.length,
      doorAxe.violations.map((v) => `${v.id} ${v.nodes[0].target}`).join(" | "),
    );
    await page.goBack();
    await seen(page, ".fl-door");
  }
  const t0 = Date.now();
  await page.click("[data-fl-quick]");
  await seen(page, "[data-lp-send]");
  check(`${label}: the mission is ready within 5 seconds`, Date.now() - t0 < 5000);
  check(`${label}: no errors`, !errors.length, errors.join(" | "));
  await ctx.close();
}

async function keyboardOnly() {
  const { ctx, page, errors } = await open({ width: 1440, reduced: "no-preference" });
  await page.goto(`${FL}/quick`);
  await seen(page, "[data-lp-send]");
  const tabTo = async (sel) => {
    for (let i = 0; i < 80; i++) {
      if (await page.evaluate((s) => document.activeElement?.matches(s), sel)) return true;
      await page.keyboard.press("Tab");
    }
    return false;
  };
  check("keyboard: reaches the choices", await tabTo("input[name$=lever], [id^=lp-lever-]"));
  await page.keyboard.press("Space");
  check("keyboard: reaches the facts", await tabTo("[id^=lp-fact-]"));
  await page.keyboard.press("ArrowDown"); // the second fact fits seats
  check("keyboard: reaches Send", await tabTo("[data-lp-send]"));
  await page.keyboard.press("Enter");
  check(
    "keyboard: the reply arrives and takes focus",
    await seen(page, "#lpShortReply").then(
      () =>
        page.evaluate(() => Boolean(document.activeElement?.closest("#lpShortReply, .lp-short"))),
      () => false,
    ),
  );
  check("keyboard: reaches Keep it", await tabTo("[data-lp-again=defend]"));
  await page.keyboard.press("Enter");
  check("keyboard: reaches a reason", await tabTo("[id^=lp-why-]"));
  await page.keyboard.press("Space");
  check("keyboard: reaches Send again", await tabTo("[data-lp-send]"));
  await page.keyboard.press("Enter");
  check(
    "keyboard: finishes by defending",
    await seen(page, "#lpCompare").then(
      () => true,
      () => false,
    ),
  );
  check("keyboard: no errors", !errors.length, errors.join(" | "));
  await ctx.close();
}

async function micDenied() {
  const { ctx, page } = await open({
    init: () => {
      navigator.mediaDevices.getUserMedia = () =>
        Promise.reject(new DOMException("no", "NotAllowedError"));
    },
  });
  await page.goto(COUNCIL);
  await seen(page, "#lpStage");
  await buildFirst(page);
  await page.click(".lp-foot [data-lp-go=message]");
  await page.locator("[data-lp-support=rehearsal] > summary").click();
  await page.click("[data-lp-record]");
  await page.waitForTimeout(500);
  await tick(page, "lp-claim-now");
  await tick(page, "lp-reason-r-wait");
  await page.click("[data-lp-send]");
  check(
    "mic denied: the mission still goes on",
    await seen(page, "#lpReply").then(
      () => true,
      () => false,
    ),
  );
  await ctx.close();
}

async function savesAndLinks() {
  const old = {
    activeMissionId: "c68-heat-action-council",
    activeDrafts: {
      "c68-heat-action-council": { draft: "Fund cooling centers first.", initialDraft: "Trees." },
    },
    evidence: [
      {
        missionId: "w68-lunar-habitat",
        band: "6-8",
        klu: "Inform",
        transferred: true,
        contentScore: 80,
        languageScore: 75,
      },
    ],
  };
  const { ctx, page } = await open();
  await page.goto(`${FL}?grades=6-8`);
  await seen(page, "[data-fl-root]");
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(old)]);
  await page.goto(COUNCIL);
  await seen(page, "#lpStage");
  check(
    "old save: the earlier writing is still shown",
    (await page.textContent(".lp-legacy")).includes("Fund cooling centers first."),
  );
  await buildFirst(page);
  const now = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
  check(
    "old save: the earlier draft is kept word for word",
    now.activeDrafts["c68-heat-action-council"].before?.draft === "Fund cooling centers first." &&
      now.activeDrafts["c68-heat-action-council"].before?.initialDraft === "Trees.",
  );
  check(
    "old save: other missions' records are untouched",
    now.evidence.some((e) => e.missionId === "w68-lunar-habitat" && e.contentScore === 80),
  );
  for (const tab of ["debrief", "projector", "family"]) {
    await page.goto(`${COUNCIL}&tab=${tab}`);
    check(
      `link: ?tab=${tab} opens`,
      await seen(page, `[data-lp-page=${tab}]`).then(
        () => true,
        () => false,
      ),
    );
    await inspect(page, `page ${tab} 1440`);
    await page.setViewportSize({ width: 390, height: 800 });
    await inspect(page, `page ${tab} 390`);
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  for (const path of ["worlds/w68-lunar-habitat", "council/c68-research-supply-council"]) {
    await page.goto(`${FL}/${path}?grades=6-8`);
    check(
      `link: ${path} still opens its mission`,
      await seen(page, ".fl-page.is-mission").then(
        () => true,
        () => false,
      ),
    );
  }
  await ctx.close();
}

// A cold reload with no connection. The worker installs online, then the 90-second mission is reloaded offline: it
// must boot from the worker's cache alone (the entry imports /assets/tts/*.js, which sync-access-shell keeps) and
// still take a message.
async function offlineReload() {
  const { ctx, page } = await open({ serviceWorkers: "allow" });
  // Driven browsers skip the worker unless the URL says ?sw=1 (registerOffline in src/main.js).
  await page.goto(`${FL}/quick?grades=6-8&sw=1`);
  await seen(page, "[data-lp-send]");
  await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 20000 });
  // The worker saves the critical set on install and the rest of the lab in the background, then writes a done marker.
  for (
    let i = 0;
    i < 240 &&
    !(await page.evaluate(async () => !!(await caches.match("/access-practice-lab/__warm-done"))));
    i++
  )
    await page.waitForTimeout(500);
  await ctx.setOffline(true);
  // Only uncaught errors from here on. Failed requests are fine (telemetry, fonts, the Luma handoff all need the network),
  // but a module the lab needs that is missing from the cache throws "Failed to fetch dynamically imported module".
  const uncaught = [];
  page.on("pageerror", (e) => uncaught.push(e.message));
  await page.reload();
  check(
    "offline reload: the mission renders from the cache",
    await seen(page, "[data-lp-send]").then(
      () => true,
      () => false,
    ),
  );
  await tick(page, "lp-lever-seats");
  await tick(page, "lp-fact-q-full");
  await page.click("[data-lp-send]");
  check(
    "offline reload: a message is sent and answered",
    await seen(page, "#lpShortReply").then(
      () => true,
      () => false,
    ),
  );
  // Let the lazy modules (my-level-strip and its /shared/activity-tools imports) settle before counting.
  await page.waitForTimeout(1500);
  check("offline reload: no uncaught page errors", !uncaught.length, uncaught.join(" | "));
  await ctx.close();
}

// Losing the connection in the middle of the mission.
async function offline() {
  const { ctx, page } = await open();
  await page.goto(COUNCIL);
  await seen(page, "#lpStage");
  await ctx.setOffline(true);
  await buildFirst(page);
  await sendFirst(page);
  await reviseAndSend(page);
  await page.click("[data-lp-send]");
  check(
    "offline: the whole mission can be finished",
    await seen(page, "#lpDoc").then(
      () => true,
      () => false,
    ),
  );
  await ctx.setOffline(false);
  await page.reload();
  check(
    "offline: the work is there when the connection returns",
    await seen(page, "#lpDoc").then(
      () => true,
      () => false,
    ),
  );
  await ctx.close();
}

const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const run = (name, fn) =>
  !ONLY || name.includes(ONLY)
    ? fn().catch((e) => check(name, false, e.message.split("\n").slice(0, 3).join(" ")))
    : null;
try {
  for (const lang of ["en", "es"])
    for (const width of [320, 390, 768, 1440]) {
      await run(`landing ${width} ${lang}`, () => landing(width, lang));
      await run(`quick ${width} ${lang}`, () => quick(width, lang));
      await run(`council ${width} ${lang}`, () => council(width, lang));
    }
  await run("keyboard", keyboardOnly);
  await run("mic", micDenied);
  await run("saves", savesAndLinks);
  await run("offline", offline);
  await run("offline reload", offlineReload);
} finally {
  await browser.close();
  server.close();
}
console.log(
  `future-language-loop-e2e: ${failed ? "FAIL" : "PASS"} (${passed} ok, ${failed} failed)`,
);
process.exit(failed ? 1 : 0);
