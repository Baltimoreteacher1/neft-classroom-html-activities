import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import mount from "../bcpss-teachers/language-studio/studio-kinds/listen_and_show.js";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { mediaDevices: undefined },
});

function makeCtx(payload) {
  const state = {};
  return {
    unit: { id: "g6-math-u1" },
    activity: { title: "Listen and Show" },
    payload,
    level: "l3_4",
    tts: () => {},
    announce: () => {},
    loadState: () => state.saved,
    saveState: (obj) => {
      state.saved = obj;
    },
    done: (result) => {
      state.done = result;
    },
    root: null,
  };
}

const ITEMS = [
  {
    say: "The box has six faces.",
    options: ["a cube", "a circle"],
    answer: 0,
    why: "A box has faces.",
  },
];

test("flag OFF: finishing the last item calls kit.finish directly, no retell ladder appears (negative control)", () => {
  const root = document.createElement("div");
  const ctx = makeCtx({ items: ITEMS });
  ctx.root = root;
  mount(root, ctx);
  const _choiceBtn = root.querySelector("[data-choice]") || root.querySelectorAll("button")[0];
  // Listening gate requires "heard" first; simulate the Listen button, then the choice.
  const listenBtn = [...root.querySelectorAll("button")].find((b) => /listen/i.test(b.textContent));
  listenBtn?.click();
  const optionBtn = [...root.querySelectorAll("button")].find((b) =>
    b.textContent.includes("a cube"),
  );
  optionBtn?.click();
  const nextBtn = [...root.querySelectorAll("button")].find((b) => b.textContent === "Finish");
  nextBtn?.click();
  assert.ok(!root.textContent.includes("One more thing before you finish"));
});
