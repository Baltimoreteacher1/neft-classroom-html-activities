// Mounts the real Mentor Sentence Lab and Sentence Gym steps in jsdom and drives them the way a
// student would — proves the UI actually works, not just the pure logic underneath it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

async function withDom(run) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>");
  const prev = { document: globalThis.document, window: globalThis.window, Node: globalThis.Node };
  globalThis.document = dom.window.document;
  globalThis.window = dom.window;
  globalThis.Node = dom.window.Node;
  try {
    await run();
  } finally {
    globalThis.document = prev.document;
    globalThis.window = prev.window;
    globalThis.Node = prev.Node;
  }
}

const MENTOR_SENTENCE = {
  mentor_sentence:
    "To find the surface area of the box, I decomposed its net into six rectangles because every face of a rectangular prism is a rectangle.",
  gist: "The speaker splits a flat pattern into rectangles and explains why that works.",
  chunks: [
    {
      text: "To find the surface area of the box,",
      role: "The goal",
      color_token: "concept",
      student_question: "What does the speaker want to find out?",
    },
    {
      text: "I decomposed its net into six rectangles",
      role: "The strategy",
      color_token: "precision",
      student_question: "What did the speaker do?",
    },
    {
      text: "because",
      role: "The reason signal",
      color_token: "connector",
      student_question: "Which word tells you a reason is coming?",
    },
    {
      text: "every face of a rectangular prism is a rectangle.",
      role: "The proof",
      color_token: "evidence",
      student_question: "What fact makes the strategy work?",
    },
  ],
};

const NOTES = [
  {
    sentence:
      "The top and bottom are each 6 cm by 4 cm, so each has an area of 24 square centimeters.",
    note: "top+bottom 24",
  },
  {
    sentence:
      "The front and back are each 6 cm by 3 cm, so each has an area of 18 square centimeters.",
    note: "front+back 18",
  },
];
const CONNECTORS = ["because", "so", "since", "if … then", "therefore", "although"];

async function setupWl(level = "l3_4") {
  const { wl, loadState } = await import("../bcpss-teachers/writing-lab/wl-core.js");
  wl.unitId = "g6-math-u1-test";
  wl.unit = { grade: 6 };
  wl.studio = { connectors: CONNECTORS, vocab: [] };
  wl.connections = { mentor_sentence_unpacking: MENTOR_SENTENCE };
  wl.w = { notes: NOTES, transitions: [], extra_words: [] };
  wl.level = level;
  wl.state = loadState();
  return wl;
}

test("stepMentor: renders the real mentor sentence and all four chunks with a category row each", async () => {
  await withDom(async () => {
    await setupWl();
    const { stepMentor } = await import("../bcpss-teachers/writing-lab/wl-steps-f.js");
    const root = document.createElement("div");
    stepMentor(root);
    assert.ok(root.textContent.includes(MENTOR_SENTENCE.mentor_sentence));
    const chunkCards = root.querySelectorAll(".wl-mentor-chunk");
    assert.equal(chunkCards.length, 4);
    for (const card of chunkCards) assert.equal(card.querySelectorAll(".wl-choice").length, 4);
  });
});

test("stepMentor: tapping the right category for a chunk marks it correct and updates feedback", async () => {
  await withDom(async () => {
    await setupWl();
    const { stepMentor } = await import("../bcpss-teachers/writing-lab/wl-steps-f.js");
    const root = document.createElement("div");
    stepMentor(root);
    const firstCard = root.querySelector(".wl-mentor-chunk"); // chunk 0, color_token "concept"
    const goalBtn = [...firstCard.querySelectorAll(".wl-choice")].find(
      (b) => b.textContent === "The goal",
    );
    goalBtn.click();
    assert.equal(goalBtn.classList.contains("st-chip--ok"), true);
    const fb = root.querySelector(".wl-fb");
    assert.match(fb.textContent, /that part is the goal/i);
  });
});

test("stepMentor: tapping the wrong category marks it wrong, not silently accepted", async () => {
  await withDom(async () => {
    await setupWl();
    const { stepMentor } = await import("../bcpss-teachers/writing-lab/wl-steps-f.js");
    const root = document.createElement("div");
    stepMentor(root);
    const firstCard = root.querySelector(".wl-mentor-chunk"); // chunk 0 is "concept", not "evidence"
    const wrongBtn = [...firstCard.querySelectorAll(".wl-choice")].find(
      (b) => b.textContent === "The proof",
    );
    wrongBtn.click();
    assert.equal(wrongBtn.classList.contains("st-chip--no"), true);
    assert.match(root.querySelector(".wl-fb").textContent, /not quite/i);
  });
});

test("stepMentor: the parallel-sentence box rejects a near-copy of the mentor sentence, in the real UI", async () => {
  await withDom(async () => {
    await setupWl();
    const { stepMentor } = await import("../bcpss-teachers/writing-lab/wl-steps-f.js");
    const root = document.createElement("div");
    stepMentor(root);
    const box = root.querySelector("textarea.wl-input");
    assert.ok(box, "parallel-sentence textarea rendered");
    box.value =
      "To find the surface area of the box, I decomposed its net into six rectangles because every face is a rectangle.";
    box.dispatchEvent(new window.Event("input", { bubbles: true }));
    const fbs = root.querySelectorAll(".wl-fb");
    const parallelFb = fbs[fbs.length - 1];
    assert.match(parallelFb.textContent, /too close to the mentor sentence/i);
  });
});

test("stepGym (Core, starts at combine): the real combine box checks against this unit's connectors", async () => {
  await withDom(async () => {
    await setupWl("l3_4");
    const { stepGym } = await import("../bcpss-teachers/writing-lab/wl-steps-f.js");
    const root = document.createElement("div");
    stepGym(root);
    const card = root.querySelector(".wl-gym");
    assert.ok(card, "at least one pair card rendered");
    const box = card.querySelector("textarea.wl-input");
    box.value = `${NOTES[0].sentence.replace(/\.$/, "")} because ${NOTES[1].sentence.toLowerCase()}`;
    box.dispatchEvent(new window.Event("input", { bubbles: true }));
    assert.match(card.querySelector(".wl-fb").textContent, /good/i);
  });
});

test("stepGym (Stretch, starts past combine): shows a real seeded starting sentence, not a blank combine box", async () => {
  await withDom(async () => {
    await setupWl("l5_6");
    const { stepGym } = await import("../bcpss-teachers/writing-lab/wl-steps-f.js");
    const root = document.createElement("div");
    stepGym(root);
    const card = root.querySelector(".wl-gym");
    assert.match(card.textContent, /starting sentence/i);
    assert.equal(
      card.querySelectorAll("textarea.wl-input").length,
      2,
      "add-reason and add-unit only, combine is skipped",
    );
  });
});

test("mentorSentenceLabEnabled / sentenceGymEnabled: both ship on (registry default true, per the 13-flag switch-on)", async () => {
  const { mentorSentenceLabEnabled } = await import(
    "../bcpss-teachers/writing-lab/wl-mentor-sentence.js"
  );
  const { sentenceGymEnabled } = await import("../bcpss-teachers/writing-lab/wl-sentence-gym.js");
  assert.equal(mentorSentenceLabEnabled(), true);
  assert.equal(sentenceGymEnabled(), true);
  assert.equal(mentorSentenceLabEnabled(false), false, "a teacher can turn it off for one device");
  assert.equal(sentenceGymEnabled(false), false, "a teacher can turn it off for one device");
});

test("negative control: with both flags turned off, the Writing Lab step filter excludes mentor/gym — same step count and order as before this feature", async () => {
  // Mirrors wl-app.js's real steps() predicate without needing to boot the full app module (which
  // queries #wlMain/#wlLevel at import time); this is the same decision wl-app.js's filter makes.
  const { mentorSentenceLabEnabled } = await import(
    "../bcpss-teachers/writing-lab/wl-mentor-sentence.js"
  );
  const { sentenceGymEnabled } = await import("../bcpss-teachers/writing-lab/wl-sentence-gym.js");
  const STEPS = [
    "audience",
    "notes",
    "bbs",
    "expand",
    "gym",
    "frag",
    "appos",
    "sub",
    "mentor",
    "plan",
  ];
  const filtered = STEPS.filter((key) => {
    if (key === "mentor") return mentorSentenceLabEnabled(false);
    if (key === "gym") return sentenceGymEnabled(false);
    return true;
  });
  assert.deepEqual(filtered, [
    "audience",
    "notes",
    "bbs",
    "expand",
    "frag",
    "appos",
    "sub",
    "plan",
  ]);
});
