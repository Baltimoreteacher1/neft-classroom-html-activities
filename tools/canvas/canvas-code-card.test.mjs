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
  appendChild() {},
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
const waiting = new Set();
globalThis.window = {
  addEventListener: (type, fn) => type === "nt-code-now" && waiting.add(fn),
  removeEventListener: (_type, fn) => waiting.delete(fn),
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

// The student clicks Next before the wait is over: the card opens now, and only once.
timers.length = 0;
ui.show(result, { lang: "es", delay: 2200 });
await settle();
const before = cards.length;
for (const fn of [...waiting]) fn();
timers.find((t) => t.ms === 2200).fn();
assert.equal(cards.length, before + 1, "moving on shows the card once, not again mid-level");
assert.equal(waiting.size, 0);

// The card asks for a name: until there is one, it never says that the code is copied.
Object.assign(window.NeftCanvasCodec, { savedName: () => "", nameBox: () => el() });
for (const [lang, ask, never] of [
  ["en", /Type your name, then tap/, /copied/i],
  ["es", /Escribe tu nombre y luego toca/, /copiado/i],
]) {
  ui.show(result, { lang, askName: true });
  await settle();
  assert.match(cards.at(-1).innerHTML, ask);
  assert.ok(!never.test(cards.at(-1).innerHTML), `${lang}: nothing is called copied yet`);
}
const count = cards.length;

// The finished-everything card is on its way: this one stands aside.
timers.length = 0;
window.__ntBridgeCard = true;
ui.show(result, { lang: "es", delay: 2200 });
await settle();
timers.find((t) => t.ms === 2200).fn();
assert.equal(cards.length, count, "two code cards never stack");
globalThis.setTimeout = realTimeout;
console.log("PASS canvas code card: English unchanged, Spanish complete, score never waits");
