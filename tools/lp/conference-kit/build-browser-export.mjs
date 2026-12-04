import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ENTRY = path.join(ROOT, "tools/lp/conference-kit/client-docx.mjs");
const OUTPUT = path.join(ROOT, "lp/assets/conference-docx-export.bundle.js");
const CHECK = process.argv.includes("--check");
const outDir = CHECK
  ? fs.mkdtempSync(path.join(os.tmpdir(), "lp-conference-export-"))
  : path.dirname(OUTPUT);

try {
  await build({
    root: ROOT,
    configFile: false,
    logLevel: "error",
    publicDir: false,
    build: {
      lib: {
        entry: ENTRY,
        formats: ["es"],
        fileName: "conference-docx-export.bundle",
      },
      outDir,
      emptyOutDir: false,
      minify: true,
      target: "es2020",
    },
  });

  const built = path.join(outDir, "conference-docx-export.bundle.js");
  if (CHECK) {
    if (!fs.existsSync(OUTPUT) || !fs.readFileSync(OUTPUT).equals(fs.readFileSync(built))) {
      console.error("stale: lp/assets/conference-docx-export.bundle.js; run npm run build:lp");
      process.exitCode = 1;
    } else {
      console.log("PASS conference DOCX browser bundle is fresh");
    }
  } else {
    console.log(`Built ${path.relative(ROOT, OUTPUT)}`);
  }
} finally {
  if (CHECK) fs.rmSync(outDir, { recursive: true, force: true });
}
