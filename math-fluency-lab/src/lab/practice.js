/** Practice: a problem on the left, a picture to work it out on, and a pen. */
import { $, app, calm, changed, freshSet, hush, named, readWhole } from "./core.js";
import { createInk } from "./ink.js";
import { checkAnswer, conclude, explain } from "./lab-math.js";
import { openLesson } from "./lesson.js";
import { model } from "./pictures.js";
import { createStage } from "./stage.js";
import { sense, solved } from "./stage-model.js";
import { walkFraction } from "./walk.js";

let lesson = null;
const stage = createStage($("practice-stage"), (s) => {
  if (lesson) lesson.changed(s);
  else app.state.practice.work = s;
  changed();
});

/* ---------- Pen ---------- */
/** Lines of the picture that pen marks stay with when the picture changes size. */
function edges() {
  const from = $("ink").getBoundingClientRect();
  const parts = [...$("practice-stage").querySelectorAll(".srow:not(.guess) .track, .stage-row, .area-stage")].map((el) => el.getBoundingClientRect());
  return { x: parts.slice(0, 1).flatMap((r) => [r.left - from.left, r.right - from.left]), y: parts.flatMap((r) => [r.top - from.top, r.bottom - from.top]) };
}
const ink = createInk($("ink"), edges, (n) => {
  const buttons = [$("ink-undo"), $("ink-clear")];
  const held = buttons.includes(document.activeElement);
  for (const el of buttons) el.disabled = !n;
  // A button that turns off would drop the keyboard's place on the page.
  if (!n && held) [...named("tool")].find((r) => r.checked).focus();
});
function pick(tool) {
  for (const r of named("tool")) r.checked = r.value === tool;
  const [name, color] = tool.split(" ");
  ink.use(name, color);
}
for (const r of named("tool")) r.addEventListener("change", () => pick(r.value));
$("ink-undo").addEventListener("click", ink.undo);
$("ink-clear").addEventListener("click", ink.clear);
ink.clear();

/* ---------- Full screen ---------- */
function setBig(on) {
  document.body.classList.toggle("big-work", on);
  $("bigger").textContent = on ? app.t.smaller : app.t.bigger;
  $("bigger").setAttribute("aria-pressed", String(on));
}
$("bigger").addEventListener("click", () => setBig(!document.body.classList.contains("big-work")));
addEventListener("keydown", (e) => e.key === "Escape" && setBig(false));
addEventListener("hashchange", () => setBig(false));

/* ---------- Problem ---------- */
function say(el, ok, lead, text = "") {
  el.className = ok ? "say ok" : "say";
  el.innerHTML = `<b>${lead}</b> ${app.rich(text)}`;
  el.hidden = false;
}
const inkFrac = (x, who) => `<span class="ink-${who}">${app.frac(x.n, x.d)}</span>`;
const problemHtml = ({ a, op, b }) => `${inkFrac(a, "a")} ${op} ${inkFrac(b, "b")}`;
const place = () => app.state.practice.log.length - (app.state.practice.done ? 1 : 0);
const current = () => app.state.practice.queue[place()];
const closeLesson = () => lesson?.close(false);

/** A star is a full set, all correct on the first try with no help. */
const starred = (kind, level) => app.state.stars[kind + level] === 8;
function drawStars(kind) {
  for (const r of named("level")) {
    const on = starred(kind, Number(r.value));
    r.parentElement.toggleAttribute("data-star", on);
    if (on) r.setAttribute("aria-label", `${app.t.levels[r.value - 1]}, ${app.t.starred}`);
    else r.removeAttribute("aria-label");
  }
}
/** Keeps the best score. A set made only of missed problems does not count. */
function keepScore({ kind, level, queue, log, again }) {
  if (again || queue.length !== 8 || log.length !== 8) return;
  const first = log.filter(Boolean).length;
  app.state.stars = { ...app.state.stars, [kind + level]: Math.max(first, app.state.stars[kind + level] || 0) };
}
/** A missed problem again, with the reason and the finished picture. */
function review(q, i) {
  const { t, rich } = app;
  const why = explain(q.a, q.op, q.b, t).map((x) => `<li>${rich(x)}</li>`).join("");
  return `<li><details${i ? "" : " open"}><summary>${problemHtml(q)}<span class="more-why">${t.showWhy}</span></summary><ol class="why">${why}</ol><div class="model">${model(q.a, q.op, q.b, t)}</div></details></li>`;
}
/** `picture` is false when only the words around the picture change. */
export function drawPractice(picture = true) {
  const { t } = app;
  const p = app.state.practice;
  const size = p.queue.length;
  const at = place();
  const over = at >= size;
  for (const r of named("kind")) r.checked = r.value === p.kind;
  for (const r of named("level")) r.checked = Number(r.value) === p.level;
  $("dots").innerHTML = p.queue.map((_, i) => `<li class="${i < p.log.length ? (p.log[i] ? "yes" : "later") : i === at ? "now" : ""}"></li>`).join("");
  if (over) keepScore(p); // Also covers a finished set saved before stars existed.
  drawStars(p.kind);
  $("problem").hidden = over;
  $("results").hidden = !over;
  $("count").textContent = over ? "" : t.problemOf(at + 1, size);
  if (over) {
    setBig(false);
    const first = p.log.filter(Boolean).length;
    $("results-title").textContent = t.setDone(first, size);
    $("results-text").textContent = p.missed.length ? t.setMissed : t.setClean;
    $("results-list").innerHTML = p.missed.map(review).join("");
    $("retry").hidden = !p.missed.length;
    $("retry").textContent = t.retry(p.missed.length);
    const clean = !p.again && size === 8 && first === size;
    $("results-star").hidden = !clean;
    $("level-up").hidden = !clean || p.level === 3;
    if (!$("level-up").hidden) $("level-up").textContent = t.levelUp(t.levels[p.level]);
    return;
  }
  const q = p.queue[at];
  $("question").innerHTML = `${problemHtml(q)} =`;
  if (picture) {
    stage.show(q, p.done ? solved(q) : p.work);
    if (p.done) stage.guess(null, conclude(q.a, q.op, q.b, t)[1], true);
  }
  $("problem").classList.toggle("solved", p.done);
  $("check").hidden = p.done;
  $("practice-open").hidden = p.done;
  $("skip-one").hidden = p.done || at === size - 1;
  $("next").hidden = !p.done;
  $("next").textContent = at === size - 1 ? t.finish : t.next;
  for (const id of ["ans-n", "ans-d"]) $(id).readOnly = p.done;
  $("bigger").textContent = document.body.classList.contains("big-work") ? t.smaller : t.bigger;
}
/** Clears the typed answer, the message, the help and the pen: they belong to the problem that was on screen. */
export function clearAnswer() {
  for (const id of ["ans-n", "ans-d"]) $(id).value = "";
  $("say").hidden = true;
  hush();
  closeLesson();
  ink.clear();
  pick("move");
}
/** Opens on a new language or on saved work: nothing half-said is left behind. */
export function refreshPractice() {
  $("say").hidden = true;
  closeLesson();
  drawPractice();
}
function startSet(practice, focus) {
  clearAnswer();
  app.state.practice = practice;
  drawPractice();
  if (focus) $("ans-n").focus();
  changed();
}
async function cheer() {
  if (calm()) return;
  if (!window.confetti) {
    await new Promise((done) => {
      const s = document.createElement("script");
      s.src = "/assets/vendor/canvas-confetti-1.6.0.min.js";
      s.onload = s.onerror = done;
      document.head.append(s);
    });
  }
  window.confetti?.({ particleCount: 90, spread: 80, origin: { y: 0.35 }, colors: ["#1fa6a2", "#f2c15b", "#17324d"], disableForReducedMotion: true });
}
$("practice-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const { t } = app;
  const p = app.state.practice;
  if (p.done || $("problem").hidden) return;
  const n = readWhole($("ans-n"));
  const d = $("ans-d").value.trim() === "" ? 1 : readWhole($("ans-d"));
  if (n === null || d === null) {
    say($("say"), false, t.notYet, t.typeWhole);
    $(n === null ? "ans-n" : "ans-d").focus();
    return;
  }
  const q = current();
  const result = checkAnswer(q, { n, d }, t);
  closeLesson();
  say($("say"), result.ok, result.ok ? t.correct : t.notYet, result.tip || t.seeWhy);
  if (result.ok) {
    if (p.misses) p.missed.push(q);
    p.log.push(p.misses ? 0 : 1);
    p.done = true;
    p.work = null;
    keepScore(p); // Now, so leaving before Finish does not lose it.
    drawPractice(false);
    stage.set(solved(q));
    stage.guess(null, conclude(q.a, q.op, q.b, t)[1], true);
    $("next").focus();
  } else {
    p.misses += 1;
    const [key, ...rest] = sense(q, { n, d }) || [];
    stage.guess({ n, d }, key && t[key](...rest));
  }
  changed();
});
$("practice-open").addEventListener("click", () => {
  const p = app.state.practice;
  const { a, op, b } = current();
  closeLesson();
  $("say").hidden = true;
  pick("move");
  p.misses ||= 1; // With help, so no longer a first try.
  $("problem").classList.add("helping");
  lesson = openLesson({
    id: "practice-walk",
    scenes: walkFraction(a, op, b, app.t),
    stage,
    opener: $("practice-open"),
    finish: { label: app.t.coach.typeMine, run: () => $("ans-n").focus() },
    onClose: () => {
      lesson = null;
      p.work = stage.get();
      $("problem").classList.remove("helping");
    },
  });
  changed();
});
$("next").addEventListener("click", () => {
  clearAnswer();
  const p = app.state.practice;
  Object.assign(p, { done: false, misses: p.queue[p.log.length]?.seen ? 1 : 0, work: null });
  drawPractice();
  const over = $("problem").hidden;
  $(over ? "results-title" : "ans-n").focus();
  if (over && !app.state.practice.missed.length) cheer();
  changed();
});
$("skip-one").addEventListener("click", () => {
  const p = app.state.practice;
  clearAnswer();
  // A problem that was missed or helped still counts that way when it comes back.
  const [q] = p.queue.splice(p.log.length, 1);
  p.queue.push(p.misses ? { ...q, seen: true } : q);
  Object.assign(p, { misses: current().seen ? 1 : 0, work: null });
  drawPractice();
  $("ans-n").focus();
  changed();
});
$("retry").addEventListener("click", () => {
  const { kind, level, missed } = app.state.practice;
  startSet({ ...freshSet(kind, level), again: true, queue: missed.map(({ a, op, b }) => ({ a, op, b })) }, true);
});
$("new-set").addEventListener("click", () => startSet(freshSet(app.state.practice.kind, app.state.practice.level), true));
$("level-up").addEventListener("click", () => startSet(freshSet(app.state.practice.kind, app.state.practice.level + 1), true));
for (const r of named("kind")) r.addEventListener("change", () => startSet(freshSet(r.value, app.state.practice.level)));
for (const r of named("level")) r.addEventListener("change", () => startSet(freshSet(app.state.practice.kind, Number(r.value))));
for (const id of ["ans-n", "ans-d"]) $(id).addEventListener("input", changed);
export { say };
