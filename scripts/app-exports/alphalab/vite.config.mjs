// Build the AlphaLab Research & Model Intelligence app (AI Studio export) into the static site.
// Source of truth: scripts/app-exports/alphalab/src. Output (committed): access-teacher/predictive/research/
// Rebuild with: npm run build:alphalab
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: here,
  base: "/access-teacher/predictive/research/",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: resolve(here, "../../../access-teacher/predictive/research"),
    emptyOutDir: true,
    target: "es2020",
    chunkSizeWarningLimit: 1200,
  },
});
