// Loads a unit review page's scripts headlessly (no DOM) so tests can call its
// generators and checkers. Shared by the tools/unit-review-*.test.mjs files.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const UNITS = [2, 3, 4, 5, 6, 7, 8, 9];
export const readRoot = (path) => readFileSync(join(ROOT, path), "utf8");
export const pagePath = (u) => `curriculum/unit-${u}-adventure-review/index.html`;

/** Inline scripts of a page, in order, plus the src of every external script. */
export function pageScripts(u) {
  const html = readRoot(pagePath(u));
  return [...html.matchAll(/<script(?: src="([^"]+)")?>\n?([\s\S]*?)<\/script>/g)].map((m) => ({
    src: m[1] || null,
    code: m[2],
  }));
}

export function sandbox(storage = new Map()) {
  const window = {
    RX_CONFIG: {},
    console,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    document: { addEventListener() {}, getElementById: () => null, createElement: () => ({}) },
    navigator: {},
    setTimeout,
    clearTimeout,
  };
  window.window = window;
  window.globalThis = window;
  return vm.createContext(window);
}

/**
 * Run a page in a sandbox. `externals` also runs the page's skill-review data and
 * logic scripts (never the UI, which needs a DOM). The boot script only registers
 * a DOMContentLoaded listener, so nothing renders.
 */
export function loadUnit(u, { externals = false, storage } = {}) {
  const ctx = sandbox(storage);
  for (const s of pageScripts(u)) {
    if (s.src) {
      const path = s.src.split("?")[0].replace(/^\//, "");
      if (!externals || !path.includes("/skill-review/") || path.endsWith("ui.js")) continue;
      vm.runInContext(readRoot(path), ctx, { filename: path });
    } else {
      vm.runInContext(s.code, ctx, { filename: pagePath(u) });
    }
  }
  return ctx;
}

/** Probe one generator. Returns the question object. */
export function make(ctx, key, seed, opts = {}) {
  const { RX } = ctx;
  return RX.G.make(key, RX.R.make(seed), opts);
}
