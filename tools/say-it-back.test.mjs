// Say It Back gate: the answer field must stay locked until every rubric line is checked AND
// recording has reached a resting state. The negative-control cases below are the actual bug this
// gate exists to prevent — a field that unlocks early. The flag tests at the bottom prove the
// companion bug: when the "say_it_back" flag is off, Box Detectives must render exactly as it did
// before this feature, not a half-gated state.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  isGateOpen,
  isSayItBackEnabled,
  printableCardHtml,
  RUBRIC,
  setLocalOverride,
} from "../bcpss-teachers/language-studio/studio-kinds/say_it_back.js";

test("gate stays locked with no rubric lines checked (negative control)", () => {
  assert.equal(isGateOpen(new Set(), "ready"), false);
});

test("gate stays locked while only some rubric lines are checked (negative control)", () => {
  assert.equal(isGateOpen(new Set([0, 1]), "ready"), false);
});

test("gate stays locked mid-recording even if every line is pre-checked (negative control)", () => {
  const all = new Set(RUBRIC.map((_, i) => i));
  assert.equal(isGateOpen(all, "recording"), false);
  assert.equal(isGateOpen(all, "idle"), false);
});

test("gate opens once every rubric line is checked and recording is ready", () => {
  const all = new Set(RUBRIC.map((_, i) => i));
  assert.equal(isGateOpen(all, "ready"), true);
});

test("gate opens on the no-mic and permission-denied fallbacks too, once checked", () => {
  const all = new Set(RUBRIC.map((_, i) => i));
  assert.equal(isGateOpen(all, "denied"), true);
  assert.equal(isGateOpen(all, "unsupported"), true);
});

test("printable card names the frame and never includes a script or external request", () => {
  const html = printableCardHtml("What is the ___?");
  assert.ok(html.includes("What is the ___?"));
  assert.ok(!/<script/i.test(html));
  assert.ok(!/https?:\/\//i.test(html));
  for (const line of RUBRIC) assert.ok(html.includes(line));
});

test("printable card escapes frame text instead of injecting it raw (XSS negative control)", () => {
  const html = printableCardHtml("<img src=x onerror=alert(1)>");
  assert.ok(!html.includes("<img src=x"));
  assert.ok(html.includes("&lt;img"));
});

async function withDom(fn) {
  const dom = new JSDOM("<!doctype html><body></body></html>", {
    url: "https://thelanguagepage.com/bcpss-teachers/language-studio/",
  });
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    localStorage: globalThis.localStorage,
    Node: globalThis.Node,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  globalThis.Node = dom.window.Node;
  try {
    return await fn(dom);
  } finally {
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.localStorage = prev.localStorage;
    globalThis.Node = prev.Node;
  }
}

test("registry default is off with no teacher override (ships dark)", () => {
  withDom(() => {
    localStorage.clear();
    assert.equal(isSayItBackEnabled(), false);
  });
});

test("the teacher's local toggle overrides the registry default", () => {
  withDom(() => {
    localStorage.clear();
    setLocalOverride(true);
    assert.equal(isSayItBackEnabled(), true);
    setLocalOverride(false);
    assert.equal(isSayItBackEnabled(), false);
    setLocalOverride(null);
    assert.equal(
      isSayItBackEnabled(),
      false,
      "clearing the override restores the registry default",
    );
  });
});

async function mountBoxDetectives(ctx) {
  const { default: mount } = await import(
    "../bcpss-teachers/language-studio/studio-kinds/info_gap.js"
  );
  const root = document.createElement("div");
  document.body.append(root);
  mount(root, ctx);
  return root;
}

function makeCtx() {
  const state = {};
  return {
    payload: {
      goal: "Find out the missing facts.",
      a: { title: "Detective A", has: [{ k: "Color", v: "blue" }], needs: ["Shape"] },
      b: { title: "Detective B", has: [{ k: "Shape", v: "square" }], needs: ["Color"] },
      ask_frames: ["What is the ___?"],
      tell_frames: ["The ___ is ___."],
    },
    tts: () => {},
    loadState: () => state.saved,
    saveState: (obj) => {
      state.saved = obj;
    },
  };
}

test("flag ON: Find out fields start disabled behind a Say It Back panel", async () => {
  await withDom(async () => {
    localStorage.clear();
    setLocalOverride(true);
    const root = await mountBoxDetectives(makeCtx());
    const inputs = root.querySelectorAll(".ig-need input");
    assert.equal(inputs.length, 2);
    for (const input of inputs) assert.equal(input.disabled, true);
    assert.equal(root.querySelectorAll(".ig-say-it-back").length, 2, "one gate per partner card");
  });
});

test("flag OFF: Box Detectives renders exactly as it did before this feature (real negative control)", async () => {
  await withDom(async () => {
    localStorage.clear();
    setLocalOverride(false);
    const root = await mountBoxDetectives(makeCtx());
    const inputs = root.querySelectorAll(".ig-need input");
    assert.equal(inputs.length, 2);
    for (const input of inputs)
      assert.equal(input.disabled, false, "inputs must be usable immediately, not half-gated");
    assert.equal(
      root.querySelectorAll(".ig-say-it-back").length,
      0,
      "no gate panel is rendered at all when the flag is off",
    );
  });
});
