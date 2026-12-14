// Overview "Today": the Studio's first screen. It leads with what to do, not with statistics: the action
// center, how complete the data is, review dates the teacher set, recent documents and what the data cannot
// support. Every action opens the student, evidence, plan or document it is about.
import { actionsFor, limitationsFor } from "./actions.js";
import { h } from "./dom.js";
import { classSummary } from "./interpret.js";
import { evidenceMode } from "./model-eligibility.js";
import { recordsOf } from "./records.js";
import { KEYS, read } from "./store.js";
import { DOMAINS } from "./rules.js";
import { emptyState, heading, kpi } from "./view-common.js";

const SHOWN = 8;
const when = (iso) => {
  // Date-only values are calendar dates. Parse at local noon so UTC midnight does not display as yesterday
  // for teachers west of UTC.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const d = new Date(dateOnly ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
};

function open(ws, a) {
  if (a.studentId) ws.selected = a.studentId;
  if (a.sub) ws.sub = { ...ws.sub, ...a.sub };
  ws.go(a.tab);
}

function actionList(ws, actions) {
  if (!actions.length)
    return h(
      "p",
      { class: "pi-note", role: "status", "data-testid": "no-actions" },
      "Nothing needs attention right now. Add classroom evidence as you collect it and this list will update.",
    );
  const all = ws.sub.showAllActions === true;
  const shown = all ? actions : actions.slice(0, SHOWN);
  return h(
    "div",
    {},
    h(
      "ol",
      { class: "pi-actions", "data-testid": "actions" },
      shown.map((a) =>
        h(
          "li",
          { class: "pi-action", "data-kind": a.kind },
          h("span", { class: "pi-action-kind" }, a.label),
          h("p", { class: "pi-action-text" }, a.text),
          h("p", { class: "pi-action-why fine" }, a.why),
          h(
            "button",
            { type: "button", class: "btn small", on: { click: () => open(ws, a) } },
            "Open",
          ),
        ),
      ),
    ),
    actions.length > SHOWN
      ? h(
          "button",
          {
            type: "button",
            class: "linkish",
            on: { click: () => ((ws.sub.showAllActions = !all), ws.rerender()) },
          },
          all ? "Show fewer" : `Show all ${actions.length}`,
        )
      : null,
  );
}

function completeness(ws) {
  const total = ws.students.length;
  const rows = ws.students.map((s) =>
    recordsOf(s)
      .filter((r) => r.assessmentType === "ACCESS" || r.assessmentType === "KINDERGARTEN_ACCESS")
      .at(-1),
  );
  const withResult = rows.filter(Boolean).length;
  const allDomains = rows.filter(
    (r) => r && DOMAINS.every((d) => r.domains[d].status === "reported"),
  ).length;
  const withEvidence = ws.students.filter((s) => (ws.state.evidence?.[s.id] || []).length).length;
  return h(
    "div",
    { class: "pi-kpis pi-ledger" },
    kpi("Students", String(total)),
    kpi("With an ACCESS result", `${withResult} of ${total}`),
    kpi("All four domains reported", `${allDomains} of ${withResult}`, "Of those with a result"),
    kpi("With classroom evidence", `${withEvidence} of ${total}`, "Kept apart from ACCESS scores"),
  );
}

const MODE_WORDS = {
  descriptive: ["Descriptive only", "one usable result: what the report says"],
  "comparable-growth": ["Comparable growth", "two or more results on the same scale"],
  "exploratory-scenario": ["Exploratory scenario", "a what-if you asked for"],
  "validated-forecast": ["Validated forecast", "a model passed testing for this series"],
};
/** How much each student's evidence can support, chosen automatically (never by the teacher). */
function strength(ws) {
  const counts = {};
  for (const st of ws.students) {
    const m = evidenceMode(st, { key: "Overall", forecast: ws.forecast(st, "Overall", ws.state.targets?.Overall ?? null) });
    if (m.hasData) counts[m.mode] = (counts[m.mode] || 0) + 1;
  }
  const rows = Object.entries(MODE_WORDS).filter(([k]) => counts[k]);
  return rows.length
    ? h("ul", { "data-testid": "evidence-strength" }, rows.map(([k, [label, why]]) => h("li", {}, `${counts[k]} student${counts[k] === 1 ? "" : "s"}: ${label} (${why})`)))
    : h("p", { class: "pi-note" }, "No results to describe yet.");
}

function languageProfile(ws) {
  const sum = classSummary(ws.students);
  const top = sum.groups[0];
  if (!top) return null;
  return h(
    "p",
    {},
    `${top.records.length} of ${sum.total} students are on the same report version (${top.type.replaceAll("_", " ").toLowerCase()} ${top.year}${top.grade == null ? "" : `, grade ${top.grade}`}). ${sum.groups.length > 1 ? `${sum.groups.length - 1} other version${sum.groups.length === 2 ? " is" : "s are"} kept separate because levels are not pooled across versions.` : ""} `,
    h(
      "button",
      { type: "button", class: "linkish", on: { click: () => ws.go("glance") } },
      "See the class at a glance",
    ),
  );
}

function upcoming(ws) {
  const today = ws.today.getTime();
  const horizon = today + 21 * 86_400_000;
  const items = [
    ...(ws.state.reminders || [])
      .filter((r) => !r.done && r.dueDate)
      .map((r) => ({ date: r.dueDate, text: r.text || "Review progress" })),
    ...Object.values(ws.state.cycles || {})
      .filter((c) => c.reviewDate && c.status !== "reviewed")
      .map((c) => ({ date: c.reviewDate, text: `Review: ${c.label}` })),
  ]
    .filter((i) => new Date(`${i.date}T12:00:00Z`).getTime() <= horizon)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);
  return items.length
    ? h(
        "ul",
        {},
        items.map((i) => h("li", {}, `${when(i.date)} · ${i.text}`)),
      )
    : h(
        "p",
        { class: "pi-note" },
        "No review dates in the next three weeks. Set them when you build a cycle plan.",
      );
}

function recentDocs() {
  const docs = read(KEYS.audit, [])
    .filter((e) => e.action === "doc-export")
    .slice(-5)
    .reverse();
  return docs.length
    ? h(
        "ul",
        {},
        docs.map((e) =>
          h("li", {}, `${when(e.at)} · ${e.template || "document"} (${e.format || "file"})`),
        ),
      )
    : h("p", { class: "pi-note" }, "No documents made yet.");
}

/** A question the teacher brings to the data, with the one-line promise of what the section answers. */
const questionHead = (id, q, promise) =>
  h("header", { class: "pi-q-head" }, h("h3", { class: "pi-h", id }, q), h("p", { class: "pi-q-promise" }, promise));

export function renderToday(ws) {
  if (!ws.students.length) return emptyState(ws);
  const actions = actionsFor({ students: ws.students, state: ws.state, today: ws.today });
  return h(
    "div",
    { class: "pi-stack pi-today", "data-view": "today" },
    h("h2", {}, "Today"),
    h(
      "div",
      { class: "pi-today-grid" },
      h(
        "section",
        { class: "pi-card pi-q pi-q-who", "aria-labelledby": "piQWho" },
        questionHead("piQWho", "Who needs what next?", "Ranked by what the data supports. Each item says why it is listed and opens the student, plan or record it is about."),
        actionList(ws, actions),
      ),
      h(
        "div",
        { class: "pi-today-rail" },
        h(
          "section",
          { class: "pi-card pi-q pi-q-growth", "aria-labelledby": "piQGrowth" },
          questionHead("piQGrowth", "Is growth on track?", "Growth can be described only where results are comparable. This is how much of the class can be read that way."),
          completeness(ws),
          languageProfile(ws),
          h("button", { type: "button", class: "btn small", on: { click: () => ws.go("growth") } }, "Open Growth"),
        ),
        h(
          "section",
          { class: "pi-card pi-q pi-q-sure pi-callout is-limits", "aria-labelledby": "piQSure", "data-testid": "limitations" },
          questionHead("piQSure", "How sure are we?", "What the data cannot support yet, stated plainly."),
          h(
            "ul",
            {},
            limitationsFor({ students: ws.students }).map((t) => h("li", {}, t)),
          ),
          strength(ws),
          h(
            "button",
            { type: "button", class: "linkish", on: { click: () => ws.go("methods") } },
            "Methods and sources",
          ),
        ),
      ),
    ),
    h(
      "div",
      { class: "pi-grid-2" },
      h("section", { class: "pi-card" }, heading(3, "Review dates you set"), upcoming(ws)),
      h(
        "section",
        { class: "pi-card" },
        heading(3, "Recent documents"),
        recentDocs(),
        h(
          "button",
          { type: "button", class: "btn small", on: { click: () => ws.go("documents") } },
          "Make a document",
        ),
      ),
    ),
  );
}
