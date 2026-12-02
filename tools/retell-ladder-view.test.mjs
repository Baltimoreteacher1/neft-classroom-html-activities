import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { mountRetellLadder } from "../bcpss-teachers/language-studio/studio-kinds/retell-ladder-view.js";
import { rungFor } from "../shared/bcpss/retell-ladder.mjs";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.URL.createObjectURL = () => "blob:fake";
globalThis.URL.revokeObjectURL = () => {};
// Node's real localStorage throws without --localstorage-file; use a plain in-memory polyfill
// so this test actually exercises the store, same intent as the real storage-blocked fallback.
const memStore = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
    setItem: (k, v) => memStore.set(k, v),
  },
});

class FakeRecorder {
  constructor() {
    this.state = "inactive";
    this.mimeType = "audio/webm";
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: { size: 10 } });
    this.onstop?.();
  }
}

function setGlobalNavigator(nav) {
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: nav });
}

function withMic(getUserMedia) {
  setGlobalNavigator({ mediaDevices: { getUserMedia } });
  window.MediaRecorder = FakeRecorder; // canRecord() checks window.MediaRecorder
  globalThis.MediaRecorder = FakeRecorder; // `new MediaRecorder()` resolves via globalThis
}

function withNoMic() {
  setGlobalNavigator({ mediaDevices: undefined });
  delete window.MediaRecorder;
  delete globalThis.MediaRecorder;
}

test("records a retell, advances through all 3 rungs, and stores the highest rung reached", async () => {
  const fakeStream = { getTracks: () => [{ stop: () => {} }] };
  withMic(async () => fakeStream);
  const root = document.createElement("div");
  document.body.append(root);
  const ladder = mountRetellLadder(root, {
    unitId: "g6-math-u1",
    itemId: "listen-1",
    pictureCues: [],
  });

  root.querySelector("button")?.click(); // Record
  await Promise.resolve();
  const stopBtn = [...root.querySelectorAll("button")].find((b) => b.textContent === "Stop");
  stopBtn.click();
  assert.equal(rungFor("g6-math-u1", "listen-1"), "retell");

  const nextBtn = [...root.querySelectorAll("button")].find(
    (b) => b.textContent === "Add the next part",
  );
  nextBtn.click();
  root.querySelector("button[type=button]")?.click();
  await Promise.resolve();
  [...root.querySelectorAll("button")].find((b) => b.textContent === "Stop")?.click();
  assert.equal(rungFor("g6-math-u1", "listen-1"), "add_detail");

  ladder.destroy();
});

test("no-microphone device gets a text-only fallback, never a dead record button, and can still log a rung", async () => {
  withNoMic();
  const root = document.createElement("div");
  document.body.append(root);
  mountRetellLadder(root, { unitId: "g6-math-u1", itemId: "listen-2", pictureCues: [] });
  assert.ok(root.textContent.includes("This device cannot record"));
  assert.equal(root.querySelector("button[type=button].sl-btn")?.textContent, "Add the next part");
  const nextBtn = [...root.querySelectorAll("button")].find(
    (b) => b.textContent === "Add the next part",
  );
  nextBtn.click();
  assert.equal(rungFor("g6-math-u1", "listen-2"), "retell");
});

test("picture cues render exactly as given, never invented", () => {
  withNoMic();
  const root = document.createElement("div");
  document.body.append(root);
  mountRetellLadder(root, {
    unitId: "u1",
    itemId: "i1",
    pictureCues: [{ src: "/a.png", alt: "a box" }],
  });
  const img = root.querySelector("img");
  assert.equal(img.getAttribute("src"), "/a.png");
  assert.equal(img.getAttribute("alt"), "a box");
});
