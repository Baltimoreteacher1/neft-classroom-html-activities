/**
 * Shared UI pieces (access-practice-lab/src/ui/shared/): render and wire in jsdom, an axe pass on each piece in
 * English and bilingual mode, keyboard behaviour, the record control's state machine with a fake recorder, the
 * "never a score" and "never reviewed" rules, and the stylesheet's palette and target-size rules.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const ui = await import(join(LAB, "src/ui/shared/index.js")).catch(() => null);
const mod = (f) => import(join(LAB, "src/ui/shared", f));
const chip = await mod("level-chip.js");
const banner = await mod("review-banner.js");
const toggle = await mod("home-language-toggle.js");
const rec = await mod("record-control.js");
const cap = await mod("caption-strip.js");
const { makeI18n } = await import(join(LAB, "src/i18n.js"));
const css = readFileSync(join(LAB, "shared-ui.css"), "utf8");

const MODES = ["en", "es", "bi"];
function page(markup, lang = "en") {
  const dom = new JSDOM(
    `<!doctype html><html lang="${lang}"><head><title>t</title></head><body><main>${markup}</main></body></html>`,
    { runScripts: "outside-only", pretendToBeVisual: true },
  );
  dom.window.eval(axeSource);
  return dom;
}
async function axeViolations(dom) {
  const r = await dom.window.axe.run(dom.window.document.querySelector("main"), {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return [...r.violations].map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" | ")}`);
}
const click = (el) =>
  el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent("click", { bubbles: true }));

test("index exports every piece and the stylesheet loader", () => {
  assert.ok(ui, "index.js imports");
  for (const k of [
    "renderLevelChipHTML",
    "wireLevelChip",
    "renderReviewBannerHTML",
    "wireReviewBanner",
    "renderHomeLanguageToggleHTML",
    "wireHomeLanguageToggle",
    "renderRecordControlHTML",
    "wireRecordControl",
    "renderCaptionStripHTML",
    "wireCaptionStrip",
    "ensureSharedUi",
  ])
    assert.equal(typeof ui[k], "function", k);
});

test("level chip: a target label, never a score", () => {
  for (const mode of MODES) {
    const I = makeI18n(mode);
    for (let level = 1; level <= 6; level++) {
      const out = chip.renderLevelChipHTML({ I, level });
      assert.ok(out.includes(`data-level="${level}"`));
      assert.ok(
        !/score|puntuaci|\/\s*6|out of/i.test(
          out.replace(/not a score|no una puntuaci[oó]n/gi, ""),
        ),
        out,
      );
    }
  }
  assert.match(chip.renderLevelChipHTML({ I: makeI18n("en"), level: 3 }), /Level 3 support/);
  assert.match(
    chip.renderLevelChipHTML({ I: makeI18n("en"), level: 2, kind: "speaking" }),
    /Level 2 speaking support/,
  );
  assert.match(
    chip.renderLevelChipHTML({ I: makeI18n("es"), level: 4, kind: "reading" }),
    /Apoyo de lectura de nivel 4/,
  );
  for (const bad of [0, 7, 2.5, "3", undefined])
    assert.throws(() => chip.renderLevelChipHTML({ I: makeI18n("en"), level: bad }), RangeError);
  assert.throws(
    () => chip.renderLevelChipHTML({ I: makeI18n("en"), level: 3, kind: "grade" }),
    RangeError,
  );
  assert.deepEqual(typeof chip.wireLevelChip(null).destroy, "function");
});

test("review banner: says review is required, escapes input, and never claims a review without a record", () => {
  const I = makeI18n("en");
  const out = banner.renderReviewBannerHTML({ I, detail: "<img src=x onerror=alert(1)>" });
  assert.match(out, /Teacher review required/);
  assert.ok(!out.includes("<img"));
  assert.match(
    banner.renderReviewBannerHTML({ I: makeI18n("es") }),
    /Se requiere revisión del docente/,
  );
  assert.match(
    banner.renderReviewBannerHTML({
      I,
      claim: { reviewed: true, role: "pedagogy", date: "2026-12-02" },
    }),
    /reviewed by pedagogy reviewer, 2026-12-02/,
  );
  for (const claim of [
    undefined,
    {},
    { reviewed: true },
    { reviewed: false, role: "admin", date: "2026-12-02" },
  ])
    assert.match(banner.renderReviewBannerHTML({ I, claim }), /Teacher review required/);
  assert.match(banner.renderReviewBannerHTML({ I, blockId: "lp:utterances:es" }), /pending review/);
});

test("review banner: the action button calls back and destroy detaches", () => {
  const dom = page(
    banner.renderReviewBannerHTML({
      I: makeI18n("en"),
      actionLabel: { en: "Open review", es: "Abrir revisión" },
    }),
  );
  const root = dom.window.document.querySelector("main");
  let n = 0;
  const w = banner.wireReviewBanner(root, { onReview: () => n++ });
  click(root.querySelector('[data-act="review"]'));
  assert.equal(n, 1);
  w.destroy();
  click(root.querySelector('[data-act="review"]'));
  assert.equal(n, 1);
});

test("home-language toggle: English only plus languages from the registry; click and arrow keys", () => {
  const I = makeI18n("en");
  const out = toggle.renderHomeLanguageToggleHTML({ I, value: "es" });
  assert.match(out, /English only/);
  assert.match(out, /Español/);
  assert.ok(!/Arabic|العربية/.test(out), "languages with no bridge are not offered");
  const more = toggle.renderHomeLanguageToggleHTML({
    I,
    languages: [{ code: "ar", nativeName: "العربية", dir: "rtl" }],
  });
  assert.match(more, /dir="rtl"/);
  const dom = page(out);
  const root = dom.window.document.querySelector(".lp-home-lang");
  const seen = [];
  const w = toggle.wireHomeLanguageToggle(root, { onChange: (c) => seen.push(c) });
  const [en, es] = root.querySelectorAll("button");
  assert.equal(es.getAttribute("aria-pressed"), "true");
  click(en);
  assert.deepEqual(seen, [""]);
  assert.equal(en.getAttribute("aria-pressed"), "true");
  assert.equal(es.getAttribute("aria-pressed"), "false");
  en.focus();
  en.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  assert.equal(dom.window.document.activeElement, es);
  es.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  assert.equal(dom.window.document.activeElement, en, "wraps");
  w.destroy();
});

test("record control state machine", () => {
  const { nextState } = rec;
  assert.equal(nextState("idle", "start"), "asking");
  assert.equal(nextState("asking", "granted"), "recording");
  assert.equal(nextState("asking", "denied"), "denied");
  assert.equal(nextState("recording", "stop"), "recorded");
  assert.equal(nextState("recorded", "start"), "asking");
  assert.equal(nextState("recorded", "discard"), "idle");
  assert.equal(nextState("unsupported", "start"), "unsupported");
  assert.equal(nextState("idle", "stop"), "idle", "illegal events change nothing");
});

function fakeEnv({ deny = false, throwRecorder = false } = {}) {
  const log = { stopped: 0, revoked: 0, played: 0, created: 0 };
  class FakeRecorder {
    constructor() {
      if (throwRecorder) throw new Error("no");
      this.state = "inactive";
      this.mimeType = "audio/webm";
    }
    start() {
      this.state = "recording";
      setTimeout(() => this.ondataavailable?.({ data: new Blob(["abc"]) }), 0);
    }
    stop() {
      this.state = "inactive";
      setTimeout(() => this.onstop?.(), 0);
    }
  }
  return {
    log,
    env: {
      getUserMedia: async () => {
        if (deny) throw Object.assign(new Error("denied"), { name: "NotAllowedError" });
        return { getTracks: () => [{ stop: () => log.stopped++ }] };
      },
      MediaRecorder: FakeRecorder,
      URL: {
        createObjectURL: () => (log.created++, "blob:x"),
        revokeObjectURL: () => log.revoked++,
      },
      Audio: class {
        play() {
          log.played++;
        }
        pause() {}
      },
    },
  };
}
const tick = () => new Promise((r) => setTimeout(r, 5));

test("record control: record, stop, listen, delete; the Blob stays in the page", async () => {
  const dom = page('<div id="r"></div>');
  const root = dom.window.document.getElementById("r");
  const { env, log } = fakeEnv();
  let blob = null;
  let discarded = 0;
  const states = [];
  const w = rec.wireRecordControl(root, {
    I: makeI18n("en"),
    env,
    onRecorded: (b) => (blob = b),
    onDiscard: () => discarded++,
    onState: (s) => states.push(s),
  });
  assert.equal(w.state(), "idle");
  assert.match(root.textContent, /Audio stays on this device/);
  click(root.querySelector('[data-act="record"]'));
  await tick();
  assert.equal(w.state(), "recording");
  assert.ok(root.querySelector('[data-act="stop"]'));
  assert.match(root.querySelector("[role=status]").textContent, /Recording/);
  click(root.querySelector('[data-act="stop"]'));
  await tick();
  assert.equal(w.state(), "recorded");
  assert.ok(blob instanceof dom.window.Blob || blob.size > 0);
  assert.equal(log.stopped, 1, "tracks released");
  click(root.querySelector('[data-act="listen"]'));
  assert.equal(log.played, 1);
  click(root.querySelector('[data-act="discard"]'));
  assert.equal(w.state(), "idle");
  assert.equal(discarded, 1);
  assert.equal(log.revoked, 1);
  assert.deepEqual(states.slice(0, 4), ["idle", "asking", "recording", "recorded"]);
  w.destroy();
});

test("record control: no microphone, denied permission and recorder failure give a plain message", async () => {
  const dom = page('<div id="a"></div><div id="b"></div><div id="c"></div>');
  const none = rec.wireRecordControl(dom.window.document.getElementById("a"), {
    I: makeI18n("en"),
    env: { getUserMedia: null, MediaRecorder: null },
  });
  assert.equal(none.state(), "unsupported");
  assert.match(dom.window.document.getElementById("a").textContent, /cannot record audio here/);
  assert.equal(dom.window.document.querySelector("#a [data-act='record']"), null);
  const d = fakeEnv({ deny: true });
  const denied = rec.wireRecordControl(dom.window.document.getElementById("b"), {
    I: makeI18n("en"),
    env: d.env,
  });
  click(dom.window.document.querySelector("#b [data-act='record']"));
  await tick();
  assert.equal(denied.state(), "denied");
  assert.match(dom.window.document.getElementById("b").textContent, /microphone is blocked/);
  assert.ok(dom.window.document.querySelector("#b [data-act='record']"), "can try again");
  const f = fakeEnv({ throwRecorder: true });
  const failed = rec.wireRecordControl(dom.window.document.getElementById("c"), {
    I: makeI18n("en"),
    env: f.env,
  });
  click(dom.window.document.querySelector("#c [data-act='record']"));
  await tick();
  assert.equal(failed.state(), "error");
  assert.equal(f.log.stopped, 1, "tracks released after a failure");
});

test("record control: stops itself at the time limit", async () => {
  const dom = page('<div id="r"></div>');
  const { env } = fakeEnv();
  const w = rec.wireRecordControl(dom.window.document.getElementById("r"), {
    I: makeI18n("en"),
    env,
    maxMs: 20,
  });
  click(dom.window.document.querySelector("[data-act='record']"));
  for (let i = 0; i < 100 && w.state() !== "recorded"; i++)
    await new Promise((r) => setTimeout(r, 20));
  assert.equal(w.state(), "recorded");
});

test("record control: keyboard path is native buttons in a polite live region", async () => {
  const dom = page(rec.renderRecordControlHTML({ I: makeI18n("en") }));
  const status = dom.window.document.querySelector("[role=status]");
  assert.equal(status.getAttribute("aria-live"), "polite");
  for (const b of dom.window.document.querySelectorAll("button")) assert.equal(b.tagName, "BUTTON");
  assert.ok(
    !/webkitSpeechRecognition|SpeechRecognition/.test(
      readFileSync(join(LAB, "src/ui/shared/record-control.js"), "utf8").replace(/\/\/.*$/gm, ""),
    ),
  );
  assert.ok(
    !/fetch\(|sendBeacon|XMLHttpRequest|localStorage|sessionStorage|indexedDB/.test(
      readFileSync(join(LAB, "src/ui/shared/record-control.js"), "utf8"),
    ),
  );
});

test("caption strip: live log, bounded lines, simpler and check hooks, no markup injection", () => {
  const I = makeI18n("en");
  const lines = [
    { id: "a", text: "<b>Hello</b> class" },
    { id: "b", text: "Open to page 4", lowConfidence: true, lang: "en" },
  ];
  const out = cap.renderCaptionStripHTML({ I, lines });
  assert.ok(!out.includes("<b>"));
  assert.match(out, /role="log"/);
  assert.match(out, /aria-live="polite"/);
  assert.match(out, /Check this/);
  assert.match(cap.renderCaptionStripHTML({ I }), /Captions will show here/);
  const dom = page(out);
  const root = dom.window.document.querySelector(".lp-caption-strip");
  const calls = [];
  const w = cap.wireCaptionStrip(root, {
    I,
    maxLines: 3,
    onSimpler: (id) => calls.push(["simpler", id]),
    onCheck: (id) => calls.push(["check", id]),
  });
  click(root.querySelector('[data-act="simpler"][data-id="b"]'));
  click(root.querySelector('[data-act="check"]'));
  assert.deepEqual(calls, [
    ["simpler", "b"],
    ["check", "b"],
  ]);
  w.setLines(lines);
  for (let i = 0; i < 5; i++) w.append({ id: `n${i}`, text: `line ${i}` });
  assert.equal(root.querySelectorAll(".lp-caption__line").length, 3);
  assert.equal(root.querySelector(".lp-caption__line:last-child").dataset.id, "n4");
  const off = cap.renderCaptionStripHTML({ I, lines, showSimpler: false, showCheck: false });
  assert.ok(!off.includes("data-act"));
  w.destroy();
});

test("axe: every piece, every language mode, no violations", async () => {
  for (const mode of MODES) {
    const I = makeI18n(mode);
    const pieces = {
      chip: chip.renderLevelChipHTML({ I, level: 3, kind: "reading" }),
      banner: banner.renderReviewBannerHTML({
        I,
        blockId: "lp:utterances:es",
        actionLabel: { en: "Open review", es: "Abrir revisión" },
      }),
      toggle: toggle.renderHomeLanguageToggleHTML({ I, value: "es" }),
      record: rec.renderRecordControlHTML({ I }),
      recorded: rec.renderRecordControlHTML({ I, state: "recorded" }),
      denied: rec.renderRecordControlHTML({ I, state: "denied" }),
      captions: cap.renderCaptionStripHTML({
        I,
        lines: [
          { id: "a", text: "Hello class" },
          { id: "b", text: "Page four", lowConfidence: true },
        ],
      }),
      empty: cap.renderCaptionStripHTML({ I }),
    };
    for (const [name, markup] of Object.entries(pieces)) {
      const dom = page(`<h1>Test</h1>${markup}`, mode === "es" ? "es" : "en");
      assert.deepEqual(await axeViolations(dom), [], `${name} (${mode})`);
    }
  }
});

test("shared-ui.css: tokens, 44 px targets, visible focus, no purple, no motion, rem sizes", () => {
  assert.ok(
    !/#(?:[89ab][0-9a-f]){0}(?:7c3aed|8b5cf6|6d28d9|a855f7|9333ea|4f46e5|6366f1)/i.test(css),
  );
  assert.ok(!/purple|violet|indigo|lavender/i.test(css));
  assert.match(css, /var\(--target-min, 2\.75rem\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.ok(!/\bfont-size:\s*\d+px/.test(css), "sizes are in rem so display settings apply");
  assert.ok(!/@import|url\(http/.test(css));
  for (const k of [
    "lp-level-chip",
    "lp-review-banner",
    "lp-home-lang",
    "lp-record",
    "lp-caption-strip",
  ])
    assert.ok(css.includes(`.${k}`), k);
});

test("ensureSharedUi loads the one stylesheet by name, never a link in index.html", () => {
  const src = readFileSync(join(LAB, "src/ui/shared/index.js"), "utf8");
  assert.match(src, /ensureStylesheet\("shared-ui\.css"\)/);
  assert.ok(!readFileSync(join(LAB, "index.html"), "utf8").includes("shared-ui.css"));
});
