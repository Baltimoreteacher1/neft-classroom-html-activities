// Quick add: one student, one rubric, tap 1-4 per criterion (single mode), or one rubric for a whole group on one
// screen (bulk mode: rows are students, columns are criteria). Criteria left as "Not seen" are stored as missing.
import { h } from "./dom.js";
import {
  addEvidence,
  ATTEMPTS,
  asIso,
  cycleFor,
  DOMAINS,
  evidenceOf,
  removeEvidence,
  SUPPORT_LEVELS,
} from "./evidence.js";
import { rubricById, RUBRICS } from "./evidence-rubrics.js";
import { commit, field, fmtDate, rubricSelect, select, studentName, studentOptions, uid } from "./view-evidence-common.js";

const OPTIONAL = [["", "Not recorded"]];

function scoreRadios(criterion, name) {
  const choices = [["", "Not seen"], ...[1, 2, 3, 4].map((n) => [String(n), String(n)])];
  return h(
    "fieldset",
    { class: "ev-crit" },
    h("legend", {}, criterion.label),
    h(
      "div",
      { class: "ev-scores" },
      choices.map(([v, label]) => {
        const id = uid("sc");
        return h(
          "span",
          { class: `ev-score${v === "" ? " is-skip" : ""}` },
          h("input", {
            type: "radio",
            id,
            name,
            value: v,
            checked: v === "",
            "data-testid": `ev-score-${criterion.id}-${v === "" ? "skip" : v}`,
            "aria-label": v === "" ? `${criterion.label}: not seen` : `${criterion.label}: ${v}. ${criterion.descriptors[v]}`,
          }),
          h("label", { for: id, title: v ? criterion.descriptors[v] : "Skip this criterion" }, label),
        );
      }),
    ),
  );
}

function descriptorGuide(rubric) {
  return h(
    "details",
    { class: "pi-more ev-guide" },
    h("summary", {}, "What the scores mean"),
    h("p", { class: "fine" }, "Classroom indicators written for this studio. They are not WIDA rubrics and not ACCESS scores."),
    rubric.criteria.map((c) =>
      h(
        "div",
        { class: "ev-guide-row" },
        h("strong", {}, c.label),
        h("ol", { class: "ev-desc" }, [1, 2, 3, 4].map((n) => h("li", { value: n }, c.descriptors[n]))),
      ),
    ),
  );
}

/** Shared controls above both modes: rubric, date, domain. Returns the nodes plus readers. */
function topControls(ws, onRubric) {
  const rubricId = rubricById(ws.sub.evidenceRubric) ? ws.sub.evidenceRubric : RUBRICS[0].id;
  const rubricEl = rubricSelect(uid("rb"), rubricId, { "data-testid": "ev-rubric" });
  const dateEl = h("input", { type: "date", id: uid("dt"), value: asIso(ws.today), "data-testid": "ev-date", max: asIso(new Date(ws.today.getTime() + 864e5)) });
  const domainEl = h("select", { id: uid("dm"), "data-testid": "ev-domain" });
  const syncDomain = () => {
    const rb = rubricById(rubricEl.value);
    domainEl.replaceChildren(
      ...(rb.domain ? [rb.domain] : DOMAINS).map((d) => h("option", { value: d, selected: d === (rb.domain || ws.sub.evidenceDomain) }, d)),
    );
    domainEl.disabled = Boolean(rb.domain);
  };
  syncDomain();
  rubricEl.addEventListener("change", () => {
    ws.sub.evidenceRubric = rubricEl.value;
    syncDomain();
    onRubric(rubricById(rubricEl.value));
  });
  domainEl.addEventListener("change", () => {
    ws.sub.evidenceDomain = domainEl.value;
  });
  return {
    node: h(
      "div",
      { class: "ev-row" },
      field("Rubric", rubricEl, rubricEl.id),
      field("Date", dateEl, dateEl.id),
      field("Domain", domainEl, domainEl.id),
    ),
    read: () => ({ rubric: rubricById(rubricEl.value), date: dateEl.value, domain: domainEl.value }),
  };
}

function recentList(ws, studentId, onChange) {
  const rows = evidenceOf(ws.state, studentId).slice(-5).reverse();
  if (!rows.length) return h("p", { class: "fine", "data-testid": "ev-recent-empty" }, "No evidence recorded for this student yet.");
  return h(
    "ul",
    { class: "ev-recent", "aria-label": "Latest entries for this student" },
    rows.map((e) => {
      const rb = e.rubric ? rubricById(e.rubric.id) : null;
      const scored = rb ? rb.criteria.filter((c) => e.rubric.scores[c.id]).map((c) => `${c.label} ${e.rubric.scores[c.id]}`).join(", ") : "";
      return h(
        "li",
        {},
        h("span", {}, h("strong", {}, `${fmtDate(e.date)} · ${e.domain}`), ` ${rb ? rb.title : "Note"}${scored ? `: ${scored}` : ""}${e.note ? `. ${e.note}` : ""}`),
        h("button", { type: "button", class: "btn small", "data-testid": "ev-remove", "aria-label": `Remove the ${e.domain} entry from ${fmtDate(e.date)}`, on: { click: () => { commit(ws, removeEvidence(ws.state, studentId, e.id).state); ws.announce("Entry removed."); onChange(); } } }, "Remove"),
      );
    }),
  );
}

function singleMode(ws) {
  const status = h("p", { class: "ev-status", role: "status", "data-testid": "ev-status" });
  const studentEl = select(uid("st"), studentOptions(ws), ws.selected, { "data-testid": "ev-student" });
  const critBox = h("div", { class: "ev-crits" });
  const guideBox = h("div", {});
  const recentBox = h("div", {});
  const noteEl = h("textarea", { id: uid("nt"), rows: 2, maxlength: 1000, "data-testid": "ev-note" });
  const attemptEl = select(uid("at"), [...OPTIONAL, ...ATTEMPTS.map((a) => [a, a])], "", { "data-testid": "ev-attempt" });
  const supportEl = select(uid("su"), [...OPTIONAL, ...SUPPORT_LEVELS.map((a) => [a, a])], "", { "data-testid": "ev-support" });
  const objectiveEl = h("input", { type: "text", id: uid("ob"), maxlength: 80, "data-testid": "ev-objective", placeholder: "Optional, for the feedback loop" });
  const refreshRecent = () => recentBox.replaceChildren(recentList(ws, studentEl.value, refreshRecent));
  let name = "";
  const buildCriteria = (rb) => {
    name = uid("grp");
    critBox.replaceChildren(...rb.criteria.map((c) => scoreRadios(c, `${name}-${c.id}`)));
    guideBox.replaceChildren(descriptorGuide(rb));
  };
  const top = topControls(ws, buildCriteria);
  buildCriteria(top.read().rubric);
  refreshRecent();
  studentEl.addEventListener("change", () => {
    ws.selected = studentEl.value;
    status.textContent = "";
    refreshRecent();
  });
  const save = (ev) => {
    ev.preventDefault();
    const { rubric, date, domain } = top.read();
    const scores = {};
    for (const c of rubric.criteria) {
      const picked = critBox.querySelector(`input[name="${name}-${c.id}"]:checked`)?.value;
      scores[c.id] = picked ? Number(picked) : null;
    }
    const cycle = cycleFor(ws.state, studentEl.value, date);
    const raw = { date, domain, rubric: { id: rubric.id, scores }, note: noteEl.value, attempt: attemptEl.value || null, supportLevel: supportEl.value || null, objectiveId: objectiveEl.value.trim() || null, cycleId: cycle?.id || null, sourceNote: "" };
    const r = addEvidence(ws.state, studentEl.value, raw, { today: ws.today });
    if (!r.ok) {
      status.textContent = r.errors.join(" ");
      status.dataset.state = "error";
      return;
    }
    commit(ws, r.state);
    const n = Object.keys(r.entry.rubric.scores).length;
    status.textContent = `Saved ${n} scored criteri${n === 1 ? "on" : "a"} for ${studentName(ws, studentEl.value)}${cycle ? ` in "${cycle.label}"` : ""}.`;
    status.dataset.state = "ok";
    ws.announce(status.textContent);
    noteEl.value = "";
    buildCriteria(rubric);
    refreshRecent();
  };
  return h(
    "form",
    { class: "pi-form ev-form", on: { submit: save } },
    field("Student", studentEl, studentEl.id),
    top.node,
    critBox,
    guideBox,
    field("Note (optional)", noteEl, noteEl.id),
    h("details", { class: "pi-more" }, h("summary", {}, "More details: attempt, support, objective"), h("div", { class: "ev-row" }, field("Attempt", attemptEl, attemptEl.id), field("Support", supportEl, supportEl.id), field("Objective id", objectiveEl, objectiveEl.id))),
    h("div", { class: "ev-actions" }, h("button", { type: "submit", class: "btn btn-primary", "data-testid": "ev-save" }, "Save entry"), status),
    h("h3", { class: "ev-sub" }, "Latest entries"),
    recentBox,
  );
}

function bulkMode(ws) {
  const status = h("p", { class: "ev-status", role: "status", "data-testid": "ev-status" });
  const sections = [...new Set(ws.students.map((s) => s.section || "Unsorted"))].sort();
  const groupEl = select(uid("gr"), [["", "All students"], ...sections.map((x) => [x, x])], ws.sub.evidenceGroup || "", { "data-testid": "ev-bulk-group" });
  const tableBox = h("div", {});
  let top = null;
  const rowsFor = () => ws.students.filter((s) => !groupEl.value || (s.section || "Unsorted") === groupEl.value);
  const build = (rb) => {
    const rows = rowsFor();
    tableBox.replaceChildren(
      h(
        "div",
        { class: "pi-table-wrap", role: "region", "aria-label": `Scores for ${rb.title}`, tabindex: "0" },
        h(
          "table",
          { class: "pi-table ev-bulk" },
          h("caption", {}, `${rb.title}: choose 1 to 4 for each student, or leave Not seen`),
          h("thead", {}, h("tr", {}, [h("th", { scope: "col" }, "Student"), ...rb.criteria.map((c) => h("th", { scope: "col" }, c.label)), h("th", { scope: "col" }, "Note")])),
          h(
            "tbody",
            {},
            rows.map((s) =>
              h(
                "tr",
                { "data-student": s.id },
                h("th", { scope: "row" }, s.name),
                rb.criteria.map((c) =>
                  h(
                    "td",
                    {},
                    h("select", { "aria-label": `${s.name}: ${c.label}`, "data-testid": `ev-bulk-${s.id}-${c.id}`, class: "ev-cell" }, [h("option", { value: "" }, "Not seen"), ...[1, 2, 3, 4].map((n) => h("option", { value: String(n) }, String(n)))]),
                  ),
                ),
                h("td", {}, h("input", { type: "text", maxlength: 200, class: "ev-cell-note", "aria-label": `${s.name}: note`, "data-testid": `ev-bulk-note-${s.id}` })),
              ),
            ),
          ),
        ),
      ),
    );
  };
  top = topControls(ws, build);
  build(top.read().rubric);
  groupEl.addEventListener("change", () => {
    ws.sub.evidenceGroup = groupEl.value;
    build(top.read().rubric);
  });
  const save = () => {
    const { rubric, date, domain } = top.read();
    let state = ws.state;
    let saved = 0;
    let skipped = 0;
    const problems = [];
    for (const row of tableBox.querySelectorAll("tr[data-student]")) {
      const sid = row.dataset.student;
      const scores = Object.fromEntries(rubric.criteria.map((c) => [c.id, row.querySelector(`[data-testid="ev-bulk-${sid}-${c.id}"]`).value ? Number(row.querySelector(`[data-testid="ev-bulk-${sid}-${c.id}"]`).value) : null]));
      if (Object.values(scores).every((v) => v === null)) {
        skipped++;
        continue;
      }
      const r = addEvidence(state, sid, { date, domain, rubric: { id: rubric.id, scores }, note: row.querySelector(".ev-cell-note").value, cycleId: cycleFor(state, sid, date)?.id || null }, { today: ws.today });
      if (!r.ok) {
        problems.push(`${studentName(ws, sid)}: ${r.errors.join(" ")}`);
        continue;
      }
      state = r.state;
      saved++;
      for (const el of row.querySelectorAll("select")) el.value = "";
      row.querySelector(".ev-cell-note").value = "";
    }
    if (saved) commit(ws, state);
    status.textContent = `${saved} saved, ${skipped} skipped (nothing scored).${problems.length ? ` Not saved: ${problems.join(" ")}` : ""}`;
    status.dataset.state = problems.length ? "error" : "ok";
    ws.announce(status.textContent);
  };
  return h(
    "div",
    { class: "pi-form ev-form" },
    field("Group", groupEl, groupEl.id),
    top.node,
    tableBox,
    h("div", { class: "ev-actions" }, h("button", { type: "button", class: "btn btn-primary", "data-testid": "ev-bulk-save", on: { click: save } }, "Save all scored rows"), status),
  );
}

export function renderQuickAdd(ws) {
  const bulk = ws.sub.evidenceMode === "bulk";
  const mode = (id, label) =>
    h("button", { type: "button", class: `btn small${(id === "bulk") === bulk ? " is-on" : ""}`, "aria-pressed": String((id === "bulk") === bulk), "data-testid": `ev-mode-${id}`, on: { click: () => { ws.sub.evidenceMode = id; ws.rerender(); } } }, label);
  return h(
    "section",
    { "data-testid": "ev-section-quick", "aria-label": "Quick add" },
    h("div", { class: "pi-seg", role: "group", "aria-label": "Entry mode" }, mode("single", "One student"), mode("bulk", "Whole group")),
    bulk ? bulkMode(ws) : singleMode(ws),
  );
}
