#!/usr/bin/env node
/**
 * Build step (last): leave known leftovers out of dist/ so they stop counting against Cloudflare Pages'
 * 20,000-file limit. The source files stay in the repository; only the published copy is skipped.
 *
 * Safe by construction: a file goes ONLY if it matches CANDIDATES *and* no other shipped text file, and no
 * Pages Function, contains its file name. Start linking to one and the next build publishes it again.
 * Add a pattern only for files that no script loads through a built-up name (`unit-${n}.json`): the name
 * check cannot see those.
 *
 *   node tools/prune-unused-dist.mjs            apply
 *   node tools/prune-unused-dist.mjs --dry-run  list only
 */
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const CANDIDATES = [
  // Older generations of content-hashed files: pages link the current hash only.
  /^assets\/homework\/homework-[a-z0-9-]+-[0-9a-f]{10}\.(css|js|bundle\.js|json|html)$/,
  /^assets\/fonts\/[a-z0-9-]+-[0-9a-f]{8}\.woff2$/,
  /^assets\/fonts\/[a-z0-9-]+-[0-9a-f]{6}\.css$/,
  // Easy-read text: tools/inject-gn-layer.mjs writes it into each graphic novel page (#gn-easy).
  /^graphic-novels\/axiom-city\/easy\/[^/]+\.json$/,
  // Share pictures no page uses.
  /^assets\/design\/family\/art\/brand\/og\/unit-\d{2}(-es)?\.png$/,
  // Finder duplicates ("index 2.html"): older copies of the index.html beside them.
  /^math\/unit-\d+\/[^/]+\/index 2\.html$/,
  // Demo pages, generator inputs, test-only modules and retired scripts and styles.
  /^assets\/(neft-theme-demo|nt-activity-kit-demo)\.html$/,
  /^assets\/curriculum-hub-progressive\.(js|css)$/,
  /^assets\/(ewl-math-svg|ewl-seed-engine|studio-video\/studio-video-place)\.js$/,
  /^assets\/family-share\/share-picker\.css$/,
  /^shared\/(google_sheets_sync_bridge|misconception_surgical_engine|svg_manipulatives_engine|teacher_presentation_hud)\.js$/,
  /^shared\/bcpss\/(api-schemas|book-next-step|content-provenance|family-language-pack|support-scaffold)\.js$/,
  /^shared\/bcpss\/(close-call-words|diagram-shuffle|language-portfolio)\.mjs$/,
  /^shared\/evidence\/evidence-demo\.html$/,
  /^mcap-review\/data\/mcap-(skills|test-items)\.mjs$/,
  /^access-practice-lab\/critical-styles\.json$/,
  /^access-practice-lab\/prototypes\/cause-effect\/vendor\/three-entry\.js$/,
  /^blood-on-the-river\/art\/(character-bible\.js|scene-prompts\.json)$/,
  /^canvas-packages\/unit-3\/quiz-titles\.txt$/,
  /^curriculum\/almost-right-lab\/zap-hero\.jpg$/,
  /^curriculum\/family-connections\/(family-quick-post\.js|family-components\.css|family-polish\.css)$/,
  /^curriculum\/ai-hub\/server\.js$/,
  /^curriculum\/projects\/studio\/studio-service\.mjs$/,
  /^data\/(language-page\/account-coverage|lp-core-design-baseline)\.json$/,
  /^math\/fluency-lab\/(art\/contact-sheet\.html|moby\/strategy-theater\.css)$/,
  /^math\/games\/game-transformation-coverage\.json$/,
  /^math\/student-tracker\/test-engine\.mjs$/,
  /^teacher-tools\/playlist-builder\/build-catalog\.mjs$/,
];

const TEXT =
  /\.(html|m?js|css|json|txt|xml|webmanifest|svg|vtt|csv|md)$|(^|\/)_(headers|redirects)$/i;

const NAME_END = /\.(?:m?js|css|json|html|png|jpg|txt|woff2)(?!\w)/g;

export function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile()) out.push(p);
  }
  return out;
}

/**
 * @param {string[]} files dist-relative paths
 * @param {(visit: (rel: string, text: string) => void) => void} eachText calls visit for every text file
 * @returns {{drop: string[], used: string[]}} candidates nothing names, and candidates something does
 */
export function planPrune(files, eachText) {
  const waiting = new Set(files.filter((f) => CANDIDATES.some((re) => re.test(f))));
  const byName = new Map();
  for (const f of waiting) {
    for (const name of new Set([basename(f), encodeURIComponent(basename(f))])) {
      byName.set(name, [...(byName.get(name) ?? []), f]);
    }
  }
  const lengths = [...new Set([...byName.keys()].map((n) => n.length))];
  const used = new Set();
  // Find each file extension, then compare the text that ends there: fast enough for 700 MB of pages.
  eachText((rel, text) => {
    for (const m of text.matchAll(NAME_END)) {
      const end = m.index + m[0].length;
      for (const len of lengths) {
        for (const f of byName.get(text.slice(Math.max(0, end - len), end)) ?? []) {
          if (f !== rel) used.add(f);
        }
      }
    }
  });
  const drop = [...waiting].filter((f) => !used.has(f)).sort();
  return { drop, used: [...used].sort() };
}

function main() {
  const dist = join(ROOT, "dist");
  if (!existsSync(dist)) throw new Error("prune-unused-dist: dist/ missing; run vite build first");
  const abs = walk(dist);
  const rel = (p) => relative(dist, p).split(sep).join("/");
  const { drop } = planPrune(abs.map(rel), (visit) => {
    for (const p of [...abs, ...walk(join(ROOT, "functions"))]) {
      if (TEXT.test(p.split(sep).join("/"))) visit(rel(p), readFileSync(p, "latin1"));
    }
  });
  if (process.argv.includes("--dry-run")) {
    console.log(drop.join("\n"));
    console.log(`prune-unused-dist (dry run): ${drop.length} unused file(s) of ${abs.length}`);
    return;
  }
  for (const f of drop) rmSync(join(dist, f));
  console.log(
    `prune-unused-dist: ${drop.length} unused file(s) left out; dist/ is ${abs.length - drop.length} files`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
