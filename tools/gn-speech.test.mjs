// Read-aloud for the Axiom City books (graphic-novels/_shared/gn-speech.js): maths is said the way a
// teacher would say it, nothing in any book is left as a bare symbol or loses a number, and the player
// speaks only when asked.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";
import { beatText, cutShots } from "../graphic-novels/_shared/gn-cinema.js";
import { linesIn } from "../graphic-novels/_shared/gn-lines.js";
import {
  createPlayer,
  DEFAULT_RATE,
  englishVoices,
  readRate,
  toSpeech,
  writeRate,
} from "../graphic-novels/_shared/gn-speech.js";
import { listBooks } from "./lib/gn-layer.mjs";

// ---- how notation is said
const CASES = [
  // ratios and clock times look alike
  ["mix 2:5 now", "mix 2 to 5 now"],
  ["green : gold", "green to gold"],
  ["2 parts blue : 5 parts white.", "2 parts blue to 5 parts white."],
  ["3 scoops mix : 2 cups water", "3 scoops mix to 2 cups water"],
  ["(gray:amber, 1:3)", "(gray to amber, 1 to 3)"],
  ["at 8:15 a.m.", "at 8:15 a.m."],
  ["3 : 2", "3 to 2"],
  ["at 6:14.", "at 6:14."],
  ["Lights out 06:00.", "Lights out 6:00."],
  ["4:51 AM.", "4:51 AM."],
  ["8 : ▢", "8 to blank"],
  // fractions
  ["3/4 of it", "3 fourths of it"],
  ["1/2 cup", "1 half cup"],
  ["4 ½ cups", "4 and 1 half cups"],
  ["2 3/4", "2 and 3 fourths"],
  ["9¼", "9 and 1 fourth"],
  ["6/25.", "6 over 25."],
  ["−¾.", "negative 3 fourths."],
  // signs
  ["3 × 4 = 12", "3 times 4 equals 12"],
  ["9 − 4", "9 minus 4"],
  ["original − discount.", "original minus discount."],
  ["(100% − discount%)", "(100 percent minus discount percent )"],
  ["Range = max − min", "Range equals max minus min"],
  ["− undoes +.", "minus undoes plus ."],
  ["m − 6 = 9.", "m minus 6 equals 9."],
  ["Down to −8 tonight", "Down to negative 8 tonight"],
  ["(−3, 2)", "(negative 3, 2)"],
  ["x ≥ 12", "x is greater than or equal to 12"],
  ["|−6| = 6", "the absolute value of negative 6 equals 6"],
  ["3·3·3 = 27", "3 times 3 times 3 equals 27"],
  ["51 · 38 · 60", "51, 38, 60"],
  // grouping is heard
  ["4(5 + 3) = 32", "4 times the quantity 5 plus 3, equals 32"],
  ["(8 + 7) + 3", "the quantity 8 plus 7, plus 3"],
  ["3(x+4)", "3 times the quantity x plus 4,"],
  // powers, percents, decimals, units
  ["x² + 3⁴", "x squared plus 3 to the power of 4"],
  ["40% off", "40 percent off"],
  ["9x + .5", "9x plus 0.5"],
  ["12 m²", "12 square meters"],
  ["??? m²", "blank square meters"],
  ["0.4 km/min", "0.4 kilometers per minute"],
  // money
  ["$45", "45 dollars"],
  ["$1.60", "1 dollar and 60 cents"],
  ["$0.70", "70 cents"],
  ["$12.05", "12 dollars and 5 cents"],
  ["$3.20 / kg", "3 dollars and 20 cents per kilogram"],
  ["$__", "blank dollars"],
  // ranges and lesson numbers are not subtraction
  ["quarters 0–9", "quarters 0 to 9"],
  ["Lesson 3-1", "Lesson 3 dash 1"],
  ["2, 6, 18, __", "2, 6, 18, blank"],
  ["add/subtract", "add or subtract"],
  ["a wait — then go", "a wait — then go"],
];
for (const [printed, said] of CASES) assert.equal(toSpeech(printed).say, said, printed);

// each spoken word points back at the printed word it came from (Panel View's follow-along)
const { say, map } = toSpeech("pay $3.20 now");
assert.equal(say, "pay 3 dollars and 20 cents now");
assert.deepEqual(map[1], { at: 4, from: 4, to: 9 });

// ---- every line of every book: no notation left over, no number lost
const RAW = /[×÷=+<>≤≥≠≈%°^²³⁴⁵⁶½⅓⅔¼¾⅕⅖⅗⅛▢→·−$]|\d-\d|__|\d\/\d/;
// said in words on purpose: fractions, money, leading zeros
const REWORDED = /\d+\/\d+|\$\d[\d,]*(\.\d+)?|(?<![\d.])0(?=\d)/g;
// clock times keep their colon; every other colon between two things is a ratio
const CLOCK =
  /\b\d{1,2}:0\d\b|\b0\d:\d\d\b|\b\d{1,2}:\d\d(?=\s*(?:[ap]\.?m|sharp))|(?<=\bat )\d{1,2}:\d\d/gi;
const RATIO = /(?<=[\p{L}\p{N}▢]) : (?=[\p{L}\p{N}▢])|(?<=\d):(?=\d)|(?<=\p{L}):(?=\p{L})/gu;
const heard = (s, re) => (s.match(re) || []).length;
const problems = [];
let count = 0;
for (const { file } of listBooks()) {
  const dom = new JSDOM(readFileSync(file, "utf8"), {
    runScripts: "dangerously",
    virtualConsole: new VirtualConsole(),
    url: "http://localhost/graphic-novels/axiom-city/book.html",
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    },
  });
  // pages, gate titles, questions and hints, and the Easy read wording of all of them
  const html = JSON.parse(
    dom.window.eval(
      "JSON.stringify(PAGES.map((p) => p.html).concat(Object.values(GATES).flatMap((g) => [g.title, g.prompt, ...g.hints].map((t) => `<div>${t}</div>`))))",
    ),
  );
  const easy = dom.window.document.getElementById("gn-easy");
  const collect = (v) => {
    if (typeof v === "string") html.push(`<div>${v}</div>`);
    else if (v) Object.values(v).forEach(collect);
  };
  if (easy) collect(JSON.parse(easy.textContent));
  const parse = (markup) => {
    const box = dom.window.document.createElement("div");
    box.innerHTML = markup;
    return box;
  };
  const check = (printed) => {
    const spoken = toSpeech(printed).say;
    count++;
    const where = `${basename(file)}: ${printed.slice(0, 90)} => ${spoken.slice(0, 90)}`;
    if (!spoken && /[\p{L}\p{N}]/u.test(printed)) problems.push(`silent ${where}`);
    if (RAW.test(spoken)) problems.push(`notation ${where}`);
    for (const n of printed.replace(REWORDED, " ").match(/\d+/g) || [])
      if (!spoken.includes(n)) problems.push(`lost ${n} ${where}`);
    for (const time of printed.match(CLOCK) || [])
      if (!spoken.includes(time.replace(/^0/, ""))) problems.push(`clock ${time} ${where}`);
    if (heard(spoken, /\bto\b/g) < heard(printed.replace(CLOCK, " "), RATIO))
      problems.push(`ratio without "to" ${where}`);
    if (heard(spoken, /\b(minus|negative)\b/gi) < heard(printed, /−/g))
      problems.push(`minus not said ${where}`);
  };
  for (const part of html)
    for (const line of linesIn(parse(part), { pictures: true })) check(line.text());
  // Panel View takes its lines from the markup its own way
  const pages = JSON.parse(
    dom.window.eval("JSON.stringify(PAGES.map(({ html, gate, ch }) => ({ html, gate, ch })))"),
  );
  for (const shot of cutShots(pages, parse)) {
    const panel = shot.type === "panel" ? shot : shot.panel;
    if (!panel) continue;
    const inside = [...panel.el.children].filter((el) => !el.matches(".gn-art,.gn-sign"));
    for (const el of [...panel.before, ...inside, ...panel.notes])
      if (el.textContent.trim()) check(beatText(el));
  }
  dom.window.close();
}
assert.ok(count > 3000, `only ${count} lines read`);
assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems`);

// ---- speed is remembered, and only a known speed is used
const box = new Map();
const store = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
assert.equal(readRate(store), DEFAULT_RATE);
writeRate(1.1, store);
assert.equal(readRate(store), 1.1);
writeRate(7, store);
assert.equal(readRate(store), DEFAULT_RATE);
assert.equal(
  readRate({
    getItem() {
      throw new Error("blocked");
    },
  }),
  DEFAULT_RATE,
);

// ---- on-device English voices first, never a joke voice
const voices = [
  { name: "Google US English", lang: "en-US", localService: false },
  { name: "Zarvox", lang: "en-US", localService: true },
  { name: "Samantha", lang: "en-US", localService: true },
  { name: "Monica", lang: "es-MX", localService: true },
];
assert.deepEqual(
  englishVoices({ getVoices: () => voices }).map((v) => v.name),
  ["Samantha"],
);

// ---- the player
const spoken = [];
let cancels = 0;
const synth = {
  getVoices: () => voices,
  speak: (u) => spoken.push(u),
  cancel: () => cancels++,
};
class Utterance {
  constructor(text) {
    this.text = text;
  }
}
let rate = 0.9;
const marked = [];
const states = [];
const player = createPlayer({
  synth,
  Utterance,
  getRate: () => rate,
  onLine: (line) => marked.push(line?.id ?? null),
  onState: (s, problem) => states.push(problem ? `${s}:${problem}` : s),
});
assert.equal(spoken.length, 0, "nothing is spoken until play");
const lines = [
  { id: "a", who: "MAYA", text: () => "Mix 2:5." },
  { id: "b", who: "MAYA", text: () => "Now 3 × 2." },
  { id: "c", who: "", text: () => "The end." },
];
player.play(lines);
assert.equal(spoken.at(-1).text, "Maya: Mix 2 to 5.");
assert.equal(spoken.at(-1).rate, 0.9);
const first = spoken.at(-1);
first.onend();
assert.equal(spoken.at(-1).text, "Now 3 times 2.", "a speaker is named once");
const second = spoken.at(-1);
player.pause();
assert.equal(player.state, "paused");
const before = spoken.length;
second.onend(); // the cancelled utterance reports back late
assert.equal(spoken.length, before, "a paused player says nothing");
player.resume();
assert.equal(spoken.at(-1).text, "Now 3 times 2.", "resume starts the same line again");
rate = 1.1;
player.restartLine();
assert.equal(spoken.at(-1).rate, 1.1);
spoken.at(-1).onend();
spoken.at(-1).onend();
assert.equal(player.state, "idle");
assert.deepEqual(marked.at(-1), null);
player.play(lines, 2);
assert.equal(spoken.at(-1).text, "The end.");
spoken.at(-1).onerror({ error: "canceled" }); // another widget cancelled speech
assert.equal(player.state, "idle");
assert.equal(states.at(-1), "idle");
player.play(lines);
spoken.at(-1).onerror({ error: "synthesis-failed" });
assert.equal(states.at(-1), "idle:failed");
const sofar = cancels;
player.stop();
assert.equal(cancels, sofar, "stop when idle does not cancel another widget's speech");

console.log(`gn-speech: ${CASES.length} notation cases, ${count} book lines, player OK`);
