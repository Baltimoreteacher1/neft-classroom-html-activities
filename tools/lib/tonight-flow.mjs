// Tonight flow checks: pure functions over the flow's inputs, so the gate (tools/validate-tonight-flow.mjs) and its
// broken-fixture tests (tools/validate-tonight-flow.test.mjs) run the SAME code. Every check returns strings that begin
// with a stable code, so a test can prove the gate names the defect it exists for.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as engine from "@eduwonderlab/engine/core/tonight/tonight.js";
import registry from "../../shared/flags/registry.js";
import { REPO_ROOT } from "./curriculum-source.mjs";

export const FLAG_KEY = "family_tonight_flow";
const MIN_PAGES = 150;
/** Strings whose Spanish is legitimately the same characters as the English (a unit, a code, a template). */
const SAME_IN_SPANISH = new Set([
  "minutes",
  "lang_en_short",
  "lang_es_short",
  "lang_both_short",
  "peek_shown",
]);

const read = (rel) => readFileSync(join(REPO_ROOT, rel), "utf8");
const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 10);

/** Everything the checks read, gathered once from the repo. */
export async function loadInputs() {
  const { TONIGHT_URL, tonightFiles } = await import("../../scripts/lib/homework-tonight.mjs");
  const dir = join(REPO_ROOT, "assets/homework");
  const onDisk = Object.fromEntries(
    readdirSync(dir)
      .filter((n) => /^homework-(core|tonight)-[0-9a-f]{10}\.bundle\.js$/.test(n))
      .map((n) => [n, readFileSync(join(dir, n), "utf8")]),
  );
  const pages = readdirSync(join(REPO_ROOT, "lessons"))
    .filter((l) => existsSync(join(REPO_ROOT, "lessons", l, "homework.html")))
    .map((lesson) => ({ lesson, html: read(`lessons/${lesson}/homework.html`) }));
  return {
    engine,
    flag: registry.flags.find((f) => f.key === FLAG_KEY),
    strings: JSON.parse(read("data/tonight-flow/strings.json")).strings,
    runtime: read("scripts/lib/homework-tonight-js.mjs"),
    css: read("scripts/lib/homework-tonight.css"),
    tonightUrl: TONIGHT_URL,
    builtBundle: tonightFiles(),
    onDisk,
    pages,
    spec: existsSync(join(REPO_ROOT, "docs/specs/tonight-flow.md")),
  };
}

const placeholders = (s) =>
  [...String(s).matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(",");

function checkFlag({ flag }) {
  if (!flag) return [`FLAG_MISSING: ${FLAG_KEY} is not registered in shared/flags/registry.js`];
  const out = [];
  if (flag.default !== false)
    out.push(`FLAG_ON: ${FLAG_KEY} must default to false (it ships dark)`);
  if (flag.killSwitch !== true) out.push(`FLAG_NO_KILLSWITCH: ${FLAG_KEY} needs killSwitch: true`);
  if (flag.sendsStudentContent !== false)
    out.push(`FLAG_EGRESS: ${FLAG_KEY} must not send student content`);
  return out;
}

function checkEngine({ engine: e }) {
  const out = [];
  const dark = e.flowEnabled({ param: null, stored: null, flag: false });
  if (dark !== false)
    out.push(
      "ENGINE_DEFAULT: the flow is on for a device that has chosen nothing while the flag is off",
    );
  if (e.flowEnabled({ param: "on", stored: null, flag: false }) !== true)
    out.push("ENGINE_PREVIEW: ?tonight=on does not turn the flow on");
  if (e.flowEnabled({ param: null, stored: "off", flag: true }) !== false)
    out.push("ENGINE_OPTOUT: a device's own off does not beat the flag");
  if (e.flowEnabled({ param: "off", stored: "on", flag: true }) !== false)
    out.push("ENGINE_PARAM: ?tonight=off does not beat a remembered on");
  if (e.ringOffset(0, 5) <= 0 || e.ringOffset(5, 5) !== 0)
    out.push("ENGINE_RING: the progress ring does not run from empty to full");
  if (e.ringOffset(9, 5) !== 0 || e.ringOffset(-1, 5) <= 0)
    out.push("ENGINE_RING_CLAMP: the progress ring is not clamped");
  if (
    e.peekTarget("bilingual") !== null ||
    e.peekTarget("en") !== "es" ||
    e.peekTarget("es") !== "en"
  )
    out.push("ENGINE_PEEK: peek must target the other language and be off when both are showing");
  if (JSON.stringify(e.TIME_CHOICES) !== JSON.stringify(["3", "5", "10"]))
    out.push("ENGINE_TIMES: the time choices are not 3 / 5 / 10");
  return out;
}

function checkStrings({ strings, runtime }) {
  const out = [];
  // Keys the runtime names in a call must exist; every key in the table must be named somewhere.
  const referenced = new Set([
    ...[...runtime.matchAll(/\b(?:pair|plain)\('(\w+)'/g)].map((m) => m[1]),
    ...[...runtime.matchAll(/setAria\([\w.]+, '(\w+)'/g)].map((m) => m[1]),
    ...[...runtime.matchAll(/TONIGHT_STRINGS\.(\w+)/g)].map((m) => m[1]),
  ]);
  const used = (key) =>
    referenced.has(key) ||
    runtime.includes(`'${key}'`) ||
    (key.startsWith("peek_name_") && runtime.includes("'peek_name_'"));
  for (const [key, s] of Object.entries(strings)) {
    if (!s.en?.trim()) out.push(`STR_MISSING_EN: ${key} has no English`);
    if (!s.es?.trim()) out.push(`STR_MISSING_ES: ${key} has no Spanish`);
    if (s.es_status !== "needs_review")
      out.push(`STR_ES_STATUS: ${key} Spanish is not tagged needs_review`);
    if (placeholders(s.en) !== placeholders(s.es))
      out.push(`STR_PLACEHOLDER: ${key} English and Spanish use different {placeholders}`);
    if (s.en && s.es && s.en.trim() === s.es.trim() && !SAME_IN_SPANISH.has(key))
      out.push(`STR_ES_COPIED: ${key} Spanish is the English text`);
    // Family-facing text: "ustedes", never tu / usted / vos / vosotros.
    if (/\b(tú|tu|te|ti|contigo|usted|vos|vosotros)\b/i.test(s.es || ""))
      out.push(`STR_REGISTER: ${key} Spanish is not in the family (ustedes) register: "${s.es}"`);
    if (/\b(Haz|Toca|Elige|Puedes|Quieres)\b/.test(s.es || ""))
      out.push(`STR_REGISTER: ${key} Spanish uses a tú command: "${s.es}"`);
    if (!used(key)) out.push(`STR_UNUSED: ${key} is in the string table and never used`);
  }
  for (const key of referenced)
    if (!(key in strings))
      out.push(`STR_UNKNOWN: the runtime uses "${key}", which has no EN/ES entry`);
  return out;
}

function checkRuntime({ runtime }) {
  const out = [];
  if (/\bon(click|change|input|keydown|keyup|submit|load|error)\s*=/i.test(runtime))
    out.push(
      "RT_INLINE_HANDLER: the runtime writes an inline on*= handler (use delegated listeners)",
    );
  if (/\beval\s*\(|new Function\s*\(|document\.write/.test(runtime))
    out.push("RT_EVAL: eval, new Function or document.write");
  if (/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|new Image\s*\(|importScripts/.test(runtime))
    out.push(
      "RT_NETWORK: the runtime makes a request; nothing may leave the device and it needs none",
    );
  if (/https?:\/\//.test(runtime.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")))
    out.push("RT_EXTERNAL_URL: an absolute URL in the runtime");
  const lines = runtime.split("\n");
  lines.forEach((line, i) => {
    if (
      /\b(localStorage|sessionStorage)\b/.test(line) &&
      !/try\b/.test(line) &&
      !/try\b/.test(lines[i - 1] || "")
    )
      out.push(`RT_STORAGE_UNGUARDED: line ${i + 1} touches web storage outside try/catch`);
  });
  if (!/aria-live/.test(runtime) || !/role', 'status'/.test(runtime))
    out.push("RT_NO_LIVE_REGION: no polite live region for announcements");
  if (!/\[data-tn-phrase\]|data-tn-phrase/.test(runtime) || !/keydown/.test(runtime))
    out.push("RT_PEEK_KEYBOARD: tap-to-peek is not keyboard operable");
  if (!/showModal/.test(runtime)) out.push("RT_MORE_NOT_MODAL: More is not a modal dialog");
  return out;
}

function checkCss({ css }) {
  const out = [];
  if (
    /#[0-9a-fA-F]{3,8}\b(?![^{]*\})/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")) ||
    /(^|[^-\w])(rgb|hsl|oklch)a?\(/.test(css)
  )
    out.push("CSS_RAW_COLOR: a colour outside the design tokens");
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  if (/(^|[;{\s])(color|background|border-color|fill|stroke)\s*:\s*#/i.test(noComments))
    out.push("CSS_RAW_COLOR: a hex colour outside the design tokens");
  if (!/@media \(prefers-reduced-motion: no-preference\)[\s\S]*?transition/.test(css))
    out.push(
      "CSS_NO_REDUCED_MOTION: the ring's transition is not limited to prefers-reduced-motion: no-preference",
    );
  if (/animation\s*:|@keyframes/.test(noComments))
    out.push("CSS_ANIMATION: the flow adds an animation");
  if (!/@media print[\s\S]*?\.hw-tn-ui[\s\S]*?display:\s*none/.test(css))
    out.push("CSS_NO_PRINT: the flow's chrome is not removed from print");
  if (!/\[data-tn-off\]/.test(css))
    out.push("CSS_NO_FOCUS_RULE: no rule hides what is off the path");
  // !important only inside the first layer, where it beats body.css's own.
  const outside = noComments.replace(/@layer reset\s*\{[\s\S]*?\n\}\n/, "");
  if (/!important/.test(outside))
    out.push("CSS_IMPORTANT_OUTSIDE_LAYER: !important outside @layer reset");
  if (!/\.hw-tn-bar \.fm-btn\s*\{[^}]*min-block-size:\s*3\.5rem/.test(css))
    out.push("CSS_TARGET: the Back/Next buttons are not at least 56px tall");
  if (/font-size:\s*(?:[0-9.]+px|0?\.[0-7]\d*rem)/.test(noComments))
    out.push("CSS_SMALL_TEXT: a font size below 13px");
  if (!/env\(safe-area-inset-bottom/.test(css))
    out.push("CSS_SAFE_AREA: the bottom bar ignores the phone's safe area");
  return out;
}

function checkPages({ pages, tonightUrl, builtBundle, onDisk }) {
  const out = [];
  const name = tonightUrl.split("/").pop();
  if (pages.length < MIN_PAGES)
    out.push(`PAGES_FLOOR: ${pages.length} homework pages swept, expected at least ${MIN_PAGES}`);
  const bundle = onDisk[name];
  if (bundle === undefined) out.push(`BUNDLE_MISSING: ${tonightUrl} is not in assets/homework/`);
  else {
    if (bundle !== builtBundle[name])
      out.push(`BUNDLE_STALE: ${name} on disk differs from what the generator builds (regenerate)`);
    if (`homework-tonight-${hash(bundle)}.bundle.js` !== name)
      out.push(`BUNDLE_HASH: ${name} is not named for its own content`);
  }
  for (const { lesson, html } of pages) {
    const core = /homework-core-[0-9a-f]{10}\.bundle\.js/.exec(html)?.[0];
    if (!core) out.push(`PAGE_NO_CORE: ${lesson} links no core bundle`);
    else if (onDisk[core] === undefined)
      out.push(`PAGE_CORE_MISSING: ${lesson} links ${core}, which is not on disk`);
    else if (!onDisk[core].includes(tonightUrl))
      out.push(`PAGE_NO_BOOT: ${lesson} core bundle does not load ${name}`);
    if (/\bhw-tn-|\bdata-tn-|hw-tonight-style/.test(html))
      out.push(
        `PAGE_STATIC_CHANGE: ${lesson} carries Tonight markup in the page itself (it must be runtime-only, behind the flag)`,
      );
    if (html.includes(name))
      out.push(
        `PAGE_PRELOAD: ${lesson} references the Tonight runtime from the page (it is fetched only when the flow is on)`,
      );
  }
  return out;
}

/** Every check over every input, as one list of "CODE: message". */
export function checkAll(inputs) {
  return [
    ...checkFlag(inputs),
    ...checkEngine(inputs),
    ...checkStrings(inputs),
    ...checkRuntime(inputs),
    ...checkCss(inputs),
    ...checkPages(inputs),
    ...(inputs.spec ? [] : ["SPEC_MISSING: docs/specs/tonight-flow.md"]),
  ];
}
