// The ACCESS Practice Lab JavaScript bundle (tools/bundle-access-js.mjs), built into a dist-shaped fixture and
// checked as a browser would meet it: every dynamic import resolves, no module is in two chunks, every chunk name
// matches its bytes, the worker lists exactly the shell's critical chunks, the shell can still fall back to the source
// modules, and the checks themselves fail when a chunk is damaged. The real-browser half is access-js-bundle-e2e.mjs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { bundleAccessJs } from "./bundle-access-js.mjs";
import { checkBundle } from "./lib/access-js-check.mjs";
import { makeFixtureDist, patchFile } from "./lib/access-js-fixture.mjs";
import { expandDynamicImports, RUNTIME_URL_IMPORTS } from "./lib/access-js-plugin.mjs";
import { rewriteWorker } from "./lib/access-js-shell.mjs";

const roots = [];
const src = {};
let bundle;
let dist;
let lab;
let realLab;
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

before(async () => {
  ({ dist, root: roots[0] } = makeFixtureDist());
  lab = join(dist, "access-practice-lab");
  realLab = join(realpathSync(dist), "access-practice-lab");
  bundle = await bundleAccessJs({ root: roots[0], dist, defaultMode: "bundle" });
  const second = makeFixtureDist();
  roots[1] = second.root;
  src.dist = second.dist;
  src.bundle = await bundleAccessJs({ root: second.root, dist: second.dist, defaultMode: "src" });
});
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

const read = (...p) => readFileSync(join(lab, ...p), "utf8");

test("a bundle-default build passes its own consistency check", () => {
  assert.deepEqual(checkBundle(dist), []);
  assert.ok(bundle.chunks.length > 300, "the lab splits into hundreds of lazy chunks");
});

test("every dynamic-import target in main.js resolves to a chunk, and every chunk is reachable", () => {
  const main = readFileSync(join(lab, "src/main.js"), "utf8");
  const targets = [...main.matchAll(/import\("(\.\/[^"]+)"\)/g)].map((m) =>
    join(realLab, "src", m[1]),
  );
  assert.ok(targets.length > 60, "VIEW_LOADERS lists the route views");
  for (const target of targets)
    assert.ok(bundle.moduleChunk.has(target), `${target} is in no chunk`);
  // checkBundle walks static imports and the chunk table from the entry and fails on unreachable chunks.
  assert.deepEqual(
    checkBundle(dist).filter((p) => /unreachable|missing/.test(p)),
    [],
  );
});

test("no module appears in two chunks (one instance of every module)", () => {
  const seen = new Map();
  for (const f of bundle.files.values())
    for (const id of f.modules) {
      assert.ok(!seen.has(id), `${id} is in ${seen.get(id)} and ${f.name}`);
      seen.set(id, f.name);
    }
  assert.ok(seen.size > 1000);
});

test("every chunk name carries the SHA-256 prefix of its final bytes, and the shell loads a real entry", () => {
  for (const f of bundle.files.values()) {
    const bytes = readFileSync(join(lab, "js", f.name));
    assert.match(f.name, /^[\w-]+\.[0-9a-f]{12}\.js$/);
    assert.equal(
      f.name.split(".").at(-2),
      sha(bytes).slice(0, 12),
      `${f.name} does not match its bytes`,
    );
  }
  assert.ok(read("index.html").includes(`/access-practice-lab/js/${bundle.entry}`));
});

test("the worker installs the entry and its boot chunks and warms every other chunk", () => {
  const sw = read("sw.js");
  const core = /const PRECACHE_CORE = \[\n([\s\S]*?)\n\];/.exec(sw)[1];
  const more = /const PRECACHE_MORE = \[\n([\s\S]*?)\n\];/.exec(sw)[1];
  for (const name of bundle.critical) assert.ok(core.includes(`/js/${name}`), `core lacks ${name}`);
  for (const name of bundle.homeOnly)
    assert.ok(core.includes(`/js/${name}`), `core lacks home chunk ${name}`);
  const inCore = new Set([...bundle.critical, ...bundle.homeOnly]);
  for (const f of bundle.files.values())
    if (!inCore.has(f.name)) assert.ok(more.includes(`/js/${f.name}`), `warm list lacks ${f.name}`);
  // A source module the bundle replaced is never installed or warmed (it would download twice). Modules outside the
  // entry's graph (other pages import them by URL) keep their existing offline entries.
  const bundled = new Set(
    [...bundle.moduleChunk.keys()].map((id) => id.slice(realpathSync(dist).length)),
  );
  for (const url of [...core.matchAll(/"([^"?]+)/g), ...more.matchAll(/"([^"?]+)/g)].map(
    (m) => m[1],
  ))
    assert.ok(!bundled.has(url), `${url} is bundled and still listed`);
  assert.ok(/const BUILD_HASH = "[0-9a-f]{12}";/.test(sw));
});

// The worker saves a build's files once, so the shipped build hash must move whenever the source hash does (lesson
// content and pictures change without touching the shell or the entry chunk).
test("the shipped build hash carries the source build hash, which covers content and pictures", () => {
  const shipped = (sourceHash) =>
    rewriteWorker(
      `const BUILD_HASH = "${sourceHash}";\nconst PRECACHE_CORE = [\n  "/a.css",\n];\nconst PRECACHE_MORE = [\n  "/b.css",\n];\n`,
      { bundledPaths: new Set(), core: [], more: [], buildSeed: "same shell and entry" },
    ).buildHash;
  assert.notEqual(shipped("aaaaaaaaaaaa"), shipped("bbbbbbbbbbbb"));
  assert.equal(shipped("aaaaaaaaaaaa"), shipped("aaaaaaaaaaaa"));
});

test("the bundle default drops the inline import map and keeps the ?src=1 rollback", () => {
  const html = read("index.html");
  assert.equal(html, read("app-shell"));
  assert.ok(
    !/^\s*<script type="importmap">/m.test(html),
    "no per-module import map in the production shell",
  );
  const map = JSON.parse(read("src-importmap.json")).imports;
  assert.ok(map["/access-practice-lab/src/main.js"]);
  assert.ok(Object.keys(map).length > 1000);
  // The rollback switch, the preloads and the entry loader are all present and ordered before the first module.
  assert.match(html, /\[\?&\]src=1/);
  assert.match(
    html,
    /self\.__lpMode==="bundle"\?"\/access-practice-lab\/js\/main\.[0-9a-f]{12}\.js"/,
  );
  assert.ok(html.indexOf("lab-js-bundle:begin") < html.indexOf('self.__lpMode==="bundle"?'));
  assert.ok(read("src/main.js").length > 0, "source modules stay in dist for the rollback");
});

test("the source default keeps the shell's import map and the worker's source lists", () => {
  const html = readFileSync(join(src.dist, "access-practice-lab/index.html"), "utf8");
  assert.ok(/^\s*<script type="importmap">/m.test(html));
  assert.ok(html.includes('m="src"'));
  const sw = readFileSync(join(src.dist, "access-practice-lab/sw.js"), "utf8");
  assert.ok(/\/access-practice-lab\/src\/main\.js\?v=/.test(sw));
  assert.ok(!/\/access-practice-lab\/js\//.test(sw.split("/* build:end */")[0]));
  assert.deepEqual(checkBundle(src.dist), []);
});

test("offline pack manifests name chunks with the right size and hash", () => {
  const manifest = read("js/manifest-g3-5.js");
  assert.ok(/\["js\/[\w-]+\.[0-9a-f]{12}\.js",\d+,"[0-9a-f]{32}"\]/.test(manifest));
  assert.ok(!/"src\/[^"]+\.js\?v=/.test(manifest), "no source-module rows remain");
  assert.ok(/"content\/units\/g3-5\.json"/.test(manifest), "data rows are kept");
});

test("a build is deterministic and a second run on a bundled dist is a no-op", async () => {
  const again = makeFixtureDist();
  roots.push(again.root);
  const second = await bundleAccessJs({
    root: again.root,
    dist: again.dist,
    defaultMode: "bundle",
  });
  assert.deepEqual([...second.files.keys()].sort(), [...bundle.files.keys()].sort());
  const skipped = await bundleAccessJs({ root: roots[0], dist, defaultMode: "bundle" });
  assert.equal(skipped.skipped, "already bundled");
});

test("a chunk whose bytes change, vanish or lose its table entry is reported", () => {
  const victim = bundle.chunks.find((c) => c.name.startsWith("route-activity"));
  const file = join(lab, "js", victim.name);
  const original = readFileSync(file);
  writeFileSync(file, Buffer.concat([original, Buffer.from("/* tampered */")]));
  assert.ok(checkBundle(dist).some((p) => p.includes(victim.name) && /SHA-256/.test(p)));
  writeFileSync(file, original);
  assert.deepEqual(checkBundle(dist), []);
  rmSync(file);
  assert.ok(checkBundle(dist).some((p) => /missing/.test(p)));
  writeFileSync(file, original);
  assert.deepEqual(checkBundle(dist), []);
  const sw = join(lab, "sw.js");
  const swText = readFileSync(sw, "utf8");
  writeFileSync(sw, swText.replaceAll(`/access-practice-lab/js/${bundle.entry}`, "/x"));
  assert.ok(checkBundle(dist).some((p) => /sw\.js core lacks/.test(p)));
  writeFileSync(sw, swText);
  assert.deepEqual(checkBundle(dist), []);
});

test("a computed import() path is a build error, and a template import expands to a literal map", async () => {
  const fixture = makeFixtureDist({
    patch: (d) =>
      patchFile(
        d,
        "access-practice-lab/src/brand.js",
        "export",
        "const bad = (n) => import(n);\nexport",
      ),
  });
  roots.push(fixture.root);
  await assert.rejects(
    bundleAccessJs({ root: fixture.root, dist: fixture.dist, defaultMode: "bundle" }),
    /computed path/,
  );
  const labDir = join(dist, "access-practice-lab");
  const out = expandDynamicImports(
    "export const f = (id) => import(`./specs/${id}.js`);",
    join(labDir, "src/math-language/diagnose.js"),
    {
      labDir,
      base: "/access-practice-lab",
    },
  );
  assert.match(out, /"\.\/specs\/[\w.-]+\.js": \(\) => import\("\.\/specs\//);
  assert.ok(
    // studio video, vendor loader, the home flow charts' versioned /lp/assets/pathfinder.js (2026-12-06),
    // and the activity view's Idea Architect at /lp/assets/worlds/architect.js (2026-12-14)
    Object.keys(RUNTIME_URL_IMPORTS).length === 4,
    "runtime-URL imports are an explicit allowlist",
  );
});
