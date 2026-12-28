#!/usr/bin/env node
/**
 * Keep the ACCESS Practice Lab shell, its cache versions and its offline worker in step.
 *
 *  1. access-practice-lab/app-shell stays byte-identical to index.html. The Pages Function
 *     functions/access-practice-lab/[[path]].js serves `app-shell` (an extensionless file — ASSETS returns it 200
 *     directly, while `/index.html` 308-redirects to `/` and loops) for clean deep-link URLs like
 *     /access-practice-lab/Speaking/B/<id>. If it drifts, deep links render a stale build (the "Activity 2 of 6" +
 *     empty panel bug).
 *  2. Every module and stylesheet URL carries a hash of its own bytes (`?v=<6 hex>`, see `version` below). Hashed URLs are served with
 *     `immutable` caching (the Pages Function) and kept offline (sw.js), so a version string that is not a content
 *     hash would pin a stale file for a year. Relative module imports resolve through the import map, so a cached
 *     dependency can never mix with a newer entry point.
 *  3. Only the entry module's static import chain is announced with <link rel="modulepreload">. Route views use
 *     literal dynamic imports and are cached after the first meaningful paint, not pulled onto the critical path.
 *  4. access-practice-lab/sw.js gets its build hash and precache lists between its `build:` markers.
 *  6. The full home picker (functions/_lib/language-page-home.js) is generated from the same function; the lab host writes
 *     it into the home route as <noscript> (the page without JavaScript, and the first paint with it). It is not in the
 *     shell file, which has a gzip budget (validate-language-page-performance).
 *  5. The home heading is written into the shell between the `lab-home-head` markers from the same function the app
 *     renders it with (src/views/home-audience.js), so it can paint before any module loads.
 *
 * Runs as part of `npm run build`; commit the result (tools/build-injectors-idempotent.test.mjs checks it is stable).
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const dir = join(root, "access-practice-lab");
const BASE = "/access-practice-lab";
const indexPath = join(dir, "index.html");
const shellPath = join(dir, "app-shell");
const swPath = join(dir, "sw.js");
const original = readFileSync(indexPath, "utf8");

const sha = (...buffers) => {
  const h = createHash("sha256");
  for (const b of buffers) h.update(b);
  return h.digest("hex").slice(0, 12);
};
// Module and stylesheet versions: the first 5 hex of the file's SHA-256. A version only has to change when that one
// file changes (a 1 in 1.05 million chance per edit of repeating), and the import map carries one per src module, so
// every hex digit saved is ~0.8 KB gzip off the shell (validate-language-page-performance: importMapGzipBytesPerEntry).
// This is a cache-busting token, not an integrity hash.
// functions/access-practice-lab/[[path]].js checks served bytes against this length.
const version = (buffer) => sha(buffer).slice(0, 5);

function walk(directory, keep, prefix = "") {
  return readdirSync(directory, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const relative = `${prefix}${entry.name}`;
      if (entry.isDirectory()) return walk(join(directory, entry.name), keep, `${relative}/`);
      return entry.isFile() && keep(entry.name) ? [relative] : [];
    });
}

// ── module versions ───────────────────────────────────────────────────────────
const modules = walk(join(dir, "src"), (n) => n.endsWith(".js"));
const imports = Object.fromEntries(
  modules.map((relative) => {
    const url = `${BASE}/src/${relative}`;
    return [url, `${url}?v=${version(readFileSync(join(dir, "src", relative)))}`];
  }),
);
// ── static import chain of the entry module ───────────────────────────────────
const STATIC_IMPORT = /(?:^|\n)\s*(?:import|export)\s+(?:[^'"()]*?\s+from\s+)?["']([^"']+)["']/g;
// This shared contract is first used from lazy class/pathway routes, but the shell can request it during an offline
// reload when a device already has a class link. Keep it in the install cache just like static external imports.
const externalModules = new Set(["/shared/class-platform/contract.js"]);
// Static dependencies that live outside src/ (the shared platform code), in discovery order. They are not in the
// import map, so without a modulepreload each one is only discovered after its parent has downloaded and parsed:
// an extra round trip per level on the entry module's critical path.
const sharedChain = new Set();
const SHARED_PREFIX = "/shared/";
const ASSET_PREFIX = "/assets/";
function staticChain(entry, shared = sharedChain) {
  const seen = new Set();
  const visit = (url) => {
    if (seen.has(url)) return;
    let source;
    if (url in imports)
      source = readFileSync(join(dir, "src", url.slice(`${BASE}/src/`.length)), "utf8");
    else if (url.startsWith(SHARED_PREFIX) && existsSync(join(root, url.slice(1)))) {
      shared.add(url);
      source = readFileSync(join(root, url.slice(1)), "utf8");
    } else if (url.startsWith(ASSET_PREFIX) && existsSync(join(root, url.slice(1)))) {
      // Repo-level assets the entry imports (speech.js -> /assets/tts/clip-player.js). They are not in the import map and
      // not announced, but a cold offline reload cannot boot without them, so they join the critical install set.
      externalModules.add(url);
      source = readFileSync(join(root, url.slice(1)), "utf8");
    } else return;
    seen.add(url);
    for (const [, spec] of source.matchAll(STATIC_IMPORT)) {
      const target = spec.startsWith("/")
        ? spec
        : spec.startsWith(".")
          ? posix.join(dirname(url), spec)
          : null;
      if (!target) continue;
      if (target in imports || target.startsWith(SHARED_PREFIX) || target.startsWith(ASSET_PREFIX))
        visit(target);
      else if (spec.startsWith("/")) externalModules.add(spec);
    }
  };
  visit(entry);
  return [...seen].filter((url) => url in imports);
}
const entryUrl = `${BASE}/src/main.js`;
const staticUrls = staticChain(entryUrl);
// Keep preloaded module URLs near their matching tags so gzip can reuse the URLs and hashes.
const staticUrlSet = new Set(staticUrls);
// The home view (and its ~90 modules) is a dynamic import in main.js, so only the home route should pay for it. An inline
// script in the shell announces its chain as low-priority modulepreloads when the address is the lab home; every other
// route (an activity link, a studio) skips about 1 MB. The service worker still installs these in the critical set.
const homeShared = new Set();
const homeUrls = staticChain(`${BASE}/src/views/home.js`, homeShared).filter(
  (url) => !staticUrlSet.has(url),
);
for (const url of homeShared) if (!sharedChain.has(url)) externalModules.add(url);
const importOrder = [
  ...Object.keys(imports).filter((url) => !staticUrlSet.has(url)),
  ...Object.keys(imports).filter((url) => staticUrlSet.has(url)),
];
const importEntries = importOrder
  .map((url) => `${JSON.stringify(url)}:${JSON.stringify(imports[url])}`)
  .join(",\n");
const importMap = `<!-- lab-modules:begin -->
    <script type="importmap">
{"imports":{
${importEntries}
}}
    </script>
    <!-- lab-modules:end -->`;

// Low priority: ~130 high-priority preloads share the connection with the render-blocking stylesheet and
// fonts, which delayed first paint from ~1.1 s to ~4.5 s on throttled mobile. Preloading still removes the
// import waterfall; app boot time is unchanged (measured on the live site).
// The announced chain is injected by one small script in the shell's <head>, ahead of the stylesheets (an inline script
// placed after a blocking stylesheet waits for it, so it would announce nothing until the CSS arrived); the import map sits
// just before it so the script can resolve each module's hashed URL. It skips the
// announcement on a first-visit home page (`lab-home-first`): that page already has its heading in the shell, and ~130
// low-priority preloads sharing the connection with the hero and the critical CSS delayed its largest paint from about
// 2 s to about 3.9 s on throttled mobile (measured on the live site, 2026-12-02; the app itself then boots ~0.5 s later).
// Deep links, other languages and every other route still preload the chain, as before. On the home route the
// home view's own modules (a dynamic import in main.js) are announced too.
const srcName = (url) => url.slice(`${BASE}/src/`.length);
const srcUrls = [...staticUrls.filter((url) => url !== entryUrl).map(srcName), ...sharedChain];
const homeAdds = [
  ...homeUrls.map(srcName),
  ...[...homeShared].filter((url) => !sharedChain.has(url)),
];
const earlyPreload = `<script>(function(d){if(d.classList.contains("lab-home-first"))return;var S=${JSON.stringify(
  srcUrls,
)},H=${JSON.stringify(
  homeAdds,
)};var m=JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports;(/\\/access-practice-lab\\/?$/.test(location.pathname)?S.concat(H):S).forEach(function(n){var u=n[0]==="/"?n:m["${BASE}/src/"+n];if(u){var l=document.createElement("link");l.rel="modulepreload";l.setAttribute("fetchpriority","low");l.href=u;document.head.appendChild(l)}})})(document.documentElement)</script>`;
for (const url of sharedChain) externalModules.add(url);
const block = `${importMap}\n`;

const entryPattern =
  /<script type="module" src="\/access-practice-lab\/src\/main\.js(?:\?[^"\s]*)?"><\/script>/;
if (!entryPattern.test(original))
  throw new Error("ACCESS shell is missing its main module entry point.");

let index = original.includes("<!-- lab-modules:begin -->")
  ? original.replace(
      /<!-- lab-modules:begin -->[\s\S]*?<!-- lab-modules:end -->\n(?:    <!-- lab-preload:begin -->[\s\S]*?<!-- lab-preload:end -->\n)?/,
      block,
    )
  : original.replace(entryPattern, `${block}    $&`);
index = index.replace(entryPattern, `<script type="module" src="${imports[entryUrl]}"></script>`);
// The old per-module <link rel="modulepreload"> block (lab-preload markers) is gone: the early script above replaced it.
// Drop a stray copy (a merge can bring one back), or every first visit would still preload the whole chain.
index = index.replace(/\n?    <!-- lab-preload:begin -->[\s\S]*?<!-- lab-preload:end -->/, "");
const EARLY = /(<!-- lab-early-preload:begin -->)[\s\S]*?(<!-- lab-early-preload:end -->)/;
if (!EARLY.test(index)) throw new Error("ACCESS shell is missing its lab-early-preload markers.");
index = index.replace(EARLY, (_, begin, end) => `${begin}\n    ${earlyPreload}\n    ${end}`);

// ── home heading ──────────────────────────────────────────────────────────────
const load = (relative) => import(pathToFileURL(join(dir, "src", relative)).href);
const [{ audienceHeadHTML }, { makeI18n }, { toHtml }] = await Promise.all(
  ["views/home-audience.js", "i18n.js", "util.js"].map(load),
);
const homeHead = toHtml(audienceHeadHTML(makeI18n("en", "en")))
  .replace(/>\s*\n\s*/g, ">")
  .replace(/\s*\n\s*</g, "<")
  .trim();
const HOME_HEAD = /(<!-- lab-home-head:begin -->)[\s\S]*?(<!-- lab-home-head:end -->)/;
if (!HOME_HEAD.test(index)) throw new Error("ACCESS shell is missing its home heading markers.");
index = index.replace(
  HOME_HEAD,
  (_, begin, end) =>
    `${begin}\n      <template id="labHomeHead"><section class="lpa">${homeHead}</section></template>\n      ${end}`,
);

// ── home picker for the lab host ──────────────────────────────────────────────
// The whole first-visit English picker (heading, role doors, skills, search/district/tour links) plus the subject links,
// from the functions the app renders them with. The host (functions/_lib/language-page.js homePickerHtml) writes it into
// the home route only. The subject links go in a second <noscript> that the shell's script never copies: their stylesheet
// is lazy in the app, so first paint stops where the critical CSS stops.
const [{ audienceHTML }, { subjectBandHTML }] = await Promise.all(
  ["views/home-audience.js", "subjects/cards.js"].map(load),
);
const squash = (markup) =>
  toHtml(markup)
    .replace(/>\s*\n\s*/g, ">")
    .replace(/\s*\n\s*</g, "<")
    .replace(/\s*\n\s*/g, " ") // a line break left inside a tag
    .replace(/ {2,}/g, " ")
    .replace(/ >/g, ">")
    .trim();
// Single quotes, as the repo formatter writes a string full of double quotes, so the file is stable under it.
const quote = (v) => (/['\\]/.test(v) ? JSON.stringify(v) : `'${v}'`);
const pickerModule = `// GENERATED by tools/sync-access-shell.mjs from src/views/home-audience.js and src/subjects/cards.js. Do not edit by hand.
export const HOME_PICKER =\n  ${quote(squash(audienceHTML(makeI18n("en", "en"), {})))};
export const HOME_SUBJECTS =\n  ${quote(squash(subjectBandHTML(makeI18n("en", "en"), "6-8")))};
`;
const pickerPath = join(root, "functions/_lib/language-page-home.js");
if (!existsSync(pickerPath) || readFileSync(pickerPath, "utf8") !== pickerModule)
  writeFileSync(pickerPath, pickerModule);

// ── stylesheet versions ───────────────────────────────────────────────────────
const criticalSheetPaths = new Set(
  [...original.matchAll(/<link\b[^>]*data-lab-critical[^>]*>/g)]
    .map(
      ([tag]) =>
        tag.match(/href="(\/access-practice-lab\/[A-Za-z0-9._-]+\.css)(?:\?v=[^"]*)?"/)?.[1],
    )
    .filter(Boolean),
);
const sheets = [];
const criticalSheets = [];
index = index.replace(
  /href="(\/access-practice-lab\/[A-Za-z0-9._-]+\.css)(?:\?v=[^"]*)?"/g,
  (_, href) => {
    const versioned = `${href}?v=${version(readFileSync(join(dir, href.slice(`${BASE}/`.length))))}`;
    sheets.push(versioned);
    if (criticalSheetPaths.has(href)) criticalSheets.push(versioned);
    return `href="${versioned}"`;
  },
);
if (!criticalSheets.length) throw new Error("ACCESS shell has no data-lab-critical stylesheets.");

if (index !== original) {
  writeFileSync(indexPath, index);
  console.log("sync-access-shell: module and stylesheet versions updated in index.html.");
}

let current = "";
try {
  current = readFileSync(shellPath, "utf8");
} catch {}
if (current === index) console.log("sync-access-shell: app-shell already matches index.html.");
else {
  writeFileSync(shellPath, index);
  console.log("sync-access-shell: app-shell updated to mirror index.html.");
}

// ── offline worker ────────────────────────────────────────────────────────────
// Teacher records (any "teacher" path) sit behind the password on eduwonderlab.com, so a student device never
// requests them in the background.
const content = walk(join(dir, "content"), (n) => n.endsWith(".json"))
  .filter((f) => !/teacher/i.test(f))
  .map((f) => `${BASE}/content/${f}`);
// Raster scene variants belong in the optional offline pack, never the critical install path.
const pictures = walk(join(dir, "pictures"), (n) => /\.(svg|png|jpe?g|webp|avif)$/i.test(n))
  .map((f) => `${BASE}/pictures/${f}`)
  .filter((u) => !u.includes("/pictures/future-language/missions/"));
// The Future Language mission paintings (8 MB) are saved by use, one mission at a time, never in the background warm.
// Route stylesheets: views load these with ensureStylesheet("<file>.css") (src/util.js) instead of the shell linking
// them, so they are found from those calls and kept offline at the exact URL the view requests.
const routeSheets = [
  ...new Set(
    modules.flatMap((relative) =>
      [
        ...readFileSync(join(dir, "src", relative), "utf8").matchAll(
          /ensureStylesheet\(\s*["']([A-Za-z0-9._-]+\.css)["']\s*\)/g,
        ),
      ].map(([, file]) => {
        if (!existsSync(join(dir, file)))
          throw new Error(`src/${relative} loads ${file}, which does not exist.`);
        return `${BASE}/${file}`;
      }),
    ),
  ),
].sort();
// Shared code that the lab's every-route lazy modules import. main.js loads src/my-level-strip.js after first paint on
// every route, and it imports /shared/activity-tools/*. The production bundle inlines these, but an unbundled lab
// (source, previews) fetches them one by one, so the worker keeps them too. They are background files: not on the
// install path, saved by use and by the background warm. Route-only modules' shared code is saved by use, as before.
const lazyExternals = new Set();
const OUTSIDE_LISTED = new Set(
  [
    ...readFileSync(swPath, "utf8")
      .match(/const OUTSIDE_MODULES = \[([\s\S]*?)\];/)[1]
      .matchAll(/"(\/[^"]+)"/g),
  ].map((m) => m[1]),
);
const LAZY_SPEC = /(?:^|\n)\s*(?:import|export)\s+(?:[^'"()]*?\s+from\s+)?["']([^"']+)["']/g;
const resolveSpec = (from, spec) =>
  spec.startsWith("/") ? spec : spec.startsWith(".") ? posix.join(dirname(from), spec) : null;
function visitExternal(url) {
  if (lazyExternals.has(url) || externalModules.has(url) || OUTSIDE_LISTED.has(url)) return;
  if (
    !(url.startsWith(SHARED_PREFIX) || url.startsWith(ASSET_PREFIX)) ||
    !existsSync(join(root, url.slice(1)))
  )
    return;
  lazyExternals.add(url);
  const source = readFileSync(join(root, url.slice(1)), "utf8");
  for (const [, spec] of source.matchAll(LAZY_SPEC)) {
    const target = resolveSpec(url, spec);
    if (target) visitExternal(target);
  }
}
const everyRouteSeen = new Set();
function visitEveryRoute(url) {
  if (everyRouteSeen.has(url) || !(url in imports)) return;
  everyRouteSeen.add(url);
  const source = readFileSync(join(dir, "src", url.slice(`${BASE}/src/`.length)), "utf8");
  for (const [, spec] of source.matchAll(LAZY_SPEC)) {
    const target = resolveSpec(url, spec);
    if (!target) continue;
    if (target in imports) visitEveryRoute(target);
    else visitExternal(target);
  }
}
for (const [, spec] of readFileSync(join(dir, "src/main.js"), "utf8").matchAll(
  /\bimport\(\s*["'](\.\/[^"']+)["']\s*\)/g,
)) {
  const target = resolveSpec(entryUrl, spec);
  if (!staticUrlSet.has(target)) visitEveryRoute(target);
}
// Plain scripts the shell loads from /assets (the site chrome). A failed load is silent, but the footer and Find pill
// they draw are part of the page online, so they stay offline too.
for (const [, src] of original.matchAll(/<script\b[^>]*\bsrc="(\/assets\/[\w.-]+\.js)"/g))
  visitExternal(src);
const staticModules = new Set(staticUrls.map((url) => imports[url]));
const criticalStyles = new Set(criticalSheets);
const homeModules = new Set(homeUrls.map((url) => imports[url]));
const core = [...criticalSheets, ...staticModules, ...homeModules, ...externalModules];
const more = [
  ...sheets.filter((url) => !criticalStyles.has(url)),
  ...routeSheets,
  ...Object.values(imports).filter((url) => !staticModules.has(url) && !homeModules.has(url)),
  ...[...lazyExternals].sort(),
  ...content,
  ...pictures,
];
// Every warmed file without its own version token is hashed here: the worker saves a build's files once, so a change
// the hash does not see would leave the offline copy old.
// The shared files' names count too, so a build that starts keeping one is warmed on devices that finished an older warm-up
// (their bytes are revalidated by use, like OUTSIDE_MODULES).
const buildHash = sha(
  index,
  [...lazyExternals].sort().join("\n"),
  ...[...routeSheets, ...content, ...pictures].map((u) =>
    readFileSync(join(dir, u.slice(`${BASE}/`.length))),
  ),
);
const list = (urls) => `[\n${urls.map((u) => `  ${JSON.stringify(u)},`).join("\n")}\n]`;
const swBlock = `/* build:begin */\nconst BUILD_HASH = ${JSON.stringify(buildHash)};\nconst PRECACHE_CORE = ${list(core)};\nconst PRECACHE_MORE = ${list(more)};\n/* build:end */`;
const sw = readFileSync(swPath, "utf8");
if (!/\/\* build:begin \*\/[\s\S]*?\/\* build:end \*\//.test(sw))
  throw new Error("sw.js is missing its build markers.");
const nextSw = sw.replace(/\/\* build:begin \*\/[\s\S]*?\/\* build:end \*\//, () => swBlock);
if (nextSw !== sw) {
  writeFileSync(swPath, nextSw);
  console.log(
    `sync-access-shell: sw.js build ${buildHash} (${core.length} critical, ${more.length} background assets).`,
  );
} else console.log("sync-access-shell: sw.js already current.");
