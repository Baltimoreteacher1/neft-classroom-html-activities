// The site-wide access profile (lp/assets/a11y-profile.js): schema and validation, migration of every older
// per-tool key, apply and reset, device defaults, theme contrast, and that every surface loads it first in <head>.
// Browser behavior is checked by tools/a11y-profile-browser.mjs.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { profilePages } from "./lib/a11y-profile-pages.mjs";
import { contrast, isForbiddenHue, parseColor } from "./lib/color-math.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const SCRIPT = read("lp/assets/a11y-profile.js");

/** Run the real classic script against a fake page. `media` lists the queries that match. */
function boot({ storage = {}, media = [], blocked = false } = {}) {
  const attrs = new Map();
  const store = { ...storage };
  const events = {};
  const root = {
    setAttribute: (k, v) => attrs.set(k, String(v)),
    removeAttribute: (k) => attrs.delete(k),
    toggleAttribute: (k, on) => (on ? attrs.set(k, "") : attrs.delete(k)),
    hasAttribute: (k) => attrs.has(k),
  };
  const localStorage = blocked
    ? {
        getItem() {
          throw new Error("blocked");
        },
        setItem() {
          throw new Error("blocked");
        },
        removeItem() {},
      }
    : {
        getItem: (k) => (k in store ? store[k] : null),
        setItem: (k, v) => {
          store[k] = String(v);
        },
        removeItem: (k) => {
          delete store[k];
        },
      };
  const window = {
    localStorage,
    matchMedia: (q) => ({ matches: media.includes(q) }),
    addEventListener: (type, fn) => (events[type] = fn),
  };
  const document = {
    documentElement: root,
    currentScript: null,
    head: null,
    addEventListener() {},
  };
  window.document = document;
  vm.runInNewContext(SCRIPT, { window, document, JSON, Object, Math, Number, isFinite, Promise });
  return { api: window.lpA11y, attrs, store, events, window };
}

test("every lpA11y call the other files make exists", () => {
  const { api } = boot();
  const sources = [
    "lp/assets/a11y-panel.js",
    "lp/assets/a11y-extras.js",
    "lp/assets/lib.js",
    "access-practice-lab/src/store.js",
    "access-practice-lab/src/main.js",
    "access-practice-lab/src/comfort.js",
    "access-practice-lab/src/speech.js",
  ]
    .map(read)
    .join("\n");
  const provided = new Set([
    ...Object.keys(api),
    "speak",
    "speakChunks",
    "stopSpeaking",
    "toggleReadPage",
    "isReading",
    "supported",
    "showPanel",
  ]);
  const used = new Set([...sources.matchAll(/\b(?:lpA11y|A)\??\.([a-zA-Z]+)/g)].map((m) => m[1]));
  const missing = [...used].filter((k) => !provided.has(k));
  assert.deepEqual(missing, []);
});

test("defaults: nothing stored, nothing applied", () => {
  const { api, attrs } = boot();
  assert.equal(api.get().size, 100);
  assert.equal(api.get().rate, 0.9);
  assert.equal(attrs.size, 0);
});

test("set validates, saves one versioned key and applies attributes", () => {
  const { api, attrs, store } = boot();
  api.set({
    size: 130,
    line: "airy",
    letter: "roomy",
    font: "friendly",
    theme: "paper",
    ruler: true,
  });
  assert.equal(attrs.get("data-a11y-size"), "130");
  assert.equal(attrs.get("data-a11y-line"), "airy");
  assert.equal(attrs.get("data-a11y-letter"), "roomy");
  assert.equal(attrs.get("data-a11y-font"), "friendly");
  assert.equal(attrs.get("data-a11y-theme"), "paper");
  assert.ok(attrs.has("data-a11y-ruler"));
  const saved = JSON.parse(store["lp:a11y"]);
  assert.equal(saved.v, 1);
  assert.equal(saved.size, 130);
  assert.deepEqual(Object.keys(store), ["lp:a11y"]);
});

test("invalid values are refused and never stored", () => {
  const { api, store } = boot();
  api.set({ size: 999, theme: "neon", rate: "fast", voice: 5, ruler: "yes", nope: 1 });
  assert.equal(store["lp:a11y"], undefined);
  api.set({ rate: 9 });
  assert.equal(api.get().rate, 1.4);
  api.set({ rate: 0.1 });
  assert.equal(api.get().rate, 0.6);
  api.set({ voice: "x".repeat(200) });
  assert.equal(api.get().voice, "");
});

test("reset removes the key and every attribute; subscribers hear about it", () => {
  const { api, attrs, store } = boot();
  const heard = [];
  api.subscribe((_profile, changed) => heard.push(changed.join(",")));
  api.set({ size: 150, theme: "dark" });
  api.reset();
  assert.equal(store["lp:a11y"], undefined);
  assert.equal(attrs.size, 0);
  assert.deepEqual(heard, ["size,theme", "size,theme"]);
});

test("corrupt or unversioned storage falls back to defaults", () => {
  for (const bad of ["{not json", '"str"', '{"v":2,"size":150}', '{"size":150}']) {
    const { api, attrs } = boot({ storage: { "lp:a11y": bad } });
    assert.equal(api.get().size, 100, bad);
    assert.equal(attrs.size, 0, bad);
  }
});

test("blocked storage still works for the page", () => {
  const { api, attrs } = boot({ blocked: true });
  api.set({ size: 115 });
  assert.equal(attrs.get("data-a11y-size"), "115");
});

test("device requests seed defaults until the person chooses", () => {
  const seeded = boot({ media: ["(prefers-reduced-motion: reduce)", "(prefers-contrast: more)"] });
  assert.equal(seeded.attrs.get("data-a11y-motion"), "reduce");
  assert.equal(seeded.attrs.get("data-a11y-theme"), "contrast");
  assert.equal(seeded.api.get().theme, "default", "the stored choice is still unset");
  seeded.api.set({ theme: "default" });
  assert.equal(
    seeded.attrs.has("data-a11y-theme"),
    false,
    "an explicit choice wins over the device",
  );
  const forced = boot({ media: ["(forced-colors: active)"] });
  assert.equal(forced.attrs.get("data-a11y-theme"), "contrast");
});

test("migration: the front layer's old Display settings", () => {
  const { api, attrs, store } = boot({
    storage: {
      "lp:display": JSON.stringify({
        size: "24",
        theme: "dark",
        font: "readable",
        spacing: "roomy",
        ruler: "on",
        tapHear: "on",
      }),
      "lp:voice": JSON.stringify("Samantha"),
      "lp:rate": JSON.stringify(1.1),
    },
  });
  const p = api.get();
  assert.equal(p.size, 130);
  assert.equal(p.theme, "dark");
  assert.equal(p.font, "friendly");
  assert.equal(p.line, "roomy");
  assert.equal(p.letter, "roomy");
  assert.ok(p.ruler && p.tap);
  assert.equal(p.voice, "Samantha");
  assert.equal(p.rate, 1.1);
  assert.equal(attrs.get("data-a11y-theme"), "dark");
  assert.ok(JSON.parse(store["lp:a11y"]));
  for (const k of ["lp:display", "lp:voice", "lp:rate"])
    assert.equal(k in store, false, `${k} removed`);
});

test("migration: ACCESS Practice Lab comfort and prefs", () => {
  const prefs = JSON.stringify({
    lang: "es",
    textSize: 1.15,
    rate: 0.75,
    readingVoice: "Paulina",
    readingVoiceEs: "Monica",
    band: "6-8",
  });
  const { api, store } = boot({
    storage: {
      "accessPracticeLab:v1:comfort": JSON.stringify({
        theme: "calm",
        lh: "airy",
        ls: "roomy",
        ruler: true,
        calm: true,
      }),
      "accessPracticeLab:v1:prefs": prefs,
    },
  });
  const p = api.get();
  assert.equal(p.theme, "calm");
  assert.equal(p.line, "airy");
  assert.equal(p.letter, "roomy");
  assert.equal(p.reduceMotion, true);
  assert.equal(p.size, 115);
  assert.equal(p.rate, 0.75);
  assert.equal(p.voice, "Paulina");
  assert.equal(p.voiceEs, "Monica");
  assert.equal("accessPracticeLab:v1:comfort" in store, false);
  assert.equal(
    store["accessPracticeLab:v1:prefs"],
    prefs,
    "shared prefs (language, band) are left alone",
  );
});

test("migration: Teacher Hub display flags and the Language Studio easy-read toggle", () => {
  const hub = boot({
    storage: {
      "bcpssTeachers:v1:comfort": JSON.stringify({
        largeText: true,
        highContrast: true,
        roomySpacing: true,
        readingRuler: true,
        calmMotion: true,
        lowBandwidth: true,
      }),
    },
  });
  const p = hub.api.get();
  assert.deepEqual(
    [p.size, p.theme, p.line, p.ruler, p.reduceMotion],
    [130, "contrast", "roomy", true, true],
  );
  assert.ok("bcpssTeachers:v1:comfort" in hub.store, "low-bandwidth shares that key, so it stays");
  const studio = boot({ storage: { "bcpss-studio:prefs:readable": "true" } });
  assert.equal(studio.api.get().font, "friendly");
  assert.equal("bcpss-studio:prefs:readable" in studio.store, false);
});

test("migration runs once: a saved profile is not overwritten by leftover old keys", () => {
  const { api } = boot({
    storage: {
      "lp:a11y": JSON.stringify({ v: 1, size: 90 }),
      "lp:display": JSON.stringify({ size: "24" }),
    },
  });
  assert.equal(api.get().size, 90);
});

test("another tab's change is picked up", () => {
  const { api, events, store, attrs } = boot();
  store["lp:a11y"] = JSON.stringify({ v: 1, theme: "dark" });
  events.storage({ key: "lp:a11y" });
  assert.equal(api.get().theme, "dark");
  assert.equal(attrs.get("data-a11y-theme"), "dark");
});

// ── contrast: every theme's text, link, focus and status colors against its backgrounds ─────────────────
const css = read("lp/assets/a11y-profile.css");
function themeTokens(name) {
  const block = css.match(new RegExp(`:root\\[data-a11y-theme="${name}"\\]\\s*\\{([^}]*)\\}`))[1];
  return Object.fromEntries(
    [...block.matchAll(/--a11y-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [
      m[1],
      parseColor(m[2]),
    ]),
  );
}
const PAIRS = [
  ["text", ["bg", "surface", "surface-2", "surface-3", "tint"], 4.5],
  ["muted", ["bg", "surface", "surface-2", "surface-3"], 4.5],
  ["link", ["bg", "surface", "surface-2"], 4.5],
  ["error", ["bg", "surface", "tint"], 4.5],
  ["success", ["bg", "surface", "tint"], 4.5],
  ["on-primary", ["primary"], 4.5],
  ["primary", ["bg", "surface"], 3],
  ["focus", ["bg", "surface"], 3],
  ["line-strong", ["bg", "surface"], 3],
];
for (const theme of ["dark", "paper", "calm", "contrast"]) {
  test(`theme ${theme}: contrast pairs meet WCAG AA and no token is violet`, () => {
    const t = themeTokens(theme);
    const floor = theme === "contrast" ? 7 : 1;
    for (const [fg, bgs, min] of PAIRS)
      for (const bg of bgs) {
        const need = Math.max(min, fg === "text" || fg === "muted" || fg === "link" ? floor : min);
        const ratio = contrast(t[fg], t[bg]);
        assert.ok(ratio >= need, `${theme}: ${fg} on ${bg} is ${ratio.toFixed(2)}, needs ${need}`);
      }
    for (const [name, color] of Object.entries(t))
      assert.equal(isForbiddenHue(color), false, `${theme} --a11y-${name} is violet`);
  });
}

test("high-contrast colors match the design-token palette the validator checks", () => {
  const tokens = JSON.parse(read("engine/design/tokens.json"));
  const hc = themeTokens("contrast");
  const expect = { hcLink: hc.link, hcError: hc.error, hcSuccess: hc.success, hcInk: hc.text };
  for (const [key, color] of Object.entries(expect)) {
    assert.ok(tokens.palette[key], `engine/design/tokens.json palette.${key} is missing`);
    const p = parseColor(tokens.palette[key]);
    assert.deepEqual(
      [p.r, p.g, p.b],
      [color.r, color.g, color.b],
      `${key} differs from the CSS theme`,
    );
    assert.ok(
      tokens.contrastPairs.some((x) => x.fg === key && x.bg === "white" && x.min >= 7),
      `${key} needs a 7:1 pair on white`,
    );
  }
});

// ── every surface loads the profile first, so there is no flash of the default settings ────────────────
const TAGS =
  /<head(?:\s[^>]*)?>\s*<link rel="stylesheet" href="\/lp\/assets\/a11y-profile\.css(?:\?v=[0-9a-f]+)?" ?\/?>\s*(?:<link rel="stylesheet" href="\/lp\/assets\/site\.css[^>]*>\s*)?<script src="\/lp\/assets\/a11y-profile\.js(?:\?v=[0-9a-f]+)?"><\/script>/;
const firstScriptOrSheet = (html) => {
  const head = html.slice(0, html.indexOf("</head>"));
  return [...head.matchAll(/<(link rel="stylesheet"|script)[^>]*>/g)].map((m) => m[0]);
};
test("hand-authored pages, generated front pages and app mounts put the profile first in <head>", () => {
  const pages = [...profilePages(ROOT)];
  const walk = (dir) =>
    readdirSync(join(ROOT, dir), { recursive: true })
      .filter((f) => f.endsWith(".html"))
      .map((f) => `${dir}/${f}`);
  pages.push(...walk("lp"), ...walk("language-studio"), ...walk("language-adventures"));
  assert.ok(pages.length > 250, `only ${pages.length} pages found`);
  const bad = [];
  for (const page of pages) {
    const html = read(page);
    const tags = firstScriptOrSheet(html);
    const at = tags.findIndex((t) => t.includes("a11y-profile.js"));
    const sheet = tags.findIndex((t) => t.includes("a11y-profile.css"));
    const firstOther = tags.findIndex(
      (t) => !t.includes("a11y-profile") && !t.includes("site.css"),
    );
    if (at < 0 || sheet < 0 || (firstOther >= 0 && firstOther < at)) bad.push(page);
    else if (!TAGS.test(html) && !page.startsWith("lp/")) bad.push(`${page} (tags not first)`);
  }
  assert.deepEqual(bad, []);
});

test("the profile script is a classic script, no inline styles are written, and old controls are gone", () => {
  for (const f of ["a11y-profile.js", "a11y-extras.js", "a11y-panel.js"]) {
    const src = read(`lp/assets/${f}`);
    assert.equal(
      /setAttribute\(\s*["']style["']|\.cssText|\.style\.(?!setProperty)/.test(src),
      false,
      `${f} writes an inline style`,
    );
    assert.equal(/\bimport\s|\bexport\s/.test(src), false, `${f} must stay a classic script`);
  }
  assert.ok(read("lp/assets/a11y-profile.js").length < 12000, "the head script grew past 12 KB");
  const gone = [
    ["lp/assets/site.js", /lp:display|setRuler|data-open-display/],
    ["lp/assets/lib.js", /store\.get\("(voice|rate)"/],
    ["access-practice-lab/src/comfort.js", /COMFORT_KEY|comfortTheme/],
    ["access-practice-lab/index.html", /accessPracticeLab:v1:comfort/],
    ["bcpss-teachers/bcpss-teachers.js", /is-large-text|syncReadingRuler/],
  ];
  for (const [file, re] of gone)
    assert.equal(re.test(read(file)), false, `${file} still carries an old control`);
});

test("Lexend (the reading-friendly font) is self-hosted, subset and recorded in the license audit", () => {
  const font = css.match(/url\((\/assets\/fonts\/lexend-[0-9a-f]+\.woff2)\)/)[1];
  assert.ok(
    readFileSync(join(ROOT, "public", font)).length < 45000,
    "Latin subset should stay under 45 KB",
  );
  assert.equal(
    /https?:\/\//.test(css.replace(/\/\*[\s\S]*?\*\//g, "")),
    false,
    "no third-party font or asset request",
  );
  assert.match(
    read("docs/language-page/oss-license-audit-2026-11-30.md"),
    /Lexend[^\n]*SIL Open Font License/,
  );
});
