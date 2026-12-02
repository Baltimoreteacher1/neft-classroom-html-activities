// Chunk building for tools/bundle-access-js.mjs: bundle with rolldown, then give every chunk a name that is the
// SHA-256 prefix of its final bytes.
//
// Naming is solvable because the chunk graph is made acyclic on purpose:
//   - static imports between chunks must form a DAG (checked), so each chunk is hashed after the chunks it imports;
//   - dynamic imports (route views, which do form cycles: a view links to another view) never carry a file name.
//     They become `import(self.__lpc["key"])`, and the table `self.__lpc` lives in the entry chunk, which is hashed last.
// A returning visitor therefore gets either the old entry with the old table and old chunks, or the new entry with the
// new table and new chunks: a chunk name is a content address, so the two can never mix.
import { createHash } from "node:crypto";
import { join, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";
import { rolldown } from "rolldown";
import { parseAst } from "rolldown/parseAst";
import { accessJsPlugin, walkAst } from "./access-js-plugin.mjs";

export const HASH_LENGTH = 12;
export const JS_URL = "/access-practice-lab/js";
export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function run({ dist, labDir, entry, codeSplitting }) {
  const graph = new Map();
  const bundle = await rolldown({
    input: { main: entry },
    logLevel: "silent",
    plugins: [accessJsPlugin({ dist, labDir, graph })],
  });
  const { output } = await bundle.generate({
    format: "esm",
    entryFileNames: "[name].js",
    chunkFileNames: "[name].js",
    minify: true,
    codeSplitting,
  });
  await bundle.close();
  return { output, graph };
}

const closure = (graph, start) => {
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    for (const id of graph.get(stack.pop())?.static ?? [])
      if (graph.has(id) && !seen.has(id)) {
        seen.add(id);
        stack.push(id);
      }
  }
  return seen;
};

/**
 * Routes whose first load is worth a fixed chunk layout. An activity page is the usual way into the lab (a teacher's
 * link, a student's bookmark), and by default its code arrives as ~35 fragments, one per set of routes that share each
 * module. For these views the modules only they use form one chunk and the modules they share with other routes form
 * one more, so the route loads in a handful of requests. The cost is that a route sharing a few of those modules loads
 * the common chunk whole; tools/access-js-bundle.test.mjs pins the measured trade.
 */
export const PROFILE_ROUTES = ["src/views/activity.js"];

/**
 * Pass 1 reads the module graph; pass 2 bundles with the entry's static closure forced into one "boot" chunk, so the
 * first paint of any route fetches the entry plus one boot chunk instead of a waterfall of shared fragments.
 */
export async function buildChunks({ dist, labDir }) {
  const entry = join(labDir, "src/main.js");
  const first = await run({ dist, labDir, entry, codeSplitting: true });
  const boot = closure(first.graph, entry);
  boot.delete(entry);
  // How many dynamic-import roots reach each module through static imports.
  const roots = new Set();
  for (const { dynamic } of first.graph.values())
    for (const id of dynamic) if (first.graph.has(id)) roots.add(id);
  const reachedBy = new Map();
  for (const root of roots)
    for (const id of closure(first.graph, root)) reachedBy.set(id, (reachedBy.get(id) ?? 0) + 1);
  const groups = [
    {
      name: "boot",
      test: (id) => boot.has(id),
      priority: 10,
      includeDependenciesRecursively: false,
    },
  ];
  for (const route of PROFILE_ROUTES) {
    const start = join(labDir, route);
    if (!first.graph.has(start))
      throw new Error(`profile route ${route} is not in the module graph`);
    const own = [...closure(first.graph, start)].filter((id) => id !== entry && !boot.has(id));
    const only = new Set(own.filter((id) => reachedBy.get(id) === 1));
    const common = new Set(own.filter((id) => reachedBy.get(id) > 1));
    const name = route.replace(/^src\/views\//, "").replace(/\.js$/, "");
    groups.push(
      {
        name: `route-${name}`,
        test: (id) => only.has(id),
        priority: 6,
        includeDependenciesRecursively: false,
      },
      {
        name: `common-${name}`,
        test: (id) => common.has(id),
        priority: 5,
        includeDependenciesRecursively: false,
      },
    );
  }
  const { output, graph } = await run({ dist, labDir, entry, codeSplitting: { groups } });
  return { output: output.filter((o) => o.type === "chunk"), graph, boot };
}

/** Top-level (not inside a function) dynamic imports run while their chunk is evaluated, before the table exists. */
function evaluationTimeImports(code) {
  const found = [];
  const visit = (node, inFunction) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach((n) => visit(n, inFunction));
    if (typeof node.type === "string") {
      if (node.type === "ImportExpression" && !inFunction) found.push(node.start);
      if (/Function/.test(node.type)) inFunction = true;
    }
    for (const key in node) if (key !== "parent") visit(node[key], inFunction);
  };
  visit(parseAst(code, { sourceType: "module" }).body, false);
  return found;
}

/** The string an import() argument spells, when it is a plain string or a template without expressions. */
const literalValue = (node) =>
  node.type === "Literal"
    ? node.value
    : node.type === "TemplateLiteral" && node.expressions.length === 0
      ? node.quasis[0].value.cooked
      : null;

function replaceSpans(code, edits) {
  let out = code;
  for (const [start, end, text] of edits.sort((a, b) => b[0] - a[0]))
    out = out.slice(0, start) + text + out.slice(end);
  return out;
}

/**
 * @param {import("rolldown").RolldownChunk[]} chunks
 * @returns {{ files: Map<string, {name, key, code, bytes, hash, file, static: string[], dynamic: string[], modules: string[]}>, entry: string, table: object }}
 */
export function finalizeChunks(chunks) {
  const byFile = new Map(chunks.map((c) => [c.fileName, c]));
  const entryChunk = chunks.find((c) => c.isEntry);
  if (!entryChunk) throw new Error("bundle has no entry chunk");
  const keyOf = (fileName) => fileName.replace(/\.js$/, "");

  // Static graph must be acyclic and must not point at the entry.
  const order = [];
  const state = new Map();
  const visit = (file, trail) => {
    if (state.get(file) === 2) return;
    if (state.get(file) === 1)
      throw new Error(`static chunk import cycle: ${[...trail, file].slice(-4).join(" > ")}`);
    state.set(file, 1);
    for (const dep of byFile.get(file).imports) {
      if (!byFile.has(dep)) throw new Error(`${file} imports unknown chunk ${dep}`);
      if (dep === entryChunk.fileName)
        throw new Error(`${file} statically imports the entry chunk`);
      visit(dep, [...trail, file]);
    }
    state.set(file, 2);
    order.push(file);
  };
  for (const c of chunks) if (!c.isEntry) visit(c.fileName, []);
  visit(entryChunk.fileName, []);

  const finalName = new Map();
  const out = new Map();
  const table = {};
  for (const file of order) {
    const chunk = byFile.get(file);
    const isEntry = chunk.isEntry;
    const edits = [];
    walkAst(parseAst(chunk.code, { sourceType: "module" }).body, (node) => {
      if (
        (node.type === "ImportDeclaration" ||
          node.type === "ExportNamedDeclaration" ||
          node.type === "ExportAllDeclaration") &&
        node.source &&
        byFile.has(node.source.value.replace(/^\.\//, ""))
      ) {
        const dep = node.source.value.replace(/^\.\//, "");
        edits.push([node.source.start, node.source.end, JSON.stringify(`./${finalName.get(dep)}`)]);
      } else if (
        node.type === "ImportExpression" &&
        byFile.has(String(literalValue(node.source)).replace(/^\.\//, ""))
      ) {
        const dep = String(literalValue(node.source)).replace(/^\.\//, "");
        edits.push([node.start, node.end, `import(self.__lpc[${JSON.stringify(keyOf(dep))}])`]);
        table[keyOf(dep)] = null;
      }
    });
    let code = replaceSpans(chunk.code, edits);
    out.set(file, { chunk, code, isEntry });
    if (!isEntry) {
      const hash = sha256(code).slice(0, HASH_LENGTH);
      finalName.set(file, `${keyOf(file).replace(/[^\w-]/g, "-")}.${hash}.js`);
    }
  }
  // Table values are final names; the entry chunk carries the table and is hashed last.
  for (const key of Object.keys(table)) {
    const name = finalName.get(`${key}.js`);
    if (!name) throw new Error(`dynamic import of ${key} has no chunk`);
    table[key] = name;
  }
  const sortedTable = Object.fromEntries(
    Object.keys(table)
      .sort()
      .map((k) => [k, table[k]]),
  );
  const entryEntry = out.get(entryChunk.fileName);
  const urlTable = Object.fromEntries(
    Object.entries(sortedTable).map(([k, n]) => [k, `${JS_URL}/${n}`]),
  );
  entryEntry.code = `self.__lpc=${JSON.stringify(urlTable)};${entryEntry.code}`;
  finalName.set(entryChunk.fileName, `main.${sha256(entryEntry.code).slice(0, HASH_LENGTH)}.js`);

  // Chunks in the entry's static closure evaluate before the entry body assigns the table.
  const bootFiles = new Set();
  const stack = [...entryChunk.imports];
  while (stack.length) {
    const f = stack.pop();
    if (bootFiles.has(f)) continue;
    bootFiles.add(f);
    stack.push(...byFile.get(f).imports);
  }
  for (const f of bootFiles) {
    const early = evaluationTimeImports(out.get(f).code);
    if (early.length)
      throw new Error(
        `${f}: a dynamic import() runs while the boot chunk loads, before the chunk table exists`,
      );
  }

  const files = new Map();
  for (const [file, { chunk, code }] of out) {
    const name = finalName.get(file);
    files.set(name, {
      name,
      key: keyOf(file),
      code,
      bytes: Buffer.byteLength(code),
      gzip: gzipSync(code).length,
      hash: sha256(code).slice(0, HASH_LENGTH),
      file,
      static: chunk.imports.map((d) => finalName.get(d)),
      dynamic: [
        ...new Set(
          (chunk.dynamicImports || []).filter((d) => byFile.has(d)).map((d) => finalName.get(d)),
        ),
      ],
      modules: Object.keys(chunk.modules).map((m) => resolve(m)),
    });
  }
  return { files, entry: finalName.get(entryChunk.fileName), table: sortedTable };
}

/** Static closure of chunk file names from `start` (inclusive). */
export function staticClosure(files, start) {
  const seen = new Set();
  const stack = [start];
  while (stack.length) {
    const name = stack.pop();
    if (seen.has(name)) continue;
    seen.add(name);
    for (const dep of files.get(name).static) stack.push(dep);
  }
  return seen;
}

export const labRelative = (id, dist) =>
  id
    .slice(dist.length + 1)
    .split(sep)
    .join("/");
