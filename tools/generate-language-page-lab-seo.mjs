#!/usr/bin/env node
/* =============================================================================
 * generate-language-page-lab-seo.mjs — what each Practice Lab route says about itself before JavaScript runs.
 *
 * WHY. The lab is one client-rendered shell. Every route returned the same <title>, the same description and a
 * noscript line that said "needs JavaScript" (measured 2026-11-30: 61 routes, 74 words of raw text, 0 headings), so a
 * crawler, a link preview and a no-JS reader all saw one page. The host (functions/_lib/language-page.js
 * brandLabHtml) now writes a per-route title, description and a readable summary from the table this script emits.
 *
 * WHERE THE WORDS COME FROM. The app itself: each sitemap route is opened in a browser and the page's own <h1> and first
 * lead paragraph are read. Nothing is written by hand except OVERRIDES for a heading too terse to be a title, and each
 * override carries the reason. The table is a snapshot: rerun this script after a view's heading or lead changes.
 * tools/language-page-lab-seo.test.mjs fails when a sitemap route has no row or a row is not fit to publish.
 *
 *   node tools/generate-language-page-lab-seo.mjs        rewrite functions/_lib/language-page-lab-seo.js
 *   node tools/generate-language-page-lab-seo.mjs --print  show the rows, write nothing
 * ========================================================================== */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { NOINDEX_LAB_PATHS, SITEMAP_PATHS } from "../functions/_lib/language-page.js";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";
import { serveAccess } from "./lib/access-serve.mjs";
import { BAD_DESCRIPTION, DROP, OVERRIDES } from "./lib/language-page-lab-seo-rules.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const LAB = "/access-practice-lab";
const OUT = join(REPO_ROOT, "functions/_lib/language-page-lab-seo.js");
const print = process.argv.includes("--print");

export const key = (p) => p.replace(LAB, "").replace(/\/$/, "") || "/";
/** At most n characters, ending at a sentence if one ends after 60 characters, else at a word. */
const clip = (s, n) => {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  if (sentence >= 60) return cut.slice(0, sentence + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[ ,;:]+$/, "")}…`;
};

const { chromium } = await import("playwright");
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch {
  process.exit(skipExit("no Chromium available", "Set PW_CHROMIUM_PATH to a system Chromium"));
}
const { server, base } = await serveAccess();
const paths = SITEMAP_PATHS.filter(
  (p) =>
    p.startsWith(`${LAB}/`) &&
    !NOINDEX_LAB_PATHS.includes(p.replace(/\/$/, "")) &&
    !DROP[key(p)] &&
    key(p) !== "/", // the lab home keeps its own brand title
);
const rows = {};
const queue = [...paths];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      // A fresh context per route: the lab saves the visitor's grade choice in localStorage, and a choice one route
      // makes must not change what the next route renders (it once turned /accessibility into a grade-band gate).
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(base + u, { waitUntil: "domcontentloaded" });
      await page
        .waitForFunction(() => document.querySelector("h1"), null, { timeout: 10000 })
        .catch(() => {});
      await page.waitForTimeout(450);
      const r = await page.evaluate(() => {
        const m = document.querySelector("main") || document.body;
        const h1 = (m.querySelector("h1")?.innerText.trim() || "").split("\n")[0].trim();
        const lead =
          [...m.querySelectorAll("p")]
            .map((x) => x.innerText.replace(/\s+/g, " ").trim())
            .find((t) => t.length > 50 && t.length < 400) || "";
        return { h1, lead };
      });
      rows[key(u)] = r;
      await ctx.close();
    }
  }),
);
await browser.close();
server.close();

const table = {};
for (const k of Object.keys(rows).sort()) {
  if (DROP[k]) continue;
  const { h1, lead } = rows[k];
  const o = OVERRIDES[k] || {};
  const description = o.description || clip(lead, 158);
  if (!h1 || !lead || BAD_DESCRIPTION.test(description)) {
    console.error(
      `  not fit to publish: ${k}: ${JSON.stringify(rows[k])}. Add an override or a drop with a reason.`,
    );
    process.exitCode = 1;
    continue;
  }
  table[k] = { title: o.title || h1, h1, description };
}
if (print) {
  for (const [k, v] of Object.entries(table))
    console.log(k.padEnd(34), "|", v.title, "|", v.description);
  console.log(`${Object.keys(table).length} of ${paths.length} routes`);
  process.exit(0);
}
const body = `// GENERATED by tools/generate-language-page-lab-seo.mjs from what each Practice Lab route renders. Do not edit by hand:
// change the view (or OVERRIDES in the generator) and rerun it. Read by brandLabHtml in language-page.js.
// Overrides (tools/lib/language-page-lab-seo-rules.mjs): ${Object.entries(OVERRIDES)
  .map(([k, v]) => `${k} (${v.why})`)
  .join("; ")}.
export const LAB_SEO = ${JSON.stringify(table, null, 2)};
`;
writeFileSync(OUT, body);
execFileSync("npx", ["biome", "format", "--write", OUT], { cwd: REPO_ROOT, stdio: "ignore" });
console.log(`wrote ${Object.keys(table).length} routes to ${OUT.replace(`${REPO_ROOT}/`, "")}`);
