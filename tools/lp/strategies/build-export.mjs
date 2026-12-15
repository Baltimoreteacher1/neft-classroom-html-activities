// Builds lp/assets/strategies/export.bundle.js (Word + PowerPoint export for Strategy Studio resources) from
// client-export.mjs with vite, the same way conference-kit/build-browser-export.mjs builds the conference bundle.
//   node tools/lp/strategies/build-export.mjs          write the bundle
//   node tools/lp/strategies/build-export.mjs --check  fail if the committed bundle is stale
// One file (dynamic imports inlined) so the page loads it with a single same-origin import().
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ENTRY = path.join(ROOT, "tools/lp/strategies/client-export.mjs");
const OUTPUT = path.join(ROOT, "lp/assets/strategies/export.bundle.js");
const CHECK = process.argv.includes("--check");
const outDir = CHECK
  ? fs.mkdtempSync(path.join(os.tmpdir(), "lp-strategies-export-"))
  : path.dirname(OUTPUT);

try {
  await build({
    root: ROOT,
    configFile: false,
    logLevel: "error",
    publicDir: false,
    build: {
      lib: { entry: ENTRY, formats: ["es"], fileName: "export.bundle" },
      outDir,
      emptyOutDir: false,
      minify: true,
      target: "es2020",
      rollupOptions: { output: { codeSplitting: false } },
    },
  });
  const built = path.join(outDir, "export.bundle.js");
  const code = fs.readFileSync(built, "utf8");
  // pptxgenjs reads image files only when a slide adds an image by path; the deck never does. Node-only modules
  // must be stubbed, never shipped.
  for (const bad of ["node:fs", "node:https", 'require("fs")'])
    if (code.includes(bad)) throw new Error(`export bundle still references ${bad}`);
  if (CHECK) {
    if (!fs.existsSync(OUTPUT) || !fs.readFileSync(OUTPUT).equals(fs.readFileSync(built))) {
      console.error(
        "stale: lp/assets/strategies/export.bundle.js; run node tools/lp/strategies/build-export.mjs",
      );
      process.exitCode = 1;
    } else console.log("PASS Strategy Studio export bundle is fresh");
  } else
    console.log(
      `Built ${path.relative(ROOT, OUTPUT)} (${(fs.statSync(OUTPUT).size / 1024).toFixed(0)} KB)`,
    );
} finally {
  if (CHECK) fs.rmSync(outDir, { recursive: true, force: true });
}
