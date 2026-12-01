#!/usr/bin/env node
// Dump every string of one BCPSS Language Studio unit (unit, writing, lesson-links, family seeds) to
// corpus.json as {src, path, text}. Input for tools/wida-slice/language-demand.py and the crosswalk.
// Usage: node tools/wida-slice/dump-unit-corpus.mjs [unit-id] [out.json]
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const unit = process.argv[2] || "g3-ela-u4";
const out = process.argv[3] || "reports/wida-slice/phase2/corpus.json";
if (!/^g[k0-9]-[a-z]+-u\d$/.test(unit)) throw new Error(`bad unit id: ${unit}`);
const seeds = { unit: "units", writing: "writing", links: "lesson-links", family: "family" };
const rows = [];
const walk = (v, path, src) => {
  if (typeof v === "string") {
    if (v.trim().length > 3) rows.push({ src, path, text: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`, src));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k, src);
};
for (const [src, dir] of Object.entries(seeds)) {
  const file = `${ROOT}db/seeds/bcpss/v2/${dir}/${unit}.mjs`;
  if (!fs.existsSync(file)) continue;
  const m = await import(file);
  walk(m.default ?? m, "", src);
}
fs.mkdirSync(out.replace(/\/[^/]*$/, ""), { recursive: true });
fs.writeFileSync(out, JSON.stringify(rows, null, 1));
console.log(`${rows.length} strings -> ${out}`);
