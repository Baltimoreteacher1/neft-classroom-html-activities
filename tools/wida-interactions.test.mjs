#!/usr/bin/env node
// Unit tests for WIDA Practice Tests Phase 3 modules:
//   - access-practice-lab/src/wida/interactions.js (multi, order, evidence)
//   - access-practice-lab/src/wida/speaking-rive.js (speakingVisualState, speakingMicHostHTML, mountSpeakingRive)
import assert from "node:assert/strict";
import { toHtml } from "../access-practice-lab/src/util.js";
import {
  ENHANCED_TYPES,
  enhancedChoiceHTML,
  handleEnhancedChange,
  handleEnhancedClick,
  isEnhancedAnswered,
  isEnhancedCorrect,
  isEnhancedType,
} from "../access-practice-lab/src/wida/interactions.js";
import {
  mountSpeakingRive,
  speakingMicHostHTML,
  speakingVisualState,
} from "../access-practice-lab/src/wida/speaking-rive.js";

let passed = 0;
function test(_name, fn) {
  fn();
  passed += 1;
}

const fakeEvent = (selector, attrs = {}, props = {}) => {
  const el = {
    ...props,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    closest: (sel) => (sel === selector ? el : null),
  };
  return { target: el };
};

// ---------- interactions.js ----------

test("ENHANCED_TYPES and isEnhancedType", () => {
  assert.deepEqual(ENHANCED_TYPES, ["multi", "order", "evidence"]);
  assert.equal(isEnhancedType("multi"), true);
  assert.equal(isEnhancedType("order"), true);
  assert.equal(isEnhancedType("evidence"), true);
  assert.equal(isEnhancedType("mc"), false);
  assert.equal(isEnhancedType("picture"), false);
});

const multiItem = {
  id: "m1",
  type: "multi",
  stem: "Select two reasons the river flooded.",
  options: [
    { id: "a", text: "Heavy spring rain" },
    { id: "b", text: "Melting mountain snow" },
    { id: "c", text: "Dry summer wind" },
    { id: "d", text: "Cool autumn nights" },
  ],
  answer: ["a", "b"],
};

test("multi: answered and correct grading", () => {
  assert.equal(isEnhancedAnswered(multiItem, null), false);
  assert.equal(isEnhancedAnswered(multiItem, []), false);
  assert.equal(isEnhancedAnswered(multiItem, ["a"]), false);
  assert.equal(isEnhancedAnswered(multiItem, ["a", "a"]), false);
  assert.equal(isEnhancedAnswered(multiItem, ["a", "b"]), true);
  assert.equal(isEnhancedAnswered(multiItem, ["a", "b", "c"]), false);

  assert.equal(isEnhancedCorrect(multiItem, ["a", "b"]), true);
  assert.equal(isEnhancedCorrect(multiItem, ["b", "a"]), true);
  assert.equal(isEnhancedCorrect(multiItem, ["a", "c"]), false);
  assert.equal(isEnhancedCorrect(multiItem, ["a"]), false);
});

test("multi: handleEnhancedChange selects up to 2 and unselects purely", () => {
  const r1 = handleEnhancedChange(
    fakeEvent("[data-wt-multi]", { "data-wt-multi": "m1" }, { value: "a", checked: true }),
    multiItem,
    undefined,
  );
  assert.deepEqual(r1, { handled: true, answer: ["a"] });

  const r2 = handleEnhancedChange(
    fakeEvent("[data-wt-multi]", { "data-wt-multi": "m1" }, { value: "b", checked: true }),
    multiItem,
    r1.answer,
  );
  assert.deepEqual(r2, { handled: true, answer: ["a", "b"] });

  // Capped at 2
  const r3 = handleEnhancedChange(
    fakeEvent("[data-wt-multi]", { "data-wt-multi": "m1" }, { value: "c", checked: true }),
    multiItem,
    r2.answer,
  );
  assert.deepEqual(r3, { handled: true, answer: ["a", "b"] });

  // Uncheck "a"
  const r4 = handleEnhancedChange(
    fakeEvent("[data-wt-multi]", { "data-wt-multi": "m1" }, { value: "a", checked: false }),
    multiItem,
    r2.answer,
  );
  assert.deepEqual(r4, { handled: true, answer: ["b"] });

  // Locked input is ignored
  const rLocked = handleEnhancedChange(
    fakeEvent(
      "[data-wt-multi]",
      { "data-wt-multi": "m1", "data-locked": "1" },
      { value: "c", checked: true },
    ),
    multiItem,
    r4.answer,
  );
  assert.deepEqual(rLocked, { handled: false, answer: ["b"] });
});

test("multi: enhancedChoiceHTML renders checkboxes and quiet status", () => {
  const markup = toHtml(enhancedChoiceHTML(multiItem, ["a"], false));
  assert.match(markup, /data-wt-multi="m1"/);
  assert.match(markup, /1 of 2 selected/);
  assert.match(markup, /role="status"/);
});

const orderItem = {
  id: "o1",
  type: "order",
  stem: "Put the steps in order.",
  options: [
    { id: "s2", text: "Pour water at the top" },
    { id: "s1", text: "Fill the tray with sand" },
    { id: "s3", text: "Measure the sand pile" },
  ],
  answer: ["s1", "s2", "s3"],
};

test("order: answered and deterministic order comparison", () => {
  assert.equal(isEnhancedAnswered(orderItem, undefined), false);
  assert.equal(isEnhancedAnswered(orderItem, ["s1", "s2"]), false);
  assert.equal(isEnhancedAnswered(orderItem, ["s1", "s1", "s3"]), false);
  assert.equal(isEnhancedAnswered(orderItem, ["s2", "s1", "s3"]), true);

  assert.equal(isEnhancedCorrect(orderItem, ["s2", "s1", "s3"]), false);
  assert.equal(isEnhancedCorrect(orderItem, ["s1", "s2", "s3"]), true);
});

test("order: handleEnhancedClick moves steps up and down purely", () => {
  // Move s1 up from index 1 -> index 0
  const r1 = handleEnhancedClick(
    fakeEvent("[data-wt-order-move]", {
      "data-wt-order-move": "o1",
      "data-opt": "s1",
      "data-dir": "up",
    }),
    orderItem,
    undefined,
  );
  assert.deepEqual(r1, { handled: true, answer: ["s1", "s2", "s3"] });
  assert.equal(isEnhancedCorrect(orderItem, r1.answer), true);

  // Move s2 down from index 1 -> index 2
  const r2 = handleEnhancedClick(
    fakeEvent("[data-wt-order-move]", {
      "data-wt-order-move": "o1",
      "data-opt": "s2",
      "data-dir": "down",
    }),
    orderItem,
    r1.answer,
  );
  assert.deepEqual(r2, { handled: true, answer: ["s1", "s3", "s2"] });

  // Boundary move up on first item stays unchanged
  const rBound = handleEnhancedClick(
    fakeEvent("[data-wt-order-move]", {
      "data-wt-order-move": "o1",
      "data-opt": "s1",
      "data-dir": "up",
    }),
    orderItem,
    r2.answer,
  );
  assert.deepEqual(rBound, { handled: true, answer: ["s1", "s3", "s2"] });
});

test("order: enhancedChoiceHTML renders ordered list with Move Up / Move Down buttons", () => {
  const markup = toHtml(enhancedChoiceHTML(orderItem, ["s1", "s2", "s3"], false));
  assert.match(markup, /<ol class="wt-order-list">/);
  assert.match(markup, /data-wt-order-move="o1"/);
  assert.match(markup, /Move Up/);
  assert.match(markup, /Move Down/);
});

const evidenceItem = {
  id: "e1",
  type: "evidence",
  stem: "Select the sentence that supports the claim.",
  options: [
    { id: "p1", text: "The town had 800 people in 1921." },
    { id: "p2", text: "A trip from a farm could take two hours." },
    { id: "p3", text: "Today the trip takes about ten minutes." },
  ],
  answer: "p3",
};

test("evidence: answered, correct, click, and aria-pressed markup", () => {
  assert.equal(isEnhancedAnswered(evidenceItem, ""), false);
  assert.equal(isEnhancedAnswered(evidenceItem, "p3"), true);
  assert.equal(isEnhancedCorrect(evidenceItem, "p2"), false);
  assert.equal(isEnhancedCorrect(evidenceItem, "p3"), true);

  const clickRes = handleEnhancedClick(
    fakeEvent("[data-wt-evidence]", { "data-wt-evidence": "e1", "data-opt": "p3" }),
    evidenceItem,
    "p1",
  );
  assert.deepEqual(clickRes, { handled: true, answer: "p3" });

  const markup = toHtml(enhancedChoiceHTML(evidenceItem, "p3", false));
  assert.match(markup, /data-wt-evidence="e1"/);
  assert.match(markup, /data-opt="p3"[\s\S]*?aria-pressed="true"/);
  assert.match(markup, /data-opt="p1"[\s\S]*?aria-pressed="false"/);
});

// ---------- speaking-rive.js ----------

test("speakingVisualState: idle", () => {
  assert.deepEqual(
    speakingVisualState({ phase: "idle", recording: false, audioPlaying: false, level: 0.4 }),
    {
      mic: { recording: false, modelPlaying: false, level: 0 },
      turn: { phase: "reply", learnerSpeaking: false },
    },
  );
});

test("speakingVisualState: guideSpeaking", () => {
  assert.deepEqual(
    speakingVisualState({
      phase: "guideSpeaking",
      recording: false,
      audioPlaying: true,
      level: 0.2,
    }),
    {
      mic: { recording: false, modelPlaying: true, level: 0 },
      turn: { phase: "meaning", learnerSpeaking: false },
    },
  );
});

test("speakingVisualState: modelSpeaking", () => {
  assert.deepEqual(
    speakingVisualState({ phase: "modelSpeaking", recording: false, audioPlaying: true, level: 0 }),
    {
      mic: { recording: false, modelPlaying: true, level: 0 },
      turn: { phase: "meaning", learnerSpeaking: false },
    },
  );
});

test("speakingVisualState: recording clamps level to [0, 1]", () => {
  assert.deepEqual(
    speakingVisualState({ phase: "recording", recording: true, audioPlaying: false, level: 0.65 }),
    {
      mic: { recording: true, modelPlaying: false, level: 0.65 },
      turn: { phase: "speak", learnerSpeaking: true },
    },
  );
  assert.equal(
    speakingVisualState({ phase: "recording", recording: true, level: 2.5 }).mic.level,
    1,
  );
  assert.equal(
    speakingVisualState({ phase: "recording", recording: true, level: -0.4 }).mic.level,
    0,
  );
});

test("speakingVisualState: done", () => {
  assert.deepEqual(
    speakingVisualState({ phase: "done", recording: false, audioPlaying: false, level: 0.9 }),
    {
      mic: { recording: false, modelPlaying: false, level: 0 },
      turn: { phase: "done", learnerSpeaking: false },
    },
  );
});

test("speakingMicHostHTML and mountSpeakingRive degrade safely without DOM/Rive", () => {
  const markup = toHtml(speakingMicHostHTML());
  assert.match(markup, /class="wt-mic-stage"/);
  assert.match(markup, /data-wt-level-bar/);
  assert.match(markup, /data-wt-rive-mic/);

  const ctl = mountSpeakingRive(null);
  const st = ctl.update({ phase: "recording", recording: true, level: 0.5 });
  assert.equal(st.mic.recording, true);
  assert.equal(st.mic.level, 0.5);
  ctl.dispose();
});

console.log(`PASS wida-interactions (${passed} tests)`);
