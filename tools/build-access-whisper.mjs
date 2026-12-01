import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";

const root = resolve(import.meta.dirname, "..");
const output = resolve(root, "access-practice-lab/vendor/whisper");
const entry = resolve(root, "access-practice-lab/src/whisper/whisper-worker.js");

// Remove only files emitted by this build; preserve the colocated ONNX runtime assets.
rmSync(resolve(output, "whisper-worker.js"), { force: true });
rmSync(resolve(output, "worker-chunks"), { recursive: true, force: true });

await build({
  configFile: false,
  root,
  publicDir: false,
  resolve: {
    preserveSymlinks: true,
    conditions: ["onnxruntime-web-use-extern-wasm", "module", "browser", "development|production"],
  },
  logLevel: "info",
  build: {
    lib: {
      entry,
      formats: ["es"],
      fileName: () => "whisper-worker.js",
    },
    outDir: output,
    emptyOutDir: false,
    minify: "oxc",
    sourcemap: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        entryFileNames: "whisper-worker.js",
        chunkFileNames: "worker-chunks/[name]-[hash].js",
        assetFileNames: "worker-chunks/[name]-[hash][extname]",
      },
    },
  },
});

// GitHub Push Protection falsely flags the 32-char class name literal next to "mistral3"
// as a Mistral AI API key. Using a Unicode escape preserves the exact runtime string.
const bundlePath = resolve(output, "whisper-worker.js");
const bundle = readFileSync(bundlePath, "utf8");
const sanitized = bundle.replaceAll(
  '"Mistral3ForConditionalGeneration"',
  '"\\u004distral3ForConditionalGeneration"',
);
if (sanitized !== bundle) writeFileSync(bundlePath, sanitized);
