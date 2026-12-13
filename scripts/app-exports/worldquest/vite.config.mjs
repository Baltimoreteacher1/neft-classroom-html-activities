// Build the WorldQuest (AI Studio export) React app into the static site.
// Source of truth: scripts/app-exports/worldquest/src (copied from the export package).
// Output: access-practice-lab/future-language/worldquest/ (committed, served by Cloudflare Pages).
// Rebuild with: npm run build:worldquest
import { cpSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, "../../../access-practice-lab/future-language/worldquest");

// The export resolves artwork as /src/assets/images/<file> through its runtime base path.
// Copy the image folder so those absolute URLs resolve under the mount path.
const copySourceAssets = {
  name: "copy-source-assets",
  apply: "build",
  closeBundle(error) {
    if (error) return;
    const from = resolve(here, "src/assets");
    if (!existsSync(from)) return;
    cpSync(from, resolve(outDir, "src/assets"), { recursive: true, force: true });
  },
};

export default defineConfig({
  root: here,
  base: "/access-practice-lab/future-language/worldquest/",
  plugins: [react(), tailwindcss(), copySourceAssets],
  build: {
    outDir,
    emptyOutDir: true,
    target: "es2020",
    chunkSizeWarningLimit: 1200,
  },
});
