// Shared same-origin lazy loader and attribution registry for vendored open-source runtimes.
// Zero third-party network requests: every runtime is self-hosted under /assets/vendor or /games/vendor.

export const OSS_VENDOR_REGISTRY = Object.freeze({
  echarts: {
    name: "Apache ECharts",
    version: "6.1.0",
    license: "Apache-2.0",
    licensePath: "/assets/vendor/echarts-6.1.0/LICENSE",
    noticePath: "/assets/vendor/echarts-6.1.0/NOTICE",
    scriptPath: "/assets/vendor/echarts-6.1.0/echarts.common.min.js",
    globalName: "echarts",
    upstream: "https://github.com/apache/echarts",
  },
  inkjs: {
    name: "inkjs",
    version: "2.4.0",
    license: "MIT",
    licensePath: "/assets/vendor/inkjs-2.4.0/LICENSE",
    modulePath: "/assets/vendor/inkjs-2.4.0/ink-full.mjs",
    scriptPath: "/assets/vendor/inkjs-2.4.0/ink-full.js",
    globalName: "inkjs",
    upstream: "https://github.com/y-lohse/inkjs",
  },
  three: {
    name: "three.js",
    version: "0.160.0",
    license: "MIT",
    licensePath: "/assets/vendor/three-0.160.0/build/three.module.js",
    modulePath: "/assets/vendor/three-0.160.0/build/three.module.js",
    globalName: "THREE",
    upstream: "https://github.com/mrdoob/three.js",
  },
  pdfmake: {
    name: "pdfmake",
    version: "0.2.20",
    license: "MIT",
    licensePath: "/assets/vendor/pdfmake-0.2.20/LICENSE",
    scriptPath: "/assets/vendor/pdfmake-0.2.20/pdfmake.min.js",
    fontsPath: "/assets/vendor/pdfmake-0.2.20/vfs_fonts.js",
    globalName: "pdfMake",
    upstream: "https://github.com/bpampuch/pdfmake",
  },
  phaser: {
    name: "Phaser",
    version: "3.80.1",
    license: "MIT",
    licensePath: "/games/vendor/phaser/LICENSE.md",
    scriptPath: "/games/vendor/phaser/phaser-3.80.1.min.js",
    globalName: "Phaser",
    upstream: "https://github.com/phaserjs/phaser",
  },
  pdfjs: {
    name: "PDF.js",
    version: "3.11.174",
    license: "Apache-2.0",
    licensePath: "/assets/vendor/pdfjs-3.11.174.LICENSE",
    scriptPath: "/assets/vendor/pdfjs-3.11.174.min.js",
    workerPath: "/assets/vendor/pdfjs-3.11.174.worker.min.js",
    globalName: "pdfjsLib",
    upstream: "https://github.com/mozilla/pdf.js",
  },
});

const pendingScripts = new Map();
const pendingModules = new Map();

function loadClassicScript(src, globalCheck) {
  if (typeof globalThis !== "undefined" && globalCheck && globalCheck()) {
    return Promise.resolve(globalCheck());
  }
  if (typeof document === "undefined") {
    return Promise.reject(new Error(`Cannot load browser script ${src} outside a DOM context.`));
  }
  if (pendingScripts.has(src)) return pendingScripts.get(src);

  const promise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-lp-vendor="${src}"]`);
    if (existing) {
      if (globalCheck && globalCheck()) {
        resolve(globalCheck());
        return;
      }
      existing.addEventListener("load", () => resolve(globalCheck ? globalCheck() : true), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.lpVendor = src;
    script.onload = () => {
      const value = globalCheck ? globalCheck() : true;
      if (!value) {
        pendingScripts.delete(src);
        reject(new Error(`Loaded ${src}, but expected global was not initialized.`));
        return;
      }
      resolve(value);
    };
    script.onerror = () => {
      pendingScripts.delete(src);
      reject(new Error(`Failed to load same-origin vendor script: ${src}`));
    };
    document.head.appendChild(script);
  });

  pendingScripts.set(src, promise);
  return promise;
}

export function loadECharts() {
  const entry = OSS_VENDOR_REGISTRY.echarts;
  return loadClassicScript(entry.scriptPath, () => globalThis.echarts);
}

export async function loadInkJS() {
  const entry = OSS_VENDOR_REGISTRY.inkjs;
  if (pendingModules.has("inkjs")) return pendingModules.get("inkjs");
  const p = (async () => {
    if (typeof globalThis !== "undefined" && globalThis.inkjs) return globalThis.inkjs;
    try {
      const mod = await import(entry.modulePath);
      return mod.default || mod;
    } catch {
      return loadClassicScript(entry.scriptPath, () => globalThis.inkjs);
    }
  })();
  pendingModules.set("inkjs", p);
  return p;
}

/** The self-hosted three.js ES module (loaded only when a student opens a 3D view). */
export function loadThree() {
  if (!pendingModules.has("three")) {
    pendingModules.set("three", import(OSS_VENDOR_REGISTRY.three.modulePath));
  }
  return pendingModules.get("three");
}

export async function loadPdfMake() {
  const entry = OSS_VENDOR_REGISTRY.pdfmake;
  if (pendingModules.has("pdfmake")) return pendingModules.get("pdfmake");
  const p = (async () => {
    const pdfMake = await loadClassicScript(entry.scriptPath, () => globalThis.pdfMake);
    // pdfmake 3.x registers the fonts through addVirtualFileSystem() and exposes no `vfs` property to wait for;
    // the fonts file leaves its table in the global `vfs`, which is the signal that it ran.
    await loadClassicScript(entry.fontsPath, () => globalThis.vfs?.["Roboto-Regular.ttf"]);
    return pdfMake;
  })();
  pendingModules.set("pdfmake", p);
  return p;
}

export function loadPhaser() {
  const entry = OSS_VENDOR_REGISTRY.phaser;
  return loadClassicScript(entry.scriptPath, () => globalThis.Phaser);
}

export function getVendorAttributionList() {
  return Object.values(OSS_VENDOR_REGISTRY).map((item) => ({
    name: item.name,
    version: item.version,
    license: item.license,
    licensePath: item.licensePath,
    upstream: item.upstream,
  }));
}
