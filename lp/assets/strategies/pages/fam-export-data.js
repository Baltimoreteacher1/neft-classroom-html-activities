// The export wizard's datasets. Each builder turns the local store into tables ({file, header, rows}); one table is
// one CSV file. Levels always carry their source column, so a practice estimate is never read as an official score.
import { DOMAINS, domainLevel, goalStatus, insightRows, overallLevel } from "../engine.js";
import { store } from "../ui.js";

export const DATASETS = [
  "roster",
  "goals",
  "groups",
  "saved",
  "plans",
  "forms",
  "modules",
  "insights",
];

const yn = (b) => (b ? "Y" : "N");
const lvl = (src) => (src && typeof src.value === "number" ? src.value.toFixed(1) : "");
const titleOf = (index, slug) => index.find((a) => a.slug === slug)?.title?.en || "";

function roster(section) {
  const header = ["class", "nickname", "grade", "band", "overall", "overall_source"];
  for (const d of DOMAINS) header.push(d.toLowerCase(), `${d.toLowerCase()}_source`);
  header.push(
    "score_year",
    "years_us",
    "years_esol",
    "interrupted",
    "home_language",
    "exit_date",
    "parent_refusal",
  );
  const rows = store.students(section).map((s) => {
    const p = s.profile || {};
    const o = overallLevel(s);
    const latest = [...(s.official || [])].sort((a, b) => a.year.localeCompare(b.year)).at(-1);
    const row = [s.section, s.alias, p.grade ?? "", s.band || "", lvl(o), o?.source || ""];
    for (const d of DOMAINS) {
      const l = domainLevel(s, d);
      row.push(lvl(l), l?.source || "");
    }
    row.push(
      latest?.year || "",
      p.yearsUs ?? "",
      p.yearsEsol ?? "",
      yn(p.interrupted),
      p.homeLanguage || "",
      p.exitDate || "",
      yn(p.refusal),
    );
    return row;
  });
  return [{ file: "roster", header, rows }];
}

function goals(section, today) {
  const students = new Map(store.students().map((s) => [s.id, s]));
  const header = [
    "class",
    "nickname",
    "domain",
    "goal",
    "success_criteria",
    "created",
    "due",
    "status",
    "evidence_date",
    "rating",
    "kind",
    "note",
  ];
  const rows = [];
  for (const g of store.state.goals) {
    const s = students.get(g.studentId);
    if (section && s?.section !== section) continue;
    const base = [
      s?.section || "",
      s?.alias || "",
      g.domain || "",
      g.text || "",
      g.criteria || "",
      g.created || "",
      g.due || "",
      goalStatus(g, today),
    ];
    const ev = [...(g.evidence || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (!ev.length) rows.push([...base, "", "", "", ""]);
    for (const e of ev)
      rows.push([...base, e.date || "", e.rating || "", e.kind || "", e.note || ""]);
  }
  return [{ file: "goals-evidence", header, rows }];
}

function groups(section) {
  const alias = new Map(store.students().map((s) => [s.id, s]));
  const header = ["class", "grouping", "saved", "group", "students"];
  const rows = [];
  for (const set of store.state.groups) {
    const members = (set.groups || []).flatMap((g) => g.studentIds || []);
    const setSection = set.section || alias.get(members[0])?.section || "";
    if (section && setSection !== section) continue;
    for (const g of set.groups || [])
      rows.push([
        setSection,
        set.name || set.title || set.id || "",
        set.created || set.date || set.updated || "",
        g.name || g.label || g.id || "",
        (g.studentIds || [])
          .map((id) => alias.get(id)?.alias || "")
          .filter(Boolean)
          .join("; "),
      ]);
  }
  return [{ file: "groups", header, rows }];
}

const saved = (_s, _t, index) => [
  {
    file: "saved-strategies",
    header: ["slug", "title"],
    rows: store.state.saved.map((slug) => [slug, titleOf(index, slug)]),
  },
];

function plans(_s, _t, index) {
  const planner = store.state.planner.map((p) => [
    p.date || "",
    p.slug || "",
    titleOf(index, p.slug),
    p.note || "",
  ]);
  const lessons = store.state.lessons.map((l) => {
    const steps = Array.isArray(l.steps) ? l.steps : [];
    return [
      l.title || l.name || l.id || "",
      l.date || l.created || l.updated || "",
      l.total ?? steps.reduce((n, s) => n + (Number(s.minutes) || 0), 0),
      steps
        .map(
          (s) =>
            `${s.phase || s.id || ""}: ${titleOf(index, s.strategy) || s.strategy || ""} (${s.minutes ?? ""} min)`,
        )
        .join(" | "),
    ];
  });
  return [
    { file: "week-planner", header: ["date", "strategy_slug", "strategy", "note"], rows: planner },
    { file: "lesson-plans", header: ["lesson", "date", "total_minutes", "steps"], rows: lessons },
  ];
}

function forms(_s, _t, _i, ref) {
  const byId = new Map((ref.forms || []).map((f) => [f.id, f]));
  const rows = [];
  for (const [formId, list] of Object.entries(store.state.forms || {})) {
    const f = byId.get(formId);
    const labels = new Map(
      (f?.sections || []).flatMap((s) => s.fields.map((x) => [x.id, x.label.en])),
    );
    for (const d of Array.isArray(list) ? list : [])
      for (const [k, v] of Object.entries(d.values || {})) {
        if (v === "" || v === false) continue;
        rows.push([
          formId,
          f?.title?.en || "",
          d.id || "",
          d.updated || "",
          k,
          labels.get(k) || "",
          v === true ? "Y" : v,
        ]);
      }
  }
  return [
    {
      file: "form-drafts",
      header: ["form_id", "form", "draft", "updated", "field_id", "field", "value"],
      rows,
    },
  ];
}

function modules(_s, _t, _i, ref) {
  const title = new Map((ref.modules || []).map((m) => [m.id, m.title.en]));
  const rows = Object.entries(store.state.modules || {}).map(([id, m]) => [
    id,
    title.get(id) || "",
    m.started || "",
    m.completed || "",
    m.quiz ? `${m.quiz.score}/${(m.quiz.answers || []).length}` : "",
    m.quiz?.date || "",
    Array.isArray(m.reflection) ? m.reflection.filter(Boolean).join(" | ") : m.reflection || "",
    m.task || "",
  ]);
  return [
    {
      file: "module-progress",
      header: [
        "module_id",
        "module",
        "started",
        "completed",
        "self_check",
        "self_check_date",
        "reflection",
        "classroom_task_plan",
      ],
      rows,
    },
  ];
}

function insights(_s, _t, index) {
  const rows = insightRows(store.state.events, index).map((r) => [
    r.slug,
    r.title.en,
    r.practiceLabel,
    r.domains.join("; "),
    r.view,
    r.save,
    r.print,
    r.plan,
  ]);
  return [
    {
      file: "usage-insights",
      header: ["slug", "strategy", "practice", "domains", "views", "saves", "prints", "planned"],
      rows,
    },
  ];
}

const BUILDERS = { roster, goals, groups, saved, plans, forms, modules, insights };
/** Datasets that can be limited to one class. */
export const BY_CLASS = new Set(["roster", "goals", "groups"]);

/** Tables for the chosen datasets. */
export function buildTables(ids, section, today, index, ref) {
  return ids.flatMap((id) =>
    BUILDERS[id](BY_CLASS.has(id) ? section : "", today, index, ref).map((tb) => ({
      ...tb,
      dataset: id,
    })),
  );
}

/** Tables as plain objects (header -> value), for the JSON export. */
export const tableObjects = (tb) =>
  tb.rows.map((r) => Object.fromEntries(tb.header.map((h, i) => [h, r[i]])));
