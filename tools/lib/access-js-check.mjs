// Invariants of a built dist/access-practice-lab/js bundle (tools/bundle-access-js.mjs). Used by the build itself
// (`--check`, and after bundling) and by tools/access-js-bundle.test.mjs. Returns a list of problems; empty = sound.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseAst } from "rolldown/parseAst";
import { walkAst } from "./access-js-plugin.mjs";

const CHUNK = /^(.+)\.([0-9a-f]{12})\.js$/;
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

function importsOf(code, file, problems) {
  const statics = [];
  const dynamicKeys = [];
  let ast;
  try {
    ast = parseAst(code, { sourceType: "module" }, file);
  } catch (error) {
    problems.push(`${file} does not parse: ${error.message.split("\n")[0]}`);
    return { statics, dynamicKeys };
  }
  walkAst(ast.body, (node) => {
    if (
      (node.type === "ImportDeclaration" ||
        node.type === "ExportNamedDeclaration" ||
        node.type === "ExportAllDeclaration") &&
      node.source
    )
      statics.push(node.source.value);
    if (node.type === "ImportExpression") {
      const src = code.slice(node.source.start, node.source.end);
      const key = /^self\.__lpc\[("[^"]+")\]$/.exec(src);
      if (key) dynamicKeys.push(JSON.parse(key[1]));
    }
  });
  return { statics, dynamicKeys };
}

export function checkBundle(dist) {
  const problems = [];
  const labDir = join(dist, "access-practice-lab");
  const jsDir = join(labDir, "js");
  if (!existsSync(join(jsDir, "bundle.json"))) return [`${jsDir}/bundle.json is missing`];
  const summary = JSON.parse(readFileSync(join(jsDir, "bundle.json"), "utf8"));
  const names = readdirSync(jsDir).filter((f) => f.endsWith(".js") && !f.startsWith("manifest-g"));
  const listed = summary.chunks.map((c) => c.name);
  for (const n of names) if (!listed.includes(n)) problems.push(`js/${n} is not in bundle.json`);
  for (const n of listed)
    if (!names.includes(n)) problems.push(`bundle.json lists missing js/${n}`);

  const codes = new Map();
  for (const name of names) {
    const bytes = readFileSync(join(jsDir, name));
    codes.set(name, bytes.toString("utf8"));
    const m = CHUNK.exec(name);
    if (!m) problems.push(`js/${name} does not match <name>.<hash12>.js`);
    else if (!sha(bytes).startsWith(m[2]))
      problems.push(`js/${name} does not match the SHA-256 of its bytes`);
  }

  // Imports resolve, and the dynamic-import table covers every key a chunk uses.
  const entryCode = codes.get(summary.entry);
  const tableMatch = entryCode && /^self\.__lpc=(\{[^}]*\});/.exec(entryCode);
  const table = Object.fromEntries(
    Object.entries(tableMatch ? JSON.parse(tableMatch[1]) : {}).map(([k, u]) => [
      k,
      u.replace(/^.*\//, ""),
    ]),
  );
  if (!tableMatch) problems.push(`entry ${summary.entry} does not start with the chunk table`);
  for (const [key, name] of Object.entries(table))
    if (!codes.has(name)) problems.push(`chunk table key ${key} names missing ${name}`);
  const reach = new Set();
  const stack = [summary.entry];
  while (stack.length) {
    const name = stack.pop();
    if (reach.has(name) || !codes.has(name)) continue;
    reach.add(name);
    const { statics, dynamicKeys } = importsOf(codes.get(name), name, problems);
    for (const spec of statics) {
      if (!spec.startsWith("./")) continue;
      if (!codes.has(spec.slice(2))) problems.push(`${name} statically imports missing ${spec}`);
      else stack.push(spec.slice(2));
    }
    for (const key of dynamicKeys) {
      if (!table[key])
        problems.push(`${name} dynamically imports ${key}, which the chunk table lacks`);
      else stack.push(table[key]);
    }
  }
  for (const name of names)
    if (!reach.has(name)) problems.push(`js/${name} is unreachable from the entry`);

  // Shell and worker.
  const index = readFileSync(join(labDir, "index.html"), "utf8");
  if (index !== readFileSync(join(labDir, "app-shell"), "utf8"))
    problems.push("app-shell differs from index.html");
  if (!index.includes("lab-js-bundle:begin")) problems.push("shell has no lab-js-bundle block");
  if (!index.includes(`/access-practice-lab/js/${summary.entry}`))
    problems.push("shell does not load the entry chunk");
  if (/^\s*<script type="importmap">/m.test(index))
    problems.push("bundled shell still carries the inline import map");
  if (/src=1|src-importmap|lpJs/.test(index))
    problems.push("bundled shell still has the ?src=1 switch");
  if (existsSync(join(labDir, "src-importmap.json")))
    problems.push("src-importmap.json is published but the shell no longer reads it");
  const sw = readFileSync(join(labDir, "sw.js"), "utf8");
  const core = /const PRECACHE_CORE = \[\n([\s\S]*?)\n\];/.exec(sw)?.[1] ?? "";
  for (const name of summary.critical)
    if (!core.includes(`/access-practice-lab/js/${name}`))
      problems.push(`sw.js core lacks critical chunk ${name}`);
  problems.push(...checkSourceModules(dist, labDir, sw, jsDir));

  // Offline pack manifests: every code row names a chunk whose size and hash are right.
  for (const file of readdirSync(jsDir).filter((f) => f.startsWith("manifest-g"))) {
    const text = readFileSync(join(jsDir, file), "utf8");
    const rows = JSON.parse(`[${/"code":\[\n([\s\S]*?)\n\],\n"files"/.exec(text)?.[1] ?? ""}]`);
    if (!rows.length) problems.push(`${file} has no code rows`);
    for (const [url, size, hash] of rows) {
      if (!url.startsWith("js/")) continue;
      const code = codes.get(url.slice(3));
      if (code === undefined) problems.push(`${file} names missing ${url}`);
      else if (Buffer.byteLength(code) !== size || sha(Buffer.from(code)).slice(0, 32) !== hash)
        problems.push(`${file} row for ${url} has the wrong size or hash`);
    }
  }
  return problems;
}

const labUrl = /\/access-practice-lab\/(src\/[A-Za-z0-9_./@-]+?\.m?js)(?![A-Za-z0-9_])/g;

/**
 * Every source module the build kept must exist and so must everything it imports; the worker's lists and the offline
 * pack manifests may only name source modules that still exist (a pruned module they name would 404 offline).
 */
function checkSourceModules(dist, labDir, sw, jsDir) {
  const problems = [];
  const srcDir = join(labDir, "src");
  const listed = new Set([...sw.matchAll(labUrl)].map((m) => m[1]));
  for (const rel of listed)
    if (!existsSync(join(labDir, rel))) problems.push(`sw.js lists ${rel}, which is not in dist`);
  for (const file of readdirSync(jsDir).filter((f) => f.startsWith("manifest-g")))
    for (const m of readFileSync(join(jsDir, file), "utf8").matchAll(/"(src\/[^"?]+\.m?js)/g))
      if (!existsSync(join(labDir, m[1])))
        problems.push(`${file} names ${m[1]}, which is not in dist`);
  const stack = [srcDir];
  while (stack.length) {
    const dir = stack.pop();
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const f = join(dir, entry.name);
      if (entry.isDirectory()) stack.push(f);
      else if (/\.m?js$/.test(f)) {
        let specs = [];
        try {
          specs = staticSpecifiers(readFileSync(f, "utf8"), f);
        } catch {
          continue;
        }
        for (const spec of specs) {
          if (!/^\.\.?\/|^\/access-practice-lab\//.test(spec)) continue;
          const target = spec.startsWith("/") ? join(dist, spec) : join(dir, spec);
          if (!existsSync(target.split("?")[0]))
            problems.push(`${f.slice(dist.length + 1)} imports ${spec}, which is not in dist`);
        }
      }
    }
  }
  return problems;
}

function staticSpecifiers(code, file) {
  const out = [];
  walkAst(parseAst(code, { sourceType: "module" }, file).body, (node) => {
    if (
      (node.type === "ImportDeclaration" ||
        node.type === "ExportNamedDeclaration" ||
        node.type === "ExportAllDeclaration" ||
        (node.type === "ImportExpression" && node.source.type === "Literal")) &&
      node.source
    )
      out.push(node.source.value);
  });
  return out;
}
