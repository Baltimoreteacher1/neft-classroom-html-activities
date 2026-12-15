// /strategies/planner/: the lesson builder (#build), saved lessons (#lessons, #lesson=<id>), shared-lesson import
// (#plan=<code>) and the week view (#week). Lessons live in store.state.lessons; week entries in store.state.planner.
import { decodeShare } from "../../lib.js";
import { TIER_LEVELS } from "../engine.js";
import {
  BASE,
  esc,
  fail,
  L,
  live,
  loadIndex,
  loadReference,
  mount,
  sourceBadge,
  store,
  t,
  today,
} from "../ui.js";
import {
  announce,
  gradeOptions,
  keepFocus,
  label,
  options,
  showErrors,
  uid,
  whyList,
} from "./pln-common.js";
import {
  blankInputs,
  classContext,
  cleanInputs,
  makeSteps,
  NOTE_MAX,
  readShared,
  swapStep,
  TIER_IDS,
  totalMinutes,
  validateInputs,
} from "./pln-lesson.js";
import { lessonActions, renderLessons, wireLessonActions } from "./pln-lessons.js";
import { renderWeek } from "./pln-week.js";

const el = mount("planner");
let index = [];
let ref = null;
const ui = {
  view: "build",
  form: blankInputs(),
  steps: null,
  lessonId: null,
  share: null,
  weekStart: "",
};

const FIELDS = [
  "title",
  "grade",
  "subject",
  "topic",
  "standard",
  "contentObj",
  "langObj",
  "klu",
  "domain",
  "domain2",
  "minutes",
  "section",
  "date",
];

function classFor(inputs) {
  if (!inputs.section || !store.sections().includes(inputs.section) || !inputs.domain) return null;
  return classContext(store.students(inputs.section), inputs.domain, today());
}
const currentLesson = () => ({
  id: ui.lessonId,
  inputs: cleanInputs(ui.form),
  steps: ui.steps || [],
});

/* ---------- routing ---------- */
async function readHash() {
  const h = location.hash.slice(1);
  if (h.startsWith("plan=")) {
    // A share link is a few kilobytes at most; anything longer is not one of ours.
    const obj = h.length <= 12000 ? await decodeShare(h.slice(5)) : null;
    const shared = readShared(obj, index, ref.supports.sequence);
    ui.share = shared || { bad: true };
    ui.view = "build";
  } else if (h.startsWith("week")) {
    ui.view = "week";
    const d = h.split("=")[1];
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) ui.weekStart = d;
  } else if (h === "lessons") ui.view = "lessons";
  else if (h.startsWith("lesson=")) {
    let id = "";
    try {
      id = decodeURIComponent(h.slice(7));
    } catch {}
    openLesson(id);
  } else ui.view = "build";
}
function openLesson(id) {
  const l = store.state.lessons.find((x) => x.id === id);
  ui.view = "build";
  if (!l) return;
  ui.lessonId = l.id;
  ui.form = {
    ...blankInputs(),
    ...l.inputs,
    grade: String(l.inputs.grade),
    minutes: String(l.inputs.minutes),
  };
  ui.steps = structuredClone(l.steps);
}
const go = (hash) => {
  if (location.hash === hash) readHash().then(render);
  else location.hash = hash;
};

/* ---------- shell ---------- */
function shell() {
  el.removeAttribute("aria-live"); // the page announces through its own status line, not the whole app
  el.innerHTML = `<nav class="pln-tabs no-print" aria-label="${esc(t("ss.pln.nav"))}" data-pln-nav></nav>
<p class="visually-hidden" role="status" data-pln-status></p>
<div data-pln-view></div>
<div class="pln-print" data-pln-print hidden></div>`;
}
const status = (msg) => announce(el.querySelector("[data-pln-status]"), msg);

function render() {
  keepFocus(() => {
    const n = store.state.lessons.length;
    const tab = (hash, view, key) =>
      `<a class="btn ${ui.view === view ? "" : "ghost"}" href="${hash}"${ui.view === view ? ' aria-current="page"' : ""}>${esc(t(key, { n }))}</a>`;
    el.querySelector("[data-pln-nav]").innerHTML =
      tab("#build", "build", "ss.pln.tab.build") +
      tab("#lessons", "lessons", "ss.pln.tab.lessons") +
      tab("#week", "week", "ss.pln.tab.week");
    const view = el.querySelector("[data-pln-view]");
    if (ui.view === "lessons")
      renderLessons(view, {
        index,
        ref,
        status,
        open: (id) => go(`#lesson=${encodeURIComponent(id)}`),
        printEl: printEl(),
        classFor,
      });
    else if (ui.view === "week") renderWeek(view, { index, ui, status, printEl: printEl() });
    else renderBuild(view);
  });
}
const printEl = () => el.querySelector("[data-pln-print]");

/* ---------- builder ---------- */
function field(id, key, control, hint = "") {
  return `<div class="field"><label for="pln-${id}">${esc(t(key))}</label>${hint ? `<span class="hint" id="pln-${id}-hint">${esc(t(hint))}</span>` : ""}${control}</div>`;
}
const text = (id, max, req) =>
  `<input type="text" id="pln-${id}" name="${id}" maxlength="${max}" value="${esc(ui.form[id])}"${req ? " required" : ""}>`;
const area = (id, max) =>
  `<textarea id="pln-${id}" name="${id}" rows="2" maxlength="${max}" required>${esc(ui.form[id])}</textarea>`;

function formHtml() {
  const f = ui.form;
  const sections = store.sections();
  return `<form class="card pln-form no-print" data-pln-form novalidate>
<h2>${esc(t(ui.lessonId ? "ss.pln.form.editing" : "ss.pln.form.title"))}</h2>
<p class="muted">${esc(t("ss.pln.form.req"))}</p>
<div class="ss-errors" tabindex="-1" role="alert" data-pln-errors hidden></div>
<div class="ss-grid-2">
${field("title", "ss.pln.f.title", text("title", 120, true))}
${field("topic", "ss.pln.f.topic", text("topic", 160, true))}
${field("grade", "ss.pln.f.grade", `<select id="pln-grade" name="grade" required><option value="">${esc(t("ss.pln.choose"))}</option>${gradeOptions(f.grade)}</select>`)}
${field("subject", "ss.pln.f.subject", `<select id="pln-subject" name="subject" required>${options(ref, "subjects", f.subject, { blank: t("ss.pln.choose") })}</select>`)}
${field("standard", "ss.pln.f.standard", text("standard", 200, false), "ss.pln.f.standard.hint")}
${field("minutes", "ss.pln.f.minutes", `<input type="number" id="pln-minutes" name="minutes" min="15" max="240" step="5" inputmode="numeric" value="${esc(f.minutes)}" required>`)}
</div>
${field("contentObj", "ss.pln.f.cobj", area("contentObj", 400), "ss.pln.f.cobj.hint")}
${field("langObj", "ss.pln.f.lobj", area("langObj", 400), "ss.pln.f.lobj.hint")}
<div class="ss-grid-2">
${field("klu", "ss.pln.f.klu", `<select id="pln-klu" name="klu" required>${options(ref, "keyLanguageUses", f.klu, { blank: t("ss.pln.choose") })}</select>`)}
${field("domain", "ss.pln.f.domain", `<select id="pln-domain" name="domain" required>${options(ref, "domains", f.domain, { blank: t("ss.pln.choose") })}</select>`)}
${field("domain2", "ss.pln.f.domain2", `<select id="pln-domain2" name="domain2">${options(ref, "domains", f.domain2, { blank: t("ss.pln.none") })}</select>`)}
${field(
  "section",
  "ss.pln.f.section",
  `<select id="pln-section" name="section"><option value="">${esc(t("ss.pln.noClass"))}</option>${sections
    .map((s) => `<option value="${esc(s)}"${s === f.section ? " selected" : ""}>${esc(s)}</option>`)
    .join("")}</select>`,
  sections.length ? "ss.pln.f.section.hint" : "ss.pln.f.section.none",
)}
${field("date", "ss.pln.f.date", `<input type="date" id="pln-date" name="date" value="${esc(f.date)}">`, "ss.pln.f.date.hint")}
</div>
<div class="btn-row"><button type="submit" class="btn">${esc(t(ui.steps ? "ss.pln.rebuild" : "ss.pln.build"))}</button>
<button type="button" class="btn ghost" data-pln-new>${esc(t("ss.pln.new"))}</button></div>
</form>`;
}

function shareHtml() {
  if (!ui.share) return "";
  if (ui.share.bad)
    return `<div class="note amber no-print" data-pln-share><p>${esc(t("ss.pln.share.bad"))}</p><p><button type="button" class="btn ghost" data-pln-share-no>${esc(t("ss.pln.close"))}</button></p></div>`;
  const s = ui.share;
  return `<section class="card pln-share no-print" data-pln-share aria-labelledby="pln-share-h">
<h2 id="pln-share-h">${esc(t("ss.pln.share.in.title"))}</h2>
<p><strong>${esc(s.inputs.title)}</strong> · ${esc(label(ref, "subjects", s.inputs.subject))} · ${esc(s.inputs.topic)}</p>
<p class="ss-warn">${esc(t("ss.pln.share.in.warn"))}</p>
<div class="btn-row"><button type="button" class="btn" data-pln-share-yes>${esc(t("ss.pln.share.in.yes"))}</button>
<button type="button" class="btn ghost" data-pln-share-no>${esc(t("ss.pln.share.in.no"))}</button></div></section>`;
}

function classLine(cls, inp) {
  if (!cls) return `<p class="muted">${esc(t("ss.pln.cls.none"))}</p>`;
  const mix = cls.mix;
  const src = Object.entries(cls.sources)
    .map(([k, n]) => `${sourceBadge({ source: k })} ${esc(t("ss.pln.cls.srcN", { n }))}`)
    .join(" ");
  return `<p>${esc(t("ss.pln.cls.mix", { section: inp.section, n: cls.size, domain: label(ref, "domains", inp.domain), high: mix.high, moderate: mix.moderate, light: mix.light, none: mix.unscored }))}</p>
${cls.level ? `<p>${esc(t("ss.pln.cls.level", { level: cls.level }))} ${src}</p>` : ""}
${cls.newcomers ? `<p>${esc(t("ss.pln.cls.newcomers", { n: cls.newcomers }))}</p>` : ""}`;
}

function stepHtml(s, i, cls) {
  const q = ref.supports.sequence.find((x) => x.id === s.id) || ref.supports.sequence[i];
  const a = index.find((x) => x.slug === s.strategy);
  const name = L(q.name);
  return `<li class="ss-step pln-step" data-step="${i}">
<h3>${i + 1}. ${esc(name)}</h3>
<p class="muted">${esc(L(q.purpose))}</p>
<div class="pln-step-row">
<div class="field pln-min"><label for="pln-min-${i}">${esc(t("ss.pln.step.minutes"))}</label><input type="number" id="pln-min-${i}" min="1" max="240" inputmode="numeric" value="${esc(s.minutes)}" data-min="${i}"></div>
<div class="pln-strat"><p class="pln-label">${esc(t("ss.pln.step.strategy"))}</p>
${a ? `<p><a href="${BASE}${esc(a.slug)}/">${esc(L(a.title))}</a> <span class="muted">· ${esc(t("ss.pln.minRange", { min: a.minutes[0], max: a.minutes[1] }))}</span></p>${whyList(s.reasons, ref)}` : `<p>${esc(t("ss.pln.step.empty"))} <a href="${BASE}library/">${esc(t("ss.pln.library"))}</a></p>`}
<button type="button" class="btn secondary" data-swap="${i}" data-focus="swap-${i}" aria-label="${esc(t("ss.pln.swap.aria", { step: name }))}">${esc(t("ss.pln.swap"))}</button></div>
</div>
<details class="accordion pln-tiers"><summary>${esc(t("ss.pln.step.supports"))}</summary>
<dl>${TIER_IDS.map(
    (k) =>
      `<div class="pln-tier pln-tier-${k}"><dt>${esc(t(`ss.pln.tier.${k}`))} <span class="muted">(${esc(t("ss.pln.tierLevels", { levels: TIER_LEVELS[k] }))})</span>${
        cls ? ` · <strong>${esc(t("ss.pln.studentsN", { n: cls.mix[k] || 0 }))}</strong>` : ""
      }</dt><dd>${esc(L(q.supports?.[k]))}</dd></div>`,
  ).join("")}</dl></details>
<div class="field"><label for="pln-note-${i}">${esc(t("ss.pln.step.notes"))}</label><textarea id="pln-note-${i}" rows="2" maxlength="${NOTE_MAX}" data-note="${i}">${esc(s.notes)}</textarea></div>
</li>`;
}

function langPanel(inp, cls) {
  const auto = cls?.level || "";
  const level = inp.level || auto || "3";
  const dom = ref.supports.domains[inp.domain]?.[level];
  const opts = ["1", "2", "3", "4", "5", "6"]
    .map(
      (l) =>
        `<option value="${l}"${l === inp.level ? " selected" : ""}>${esc(L(ref.supports.levels[l]))}</option>`,
    )
    .join("");
  const row = (k, v) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`;
  return `<section class="card pln-lang" aria-labelledby="pln-lang-h">
<h2 id="pln-lang-h">${esc(t("ss.pln.lang.title", { domain: label(ref, "domains", inp.domain), level }))}</h2>
<div class="field"><label for="pln-level">${esc(t("ss.pln.lang.level"))}</label>
<select id="pln-level"><option value="">${esc(auto ? t("ss.pln.lang.auto", { level: auto }) : t("ss.pln.lang.auto3"))}</option>${opts}</select></div>
${
  dom
    ? `<dl class="pln-meta pln-meta-wide">${row("ss.pln.lang.discourse", L(dom.discourse))}${row("ss.pln.lang.sentence", L(dom.sentence))}${row("ss.pln.lang.word", L(dom.word))}</dl>
<h3>${esc(t("ss.pln.lang.moves"))}</h3><ul>${(L(dom.teacherMoves) || []).map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
<p><strong>${esc(t("ss.pln.lang.fade"))}:</strong> ${esc(L(dom.fadeTo))}</p>`
    : ""
}</section>`;
}

function stepsHtml() {
  if (!ui.steps) return `<p class="muted pln-hint">${esc(t("ss.pln.hint"))}</p>`;
  const inp = cleanInputs(ui.form);
  const cls = classFor(inp);
  const total = totalMinutes(ui.steps);
  return `<section class="pln-lesson" aria-labelledby="pln-steps-h">
<h2 id="pln-steps-h">${esc(t("ss.pln.steps"))}</h2>
<p data-pln-total>${esc(t("ss.pln.total", { n: total, planned: inp.minutes || 0 }))}</p>
${classLine(cls, inp)}
<p class="note pln-demand"><strong>${esc(t("ss.pln.demand.title"))}</strong> ${esc(t("ss.pln.demand"))}</p>
<ol class="ss-steps-edit">${ui.steps.map((s, i) => stepHtml(s, i, cls)).join("")}</ol>
${langPanel(inp, cls)}
<section class="card" aria-labelledby="pln-rub-h"><h2 id="pln-rub-h">${esc(t("ss.pln.f.rubric"))}</h2>
<div class="field"><label for="pln-rubric">${esc(t("ss.pln.rubric.label"))}</label><span class="hint" id="pln-rubric-hint">${esc(t("ss.pln.rubric.hint"))}</span>
<textarea id="pln-rubric" rows="3" maxlength="2000" aria-describedby="pln-rubric-hint">${esc(ui.form.rubric)}</textarea></div></section>
${lessonActions()}
</section>`;
}

function renderBuild(view) {
  view.innerHTML = `${shareHtml()}${formHtml()}<div data-pln-steps>${stepsHtml()}</div>`;
  const form = view.querySelector("[data-pln-form]");
  form.addEventListener("input", (e) => {
    if (FIELDS.includes(e.target.name)) ui.form[e.target.name] = e.target.value;
  });
  form.addEventListener("change", (e) => {
    if (!FIELDS.includes(e.target.name)) return;
    ui.form[e.target.name] = e.target.value;
    if (ui.steps && ["section", "domain"].includes(e.target.name)) render();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    build(form);
  });
  view.querySelector("[data-pln-new]").addEventListener("click", () => {
    if (ui.steps && !confirm(t("ss.pln.new.confirm"))) return;
    Object.assign(ui, { form: blankInputs(), steps: null, lessonId: null });
    if (location.hash.startsWith("#lesson=")) history.replaceState(null, "", "#build");
    render();
    document.getElementById("pln-title")?.focus();
  });
  view.querySelector("[data-pln-share-yes]")?.addEventListener("click", importShared);
  view.querySelector("[data-pln-share-no]")?.addEventListener("click", () => {
    ui.share = null;
    history.replaceState(null, "", location.pathname + location.search);
    render();
  });
  if (ui.steps) wireSteps(view);
}

function build(form) {
  const inp = cleanInputs(ui.form);
  const errors = validateInputs(inp, store.sections()).map((x) => ({
    field: `pln-${x.field}`,
    msg: t(x.key),
  }));
  if (!showErrors(form.querySelector("[data-pln-errors]"), form, errors)) return;
  if (ui.steps && ui.steps.some((s) => s.notes) && !confirm(t("ss.pln.rebuild.confirm"))) return;
  ui.steps = makeSteps(index, ref.supports.sequence, inp, classFor(inp));
  render();
  status(t("ss.pln.built"));
  document.getElementById("pln-steps-h")?.setAttribute("tabindex", "-1");
  document.getElementById("pln-steps-h")?.focus();
}

function wireSteps(view) {
  const box = view.querySelector("[data-pln-steps]");
  box.addEventListener("input", (e) => {
    const i = e.target.dataset.note ?? e.target.dataset.min;
    if (e.target.dataset.note !== undefined) ui.steps[i].notes = e.target.value.slice(0, NOTE_MAX);
    else if (e.target.dataset.min !== undefined) {
      const m = Number(e.target.value);
      if (Number.isInteger(m) && m >= 1 && m <= 240) {
        ui.steps[i].minutes = m;
        e.target.removeAttribute("aria-invalid");
      } else e.target.setAttribute("aria-invalid", "true");
      box.querySelector("[data-pln-total]").textContent = t("ss.pln.total", {
        n: totalMinutes(ui.steps),
        planned: cleanInputs(ui.form).minutes || 0,
      });
    } else if (e.target.id === "pln-rubric") ui.form.rubric = e.target.value;
  });
  box.querySelector("#pln-level").addEventListener("change", (e) => {
    ui.form.level = e.target.value;
    render();
  });
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-swap]");
    if (!b) return;
    const i = Number(b.dataset.swap);
    const inp = cleanInputs(ui.form);
    if (!swapStep(index, ui.steps, i, inp, classFor(inp))) return status(t("ss.pln.swap.none"));
    render();
    const a = index.find((x) => x.slug === ui.steps[i].strategy);
    status(t("ss.pln.swapped", { title: L(a.title) }));
  });
  wireLessonActions(box, {
    index,
    ref,
    status,
    printEl: printEl(),
    classFor,
    lesson: currentLesson,
    validate: () => {
      const inp = cleanInputs(ui.form);
      const errors = validateInputs(inp, store.sections()).map((x) => ({
        field: `pln-${x.field}`,
        msg: t(x.key),
      }));
      const form = el.querySelector("[data-pln-form]");
      return showErrors(form.querySelector("[data-pln-errors]"), form, errors);
    },
    save: saveLesson,
  });
}

function saveLesson() {
  const inputs = cleanInputs(ui.form);
  const now = new Date().toISOString();
  const id = ui.lessonId || uid("l");
  const ok = store.update((st) => {
    const prev = st.lessons.find((l) => l.id === id);
    const row = {
      id,
      created: prev?.created || now,
      updated: now,
      inputs,
      steps: structuredClone(ui.steps),
    };
    st.lessons = prev ? st.lessons.map((l) => (l.id === id ? row : l)) : [...st.lessons, row];
    return st;
  });
  ui.lessonId = id;
  status(t(ok ? "ss.pln.saved" : "ss.pln.saveFail"));
  return id;
}

function importShared() {
  const s = ui.share;
  const now = new Date().toISOString();
  const id = uid("l");
  store.update((st) => {
    st.lessons = [
      ...st.lessons,
      {
        id,
        created: now,
        updated: now,
        inputs: { ...s.inputs, section: "", date: "" },
        steps: s.steps,
      },
    ];
    return st;
  });
  ui.share = null;
  status(t("ss.pln.share.in.done"));
  go(`#lesson=${encodeURIComponent(id)}`);
}

async function init() {
  try {
    [index, ref] = await Promise.all([loadIndex(), loadReference()]);
    shell();
    await readHash();
    addEventListener("hashchange", () => readHash().then(render));
    live(render);
    render();
  } catch (err) {
    fail(el, err);
  }
}
init();
