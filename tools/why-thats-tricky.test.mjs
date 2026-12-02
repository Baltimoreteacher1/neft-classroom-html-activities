// Why That's Tricky: a wrong answer's feedback/hint should target the UNIT'S OWN documented L1
// friction point (connections.l1_watchouts) before falling back to a generic hint, and must never
// invent a misconception the unit's data doesn't actually have — it logs instead.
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
import { whyThatsTricky } from "../bcpss-teachers/language-studio/studio-kinds/_flags.js";
import { createKit } from "../bcpss-teachers/language-studio/studio-kinds/_kit.js";
import mountCloze from "../bcpss-teachers/language-studio/studio-kinds/cloze.js";
import mountWordSort from "../bcpss-teachers/language-studio/studio-kinds/word_sort.js";

const WATCHOUTS = [
  {
    l1_group: "Spanish speakers",
    friction_point:
      "'Net' is read as 'red' (network) and 'face' as 'cara', which hides the math meaning.",
    quick_fix: "Pair each word with a drawing of the net before using it in a sentence.",
  },
];

async function withDom(fn) {
  const dom = new JSDOM("<!doctype html><body></body></html>", {
    url: "https://thelanguagepage.com/bcpss-teachers/language-studio/",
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
  // Every test below is about the feature's own behavior, so the flag is ON by default here;
  // the dedicated "flag off" tests at the bottom override it back to false for their own run.
  whyThatsTricky.setLocalOverride(true);
  try {
    return await fn();
  } finally {
    whyThatsTricky.setLocalOverride(null);
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.Node = prev.Node;
    globalThis.localStorage = prev.localStorage;
  }
}

function baseCtx(connections) {
  return {
    level: "l3_4",
    activity: { title: "t" },
    studio: { vocab: [{ term: "net", pos: "noun", def: "a flat pattern that folds into a box" }] },
    connections,
    shuffle,
    rng,
    tts,
    esc: (s) => String(s),
    announce,
    vocabIcon: makeVocabIcon([]),
    loadState: () => undefined,
    saveState: () => {},
  };
}

test("kit.watchoutFor: finds the unit's own friction point for a matching word", () => {
  return withDom(() => {
    const root = document.createElement("div");
    const kit = createKit(root, baseCtx({ l1_watchouts: WATCHOUTS }), "test");
    assert.equal(kit.watchoutFor("net"), WATCHOUTS[0]);
    assert.equal(kit.watchoutFor("Net"), WATCHOUTS[0], "case-insensitive");
  });
});

test("kit.watchoutFor: returns null (never invents one) when nothing matches (negative control)", () => {
  return withDom(() => {
    const root = document.createElement("div");
    const kit = createKit(root, baseCtx({ l1_watchouts: WATCHOUTS }), "test");
    assert.equal(kit.watchoutFor("volume"), null);
  });
});

test("kit.watchoutFor: returns null when the unit has no connections/l1_watchouts at all (negative control)", () => {
  return withDom(() => {
    const root = document.createElement("div");
    const kit = createKit(root, baseCtx(null), "test");
    assert.equal(kit.watchoutFor("net"), null);
    const kit2 = createKit(root, baseCtx({}), "test");
    assert.equal(kit2.watchoutFor("net"), null);
  });
});

function mountClozeWrong(connections, vocab) {
  const root = document.createElement("div");
  const ctx = baseCtx(connections);
  if (vocab) ctx.studio = { vocab };
  ctx.payload = { text: "Fold the {1} to make a box.", answers: ["net"], bank: ["net", "lid"] };
  mountCloze(root, ctx);
  // l3_4's kit.hintAfter is 2: miss the same gap twice before a hint shows.
  for (let n = 0; n < 2; n++) {
    const blank = root.querySelector('[data-blank="0"]');
    const wrongChip = [...root.querySelectorAll(".sg-chip")].find((c) =>
      c.textContent.includes("lid"),
    );
    wrongChip.click();
    blank.click();
    root.querySelector('[data-key="check"]').click();
  }
  return root.querySelector(".sg-feedback").textContent;
}

test("cloze: a wrong gap whose answer matches a watchout shows the unit's real friction point, not the generic POS hint", () => {
  return withDom(() => {
    const fb = mountClozeWrong({ l1_watchouts: WATCHOUTS });
    assert.ok(fb.includes("Watch out:"), `expected a watchout hint, got: ${fb}`);
    assert.ok(fb.includes("'Net' is read as 'red'"));
    assert.ok(
      !fb.includes("it is a noun"),
      "must not also show the generic POS hint once a real watchout is found",
    );
  });
});

test("cloze negative control: no matching watchout data falls back to the existing generic hint, logging why instead of inventing one", () => {
  return withDom(() => {
    const logs = [];
    const origDebug = console.debug;
    console.debug = (msg) => logs.push(msg);
    let fb;
    try {
      fb = mountClozeWrong(null); // no connections at all for this unit
    } finally {
      console.debug = origDebug;
    }
    assert.ok(!fb.includes("Watch out:"), "no invented watchout");
    assert.ok(fb.includes("it is a noun"), "falls back to the real vocab part-of-speech hint");
    assert.equal(
      logs.length,
      0,
      "a real fallback (POS hint) existed, so nothing needed logging this time",
    );
  });
});

test("cloze negative control: NEITHER a watchout NOR a vocab part of speech logs why, rather than showing nothing silently or faking a hint", () => {
  return withDom(() => {
    const logs = [];
    const origDebug = console.debug;
    console.debug = (msg) => logs.push(msg);
    let fb;
    try {
      fb = mountClozeWrong(null, []); // no connections AND no vocab entry: no POS fallback is possible
    } finally {
      console.debug = origDebug;
    }
    assert.ok(!fb.includes("Watch out:"));
    assert.ok(!fb.includes("it is a"), "no fabricated part of speech");
    assert.equal(logs.length, 1);
    assert.match(logs[0], /no targeted hint for gap 1.*"net"/);
  });
});

function mountWordSortWrong(connections, vocab) {
  const root = document.createElement("div");
  const ctx = baseCtx(connections);
  if (vocab) ctx.studio = { vocab };
  ctx.payload = {
    items: [
      { text: "net", cat: 0 },
      { text: "lid", cat: 1 },
    ],
    categories: [{ name: "Box parts" }, { name: "Other" }],
  };
  mountWordSort(root, ctx);
  // Miss up to kit.hintAfter (2 for l3_4) times on the same word to cross the hint threshold.
  for (let n = 0; n < 2; n++) {
    root.querySelector('[data-key="w0"]').click(); // select "net"
    root.querySelector('[data-cat="1"]').click(); // wrong bucket
  }
  return root.querySelector(".sg-feedback").textContent;
}

test("word_sort: a wrong placement whose word matches a watchout shows the unit's real friction point, not the generic vocab definition", () => {
  return withDom(() => {
    const fb = mountWordSortWrong({ l1_watchouts: WATCHOUTS }, [
      { term: "net", def: "a flat pattern" },
    ]);
    assert.ok(fb.includes("Watch out:"), `expected a watchout hint, got: ${fb}`);
    assert.ok(fb.includes("'Net' is read as 'red'"));
    assert.ok(
      !fb.includes("means a flat pattern"),
      "must not show the generic def hint once a real watchout is found",
    );
  });
});

test("word_sort negative control: no matching watchout falls back to the real vocab definition, no invention", () => {
  return withDom(() => {
    const fb = mountWordSortWrong(null, [
      { term: "net", def: "a flat pattern that folds into a box" },
    ]);
    assert.ok(!fb.includes("Watch out:"));
    assert.ok(fb.includes("means a flat pattern"));
  });
});

test("word_sort negative control: neither a watchout nor a vocab definition logs why, rather than inventing one", () => {
  return withDom(() => {
    const logs = [];
    const origDebug = console.debug;
    console.debug = (msg) => logs.push(msg);
    let fb;
    try {
      fb = mountWordSortWrong(null, []);
    } finally {
      console.debug = origDebug;
    }
    assert.ok(!fb.includes("Watch out:"));
    assert.ok(!fb.includes("means"), "no fabricated definition");
    assert.equal(logs.length, 1);
    assert.match(logs[0], /no targeted hint for "net"/);
  });
});

test("flag OFF: cloze renders exactly as it did before this feature, even with a matching watchout in the data (real negative control)", () => {
  return withDom(() => {
    whyThatsTricky.setLocalOverride(false);
    const logs = [];
    const origDebug = console.debug;
    console.debug = (msg) => logs.push(msg);
    let fb;
    try {
      fb = mountClozeWrong({ l1_watchouts: WATCHOUTS });
    } finally {
      console.debug = origDebug;
    }
    assert.ok(!fb.includes("Watch out:"), "the flag being off must mean no watchout lookup at all");
    assert.ok(fb.includes("it is a noun"), "falls back to the pre-feature POS hint");
    assert.equal(
      logs.length,
      0,
      "no diagnostic logging either — the feature is off, not silently failing",
    );
  });
});

test("flag OFF: word_sort renders exactly as it did before this feature, even with a matching watchout in the data (real negative control)", () => {
  return withDom(() => {
    whyThatsTricky.setLocalOverride(false);
    const logs = [];
    const origDebug = console.debug;
    console.debug = (msg) => logs.push(msg);
    let fb;
    try {
      fb = mountWordSortWrong({ l1_watchouts: WATCHOUTS }, [
        { term: "net", def: "a flat pattern" },
      ]);
    } finally {
      console.debug = origDebug;
    }
    assert.ok(!fb.includes("Watch out:"), "the flag being off must mean no watchout lookup at all");
    assert.ok(
      fb.includes("means a flat pattern"),
      "falls back to the pre-feature vocab-definition hint",
    );
    assert.equal(logs.length, 0);
  });
});
