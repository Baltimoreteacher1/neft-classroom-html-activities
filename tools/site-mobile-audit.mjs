import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const base = process.env.MOBILE_AUDIT_BASE || "http://127.0.0.1:4181";
const routes = [
  "/",
  "/curriculum/",
  "/curriculum/units/",
  "/curriculum/lesson-materials/",
  "/curriculum/activities/",
  "/curriculum/map/",
  "/math/",
  "/esol/",
  "/esol-reading-writing/",
  "/wida-access/",
  "/teacher-tools/",
  "/activity-studio/",
  "/teacher-data-dashboard/",
  "/access-practice-lab/",
  "/directory/",
  "/math/games/",
  "/lessons/3-2/",
  "/lessons/3-2/worksheet.html",
  "/lessons/3-2/homework.html",
  "/lessons/3-2/notes.html",
  "/lessons/3-2/family/",
  "/lessons/6-5/",
  "/math/fluency-lab/",
  "/math/fluency-lab/lab.html",
  "/math/fluency-lab/family/",
  "/math/fluency-lab/arcade/",
  "/math/fluency-lab/manipulatives/",
  "/math/fluency-lab/ratio-studio/",
  "/number-system/",
  "/ratios-proportions/",
  "/expressions-equations/",
  "/statistics-data/",
];
if (process.env.MOBILE_AUDIT_LP === "1") {
  const front = JSON.parse(readFileSync(new URL("../lp/routes.json", import.meta.url), "utf8"));
  routes.splice(
    0,
    routes.length,
    ...front.routes
      .filter((r) => !r.noindex && !/\/(?:admin|classroom|teacher|account)(?:\/|$)/i.test(r.path))
      .map((r) => r.path),
  );
}
if (process.env.MOBILE_AUDIT_HUBS === "1") {
  const excluded = new Set([
    "lp",
    "personal",
    "assets",
    "tools",
    "bcpss-teachers",
    "teacher-data-dashboard",
    "evidence",
    "reveal-evidence-studio",
    "neft-data-studio",
    "forecast-engine",
    "access-teacher",
    "shai-school",
    "focus-school",
  ]);
  const files = execFileSync("git", ["ls-files", "*/index.html"], { encoding: "utf8" }).split("\n");
  for (const file of files) {
    const parts = file.split("/");
    if (parts.length === 2 && !excluded.has(parts[0])) {
      const route = "/" + parts[0] + "/";
      if (!routes.includes(route)) routes.push(route);
    }
  }
}
const widths = (process.env.MOBILE_AUDIT_WIDTHS || "320,390,820,1440").split(",").map(Number);
const browser = await chromium.launch({ headless: true });
const findings = [];
try {
  for (const width of widths) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    for (const route of routes) {
      try {
        const response = await page.goto(base + route, {
          waitUntil: "domcontentloaded",
          timeout: 20000,
        });
        await page.waitForTimeout(process.env.MOBILE_AUDIT_LP === "1" ? 35 : 150);
        const geometry = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const offenders = [];
          for (const el of document.querySelectorAll("body *")) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height || r.right <= vw + 2 || r.left >= vw) continue;
            const css = getComputedStyle(el);
            if (css.visibility === "hidden" || css.position === "fixed") continue;
            let scrollable = false;
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
              if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) {
                scrollable = true;
                break;
              }
            }
            if (!scrollable && offenders.length < 5)
              offenders.push({
                tag: el.tagName,
                cls: typeof el.className === "string" ? el.className.slice(0, 75) : "",
                right: Math.round(r.right),
              });
          }
          const narrowHeadings = [...document.querySelectorAll("h1, h2")]
            .flatMap((el) => {
              const r = el.getBoundingClientRect();
              const text = el.textContent.trim().replace(/\s+/g, " ");
              if (r.height > 0 && r.width < Math.min(180, vw * 0.48) && text.length > 14)
                return [
                  {
                    tag: el.tagName,
                    cls: typeof el.className === "string" ? el.className.slice(0, 60) : "",
                    width: Math.round(r.width),
                    text: text.slice(0, 48),
                  },
                ];
              return [];
            })
            .slice(0, 5);
          return { overflow: document.documentElement.scrollWidth - vw, offenders, narrowHeadings };
        });
        if (!response?.ok() || geometry.overflow > 1 || geometry.narrowHeadings.length)
          findings.push({ route, width, status: response?.status(), ...geometry });
      } catch (e) {
        findings.push({ route, width, error: String(e).slice(0, 120) });
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ routes: routes.length, widths, findings }, null, 2));
if (process.env.MOBILE_AUDIT_STRICT === "1" && findings.length) process.exitCode = 1;
