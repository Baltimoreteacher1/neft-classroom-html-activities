// Prune step of tools/bundle-access-js.mjs: delete the loose source modules the bundle already contains.
//
// WHY: Cloudflare Pages refuses more than 20,000 files and ~2,000 of dist/access-practice-lab/src/ are modules whose
// code also ships inside the chunks in js/. A module is deleted only when ALL of these hold:
//   1. it is in the bundle graph (a chunk contains it);
//   2. nothing outside the bundle loads it at its own URL. Kept as roots: every other file in src/ (pages, workers
//      and entries the bundle never imports), every `/access-practice-lab/src/...js` path named by any text file in dist
//      (html, js, mjs, json, css, webmanifest, _headers, _redirects) or by functions/, every relative import from a
//      non-bundled file that resolves into src/, and every module a bundled module names as a URL string (a worker).
//   3. it is not statically (or literally dynamically) imported by a kept module (transitive closure).
// Fails the build (throws) when a kept file computes an import() path that could reach a pruned module.
import { existsSync, readdirSync, readFileSync, rmdirSync, rmSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parseAst } from "rolldown/parseAst";
import { importSpecifiers, walk } from "../bundle-dist-modules.mjs";
import { expandDynamicImports, RUNTIME_URL_IMPORTS, walkAst } from "./access-js-plugin.mjs";

const TEXT = /\.(html|m?js|json|webmanifest|css)$|(^|[\\/])_(headers|redirects)$/;
const JS = /\.m?js$/;
const toPosix = (p) => p.split(sep).join("/");
// Dead offline manifests: pack-client imports the rewritten copies in js/, so these only list source rows.
const OLD_MANIFEST = /[\\/]src[\\/]offline[\\/]manifest-g[\w-]+\.js$/;

/** `/access-practice-lab/src/<path>.js` paths named in a text (queries and fragments dropped). */
export function namedSourcePaths(text, base) {
  const re = new RegExp(
    `${base.replace(/\//g, "\\/")}\\/src\\/([A-Za-z0-9_./@-]+?\\.m?js)(?![A-Za-z0-9_])`,
    "g",
  );
  return [...text.matchAll(re)].map((m) => m[1]);
}

/** Strings a module spells that name another file (a worker URL, a fetch): not import specifiers. */
function urlStrings(code, file) {
  const out = [];
  const importSource = new Set();
  const ast = parseAst(code, { sourceType: "module" }, file);
  walkAst(ast.body, (n) => {
    if (n.source && /^(Import|Export)/.test(n.type)) importSource.add(n.source);
  });
  walkAst(ast.body, (n) => {
    if (importSource.has(n)) return false;
    if (n.type === "Literal" && typeof n.value === "string") out.push(n.value);
    else if (n.type === "TemplateLiteral" && n.expressions.length === 0)
      out.push(n.quasis[0].value.cooked);
  });
  return out.filter((s) => JS.test(s.split(/[?#]/)[0]));
}

/** Literal and expanded-template import() targets plus static specifiers; throws on a computed path. */
function importsOfKept(code, file, { labDir, base }) {
  const expanded = expandDynamicImports(code, file, { labDir, base });
  return importSpecifiers(expanded, file);
}

/**
 * import() calls with a non-literal argument. A template whose only expression is the identifier BASE (src/util.js's
 * "/access-practice-lab") is a fixed path: returned in `fixed`. Anything else is `computed` (it could load any module).
 */
function computedImports(code, file, base) {
  const out = { computed: [], fixed: [] };
  walkAst(parseAst(code, { sourceType: "module" }, file).body, (n) => {
    if (n.type !== "ImportExpression" || n.source.type === "Literal") return;
    const t = n.source;
    if (
      t.type === "TemplateLiteral" &&
      t.expressions.every((e) => e.type === "Identifier" && e.name === "BASE") &&
      new RegExp(`\\bBASE\\s*=\\s*["']${base}["']`).test(code)
    )
      out.fixed.push(
        t.quasis.map((q, i) => q.value.cooked + (i < t.expressions.length ? base : "")).join(""),
      );
    else out.computed.push(n.start);
  });
  return out;
}

function walkFiles(dir) {
  return walk(dir);
}

/**
 * @param {{dist: string, labDir: string, base: string, graphIds: Iterable<string>, functionsDir?: string}} o
 * @returns {{removed: number, kept: number, candidates: number, roots: Map<string,string>}}
 */
export function pruneAccessSource({ dist, labDir, base, graphIds, functionsDir, dryRun = false }) {
  const srcDir = join(labDir, "src");
  const candidates = new Set(
    [...graphIds].filter(
      (id) => id.startsWith(srcDir + sep) && JS.test(id) && !OLD_MANIFEST.test(id),
    ),
  );
  const why = new Map(); // kept file -> first reason
  const keepRoot = (file, reason) => {
    if (existsSync(file) && !why.has(file)) why.set(file, reason);
  };

  // (a) src/ files the bundle never imports are loaded by URL by some page or worker.
  for (const f of walkFiles(srcDir))
    if (JS.test(f) && !candidates.has(f) && !OLD_MANIFEST.test(f))
      keepRoot(f, "not in the bundle graph");

  // (b) references from the rest of dist and from functions/.
  const inLab = (f) => f.startsWith(labDir + sep);
  const jsDir = join(labDir, "js") + sep;
  const scan = (text, label) => {
    for (const rel of namedSourcePaths(text, base)) keepRoot(join(srcDir, rel), `${label}`);
  };
  const lenient = (f, text) => {
    // Relative imports from a non-bundled script (a worker, a page entry) that resolve into src/.
    if (!JS.test(f) || !(inLab(f) || text.includes(base.slice(1)))) return;
    let specs;
    try {
      specs = importSpecifiers(text, f);
      if (!inLab(f) || !f.startsWith(srcDir + sep)) {
        const { computed, fixed } = computedImports(text, f, base);
        for (const path of fixed)
          for (const rel of namedSourcePaths(path, base))
            keepRoot(join(srcDir, rel), `imported by ${toPosix(relative(dist, f))}`);
        if (computed.length && text.includes(`${base.slice(1)}/src/`) && !isAllowed(f))
          throw new Error(
            `${toPosix(relative(dist, f))} names ${base}/src/ and computes an import() path: it could load a pruned module`,
          );
      }
    } catch (error) {
      if (/computes an import/.test(error.message)) throw error;
      return;
    }
    for (const spec of specs) {
      const abs = spec.startsWith("/") ? join(dist, spec) : resolve(dirname(f), spec);
      if (abs.startsWith(srcDir + sep))
        keepRoot(abs.split("?")[0], `imported by ${toPosix(relative(dist, f))}`);
    }
  };
  // Vendored third-party bundles (whisper, onnxruntime) import their own wasm glue by URL and only mention lab paths in comments.
  const isAllowed = (f) =>
    toPosix(relative(labDir, f)) in RUNTIME_URL_IMPORTS || /[\\/]vendor[\\/]/.test(f);
  for (const f of walkFiles(dist)) {
    if (f.startsWith(jsDir) || candidates.has(f) || OLD_MANIFEST.test(f)) continue;
    if (f.startsWith(srcDir + sep) && JS.test(f)) continue; // handled as roots: their imports are followed below
    if (!TEXT.test(f.slice(f.lastIndexOf(sep) + 1)) && !/_(headers|redirects)$/.test(f)) continue;
    const text = readFileSync(f, "utf8");
    if (!text.includes("src/")) continue;
    scan(text, `named by ${toPosix(relative(dist, f))}`);
    lenient(f, text);
  }
  if (functionsDir && existsSync(functionsDir))
    for (const f of walkFiles(functionsDir))
      if (/\.m?js$/.test(f) && !/\.test\.m?js$/.test(f)) {
        // Absolute URL spellings only: a relative import from functions/ is bundled from the repo by wrangler, not fetched.
        const text = readFileSync(f, "utf8");
        for (const m of text.matchAll(
          new RegExp(
            `["'\`]${base.replace(/\//g, "\\/")}\\/src\\/([A-Za-z0-9_./@-]+?\\.m?js)`,
            "g",
          ),
        ))
          keepRoot(join(srcDir, m[1]), `named by ${toPosix(relative(dist, f))}`);
      }

  // (c) a bundled module that spells another module's URL as a string (new Worker(...), fetch) loads it by URL.
  for (const id of candidates) {
    const code = readFileSync(id, "utf8");
    if (!/\.m?js/.test(code)) continue;
    for (const s of urlStrings(code, id)) {
      const path = s.split(/[?#]/)[0];
      const abs = path.startsWith(`${base}/`)
        ? join(dist, path)
        : /^\.\.?\//.test(path)
          ? resolve(dirname(id), path)
          : null;
      if (abs && candidates.has(abs))
        keepRoot(abs, `named as a URL by ${toPosix(relative(srcDir, id))}`);
    }
  }

  // Close over imports of everything kept.
  const keep = new Set();
  const stack = [...why.keys()];
  while (stack.length) {
    const f = stack.pop();
    if (keep.has(f)) continue;
    keep.add(f);
    if (!JS.test(f) || !f.startsWith(srcDir + sep)) continue;
    let specs;
    try {
      specs = importsOfKept(readFileSync(f, "utf8"), f, { labDir, base });
    } catch (error) {
      throw new Error(`${toPosix(relative(dist, f))} is kept but ${error.message}`);
    }
    for (const spec of specs) {
      if (/^[a-z]+:/i.test(spec) || spec.startsWith("//")) continue;
      const abs = (spec.startsWith("/") ? join(dist, spec) : resolve(dirname(f), spec)).split(
        "?",
      )[0];
      if (abs.startsWith(srcDir + sep) && existsSync(abs) && !keep.has(abs)) {
        if (!why.has(abs)) why.set(abs, `imported by ${toPosix(relative(srcDir, f))}`);
        stack.push(abs);
      }
    }
  }

  let removed = 0;
  for (const f of candidates)
    if (!keep.has(f) && existsSync(f)) {
      if (!dryRun) rmSync(f);
      removed++;
    }
  if (dryRun)
    return {
      removed,
      kept: [...candidates].filter((f) => keep.has(f)).length,
      candidates: candidates.size,
      roots: why,
    };
  const dirs = [...new Set([...candidates].map((f) => dirname(f)))].sort(
    (a, b) => b.length - a.length,
  );
  for (const d of dirs) {
    for (let cur = d; cur.startsWith(srcDir + sep); cur = dirname(cur)) {
      if (!existsSync(cur) || readdirSync(cur).length) break;
      rmdirSync(cur);
    }
  }
  const keptCandidates = [...candidates].filter((f) => keep.has(f)).length;
  return { removed, kept: keptCandidates, candidates: candidates.size, roots: why };
}
