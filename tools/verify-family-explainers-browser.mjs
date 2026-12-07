#!/usr/bin/env node
// Family explainers driven in Chromium the way a family drives them, on both sites' pages:
// eduwonderlab.com /curriculum/family-connections/explainers/ and thelanguagepage.com
// /access-guide/families/language-at-home/ (served here from lp/). Phone width first, keyboard path, Spanish,
// wrong answer → hint → revise → right → new problem, reduced motion, no request off the origin, axe.
// A missing browser is a SKIP (exit 3 locally, 1 in CI), never a pass.
//   node tools/verify-family-explainers-browser.mjs
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};
function serve() {
  const locate = (p) => {
    for (const f of [join(ROOT, p), join(ROOT, p, "index.html")])
      if (existsSync(f) && statSync(f).isFile()) return f;
    return null;
  };
  const server = http.createServer((req, res) => {
    const file = locate(decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file) return res.writeHead(404).end();
    res.writeHead(200, {
      "content-type": TYPES[extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    createReadStream(file).pipe(res);
  });
  return new Promise((r) =>
    server.listen(0, "127.0.0.1", () =>
      r({ server, base: `http://127.0.0.1:${server.address().port}` }),
    ),
  );
}
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ ok: Boolean(ok) });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
async function axe(page, label) {
  const AxeBuilder = (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include("[data-fx-root]")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe ${label}: 0 serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}:${v.nodes[0]?.target}`).join(", "),
  );
}
const press = async (page, sel) => {
  await page.focus(sel);
  await page.keyboard.press("Enter");
};

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {}
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.log(`SKIP verify-family-explainers-browser: no browser (${e.message.split("\n")[0]})`);
  process.exit(process.env.CI ? 1 : 3);
}
const { server, base } = await serve();
const errors = [];
const offOrigin = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  ctx.on("request", (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith("data:")) offOrigin.push(r.url());
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));

  // eduwonderlab.com math explainers
  await page.goto(`${base}/curriculum/family-connections/explainers/`, {
    waitUntil: "networkidle",
  });
  check(
    "five math explainers are step players",
    (await page.locator(".fx-explainer.is-player").count()) === 5,
  );
  check(
    "only one step shows at a time",
    (await page.locator("#ratio-table .fx-step:not([hidden])").count()) === 1,
  );
  check(
    "optional framing is on the page",
    /not homework/.test(await page.locator(".fx-optional").first().textContent()),
  );
  check(
    "390px: no horizontal scroll",
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  );
  // ratio: step 2 scale, step 4 missing value, keyboard only
  await press(page, '#ratio-table [data-fx-go="1"]');
  await press(page, '#ratio-table [data-k="3"]');
  check(
    "× 3 adds the row 6 : 9",
    /6\s*9/.test(
      (await page.locator("#ratio-table tbody").first().textContent()).replace(/\s+/g, " "),
    ),
  );
  await press(page, '#ratio-table [data-fx-go="1"]');
  await press(page, '#ratio-table [data-op="add"]');
  check(
    "adding 2 to both says not the same recipe",
    (await page.locator("#ratio-table .is-diff").count()) === 1,
  );
  await press(page, '#ratio-table [data-fx-go="1"]');
  const step = page.locator("#ratio-table .fx-step:not([hidden])");
  const given = await step.locator(".fx-table tr:nth-child(2) td:first-child").textContent();
  const a = Number(await step.locator(".fx-table tr:nth-child(1) td:first-child").textContent());
  const b = Number(await step.locator(".fx-table tr:nth-child(1) td:nth-child(2)").textContent());
  const answer = (Number(given) / a) * b;
  await step.locator("[data-fx-input]").fill(String(answer + 1));
  await press(page, "#ratio-table [data-fx-check]");
  const miss = await step.locator(".fx-feedback").textContent();
  check(
    "wrong answer → too big + hint, answer not shown",
    /too big/.test(miss) && /Hint/.test(miss) && !miss.includes(String(answer)),
    miss,
  );
  await step.locator("[data-fx-input]").fill(String(answer));
  await page.keyboard.press("Enter");
  check(
    "revised answer → right",
    /that works/.test(await step.locator(".fx-feedback").textContent()),
  );
  await press(page, "#ratio-table [data-fx-new]");
  check(
    "new problem clears the answer",
    (await step.locator("[data-fx-input]").inputValue()) === "",
  );

  // balance moves
  await press(page, '#balance [data-fx-go="1"]');
  await press(page, '#balance [data-move="1"]');
  check(
    "taking blocks from one side tips the scale",
    /≠/.test(await page.locator("#balance [data-eq]").textContent()),
  );
  await press(page, '#balance [data-move="0"]');
  check(
    "same move on both sides keeps it level and solves x = 5",
    /x\s*=\s*5/.test(
      await page
        .locator("#balance [data-eq]")
        .textContent()
        .catch(() => ""),
    ) || /x = 5/.test(await page.locator("#balance .fx-step:not([hidden])").textContent()),
  );

  // regrouping walk
  await press(page, '#regrouping [data-fx-go="1"]');
  for (let i = 0; i < 3 && (await page.locator("#regrouping [data-next-col]").count()); i++)
    await press(page, "#regrouping [data-next-col]");
  check(
    "regroup walk ends at 47 + 28 = 75",
    /47 \+ 28 = 75/.test(await page.locator("#regrouping .fx-step:not([hidden])").textContent()),
  );

  // fraction split
  await press(page, '#equivalent-fractions [data-fx-go="1"]');
  await press(page, '#equivalent-fractions [data-split="3"]');
  check(
    "cut into 3: 1/2 = 3/6 and 3 shaded pieces",
    /1\/2 = 3\/6/.test(await page.locator("#equivalent-fractions .fx-big").first().textContent()) &&
      (await page.locator("#equivalent-fractions .fx-shade").count()) === 3,
  );

  // Spanish
  await press(page, '[data-fx-setlang="es"]');
  const enVisible = await page.locator("#ratio-table h2 .fx-en").isVisible();
  const esVisible = await page.locator("#ratio-table h2 .fx-es").isVisible();
  check("Español hides English (out of the a11y tree) and shows Spanish", !enVisible && esVisible);
  await page.reload({ waitUntil: "networkidle" });
  check(
    "language choice remembered on this phone",
    await page.locator("#ratio-table h2 .fx-es").isVisible(),
  );
  await axe(page, "eduwonderlab ES");
  const small = await page.$$eval(".fx-root button:not([disabled]), .fx-toc a", (els) =>
    els
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.height < 43.5 || r.width < 43.5);
      })
      .map((e) => e.textContent.trim().slice(0, 24)),
  );
  check("targets at least 44px", small.length === 0, small.join(" | "));
  const ring = await page.evaluate(() => {
    const b = document.querySelector("#ratio-table [data-fx-go='1']");
    b.focus();
    return getComputedStyle(b).outlineWidth;
  });
  check("visible 3px focus ring", ring === "3px", ring);

  // thelanguagepage.com language explainers
  await press(page, '[data-fx-setlang="en"]');
  await page.goto(`${base}/lp/access-guide/families/language-at-home/`, {
    waitUntil: "networkidle",
  });
  check(
    "two language explainers are step players",
    (await page.locator(".fx-explainer.is-player").count()) === 2,
  );
  await press(page, '#home-language [data-fx-go="1"]');
  await press(page, '#home-language [data-fx-go="1"]');
  await press(page, '#home-language [data-opt="meal"]');
  check(
    "picking dinner shows a three-step routine",
    (await page.locator("#home-language .fx-card li").count()) === 3,
  );
  await press(page, "#home-language [data-save]");
  await page.reload({ waitUntil: "networkidle" });
  await press(page, '#home-language [data-fx-go="1"]');
  await press(page, '#home-language [data-fx-go="1"]');
  check(
    "saved routine comes back after reload",
    (await page.locator('#home-language [data-opt="meal"][aria-pressed="true"]').count()) === 1,
  );
  await press(page, '#four-skills [data-fx-go="1"]');
  await press(page, '#four-skills [data-skill="reading"]');
  check(
    "tap a skill: it says how it helps the next",
    /helps writing/.test(await page.locator("#four-skills [data-gives]").textContent()),
  );
  await press(page, '#four-skills [data-fx-go="1"]');
  await press(page, '#four-skills [data-pick="writing"]');
  check(
    "skill sort: wrong pick → hint",
    /Hint/.test(
      await page.locator("#four-skills .fx-step:not([hidden]) .fx-feedback").textContent(),
    ),
  );
  await press(page, '#four-skills [data-pick="speaking"]');
  check(
    "skill sort: right pick → next activity",
    /Activity 2 of 4/.test(await page.locator("#four-skills .fx-step:not([hidden])").textContent()),
  );
  check(
    "390px: no horizontal scroll (LP)",
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  );
  await axe(page, "thelanguagepage EN");

  // reduced motion
  const rm = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const p2 = await rm.newPage();
  await p2.goto(`${base}/curriculum/family-connections/explainers/`, { waitUntil: "networkidle" });
  await press(p2, '#balance [data-fx-go="1"]');
  const tr = await p2.evaluate(
    () => getComputedStyle(document.querySelector("#balance .fx-scale g")).transitionDuration,
  );
  check("reduced motion: the scale does not animate", tr === "0s", tr);
  await rm.close();

  check("no request leaves the origin", offOrigin.length === 0, offOrigin.join(" "));
  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(
  `${failed ? "FAIL" : "PASS"} verify-family-explainers-browser: ${results.length - failed}/${results.length}`,
);
process.exit(failed ? 1 : 0);
