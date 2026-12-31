import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { pictureBox } from "../assets/family-studio/kit.mjs";

test("picture build can move forward, back, and restart with announced progress", () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>");
  globalThis.document = dom.window.document;
  try {
    const svg = `<svg viewBox="0 0 10 10"><g data-build="1"><rect width="2" height="2"/></g><g data-build="2"><rect x="2" width="2" height="2"/></g><g data-build="3"><rect x="4" width="2" height="2"/></g></svg>`;
    const box = pictureBox({ svg, caption: { en: "A model", es: "Un modelo" } });
    const progress = box.querySelector("progress");
    const status = box.querySelector('[role="status"]');
    const next = box.querySelector(".fs-build");
    const back = box.querySelector(".fs-build-back");

    assert.equal(progress.max, 3);
    assert.equal(progress.value, 3);
    assert.equal(status.getAttribute("aria-live"), "polite");
    assert.equal(back.disabled, false);

    next.click();
    assert.equal(progress.value, 1);
    assert.equal(back.disabled, true);
    assert.equal(box.querySelectorAll(".fs-build-hidden").length, 2);
    next.click();
    assert.equal(progress.value, 2);
    back.click();
    assert.equal(progress.value, 1);
    next.click();
    next.click();
    assert.equal(progress.value, 3);
    assert.match(next.textContent, /Build it again/);
    next.click();
    assert.equal(progress.value, 1);
  } finally {
    delete globalThis.document;
    dom.window.close();
  }
});
