#!/usr/bin/env node
// Readable type on thelanguagepage.com: no on-screen text rule may ask for less than 16px.
// Joel, 2026-12-16: "text inside of activities is too small and not student friendly" and "do this for all pages".
//   node tools/readable-type.mjs           check (exit 1 and a list when a rule is too small)
//   node tools/readable-type.mjs --write   raise every rule that is too small
// Skipped: print rules, and text drawn inside pictures (SVG units are not screen pixels).
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import postcss from "postcss";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PLACES = [
  "access-practice-lab",
  "access-teacher",
  "access-expedition",
  "access-family-expedition",
  "bcpss-teachers",
  "language-adventures",
  "language-studio",
  "wida-access",
  "tour",
  "lp/assets",
  "math/lp-atlas",
  "tools/lp/site/styles",
  "shared/activity-tools",
  "shared/save-resume",
];
// Built output (its source is elsewhere), and pages made only for paper.
const SKIP =
  /node_modules|\/vendor\/|future-language\/worldquest\/|lp\/assets\/site\.css|print|worksheet|\.min\.(css|js)|\.bundle\.js|_next\/.*\.js|\/export\/|lesson-kit|deck-|svg|chart|diagram|-art\.js|qr\.js/;

/** The smallest allowed size for a size in px: labels reach 16, and body-like text (14px and up) reaches 17. */
export const raised = (px) => (px >= 14 ? "1.0625rem" : "1rem");
const toPx = (n, unit) => Number(n) * (unit === "rem" ? 16 : unit === "pt" ? 4 / 3 : 1);

/** Raises one font-size value. Returns the same string when it is already fine or cannot be judged. */
export function raiseSize(value) {
  const important = /\s*!important$/.test(value) ? " !important" : "";
  const v = value.replace(/\s*!important$/, "").trim();
  let m = v.match(/^([\d.]+)(rem|px)$/);
  if (m)
    return toPx(m[1], m[2]) > 0 && toPx(m[1], m[2]) < 16
      ? raised(toPx(m[1], m[2])) + important
      : value;
  m = v.match(/^([\d.]+)(em|%)$/);
  if (m) return Number(m[1]) / (m[2] === "%" ? 100 : 1) < 1 ? `max(1rem, ${v})${important}` : value;
  m = v.match(/^clamp\(\s*([\d.]+)(rem|px)\s*,(.+),\s*([\d.]+)(rem|px)\s*\)$/);
  if (m && toPx(m[1], m[2]) < 16) {
    const top = toPx(m[4], m[5]);
    return top <= 16 ? raised(top) + important : `clamp(1rem,${m[3]}, ${m[4]}${m[5]})${important}`;
  }
  m = v.match(/^var\((--[\w-]+),\s*([\d.]+)(rem|px)\)$/);
  if (m && toPx(m[2], m[3]) < 16) return `var(${m[1]}, ${raised(toPx(m[2], m[3]))})${important}`;
  return value;
}

const drawn = (rule) =>
  /(^|[\s>+~,(])(text|tspan|svg)(?![\w-])|-svg\b/i.test(rule.selector || "") ||
  rule.nodes.some((d) =>
    /^(fill|stroke|text-anchor|paint-order|dominant-baseline)$/.test(d.prop || ""),
  );
const onPaper = (node) => {
  for (let p = node.parent; p; p = p.parent)
    if (
      p.type === "atrule" &&
      (p.name === "page" ||
        (p.name === "media" && /print/.test(p.params) && !/screen/.test(p.params)))
    )
      return true;
  return /print|paper|sheet-page/.test(node.parent?.selector || "");
};

/** Every change a stylesheet needs. `write` applies them to the parsed tree. */
export function fixCss(css, write = false) {
  const root = postcss.parse(css);
  const found = [];
  root.walkDecls((d) => {
    const isSize = d.prop === "font-size" || /^--(fs|text|font-size)(-|$)/.test(d.prop);
    if (!isSize && d.prop !== "font") return;
    if (
      onPaper(d) ||
      (d.parent.type === "rule" && drawn(d.parent)) ||
      d.parent.name === "font-face"
    )
      return;
    let next = d.value;
    if (isSize) next = raiseSize(d.value + (d.important ? "" : ""));
    else
      next = d.value.replace(
        /(^|\s)([\d.]+)(rem|px|em)(?=\s*\/|\s)/,
        (_all, gap, n, unit) => `${gap}${raiseSize(n + unit)}`,
      );
    if (next === d.value) return;
    found.push({
      line: d.source?.start?.line,
      selector: d.parent.selector || d.parent.name || "",
      from: d.value,
      to: next,
    });
    if (write) d.value = next;
  });
  return { found, css: write && found.length ? root.toString() : css };
}

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (SKIP.test(relative(ROOT, p))) return [];
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

/** A page's own <style> blocks count as stylesheets too. */
function fixHtml(html, write) {
  const found = [];
  const next = html.replace(
    /(<style(?![^>]*media="print")[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (all, open, css, close) => {
      try {
        const r = fixCss(css, write);
        found.push(...r.found);
        return open + r.css + close;
      } catch {
        return all;
      }
    },
  );
  return { found, css: next };
}

/** Sizes written inside page scripts ("font-size:0.82rem" in a template). Export and deck builders make paper, so they stay. */
function fixJs(js, write) {
  const found = [];
  const next = js.replace(/(font-size: ?)(\d*\.?\d+(?:rem|px))(?![\w.])/g, (all, prop, size) => {
    const to = raiseSize(size);
    if (to === size) return all;
    found.push({ line: 0, selector: "script", from: size, to });
    return prop + to;
  });
  return { found, css: write ? next : js };
}

export function run({ write = false } = {}) {
  const report = [];
  for (const place of PLACES)
    for (const file of walk(join(ROOT, place))) {
      if (!/\.(css|html|js)$/.test(file)) continue;
      const before = readFileSync(file, "utf8");
      const r = file.endsWith(".css")
        ? fixCss(before, write)
        : file.endsWith(".js")
          ? fixJs(before, write)
          : fixHtml(before, write);
      if (!r.found.length) continue;
      report.push({ file: relative(ROOT, file), found: r.found });
      if (write) writeFileSync(file, r.css);
    }
  return report;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const write = process.argv.includes("--write");
  const report = run({ write });
  const total = report.reduce((n, r) => n + r.found.length, 0);
  for (const r of write ? [] : report.slice(0, 40))
    for (const f of r.found.slice(0, 3))
      console.log(`${r.file}:${f.line} ${f.selector.slice(0, 60)}: ${f.from} -> ${f.to}`);
  console.log(
    `readable-type: ${total} small text rule(s) in ${report.length} file(s)${write ? " raised" : ""}`,
  );
  process.exit(!write && total ? 1 : 0);
}
