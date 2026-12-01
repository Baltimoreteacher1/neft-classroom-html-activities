#!/usr/bin/env node
// Bundle only the Three.js classes the cause-effect prototype uses into one self-hosted ES module (offline, CSP 'self').
// Reads access-practice-lab/prototypes/cause-effect/vendor/three-entry.js; writes three-core.js. Three.js is MIT.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { build } from "vite";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const dir = `${ROOT}access-practice-lab/prototypes/cause-effect/vendor/`;
const version = JSON.parse(
  fs.readFileSync(`${ROOT}node_modules/three/package.json`, "utf8"),
).version;
await build({
  root: ROOT,
  configFile: false,
  logLevel: "warn",
  publicDir: false,
  build: {
    emptyOutDir: false,
    outDir: dir,
    minify: true,
    target: "es2020",
    lib: { entry: `${dir}three-entry.js`, formats: ["es"], fileName: () => "three-core.js" },
    rollupOptions: {
      output: {
        banner: `/* three@${version} (MIT, https://github.com/mrdoob/three.js), tree-shaken; see LICENSE-three.txt */`,
      },
    },
  },
});
fs.copyFileSync(`${ROOT}node_modules/three/LICENSE`, `${dir}LICENSE-three.txt`);
const raw = fs.readFileSync(`${dir}three-core.js`);
console.log(`three@${version}: ${raw.length} bytes, ${zlib.gzipSync(raw).length} bytes gzip`);
