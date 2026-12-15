// Builds lp/assets/strategies/lesson/offline.bundle.js, the player a downloaded lesson carries inside its one HTML file.
//   node tools/lp/lesson/build-player.mjs          write it
//   node tools/lp/lesson/build-player.mjs --check  fail if the committed file is stale
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const OUTPUT = path.join(ROOT, "lp/assets/strategies/lesson/offline.bundle.js");
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "lp-lesson-player-"));
try {
  await build({
    root: ROOT,
    configFile: false,
    logLevel: "error",
    publicDir: false,
    build: {
      lib: {
        entry: path.join(ROOT, "tools/lp/lesson/offline-entry.mjs"),
        formats: ["iife"],
        name: "LessonPlayer",
        fileName: () => "offline.bundle.js",
      },
      outDir,
      minify: true,
      target: "es2020",
    },
  });
  const code = fs.readFileSync(path.join(outDir, "offline.bundle.js"), "utf8");
  if (/<\/script/i.test(code)) throw new Error("the player text would close its own script tag");
  if (/\bfetch\(|XMLHttpRequest|import\(/.test(code))
    throw new Error("the offline player must not use the network");
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(OUTPUT) || fs.readFileSync(OUTPUT, "utf8") !== code) {
      console.error("stale: run node tools/lp/lesson/build-player.mjs");
      process.exitCode = 1;
    } else console.log("PASS offline lesson player is fresh");
  } else {
    fs.writeFileSync(OUTPUT, code);
    console.log(`Built offline.bundle.js (${(code.length / 1024).toFixed(0)} KB)`);
  }
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
