// What Canvas is told: extra levels never count, for or against.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  afterCode,
  finishedAll,
  report,
  showCodeNow,
} from "../../math/games/universe/runtime/report.js";

const core = ["a", "b", "c"];
const levels = [
  ...core.map((id) => ({ id })),
  ...Array.from({ length: 9 }, (_, i) => ({ id: `x${i}`, extra: true })),
];
/** Run the real report() with a recording Canvas bridge; returns the calls it made. */
function sent(completed, at = 0) {
  const calls = [];
  globalThis.window = /** @type {any} */ ({
    NeftCanvasBridge: {
      complete: (p) => calls.push(["complete", p]),
      reportScore: (p) => calls.push(["score", p]),
    },
  });
  const summary = { byLesson: {}, misconceptions: {}, decisions: 0, accepted: 0 };
  report(
    /** @type {any} */ ({
      evidence: { summary: () => summary },
      level: levels[at],
      levelIndex: at,
      save: { completed },
      def: { id: "test", levels },
    }),
  );
  delete globalThis.window;
  return calls;
}

test("the original levels alone are 100%", () => {
  assert.deepEqual(sent(core), [["complete", 100]]);
});
test("extras do not raise a partial score", () => {
  assert.deepEqual(sent(["a", "x0", "x1", "x2", "x3"], 4), [["score", 33]]);
});
test("extras do not lower a finished one", () => {
  assert.deepEqual(sent([...core, "x0"], 3), [["complete", 100]]);
});
test("finishing only an extra sends no score", () => {
  assert.deepEqual(sent(["x0"], 3), []);
});
test("a level id no longer in the game is not counted", () => {
  assert.deepEqual(sent(["a", "retired", "gone"]), [["score", 33]]);
});
test("the game is finished only when every level is, not when the last one is", () => {
  assert.equal(finishedAll(levels, ["x8"]), false, "last level opened from a lesson link");
  assert.equal(finishedAll(levels, core), false, "extras are still there to play");
  assert.equal(
    finishedAll(
      levels,
      levels.map((l) => l.id),
    ),
    true,
  );
});
test("moving on brings the code card at once, even if its script is still loading", () => {
  let card;
  globalThis.window = /** @type {any} */ ({
    NeftCanvasBridge: {
      complete: (_p, o) => {
        card = o.card;
      },
    },
    dispatchEvent() {},
  });
  const evidence = {
    summary: () => ({ byLesson: {}, misconceptions: {}, decisions: 0, accepted: 0 }),
  };
  report(
    /** @type {any} */ ({
      evidence,
      level: levels[0],
      levelIndex: 0,
      save: { completed: core },
      def: { id: "test", levels },
    }),
  );
  assert.ok(card.delay >= 5000, "the ending is seen first");
  showCodeNow();
  assert.equal(card.delay, 0);
  delete globalThis.window;
});
test("a code card on its way is seen and closed before the next level starts", async () => {
  let up = false;
  globalThis.window = /** @type {any} */ ({
    dispatchEvent: () => {
      up = true;
    },
  });
  globalThis.document = /** @type {any} */ ({ getElementById: () => (up ? {} : null) });
  let started = 0;
  const go = () => {
    started++;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  report(
    /** @type {any} */ ({
      evidence: {
        summary: () => ({ byLesson: {}, misconceptions: {}, decisions: 0, accepted: 0 }),
      },
      level: levels[0],
      levelIndex: 0,
      save: { completed: core },
      def: { id: "test", levels },
    }),
  );
  afterCode(go);
  afterCode(go); // a double click
  await wait(400);
  assert.equal(started, 0, "the card is still open");
  up = false;
  await wait(200);
  assert.equal(started, 1, "closing it starts the level, once");
  afterCode(go);
  assert.equal(started, 2, "with no card on its way there is no wait");
  delete globalThis.window;
  delete globalThis.document;
});

/** Run the real report() for one level and return what the gradebook tool is told. */
function score(lesson, byLesson) {
  globalThis.window = /** @type {any} */ ({ dispatchEvent: () => true });
  const payload = report(
    /** @type {any} */ ({
      evidence: { summary: () => ({ byLesson, misconceptions: {}, decisions: 5, accepted: 4 }) },
      level: { id: "a", lesson },
      levelIndex: 0,
      save: { completed: [] },
      def: { id: "test", levels },
    }),
  );
  showCodeNow();
  delete globalThis.window;
  return [payload.score, payload.maxScore];
}

test("a review level reports the answers given, not 0 of 1", () => {
  assert.deepEqual(score("review", { "5-5": { decisions: 5, accepted: 4 } }), [4, 5]);
});
test("a lesson level still reports only its own lesson", () => {
  assert.deepEqual(score("5-5", { "5-5": { decisions: 3, accepted: 2 } }), [2, 3]);
  assert.deepEqual(score("8-3", { "5-5": { decisions: 3, accepted: 2 } }), [0, 1]);
});
