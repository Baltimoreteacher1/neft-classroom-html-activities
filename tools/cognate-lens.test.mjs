// Cognate Lens (Part 1 Feature 7): a flag that adds false-friend flagging to the Vocabulary
// Reading word card, reusing vocab-studio.js's own falseCognateNote (hand-authored
// FALSE_COGNATE_WATCH list + the unit's own l1_watchouts) - never inventing a new list. The
// already-unconditional cognate pill in both Vocabulary and Reading is untouched either way.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { cognateLensFlag } from "../bcpss-teachers/language-studio/studio-kinds/_flags.js";
import { renderVocabReader } from "../bcpss-teachers/vocab-reader.js";
import { falseCognateNote } from "../bcpss-teachers/vocab-studio.js";

async function withDom(fn) {
  const dom = new JSDOM("<!doctype html><body></body></html>", {
    url: "https://thelanguagepage.com/bcpss-teachers/",
  });
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    localStorage: globalThis.localStorage,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Node = dom.window.Node;
  globalThis.localStorage = dom.window.localStorage;
  try {
    return await fn();
  } finally {
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.Node = prev.Node;
    globalThis.localStorage = prev.localStorage;
  }
}

test("falseCognateNote (reused, not reimplemented): the hand-authored list catches a known false friend", () => {
  assert.match(falseCognateNote("record", []), /remember/);
});

test("falseCognateNote negative control: a term with no match in either source returns empty, never invented", () => {
  assert.equal(falseCognateNote("triangle", []), "");
});

test("flag: cognate_lens ships dark (default false), override wins when passed", () => {
  assert.equal(cognateLensFlag.isEnabled(), false);
  assert.equal(cognateLensFlag.isEnabled({ cognate_lens: true }), true);
});

function mountReader() {
  const container = document.createElement("div");
  document.body.append(container);
  const unit = { id: "g6-math-u1", unit_title: "Boxes", grade: 6 };
  const reading = {
    genre: "story",
    title: "t",
    texts: { "3_4": "We looked at the record of nets." },
    questions: [],
  };
  const vocab = [{ term: "record", def: "something written down", cognate: "" }];
  renderVocabReader(container, {
    unit,
    reading,
    vocab,
    wida: "3_4",
    l1Watchouts: [{ friction_point: "Students confuse net with the Spanish word for red." }],
  });
  return container;
}

function clickTerm(container, term) {
  const el = document.createElement("span");
  el.dataset.vrTerm = term;
  container.append(el);
  el.dispatchEvent(new window.Event("click", { bubbles: true }));
}

test("flag OFF: the word card shows no false-friend note at all (real negative control, same as before this feature)", () => {
  return withDom(() => {
    cognateLensFlag.setLocalOverride(false);
    try {
      const container = mountReader();
      clickTerm(container, "record");
      const card = container.querySelector("[data-vr-card]");
      assert.doesNotMatch(card.innerHTML, /vs-feedback/);
    } finally {
      cognateLensFlag.setLocalOverride(null);
    }
  });
});

test("flag ON: a term with a real false-friend note shows it on the word card", () => {
  return withDom(() => {
    cognateLensFlag.setLocalOverride(true);
    try {
      const container = mountReader();
      clickTerm(container, "record");
      const card = container.querySelector("[data-vr-card]");
      assert.match(card.innerHTML, /vs-feedback is-warn/);
      assert.match(card.innerHTML, /remember/);
    } finally {
      cognateLensFlag.setLocalOverride(null);
    }
  });
});

test("flag ON, a term with no false-friend data: no note shown, nothing invented", () => {
  return withDom(() => {
    cognateLensFlag.setLocalOverride(true);
    try {
      const container = mountReader();
      const unit = { id: "g6-math-u1" };
      renderVocabReader(container, {
        unit,
        reading: {
          genre: "s",
          title: "t",
          texts: { "3_4": "The triangle is here." },
          questions: [],
        },
        vocab: [{ term: "triangle", def: "a 3-sided shape" }],
        wida: "3_4",
        l1Watchouts: [],
      });
      clickTerm(container, "triangle");
      assert.doesNotMatch(container.querySelector("[data-vr-card]").innerHTML, /vs-feedback/);
    } finally {
      cognateLensFlag.setLocalOverride(null);
    }
  });
});
