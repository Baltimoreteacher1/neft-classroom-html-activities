import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildAccessibleTableHtml,
  LP_PALETTE,
} from "../access-practice-lab/src/platform/oss-engines.js";
import {
  buildPredictiveToolsUrl,
  PREDICTIVE_ECHARTS_COLORS,
} from "../access-teacher/predictive/charts.js";
import { buildBcpssResourceUrl } from "../bcpss-teachers/language-studio/studio-lesson-links.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

function isPurpleHex(hex) {
  const clean = String(hex || "").replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return false;
  const l = (max + min) / 2;
  const s = d / (1 - Math.abs(2 * l - 1));
  if (s < 0.15) return false;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  return h >= 245 && h <= 315;
}

test("buildAccessibleTableHtml outputs semantic caption, headers, rows, and escapes HTML", () => {
  const html = buildAccessibleTableHtml({
    title: "Domain Growth <2025>",
    summary: "Listening & Writing levels",
    columns: ["Domain", "Level"],
    rows: [
      ["Listening", "3.4"],
      ['Writing "Draft"', "2.8"],
    ],
  });
  assert.match(html, /<table class="lp-a11y-table">/);
  assert.match(html, /<caption>Domain Growth &lt;2025&gt;<\/caption>/);
  assert.match(html, /<p class="lp-a11y-summary">Listening &amp; Writing levels<\/p>/);
  assert.match(html, /<th scope="col">Domain<\/th><th scope="col">Level<\/th>/);
  assert.match(html, /<th scope="row">Listening<\/th><td>3\.4<\/td>/);
  assert.match(html, /<th scope="row">Writing &quot;Draft&quot;<\/th><td>2\.8<\/td>/);
});

test("zero-purple palette enforcement across LP_PALETTE, predictive ECharts colors, and updated modules", () => {
  // Domain colors come from the Language Atlas palette (predictive/domain-style.js) since 75de667fec.
  assert.equal(PREDICTIVE_ECHARTS_COLORS.Listening, "#0d7a80");
  assert.equal(PREDICTIVE_ECHARTS_COLORS.Speaking, "#c0452a");
  assert.equal(PREDICTIVE_ECHARTS_COLORS.Reading, "#2b5f9e");
  assert.equal(PREDICTIVE_ECHARTS_COLORS.Writing, "#a5670a");

  const paletteColors = [
    ...Object.values(LP_PALETTE).flat(),
    ...Object.values(PREDICTIVE_ECHARTS_COLORS),
  ];
  for (const hex of paletteColors) {
    assert.equal(isPurpleHex(hex), false, `Forbidden purple/violet/indigo hex detected: ${hex}`);
  }

  const filesToCheck = [
    "access-teacher/predictive/charts.js",
    "access-practice-lab/src/family/progress.js",
    "bcpss-teachers/language-studio/studio-lesson-links.js",
  ];
  for (const rel of filesToCheck) {
    const src = fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
    const hexes = src.match(/#[0-9a-fA-F]{6}\b/g) || [];
    for (const hex of hexes) {
      assert.equal(isPurpleHex(hex), false, `Forbidden purple hex ${hex} found in ${rel}`);
    }
  }
});

test("buildPredictiveToolsUrl encodes domain, focus, and grade context for Teacher Studio", () => {
  const url = buildPredictiveToolsUrl({
    domain: "Writing",
    focus: "Writing class median 2.4",
    grade: 6,
  });
  const parsed = new URL(url, "https://thelanguagepage.com");
  assert.equal(parsed.pathname, "/access-practice-lab/tools");
  assert.equal(parsed.searchParams.get("source"), "predictive");
  assert.equal(parsed.searchParams.get("domain"), "Writing");
  assert.equal(parsed.searchParams.get("focus"), "Writing class median 2.4");
  assert.equal(parsed.searchParams.get("grade"), "6");
});

test("buildBcpssResourceUrl builds contextual /access-practice-lab/tools URL for verified BCPSS lessons", () => {
  const url = buildBcpssResourceUrl({
    id: "g6-u1-l03",
    title: "Decompose & Find Area of Parallelograms",
  });
  const parsed = new URL(url, "https://thelanguagepage.com");
  assert.equal(parsed.pathname, "/access-practice-lab/tools");
  assert.equal(parsed.searchParams.get("source"), "bcpss");
  assert.equal(parsed.searchParams.get("lesson"), "g6-u1-l03");
  assert.equal(parsed.searchParams.get("title"), "Decompose & Find Area of Parallelograms");

  const minimal = buildBcpssResourceUrl({});
  assert.equal(minimal, "/access-practice-lab/tools?source=bcpss");
});
