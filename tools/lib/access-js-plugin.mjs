// Bundler plugin for the ACCESS Practice Lab JavaScript build (tools/bundle-access-js.mjs).
// Source modules are untouched; these transforms run on the dist copy only and make the lab's own conventions
// visible to the bundler:
//   - import(`./dir/${name}.js`) and import(`${BASE}/src/dir/${name}.js`) become a static map of literal imports;
//   - any other non-literal import() is a build error, unless it is a documented runtime-URL import below;
//   - import.meta.url keeps resolving against the module's own source URL;
//   - absolute and cross-origin specifiers stay external, and the offline pack manifests stay out of the bundle
//     (the build rewrites them from the chunk list, so their rows name chunks, not source modules).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { parseAst } from "rolldown/parseAst";

const toPosix = (p) => p.split(sep).join("/");
const isTest = (f) => /\.(test|spec)\.(m?js|cjs|ts)$/.test(f);

/**
 * import() calls whose argument is a runtime URL of a file outside src/ (a vendored runtime or a shared asset).
 * They are never lab modules, so the bundler leaves them as written. File (relative to the lab folder) -> why it is safe.
 * tools/access-js-bundle.test.mjs checks the vendor registry paths are absolute /assets or /games URLs.
 */
export const RUNTIME_URL_IMPORTS = {
  "src/studio-video-mount.js": 'const PLAYER = "/assets/studio-video/studio-video.js"',
  "src/platform/vendor-loader.js": "entry.modulePath from OSS_VENDOR_REGISTRY (/assets/vendor/...)",
  "src/domain-studios/three-scene.js":
    "THREE_URL is a same-origin vendored module under /assets/vendor/",
  "src/views/home-pathfinder.js":
    "/lp/assets/pathfinder.js?v=<hash from /lp/assets/pathfinder-data.json>",
  "src/word-hunt/camera.js":
    "VISION_BUNDLE is the vendored MediaPipe module under /access-practice-lab/vendor/mediapipe/, loaded only after the camera starts",
  "src/views/activity.js":
    'const ARCHITECT = "/lp/assets/worlds/architect.js" (the Idea Architect, kept a variable so offline packs leave it out)',
};

/** Walk an ESTree without descending into `parent` links. */
export function walkAst(node, visit) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const n of node) walkAst(n, visit);
    return;
  }
  if (typeof node.type === "string" && visit(node) === false) return;
  for (const key in node) if (key !== "parent") walkAst(node[key], visit);
}

const listModules = (dir, head, suffix) =>
  readdirSync(dir)
    .filter(
      (f) =>
        f.startsWith(head) && f.endsWith(suffix) && !isTest(f) && statSync(join(dir, f)).isFile(),
    )
    .sort();

/**
 * Rewrite template dynamic imports into static maps. Two shapes exist in the lab:
 *   import(`./dir/${name}.js`)              (relative to the file)
 *   import(`${BASE}/src/dir/${name}.js`)    (BASE is "/access-practice-lab", src/util.js)
 * A name with no matching file rejects exactly like the failed import it replaces.
 */
export function expandDynamicImports(code, file, { labDir, base }) {
  const ast = parseAst(code, { sourceType: "module" }, file);
  const labRelative = toPosix(relative(labDir, file));
  const edits = [];
  walkAst(ast.body, (node) => {
    if (node.type !== "ImportExpression" || node.source.type === "Literal") return;
    const src = node.source;
    const fail = (why) => {
      throw new Error(
        `${labRelative}: import() of a computed path at offset ${node.start}: ${why}`,
      );
    };
    if (src.type !== "TemplateLiteral") {
      if (labRelative in RUNTIME_URL_IMPORTS) return;
      fail("use a string literal so the bundler can follow it");
    }
    const quasis = src.quasis.map((q) => q.value.cooked);
    let dir;
    let head;
    let suffix;
    let keyOf;
    if (src.expressions.length === 1 && /^\.\.?\//.test(quasis[0]) && !quasis[0].includes("${")) {
      const cut = quasis[0].lastIndexOf("/") + 1;
      dir = resolve(dirname(file), quasis[0].slice(0, cut));
      head = quasis[0].slice(cut);
      suffix = quasis[1];
      keyOf = (name) => posix.join(quasis[0].slice(0, cut), name).replace(/^(?!\.)/, "./");
    } else if (
      src.expressions.length === 2 &&
      src.expressions[0].type === "Identifier" &&
      src.expressions[0].name === "BASE" &&
      quasis[0] === "" &&
      quasis[1].startsWith("/")
    ) {
      const cut = quasis[1].lastIndexOf("/") + 1;
      dir = join(labDir, quasis[1].slice(1, cut));
      head = quasis[1].slice(cut);
      suffix = quasis[2];
      keyOf = (name) => `${base}${quasis[1].slice(0, cut)}${name}`;
    } else fail("template shape is not one the bundler can expand");
    const names = listModules(dir, head, suffix);
    if (!names.length) fail(`template matches no file in ${toPosix(relative(labDir, dir))}`);
    const spec = (name) => {
      const p = toPosix(relative(dirname(file), join(dir, name)));
      return p.startsWith(".") ? p : `./${p}`;
    };
    const map = names
      .map((n) => `${JSON.stringify(keyOf(n))}: () => import(${JSON.stringify(spec(n))})`)
      .join(", ");
    edits.push([
      node.start,
      node.end,
      `((m, k) => (m[k] ? m[k]() : Promise.reject(new Error("Unknown module: " + k))))({${map}}, ${code.slice(src.start, src.end)})`,
    ]);
    return false;
  });
  let out = code;
  for (const [start, end, text] of edits.sort((a, b) => b[0] - a[0]))
    out = out.slice(0, start) + text + out.slice(end);
  return out;
}

/** The `export const BASE = "..."` value of src/util.js: the template expansion above assumes it. */
export function readBase(labDir) {
  const m = /export const BASE = "([^"]+)"/.exec(readFileSync(join(labDir, "src/util.js"), "utf8"));
  if (!m) throw new Error("src/util.js no longer exports a literal BASE");
  return m[1];
}

/**
 * @param {{dist: string, labDir: string, manifestUrl: (id: string) => string, graph?: Map}} options
 *   graph (optional) receives module id -> { static: string[], dynamic: string[] } as modules are parsed.
 */
export function accessJsPlugin({ dist, labDir, graph }) {
  const base = readBase(labDir);
  const manifestRe = /[\\/]src[\\/]offline[\\/]manifest-g[\w-]+\.js$/;
  return {
    name: "access-js",
    resolveId(id, importer) {
      if (!importer) return null;
      if (/^(https?:)?\/\//.test(id) || (id.startsWith("/") && !id.startsWith(dist)))
        return { id, external: true };
      // "./manifest-g3-5.js" from src/offline/pack-client.js: left as a runtime import of the rewritten manifest.
      if (/^\.\/manifest-g[\w-]+\.js$/.test(id) && /[\\/]src[\\/]offline[\\/]/.test(importer))
        return { id: `${base}/js/${id.slice(2)}`, external: true };
      return null;
    },
    transform(code, id) {
      if (!id.startsWith(dist + sep) || manifestRe.test(id)) return null;
      let out = expandDynamicImports(code, id, { labDir, base });
      // A module that resolves files against its own URL keeps doing so from inside a chunk.
      if (out.includes("import.meta.url")) {
        const own = `/${toPosix(relative(dist, id))}`;
        out = out.replaceAll(
          "import.meta.url",
          `new URL(${JSON.stringify(own)}, location.origin).href`,
        );
      }
      return out === code ? null : { code: out };
    },
    moduleParsed(info) {
      graph?.set(info.id, { static: info.importedIds, dynamic: info.dynamicallyImportedIds });
    },
  };
}
