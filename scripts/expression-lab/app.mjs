// Expression & Equation Lab: page controller. Bundled to curriculum/expression-lab/expression-lab.js
// by scripts/build-expression-lab.mjs (the algebra engine is not published on its own path).
import { getPreferredLang, setPreferredLang } from "@eduwonderlab/engine/core/i18n.js";
import { h } from "./dom.mjs";
import { currentProblem, newRun, onHint, onMiss, onSolved, parallel } from "./ladder.mjs";
import { DEFAULT_LESSON, LESSON_IDS, LESSONS } from "./lessons.mjs";
import { HINTS, KIND_NAMES, MODES, pickLang, tagInfo, UI, WHY } from "./strings.mjs";
import {
  distributeView,
  equivalentView,
  evaluateView,
  orderView,
  partsView,
} from "./views-expr.mjs";
import { balanceView, inequalityView } from "./views-solve.mjs";
import { worked } from "./worked.mjs";

const VIEWS = {
  parts: partsView,
  evaluate: evaluateView,
  order: orderView,
  distribute: distributeView,
  equivalent: equivalentView,
  balance: balanceView,
  inequality: inequalityView,
};
const KEY = "expression-lab:v1";
const $ = (id) => document.getElementById(id);

const app = {
  lang: "en",
  family: false,
  lessonId: DEFAULT_LESSON,
  runs: {},
  view: null,
  problem: null,
  solvedNext: null,
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (saved && typeof saved === "object") restore(saved, false);
  } catch {
    /* storage blocked: the page still works, it just will not remember */
  }
}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot()));
  } catch {
    /* storage blocked */
  }
}
function snapshot() {
  return { v: 1, lessonId: app.lessonId, family: app.family, runs: app.runs };
}
function restore(data, repaint = true) {
  if (LESSONS[data.lessonId]) app.lessonId = data.lessonId;
  app.family = data.family === true;
  if (data.runs && typeof data.runs === "object") {
    for (const [id, run] of Object.entries(data.runs)) {
      if (
        LESSONS[id] &&
        run &&
        Number.isInteger(run.seed) &&
        ["practice", "analog", "transfer"].includes(run.stage)
      ) {
        app.runs[id] = {
          ...newRun(id),
          ...run,
          modeIndex: Math.min(Math.max(0, run.modeIndex | 0), LESSONS[id].modes.length - 1),
        };
      }
    }
  }
  if (repaint) render();
}

const t = (obj) => pickLang(obj, app.lang);
const run = () => (app.runs[app.lessonId] ??= newRun(app.lessonId, 0, (Date.now() % 100000) + 1));

function chrome() {
  document.documentElement.lang = app.lang;
  document.title = `${t(UI.title)} · ${app.lessonId}`;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(UI[el.dataset.t]);
  $("xl-lang").textContent = t(UI.lang);
  $("xl-lang").setAttribute("lang", app.lang === "en" ? "es" : "en");
  $("xl-family").setAttribute("aria-pressed", String(app.family));
  document.body.classList.toggle("xl-family", app.family);
  const sel = $("xl-lesson");
  sel.replaceChildren(
    ...LESSON_IDS.map((id) =>
      h("option", {
        value: id,
        text: `${id} · ${app.lang === "es" ? LESSONS[id].titleEs : LESSONS[id].title}`,
      }),
    ),
  );
  sel.value = app.lessonId;
  const lesson = LESSONS[app.lessonId];
  $("xl-modes").setAttribute("aria-label", t(UI.practiceType));
  $("xl-modes").replaceChildren(
    ...lesson.modes.map((m, i) =>
      h("button", {
        type: "button",
        class: "xl-tab",
        "aria-pressed": String(i === run().modeIndex),
        text: `${t(MODES[m.mode])}${m.kind ? ` · ${t(KIND_NAMES[m.kind])}` : ""}`,
        onclick: () => {
          app.runs[app.lessonId] = { ...newRun(app.lessonId, i, run().seed), solved: run().solved };
          render();
        },
      }),
    ),
  );
  $("xl-vocab").textContent =
    `${app.lang === "es" ? "Palabras" : "Words"}: ${(app.lang === "es" ? lesson.vocabEs : lesson.vocab).join(" · ")}`;
}

function render() {
  chrome();
  const state = run();
  app.problem = currentProblem(state);
  app.solvedNext = null;
  const ctx = { lang: app.lang, family: app.family, autoCheck: onCheck };
  app.view = VIEWS[app.problem.mode](app.problem, ctx);
  $("xl-work").replaceChildren(app.view.el);
  $("xl-stage").textContent =
    `${t(UI[`stage_${state.stage}`])}${app.problem.fromLesson ? ` · ${t(UI.fromLesson)}` : ""}`;
  $("xl-context").textContent = app.problem.context ? t(app.problem.context) : "";
  $("xl-context").hidden = !app.problem.context;
  $("xl-feedback").replaceChildren();
  $("xl-feedback").className = "xl-feedback";
  $("xl-model").hidden = true;
  $("xl-model").open = false;
  $("xl-check").disabled = false;
  $("xl-next").hidden = true;
  $("xl-why-text").textContent = t(WHY[app.problem.mode]);
  paintHints(state);
  $("xl-progress").textContent = `${t(UI.solved)}: ${state.solved}`;
  persist();
}

function paintHints(state) {
  const list = HINTS[app.problem.mode].slice(0, state.hintLevel);
  $("xl-hints").replaceChildren(...list.map((x) => h("li", { text: t(x) })));
  $("xl-hint").disabled = state.hintLevel >= 3;
}

function say(kind, ...nodes) {
  const box = $("xl-feedback");
  box.className = `xl-feedback xl-feedback--${kind}`;
  box.replaceChildren(...nodes);
}

function onCheck() {
  if (!app.view || app.solvedNext) return;
  const res = app.view.check();
  if (res.pending)
    return say("info", h("p", { text: res.note === "unreadable" ? t(UI.unreadable) : res.note }));
  if (res.progress) return say("good", h("p", { text: res.note }));
  if (res.ok) {
    const { state, message } = onSolved(run());
    app.solvedNext = state;
    app.runs[app.lessonId] = { ...run(), solved: state.solved };
    $("xl-progress").textContent = `${t(UI.solved)}: ${state.solved}`;
    say("good", h("p", { text: t(UI[message]) }));
    $("xl-check").disabled = true;
    $("xl-next").hidden = false;
    $("xl-next").focus();
    app.runs[app.lessonId] = state;
    persist();
    return;
  }
  const { state, show } = onMiss(run(), res.tag);
  app.runs[app.lessonId] = state;
  const info = tagInfo(show.tag, app.lang);
  const nodes = [h("p", { class: "xl-fb-head", text: res.note || t(UI.notYet) })];
  if (info) {
    nodes.push(h("p", {}, h("strong", { text: `${t(UI.noticed)}: ` }), info.label));
    nodes.push(h("p", {}, h("strong", { text: `${t(UI.notice)}: ` }), info.ask));
  }
  if (res.evidence && state.misses >= 2)
    nodes.push(h("p", { class: "xl-evidence", text: res.evidence }));
  nodes.push(h("p", { text: t(UI.revise) }));
  say("miss", ...nodes);
  showModel();
  if (res.focus) res.focus.focus();
  persist();
}

function showModel() {
  const lesson = LESSONS[app.lessonId];
  const entry = lesson.modes[run().modeIndex];
  const par = parallel(app.problem, entry);
  if (!par) return;
  $("xl-model-steps").replaceChildren(
    ...worked(par, app.lang).map((line) => h("li", { text: line })),
  );
  $("xl-model").hidden = false;
}

function bind() {
  $("xl-check").addEventListener("click", onCheck);
  $("xl-hint").addEventListener("click", () => {
    app.runs[app.lessonId] = onHint(run());
    paintHints(run());
    persist();
  });
  $("xl-next").addEventListener("click", () => {
    if (app.solvedNext) app.runs[app.lessonId] = app.solvedNext;
    render();
    $("xl-work").querySelector("button, input")?.focus();
  });
  $("xl-lesson").addEventListener("change", (e) => {
    app.lessonId = /** @type {HTMLSelectElement} */ (e.target).value;
    render();
  });
  $("xl-family").addEventListener("click", () => {
    app.family = !app.family;
    render();
  });
  $("xl-lang").addEventListener("click", () => {
    app.lang = app.lang === "es" ? "en" : "es";
    setPreferredLang(app.lang);
    render();
  });
  $("xl-work").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      onCheck();
    }
  });
}

function wireSaveResume(attempt = 1) {
  const sr = window.NeftSaveResume;
  if (!sr?.registerStateProvider) {
    if (attempt <= 10) setTimeout(() => wireSaveResume(attempt + 1), 120 * attempt);
    return;
  }
  sr.registerStateProvider(snapshot);
  sr.registerStateRestorer((data) => data && restore(data));
}

function start() {
  app.lang = getPreferredLang();
  load();
  const q = new URLSearchParams(location.search);
  const lesson = q.get("lesson");
  if (lesson && LESSONS[lesson]) app.lessonId = lesson;
  if (q.get("lang") === "es" || q.get("lang") === "en") {
    app.lang = q.get("lang");
    setPreferredLang(app.lang);
  }
  if (q.get("family") === "1") app.family = true;
  const mode = q.get("mode");
  if (mode) {
    const i = LESSONS[app.lessonId].modes.findIndex(
      (m) => m.mode === mode || `${m.mode}-${m.kind}` === mode,
    );
    if (i >= 0 && run().modeIndex !== i)
      app.runs[app.lessonId] = newRun(app.lessonId, i, run().seed);
  }
  bind();
  render();
  wireSaveResume();
}

start();
