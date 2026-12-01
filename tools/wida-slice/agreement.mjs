#!/usr/bin/env node
// Agreement between the first rater (crosswalk.json) and a second rater's filled-in rater-2-blind.csv.
// Reports percent agreement and Cohen's kappa for the primary KLU and the dimension. With fewer than 2 categories in
// use, or fewer than 10 items, it says so instead of printing a number that cannot be trusted.
// Usage: node tools/wida-slice/agreement.mjs <filled-sheet.csv>
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const cw = JSON.parse(
  fs.readFileSync(`${ROOT}docs/language-page/wida-slice-g3-ela-u4/crosswalk.json`, "utf8"),
);
export function parseCsv(text) {
  const rows = [];
  let row = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (c !== "\r") cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
export function kappa(a, b) {
  const n = a.length;
  const cats = [...new Set([...a, ...b])];
  const po = a.filter((x, i) => x === b[i]).length / n;
  const pe = cats.reduce(
    (s, c) => s + (a.filter((x) => x === c).length / n) * (b.filter((x) => x === c).length / n),
    0,
  );
  return { n, percent: po, kappa: pe === 1 ? null : (po - pe) / (1 - pe), categories: cats.length };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: agreement.mjs <filled-sheet.csv>");
    process.exit(2);
  }
  const rows = parseCsv(fs.readFileSync(file, "utf8"));
  const head = rows[0];
  const col = (re) => head.findIndex((h) => re.test(h));
  const [ci, ki, di] = [col(/^id$/), col(/your KLU/), col(/^dimension/)];
  const mine = Object.fromEntries(cw.items.map((x) => [x.id, x]));
  const pairs = rows.slice(1).filter((r) => r[ki]?.trim() && mine[r[ci]]);
  for (const [name, idx, key] of [
    ["primary KLU", ki, "klu"],
    ["dimension", di, "dimension"],
  ]) {
    const a = pairs.map((r) => mine[r[ci]][key].toLowerCase());
    const b = pairs.map((r) => (r[idx] || "").trim().toLowerCase());
    const k = kappa(a, b);
    const trust = k.n >= 10 && k.categories >= 2;
    console.log(
      `${name}: n=${k.n} agree=${(k.percent * 100).toFixed(0)}% kappa=${k.kappa == null ? "n/a" : k.kappa.toFixed(2)}${trust ? "" : "  (too few items or categories to trust)"}`,
    );
  }
}
