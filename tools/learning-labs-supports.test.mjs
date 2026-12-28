// The lab toolbar aids: the reading queue, which elements get read, and the no-speech fallback.
import assert from "node:assert/strict";
import {
  createReadingQueue,
  mountLabSupports,
  readable,
  sayable,
} from "../curriculum/learning-labs/shared/lab-supports.mjs";

// Queue: one at a time, in order, then quiet.
const spoken = [];
let hushed = 0;
let repaints = 0;
const queue = createReadingQueue(
  (item) => spoken.push(item),
  () => {
    hushed += 1;
    queue.next();
  },
  () => {
    repaints += 1;
  },
);
assert.equal(queue.reading, false, "nothing plays until asked");
queue.start(["a", "b", "c"]);
assert.deepEqual(spoken, ["a"]);
queue.next();
queue.next();
assert.deepEqual(spoken, ["a", "b", "c"]);
assert.equal(queue.reading, true);
queue.next();
assert.equal(queue.reading, false, "quiet after the last one");

// Stop: the reader reports "stopped" from inside stop(); that must not start the next item.
spoken.length = 0;
queue.start(["a", "b"]);
queue.stop();
assert.deepEqual(spoken, ["a"]);
assert.equal(queue.reading, false);
assert.equal(hushed, 1);
queue.stop();
assert.equal(hushed, 1, "stopping while quiet does not call the reader");
assert.ok(repaints > 0);

// readable(): outermost matches only, in page order, minus skipped areas.
const node = (name, { skip = false, inside = [] } = {}) => ({
  name,
  closest: () => (skip ? {} : null),
  contains(other) {
    return other === this || inside.includes(other);
  },
});
const span = node("nested");
const panel = {
  querySelectorAll: () => [
    node("heading"),
    node("label", { inside: [span] }),
    span,
    node("score", { skip: true }),
  ],
};
assert.deepEqual(
  readable(panel).map((el) => el.name),
  ["heading", "label"],
);

// On device only: a language is spoken only when a saved voice exists for it.
const line = ({ spanish = false, holdsSpanish = false } = {}) => ({
  closest: () => (spanish ? {} : null),
  querySelector: () => (holdsSpanish ? {} : null),
});
const only =
  (...codes) =>
  (code) =>
    codes.includes(code);
assert.equal(sayable(line(), only()), false, "no saved voice, nothing is spoken");
assert.equal(sayable(line(), only("en")), true);
assert.equal(sayable(line({ spanish: true }), only("en")), false);
assert.equal(sayable(line({ holdsSpanish: true }), only("en")), false);
assert.equal(sayable(line({ holdsSpanish: true }), only("en", "es")), true);
assert.equal(sayable(line({ spanish: true }), only("es")), true);

// A device without speech gets the Workbench link and no read-aloud button.
const made = [];
globalThis.window = { addEventListener() {} };
globalThis.document = {
  addEventListener() {},
  createElement: (tag) => {
    const el = {
      tag,
      setAttribute(k, v) {
        this[k] = v;
      },
    };
    made.push(el);
    return el;
  },
};
const after = { after() {} };
const mount = () =>
  mountLabSupports({ after, panel: () => panel, tab: () => "brief", lang: () => "en" });
mount();
const [button] = made.filter((el) => el.id === "read-aloud");
assert.ok(
  made.some((el) => el.href),
  "the Workbench link is still offered",
);
assert.equal(button.hidden, true);
console.log("learning-labs supports: reading queue, selection and fallback OK");
