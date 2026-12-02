#!/usr/bin/env node
// Language framework gate. Fails when:
//   L1  the registry is invalid, or a generated module/report is stale
//   L2  a language that is not live is reachable by default (page picker data, interface strings, hreflang, sitemap)
//   L3  a live language lacks full coverage of the strings the parity baseline pins (interface strings, directions per band)
//   L4  any string is claimed reviewed. The repo holds no review record; only review_state in the review system does,
//       and imports are always draft-unreviewed, so a reviewed claim in the repo cannot be backed
//   L5  a stylesheet the right-to-left languages would load uses a physical left/right property
// Every check is a pure function over what it is handed, so tests run each against a seeded defect.
//   node tools/validate-language-framework.mjs
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sitemapXml } from "../functions/_lib/language-page.js";
import { docSource, moduleSource } from "./generate-language-coverage.mjs";
import { compile as compileRegistry } from "./generate-language-registry.mjs";
import { directionalProps } from "./lib/family-design-checks.mjs";
import { CORPORA, DRAFT, hasLegacySource, importedStrings } from "./lib/language-catalog.mjs";
import { coverageReport, languageCoverage } from "./lib/language-coverage.mjs";
import {
  liveLanguages,
  loadRegistry,
  pickerEntries,
  validateRegistry,
} from "./lib/language-registry.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RECORD_KEYS = new Set(["text", "state", "sourceHash", "importedOn"]);
const WIRED_SURFACES = ["lp-ui"]; // the only surface that reads data/translations/<code>/ (the others read Spanish's own files)

/* L1 ------------------------------------------------------------------------------------------------------------ */
export function checkRegistry(reg) {
  return validateRegistry(reg);
}
export function checkGenerated(root, reg) {
  const errs = [];
  const same = (file, next) => {
    const p = join(root, file);
    if (!existsSync(p) || readFileSync(p, "utf8") !== next)
      errs.push(`${file} is stale; run the generator`);
  };
  same("functions/_lib/language-registry.js", compileRegistry(reg));
  const report = coverageReport(root, reg);
  same("functions/_lib/language-coverage.js", moduleSource(report));
  same("docs/language-page/language-coverage.md", docSource(report));
  return errs;
}

/* L2 ------------------------------------------------------------------------------------------------------------ */
const jsonBlock = (html, id) => {
  const m = html.match(
    new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`),
  );
  return m ? JSON.parse(m[1]) : null;
};

/** pages: [{ path, html }] as the generator wrote them; sitemap: the sitemap XML. */
export function checkReachability(reg, pages, sitemap) {
  const errs = [];
  const live = liveLanguages(reg).map((l) => l.code);
  const allowed = new Set(["en", "x-default", ...live]);
  const want = JSON.stringify(live);
  for (const { path, html } of pages) {
    const block = jsonBlock(html, "lp-languages");
    if (!block) errs.push(`${path}: no #lp-languages block`);
    else if (JSON.stringify(block.map((l) => l.code)) !== want)
      errs.push(`${path}: page offers [${block.map((l) => l.code)}], live is [${live}]`);
    for (const code of Object.values(jsonBlock(html, "lp-i18n") ?? {}).flatMap((s) =>
      Object.keys(s),
    ))
      if (!allowed.has(code))
        errs.push(`${path}: interface strings include non-live language "${code}"`);
    for (const m of html.matchAll(/hreflang="([^"]+)"/g))
      if (!allowed.has(m[1])) errs.push(`${path}: hreflang for non-live "${m[1]}"`);
    if (live.length && !html.includes("data-draft-note"))
      errs.push(`${path}: no draft-translation note`);
  }
  for (const m of sitemap.matchAll(/hreflang="([^"]+)"/g))
    if (!allowed.has(m[1])) errs.push(`sitemap: hreflang for non-live "${m[1]}"`);
  return errs;
}

/* L3 ------------------------------------------------------------------------------------------------------------ */
export function checkLiveCoverage(root, reg) {
  const errs = [];
  for (const lang of liveLanguages(reg)) {
    const c = languageCoverage(root, lang);
    const ui = c.corpora.ui;
    if (ui.translated < ui.total)
      errs.push(`${lang.code}: interface strings ${ui.translated}/${ui.total}`);
    for (const [band, b] of Object.entries(c.directionsByBand))
      if (b.pct < b.baseline)
        errs.push(
          `${lang.code}: directions in ${band} ${b.pct}% is below the pinned ${b.baseline}%`,
        );
    if (!hasLegacySource(lang.code)) {
      const unwired = lang.surfaces.filter((s) => !WIRED_SURFACES.includes(s));
      if (unwired.length)
        errs.push(
          `${lang.code}: surfaces [${unwired}] are not wired to read data/translations yet; list only [${WIRED_SURFACES}]`,
        );
    }
  }
  return errs;
}

/* L4 ------------------------------------------------------------------------------------------------------------ */
export function checkNoReviewedClaims(root, reg) {
  const errs = [];
  for (const l of reg.languages)
    for (const corpus of CORPORA)
      for (const [id, rec] of importedStrings(root, l.code, corpus)) {
        if (rec.state !== DRAFT)
          errs.push(
            `${l.code}/${corpus} ${id}: state "${rec.state}"; only ${DRAFT} can be stored (no review record in the repo)`,
          );
        for (const k of Object.keys(rec))
          if (!RECORD_KEYS.has(k)) errs.push(`${l.code}/${corpus} ${id}: unknown field "${k}"`);
      }
  const dir = join(root, "data/translations");
  if (existsSync(dir))
    for (const code of readdirSync(dir)) {
      if (!reg.languages.some((l) => l.code === code))
        errs.push(`data/translations/${code}: not in the registry`);
      else if (hasLegacySource(code))
        errs.push(`data/translations/${code}: ${code} keeps its text in its existing files`);
    }
  for (const f of [
    "access-practice-lab/content/es-strings.json",
    "access-practice-lab/content/es-guide.json",
  ]) {
    const doc = JSON.parse(readFileSync(join(root, f), "utf8"));
    for (const k of Object.keys(doc))
      if (/review/i.test(k) && doc[k]) errs.push(`${f}: "${k}" claims review`);
  }
  return errs;
}

/* L5 ------------------------------------------------------------------------------------------------------------ */
export function checkRtlCss(sheets) {
  return sheets.flatMap(({ file, css }) => directionalProps(css).map((p) => `${file}: ${p}`));
}

/* run ----------------------------------------------------------------------------------------------------------- */
function lpPages(root) {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(join(root, d), { withFileTypes: true })) {
      const rel = `${d}/${e.name}`;
      if (e.isDirectory()) {
        if (e.name !== "assets") walk(rel);
      } else if (e.name === "index.html")
        out.push({ path: rel, html: readFileSync(join(root, rel), "utf8") });
    }
  };
  walk("lp");
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reg = loadRegistry(ROOT);
  const css = [
    "lp/assets/site.css",
    "lp/assets/activity/activity.css",
    "lp/assets/game/game.css",
  ].map((file) => ({ file, css: readFileSync(join(ROOT, file), "utf8") }));
  const regErrs = checkRegistry(reg);
  const results = [
    [
      "L1 registry valid, generated files fresh",
      regErrs.length ? regErrs : checkGenerated(ROOT, reg),
    ],
    [
      "L2 no non-live language reachable by default",
      checkReachability(reg, lpPages(ROOT), sitemapXml()),
    ],
    ["L3 live languages cover the pinned strings", checkLiveCoverage(ROOT, reg)],
    ["L4 no string claimed reviewed", checkNoReviewedClaims(ROOT, reg)],
    ["L5 stylesheets are right-to-left safe", checkRtlCss(css)],
  ];
  let failed = 0;
  for (const [name, errs] of results) {
    if (errs.length) {
      failed++;
      console.error(`FAIL ${name}`);
      for (const e of errs.slice(0, 15)) console.error(`  ${e}`);
      if (errs.length > 15) console.error(`  ... ${errs.length - 15} more`);
    } else console.log(`PASS ${name}`);
  }
  console.log(
    `language framework: ${
      liveLanguages(reg)
        .map((l) => l.code)
        .join(", ") || "none"
    } live; ${reg.languages.length} in registry`,
  );
  process.exit(failed ? 1 : 0);
}
