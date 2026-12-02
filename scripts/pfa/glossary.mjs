// Per-lesson bilingual glossary for the PFA pages (Phase 1 of family-practice-v2).
//
//   data/pfa-glossary/_shared.json   terms that apply to every lesson
//   data/pfa-glossary/<lesson>.json  terms for one lesson (context words such as "sparkling water")
//
// An entry is { en, es, replace?: [{ from, to }] }.
//   en        the English term, matched as a whole word (an optional plural "s" is allowed)
//   es        the ONE Spanish rendering for this lesson
//   replace   Spanish renderings that are NOT allowed; `from` is a regex source (matched as a whole
//             word, case-insensitive), `to` is the replacement and may use $1.. for captures
//
// Rule: in any {en, es} pair whose English contains `en`, the Spanish may not match a `from`.
// The compiler (compile-pfa-data.mjs) rewrites offenders to `to`; the gate (validate-pfa-v2.mjs)
// fails if one survives, so one English term cannot map to two Spanish terms inside one lesson.
// Used by both the family-guide data and the practice data, which is why it lives with the compiler.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function loadGlossary(root, lessonId) {
  const terms = [];
  for (const f of ["_shared", lessonId]) {
    const p = join(root, "data/pfa-glossary", `${f}.json`);
    if (existsSync(p)) terms.push(...JSON.parse(readFileSync(p, "utf8")).terms);
  }
  return terms.map((t) => ({
    ...t,
    enRe: new RegExp(`\\b${t.en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?\\b`, "i"),
    replace: (t.replace || []).map((r) => ({
      ...r,
      re: new RegExp(`(?<![\\p{L}])${r.from}(?![\\p{L}])`, "giu"),
    })),
  }));
}

// Replace `from` with `to`, keeping a leading capital.
function swap(es, r) {
  return es.replace(r.re, (m, ...caps) => {
    const out = r.to.replace(/\$(\d)/g, (_, i) => caps[Number(i) - 1] ?? "");
    return m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase()
      ? out[0].toUpperCase() + out.slice(1)
      : out;
  });
}

// Calls fn(en, es) for every bilingual pair; if fn returns a string it replaces the Spanish.
// Pairs are {en: string, es: string} objects and {en: string[], es: string[]} step lists (zipped).
function eachPair(node, fn) {
  if (Array.isArray(node)) return node.forEach((n) => eachPair(n, fn));
  if (!node || typeof node !== "object") return;
  if (typeof node.en === "string" && typeof node.es === "string") {
    const r = fn(node.en, node.es);
    if (typeof r === "string") node.es = r;
  } else if (
    Array.isArray(node.en) &&
    Array.isArray(node.es) &&
    node.en.length === node.es.length
  ) {
    node.en.forEach((en, i) => {
      if (typeof en !== "string" || typeof node.es[i] !== "string") return;
      const r = fn(en, node.es[i]);
      if (typeof r === "string") node.es[i] = r;
    });
  }
  for (const v of Object.values(node)) eachPair(v, fn);
}

// Rewrites in place; returns how many Spanish strings changed.
export function applyGlossary(node, terms) {
  let n = 0;
  eachPair(node, (en, es) => {
    let cur = es;
    for (const t of terms) {
      if (!t.enRe.test(en)) continue;
      for (const r of t.replace) cur = swap(cur, r);
    }
    if (cur !== es) {
      n++;
      return cur;
    }
  });
  return n;
}

// Pairs that still break a rule: [{ term, en, es, from }]
export function glossaryViolations(node, terms) {
  const out = [];
  eachPair(node, (en, es) => {
    for (const t of terms) {
      if (!t.enRe.test(en)) continue;
      for (const r of t.replace) {
        r.re.lastIndex = 0;
        if (r.re.test(es)) out.push({ term: t.en, want: t.es, from: r.from, en, es });
      }
    }
  });
  return out;
}
