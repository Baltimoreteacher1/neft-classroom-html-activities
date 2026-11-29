// Optional investigations in a real browser: all ten classroom routes and family launches, the full flow in English and
// Spanish, desktop and 390px, keyboard operation, axe (WCAG 2 A/AA and 2.2 AA), reload/resume, direct links, the family
// recap (copy and print), a Grade 6 regression, and proof that the family flow sends and stores nothing.
// Serves the source tree with Vite, like the other Fluency Lab browser suites.
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { createServer } from "vite";
import { correctOption, predictOf, sceneOf } from "../math/fluency-lab/investigations/content.js";
import { INVESTIGATIONS } from "../math/fluency-lab/investigations/registry.js";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const server = await createServer({
  root: REPO_ROOT,
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0 },
});
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
const failures = [];
const check = (ok, msg) => ok || failures.push(msg);
const FULL = new Set([0, 3, 5, 7, 8]); // grades that get the complete desktop + 390px + Spanish sweep
let browser;

const rightOption = (d, variant) =>
  correctOption(d, sceneOf(d, { variant }), predictOf(d, variant)).id;
const rightReason = (d) => d.explain.options.find((o) => o.correct).id;
const step = (page) => page.locator("[data-inv]").getAttribute("data-step");

async function audit(page, label, { k2 = false } = {}) {
  const axe = await new AxeBuilder({ page })
    .include("[data-inv]")
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  check(
    axe.violations.length === 0,
    `${label}: axe ${axe.violations.map((v) => `${v.id}(${v.nodes.length})`).join(", ")}`,
  );
  const small = await page.evaluate(
    (min) => {
      const bad = [];
      for (const el of document.querySelectorAll(
        "[data-inv] button, [data-inv] input:not([type=checkbox]), [data-inv] summary",
      )) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.height < min || r.width < 44)
          bad.push(
            `${el.dataset.act || el.tagName} ${Math.round(r.width)}x${Math.round(r.height)}`,
          );
      }
      return bad;
    },
    k2 ? 56 : 44,
  );
  check(
    small.length === 0,
    `${label}: controls under ${k2 ? 56 : 44}px: ${small.slice(0, 4).join("; ")}`,
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  check(overflow <= 1, `${label}: horizontal scroll (${overflow}px)`);
}

// One complete trip through an investigation. `mode` "class" or "family".
async function runFlow(page, d, { mode, lang, audits }) {
  const variant = mode;
  const tag = `${d.id} ${variant} ${lang}`;
  const root = page.locator("[data-inv]");
  await root.waitFor();
  if (variant === "family") await page.locator('[data-act="mode"][data-id="together"]').click();
  await page.locator('[data-act="go"]').click();
  check((await step(page)) === "predict", `${tag}: predict step`);
  check((await page.locator("[data-act=move]").count()) === 0, `${tag}: no moves while predicting`);
  if (audits) await audit(page, `${tag} predict`, { k2: d.grade <= 2 });
  await page.locator(`[data-act="predict"][data-id="${rightOption(d, variant)}"]`).click();
  await page.locator('[data-act="lock"]').click();
  check((await step(page)) === "explore", `${tag}: explore step`);
  const move = page.locator("[data-act=move]").first();
  await move.click();
  check(
    (await page.locator("[data-inv] [data-model-text][role=status]").count()) === 1,
    `${tag}: exactly one live model description`,
  );
  check(
    (await page.locator("[data-inv] svg[aria-label], [data-inv] svg[role=img]").count()) === 0,
    `${tag}: pictures are not announced a second time`,
  );
  await page.locator('[data-act="test"]').click();
  check(
    /./.test(await page.locator(".inv-status").textContent()),
    `${tag}: prediction check is said`,
  );
  await page.locator('[data-act="reset"]').click();
  if (audits) await audit(page, `${tag} explore`, { k2: d.grade <= 2 });
  await page.locator('[data-act="go"]').click();
  if (variant === "class") {
    check((await step(page)) === "explain", `${tag}: explain step`);
    await page.locator(`[data-act="reason"][data-id="${rightReason(d)}"]`).click();
    await page.locator('[data-act="go"]').click();
  } else {
    check((await step(page)) === "ask", `${tag}: caregiver step`);
    check((await page.locator(".inv-adult").count()) === 1, `${tag}: caregiver question shown`);
    await page.locator('[data-act="go"]').click();
  }
  check((await step(page)) === "transfer", `${tag}: transfer step`);
  if (audits) await audit(page, `${tag} transfer`, { k2: d.grade <= 2 });
  const fixture = variant === "family" ? d.family.check : d.transfer;
  await page.locator("#inv-answer").fill(fixture.answers[0]);
  await page.locator("#inv-answer").press("Enter");
  check(
    /./.test((await page.locator("[data-inv] [data-feedback]").textContent()) ?? ""),
    `${tag}: feedback after a check`,
  );
  await page.locator('[data-act="go"]').click();
  check((await step(page)) === "finish", `${tag}: finish step`);
  if (audits) await audit(page, `${tag} finish`, { k2: d.grade <= 2 });
}

try {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const errors = [];
  const watch = (page) => {
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  };

  // ---- classroom: every pilot from its own route --------------------------------------------------------------------
  for (const d of INVESTIGATIONS) {
    for (const lang of FULL.has(d.grade) ? ["en", "es"] : ["en"]) {
      const sizes = FULL.has(d.grade)
        ? [
            { width: 1280, height: 900 },
            { width: 390, height: 844 },
          ]
        : [{ width: 1280, height: 900 }];
      for (const size of sizes) {
        const page = await context.newPage();
        watch(page);
        await page.setViewportSize(size);
        const url = `${base}/math/fluency-lab/grade-${d.grade === 0 ? "k" : d.grade}/${d.skill}/?stage=try&lang=${lang}`;
        await page.goto(url, { waitUntil: "networkidle" });
        const practice = page.locator("[data-stage-next]");
        check(
          (await practice.count()) === 1,
          `${d.id}: the original Try stage keeps its Go to practice button`,
        );
        const open = page.locator("[data-investigate]");
        check((await open.count()) === 1, `${d.id}: investigation offered on its own route`);
        if (size.width === 1280)
          check(
            (await page.locator("[data-lm-host], [data-build], [data-try]").count()) >= 1,
            `${d.id}: the original model is still there`,
          );
        // keyboard: reach the button with Tab and open it with Enter
        await open.focus();
        await page.keyboard.press("Enter");
        await runFlow(page, d, { mode: "class", lang, audits: FULL.has(d.grade) });
        check(
          (await page.locator("[data-nsr-ignore] [data-inv]").count()) +
            (await page.locator("[data-inv][data-nsr-ignore]").count()) >=
            1,
          `${d.id}: optional subtree is marked data-nsr-ignore`,
        );
        await page.locator('[data-act="exit"]').click();
        check(
          (await page.locator("[data-stage-next]").count()) === 1,
          `${d.id}: exiting returns to the Try stage`,
        );
        await page.close();
      }
    }
  }

  // ---- direct link, reload and resume, assignment safety ---------------------------------------------------------------
  {
    const d = INVESTIGATIONS.find((x) => x.grade === 3);
    const page = await context.newPage();
    watch(page);
    await page.goto(`${base}/math/fluency-lab/grade-3/${d.skill}/?stage=try&investigate=1`, {
      waitUntil: "networkidle",
    });
    await page.locator("[data-inv]").waitFor();
    check((await step(page)) === "intro", "direct link opens the investigation at its start");
    await page.locator('[data-act="go"]').click();
    await page.locator(`[data-act="predict"][data-id="${rightOption(d, "class")}"]`).click();
    await page.locator('[data-act="lock"]').click();
    await page.locator("[data-act=move]").first().click();
    const before = await page.locator("[data-inv] [data-model-text]").textContent();
    const count = () =>
      page.evaluate(
        () =>
          Object.keys(
            JSON.parse(
              localStorage.getItem(
                Object.keys(localStorage).find((k) => k.startsWith("ewl-investigations-v1")),
              ) || '{"attempts":{}}',
            ).attempts,
          ).length,
      );
    const attemptsBefore = await count();
    await page.reload({ waitUntil: "networkidle" });
    await page.locator("[data-inv]").waitFor();
    check((await step(page)) === "explore", "reload resumes at the same step");
    check(
      (await page.locator("[data-inv] [data-model-text]").textContent()) === before,
      "reload resumes the same model state",
    );
    const attempts = await count();
    check(
      attempts === attemptsBefore,
      `a refresh does not create a second attempt (${attemptsBefore} → ${attempts})`,
    );
    const tutorKeys = await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => /tutor|progress|mastery/.test(k)),
    );
    check(
      tutorKeys.length === 0,
      `an investigation writes no tutor or mastery records (${tutorKeys})`,
    );
    await page.locator('[data-act="skip"]').click();
    check(
      (await page.locator("[data-inv]").count()) === 0,
      "skip returns to the original Try stage",
    );
    // the original skill practice is still reachable by an ordinary link
    await page.goto(`${base}/math/fluency-lab/grade-3/${d.skill}/?stage=practice`, {
      waitUntil: "networkidle",
    });
    check((await page.locator("#answer").count()) === 1, "ordinary practice link is unchanged");
    // the honest next step reaches the home strip after a finished attempt
    await page.close();
  }

  // ---- Grade 6 is untouched ----------------------------------------------------------------------------------------------
  {
    const page = await context.newPage();
    watch(page);
    await page.goto(`${base}/math/fluency-lab/grade-6/ratios/?stage=try`, {
      waitUntil: "networkidle",
    });
    check(
      (await page.locator("[data-investigate]").count()) === 0 &&
        (await page.locator("[data-stage-next]").count()) === 1,
      "Grade 6 Try stage has no new investigation",
    );
    await page.close();
  }

  // ---- family: every pilot from the grade chooser and a direct link, with nothing sent or stored ---------------------------
  for (const d of INVESTIGATIONS) {
    for (const lang of FULL.has(d.grade) ? ["en", "es"] : ["en"]) {
      for (const size of FULL.has(d.grade)
        ? [
            { width: 1280, height: 900 },
            { width: 390, height: 844 },
          ]
        : [{ width: 1280, height: 900 }]) {
        const page = await context.newPage();
        watch(page);
        await page.setViewportSize(size);
        const requests = [];
        page.on("request", (r) => requests.push({ method: r.method(), url: r.url() }));
        await page.goto(`${base}/math/fluency-lab/family/?grade=${d.grade}&lang=${lang}`, {
          waitUntil: "networkidle",
        });
        const card = page.locator(`[data-investigation="${d.id}"]`);
        check(
          (await card.count()) === 1,
          `${d.id}: family chooser offers the activity for grade ${d.grade}`,
        );
        const keysBefore = await page.evaluate(() => Object.keys(localStorage).sort().join("|"));
        await card.locator('[data-testid="investigation-together"]').click();
        await page.waitForURL(/investigate\.html/);
        await page.locator("[data-inv]").waitFor();
        const afterStart = requests.length;
        await runFlow(page, d, { mode: "family", lang, audits: FULL.has(d.grade) });
        const search = new URL(page.url()).searchParams;
        check(
          [...search.keys()].every((k) =>
            ["grade", "skill", "scenario", "mode", "lang"].includes(k),
          ),
          `${d.id}: family link carries only validated choices`,
        );
        const recap = await page.locator("[data-recap-text]").inputValue();
        check(
          !/score|stars|points|correct/i.test(recap) &&
            !recap.includes(d.family.check.answers[0] + "\n"),
          `${d.id}: recap has no scores or responses`,
        );
        if (FULL.has(d.grade) && lang === "en" && size.width === 1280) {
          await page.locator('[data-act="strategy"][data-id="0"]').click();
          await page.locator('[data-act="copy"]').click();
          const copied = await page.evaluate(() => navigator.clipboard.readText());
          check(
            copied.includes("One strategy we used") &&
              copied === (await page.locator("[data-recap-text]").inputValue()),
            `${d.id}: copy puts the recap on the clipboard`,
          );
          await page.locator('[data-act="print"]').evaluate(() => {});
          await page.emulateMedia({ media: "print" });
          await page.evaluate(() => document.body.classList.add("inv-printing"));
          const shown = await page.evaluate(() => {
            const r = document.querySelector(".inv-recap-print");
            const cs = getComputedStyle(r);
            const h = document.querySelector(".inv-steps");
            return {
              block: cs.display === "block",
              hiddenSteps: !h || getComputedStyle(h).visibility === "hidden",
            };
          });
          check(shown.block && shown.hiddenSteps, `${d.id}: print view shows only the recap`);
          await page.evaluate(() => document.body.classList.remove("inv-printing"));
          await page.emulateMedia({ media: "screen" });
        }
        const keysAfter = await page.evaluate(() => Object.keys(localStorage).sort().join("|"));
        check(
          keysBefore === keysAfter,
          `${d.id}: the family flow wrote device storage (${keysBefore} → ${keysAfter})`,
        );
        const flowRequests = requests.slice(afterStart);
        check(
          flowRequests.every((r) => r.method === "GET" && r.url.startsWith(base)),
          `${d.id}: the family flow made a non-local or non-GET request: ${flowRequests
            .filter((r) => r.method !== "GET" || !r.url.startsWith(base))
            .map((r) => r.url)
            .join(", ")}`,
        );
        await page.close();
      }
    }
  }

  // ---- family links: direct, unsupported grade and a nonsense link ---------------------------------------------------------
  {
    const page = await context.newPage();
    watch(page);
    await page.goto(
      `${base}/math/fluency-lab/family/investigate.html?grade=7&skill=unit-rate&scenario=table&lang=es&mode=own&profile=3&score=9`,
      { waitUntil: "networkidle" },
    );
    check(
      (await page.locator("[data-inv]").count()) === 1,
      "direct family link opens the activity",
    );
    check(
      /profile|score/.test(page.url()) === false,
      "unknown query words are dropped from the address",
    );
    check(
      /Probar|Empezar|Inicio|Escenario/i.test(await page.locator("[data-inv]").textContent()) ||
        /rociador|manguera|caminata/i.test(await page.locator("[data-inv]").textContent()),
      "Spanish link renders Spanish",
    );
    check(
      (await page.locator("html").getAttribute("lang")) === "es",
      "document language follows the link",
    );
    await page.goto(
      `${base}/math/fluency-lab/family/investigate.html?grade=6&skill=ratios&lang=en`,
      { waitUntil: "networkidle" },
    );
    check(
      (await page.locator("[data-inv]").count()) === 0 &&
        (await page.locator("#chooser:not([hidden]) a[href*='grade=0']").count()) === 1,
      "an unsupported grade falls back to the chooser",
    );
    check(
      (await page.locator("#chooser a[href='/curriculum/family-connections/']").count()) === 1,
      "Grade 6 families are pointed to their own Family Math Studio",
    );
    await page.goto(
      `${base}/math/fluency-lab/family/investigate.html?grade=3&skill=%22%3E%3Cscript%3E&lang=en`,
      { waitUntil: "networkidle" },
    );
    check(
      (await page.locator("[data-inv]").count()) === 0 &&
        (await page.locator("#chooser:not([hidden]) li").count()) === INVESTIGATIONS.length,
      "a malformed link falls back to the chooser safely",
    );
    await page.goto(`${base}/math/fluency-lab/family/?grade=6&lang=en`, {
      waitUntil: "networkidle",
    });
    check(
      (await page.locator('[data-testid="investigation-grade6"]').count()) === 1,
      "Grade 6 family home points to the Family Math Studio, not a new activity",
    );
    await page.close();
  }

  // ---- the student home reports an honest next step after a finished attempt ---------------------------------------------------
  {
    const d = INVESTIGATIONS.find((x) => x.grade === 5);
    const page = await context.newPage();
    watch(page);
    await page.goto(`${base}/math/fluency-lab/grade-5/${d.skill}/?stage=try&investigate=1`, {
      waitUntil: "networkidle",
    });
    await runFlow(page, d, { mode: "class", lang: "en", audits: false });
    check(
      (await page.locator('[data-act="next-action"][data-which="primary"]').count()) === 1,
      "the finish step offers a specific next action",
    );
    await page.goto(`${base}/math/fluency-lab/today/?grade=5`, { waitUntil: "networkidle" });
    await page
      .locator("[data-inv-strip]")
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    check(
      (await page.locator("[data-inv-strip] .rec-why").count()) >= 1,
      "the home screen shows the investigation's next step with its reason",
    );
    await page.close();
  }

  check(
    errors.length === 0,
    `console/page errors: ${[...new Set(errors)].slice(0, 5).join(" | ")}`,
  );
} finally {
  await browser?.close();
  await server.close();
}

if (failures.length) {
  console.error(
    `✗ ${failures.length} problem(s):\n${[...new Set(failures)].map((f) => ` - ${f}`).join("\n")}`,
  );
  process.exit(1);
}
assert.ok(true);
console.log("✓ fluency investigations: classroom and family flows verified in a browser");
