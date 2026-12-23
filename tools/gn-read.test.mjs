// Listen & read and the text view (graphic-novels/_shared/gn-read.js): which books get it, what counts
// as a line, what the text view holds (never hints or worked examples), and the notebook.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";
import { beatText } from "../graphic-novels/_shared/gn-cinema.js";
import { isHeldUnit, linesIn } from "../graphic-novels/_shared/gn-lines.js";
import { CLUE_LIMIT, createNotebook } from "../graphic-novels/_shared/gn-notebook.js";
import { createReadingView } from "../graphic-novels/_shared/gn-reading-view.js";
import { listBooks } from "./lib/gn-layer.mjs";

const boot = (file) =>
  new JSDOM(readFileSync(file, "utf8"), {
    runScripts: "dangerously",
    virtualConsole: new VirtualConsole(),
    url: "http://localhost/graphic-novels/axiom-city/book.html",
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    },
  });

// ---- the books held for Units 1 and 10, and only those
const held = [];
for (const { file } of listBooks()) {
  const unit = /unit:\s*"((?:[^"\\]|\\.)*)"/.exec(readFileSync(file, "utf8"))?.[1];
  assert.ok(unit, `${basename(file)}: no VOLUME.unit`);
  if (isHeldUnit(unit))
    held.push(
      basename(file)
        .replace(/^axiom-city-/, "")
        .replace(/\.html$/, ""),
    );
}
assert.deepEqual(held.map((n) => /^(u\d+-e\d+|vol-\d+)/.exec(n)[1]).sort(), [
  "u1-e1",
  "u1-e2",
  "u1-e3",
  "u1-e4",
  "u10-e1",
  "u10-e2",
  "vol-01",
  "vol-10",
]);
assert.equal(isHeldUnit("Unit 11 · Later"), false);

// ---- what a line is
const { document } = new JSDOM("<!doctype html><body></body>").window;
const page = document.createElement("div");
page.innerHTML = `
  <div class="chapterband">Episode 1</div>
  <div class="page-inner">
    <div class="gn-comic"><div class="panel"><div class="gn-art" role="img" aria-label="Maya holds two paint cans."></div>
      <div class="balloon"><span class="who">MAYA</span>Mix <button class="gn-term">ratio</button> 2:5<span data-gn-m></span></div>
      <div class="gn-sign">SALE<br>40% off</div>
    </div></div>
    <p>Keep <b>both</b> parts.</p>
    <div class="gatebox"><header><h3>Gate 1</h3></header><div class="gateprompt">How many cans?</div>
      <div class="gwidget"><p>widget</p></div><div class="gatehint" hidden>secret hint</div><button class="gatecheck">CHECK</button></div>
  </div>
  <div class="pagefoot"><span>PAGE 1 / 2</span></div>`;
// Panel View reads a line from its markup: a line break must not run two words together
const tally = new JSDOM(
  '<p><span class="who">Dev</span>Half-hour blocks:<br>12 · 3<br><b>Count</b> them.<span data-gn-m>x</span></p>',
).window.document.querySelector("p");
assert.equal(beatText(tally), "Half-hour blocks: 12 · 3 Count them.");

const got = linesIn(page, { pictures: true }).map((l) => [l.kind, l.who, l.text()]);
assert.deepEqual(got, [
  ["picture", "", "Maya holds two paint cans."],
  ["balloon", "MAYA", "Mix ratio 2:5"],
  ["sign", "", "SALE, 40% off"],
  ["text", "", "Keep both parts."],
  ["gate", "", "Gate 1"],
  ["gate", "", "How many cans?"],
]);
assert.equal(
  linesIn(page).some((l) => l.kind === "picture"),
  false,
);

// ---- the notebook
const saved = {};
const notebook = createNotebook({
  get: (k, d) => saved[k] ?? d,
  set: (k, v) => {
    saved[k] = v;
  },
});
let changes = 0;
notebook.onChange(() => changes++);
assert.equal(notebook.toggleMark(4), true);
notebook.toggleMark(1);
assert.deepEqual(notebook.marks(), [1, 4]);
assert.equal(notebook.toggleMark(4), false);
assert.equal(notebook.toggleClue({ p: 2, t: "3 bottles for every 2 riders", who: "ROHAN" }), true);
assert.equal(notebook.hasClue({ p: 2, t: "3 bottles for every 2 riders" }), true);
assert.equal(notebook.toggleClue({ p: 2, t: "3 bottles for every 2 riders" }), false);
for (let i = 0; i < CLUE_LIMIT + 5; i++) notebook.toggleClue({ p: 0, t: `clue ${i}` });
assert.equal(notebook.clues().length, CLUE_LIMIT);
assert.equal(changes, 3 + 2 + CLUE_LIMIT + 5);
saved.clues = "damaged";
assert.deepEqual(notebook.clues(), []);

// ---- the text view of a real book: every page, every gate question, no help text
const book = listBooks().find((b) => basename(b.file).includes("u3-e1"));
const dom = boot(book.file);
const w = dom.window;
const PAGES = w.eval("PAGES");
const GATES = w.eval("GATES");
Object.assign(globalThis, {
  document: w.document,
  PAGES,
  GATES,
  VOLUME: w.eval("VOLUME"),
  solved: w.eval("solved"),
});
const fresh = createNotebook({ get: (_k, d) => d, set() {} });
const view = createReadingView({
  notebook: fresh,
  tools: w.document.createElement("span"),
  readFrom() {},
  openPage() {},
  beforeClose() {},
});
view.open(0);
const root = w.document.getElementById("gnRead");
const text = root.textContent;
assert.equal(root.querySelectorAll(".gnr-page").length, PAGES.length);
const plain = (html) => {
  const d = w.document.createElement("div");
  d.innerHTML = html;
  return d.textContent.replace(/\s+/g, " ").trim();
};
for (const g of Object.values(GATES)) {
  assert.ok(text.includes(plain(g.title)), "gate title");
  for (const help of [...g.hints, ...g.worked.steps, g.worked.q])
    assert.ok(
      !text.includes(plain(help).slice(0, 60)),
      `help text in the text view: ${help.slice(0, 40)}`,
    );
}
assert.equal(root.querySelectorAll("input,select,textarea,.gwidget").length, 0);
assert.ok(view.lines().length > 30);
assert.ok(root.querySelectorAll(".gnr-picture").length > 5, "pictures are described");
view.close();
assert.equal(root.hidden, true);

console.log(`gn-read: ${held.length} held books, lines, notebook and text view OK`);
