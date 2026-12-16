#!/usr/bin/env node
// Opens pages of thelanguagepage.com and measures the text a student really sees: how much is under 16px on screen
// (SVG text is measured at its drawn size), sideways scroll, and text cut off by its box.
//   node tools/readable-crawl.mjs --base=<origin> --routes=<file, one path per line> --out=<json> [--width=390]
import { readFileSync, writeFileSync } from "node:fs";

const arg = (n, d = "") =>
  process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const base = arg("base");
const routes = readFileSync(arg("routes"), "utf8").split("\n").filter(Boolean);
const width = Number(arg("width", "1100"));
const { chromium } = await import("playwright");
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const out = [];
let at = 0;

function measure() {
  const MIN = 15.9;
  const seen = (e) => {
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(e);
    return (
      s.visibility !== "hidden" &&
      s.opacity !== "0" &&
      !/inset\(50%|rect\(0/.test(s.clipPath + s.clip)
    );
  };
  const name = (e) =>
    e.tagName.toLowerCase() +
    (e.getAttribute("class") ? `.${e.getAttribute("class").trim().split(/\s+/)[0]}` : "");
  let chars = 0;
  let small = 0;
  const who = {};
  const cut = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent.trim();
    const e = n.parentElement;
    if (!text || !e || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TITLE|DESC)$/i.test(e.tagName) || !seen(e))
      continue;
    let px = parseFloat(getComputedStyle(e).fontSize);
    const svg = e.ownerSVGElement;
    if (svg) px *= e.getScreenCTM?.()?.a || 1;
    chars += text.length;
    if (px < MIN) {
      small += text.length;
      const k = `${svg ? "svg " : ""}${e.parentElement ? `${name(e.parentElement)} > ` : ""}${name(e)} ${px.toFixed(1)}`;
      who[k] = (who[k] || 0) + text.length;
    }
    const s = getComputedStyle(e);
    if (
      !svg &&
      s.overflow !== "visible" &&
      s.textOverflow !== "ellipsis" &&
      !/auto|scroll/.test(s.overflow + s.overflowX + s.overflowY) &&
      (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 4) &&
      e.clientHeight > 4
    )
      cut.push(`${name(e)}: ${text.slice(0, 30)}`);
  }
  return {
    chars,
    small,
    wide: document.documentElement.scrollWidth - innerWidth,
    top: Object.entries(who)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12),
    cut: cut.slice(0, 6),
    h1: document.querySelector("h1")?.textContent.trim().slice(0, 60) || "",
  };
}

async function worker() {
  const ctx = await browser.newContext({
    viewport: { width, height: 850 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
    hasTouch: width < 800,
  });
  while (at < routes.length) {
    const path = routes[at++];
    const page = await ctx.newPage();
    const errors = [];
    page.on(
      "pageerror",
      (e) => !/web-vitals/.test(e.message) && errors.push(e.message.slice(0, 120)),
    );
    try {
      const res = await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.waitForLoadState("load", { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1600);
      out.push({ path, status: res?.status(), ...(await page.evaluate(measure)), errors });
    } catch (e) {
      out.push({ path, failed: e.message.slice(0, 120) });
    }
    await page.close();
  }
  await ctx.close();
}
await Promise.all(Array.from({ length: Number(arg("jobs", "6")) }, worker));
await browser.close();
out.sort((a, b) => (b.small || 0) - (a.small || 0));
writeFileSync(arg("out"), JSON.stringify(out, null, 1));
const ok = out.filter((r) => !r.failed);
const sum = (k) => ok.reduce((n, r) => n + r[k], 0);
console.log(
  `${ok.length} pages at ${width}px: ${((100 * sum("small")) / Math.max(1, sum("chars"))).toFixed(1)}% of text under 16px; ${ok.filter((r) => r.small).length} pages have some; ${ok.filter((r) => r.wide > 0).length} scroll sideways; ${ok.filter((r) => r.cut.length).length} cut text; ${out.length - ok.length} failed`,
);
