// node tools/validate-tonight-flow.test.mjs
// The Tonight flow gate must fail for every defect it exists to catch. A clean copy of the real inputs passes; each
// fixture below breaks exactly one thing and must produce its own error code.
import assert from "node:assert/strict";
import * as realEngine from "@eduwonderlab/engine/core/tonight/tonight.js";
import { checkAll, loadInputs } from "./lib/tonight-flow.mjs";

const real = await loadInputs();
const clone = () => ({
  ...real,
  flag: structuredClone(real.flag),
  strings: structuredClone(real.strings),
  pages: real.pages.map((p) => ({ ...p })),
  onDisk: { ...real.onDisk },
  builtBundle: { ...real.builtBundle },
});

assert.deepEqual(
  checkAll(real),
  [],
  `the real inputs are not clean: ${checkAll(real).slice(0, 5).join(" | ")}`,
);

const bundleName = real.tonightUrl.split("/").pop();
const pageWithCore = (inputs, i = 0) => {
  const html = inputs.pages[i].html;
  return /homework-core-[0-9a-f]{10}\.bundle\.js/.exec(html)[0];
};

/** [name, expected code, mutate(inputs)] */
const broken = [
  ["flag not registered", "FLAG_MISSING", (i) => void (i.flag = undefined)],
  ["flag on by default", "FLAG_ON", (i) => void (i.flag.default = true)],
  ["flag without a kill switch", "FLAG_NO_KILLSWITCH", (i) => void (i.flag.killSwitch = false)],
  ["flag sends student content", "FLAG_EGRESS", (i) => void (i.flag.sendsStudentContent = true)],

  [
    "engine: on by default",
    "ENGINE_DEFAULT",
    (i) => void (i.engine = { ...realEngine, flowEnabled: () => true }),
  ],
  [
    "engine: preview does not work",
    "ENGINE_PREVIEW",
    (i) => void (i.engine = { ...realEngine, flowEnabled: ({ flag }) => flag === true }),
  ],
  [
    "engine: a device cannot opt out",
    "ENGINE_OPTOUT",
    (i) =>
      void (i.engine = {
        ...realEngine,
        flowEnabled: ({ param, flag }) => param === "on" || flag === true,
      }),
  ],
  [
    "engine: ?tonight=off ignored",
    "ENGINE_PARAM",
    (i) =>
      void (i.engine = {
        ...realEngine,
        flowEnabled: ({ stored, flag }) => stored === "on" || (stored !== "off" && flag === true),
      }),
  ],
  [
    "engine: ring never fills",
    "ENGINE_RING",
    (i) => void (i.engine = { ...realEngine, ringOffset: () => 10 }),
  ],
  [
    "engine: ring not clamped",
    "ENGINE_RING_CLAMP",
    (i) =>
      void (i.engine = {
        ...realEngine,
        ringOffset: (d, t) => realEngine.ringCircumference() * (1 - d / t),
      }),
  ],
  [
    "engine: peek while both languages show",
    "ENGINE_PEEK",
    (i) => void (i.engine = { ...realEngine, peekTarget: () => "es" }),
  ],
  [
    "engine: wrong time choices",
    "ENGINE_TIMES",
    (i) => void (i.engine = { ...realEngine, TIME_CHOICES: ["5", "15"] }),
  ],

  ["string without Spanish", "STR_MISSING_ES", (i) => void (i.strings.back.es = "")],
  ["string without English", "STR_MISSING_EN", (i) => void (i.strings.back.en = " ")],
  ["Spanish not tagged for review", "STR_ES_STATUS", (i) => void delete i.strings.back.es_status],
  [
    "placeholders differ",
    "STR_PLACEHOLDER",
    (i) => void (i.strings.problem_of.es = "Problema {n}"),
  ],
  [
    "Spanish is the English text",
    "STR_ES_COPIED",
    (i) => void (i.strings.more_title.es = i.strings.more_title.en),
  ],
  [
    "Spanish in tu register",
    "STR_REGISTER",
    (i) => void (i.strings.done_body.es = "Gracias por hacerlo contigo."),
  ],
  [
    "Spanish tu command",
    "STR_REGISTER",
    (i) => void (i.strings.peek_hint.es = "Toca una frase para verla en el otro idioma."),
  ],
  [
    "a dead string",
    "STR_UNUSED",
    (i) => void (i.strings.never_used = { en: "x", es: "y", es_status: "needs_review" }),
  ],
  [
    "the runtime uses a string that does not exist",
    "STR_UNKNOWN",
    (i) => void (i.runtime += "\npair('no_such_string');\n"),
  ],

  [
    "inline handler",
    "RT_INLINE_HANDLER",
    (i) => void (i.runtime += `\nvar x = '<button onclick="go()">';\n`),
  ],
  ["eval", "RT_EVAL", (i) => void (i.runtime += "\neval('1');\n")],
  ["a request", "RT_NETWORK", (i) => void (i.runtime += "\nfetch('/api/x');\n")],
  ["a beacon", "RT_NETWORK", (i) => void (i.runtime += "\nnavigator.sendBeacon('/b');\n")],
  [
    "an external URL",
    "RT_EXTERNAL_URL",
    (i) => void (i.runtime += "\nvar u = 'https://cdn.example.com/x.js';\n"),
  ],
  [
    "unguarded storage",
    "RT_STORAGE_UNGUARDED",
    (i) => void (i.runtime += "\n\nwindow.localStorage.setItem('a', 'b');\n"),
  ],
  [
    "no live region",
    "RT_NO_LIVE_REGION",
    (i) => void (i.runtime = i.runtime.replaceAll("aria-live", "data-live")),
  ],
  [
    "peek not keyboard operable",
    "RT_PEEK_KEYBOARD",
    (i) => void (i.runtime = i.runtime.replaceAll("keydown", "pointerdown")),
  ],
  [
    "More is not modal",
    "RT_MORE_NOT_MODAL",
    (i) => void (i.runtime = i.runtime.replaceAll("showModal", "show")),
  ],

  [
    "raw hex colour",
    "CSS_RAW_COLOR",
    (i) => void (i.css += "\n.hw-tn-top { background: #ff00ff; }\n"),
  ],
  [
    "raw rgb colour",
    "CSS_RAW_COLOR",
    (i) => void (i.css += "\n.hw-tn-top { border-color: rgb(1, 2, 3); }\n"),
  ],
  [
    "ring animates with motion reduced",
    "CSS_NO_REDUCED_MOTION",
    (i) =>
      void (i.css = i.css.replace(
        "@media (prefers-reduced-motion: no-preference)",
        "@media (min-width: 1px)",
      )),
  ],
  [
    "an animation",
    "CSS_ANIMATION",
    (i) => void (i.css += "\n.hw-tn-top { animation: spin 1s infinite; }\n"),
  ],
  [
    "prints the flow's chrome",
    "CSS_NO_PRINT",
    (i) => void (i.css = i.css.replace("@media print", "@media screen")),
  ],
  [
    "nothing hides what is off the path",
    "CSS_NO_FOCUS_RULE",
    (i) => void (i.css = i.css.replaceAll("[data-tn-off]", ".never")),
  ],
  [
    "!important outside the first layer",
    "CSS_IMPORTANT_OUTSIDE_LAYER",
    (i) => void (i.css += "\n.hw-tn-top { display: flex !important; }\n"),
  ],
  [
    "a small Next button",
    "CSS_TARGET",
    (i) => void (i.css = i.css.replace("min-block-size: 3.5rem", "min-block-size: 2rem")),
  ],
  ["small text", "CSS_SMALL_TEXT", (i) => void (i.css += "\n.hw-tn-hint { font-size: 11px; }\n")],
  [
    "ignores the safe area",
    "CSS_SAFE_AREA",
    (i) => void (i.css = i.css.replaceAll("env(safe-area-inset-bottom", "env(nothing")),
  ],

  ["runtime bundle not built", "BUNDLE_MISSING", (i) => void delete i.onDisk[bundleName]],
  ["runtime bundle stale", "BUNDLE_STALE", (i) => void (i.onDisk[bundleName] += "// edited\n")],
  [
    "runtime bundle not hashed for its content",
    "BUNDLE_HASH",
    (i) => void (i.builtBundle[bundleName] = i.onDisk[bundleName] = `${i.onDisk[bundleName]}\n`),
  ],
  [
    "a page without a core bundle",
    "PAGE_NO_CORE",
    (i) =>
      void (i.pages[0].html = i.pages[0].html.replace(
        /homework-core-[0-9a-f]{10}\.bundle\.js/,
        "x.js",
      )),
  ],
  [
    "a page whose core bundle is not on disk",
    "PAGE_CORE_MISSING",
    (i) => void delete i.onDisk[pageWithCore(i)],
  ],
  [
    "a core bundle without the boot stub",
    "PAGE_NO_BOOT",
    (i) =>
      void (i.onDisk[pageWithCore(i)] = i.onDisk[pageWithCore(i)].replaceAll(
        real.tonightUrl,
        "/x.js",
      )),
  ],
  [
    "Tonight markup written into the page",
    "PAGE_STATIC_CHANGE",
    (i) => void (i.pages[3].html += '<div class="hw-tn-top"></div>'),
  ],
  [
    "the page preloads the runtime",
    "PAGE_PRELOAD",
    (i) => void (i.pages[3].html += `<link rel="preload" href="${real.tonightUrl}">`),
  ],
  ["too few pages swept", "PAGES_FLOOR", (i) => void (i.pages = i.pages.slice(0, 10))],
  ["no spec", "SPEC_MISSING", (i) => void (i.spec = false)],
];

let n = 0;
for (const [name, code, mutate] of broken) {
  const inputs = clone();
  mutate(inputs);
  const errors = checkAll(inputs);
  assert.ok(
    errors.some((e) => e.startsWith(`${code}:`)),
    `fixture "${name}" should fail with ${code}; got ${errors.slice(0, 3).join(" | ") || "nothing"}`,
  );
  n++;
}

// A gate that swept nothing must fail rather than report a clean flow.
const empty = clone();
empty.pages = [];
assert.ok(
  checkAll(empty).some((e) => e.startsWith("PAGES_FLOOR:")),
  "a sweep of zero pages must fail",
);

console.log(
  `PASS validate-tonight-flow.test: clean inputs pass, ${n} broken fixtures each fail with their own code`,
);
