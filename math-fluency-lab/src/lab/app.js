/** Starts the Math Fluency Lab page: tabs, language, the word sliders, and saved work. */
import { $, KEY, app, changed, hush, readable, save, snapshot, speak, speech, spoken, startOver, useLanguage } from "./core.js";
import { closeExplore, drawExplore } from "./explore.js";
import { checkRatioCell, GOALS, limitReason, OPS, validTable, WALL } from "./lab-math.js";
import { clearAnswer, refreshPractice } from "./practice.js";
import { drawRatio } from "./ratios.js";
import { TRY } from "./walk.js";
import { drawWall } from "./wall.js";

/* ---------- Words ---------- */
const tries = [...document.querySelectorAll("[data-try]")];
function drawTry(el) {
  const { t, rich, state } = app;
  const input = el.querySelector("input");
  const [picture, text] = TRY[el.dataset.try][3](Number(input.value), t);
  el.querySelector(".pic").innerHTML = picture;
  el.querySelector("p").innerHTML = rich(text);
  input.setAttribute("aria-label", t.tryIt(el.closest(".word").querySelector(`dt [lang="${state.lang}"]`).textContent));
  input.setAttribute("aria-valuetext", spoken(text, t));
}
for (const el of tries) {
  const [min, max, value] = TRY[el.dataset.try];
  el.innerHTML = `<div class="pic" aria-hidden="true"></div><input type="range" min="${min}" max="${max}" value="${value}"><p></p>`;
  el.querySelector("input").addEventListener("input", () => drawTry(el));
}
for (const el of document.querySelectorAll("[data-say]"))
  el.addEventListener("click", () => {
    const words = el.closest(".word").querySelectorAll(`span[lang="${el.dataset.say}"], dd[lang="${el.dataset.say}"]`);
    speak(el, [...words].map((w) => w.textContent).join(". ").replace(/(\d)\/(\d)/g, "{$1/$2}"), el.dataset.say);
  });

for (const el of document.querySelectorAll("[data-read]"))
  el.addEventListener("click", () => speak(el, readable(el.dataset.read), app.state.lang));

/* ---------- One activity at a time ---------- */
const tabs = [...document.querySelectorAll(".top nav a")];
function showTab(focus) {
  const id = tabs.some((a) => a.hash === location.hash) ? location.hash.slice(1) : "equal";
  hush();
  for (const a of tabs) {
    const on = a.hash === `#${id}`;
    $(a.hash.slice(1)).hidden = !on;
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  if (!focus) return;
  $(`${id}-title`).focus({ preventScroll: true });
  scrollTo(0, 0);
}
addEventListener("hashchange", () => showTab(true));

/* ---------- Language ---------- */
function setLanguage(lang) {
  hush();
  useLanguage(lang);
  const { t } = app;
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t[el.dataset.t];
  for (const el of document.querySelectorAll("[data-t-label]")) el.setAttribute("aria-label", t[el.dataset.tLabel]);
  for (const el of document.querySelectorAll("[data-op]:not(.board)")) el.textContent = t.opNames[el.dataset.op];
  for (const el of document.querySelectorAll("[data-level]")) el.textContent = t.levels[el.dataset.level - 1];
  for (const el of document.querySelectorAll("[data-say]")) {
    const word = el.closest(".word").querySelector(`dt [lang="${el.dataset.say}"]`).textContent;
    el.setAttribute("aria-label", `${el.textContent}: ${t.listen}, ${word}`);
  }
  const other = lang === "en" ? "es" : "en";
  $("lang").textContent = other === "es" ? "Español" : "English";
  $("lang").lang = other;
  $("note").textContent = "";
  closeExplore();
  tries.forEach(drawTry);
  drawWall();
  drawExplore();
  refreshPractice();
  drawRatio();
}
$("lang").addEventListener("click", () => {
  setLanguage(app.state.lang === "en" ? "es" : "en");
  changed();
});

/* ---------- Save and resume: saved work is checked before it is used ---------- */
const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const okFrac = (x) => isInt(x?.n, 0, 24) && isInt(x?.d, 2, 12) && !limitReason(x);
const okProblem = (p) => okFrac(p?.a) && okFrac(p?.b) && p.b.n > 0 && OPS.includes(p.op) && [undefined, true].includes(p.seen);
const okPractice = (p) =>
  [...OPS, "mix"].includes(p?.kind) && isInt(p.level, 1, 3) && isInt(p.misses, 0, 1e6) && typeof p.done === "boolean" &&
  [p.queue, p.log, p.missed].every(Array.isArray) && isInt(p.queue.length, 1, 8) && p.queue.every(okProblem) && p.missed.every(okProblem) &&
  isInt(p.log.length, p.done ? 1 : 0, p.queue.length) && p.log.every((x) => x === 0 || x === 1);
const digits = (x) => (typeof x === "string" && /^\d{0,4}$/.test(x) ? x : "");
function restore(s) {
  if (!s || typeof s !== "object") return;
  const next = { ...app.state };
  if (WALL.includes(s.wall?.d) && isInt(s.wall.n, 1, s.wall.d)) next.wall = s.wall;
  if (okFrac(s.a) && okFrac(s.b)) Object.assign(next, { a: s.a, b: s.b });
  if (OPS.includes(s.op)) next.op = s.op;
  if (s.view === "line") next.view = "line";
  if (isInt(s.goal, 0, GOALS.length)) Object.assign(next, { goal: s.goal, goalMet: s.goalMet === true });
  // Always replaced: stars left on screen may belong to another student.
  next.stars = Object.fromEntries(
    Object.entries(s.stars || {}).filter(([k, v]) => /^([+−×÷]|mix)[123]$/.test(k) && isInt(v, 0, 8)),
  );
  // The picture inside `practice.work` is checked again when it is drawn.
  if (okPractice(s.practice)) next.practice = s.practice;
  if (validTable(s.table) && Array.isArray(s.cells)) {
    next.table = s.table;
    next.cells = [0, 1, 2, 3].map((c) => digits(s.cells[c]));
    // Worked out again rather than trusted.
    next.right = next.cells.map((v, c) => !c || (v !== "" && checkRatioCell(s.table, s.table.blank[c], c, Number(v), app.t).ok && s.right?.[c] === true));
    next.batches = isInt(s.batches, 1, s.table.times[3]) ? s.batches : 1;
  }
  closeExplore();
  clearAnswer();
  app.state = next;
  $("ans-n").value = digits(s.typed?.[0]);
  $("ans-d").value = digits(s.typed?.[1]);
  setLanguage(s.lang === "es" ? "es" : "en");
}

if (!speech) for (const el of document.querySelectorAll("[data-say], [data-read]")) el.hidden = true;
setLanguage("en");
showTab(false);
try {
  restore(JSON.parse(localStorage.getItem(KEY)));
} catch {
  // Unreadable save: keep the fresh start already on screen.
}
document.addEventListener("nsr:session-reset", () => {
  hush();
  closeExplore();
  clearAnswer();
  startOver();
  setLanguage(app.state.lang);
  localStorage.removeItem(KEY);
});
addEventListener("pagehide", () => {
  hush();
  save();
});
document.addEventListener("DOMContentLoaded", () => {
  const nsr = window.NeftSaveResume;
  if (!nsr) return;
  nsr.registerStateProvider(snapshot);
  nsr.registerStateRestorer(restore);
  nsr.init({});
});
