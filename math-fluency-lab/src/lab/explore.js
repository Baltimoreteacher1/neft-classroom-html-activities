/** Picture It: two fractions, one operation, and a picture that follows. Bars can be dragged. */
import { $, app, calm, changed, hush, named } from "./core.js";
import { GOALS, limitReason, mixed, rawResult, solve } from "./lab-math.js";
import { openLesson } from "./lesson.js";
import { model, numberLine } from "./pictures.js";
import { createStage } from "./stage.js";
import { walkFraction } from "./walk.js";

let lesson = null;
let pull = null;
const stage = createStage($("explore-stage"), (s) => lesson?.changed(s));
export const closeExplore = () => lesson?.close(false);

/** Redraws a picture so pieces that were already there slide to their new size. */
function redraw(el, html) {
  const old = [...el.querySelectorAll(".whole i")].map((x) => [x.className, x.style.cssText]);
  el.innerHTML = html;
  const moved = [...el.querySelectorAll(".whole i")].map((x, i) => [x, x.style.cssText, old[i]]).filter(([x, , was]) => was?.[0] === x.className);
  if (calm()) return;
  for (const [x, , was] of moved) x.style.cssText = was[1];
  el.getBoundingClientRect();
  for (const [x, now] of moved) x.style.cssText = now;
}
export function drawExplore() {
  const { t, rich, value } = app;
  const { a, op, b, view } = app.state;
  for (const who of ["a", "b"])
    for (const part of ["n", "d"]) {
      const el = $(`${who}-${part}`);
      const name = `${who === "a" ? t.first : t.second}: ${part === "n" ? t.numerator : t.denominator}`;
      const now = app.state[who][part];
      el.textContent = now;
      el.setAttribute("aria-valuenow", now);
      el.setAttribute("aria-label", name);
      if (part === "n") el.setAttribute("aria-valuemax", app.state[who].d * 2);
      el.previousElementSibling.setAttribute("aria-label", `${name}, ${t.down}`);
      el.nextElementSibling.setAttribute("aria-label", `${name}, ${t.up}`);
    }
  for (const r of named("op")) {
    r.checked = r.value === op;
    r.setAttribute("aria-label", t.opNames[r.value]);
  }
  for (const r of named("view")) r.checked = r.value === view;
  $("view-bars").textContent = op === "×" ? t.viewArea : t.viewBars;
  const ans = solve(a, op, b);
  $("answer").innerHTML = ans
    ? value(ans) + (Math.abs(ans.n) > ans.d && ans.d > 1 ? `<span>= ${rich(mixed(rawResult(a, op, b)))}</span>` : "")
    : t.noAnswer;
  $("bench").dataset.sign = op;
  redraw($("model"), view === "line" ? numberLine(a, op, b, t) : model(a, op, b, t, pull?.wholes));
  $("drag-hint").hidden = view === "line";
  $("model").classList.toggle("draggable", view !== "line");
  // The end of each colored bar shows that it can be pulled.
  if (view !== "line") for (const el of [...$("model").querySelectorAll(".bar")].slice(0, 2)) [...el.querySelectorAll("i")].pop()?.setAttribute("data-grip", "");
  drawGoal();
}
function drawGoal() {
  const { t, rich } = app;
  const goal = GOALS[app.state.goal];
  $("goal").classList.toggle("met", app.state.goalMet || !goal);
  if (!goal) {
    $("goal-count").textContent = "";
    $("goal-text").textContent = t.goalsAll;
    $("goal-next").textContent = t.goalsAgain;
    return;
  }
  const [ask, why] = t.goals[goal.id];
  $("goal-count").textContent = t.goal(app.state.goal + 1, GOALS.length);
  $("goal-text").innerHTML = app.state.goalMet ? `<b>${t.goalMet}</b> ${rich(why)}` : rich(ask);
  $("goal-next").textContent = app.state.goalMet ? t.goalNext : t.goalSkip;
}
function explored() {
  if (GOALS[app.state.goal]?.met(app.state.a, app.state.op, app.state.b)) app.state.goalMet = true;
  $("note").textContent = "";
  hush();
  closeExplore();
  drawExplore();
  changed();
}
$("explore-open").addEventListener("click", () => {
  closeExplore();
  const { a, op, b } = app.state;
  $("view").hidden = true;
  $("explore-help").hidden = false;
  stage.show({ a, op, b });
  lesson = openLesson({
    id: "explore-walk",
    scenes: walkFraction(a, op, b, app.t),
    stage,
    opener: $("explore-open"),
    onClose: () => {
      lesson = null;
      $("view").hidden = false;
      $("explore-help").hidden = true;
    },
  });
});
$("goal-next").addEventListener("click", () => {
  app.state.goal = GOALS[app.state.goal] ? app.state.goal + 1 : 0;
  app.state.goalMet = false;
  drawGoal();
  changed();
});
function change(who, next) {
  const why = limitReason(next);
  if (why) {
    $("note").textContent = app.t[why];
    return;
  }
  app.state[who] = next;
  explored();
}
const nudge = (who, part, by) => change(who, { ...app.state[who], [part]: app.state[who][part] + by });
for (const el of document.querySelectorAll('[role="spinbutton"]')) {
  const [who, part] = el.id.split("-");
  el.previousElementSibling.addEventListener("click", () => nudge(who, part, -1));
  el.nextElementSibling.addEventListener("click", () => nudge(who, part, 1));
  el.addEventListener("keydown", (e) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    nudge(who, part, by);
  });
}

/* ---------- Pull a bar, or pull the area picture in both directions ---------- */
const scaleOf = (area) => (area ? $("model").querySelector("svg.area").getScreenCTM().a * 120 : $("model").querySelector(".whole").getBoundingClientRect().width);
const wholesShown = () => $("model").querySelector(".bar")?.children.length || 1;
$("model").addEventListener("pointerdown", (e) => {
  if (e.button || app.state.view === "line") return;
  const svg = e.target.closest("svg.area");
  const bar = e.target.closest(".bar");
  const row = [...$("model").querySelectorAll(".bar")].indexOf(bar);
  if (!svg && (row < 0 || row > 1)) return;
  pull = { x: e.clientX, y: e.clientY, one: scaleOf(svg), wholes: wholesShown(), who: svg ? ["a", "b"] : [row ? "b" : "a"], from: { a: app.state.a.n, b: app.state.b.n } };
  $("model").setPointerCapture(e.pointerId);
});
$("model").addEventListener("pointermove", (e) => {
  if (!pull) return;
  for (const who of pull.who) {
    const { n, d } = app.state[who];
    const by = who === "b" && pull.who.length > 1 ? e.clientY - pull.y : e.clientX - pull.x;
    const to = Math.min(2 * d, Math.max(0, Math.round(pull.from[who] + (by / pull.one) * d)));
    if (to !== n) change(who, { n: to, d });
  }
  // The picture made room for another whole: carry on from here at the new scale.
  const one = scaleOf(pull.who.length > 1);
  if (Math.abs(one - pull.one) > 0.5) Object.assign(pull, { x: e.clientX, y: e.clientY, one, wholes: wholesShown(), from: { a: app.state.a.n, b: app.state.b.n } });
});
for (const end of ["pointerup", "pointercancel"]) 
  $("model").addEventListener(end, () => {
    if (!pull) return;
    pull = null;
    drawExplore();
  });

for (const r of named("op"))
  r.addEventListener("change", () => {
    app.state.op = r.value;
    explored();
  });
for (const r of named("view"))
  r.addEventListener("change", () => {
    app.state.view = r.value;
    closeExplore();
    drawExplore();
    changed();
  });
