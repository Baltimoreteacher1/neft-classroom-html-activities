// Fading Frames: within one activity the sentence frame shown to a student shrinks as they
// succeed (full sentence -> stem only -> none), and Starter/Core/Stretch set a genuinely
// different starting rung and fade speed instead of the three bands being cosmetic copies of the
// same static frame (the premise this feature exists to fix, confirmed in audit/findings.md).
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  announce,
  makeVocabIcon,
  rng,
  shuffle,
  tts,
} from "../bcpss-teachers/language-studio/studio-core.js";
import { fadingFramesFlag } from "../bcpss-teachers/language-studio/studio-kinds/_flags.js";
import { fadingFrame, stemOf } from "../bcpss-teachers/language-studio/studio-kinds/_kit.js";
import mountInfoGap from "../bcpss-teachers/language-studio/studio-kinds/info_gap.js";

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
  // The info_gap integration tests below are about this feature's own behavior, so the flag is ON
  // by default here; the dedicated "flag off" test overrides it back to false for its own run.
  fadingFramesFlag.setLocalOverride(true);
  try {
    return await fn();
  } finally {
    fadingFramesFlag.setLocalOverride(null);
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.localStorage = prev.localStorage;
    globalThis.Node = prev.Node;
  }
}

test("stemOf: the leading, blank-bearing portion of a frame", () => {
  assert.equal(stemOf("The ___ is a ___."), "The ___");
  assert.equal(stemOf("What is the ___?"), "What is the ___");
});

test("stemOf: falls back to the first clause when a frame has no blank (negative control)", () => {
  assert.equal(stemOf("Tell your partner the shape."), "Tell your partner the shape");
});

test("fadingFrame: Starter (l1_2) starts full and fades slowest", () => {
  const f = fadingFrame({ level: "l1_2" });
  assert.equal(f.rung(), "full");
  f.recordSuccess();
  f.recordSuccess();
  assert.equal(f.rung(), "full", "l1_2 needs 3 successes per rung; 2 is not enough yet");
  f.recordSuccess();
  assert.equal(f.rung(), "stem");
});

test("fadingFrame: Stretch (l5_6) starts already at the stem and fades on the very next success", () => {
  const f = fadingFrame({ level: "l5_6" });
  assert.equal(
    f.rung(),
    "stem",
    "Stretch needs less scaffolding from the first try, not the same full frame as Starter",
  );
  f.recordSuccess();
  assert.equal(f.rung(), "none");
});

test("fadingFrame: Core (l3_4) sits between the two — starts full, fades faster than Starter", () => {
  const f = fadingFrame({ level: "l3_4" });
  assert.equal(f.rung(), "full");
  f.recordSuccess();
  f.recordSuccess();
  assert.equal(f.rung(), "stem", "l3_4 needs only 2 successes per rung");
});

test("fadingFrame: a miss resets progress toward the NEXT rung, but never un-fades what already shrank (negative control)", () => {
  const f = fadingFrame({ level: "l3_4" });
  f.recordSuccess(); // 1 of 2 toward stem
  f.recordMiss(); // resets the streak
  f.recordSuccess();
  assert.equal(
    f.rung(),
    "full",
    "the reset streak means this is only 1 of 2 again, not yet at stem",
  );
  f.recordSuccess();
  assert.equal(f.rung(), "stem");
  f.recordMiss(); // a miss AFTER reaching stem must not un-fade back to full
  assert.equal(f.rung(), "stem");
});

test("fadingFrame.display: shows the full frame, then the stem, then nothing, as the rung advances", () => {
  const f = fadingFrame({ level: "l5_6" }); // starts at stem for a short test
  assert.equal(f.display("The ___ is a ___."), "The ___");
  f.recordSuccess();
  assert.equal(f.display("The ___ is a ___."), "");
});

function mountBoxDetectives(level) {
  const state = {};
  const ctx = {
    level,
    payload: {
      goal: "Find out the missing facts.",
      a: {
        title: "Detective A",
        has: [{ k: "Color", v: "blue" }],
        // Two needs so two SEPARATE real successes (not two re-checks of one unchanged answer)
        // can be earned across two checks — dedup-by-need is a deliberate anti-spam design, not
        // something this test should route around.
        needs: ["Shape", "Size"],
      },
      b: {
        title: "Detective B",
        has: [
          { k: "Shape", v: "square" },
          { k: "Size", v: "small" },
        ],
        needs: ["Color"],
      },
      ask_frames: ["What is the ___?"],
      tell_frames: ["The ___ is ___."],
    },
    shuffle,
    rng,
    tts,
    esc: (s) => String(s),
    announce,
    vocabIcon: makeVocabIcon([]),
    loadState: () => state.saved,
    saveState: (obj) => {
      state.saved = obj;
    },
  };
  const root = document.createElement("div");
  mountInfoGap(root, ctx);
  return root;
}

function frameTextFor(root, sideSelector) {
  const card = root.querySelector(sideSelector);
  return [...card.querySelectorAll(".ig-frames .st-chip")].map((c) => c.textContent).join(" | ");
}

test("info_gap: Box Detectives — a correct answer fades that side's own frame, the other side's frame is untouched", () => {
  return withDom(() => {
    const root = mountBoxDetectives("l3_4");
    const inputs = [...root.querySelectorAll('[data-side="a"] .ig-need input')];
    const before = frameTextFor(root, '[data-side="a"]');
    assert.ok(before.includes("What is the ___?"), "full frame shown before any check");

    // First real success: get "Shape" right, leave "Size" blank (wrong).
    inputs[0].value = "square";
    inputs[0].dispatchEvent(new window.Event("input"));
    root.querySelector(".ig-actions button").click();
    const afterOneCheck = frameTextFor(root, '[data-side="a"]');
    assert.equal(
      afterOneCheck,
      before,
      "l3_4 needs 2 successes per rung; 1 correct need has not faded it yet",
    );

    // Second real success: now also get "Size" right.
    inputs[1].value = "small";
    inputs[1].dispatchEvent(new window.Event("input"));
    root.querySelector(".ig-actions button").click();
    const afterTwoChecks = frameTextFor(root, '[data-side="a"]');
    assert.ok(
      !afterTwoChecks.includes("What is the ___?"),
      `expected the stem, not the full frame: ${afterTwoChecks}`,
    );
    assert.ok(
      afterTwoChecks.includes("What is the ___"),
      `expected the stem to still show: ${afterTwoChecks}`,
    );

    // Side B never answered anything right, so its frame must still be the full, un-faded frame.
    const sideB = frameTextFor(root, '[data-side="b"]');
    assert.ok(
      sideB.includes("The ___ is ___."),
      "the untouched side's frame must not fade (negative control)",
    );
  });
});

test("info_gap negative control: a side that never gets anything right keeps its full frame forever", () => {
  return withDom(() => {
    const root = mountBoxDetectives("l3_4");
    for (let i = 0; i < 5; i++) root.querySelector(".ig-actions button").click(); // always wrong (blank input)
    const sideA = frameTextFor(root, '[data-side="a"]');
    assert.ok(
      sideA.includes("What is the ___?"),
      "no successes at all means no fade, however many times you check",
    );
  });
});

test("flag OFF: info_gap renders exactly as it did before this feature — the frame never fades, however many real successes happen (real negative control)", () => {
  return withDom(() => {
    fadingFramesFlag.setLocalOverride(false);
    const root = mountBoxDetectives("l5_6"); // Stretch would normally start faded AND fade fastest
    const inputs = [...root.querySelectorAll('[data-side="a"] .ig-need input')];
    inputs[0].value = "square";
    inputs[0].dispatchEvent(new window.Event("input"));
    inputs[1].value = "small";
    inputs[1].dispatchEvent(new window.Event("input"));
    root.querySelector(".ig-actions button").click(); // both needs right on the first try
    const sideA = frameTextFor(root, '[data-side="a"]');
    assert.ok(
      sideA.includes("What is the ___?") && sideA.includes("The ___ is ___."),
      `the flag being off must mean the full, un-faded frame even on Stretch with a real success: ${sideA}`,
    );
  });
});
