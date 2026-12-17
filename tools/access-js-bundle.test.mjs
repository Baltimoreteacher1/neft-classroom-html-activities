// The ACCESS Practice Lab JavaScript bundle (tools/bundle-access-js.mjs), built into a dist-shaped fixture and
// checked as a browser would meet it: every dynamic import resolves, no module is in two chunks, every chunk name
// matches its bytes, the worker lists exactly the shell's critical chunks, the source modules the chunks contain are
// pruned except those something outside the bundle loads by URL, and the checks themselves fail when a chunk is damaged. The real-browser half is access-js-bundle-e2e.mjs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { bundleAccessJs } from "./bundle-access-js.mjs";
import { checkBundle } from "./lib/access-js-check.mjs";
import { makeFixtureDist, patchFile, REPO } from "./lib/access-js-fixture.mjs";
import { expandDynamicImports, RUNTIME_URL_IMPORTS } from "./lib/access-js-plugin.mjs";
import { rewriteWorker } from "./lib/access-js-shell.mjs";

const roots = [];
let bundle;
let dist;
let lab;
let realLab;
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

before(async () => {
  ({ dist, root: roots[0] } = makeFixtureDist({ patch: addOutsideConsumer }));
  lab = join(dist, "access-practice-lab");
  realLab = join(realpathSync(dist), "access-practice-lab");
  bundle = await bundleAccessJs({ root: roots[0], dist, defaultMode: "bundle" });
});
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

// A page outside the lab that imports lab modules at their own URL (access-teacher/workspace-start.js does this in prod).
function addOutsideConsumer(d) {
  mkdirSync(join(d, "access-teacher"), { recursive: true });
  writeFileSync(
    join(d, "access-teacher/consumer.js"),
    'import { resetDevice } from "/access-practice-lab/src/start/device-reset.js";\nexport default resetDevice;\n',
  );
}

const read = (...p) => readFileSync(join(lab, ...p), "utf8");

test("a bundle-default build passes its own consistency check", () => {
  assert.deepEqual(checkBundle(dist), []);
  assert.ok(bundle.chunks.length > 300, "the lab splits into hundreds of lazy chunks");
});

test("every dynamic-import target in main.js resolves to a chunk, and every chunk is reachable", () => {
  // The entry source is pruned from dist; the repo copy is what the bundle was built from.
  const main = readFileSync(join(REPO, "access-practice-lab/src/main.js"), "utf8");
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

test("the shell loads the entry chunk directly: no import map, no ?src=1 switch, no src-importmap.json", () => {
  const html = read("index.html");
  assert.equal(html, read("app-shell"));
  assert.ok(!/^\s*<script type="importmap">/m.test(html), "no per-module import map in the shell");
  assert.ok(!/src=1|lpJs|__lpMode/.test(html), "the ?src=1 rollback switch is gone");
  assert.ok(!existsSync(join(lab, "src-importmap.json")));
  assert.match(
    html,
    /<script type="module" src="\/access-practice-lab\/js\/main\.[0-9a-f]{12}\.js"><\/script>/,
  );
  assert.ok(html.indexOf("lab-js-bundle:begin") < html.indexOf("/access-practice-lab/js/main."));
});

test("bundled source modules are pruned; a module an outside page imports stays with its imports", () => {
  const p = bundle.pruned;
  assert.ok(p.removed > 1000, `pruned ${p.removed} loose modules`);
  assert.equal(p.removed + p.kept, p.candidates);
  const kept = (rel) => existsSync(join(lab, rel));
  assert.ok(kept("src/start/device-reset.js"), "the outside consumer's import is kept");
  assert.ok(!kept("src/views/home.js"), "a view only the bundle loads is gone");
  assert.ok(kept("src/main.js") === false, "the entry source is gone (the shell loads the chunk)");
  assert.deepEqual(checkBundle(dist), [], "every kept module and everything it imports exists");
  // The offline manifests and worker lists name only files that exist.
  const missing = checkBundle(dist).filter((m) => /not in dist/.test(m));
  assert.deepEqual(missing, []);
});

test("a kept module that needs a pruned file fails the check", () => {
  const f = join(lab, "src/start/device-reset.js");
  const original = readFileSync(f, "utf8");
  writeFileSync(f, `import "./no-such-module.js";\n${original}`);
  assert.ok(checkBundle(dist).some((m) => /no-such-module\.js, which is not in dist/.test(m)));
  writeFileSync(f, original);
  assert.deepEqual(checkBundle(dist), []);
});

test('defaultMode "src" skips the whole step: source shell, import map and every source file stay', async () => {
  const fixture = makeFixtureDist();
  roots.push(fixture.root);
  const before = readFileSync(join(fixture.dist, "access-practice-lab/index.html"), "utf8");
  const r = await bundleAccessJs({ root: fixture.root, dist: fixture.dist, defaultMode: "src" });
  assert.match(r.skipped, /source shell kept/);
  assert.equal(readFileSync(join(fixture.dist, "access-practice-lab/index.html"), "utf8"), before);
  assert.ok(existsSync(join(fixture.dist, "access-practice-lab/src/views/home.js")));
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
  const labDir = join(REPO, "access-practice-lab");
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
    // the three-scene vendored module, the activity view's Idea Architect at /lp/assets/worlds/architect.js (2026-12-14),
    // and Word Hunt's vendored MediaPipe bundle (2026-12-16)
    Object.keys(RUNTIME_URL_IMPORTS).length === 6,
    "runtime-URL imports are an explicit allowlist",
  );
});
