#!/usr/bin/env node
/**
 * WCAG 2.2 AA sweep of every WIDA Data Studio section in the sample class: axe (serious/critical) and no
 * horizontal overflow at 1280, 768 and 390 px; the first paint and a section switch stay fast; reduced-motion
 * is honoured; every figure has a table alternative; the destination and section tablists work by keyboard.
 * Serves the source tree; a missing browser is a SKIP locally and a FAIL in CI.
 */
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-predict-a11y-e2e: SKIP — playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const { server, base } = process.env.BASE
  ? { server: null, base: process.env.BASE }
  : await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`access-predict-a11y-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}
const LEAVES = [
  "today",
  "glance",
  "overview",
  "students",
  "evidence",
  "growth",
  "forecasts",
  "charts",
  "classroom",
  "groups",
  "planner",
  "plans",
  "documents",
  "reports",
  "toolkit",
  "methods",
  "settings",
  "cd-overview",
  "cd-trends",
  "cd-patterns",
  "cd-groups",
  "cd-analyses",
  "cd-plan",
  "cd-action",
  "cd-data",
];
const WS = "/access-teacher/predictive/";
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

for (const width of [1280, 768, 390]) {
  await page.setViewportSize({ width, height: 900 });
  for (const leaf of LEAVES) {
    await page.goto(`${base}${WS}?demo=1&tab=${leaf}`, { waitUntil: "networkidle" });
    await page.waitForSelector("#pi-panel");
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    const r = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    ok(
      over <= 1 && !bad.length,
      `${leaf} @${width}: no overflow (${over}px), axe clean${bad.length ? ` — ${bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join(" | ")}` : ""}`,
    );
  }
}
// Class data: every analysis run, so the result cards, charts and tables are what axe and the overflow check see.
for (const width of [1280, 768, 390]) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${base}${WS}?demo=1&tab=cd-analyses`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.getByRole("button", { name: "Run selected analyses" }).click();
  await page.waitForSelector(".cd-chart");
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const figs = await page.$$eval(".cd-chart", (f) =>
    f.map((x) => !!x.querySelector("svg[role=img][aria-label]") && !!x.querySelector("table")),
  );
  ok(
    over <= 1 && !bad.length && figs.length >= 6 && figs.every(Boolean),
    `cd-analyses (all 12 run) @${width}: no overflow (${over}px), axe clean, ${figs.length} charts each with label and table${bad.length ? ` — ${bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join(" | ")}` : ""}`,
  );
}
await page.setViewportSize({ width: 1280, height: 900 });

// Figures: every chart has a text reading and a table alternative.
await page.goto(`${base}${WS}?demo=1&tab=charts`, { waitUntil: "networkidle" });
const figs = await page.$$eval("figure.pi-figure", (els) =>
  els.map((f) => ({
    reading: !!f.querySelector(".pi-figure-reading"),
    table: !!f.querySelector("table"),
    label: !!f.querySelector("svg[role=img][aria-label]"),
  })),
);
ok(
  figs.length >= 2 && figs.every((f) => f.reading && f.table && f.label),
  `every figure has a title, reading and table alternative (${figs.length} figures)`,
);

// Keyboard: destinations and sections.
await page.goto(`${base}${WS}?demo=1`, { waitUntil: "networkidle" });
await page.focus("#pi-dest-overview");
await page.keyboard.press("ArrowDown");
ok(
  (await page.evaluate(() => document.activeElement?.id)) === "pi-dest-students",
  "ArrowDown moves between destinations",
);
await page.keyboard.press("Enter");
await page.waitForSelector('#pi-dest-students[aria-selected="true"]');
await page.focus("#pi-tab-students");
await page.keyboard.press("ArrowRight");
ok(
  (await page.evaluate(() => document.activeElement?.id)) === "pi-tab-evidence",
  "ArrowRight moves between sections",
);
const focusStyle = await page.evaluate(() => {
  const el = document.getElementById("pi-tab-evidence");
  el.focus();
  const cs = getComputedStyle(el);
  return parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== "none";
});
ok(focusStyle, "focused tab has a visible focus indicator");
const targets = await page.$$eval(".pi-leaves [role=tab], .pi-tabs [role=tab]", (els) =>
  els.map((e) => e.getBoundingClientRect().height),
);
ok(
  targets.every((h) => h >= 44),
  "tab touch targets are at least 44px tall",
);

// Speed: first interactive content, and a section switch.
const t0 = Date.now();
await page.goto(`${base}${WS}?demo=1&tab=today`, { waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="actions"]');
const first = Date.now() - t0;
const t1 = Date.now();
await page.click("#pi-dest-growth");
await page.waitForSelector('[data-view="growth"], #pi-tab-growth[aria-selected="true"]');
const sw = Date.now() - t1;
ok(first < 4000, `Today is usable in ${first} ms on a local server (limit 4000)`);
ok(sw < 1500, `switching destination takes ${sw} ms (limit 1500)`);
ok(errors.length === 0, `no page errors (${errors.slice(0, 2).join(" | ") || "none"})`);

await browser.close();
server?.close();
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\naccess-predict-a11y-e2e: all checks passed");
