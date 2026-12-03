/* Math Museum: model integrity, parsing, two-tab storage safety and language-switch focus. */
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><body></body>", {
  url: "https://example.test/",
  pretendToBeVisual: true,
});
for (const k of ["window", "document", "localStorage", "Blob"]) {
  Object.defineProperty(globalThis, k, {
    value: dom.window[k],
    configurable: true,
    writable: true,
  });
}
const { ORDER, ROOMS, exhibit, unitFor, valuesFor } = await import(
  "../assets/math-museum/models.mjs"
);
const { openMuseum, parseNumber } = await import("../assets/math-museum/museum.mjs");

/* ---- parseNumber ---- */
for (const [text, want] of [
  ["3", 3],
  [" 3/4 ", 0.75],
  ["-2", -2],
  [".5", 0.5],
  ["1.5/3", 0.5],
  ["0.25", 0.25],
]) {
  assert.equal(parseNumber(text), want, `parse ${text}`);
}
for (const bad of ["", "abc", "1/0x", "1/", "--1", "1e3", "<b>1</b>", "3/0"])
  assert.equal(parseNumber(bad), null, `reject ${bad}`);

/* ---- every bounded control combination, both languages, lens parity ---- */
assert.equal(ORDER.length, 10, "ten exhibits");
let combos = 0;
for (const unit of ORDER) {
  const r = ROOMS[unit];
  const n = r.min.length;
  assert.equal(r.max.length, n);
  assert.equal(r.start.length, n);
  assert.equal(r.labels.length, n, `room ${unit} labels`);
  const walk = (i, acc) => {
    if (i === n) {
      combos += 1;
      const en = exhibit(unit, acc, "en", false);
      const es = exhibit(unit, acc, "es", false);
      const lensEn = exhibit(unit, acc, "en", true);
      assert.ok(Number.isFinite(en.answer), `room ${unit} ${acc} answer`);
      assert.equal(en.answer, es.answer, "answer is language independent");
      assert.equal(en.answer, lensEn.answer, "lens keeps the answer");
      assert.equal(en.equation, lensEn.equation, "lens parity: same equation");
      assert.equal(en.svg, lensEn.svg, "lens parity: same picture");
      assert.ok(en.svg.startsWith("<svg") && en.svg.includes("</svg>"), `room ${unit} svg`);
      for (const text of [
        en.notice,
        en.question,
        en.hint,
        en.explain,
        en.talk,
        es.notice,
        es.question,
        es.hint,
        es.explain,
        es.talk,
        en.equation,
      ]) {
        assert.ok(typeof text === "string" && text.length > 2, `room ${unit} text`);
        assert.ok(!/undefined|NaN|\[object/.test(text), `room ${unit} bad text: ${text}`);
      }
      assert.notEqual(en.question, es.question, `room ${unit} Spanish differs`);
      assert.ok(!/undefined|NaN/.test(en.svg), `room ${unit} svg values`);
      return;
    }
    for (let v = r.min[i]; v <= r.max[i]; v++) walk(i + 1, [...acc, v]);
  };
  walk(0, []);
}
assert.ok(combos > 500, `swept ${combos} combinations`);

/* ---- clamping and unit lookup ---- */
assert.deepEqual(valuesFor(1, [999, -5]), [ROOMS[1].max[0], ROOMS[1].min[1]]);
assert.deepEqual(valuesFor(1, null), ROOMS[1].start);
assert.deepEqual(valuesFor(1, ["x", undefined]), ROOMS[1].start);
assert.equal(unitFor("6-2", 1), 6);
assert.equal(unitFor("", 4), 4);
assert.equal(unitFor("zz", 99), 1);

/* ---- two tabs share one localStorage snapshot and must not erase each other ---- */
const STORE = "ewl-math-exhibits-v1";
const mount = (context) => {
  const host = document.createElement("div");
  document.body.append(host);
  return { host, api: openMuseum(host, context) };
};
const type = (el, value) => {
  el.value = value;
  el.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
};
const stored = () => JSON.parse(localStorage.getItem(STORE) || "{}");

localStorage.clear();
const a = mount({ lesson: "2-1", lang: "en" }); // both tabs open on an empty store
const b = mount({ lesson: "3-1", lang: "en" });
type(a.host.querySelector("[data-mm-note]"), "tab A draft");
type(b.host.querySelector("[data-mm-note]"), "tab B draft");
let snap = stored();
assert.equal(snap.drafts["2-1:2"]?.note, "tab A draft", "A's draft survives B's save");
assert.equal(snap.drafts["3-1:3"]?.note, "tab B draft", "B's draft is saved");

// A keeps a note in its collection while B (stale snapshot) keeps typing.
a.host.querySelector("[data-mm-collect]").click();
type(b.host.querySelector("[data-mm-note]"), "tab B draft, longer");
b.host.querySelector("[data-mm-collect]").click();
snap = stored();
assert.equal(Object.keys(snap.collection).length, 2, "both collection entries survive");
assert.equal(snap.collection["2-1:2"]?.note, "tab A draft");
assert.equal(snap.collection["3-1:3"]?.note, "tab B draft, longer");
assert.equal(snap.drafts["2-1:2"]?.note, "tab A draft", "A's draft still present");

// A third tab opens later, edits a slider only; nothing else is lost.
const c = mount({ lesson: "2-1", lang: "en" });
const slider = c.host.querySelector("[data-mm-value='0']");
slider.value = String(Number(slider.max));
slider.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
snap = stored();
assert.equal(snap.drafts["3-1:3"]?.note, "tab B draft, longer", "B's draft survives C");
assert.equal(snap.drafts["2-1:2"].values[0], Number(slider.max), "C's slider saved");
assert.equal(Object.keys(snap.collection).length, 2);

// Unreadable or hostile storage never breaks the gallery.
localStorage.setItem(STORE, "{not json");
const d = mount({ lesson: "5-1", lang: "es" });
assert.ok(d.host.querySelector("h2"), "renders with corrupt storage");
localStorage.setItem(STORE, JSON.stringify({ drafts: [], collection: "x" }));
const e = mount({ lesson: "5-1", lang: "en" });
assert.ok(e.host.querySelector("h2"), "renders with wrong-shaped storage");

/* ---- notes are text, never markup ---- */
localStorage.clear();
const f = mount({ lesson: "4-1", lang: "en" });
type(f.host.querySelector("[data-mm-note]"), '<img src=x onerror="window.__xss=1">');
f.host.querySelector("[data-mm-collect]").click();
assert.equal(
  f.host.querySelector("[data-mm-collection] img"),
  null,
  "no element created from a note",
);
assert.equal(dom.window.__xss, undefined);

/* ---- language switching: focus follows a click, but external updates never steal it ---- */
const g = mount({ lesson: "6-1", lang: "en" });
const esButton = g.host.querySelector('[data-mm-lang="es"]');
esButton.focus();
esButton.click();
assert.equal(
  g.host.lang,
  "es-419",
  "Spanish uses a regional tag that page-level [lang=es] rules do not hide",
);
assert.equal(
  document.activeElement,
  g.host.querySelector('[data-mm-lang="es"]'),
  "focus restored to the replacement button",
);
assert.equal(document.activeElement.getAttribute("aria-pressed"), "true");
const note = g.host.querySelector("[data-mm-note]");
note.focus();
g.api.setLanguage("en"); // the page's own language switch
assert.equal(g.host.lang, "en");
assert.notEqual(
  document.activeElement?.hasAttribute?.("data-mm-lang"),
  true,
  "external update does not move focus onto the switch",
);

console.log(
  `PASS math-museum: ${combos} control combinations x EN/ES, two-tab merge, hostile storage, focus`,
);
