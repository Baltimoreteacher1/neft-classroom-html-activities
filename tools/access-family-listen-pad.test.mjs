import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  listenAttempt,
  listenPadHTML,
  mountListenPad,
} from "../access-practice-lab/src/family/listen-pad.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { rawText } from "../access-practice-lab/src/util.js";

test("Listening supports fade, return after misses and allow manual overrides without losing notes", () => {
  const { window } = new JSDOM("");
  const root = window.document.body;
  const render = (key) => {
    root.innerHTML = rawText(listenPadHTML(makeI18n("es"), key, "sequence"));
    mountListenPad(root);
  };
  const level = () => root.querySelector("[data-flp-level][aria-pressed=true]").dataset.flpLevel;
  render("a");
  assert.equal(level(), "2");
  assert.match(root.textContent, /flechas/);
  const input = root.querySelector("textarea");
  input.value = "uno </textarea><img src=x>";
  input.dispatchEvent(new window.Event("input"));
  listenAttempt(true, true, false);
  listenAttempt(true, true, false);
  render("b");
  assert.equal(level(), "1");
  assert.equal(root.querySelector("textarea").value, "");
  root.querySelector('[data-flp-level="0"]').click();
  assert(root.querySelector("[data-flp-tip]").hidden);
  listenAttempt(false, true, false);
  listenAttempt(false, false, false);
  render("a");
  assert.equal(level(), "1");
  assert.equal(root.querySelector("textarea").value, input.value);
  assert.equal(root.querySelector("img"), null);
  root.querySelector('[data-flp-level="2"]').click();
  assert(!root.querySelector("[data-flp-frame]").hidden);
});
