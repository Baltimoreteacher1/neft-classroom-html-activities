// Cycles (compare two instructional cycles, add cycles, follow one objective through the feedback loop) and
// Reminders (due, upcoming, suggested). Comparison is rubric to same rubric only; reasons are shown when two
// cycles cannot be compared.
import { h, table } from "./dom.js";
import {
  addDays,
  asIso,
  CYCLE_DAYS,
  CYCLE_STATUSES,
  cycleComparison,
  cyclesOf,
  DOMAINS,
  feedbackCycleStatus,
  objectivesOf,
  REMINDER_KINDS,
  setLoopStep,
  upsertCycle,
} from "./evidence.js";
import { addReminder, dueReminders, setReminderDone, suggestReminders, upcomingReminders } from "./evidence-reminders.js";
import { commit, field, fmtDate, select, studentName, studentOptions, uid } from "./view-evidence-common.js";

const avg = (m) => (m == null ? "Not seen" : m.toFixed(2));
const sign = (d) => (d == null ? "Not compared" : `${d > 0 ? "+" : ""}${d.toFixed(2)}`);

function comparison(ws, sid, a, b) {
  const r = cycleComparison(ws.state, sid, a, b);
  if (!r.comparable)
    return h("div", { class: "ev-note", "data-testid": "ev-compare-reasons" }, h("p", {}, h("strong", {}, "These cycles cannot be compared yet.")), h("ul", {}, r.reasons.map((x) => h("li", {}, x))));
  return h(
    "div",
    { "data-testid": "ev-compare" },
    r.comparisons.map((c) =>
      h(
        "div",
        { class: "ev-compare-block" },
        table(`${c.title}: ${r.cycleA.label} compared with ${r.cycleB.label}`, ["Criterion", "First cycle average", "Second cycle average", "Difference"], c.criteria.map((x) => [x.label, `${avg(x.a.mean)} (${x.a.n})`, `${avg(x.b.mean)} (${x.b.n})`, sign(x.diff)])),
        h("p", {}, c.summary),
      ),
    ),
    r.onlyA.length || r.onlyB.length ? h("p", { class: "fine" }, "Rubrics used in only one of the two cycles are left out. Different rubrics are never compared.") : null,
  );
}

function addCycleForm(ws) {
  const status = h("p", { class: "ev-status", role: "status" });
  const label = h("input", { type: "text", id: uid("cl"), maxlength: 80, required: true, "data-testid": "ev-cycle-label" });
  const start = h("input", { type: "date", id: uid("cs"), value: asIso(ws.today), "data-testid": "ev-cycle-start" });
  const review = h("input", { type: "date", id: uid("cr"), value: addDays(asIso(ws.today), CYCLE_DAYS), "data-testid": "ev-cycle-review" });
  const domain = select(uid("cd"), [["", "No single focus"], ...DOMAINS.map((d) => [d, d])], "");
  const sections = [...new Set(ws.students.map((s) => s.section || "Unsorted"))].sort();
  const who = select(uid("cw"), [["", "All students"], ...sections.map((x) => [x, x])], "");
  return h(
    "form",
    {
      class: "pi-form ev-form",
      on: {
        submit: (e) => {
          e.preventDefault();
          const ids = ws.students.filter((s) => !who.value || (s.section || "Unsorted") === who.value).map((s) => s.id);
          const r = upsertCycle(ws.state, { label: label.value, startDate: start.value, reviewDate: review.value, studentIds: ids, focus: { domain: domain.value || null }, status: "planned" });
          if (!r.ok) {
            status.textContent = r.errors.join(" ");
            return;
          }
          commit(ws, r.state);
          ws.announce(`Cycle "${r.cycle.label}" added.`);
          ws.rerender();
        },
      },
    },
    h("div", { class: "ev-row" }, field("Cycle name", label, label.id), field("Starts", start, start.id), field("Review on", review, review.id), field("Focus domain", domain, domain.id), field("Students", who, who.id)),
    h("button", { type: "submit", class: "btn", "data-testid": "ev-cycle-add" }, "Add cycle"),
    status,
  );
}

function loopCard(ws, sid) {
  const objs = objectivesOf(ws.state, sid);
  const picked = objs.includes(ws.sub.evObjective) ? ws.sub.evObjective : objs[0] || "";
  const idIn = h("input", { type: "text", id: uid("lo"), maxlength: 80, placeholder: "Objective id" });
  const open = h("form", { class: "ev-row", on: { submit: (e) => { e.preventDefault(); if (idIn.value.trim()) { ws.sub.evObjective = idIn.value.trim(); ws.state = { ...ws.state }; const r = setLoopStep(ws.state, sid, idIn.value.trim(), "response", null); commit(ws, r.state); ws.rerender(); } } } }, field("Follow another objective", idIn, idIn.id), h("button", { type: "submit", class: "btn small" }, "Follow"));
  const body = [h("h3", { class: "ev-sub" }, "Feedback loop for one objective"), h("p", { class: "fine" }, "From evidence to instructional response, student attempt, feedback, revision, a new independent attempt and updated planning. Objective ids come from the optional field in Quick add.")];
  if (!picked) return h("div", {}, ...body, open);
  const st = feedbackCycleStatus(ws.state, sid, picked);
  const pick = select(uid("lp"), objs.map((o) => [o, o]), picked, { "aria-label": "Objective", on: { change: (e) => { ws.sub.evObjective = e.target.value; ws.rerender(); } } });
  const step = (key, label) => h("button", { type: "button", class: "btn small", on: { click: () => { commit(ws, setLoopStep(ws.state, sid, picked, key, asIso(ws.today)).state); ws.rerender(); } } }, label);
  return h(
    "div",
    { "data-testid": "ev-loop" },
    ...body,
    field("Objective", pick, pick.id),
    h("ol", { class: "ev-loop" }, st.stages.map((x) => h("li", { class: x.done ? "is-done" : x.id === st.next ? "is-next" : "" }, h("strong", {}, `${x.label}: `), x.done ? "Done. " : x.id === st.next ? "Next. " : "Not yet. ", x.detail))),
    h("p", {}, st.summary),
    st.outOfOrder.length ? h("p", { class: "fine" }, "Some later steps were recorded before earlier ones. That is fine, but check the order makes sense.") : null,
    h("div", { class: "ev-actions" }, step("response", "Record response planned today"), step("feedback", "Record feedback given today"), step("planUpdated", "Record plan updated today")),
    open,
  );
}

export function renderCycles(ws) {
  const cycles = cyclesOf(ws.state);
  const sid = ws.selected;
  const root = h("section", { "data-testid": "ev-section-cycles", "aria-label": "Cycles" });
  if (!sid) return root;
  const mine = cycles.filter((c) => c.studentIds.includes(sid));
  const idOr = (k, i) => (mine.some((c) => c.id === ws.sub[k]) ? ws.sub[k] : mine[i]?.id || "");
  const a = idOr("evCycleA", 0);
  const b = idOr("evCycleB", 1);
  const opts = mine.map((c) => [c.id, `${c.label} (${fmtDate(c.startDate, false)} to ${fmtDate(c.reviewDate, false)})`]);
  const stuEl = select(uid("cs"), studentOptions(ws), sid, { "data-testid": "ev-cycle-student", on: { change: (e) => { ws.selected = e.target.value; ws.rerender(); } } });
  const aEl = select(uid("ca"), opts, a, { "data-testid": "ev-cycle-a", on: { change: (e) => { ws.sub.evCycleA = e.target.value; ws.rerender(); } } });
  const bEl = select(uid("cb"), opts, b, { "data-testid": "ev-cycle-b", on: { change: (e) => { ws.sub.evCycleB = e.target.value; ws.rerender(); } } });
  root.append(
    h("h3", { class: "ev-sub" }, "Compare two instructional cycles"),
    h("p", { class: "fine" }, `A cycle is a short block of focused teaching, about ${CYCLE_DAYS / 7} weeks, ending in a review. Entries are tagged to a cycle when they are saved inside its dates. Only the same rubric is compared with itself.`),
    h("div", { class: "ev-row" }, field("Student", stuEl, stuEl.id), field("First cycle", aEl, aEl.id), field("Second cycle", bEl, bEl.id)),
    mine.length >= 2 ? comparison(ws, sid, a, b) : h("p", { class: "ev-note" }, mine.length ? "This student is in only one cycle so far. Add a second cycle to compare." : "No cycle includes this student yet. Add one below."),
    cycles.length
      ? table("All cycles", ["Cycle", "Dates", "Focus", "Students", "Status"], cycles.map((c) => [c.label, `${fmtDate(c.startDate)} to ${fmtDate(c.reviewDate)}`, [c.focus.domain, c.focus.klu].filter(Boolean).join(", ") || "None", String(c.studentIds.length), select(uid("sx"), CYCLE_STATUSES.map((x) => [x, x]), c.status, { "aria-label": `Status of ${c.label}`, on: { change: (e) => { commit(ws, upsertCycle(ws.state, { ...c, status: e.target.value }).state); ws.rerender(); } } })]))
      : null,
    h("details", { class: "pi-more", open: !cycles.length }, h("summary", {}, "Add a cycle"), addCycleForm(ws)),
    loopCard(ws, sid),
  );
  return root;
}

function reminderItem(ws, r) {
  const who = r.studentId ? studentName(ws, r.studentId) : cyclesOf(ws.state).find((c) => c.id === r.groupId)?.label || "Group";
  return h(
    "li",
    { class: "ev-reminder", "data-kind": r.kind },
    h("span", { class: "ev-reminder-text" }, h("strong", {}, `${who} · ${fmtDate(r.dueDate)}`), h("span", { class: "ev-kind" }, r.kind), ` ${r.text}`),
    h("span", { class: "ev-reminder-actions" }, h("button", { type: "button", class: "btn small", "data-testid": "ev-reminder-done", "aria-label": `Mark done: ${who}, ${r.text}`, on: { click: () => { commit(ws, setReminderDone(ws.state, r.id).state); ws.announce("Reminder marked done."); ws.rerender(); } } }, "Done"), r.studentId ? h("button", { type: "button", class: "btn small", "data-testid": "ev-open-student", "aria-label": `Open ${who}`, on: { click: () => { ws.selected = r.studentId; ws.go("students"); } } }, "Open student") : null),
  );
}

const list = (ws, rows, empty) => (rows.length ? h("ul", { class: "ev-reminders" }, rows.map((r) => reminderItem(ws, r))) : h("p", { class: "fine" }, empty));

function manualForm(ws) {
  const status = h("p", { class: "ev-status", role: "status" });
  const stu = select(uid("ms"), studentOptions(ws), ws.selected);
  const kind = select(uid("mk"), REMINDER_KINDS.map((k) => [k, k]), "collect");
  const due = h("input", { type: "date", id: uid("md"), value: addDays(asIso(ws.today), 7) });
  const text = h("input", { type: "text", id: uid("mt"), maxlength: 300, required: true });
  return h(
    "form",
    { class: "pi-form ev-form", on: { submit: (e) => { e.preventDefault(); const r = addReminder(ws.state, { studentId: stu.value, kind: kind.value, dueDate: due.value, text: text.value }); if (!r.ok) { status.textContent = r.errors.join(" "); return; } commit(ws, r.state); ws.rerender(); } } },
    h("div", { class: "ev-row" }, field("Student", stu, stu.id), field("Kind", kind, kind.id), field("Due", due, due.id), field("Reminder", text, text.id)),
    h("button", { type: "submit", class: "btn small" }, "Add reminder"),
    status,
  );
}

export function renderReminders(ws) {
  const today = asIso(ws.today);
  const due = dueReminders(ws.state, today);
  const upcoming = upcomingReminders(ws.state, today);
  const suggestions = suggestReminders(ws.state, ws.students, today);
  const addSuggestion = (sg) => addReminder(ws.state, sg);
  const addAll = () => {
    let state = ws.state;
    for (const sg of suggestions) state = addReminder(state, sg).state;
    commit(ws, state);
    ws.rerender();
  };
  const label = (sg) => (sg.studentId ? studentName(ws, sg.studentId) : cyclesOf(ws.state).find((c) => c.id === sg.groupId)?.label || "Group");
  return h(
    "section",
    { "data-testid": "ev-section-reminders", "aria-label": "Reminders" },
    h("h3", { class: "ev-sub" }, `Due now (${due.length})`),
    list(ws, due, "Nothing is due."),
    h("h3", { class: "ev-sub" }, `Coming up in two weeks (${upcoming.length})`),
    list(ws, upcoming, "Nothing is coming up."),
    h("h3", { class: "ev-sub" }, "Suggested reminders"),
    h("p", { class: "fine" }, "Based on a 4-week progress-monitoring check, cycle review dates, and domains with no evidence for six weeks or more. Nothing is added until you choose."),
    suggestions.length
      ? h("div", {}, h("ul", { class: "ev-reminders" }, suggestions.map((sg) => h("li", { class: "ev-reminder" }, h("span", { class: "ev-reminder-text" }, h("strong", {}, `${label(sg)} · ${fmtDate(sg.dueDate)}`), h("span", { class: "ev-kind" }, sg.kind), ` ${sg.text}`), h("span", { class: "ev-reminder-actions" }, h("button", { type: "button", class: "btn small", "data-testid": "ev-suggest-add", "aria-label": `Add reminder for ${label(sg)}`, on: { click: () => { commit(ws, addSuggestion(sg).state); ws.rerender(); } } }, "Add"))))), h("button", { type: "button", class: "btn small", "data-testid": "ev-suggest-all", on: { click: addAll } }, "Add all"))
      : h("p", { class: "fine" }, "No suggestions right now."),
    h("details", { class: "pi-more" }, h("summary", {}, "Add your own reminder"), manualForm(ws)),
  );
}
