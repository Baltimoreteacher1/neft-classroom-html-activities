// /strategies/goals/: language goals per student, run as a cycle (goal -> instruction -> evidence -> feedback ->
// revision -> new attempt). Status and next step come from engine.js and only from teacher-rated evidence.
import { printOnly } from "../../lib.js";
import { dueSoon, goalStatus, nextStep } from "../engine.js";
import { recommend } from "../recommend.js";
import {
  BASE,
  empty,
  esc,
  fail,
  L,
  live,
  loadIndex,
  loadReference,
  mount,
  sectionPicker,
  store,
  t,
  today,
} from "../ui.js";
import { announce, keepFocus, label, showErrors, uid } from "./pln-common.js";
import {
  evidenceFormHtml,
  goalFormHtml,
  readEvidence,
  readGoalForm,
  revisionLabel,
} from "./pln-goal-forms.js";
import { rated, reportHtml } from "./pln-goal-report.js";

const el = mount("goals");
let index = [];
let ref = null;
const ui = { view: "due", form: null, evFor: null, reportFor: null, reportEs: false };
const VIEWS = ["due", "risk", "student"];
const STAGES = ["goal", "instruction", "evidence", "feedback", "revision", "attempt"];

/** Where a goal is in the cycle, from what has been recorded. */
function stage(g) {
  const ev = rated(g).evidence.sort((a, b) => a.date.localeCompare(b.date));
  const last = ev.at(-1);
  if (!last) return "instruction";
  if (!last.feedback) return "feedback";
  if (last.rating === "not-yet" || last.rating === "approaching")
    return last.revisionOf ? "attempt" : "revision";
  return "attempt";
}

const nextKey = (k) => `ss.pln.next.${k.split(".").pop()}`;

function goalCard(g, students) {
  const s = students.find((x) => x.id === g.studentId);
  const st = goalStatus(g, today());
  const nx = nextStep(rated(g), today());
  const recs = nx.tier
    ? recommend(
        index,
        {
          domain: g.domain,
          klu: g.klu,
          grade: typeof s?.profile?.grade === "number" ? s.profile.grade : undefined,
          mix: { high: 0, moderate: 0, light: 0, [nx.tier]: 1 },
        },
        3,
      )
    : [];
  const linked = index.find((a) => a.slug === g.strategy);
  const cur = st === "met" ? null : stage(g);
  const ev = [...(g.evidence || [])].sort((a, b) => b.date.localeCompare(a.date));
  const gid = esc(g.id);
  return `<article class="card pln-goal" data-goal="${gid}" aria-labelledby="h-${gid}">
<h3 id="h-${gid}">${esc(s?.alias || "?")} · ${esc(label(ref, "domains", g.domain))} <span class="chip ${st === "at-risk" ? "amber" : "teal"}">${esc(t(`ss.pln.goal.status.${st}`))}</span></h3>
<p><strong>${esc(t("ss.pln.goal.f.text"))}:</strong> ${esc(g.text)}</p>
<p><strong>${esc(t("ss.pln.goal.f.criteria"))}:</strong> ${esc(g.criteria)}</p>
<p><strong>${esc(t("ss.pln.goal.f.due"))}:</strong> ${esc(g.due || "—")}${linked ? ` · <strong>${esc(t("ss.pln.goal.f.strategy"))}:</strong> <a href="${BASE}${esc(linked.slug)}/">${esc(L(linked.title))}</a>` : ""}</p>
<ol class="pln-cycle" aria-label="${esc(t("ss.pln.goal.cycle"))}">${STAGES.map(
    (k) =>
      `<li${k === cur ? ' aria-current="step" class="pln-now"' : ""}>${esc(t(`ss.pln.goal.stage.${k}`))}${k === cur ? ` <span class="pln-now-tag">(${esc(t("ss.pln.goal.now"))})</span>` : ""}</li>`,
  ).join("")}</ol>
<div class="ss-next"><p><strong>${esc(t("ss.pln.goal.next"))}</strong> ${esc(t(nextKey(nx.key)))}</p>
${recs.length ? `<p>${esc(t("ss.pln.goal.recs", { tier: t(`ss.pln.tier.${nx.tier}`) }))}</p><ul>${recs.map((r) => `<li><a href="${BASE}${esc(r.a.slug)}/">${esc(L(r.a.title))}</a></li>`).join("")}</ul>` : ""}</div>
${
  ev.length
    ? `<div class="ss-table-wrap"><table class="ss-data"><caption>${esc(t("ss.pln.goal.ev.title"))}</caption><thead><tr><th scope="col">${esc(t("ss.pln.f.date"))}</th><th scope="col">${esc(t("ss.pln.goal.ev.kind"))}</th><th scope="col">${esc(t("ss.pln.goal.ev.rating"))}</th><th scope="col">${esc(t("ss.pln.goal.ev.note"))}</th><th scope="col">${esc(t("ss.pln.goal.ev.feedback"))}</th><th scope="col"><span class="visually-hidden">${esc(t("ss.pln.lessons.actions"))}</span></th></tr></thead><tbody>${ev
        .map(
          (
            e,
          ) => `<tr><td>${esc(e.date)}</td><td>${esc(t(`ss.pln.goal.kind.${e.kind || "work"}`))}${e.revisionOf ? `<br><span class="muted">${esc(t("ss.pln.goal.ev.revOfShort", { of: revisionLabel(g, e.revisionOf) }))}</span>` : ""}</td>
<td>${e.rating ? esc(t(`ss.pln.goal.rating.${e.rating}`)) : `<span class="chip">${esc(t("ss.pln.goal.ev.practice"))}</span>`}</td><td>${esc(e.note || "")}</td><td>${esc(e.feedback || "")}</td>
<td><button type="button" class="btn small ghost" data-ev-del="${esc(e.id || e.date)}" aria-label="${esc(t("ss.pln.goal.ev.del.aria", { date: e.date }))}">${esc(t("ss.pln.lessons.del"))}</button></td></tr>`,
        )
        .join("")}</tbody></table></div>`
    : `<p class="muted">${esc(t("ss.pln.goal.ev.none"))}</p>`
}
${ui.evFor === g.id ? evidenceFormHtml(g) : ""}
${ui.form === g.id ? goalFormHtml(g, students, ref, index) : ""}
<div class="btn-row no-print">
<button type="button" class="btn secondary" data-act="ev" data-focus="ev-${gid}" aria-expanded="${ui.evFor === g.id}">${esc(t("ss.pln.goal.ev.add"))}</button>
<button type="button" class="btn secondary" data-act="edit" data-focus="edit-${gid}" aria-expanded="${ui.form === g.id}">${esc(t("ss.pln.goal.editBtn"))}</button>
<button type="button" class="btn secondary" data-act="met" data-focus="met-${gid}">${esc(t(g.met ? "ss.pln.goal.reopen" : "ss.pln.goal.markMet"))}</button>
<button type="button" class="btn secondary" data-act="report" data-focus="report-${gid}">${esc(t("ss.pln.goal.report"))}</button>
<button type="button" class="btn ghost" data-act="del" data-focus="del-${gid}">${esc(t("ss.pln.goal.del"))}</button></div>
</article>`;
}

function listFor(goals, students) {
  const now = today();
  if (ui.view === "due")
    return goals.filter((g) => dueSoon(g, now)).sort((a, b) => a.due.localeCompare(b.due));
  if (ui.view === "risk") return goals.filter((g) => goalStatus(g, now) === "at-risk");
  const order = new Map(students.map((s, i) => [s.id, i]));
  return [...goals].sort(
    (a, b) =>
      order.get(a.studentId) - order.get(b.studentId) || (a.due || "").localeCompare(b.due || ""),
  );
}

function render() {
  keepFocus(() => {
    el.removeAttribute("aria-live");
    el.innerHTML = `<p class="visually-hidden" role="status" data-goal-status></p>
<p class="ss-warn">${esc(t("ss.pln.goal.names"))}</p>
<p class="note">${esc(t("ss.pln.goal.evidenceOnly"))}</p>
<div data-goal-class></div><div data-goal-body></div><div class="pln-print" data-goal-print hidden></div>`;
    const section = sectionPicker(el.querySelector("[data-goal-class]"), () => render());
    const body = el.querySelector("[data-goal-body]");
    if (!section) {
      body.innerHTML = empty("ss.pln.goal.noClass", `${BASE}class/`, "ss.pln.goal.addClass");
      return;
    }
    const students = store.students(section);
    const ids = new Set(students.map((s) => s.id));
    const goals = store.state.goals.filter((g) => ids.has(g.studentId));
    const now = today();
    const counts = {
      due: goals.filter((g) => dueSoon(g, now)).length,
      risk: goals.filter((g) => goalStatus(g, now) === "at-risk").length,
      student: goals.length,
    };
    const list = listFor(goals, students);
    body.innerHTML = `<div class="ss-toolbar no-print" role="group" aria-label="${esc(t("ss.pln.goal.views"))}">${VIEWS.map(
      (v) =>
        `<button type="button" class="btn ${ui.view === v ? "" : "ghost"}" data-view="${v}" data-focus="view-${v}" aria-pressed="${ui.view === v}">${esc(t(`ss.pln.goal.view.${v}`, { n: counts[v] }))}</button>`,
    ).join("")}
<button type="button" class="btn secondary" data-new data-focus="new-goal" aria-expanded="${ui.form === "new"}">${esc(t("ss.pln.goal.new"))}</button></div>
${ui.form === "new" ? (students.length ? goalFormHtml(null, students, ref, index) : empty("ss.pln.goal.noStudents", `${BASE}class/`, "ss.pln.goal.addClass")) : ""}
${
  goals.length
    ? list.length
      ? `<div class="pln-goals">${ui.view === "student" ? byStudent(list, students) : list.map((g) => goalCard(g, students)).join("")}</div>`
      : `<p class="muted">${esc(t(`ss.pln.goal.empty.${ui.view}`))}</p>`
    : empty("ss.pln.goal.none", null)
}
${ui.reportFor ? reportPanel(students) : ""}`;
    wire(body, students);
  });
}

function byStudent(list, students) {
  let out = "";
  for (const s of students) {
    const mine = list.filter((g) => g.studentId === s.id);
    if (mine.length)
      out += `<section class="pln-by-student"><h2>${esc(s.alias)}</h2>${mine.map((g) => goalCard(g, students)).join("")}</section>`;
  }
  return out;
}

function reportPanel(students) {
  const g = store.state.goals.find((x) => x.id === ui.reportFor);
  const s = g && students.find((x) => x.id === g.studentId);
  if (!g || !s) return "";
  return `<section class="card pln-report-panel" aria-labelledby="pln-rep-h"><h2 id="pln-rep-h" tabindex="-1">${esc(t("ss.pln.goal.report.title", { name: s.alias }))}</h2>
<p class="muted">${esc(t("ss.pln.goal.report.lede"))}</p>
<label class="check no-print"><input type="checkbox" id="pln-rep-es"${ui.reportEs ? " checked" : ""}> <span>${esc(t("ss.pln.goal.report.es"))}</span></label>
<div class="ss-sheet-wrap" data-report>${reportHtml(g, s, ui.reportEs)}</div>
<div class="btn-row no-print"><button type="button" class="btn" data-rep-print>${esc(t("ss.pln.act.print"))}</button><button type="button" class="btn ghost" data-rep-close>${esc(t("ss.pln.close"))}</button></div></section>`;
}

const status = (m) => announce(el.querySelector("[data-goal-status]"), m);
const save = (fn) => store.update((st) => (fn(st), st));

function wire(body, students) {
  body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.view) {
      ui.view = b.dataset.view;
      return render();
    }
    if (b.hasAttribute("data-new")) {
      ui.form = ui.form === "new" ? null : "new";
      render();
      return document.querySelector('[data-goal-form="new"] select')?.focus();
    }
    if (b.hasAttribute("data-goal-cancel")) return ((ui.form = null), render());
    if (b.hasAttribute("data-ev-cancel")) return ((ui.evFor = null), render());
    if (b.dataset.starter) {
      const form = b.closest("form");
      form.elements.text.value = t(b.dataset.starter);
      form.elements.starter.value = b.dataset.starter;
      return form.elements.text.focus();
    }
    if (b.hasAttribute("data-rep-print")) return printOnly(el.querySelector("[data-report]"));
    if (b.hasAttribute("data-rep-close")) return ((ui.reportFor = null), render());
    const card = b.closest("[data-goal]");
    const g = card && store.state.goals.find((x) => x.id === card.dataset.goal);
    if (!g) return;
    if (b.dataset.evDel) {
      if (!confirm(t("ss.pln.goal.ev.del.confirm"))) return;
      save((st) => {
        const x = st.goals.find((y) => y.id === g.id);
        x.evidence = x.evidence.filter((v) => (v.id || v.date) !== b.dataset.evDel);
      });
      return status(t("ss.pln.goal.ev.deleted"));
    }
    const act = b.dataset.act;
    if (act === "ev") {
      ui.evFor = ui.evFor === g.id ? null : g.id;
      render();
      document.getElementById(`ev-date-${g.id}`)?.focus();
    } else if (act === "edit") {
      ui.form = ui.form === g.id ? null : g.id;
      render();
      document.getElementById(`g-student-${g.id}`)?.focus();
    } else if (act === "met") {
      save((st) => {
        const x = st.goals.find((y) => y.id === g.id);
        x.met = !g.met;
        x.metDate = x.met ? today() : "";
      });
      status(t(g.met ? "ss.pln.goal.reopened" : "ss.pln.goal.metDone"));
    } else if (act === "report") {
      ui.reportFor = g.id;
      render();
      document.getElementById("pln-rep-h")?.focus();
    } else if (act === "del") {
      if (!confirm(t("ss.pln.goal.del.confirm"))) return;
      if (ui.reportFor === g.id) ui.reportFor = null;
      save((st) => {
        st.goals = st.goals.filter((y) => y.id !== g.id);
      });
      status(t("ss.pln.goal.deleted"));
    }
  });
  body.addEventListener("change", (e) => {
    if (e.target.id === "pln-rep-es") {
      ui.reportEs = e.target.checked;
      render();
    } else if (e.target.matches("[data-ev-kind]")) {
      const form = e.target.closest("form");
      const practice = e.target.value === "practice";
      form.elements.rating.disabled = practice;
      if (practice) form.elements.rating.value = "";
      form.querySelector("[data-ev-rating-hint]").textContent = t(
        practice ? "ss.pln.goal.ev.practiceHint" : "ss.pln.goal.ev.rating.hint",
      );
    } else if (e.target.matches("[data-goal-refresh]"))
      refreshStarters(e.target.closest("form"), students);
  });
  body.addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.dataset.goalForm) submitGoal(form, students);
    else if (form.dataset.evForm) submitEvidence(form);
  });
}

/** Domain or Key Language Use changed: redraw the form with the matching starters, keeping what was typed. */
function refreshStarters(form, students) {
  const { value } = readGoalForm(form, students, index);
  const focusName = document.activeElement?.name || "domain";
  const existing = store.state.goals.find((g) => g.id === form.dataset.goalForm);
  const tmp = document.createElement("div");
  tmp.innerHTML = goalFormHtml({ ...(existing || {}), ...value, text: form.elements.text.value }, students, ref, index);
  const fresh = tmp.firstElementChild;
  form.replaceWith(fresh);
  fresh.querySelector(`[name="${focusName}"]`)?.focus();
}

function submitGoal(form, students) {
  const { value, errors } = readGoalForm(form, students, index);
  if (!showErrors(form.querySelector("[data-goal-errors]"), form, errors)) return;
  const id = form.dataset.goalForm;
  const now = today();
  if (id === "new") {
    const g = { id: uid("g"), ...value, created: now, updated: now, met: false, evidence: [] };
    save((st) => {
      st.goals = [...st.goals, g];
    });
    ui.view = "student";
  } else
    save((st) => {
      st.goals = st.goals.map((g) => (g.id === id ? { ...g, ...value, updated: now } : g));
    });
  ui.form = null;
  render();
  status(t("ss.pln.goal.saved"));
}

function submitEvidence(form) {
  const g = store.state.goals.find((x) => x.id === form.dataset.evForm);
  if (!g) return;
  const { value, errors } = readEvidence(form, g);
  if (!showErrors(form.querySelector("[data-ev-errors]"), form, errors)) return;
  ui.evFor = null;
  save((st) => {
    const x = st.goals.find((y) => y.id === g.id);
    x.evidence = [...(x.evidence || []), { id: uid("e"), ...value }];
    x.updated = today();
  });
  status(t(value.rating ? "ss.pln.goal.ev.saved" : "ss.pln.goal.ev.savedPractice"));
  document.getElementById(`h-${g.id}`)?.setAttribute("tabindex", "-1");
  document.getElementById(`h-${g.id}`)?.focus();
}

async function init() {
  try {
    [index, ref] = await Promise.all([loadIndex(), loadReference()]);
    live(render);
    render();
  } catch (err) {
    fail(el, err);
  }
}
init();
