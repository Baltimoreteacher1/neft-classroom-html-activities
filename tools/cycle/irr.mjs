#!/usr/bin/env node
// Inter-rater agreement for the human scoring in the efficacy protocol (docs/language-page/learning-cycle/
// efficacy-protocol.md): percent agreement, Cohen's kappa and linear-weighted kappa for ordinal rubric scores.
//   node tools/cycle/irr.mjs scores.csv        columns: item,rater_a,rater_b   (integers; blank = missing)
// Rows with a missing score are dropped and counted; nothing is imputed.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function agreement(pairs) {
  const used = pairs.filter(([a, b]) => Number.isInteger(a) && Number.isInteger(b));
  const missing = pairs.length - used.length;
  const n = used.length;
  if (n < 2) return { n, missing, percent: null, kappa: null, weighted: null };
  const categories = [...new Set(used.flat())].sort((x, y) => x - y);
  const span = categories.at(-1) - categories[0] || 1;
  const share = (rater, c) => used.filter((p) => p[rater] === c).length / n;
  const percent = used.filter(([a, b]) => a === b).length / n;
  const chance = categories.reduce((sum, c) => sum + share(0, c) * share(1, c), 0);
  const observedW = used.reduce((sum, [a, b]) => sum + Math.abs(a - b) / span, 0) / n;
  const expectedW = categories.reduce(
    (sum, a) =>
      sum +
      categories.reduce((s, b) => s + share(0, a) * share(1, b) * (Math.abs(a - b) / span), 0),
    0,
  );
  // With one category used by both raters, kappa is undefined: report null, never 1.
  return {
    n,
    missing,
    percent,
    kappa: chance === 1 ? null : (percent - chance) / (1 - chance),
    weighted: expectedW === 0 ? null : 1 - observedW / expectedW,
  };
}

export const parseCsv = (text) =>
  String(text)
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [, a, b] = line.split(",").map((x) => x.trim());
      return [
        a === "" || a === undefined ? Number.NaN : Number(a),
        b === "" || b === undefined ? Number.NaN : Number(b),
      ];
    });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: node tools/cycle/irr.mjs scores.csv");
    process.exit(2);
  }
  const r = agreement(parseCsv(readFileSync(file, "utf8")));
  const f = (v) => (v === null ? "undefined" : v.toFixed(3));
  console.log(
    `items used ${r.n}, dropped for a missing score ${r.missing}\npercent agreement ${f(r.percent)}\nCohen's kappa ${f(r.kappa)}\nlinear-weighted kappa ${f(r.weighted)}`,
  );
}
