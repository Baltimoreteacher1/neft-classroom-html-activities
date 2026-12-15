// Shell, service worker and offline-pack rewrites for tools/bundle-access-js.mjs. Everything here edits the dist copy.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { pathToFileURL } from "node:url";
import { JS_URL } from "./access-js-chunks.mjs";
import { fileHash, manifestModuleSource } from "./offline-pack-graph.mjs";

export const BASE = "/access-practice-lab";
export const JS_DIR = JS_URL;

const must = (ok, message) => {
  if (!ok) throw new Error(message);
};

/**
 * The head block of the bundled shell: a low-priority modulepreload of the entry's critical chunks (and, on an activity
 * route, the activity chunks). The per-module import map and the ?src=1 switch are gone: the source modules are not
 * published (tools/lib/access-js-prune.mjs), so there is no second mode to switch to. ACCESS_JS_BUNDLE=off at build time
 * ships the source shell with every source file instead.
 */
function preloadScript({ preload, activityPreload }) {
  return `<script>(function(d){if(!d.classList.contains("lab-home-first")){var P=${JSON.stringify(preload)};if(/^\\/access-practice-lab\\/(?:Listening|Speaking|Reading|Writing)\\/[A-Z]\\/[^/]+\\/?$/.test(location.pathname))P=P.concat(${JSON.stringify(activityPreload)});P.forEach(function(f){var l=document.createElement("link");l.rel="modulepreload";l.setAttribute("fetchpriority","low");l.href=f;document.head.appendChild(l)})}})(document.documentElement)</script>`;
}

/** Rewrite one shell (index.html and app-shell are the same bytes). */
export function rewriteShell(html, { entryUrl, preloadUrls, activityPreloadUrls }) {
  const mapBlock =
    /<!-- lab-modules:begin -->\s*<script type="importmap">\s*([\s\S]*?)\s*<\/script>\s*<!-- lab-modules:end -->\n?/;
  const found = mapBlock.exec(html);
  must(found, "ACCESS shell has no lab-modules import map block");
  const imports = JSON.parse(found[1]).imports;
  must(imports[`${BASE}/src/main.js`], "import map has no entry for src/main.js");
  const head = `<!-- lab-js-bundle:begin -->\n    ${preloadScript({ preload: preloadUrls, activityPreload: activityPreloadUrls })}\n<!-- lab-js-bundle:end -->\n`;
  let out = html.replace(mapBlock, () => head);

  const early = /(<!-- lab-early-preload:begin -->)([\s\S]*?)(<!-- lab-early-preload:end -->)/;
  must(early.test(out), "ACCESS shell is missing its lab-early-preload markers");
  out = out.replace(early, (_, a, __, b) => `${a}\n    ${b}`);

  const entryTag =
    /<script type="module" src="\/access-practice-lab\/src\/main\.js(?:\?[^"\s]*)?"><\/script>/;
  must(entryTag.test(out), "ACCESS shell is missing its main module entry point");
  out = out.replace(entryTag, () => `<script type="module" src="${entryUrl}"></script>`);
  return { html: out, imports };
}

const LIST = (name) => new RegExp(`(const ${name} = \\[\\n)([\\s\\S]*?)(\\n\\];)`);
const parseList = (text) =>
  text
    .split("\n")
    .map((l) => l.trim().replace(/,$/, ""))
    .filter(Boolean)
    .map((l) => JSON.parse(l));
const printList = (urls) => urls.map((u) => `  ${JSON.stringify(u)},`).join("\n");

/**
 * Service worker precache lists. In bundle mode the source modules the bundle replaced leave both lists, and the
 * shell's critical chunks join the install set; every other chunk is a background (warm) asset.
 * `bundledPaths` are the URL paths (no query) of every source module that now lives inside a chunk.
 */
export function rewriteWorker(sw, { bundledPaths, core, more, buildSeed }) {
  let out = sw;
  const lists = {};
  const original = {};
  for (const name of ["PRECACHE_CORE", "PRECACHE_MORE"]) {
    const m = LIST(name).exec(out);
    must(m, `sw.js has no ${name} list`);
    original[name] = parseList(m[2]);
    lists[name] = original[name].filter((u) => !bundledPaths.has(u.split("?")[0]));
  }
  const dedupe = (urls) => [...new Set(urls)];
  const nextCore = dedupe([...lists.PRECACHE_CORE, ...core]);
  // The chunks take the place of the source modules they replace, so stylesheets and data keep their warm-up order.
  const at = original.PRECACHE_MORE.findIndex((u) => bundledPaths.has(u.split("?")[0]));
  const kept = lists.PRECACHE_MORE;
  const slot =
    at < 0 ? 0 : original.PRECACHE_MORE.slice(0, at).filter((u) => kept.includes(u)).length;
  const nextMore = dedupe([...kept.slice(0, slot), ...more, ...kept.slice(slot)]).filter(
    (u) => !nextCore.includes(u),
  );
  out = out.replace(LIST("PRECACHE_CORE"), (_, a, __, c) => `${a}${printList(nextCore)}${c}`);
  out = out.replace(LIST("PRECACHE_MORE"), (_, a, __, c) => `${a}${printList(nextMore)}${c}`);
  const stamp = /const BUILD_HASH = "([0-9a-f]+)";/.exec(out);
  must(stamp, "sw.js has no BUILD_HASH");
  // The source hash (tools/sync-access-shell.mjs) stays part of this one: it is what moves when only lesson content,
  // pictures or a route stylesheet change.
  const hash = createHash("sha256")
    .update(stamp[1])
    .update(buildSeed)
    .update(printList(nextCore))
    .digest("hex")
    .slice(0, 12);
  out = out.replace(
    /const BUILD_HASH = "[0-9a-f]+";/,
    `const BUILD_HASH = ${JSON.stringify(hash)};`,
  );
  return { sw: out, core: nextCore, more: nextMore, buildHash: hash };
}

/**
 * Offline unit pack manifests: same rows, but `code` names chunks (url "js/<name>", bytes, hash) instead of source
 * modules, so a saved unit holds exactly the files its pages will request. Stylesheet rows are kept.
 * @param moduleChunk Map of absolute source module path -> chunk file name
 */
export async function rewriteManifests({ labDir, bands, files, moduleChunk, staticClosure }) {
  const out = {};
  for (const band of bands) {
    const file = join(labDir, "src/offline", `manifest-g${band}.js`);
    const manifest = (await import(pathToFileURL(file).href)).default;
    const chunks = new Set();
    const rows = [];
    for (const row of manifest.code) {
      const path = row[0].split("?")[0];
      if (/\.css$/.test(path)) {
        rows.push(row);
        continue;
      }
      const abs = join(labDir, path);
      const chunk = moduleChunk.get(abs);
      if (chunk) for (const dep of staticClosure(chunk)) chunks.add(dep);
      else if (!existsSync(abs)) must(false, `manifest ${band} names a missing module ${row[0]}`);
      // A listed module absent from every chunk was removed by tree shaking: nothing to save for it.
    }
    const code = [...chunks].sort().map((name) => {
      const f = files.get(name);
      return [`js/${name}`, f.bytes, fileHash(Buffer.from(f.code))];
    });
    out[`manifest-g${band}.js`] = manifestModuleSource({ ...manifest, code: [...rows, ...code] });
  }
  return out;
}

export const readText = (p) => readFileSync(p, "utf8");
export const urlOf = (name) => posix.join(JS_DIR, name);
