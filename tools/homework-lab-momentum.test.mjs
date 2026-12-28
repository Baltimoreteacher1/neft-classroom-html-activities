import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const source = readFileSync(
  new URL("../scripts/lib/homework-lab.momentum.js", import.meta.url),
  "utf8",
);
/* The script draws on the next animation frame; wait for that frame rather than for a fixed time. */
const frame = (w) =>
  new Promise((done) => w.requestAnimationFrame(() => w.requestAnimationFrame(() => done())));

async function page(body, heights = {}) {
  const dom = new JSDOM(`<!doctype html><html data-unit="6"><body>${body}</body></html>`, {
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const w = dom.window;
  w.innerWidth = 390;
  w.innerHeight = 800;
  Object.defineProperty(w.HTMLElement.prototype, "offsetHeight", {
    get() {
      if (this.hidden || this.hasAttribute("data-lab-view-off")) return 0;
      return heights[this.id] ?? 600;
    },
  });
  w.eval(`
    var practiceList = function () { return Array.from(document.querySelectorAll(".problem-section")); };
    var problemDone = function (s) { return s.classList.contains("correct"); };
    var practiceBi = function (en) { return en; };
    ${source}`);
  await frame(w);
  return w;
}

test("Next problem sits under the explanation, below the answers, after a miss", async () => {
  const w = await page(`<div id="hw_panel_check"><section class="problem-section correct">
    <div class="problem-body"><p>stem</p><div class="mc-options"><label>A</label>
    <div class="explanation-box">why</div><div class="hw-fresh-try">fresh</div></div>
    <div class="hw-turn">turn</div></div><div class="hw-next-cta"><button>Next</button></div>
    </section><section class="problem-section"></section></div>`);
  const list = w.document.querySelector(".mc-options");
  assert.deepEqual(
    Array.from(list.children, (n) => n.className || n.tagName),
    ["LABEL", "explanation-box", "hw-next-cta", "hw-next-left", "hw-fresh-try"],
  );
  assert.equal(w.document.querySelector(".hw-next-left").textContent, "1 to go");
});

test("a phone shows one picture at a time, keeps shared controls, and shows a newly added one", async () => {
  const view = (name, inner = "") =>
    `<section class="fm-view" aria-label="${name}">${inner}</section>`;
  const w = await page(
    `<div id="hw_panel_explore"><div data-mission-stage id="stage">
    ${view("One")}${view("Two", "<button>play</button>")}${view("Sliders", "<input>")}
    <section class="fm-view" aria-label="Table" id="table" hidden></section></div></div>`,
    { stage: 2000 },
  );
  const off = () =>
    Array.from(w.document.querySelectorAll("[data-lab-view-off]"), (v) =>
      v.getAttribute("aria-label"),
    );
  assert.deepEqual(off(), ["Two"]);
  w.document.getElementById("table").hidden = false;
  await frame(w);
  assert.deepEqual(off(), ["One", "Two"]);
});

test("ratio and percent pictures take turns only on a narrow family page", async () => {
  const { shownViews } = await import("../assets/family-mission/models/core.mjs");
  const views = { tape: true, line: true, table: true, read: true };
  const group = ["tape", "line", "table"];
  const screen = (narrow, family) => {
    globalThis.window = {
      document: { documentElement: { hasAttribute: () => family } },
      matchMedia: () => ({ matches: narrow }),
    };
  };
  try {
    screen(true, true);
    assert.deepEqual(shownViews(views, group), { ...views, line: false, table: false });
    assert.deepEqual(shownViews(views, group, "table"), { ...views, tape: false, line: false });
    assert.equal(shownViews(views, group, "table", true), views, "read-only has no Show buttons");
    screen(false, true);
    assert.equal(shownViews(views, group), views);
    screen(true, false);
    assert.equal(shownViews(views, group), views);
  } finally {
    delete globalThis.window;
  }
});

test("hiding the picture buttons after a rotation settles instead of redrawing forever", async () => {
  const view = (name) => `<section class="fm-view" aria-label="${name}"></section>`;
  const w = await page(
    `<div id="hw_panel_explore"><div data-mission-stage id="stage">${view("One")}${view("Two")}</div></div>`,
    { stage: 2000 },
  );
  w.innerWidth = 844;
  w.dispatchEvent(new w.Event("resize"));
  await frame(w);
  await frame(w);
  assert.equal(w.document.querySelector(".hw-views").hidden, true);
  let changes = 0;
  new w.MutationObserver((list) => {
    changes += list.length;
  }).observe(w.document.body, { childList: true, subtree: true, attributes: true });
  await frame(w);
  await frame(w);
  w.close(); /* a redraw loop would otherwise keep the test run alive */
  assert.equal(changes, 0);
});
