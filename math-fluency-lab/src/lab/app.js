import {
  checkAnswer, checkRatioCell, GOALS, limitReason, makeSet, makeTable, mixed, OPS, RATIOS, rawResult, solve, validTable, WALL, wallMatches,
} from "./lab-math.js";
import { bar, chipGroups, graph, makeFrac, model, numberLine } from "./pictures.js";
import { TEXT } from "./text.js";
import { TRY, walkFraction, walkRatio, whyEqual } from "./walk.js";

const $ = (id) => document.getElementById(id);
const named = (name) => [...document.getElementsByName(name)];
const KEY = "math-fluency-lab:v1";

/* ---------- State ---------- */
const freshSet = (kind, level) => ({ kind, level, queue: makeSet(kind, level), log: [], missed: [], misses: 0, done: false });
let state = {
  lang: "en",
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
};
let t = TEXT.en;
let { frac, rich, value } = makeFrac(t);

let timer;
const snapshot = () => ({ ...state, typed: [$("ans-n").value, $("ans-d").value] });
/** Saves on this device without a name. A student who makes a resume code gets the same work there. */
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot()));
  } catch {
    // Storage is off or full: the lab still works, it just starts fresh next time.
  }
  window.NeftSaveResume?.save?.("auto");
}
function changed() {
  clearTimeout(timer);
  timer = setTimeout(save, 400);
}

/* ---------- Read aloud ---------- */
const speech = window.speechSynthesis;
const spoken = (s, words) =>
  s.replace(/\{(\?|\d+)\/(\d+)\}/g, (_, n, d) => ` ${n === "?" ? words.what : n} ${words.over} ${d} `).replace(/−/g, ` ${words.minus} `);
let speaking = null;
function hush() {
  if (!speaking) return;
  speaking.textContent = speaking.dataset.idle;
  speaking = null;
  speech.cancel();
}
function speak(button, text, lang) {
  const again = speaking === button;
  hush();
  if (again) return;
  const u = new SpeechSynthesisUtterance(spoken(text, TEXT[lang]));
  u.lang = lang === "es" ? "es-US" : "en-US";
  u.rate = 0.9;
  button.dataset.idle = button.textContent;
  button.textContent = t.stop;
  speaking = button;
  u.onend = u.onerror = () => speaking === button && hush();
  speech.speak(u);
}

/* ---------- Walk me through it: one small question at a time ---------- */
const readWhole = (el) => (/^\d{1,4}$/.test(el.value.trim()) ? Number(el.value) : null);
const walks = ["explore-walk", "practice-walk", "ratio-walk"];
function closeWalk(id) {
  $(id).hidden = true;
  $(id).innerHTML = "";
  if (id === "explore-walk") $("view").hidden = false;
  if (id === "ratio-walk") $("ratio-table").querySelector(".look")?.classList.remove("look");
}
function openWalk(id, scenes, opener) {
  const box = $(id);
  let at = 0;
  let misses = 0;
  let said = ""; // What the last step showed: read first, before the next question.
  const draw = () => {
    hush();
    const s = scenes[at];
    const facts = scenes.slice(0, Math.max(0, at - 1)).map((x) => `<li>${rich(x.fact)}</li>`).join("");
    box.innerHTML = `<div class="walk-picture">${s.picture}</div><div class="walk-talk">
      <p class="walk-step">${t.walkStep(at + 1, scenes.length)}</p>${said && `<p class="walk-said" id="${id}-said">${said}</p>`}<h2 tabindex="-1" aria-describedby="${id}-said ${id}-ask">${s.title}</h2>
      ${s.why ? `<p id="${id}-why">${rich(s.why)}</p>` : ""}
      <p class="walk-ask" id="${id}-ask">${rich(s.ask || s.end)}</p>
      ${s.ask ? `<div class="row"><input inputmode="numeric" autocomplete="off" maxlength="4" aria-label="${t.walkInput}" aria-describedby="${id}-said ${id}-why ${id}-ask"><button type="button" class="btn main" data-do="check">${t.check}</button><button type="button" class="btn" data-do="show">${t.showMe}</button></div><p class="walk-hint" role="status"></p>` : `<div class="row"><button type="button" class="btn" data-do="again">${t.startOver}</button></div>`}
      ${facts && `<p class="walk-known">${t.youKnow}</p><ul>${facts}</ul>`}
      <div class="row"><button type="button" class="btn" data-do="listen">${t.listen}</button><button type="button" class="btn" data-do="close">${t.close}</button></div></div>`;
    if (!speech) box.querySelector("[data-do=listen]").hidden = true;
    box.querySelector(s.ask ? "input" : "h2").focus({ preventScroll: true });
    box.scrollIntoView({ block: "nearest" });
  };
  const next = (lead) => {
    said = `<b>${lead}</b> ${rich(scenes[at].fact)}`;
    misses = 0;
    at += 1;
    draw();
  };
  const check = () => {
    const input = box.querySelector("input");
    const v = readWhole(input);
    if (v === scenes[at].answer) return next(t.correct);
    if (v !== null) misses += 1;
    const hint = `<b>${t.notYet}</b> ${rich(scenes[at].hint(v))}${misses > 1 ? ` ${t.walkStuck}` : ""}`;
    box.querySelector(".walk-hint").innerHTML = v === null ? t.walkBlank : hint;
    input.select();
  };
  box.onclick = (e) => {
    const what = e.target.closest("[data-do]")?.dataset.do;
    if (what === "check") check();
    if (what === "show") next(t.walkTold(scenes[at].answer));
    if (what === "listen") speak(e.target, `${scenes[at].title}. ${scenes[at].why || ""} ${scenes[at].ask || scenes[at].end}`, state.lang);
    if (what === "again") {
      at = 0;
      said = "";
      draw();
    }
    if (what === "close") {
      closeWalk(id);
      opener.focus();
    }
  };
  box.onkeydown = (e) => {
    if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
    e.preventDefault();
    check();
  };
  box.hidden = false;
  draw();
}

/** Redraws a picture so pieces that were already there slide to their new size. */
function redraw(el, html) {
  const old = [...el.querySelectorAll(".whole i")].map((x) => [x.className, x.style.cssText]);
  el.innerHTML = html;
  const moved = [...el.querySelectorAll(".whole i")].map((x, i) => [x, x.style.cssText, old[i]]).filter(([x, , was]) => was?.[0] === x.className);
  for (const [x, , was] of moved) x.style.cssText = was[1];
  el.getBoundingClientRect();
  for (const [x, now] of moved) x.style.cssText = now;
}

/* ---------- Fraction wall ---------- */
function drawWall() {
  const { n, d } = state.wall;
  const match = new Map(wallMatches(state.wall).map((m) => [m.d, m.n]));
  for (const el of $("wall").querySelectorAll("button")) {
    const [pn, pd] = [Number(el.dataset.n), Number(el.dataset.d)];
    el.className = match.has(pd) && pn <= match.get(pd) ? (pd === d ? "on pick" : "on") : "";
    const here = pn === n && pd === d;
    el.tabIndex = here ? 0 : -1;
    el.setAttribute("aria-pressed", String(here));
    el.setAttribute("aria-label", t.wallPiece(pn, pd));
  }
  $("wall-mark").style.left = `${(n / d) * 100}%`;
  const others = [...match].filter(([md]) => md !== d);
  $("wall-say").innerHTML = others.length
    ? `${frac(n, d)}${others.map(([md, mn]) => ` = <button type="button" data-n="${mn}" data-d="${md}" aria-pressed="false">${frac(mn, md)}</button>`).join("")}`
    : rich(t.wallNone(state.wall));
  $("wall-why").textContent = others.length ? t.whyTap : "";
}
$("wall").insertAdjacentHTML(
  "afterbegin",
  WALL.map(
    (d) =>
      `<div class="wall-row">${Array.from({ length: d }, (_, i) => `<button type="button" data-n="${i + 1}" data-d="${d}"><span data-d="${d}"></span></button>`).join("")}</div>`,
  ).join(""),
);
function pickWall(n, d, focus) {
  state.wall = { n, d };
  drawWall();
  if (focus) $("wall").querySelector('[tabindex="0"]').focus();
  changed();
}
$("wall-say").addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  const m = { n: Number(el.dataset.n), d: Number(el.dataset.d) };
  for (const x of $("wall-say").querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === el));
  for (const x of $("wall").querySelectorAll("button")) x.classList.toggle("why", Number(x.dataset.d) === m.d && Number(x.dataset.n) <= m.n);
  $("wall-why").innerHTML = rich(whyEqual(state.wall, m, t));
});
$("wall").addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (el) pickWall(Number(el.dataset.n), Number(el.dataset.d), true);
});
$("wall").addEventListener("keydown", (e) => {
  const { n, d } = state.wall;
  const side = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  const row = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!side && !row) return;
  e.preventDefault();
  if (side) return pickWall(Math.min(d, Math.max(1, n + side)), d, true);
  const nd = WALL[WALL.indexOf(d) + row];
  if (nd) pickWall(Math.min(nd, Math.max(1, Math.round((n / d) * nd))), nd, true);
});

/* ---------- Explore ---------- */
function drawExplore() {
  const { a, op, b } = state;
  for (const who of ["a", "b"])
    for (const part of ["n", "d"]) {
      const el = $(`${who}-${part}`);
      const name = `${who === "a" ? t.first : t.second}: ${part === "n" ? t.numerator : t.denominator}`;
      el.textContent = state[who][part];
      el.setAttribute("aria-valuenow", state[who][part]);
      el.setAttribute("aria-label", name);
      if (part === "n") el.setAttribute("aria-valuemax", state[who].d * 2);
      el.previousElementSibling.setAttribute("aria-label", `${name}, ${t.down}`);
      el.nextElementSibling.setAttribute("aria-label", `${name}, ${t.up}`);
    }
  for (const r of named("op")) {
    r.checked = r.value === op;
    r.setAttribute("aria-label", t.opNames[r.value]);
  }
  for (const r of named("view")) r.checked = r.value === state.view;
  $("view-bars").textContent = op === "×" ? t.viewArea : t.viewBars;
  const ans = solve(a, op, b);
  $("answer").innerHTML = ans
    ? value(ans) + (Math.abs(ans.n) > ans.d && ans.d > 1 ? `<span>= ${rich(mixed(rawResult(a, op, b)))}</span>` : "")
    : t.noAnswer;
  $("bench").dataset.sign = op;
  redraw($("model"), (state.view === "line" ? numberLine : model)(a, op, b, t));
  drawGoal();
}
function drawGoal() {
  const goal = GOALS[state.goal];
  const box = $("goal");
  box.classList.toggle("met", state.goalMet || !goal);
  if (!goal) {
    $("goal-count").textContent = "";
    $("goal-text").textContent = t.goalsAll;
    $("goal-next").textContent = t.goalsAgain;
    return;
  }
  const [ask, why] = t.goals[goal.id];
  $("goal-count").textContent = t.goal(state.goal + 1, GOALS.length);
  $("goal-text").innerHTML = state.goalMet ? `<b>${t.goalMet}</b> ${rich(why)}` : rich(ask);
  $("goal-next").textContent = state.goalMet ? t.goalNext : t.goalSkip;
}
function explored() {
  if (GOALS[state.goal]?.met(state.a, state.op, state.b)) state.goalMet = true;
  $("note").textContent = "";
  hush();
  closeWalk("explore-walk");
  drawExplore();
  changed();
}
$("explore-open").addEventListener("click", () => {
  hush();
  $("view").hidden = true;
  openWalk("explore-walk", walkFraction(state.a, state.op, state.b, t), $("explore-open"));
});
$("goal-next").addEventListener("click", () => {
  state.goal = GOALS[state.goal] ? state.goal + 1 : 0;
  state.goalMet = false;
  drawGoal();
  changed();
});
function nudge(who, part, by) {
  const next = { ...state[who], [part]: state[who][part] + by };
  const why = limitReason(next);
  if (why) {
    $("note").textContent = t[why];
    return;
  }
  state[who] = next;
  explored();
}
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
for (const r of named("op"))
  r.addEventListener("change", () => {
    state.op = r.value;
    explored();
  });
for (const r of named("view"))
  r.addEventListener("change", () => {
    state.view = r.value;
    closeWalk("explore-walk");
    drawExplore();
    changed();
  });
/* ---------- Practice ---------- */
function say(el, ok, lead, text = "") {
  el.className = ok ? "say ok" : "say";
  el.innerHTML = `<b>${lead}</b> ${rich(text)}`;
  el.hidden = false;
}
const problemText = ({ a, op, b }) => `{${a.n}/${a.d}} ${op} {${b.n}/${b.d}}`;
function drawPractice() {
  const p = state.practice;
  const size = p.queue.length;
  const at = p.log.length - (p.done ? 1 : 0);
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
    $("results-list").innerHTML = p.missed.map((q) => `<li>${rich(problemText(q))}</li>`).join("");
    $("retry").hidden = !p.missed.length;
    $("retry").textContent = t.retry(p.missed.length);
    return;
  }
  $("question").innerHTML = `${rich(problemText(p.queue[at]))} =`;
  // First the two fractions as they are. Once solved: the picture that shows why.
  const { a, op, b } = p.queue[at];
  $("proof").innerHTML = p.done
    ? model(a, op, b, t)
    : [[a, "a"], [b, "b"]].map(([x, cls]) => `<div><p class="bar-label">${frac(x.n, x.d)}</p>${bar([[cls, x.n]], x.d, Math.max(1, Math.ceil(x.n / x.d)))}</div>`).join("");
  $("problem").classList.toggle("solved", p.done);
  $("check").hidden = p.done;
  $("skip-one").hidden = p.done || at === size - 1;
  $("next").hidden = !p.done;
  $("next").textContent = at === size - 1 ? t.finish : t.next;
  for (const id of ["ans-n", "ans-d"]) $(id).readOnly = p.done;
}
function clearAnswer() {
  for (const id of ["ans-n", "ans-d"]) $(id).value = "";
  $("say").hidden = true;
  closeWalk("practice-walk");
}
function startSet(practice, focus) {
  state.practice = practice;
  clearAnswer();
  drawPractice();
  if (focus) $("ans-n").focus();
  changed();
}
const current = () => state.practice.queue[state.practice.log.length - (state.practice.done ? 1 : 0)];
function finish(first) {
  const p = state.practice;
  if (!first) p.missed.push(current());
  p.log.push(first ? 1 : 0);
  p.done = true;
  drawPractice();
  $("next").focus();
}
$("practice-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const p = state.practice;
  if (p.done || $("problem").hidden) return;
  const n = readWhole($("ans-n"));
  const d = $("ans-d").value.trim() === "" ? 1 : readWhole($("ans-d"));
  if (n === null || d === null) {
    say($("say"), false, t.notYet, t.typeWhole);
    $(n === null ? "ans-n" : "ans-d").focus();
    return;
  }
  const result = checkAnswer(current(), { n, d }, t);
  say($("say"), result.ok, result.ok ? t.correct : t.notYet, result.tip || t.seeWhy);
  if (result.ok) {
    closeWalk("practice-walk");
    finish(!p.misses);
  } else {
    p.misses += 1;
    drawPractice();
  }
  changed();
});
$("practice-open").addEventListener("click", () => {
  const { a, op, b } = current();
  if (!state.practice.done) state.practice.misses ||= 1; // With help, so no longer a first try.
  openWalk("practice-walk", walkFraction(a, op, b, t), $("practice-open"));
  changed();
});
$("next").addEventListener("click", () => {
  Object.assign(state.practice, { done: false, misses: 0 });
  clearAnswer();
  drawPractice();
  $($("problem").hidden ? "results-title" : "ans-n").focus();
  changed();
});
$("skip-one").addEventListener("click", () => {
  const p = state.practice;
  p.queue.push(...p.queue.splice(p.log.length, 1));
  p.misses = 0;
  clearAnswer();
  drawPractice();
  $("ans-n").focus();
  changed();
});
$("retry").addEventListener("click", () => {
  const { kind, level, missed } = state.practice;
  startSet({ ...freshSet(kind, level), queue: missed }, true);
});
$("new-set").addEventListener("click", () => startSet(freshSet(state.practice.kind, state.practice.level), true));
for (const r of named("kind")) r.addEventListener("change", () => startSet(freshSet(r.value, state.practice.level)));
for (const r of named("level")) r.addEventListener("change", () => startSet(freshSet(state.practice.kind, Number(r.value))));

/* ---------- Ratios ---------- */
const ratioValue = (r, c) => RATIOS[state.table.story][r] * state.table.times[c];
function drawGraph() {
  const { times, story } = state.table;
  const points = [0, 1, 2, 3].filter((c) => state.right[c]).map((c) => [ratioValue(0, c), ratioValue(1, c)]);
  const names = t.stories[story].slice(1);
  const done = state.right.every(Boolean);
  const label = t.graph(names[0], names[1], points.map((p) => `(${p})`).join(" "));
  const most = Math.max(...times.filter((_, c) => state.right[c]));
  $("batches").innerHTML = chipGroups(...RATIOS[story], most);
  $("graph").innerHTML = graph(points, RATIOS[story].map((v) => v * times[3]), done, names, label);
}
function drawRatio() {
  const { story, times, blank } = state.table;
  const [title, ...names] = t.stories[story];
  $("story").textContent = title;
  const rows = [0, 1].map(
    (r) =>
      `<tr><th scope="row"><span class="key ${"ab"[r]}"></span>${names[r]}</th>${times
        .map((_, c) =>
          c && blank[c] === r
            ? `<td class="${state.right[c] ? "ok" : ""}"><input id="cell-${c}" inputmode="numeric" autocomplete="off" maxlength="4" value="${state.cells[c]}" aria-label="${t.cell(names[r], names[1 - r], ratioValue(1 - r, c))}"></td>`
            : `<td>${ratioValue(r, c)}</td>`,
        )
        .join("")}</tr>`,
  );
  $("ratio-table").innerHTML = `${rows.join("")}<tr class="times" id="times"${state.right.every(Boolean) ? "" : " hidden"}><th scope="row">${t.times}</th>${times.map((k) => `<td>× ${k}</td>`).join("")}</tr>`;
  for (const c of [1, 2, 3]) {
    const el = $(`cell-${c}`);
    el.addEventListener("input", () => {
      state.cells[c] = el.value.replace(/\D/g, "").slice(0, 4);
      if (state.right[c]) {
        state.right[c] = false;
        drawGraph();
      }
      el.parentElement.className = "";
      el.removeAttribute("aria-invalid");
      changed();
    });
  }
  $("ratio-say").hidden = true;
  closeWalk("ratio-walk");
  drawGraph();
}
$("ratio-form").addEventListener("submit", (e) => {
  e.preventDefault();
  let first = null;
  for (const c of [1, 2, 3]) {
    const el = $(`cell-${c}`);
    const v = readWhole(el);
    const res = v === null ? { ok: false, tip: t.ratioBlank } : checkRatioCell(state.table, state.table.blank[c], c, v, t);
    state.right[c] = res.ok;
    el.parentElement.className = res.ok ? "ok" : "no";
    el.setAttribute("aria-invalid", String(!res.ok));
    if (!res.ok && !first) first = { el, tip: res.tip };
  }
  drawGraph();
  if (first) {
    say($("ratio-say"), false, t.notYet, first.tip);
    first.el.focus();
  } else {
    $("times").hidden = false;
    say($("ratio-say"), true, t.correct, t.ratioDone);
  }
  changed();
});
$("ratio-open").addEventListener("click", () => {
  const c = [1, 2, 3].find((x) => !state.right[x]) || 1;
  closeWalk("ratio-walk");
  $(`cell-${c}`).parentElement.classList.add("look");
  openWalk("ratio-walk", walkRatio(state.table, c, t), $("ratio-open"));
});
$("ratio-next").addEventListener("click", () => {
  Object.assign(state, { table: makeTable((state.table.story + 1) % RATIOS.length), cells: ["", "", "", ""], right: [true, false, false, false] });
  drawRatio();
  changed();
});

/* ---------- Words ---------- */
const tries = [...document.querySelectorAll("[data-try]")];
function drawTry(el) {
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
  state.lang = lang;
  t = TEXT[lang];
  ({ frac, rich, value } = makeFrac(t));
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t[el.dataset.t];
  for (const el of document.querySelectorAll("[data-t-label]")) el.setAttribute("aria-label", t[el.dataset.tLabel]);
  for (const el of document.querySelectorAll("[data-op]")) el.textContent = t.opNames[el.dataset.op];
  for (const el of document.querySelectorAll("[data-level]")) el.textContent = t.levels[el.dataset.level - 1];
  for (const el of document.querySelectorAll("[data-say]")) {
    const word = el.closest(".word").querySelector(`dt [lang="${el.dataset.say}"]`).textContent;
    el.setAttribute("aria-label", `${el.textContent}: ${t.listen}, ${word}`);
  }
  const other = lang === "en" ? "es" : "en";
  $("lang").textContent = other === "es" ? "Español" : "English";
  $("lang").lang = other;
  $("note").textContent = "";
  $("say").hidden = true;
  walks.forEach(closeWalk);
  tries.forEach(drawTry);
  drawWall();
  drawExplore();
  drawPractice();
  drawRatio();
}
$("lang").addEventListener("click", () => {
  setLanguage(state.lang === "en" ? "es" : "en");
  changed();
});

/* ---------- Save and resume: saved work is checked before it is used ---------- */
const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const okFrac = (x) => isInt(x?.n, 0, 24) && isInt(x?.d, 2, 12) && !limitReason(x);
const okProblem = (p) => okFrac(p?.a) && okFrac(p?.b) && p.b.n > 0 && OPS.includes(p.op);
const okPractice = (p) =>
  [...OPS, "mix"].includes(p?.kind) && isInt(p.level, 1, 3) && isInt(p.misses, 0, 1e6) && typeof p.done === "boolean" &&
  [p.queue, p.log, p.missed].every(Array.isArray) && isInt(p.queue.length, 1, 8) && p.queue.every(okProblem) && p.missed.every(okProblem) &&
  isInt(p.log.length, p.done ? 1 : 0, p.queue.length) && p.log.every((x) => x === 0 || x === 1);
const digits = (x) => (typeof x === "string" && /^\d{0,4}$/.test(x) ? x : "");
function restore(s) {
  if (!s || typeof s !== "object") return;
  const next = { ...state };
  if (WALL.includes(s.wall?.d) && isInt(s.wall.n, 1, s.wall.d)) next.wall = s.wall;
  if (okFrac(s.a) && okFrac(s.b)) Object.assign(next, { a: s.a, b: s.b });
  if (OPS.includes(s.op)) next.op = s.op;
  if (s.view === "line") next.view = "line";
  if (isInt(s.goal, 0, GOALS.length)) Object.assign(next, { goal: s.goal, goalMet: s.goalMet === true });
  if (okPractice(s.practice)) next.practice = s.practice;
  if (validTable(s.table) && Array.isArray(s.cells)) {
    next.table = s.table;
    next.cells = [0, 1, 2, 3].map((c) => digits(s.cells[c]));
    // Worked out again rather than trusted.
    next.right = next.cells.map((v, c) => !c || (v !== "" && checkRatioCell(s.table, s.table.blank[c], c, Number(v), t).ok && s.right?.[c] === true));
  }
  state = next;
  $("ans-n").value = digits(s.typed?.[0]);
  $("ans-d").value = digits(s.typed?.[1]);
  setLanguage(s.lang === "es" ? "es" : "en");
}
for (const id of ["ans-n", "ans-d"]) $(id).addEventListener("input", changed);

if (!speech) for (const el of document.querySelectorAll("[data-say]")) el.hidden = true;
setLanguage("en");
showTab(false);
try {
  restore(JSON.parse(localStorage.getItem(KEY)));
} catch {
  // Unreadable save: keep the fresh start already on screen.
}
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
