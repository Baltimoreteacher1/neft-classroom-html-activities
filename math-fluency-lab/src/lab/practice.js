/** Practice: a problem on the left, a picture to work it out on, and a pen. */
import { $, app, calm, changed, freshSet, named, readWhole } from "./core.js";
import { createInk } from "./ink.js";
import { checkAnswer, conclude } from "./lab-math.js";
import { openLesson } from "./lesson.js";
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
const ink = createInk($("ink"), (n) => {
  for (const id of ["ink-undo", "ink-clear"]) $(id).disabled = !n;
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
  $("problem").hidden = over;
  $("results").hidden = !over;
  $("count").textContent = over ? "" : t.problemOf(at + 1, size);
  if (over) {
    const first = p.log.filter(Boolean).length;
    $("results-title").textContent = t.setDone(first, size);
    $("results-text").textContent = p.missed.length ? t.setMissed : t.setClean;
    $("results-list").innerHTML = p.missed.map((q) => `<li>${problemHtml(q)}</li>`).join("");
    $("retry").hidden = !p.missed.length;
    $("retry").textContent = t.retry(p.missed.length);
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
function clearAnswer() {
  for (const id of ["ans-n", "ans-d"]) $(id).value = "";
  $("say").hidden = true;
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
    ending: app.t.nowType,
    onClose: () => {
      lesson = null;
      p.work = stage.get();
      $("problem").classList.remove("helping");
    },
  });
  changed();
});
$("next").addEventListener("click", () => {
  Object.assign(app.state.practice, { done: false, misses: 0, work: null });
  clearAnswer();
  app.state.practice.work = null;
  drawPractice();
  const over = $("problem").hidden;
  $(over ? "results-title" : "ans-n").focus();
  if (over && !app.state.practice.missed.length) cheer();
  changed();
});
$("skip-one").addEventListener("click", () => {
  const p = app.state.practice;
  clearAnswer();
  p.queue.push(...p.queue.splice(p.log.length, 1));
  Object.assign(p, { misses: 0, work: null });
  drawPractice();
  $("ans-n").focus();
  changed();
});
$("retry").addEventListener("click", () => {
  const { kind, level, missed } = app.state.practice;
  startSet({ ...freshSet(kind, level), queue: missed }, true);
});
$("new-set").addEventListener("click", () => startSet(freshSet(app.state.practice.kind, app.state.practice.level), true));
for (const r of named("kind")) r.addEventListener("change", () => startSet(freshSet(r.value, app.state.practice.level)));
for (const r of named("level")) r.addEventListener("change", () => startSet(freshSet(app.state.practice.kind, Number(r.value))));
for (const id of ["ans-n", "ans-d"]) $(id).addEventListener("input", changed);
export { say };
