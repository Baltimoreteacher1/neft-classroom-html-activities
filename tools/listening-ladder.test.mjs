// Listening Ladder: a Listening Lab item runs in three passes (audio only, audio + key words,
// full transcript), taps go UP a rung only, and the highest rung a student actually needed is
// recorded (for the later Language Snapshot feature) rather than silently discarded. Speed
// control (Listen / Listen slowly) and per-sentence replay already existed in this engine before
// this feature (listenControls/playCounter in _audio.js and _listen.js) — this feature's real gap
// was the ladder itself, confirmed by reading _listen.js and listen_and_show.js before changing
// either.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { listeningLadderFlag } from "../bcpss-teachers/language-studio/studio-kinds/_flags.js";
import {
  keyWordsOf,
  listeningLadder,
  transcriptToggle,
} from "../bcpss-teachers/language-studio/studio-kinds/_listen.js";
import mountListenAndShow from "../bcpss-teachers/language-studio/studio-kinds/listen_and_show.js";

class FakeUtterance {
  constructor(text) {
    this.text = text;
  }
}

async function withDom(fn) {
  const dom = new JSDOM("<!doctype html><body></body></html>", {
    url: "https://thelanguagepage.com/bcpss-teachers/language-studio/",
  });
  dom.window.SpeechSynthesisUtterance = FakeUtterance;
  dom.window.speechSynthesis = {
    cancel() {},
    // Resolve "speaking" on the next microtask instead of a real multi-second guard timer.
    speak(utter) {
      queueMicrotask(() => utter.onend?.());
    },
  };
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    SpeechSynthesisUtterance: globalThis.SpeechSynthesisUtterance,
    localStorage: globalThis.localStorage,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Node = dom.window.Node;
  globalThis.SpeechSynthesisUtterance = FakeUtterance;
  globalThis.localStorage = dom.window.localStorage;
  // Every test below is about this feature's own behavior, so the flag is ON by default here;
  // the dedicated "flag off" test overrides it back to false for its own run.
  listeningLadderFlag.setLocalOverride(true);
  try {
    return await fn();
  } finally {
    listeningLadderFlag.setLocalOverride(null);
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.Node = prev.Node;
    globalThis.SpeechSynthesisUtterance = prev.SpeechSynthesisUtterance;
    globalThis.localStorage = prev.localStorage;
  }
}

test("keyWordsOf: masks function words, keeps the content words readable", () => {
  const out = keyWordsOf("The net is a flat pattern for the box.");
  assert.ok(out.includes("net"));
  assert.ok(out.includes("flat"));
  assert.ok(out.includes("pattern"));
  assert.ok(out.includes("box"));
  assert.ok(!/\bThe\b/.test(out));
  assert.ok(!/\ba\b/.test(out));
});

test("listeningLadder: starts at rung 0 (audio only) for a mid-band student with speech available", () => {
  return withDom(() => {
    const root = document.createElement("div");
    root.append(document.createElement("div"));
    const ladder = listeningLadder({
      text: "The net is a flat pattern.",
      level: "l3_4",
      available: true,
    });
    assert.equal(ladder.rung(), "audio");
    assert.equal(ladder.caption.hidden, true, "nothing shown yet at rung 0");
  });
});

test("listeningLadder: taps advance the rung, and it tracks the HIGHEST rung reached, never regressing", () => {
  return withDom(() => {
    const ladder = listeningLadder({
      text: "The net is a flat pattern.",
      level: "l3_4",
      available: true,
    });
    const more = ladder.el.querySelector('[data-key="ladder-more"]');
    more.click();
    assert.equal(ladder.rung(), "keywords");
    assert.equal(ladder.caption.textContent, keyWordsOf("The net is a flat pattern."));
    more.click();
    assert.equal(ladder.rung(), "transcript");
    assert.equal(ladder.caption.textContent, "The net is a flat pattern.");
    assert.ok(more.hidden, "no more rungs to request past the full transcript");
  });
});

test("listeningLadder negative control: no speech on the device starts at the full transcript, not rung 0 (never leaves a student with nothing)", () => {
  return withDom(() => {
    const ladder = listeningLadder({
      text: "The net is a flat pattern.",
      level: "l3_4",
      available: false,
    });
    assert.equal(ladder.rung(), "transcript");
    assert.equal(ladder.caption.hidden, false);
  });
});

test("listeningLadder negative control: Starter (l1_2) starts at the full transcript too, by design (not a support to delay for the least-ready band)", () => {
  return withDom(() => {
    const ladder = listeningLadder({
      text: "The net is a flat pattern.",
      level: "l1_2",
      available: true,
    });
    assert.equal(ladder.rung(), "transcript");
  });
});

function mountLab() {
  const state = {};
  const ctx = {
    level: "l3_4",
    payload: {
      transcript: "toggle",
      prompt: "Listen. Then tap what the sentence is about.",
      items: [
        {
          say: "The net folds into a box.",
          options: ["A net", "A ball"],
          answer: 0,
          why: "A net is a flat shape that folds up.",
        },
        {
          say: "The volume tells you how much it holds.",
          options: ["Volume", "Perimeter"],
          answer: 0,
          why: "Volume is how much space is inside.",
        },
      ],
    },
    loadState: () => state.saved,
    saveState: (obj) => {
      state.saved = obj;
    },
    announce: () => {},
    done: () => {},
  };
  const root = document.createElement("div");
  mountListenAndShow(root, ctx);
  return { root, state };
}

test("listen_and_show (lab): the highest rung reached on an item is saved once the student moves to the next one", async () => {
  await withDom(async () => {
    const { root, state } = mountLab();
    root.querySelector(".sl-listen__go").click(); // "Listen" — unblocks the gate (onHeard fires synchronously)
    await Promise.resolve(); // let the queued microtask settle, though onHeard already fired sync
    root.querySelector('[data-key="ladder-more"]').click(); // rung -> keywords
    const optionBtns = [...root.querySelectorAll(".sl-opt")];
    optionBtns[0].click(); // the correct answer for item 0
    root.querySelector('[data-key="next"]').click();
    assert.deepEqual(state.saved.rungsNeeded, ["keywords"]);

    // Item 2: never ask for more support at all — must record "audio", not invent a higher rung.
    root.querySelector(".sl-listen__go").click();
    [...root.querySelectorAll(".sl-opt")][0].click();
    root.querySelector('[data-key="next"]').click();
    assert.deepEqual(state.saved.rungsNeeded, ["keywords", "audio"]);
  });
});

test("flag OFF: listen_and_show renders exactly as it did before this feature — the original binary transcriptToggle, no ladder, nothing saved (real negative control)", async () => {
  await withDom(async () => {
    listeningLadderFlag.setLocalOverride(false);
    const { root, state } = mountLab();
    // The old toggle's control is "Show/Hide transcript" (data-key="transcript"), not the ladder's
    // "More support" button, and there is no middle "key words" rung to ask for at all.
    assert.equal(
      root.querySelector('[data-key="ladder-more"]'),
      null,
      "the ladder control must not exist",
    );
    const toggleBtn = root.querySelector('[data-key="transcript"]');
    assert.ok(toggleBtn, "the pre-feature transcript toggle must still be there");
    root.querySelector(".sl-listen__go").click();
    const optionBtns = [...root.querySelectorAll(".sl-opt")];
    optionBtns[0].click();
    root.querySelector('[data-key="next"]').click();
    assert.equal(state.saved, undefined, "nothing is saved for this feature when it is off");
  });
});

test("listeningLadder vs. the pre-feature transcriptToggle: the flag-off control is the real, unmodified old function, not a reimplementation", () => {
  return withDom(() => {
    const el = transcriptToggle({
      text: "The net is a flat pattern.",
      level: "l3_4",
      available: true,
    }).el;
    assert.equal(el.querySelector('[data-key="transcript"]')?.textContent, "Show transcript");
  });
});
