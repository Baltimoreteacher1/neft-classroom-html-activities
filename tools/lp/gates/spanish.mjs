// G-16 Spanish on family-facing pages: glossary terms, usted register and the review-status file.
// Sources, rules and allowlist live in tools/lp/data/spanish-glossary.json; the style guide is docs/spanish-review.md.
// Every detector is a pure function so check.mjs can run it on the real data and on seeded defects (the control).
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";

export const REVIEW_SET_IDS = [
  "family-hub",
  "family-resources",
  "conference-kit",
  "luma",
  "postcards",
  "home-echo",
];

// Family-facing data files (paths from the repo root). Missing optional files are skipped, so teachback.json and the
// postcard/Echo i18n fragments are covered as soon as they land.
export const FAMILY_DATA = [
  "tools/lp/data/family-resources.json",
  "tools/lp/data/family-toolkits.json",
  "tools/lp/data/conference-kit.json",
  "tools/lp/data/ai-support.json",
  "tools/lp/data/teachback.json",
];
export const FAMILY_I18N_FILES = [
  "tools/lp/data/i18n/core.json",
  "tools/lp/data/i18n/postcard-family.json",
  "tools/lp/data/i18n/family-hub.json",
  "tools/lp/data/i18n/spanish-review.json",
];
// i18n.json keys that only family pages use, plus every key a family page renders (collected from the pages).
export const FAMILY_I18N_PREFIXES = ["fr.", "ai.", "pc.", "echo.", "sr."];
export const LUMA_REVIEW = "data/luma-spanish-review.json";
export const FAMILY_PAGE_PREFIXES = ["/access-guide/families/", "/family/"];

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

/** Every Spanish string in a data object: values under an `es` key (string or array of strings) and `<name>Es` keys. */
export function spanishStrings(obj, file) {
  const out = [];
  const take = (v, where) => {
    if (typeof v === "string") out.push({ where, text: v });
    else if (Array.isArray(v)) v.forEach((x, i) => take(x, `${where}[${i}]`));
  };
  const walk = (o, p) => {
    if (o == null || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${p}[${i}]`));
    for (const [k, v] of Object.entries(o)) {
      if (k === "es") take(v, `${file} ${p}`);
      else if (/[a-z](?:Es|_es)$/.test(k)) take(v, `${file} ${p}.${k}`);
      else walk(v, `${p}.${k}`);
    }
  };
  walk(obj, "");
  return out;
}

/** Spanish text of a page: outermost lang="es" elements in <main> (not <html lang>), one item per element. */
export function pageSpanish(html, pagePath) {
  const doc = new JSDOM(html).window.document;
  const main = doc.querySelector("main") || doc.body;
  const out = [];
  for (const el of main.querySelectorAll('[lang="es"]')) {
    if (
      el.parentElement?.closest('[lang="es"]') &&
      main.contains(el.parentElement.closest('[lang="es"]'))
    )
      continue;
    const text = el.textContent.replace(/\s+/g, " ").trim();
    if (text) out.push({ where: `page ${pagePath} <${el.tagName.toLowerCase()}>`, text });
  }
  return out;
}

/** All family-facing Spanish: data files, family i18n keys, Luma's review file and the generated family pages. */
export function familySpanish(root, strings, pages) {
  const items = [];
  for (const f of FAMILY_DATA) {
    const p = path.join(root, f);
    if (fs.existsSync(p)) items.push(...spanishStrings(readJson(p), path.basename(f)));
  }
  const keys = new Set(
    Object.keys(strings).filter((k) => FAMILY_I18N_PREFIXES.some((x) => k.startsWith(x))),
  );
  for (const f of FAMILY_I18N_FILES) {
    const p = path.join(root, f);
    if (fs.existsSync(p)) for (const k of Object.keys(readJson(p).strings || {})) keys.add(k);
  }
  const family = pages.filter((pg) => FAMILY_PAGE_PREFIXES.some((x) => pg.path.startsWith(x)));
  for (const pg of family)
    for (const m of pg.html.matchAll(/data-i18n(?:-label|-placeholder)?="([^"]+)"/g))
      keys.add(m[1]);
  for (const k of [...keys].sort())
    if (strings[k]?.es) items.push({ where: `i18n ${k}`, text: strings[k].es });
  const luma = path.join(root, LUMA_REVIEW);
  if (fs.existsSync(luma))
    for (const e of readJson(luma).entries || [])
      if (e.es) items.push({ where: `luma ${e.file} ${e.key}`, text: e.es });
  for (const pg of family) items.push(...pageSpanish(pg.html, pg.path));
  return items;
}

const compile = (glossary) => ({
  terms: glossary.terms.map((t) => ({ ...t, res: t.disallowed.map((d) => new RegExp(d, "giu")) })),
  informal: new RegExp(
    `(?<![\\p{L}\\p{M}])(?:${glossary.register.informal.join("|")})(?![\\p{L}\\p{M}])`,
    "iu",
  ),
  imperative: new RegExp(
    `(?:^|[.!?:;]\\s+)(${glossary.register.imperativesAtStart.join("|")})(?![\\p{L}\\p{M}])`,
    "iu",
  ),
  allow: glossary.allowlist.map((a) => ({
    ...a,
    re: new RegExp(a.where, "u"),
    textRe: a.text ? new RegExp(a.text, "u") : null,
    used: 0,
  })),
});

// Quoted speech (what the family says to the child, or an English model line) is outside the register rule.
export const stripQuoted = (s) =>
  String(s)
    .replace(/«[^»]*»/g, " ")
    .replace(/“[^”]*”/g, " ")
    .replace(/"[^"]*"/g, " ")
    .replace(/(^|[\s(:])'[^']*'/g, "$1 ");

/**
 * Scan family-facing Spanish. Glossary violations fail everywhere unless the place is allowlisted; register (tú)
 * fails outside quoted speech and allowlisted places. Returns { errs, notes }.
 */
export function spanishScan(items, glossary) {
  const g = compile(glossary);
  const errs = [];
  const seen = new Set();
  const allowed = (where, text, rule) => {
    const a = g.allow.find(
      (x) => x.rule === rule && x.re.test(where) && (!x.textRe || x.textRe.test(text)),
    );
    if (a) a.used++;
    return Boolean(a);
  };
  // A page repeats the data's Spanish; a line allowlisted in its data file (a question for the child) is allowed on
  // the page too, so the page check does not need its own copy of every data allowlist entry.
  const childLines = new Set();
  const ordered = [...items].sort(
    (a, b) => a.where.startsWith("page ") - b.where.startsWith("page "),
  );
  for (const { where, text } of ordered) {
    for (const t of g.terms)
      for (const re of t.res) {
        re.lastIndex = 0;
        const m = re.exec(text);
        if (!m) continue;
        if (allowed(where, text, "glossary")) continue;
        const msg = `${where}: "${m[0]}" is not the glossary term for "${t.en}" (use "${t.es}")`;
        if (!seen.has(msg)) errs.push(msg), seen.add(msg);
      }
    const bare = stripQuoted(text);
    const hit = g.informal.exec(bare) || g.imperative.exec(bare);
    const isPage = where.startsWith("page ");
    if (hit && !isPage && allowed(where, text, "register"))
      childLines.add(text.replace(/\s+/g, " ").trim());
    else if (hit && !(isPage && childLines.has(text)) && !allowed(where, text, "register")) {
      const word = (hit[1] || hit[0]).trim();
      const msg = `${where}: informal "${word}" in family-facing Spanish (use usted): "${text.slice(0, 90)}"`;
      if (!seen.has(msg)) errs.push(msg), seen.add(msg);
    }
  }
  const unused = g.allow.filter((a) => !a.used).map((a) => a.where);
  if (process.env.LP_SPANISH_DEBUG) for (const u of unused) console.log(`unused allowlist: ${u}`);
  const pending = g.allow.filter((a) => a.pending && a.used).length;
  const notes = [
    pending
      ? `${pending} pending allowlist entr${pending === 1 ? "y" : "ies"} (fixes listed in docs/spanish-review.md)`
      : "",
    unused.length
      ? `${unused.length} allowlist entr${unused.length === 1 ? "y" : "ies"} matched nothing`
      : "",
  ]
    .filter(Boolean)
    .join("; ");
  return { errs, notes };
}

/** spanish-review.json shape: the six fixed set ids, status enum, reviewed requires reviewer (a role) and date. */
export function validateReview(review) {
  const errs = [];
  const sets = review?.sets || {};
  const ids = Object.keys(sets);
  for (const id of REVIEW_SET_IDS) if (!sets[id]) errs.push(`spanish-review: missing set "${id}"`);
  for (const id of ids)
    if (!REVIEW_SET_IDS.includes(id)) errs.push(`spanish-review: unknown set "${id}"`);
  for (const [id, s] of Object.entries(sets)) {
    if (!s.label?.en || !s.label?.es) errs.push(`spanish-review ${id}: label needs en and es`);
    if (!Array.isArray(s.surfaces) || !s.surfaces.length)
      errs.push(`spanish-review ${id}: no surfaces`);
    if (!["draft", "reviewed"].includes(s.status))
      errs.push(`spanish-review ${id}: status must be draft or reviewed`);
    if (s.status === "reviewed") {
      if (!s.reviewer?.trim()) errs.push(`spanish-review ${id}: reviewed without a reviewer role`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date || "") || Number.isNaN(Date.parse(s.date)))
        errs.push(`spanish-review ${id}: reviewed without a YYYY-MM-DD date`);
      if (/\b(claude|gpt|gemini|codex|llama|model|agent|ai)\b/i.test(s.reviewer || ""))
        errs.push(`spanish-review ${id}: reviewer must be a person's role, not a model`);
    }
    if (s.status === "draft" && (s.reviewer || s.date))
      errs.push(`spanish-review ${id}: a draft set has a reviewer or date`);
  }
  return errs;
}

/** The whole gate on the real repo. */
export function spanishGate(root, strings, pages) {
  const glossary = readJson(path.join(root, "tools/lp/data/spanish-glossary.json"));
  const items = familySpanish(root, strings, pages);
  const { errs, notes } = spanishScan(items, glossary);
  const reviewFile = path.join(root, "tools/lp/data/spanish-review.json");
  if (!fs.existsSync(reviewFile)) errs.push("tools/lp/data/spanish-review.json is missing");
  else errs.push(...validateReview(readJson(reviewFile)));
  return { errs, count: items.length, notes };
}

/** Control: seeded defects, each of which must be reported. */
export const SEEDED = [
  { where: "seed family-resources.json .x", text: "Lleve el informe de puntajes a la reunión." },
  { where: "seed conference-kit.json .y", text: "Pregunte por el examen ACCESS de su hijo." },
  { where: "seed i18n fr.z", text: "Elige el grado de tu hijo." },
  { where: "seed luma lp/assets/luma/hub.js T.q", text: "Su profesor puede ayudar con la tarea." },
  { where: "seed page /family/postcard/ <p>", text: "Mi hijo/a tiene deberes hoy." },
];
export const SEEDED_REVIEW = {
  sets: {
    ...Object.fromEntries(
      REVIEW_SET_IDS.slice(1).map((id) => [
        id,
        {
          label: { en: id, es: id },
          surfaces: ["/x/"],
          status: "draft",
          reviewer: null,
          date: null,
        },
      ]),
    ),
    luma: {
      label: { en: "Luma", es: "Luma" },
      surfaces: ["/x/"],
      status: "reviewed",
      reviewer: null,
      date: "soon",
    },
    extra: { label: { en: "x", es: "x" }, surfaces: ["/x/"], status: "approved" },
  },
};

export function spanishControl(root) {
  const glossary = readJson(path.join(root, "tools/lp/data/spanish-glossary.json"));
  const { errs } = spanishScan(SEEDED, glossary);
  // Every seeded line must be caught, or the detector is broken: report nothing, so the runner fails the gate.
  if (SEEDED.some((s) => !errs.some((e) => e.startsWith(s.where))))
    return { errs: [], count: SEEDED.length };
  const review = validateReview(SEEDED_REVIEW);
  if (review.length < 4) return { errs: [], count: SEEDED.length };
  return { errs: [...errs, ...review], count: SEEDED.length + 1 };
}
