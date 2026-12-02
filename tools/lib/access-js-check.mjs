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
  const hasMap = /^\s*<script type="importmap">/m.test(index);
  if (summary.mode === "bundle") {
    if (hasMap) problems.push("bundle-default shell still carries the inline import map");
    const mapFile = join(labDir, "src-importmap.json");
    if (!existsSync(mapFile))
      problems.push("src-importmap.json (the ?src=1 rollback map) is missing");
    else if (
      !JSON.parse(readFileSync(mapFile, "utf8")).imports?.["/access-practice-lab/src/main.js"]
    )
      problems.push("src-importmap.json has no src/main.js entry");
  } else if (!hasMap) problems.push("source-default shell lost its inline import map");
  const sw = readFileSync(join(labDir, "sw.js"), "utf8");
  const core = /const PRECACHE_CORE = \[\n([\s\S]*?)\n\];/.exec(sw)?.[1] ?? "";
  if (summary.mode === "bundle") {
    for (const name of summary.critical)
      if (!core.includes(`/access-practice-lab/js/${name}`))
        problems.push(`sw.js core lacks critical chunk ${name}`);
    if (/\/access-practice-lab\/src\/[^"]+\.js/.test(core))
      problems.push("sw.js core still lists source modules");
  } else if (/\/access-practice-lab\/js\//.test(sw.split("/* build:end */")[0] ?? ""))
    problems.push("source-default sw.js lists bundle chunks");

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
