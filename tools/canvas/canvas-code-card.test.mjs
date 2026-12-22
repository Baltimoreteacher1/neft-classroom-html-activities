// The completion-code card: Spanish and a short wait are opt-in, and neither may
// change what is sent. Without them the card is the English one, at once.
import assert from "node:assert/strict";

const cards = [];
const sent = [];
const timers = [];
const el = () => ({
  style: {},
  attrs: {},
  setAttribute(k, v) {
    this.attrs[k] = v;
  },
  addEventListener() {},
  querySelector: () => el(),
  querySelectorAll: () => [],
  focus() {},
  select() {},
  remove() {},
});
globalThis.document = {
  activeElement: null,
  getElementById: () => null,
  createElement: el,
  addEventListener() {},
  removeEventListener() {},
  body: { appendChild: (c) => cards.push(c) },
};
const parent = { postMessage: (m) => sent.push(m) };
globalThis.window = {
  parent,
  location: { search: "", pathname: "/math/" },
  document: globalThis.document,
};
globalThis.location = globalThis.window.location;
window.NeftCanvasCodec = {
  encode: () => "NTG1.code",
  decode: () => ({ payload: { n: "", s: 3, m: 5, pc: 60 } }),
};
const realTimeout = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms) => timers.push({ fn, ms });
await import("../../assets/canvas-code-ui.js");
const ui = window.NeftCanvasCodeUI;
const settle = () => new Promise((r) => setImmediate(r));
const result = { activityId: "a", score: 3, maxScore: 5 };

ui.show(result);
await settle();
assert.equal(cards.length, 1, "with no options the card is up at once");
assert.match(cards[0].innerHTML, /Your completion code/);
assert.match(cards[0].innerHTML, /Score recorded: <strong>3\/5<\/strong> \(60%\)/);
assert.equal(cards[0].lang, undefined);
const plain = JSON.stringify(sent.splice(0));

timers.length = 0;
ui.show(result, { lang: "es", delay: 2200 });
assert.equal(JSON.stringify(sent), plain, "the score is sent at once, and is the same score");
await settle();
assert.equal(cards.length, 1, "the card waits");
const wait = timers.find((t) => t.ms === 2200);
assert.ok(wait);
wait.fn();
assert.equal(cards.length, 2);
const es = cards[1].innerHTML;
assert.equal(cards[1].lang, "es");
assert.match(es, /Tu código de finalización/);
assert.match(es, /NTG1\.code/);
assert.ok(
  !/Your|Score|Copy|Close|Paste|Click|Go back/.test(es),
  "no English left on the Spanish card",
);

ui.show(result, { lang: "fr" });
await settle();
assert.match(
  cards[2].innerHTML,
  /Your completion code/,
  "an unknown language falls back to English",
);
globalThis.setTimeout = realTimeout;
console.log("PASS canvas code card: English unchanged, Spanish complete, score never waits");
