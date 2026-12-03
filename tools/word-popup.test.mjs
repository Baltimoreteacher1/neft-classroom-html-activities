// shared/bcpss/word-popup.js in jsdom: the dialog contract (focus in, Escape / outside click / close button, focus back,
// one at a time), word buttons, vocabulary words inside running text, and the lazy term bank.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM('<!doctype html><html lang="en"><head></head><body></body></html>', {
  url: "https://example.test/",
  pretendToBeVisual: true,
});
const { window } = dom;
for (const k of ["window", "document", "Node", "NodeFilter", "HTMLElement", "MutationObserver"])
  Object.defineProperty(globalThis, k, {
    value: k === "window" ? window : window[k],
    configurable: true,
    writable: true,
  });

const BANK = {
  ratio: { term: "ratio", defs: { "6-8": "a comparison of two amounts" } },
  rate: { term: "rate", defs: { "3-5": "how fast", "6-8": "a comparison with different units" } },
};
const PICS = { ratio: { emoji: "⚖️", alt: "A balance scale" } };
const fetched = [];
globalThis.fetch = async (url) => {
  const name = String(url).split("/").pop();
  fetched.push(name);
  const body = name === "term-defs.json" ? BANK : name === "term-pictures.json" ? PICS : null;
  return body ? { ok: true, json: async () => body } : { ok: false, status: 404 };
};

const { openWordPopup, wordButton, attachWordPopups, termEntryFor, closeWordPopup } = await import(
  "../shared/bcpss/word-popup.js"
);
const dialogs = () => document.querySelectorAll('[role="dialog"]');
const esc = (el) =>
  el.dispatchEvent(
    new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
  );
const reset = () => {
  closeWordPopup();
  document.body.replaceChildren();
};

test("openWordPopup: labelled dialog, focus moves in, Escape closes and focus returns to the anchor", () => {
  const anchor = document.createElement("button");
  document.body.append(anchor);
  anchor.focus();
  openWordPopup({ term: "ratio", def: "A comparison.", emoji: "⚖️", example: "3 to 5.", anchor });
  const d = document.querySelector('[role="dialog"]');
  assert.equal(d.getAttribute("aria-modal"), "true");
  assert.equal(document.getElementById(d.getAttribute("aria-labelledby")).textContent, "ratio");
  assert.equal(
    document.getElementById(d.getAttribute("aria-describedby")).textContent,
    "A comparison.",
  );
  assert.ok(d.contains(document.activeElement), "focus is inside");
  assert.match(d.textContent, /Example: 3 to 5\./);
  assert.equal(d.querySelector('[role="img"]').textContent, "⚖️");
  esc(d);
  assert.equal(dialogs().length, 0);
  assert.equal(document.activeElement, anchor);
  reset();
});

test("openWordPopup: close button and outside click close it; only one is open at a time", () => {
  const anchor = document.createElement("button");
  document.body.append(anchor);
  openWordPopup({ term: "one", def: "first", anchor });
  openWordPopup({ term: "two", def: "second", anchor });
  assert.equal(dialogs().length, 1);
  assert.equal(document.querySelector(".wp-term").textContent, "two");
  document.querySelector(".wp-close").click();
  assert.equal(dialogs().length, 0);
  openWordPopup({ term: "three", anchor });
  document.querySelector(".wp-overlay").click();
  assert.equal(dialogs().length, 0, "outside click closes");
  openWordPopup({ term: "four", anchor });
  document.querySelector(".wp-dialog").click();
  assert.equal(dialogs().length, 1, "a click inside does not close");
  reset();
});

test("openWordPopup: a picture that fails falls back to the emoji tile; no picture at all gets a neutral tile", () => {
  openWordPopup({ term: "tide", image: "/x.png", emoji: "🌊", alt: "A wave" });
  const img = document.querySelector(".wp-pic__img");
  img.dispatchEvent(new window.Event("error"));
  assert.equal(document.querySelector(".wp-pic").textContent, "🌊");
  assert.equal(document.querySelector(".wp-pic").getAttribute("aria-label"), "A wave");
  openWordPopup({ term: "tide" });
  assert.ok(document.querySelector(".wp-pic--blank"));
  reset();
});

test("wordButton: a native button showing the term; pressing it opens the popup and fills in a late definition and picture", async () => {
  const btn = wordButton({ term: "ratio", className: "x" });
  document.body.append(btn);
  assert.equal(btn.tagName, "BUTTON");
  assert.equal(btn.type, "button");
  assert.equal(btn.textContent, "ratio");
  btn.click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(
    document.querySelector(".wp-def").textContent,
    "A comparison of two amounts",
    "capitalized for display",
  );
  assert.equal(document.querySelector(".wp-pic").textContent, "⚖️");
  reset();
});

test("termEntryFor: band-appropriate definition, picture map optional, unknown term is null, files fetched once", async () => {
  assert.deepEqual(await termEntryFor("ratio", "6-8"), {
    term: "ratio",
    def: "a comparison of two amounts",
    emoji: "⚖️",
    alt: "A balance scale",
  });
  assert.equal((await termEntryFor("rate", "3-5")).def, "how fast");
  assert.equal((await termEntryFor("rate", "K-2")).def, "how fast", "nearest band");
  assert.equal((await termEntryFor("Rate")).emoji, "");
  assert.equal(await termEntryFor("nonsense"), null);
  assert.deepEqual(
    [...fetched].sort(),
    ["term-defs.json", "term-pictures.json"],
    "each file is fetched once for the whole page",
  );
});

test("attachWordPopups: first whole-word match per block, inflections, skips buttons and links, cleanup restores the text", async () => {
  document.body.innerHTML =
    '<div id="r"><p>A ratio compares. The ratios are equal, and a ratio again. Strat is not rate-less.</p><p>Another ratio here. <a href="#">ratio link</a> <button>ratio btn</button></p></div>';
  const root = document.getElementById("r");
  const before = root.textContent;
  const off = attachWordPopups(
    root,
    [
      { term: "ratio", def: "d" },
      { term: "rate", def: "r" },
    ],
    { observe: false },
  );
  const words = [...root.querySelectorAll("[data-wordpop]")];
  assert.deepEqual(
    words.map((w) => w.textContent),
    ["ratio", "rate", "ratio"],
    "ratio once per paragraph; 'Strat' is not 'rate'",
  );
  assert.equal(root.querySelectorAll("a [data-wordpop], button [data-wordpop]").length, 0);
  assert.equal(root.textContent, before, "text is unchanged");
  words[0].click();
  assert.equal(document.querySelector(".wp-term").textContent, "ratio");
  closeWordPopup();
  off();
  assert.equal(root.querySelectorAll("[data-wordpop]").length, 0);
  assert.equal(root.textContent, before);
  assert.equal(root.querySelectorAll("p")[0].childNodes.length, 1, "text nodes merged back");
  reset();
});

test("attachWordPopups: wraps text added later once, and its own wrapping does not loop", async () => {
  document.body.innerHTML = '<div id="r"></div>';
  const root = document.getElementById("r");
  let mutations = 0;
  const probe = new window.MutationObserver((rs) => {
    mutations += rs.length;
  });
  const off = attachWordPopups(root, [{ term: "ratio", def: "d" }]);
  probe.observe(root, { childList: true, subtree: true, characterData: true });
  const p = document.createElement("p");
  p.textContent = "Late ratio text.";
  root.append(p);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(root.querySelectorAll("[data-wordpop]").length, 1);
  const settled = mutations;
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(mutations, settled, "no further mutations after wrapping");
  off();
  probe.disconnect();
  reset();
});
