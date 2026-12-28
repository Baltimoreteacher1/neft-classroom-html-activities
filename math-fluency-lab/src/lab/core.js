/** What every part of the page shares: the saved state, the words of the chosen language, saving and reading aloud. */
import { makeSet } from "./lab-math.js";
import { makeFrac } from "./pictures.js";
import { TEXT } from "./text.js";

export const $ = (id) => document.getElementById(id);
export const named = (name) => [...document.getElementsByName(name)];
export const KEY = "math-fluency-lab:v1";
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const freshSet = (kind, level) => ({ kind, level, queue: makeSet(kind, level), log: [], missed: [], misses: 0, done: false, work: null });

/** `app.state` is what gets saved. `app.t` and the fraction helpers follow the language. */
const freshState = (lang) => ({
    lang,
    wall: { n: 1, d: 2 },
    a: { n: 3, d: 4 },
    b: { n: 1, d: 6 },
    op: "+",
    view: "bars",
    goal: 0,
    goalMet: false,
    practice: freshSet("+", 1),
    table: { story: 0, times: [1, 2, 4, 5], blank: [null, 1, 1, 0] },
    cells: ["", "", "", ""],
    right: [true, false, false, false],
    batches: 1,
    stars: {}, // best first-try count for a full set, by kind and level
});
export const app = { state: freshState("en") };
/** For the next student on a shared device. Only the language stays. */
export function startOver() {
  app.state = freshState(app.state.lang);
}
export function useLanguage(lang) {
  app.state.lang = lang;
  app.t = TEXT[lang];
  Object.assign(app, makeFrac(app.t));
}
useLanguage("en");

/* ---------- Saving ---------- */
let timer;
export const snapshot = () => ({ ...app.state, typed: [$("ans-n").value, $("ans-d").value] });
/** Saves on this device without a name. A student who makes a resume code gets the same work there. */
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot()));
  } catch {
    // Storage is off or full: the lab still works, it just starts fresh next time.
  }
  window.NeftSaveResume?.save?.("auto");
}
export function changed() {
  clearTimeout(timer);
  timer = setTimeout(save, 400);
}
export const readWhole = (el) => (/^\d{1,4}$/.test(el.value.trim()) ? Number(el.value) : null);

/* ---------- Read aloud ---------- */
export const speech = window.speechSynthesis;
export const spoken = (s, words) =>
  s.replace(/\{(\?|\d+)\/(\d+)\}/g, (_, n, d) => ` ${n === "?" ? words.what : n} ${words.over} ${d} `).replace(/−/g, ` ${words.minus} `);
let speaking = null;
export function hush() {
  if (!speaking) return;
  speaking.textContent = speaking.dataset.idle;
  speaking = null;
  speech.cancel();
}
export function speak(button, text, lang) {
  const again = speaking === button;
  hush();
  if (again) return;
  const u = new SpeechSynthesisUtterance(spoken(text, TEXT[lang]));
  u.lang = lang === "es" ? "es-US" : "en-US";
  u.rate = 0.9;
  button.dataset.idle = button.textContent;
  button.textContent = app.t.stop;
  speaking = button;
  u.onend = u.onerror = () => speaking === button && hush();
  speech.speak(u);
}
