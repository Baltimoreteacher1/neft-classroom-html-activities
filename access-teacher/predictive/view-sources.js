// Data sources: bring in datasets beyond WIDA ACCESS (benchmarks, unit tests, attendance, grades, any CSV or
// Excel file), keep them side by side, link them to the roster, and evaluate them together. Everything is read and
// stored on this device (the Studio's own store); nothing is uploaded. Parsing, mapping and name keys are the
// Class data importer's (cd-import.js); the new pieces are ms-profile (suggest a mapping), ms-link (join to
// students), ms-analysis (cross-source maths) and ms-store (persistence).
import { MAX_FILE_BYTES, readTableFile, rowsFromText } from "./cd-import.js";
import { h, table } from "./dom.js";
import { AGGREGATES, allVariables, coverage } from "./ms-analysis.js";
import { acceptSuggested, linkSource, resolveEntry, rosterWithoutData } from "./ms-link.js";
import {
  confidenceWord,
  describeMapping,
  NUMERIC_ROLES,
  profileTable,
  ROLES,
  setRole,
} from "./ms-profile.js";
import {
  loadSources,
  MAX_COLUMNS,
  MAX_ROWS,
  MAX_SOURCES,
  newSource,
  reimport,
  resetSample,
  saveSources,
  SOURCE_TYPES,
} from "./ms-store.js";
import { audit, isSessionOnly } from "./store.js";
import { sectionHead, subnav } from "./view-common.js";
import { dropZone } from "./view-data.js";
import { renderCompare } from "./view-sources-compare.js";

const ui = {
  draft: null,
  review: null,
  edit: null,
  confirm: null,
  error: "",
  focus: null,
  paste: "",
};
const STATUS_WORD = {
  matched: "Linked",
  possible: "Possible match",
  ambiguous: "More than one match",
  conflict: "ID and name disagree",
  unmatched: "Not found",
  skipped: "Left out",
};
const TYPE_GUESS = [
  [/attend|absen|tardy/i, "Attendance"],
  [/quiz/i, "Quiz"],
  [/unit|test|exam|assess/i, "Unit test"],
  [/grade|gpa|report ?card/i, "Grades"],
  [/map|iready|i-ready|nwea|star|rit|benchmark|fastbridge|dibels|acadience|screener/i, "Benchmark"],
  [/lexile|reading[ _-]?level|f&p|running record/i, "Reading level"],
  [/behav|engage|referral|conduct/i, "Behavior or engagement"],
  [/mstar|mcap|practice/i, "Practice results"],
];
const guessType = (name) => TYPE_GUESS.find(([re]) => re.test(name))?.[1] || "Other";
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const pct = (x) => (x == null ? "—" : `${Math.round(x * 100)}%`);

/* ---------- library state and derived data ---------- */

const rosterOf = (ws) => ws.students.map((s) => ({ id: s.id, name: s.name, section: s.section }));
function library(ws) {
  if (ws._ms?.mode !== ws.mode)
    ws._ms = { mode: ws.mode, sources: loadSources(ws.mode, ws.students), memo: null };
  return ws._ms.sources;
}
function commit(ws, sources, say, focus = null) {
  const r = saveSources(ws.mode, sources);
  if (!r.ok) {
    ui.error = r.reason;
    ws.announce(r.reason);
    ws.rerender();
    return false;
  }
  ui.error = "";
  ws._ms.sources = sources;
  ws._ms.memo = null;
  ui.focus = focus;
  ws.announce(say);
  ws.rerender();
  return true;
}
/** Link results, variables and coverage for the current library, rebuilt only when the sources or roster change. */
export function contextFor(ws) {
  const sources = library(ws);
  const m = ws._ms.memo;
  if (m && m.sources === sources && m.students === ws.students) return m;
  const roster = rosterOf(ws);
  const linkedById = new Map(sources.map((s) => [s.id, linkSource(s, roster)]));
  const vars = allVariables({ sources, linkedById, students: ws.students });
  ws._ms.memo = {
    sources,
    students: ws.students,
    roster,
    linkedById,
    vars,
    cover: coverage({ roster, vars, sources }),
  };
  return ws._ms.memo;
}
const afterPaint = () => {
  if (!ui.focus) return;
  const id = ui.focus;
  ui.focus = null;
  setTimeout(() => document.getElementById(id)?.focus(), 0);
};

/* ---------- reading a file ---------- */

function startDraft(ws, rows, fileName, replaceId = null) {
  const kept = rows.slice(0, MAX_ROWS);
  const profile = profileTable(kept);
  const old = replaceId ? library(ws).find((s) => s.id === replaceId) : null;
  ui.draft = {
    rows: kept,
    truncated: rows.length > MAX_ROWS,
    profile,
    roles: old
      ? Object.fromEntries(profile.headers.map((c) => [c, old.roles[c] ?? profile.roles[c]]))
      : { ...profile.roles },
    agg: old?.agg,
    name: old?.name || fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
    type: old?.type || guessType(fileName),
    year: old?.year || "",
    fileName,
    replaceId,
  };
  ui.error = "";
  ui.focus = "msDraftName";
  ws.announce(`Read ${plural(kept.length, "row")} from ${fileName}. Check the suggested mapping.`);
  ws.rerender();
}
async function takeFile(ws, file, replaceId = null) {
  try {
    startDraft(ws, await readTableFile(file), file.name, replaceId);
  } catch (e) {
    ui.error = e.message;
    ws.announce(e.message);
    ws.rerender();
  }
}
function takePaste(ws) {
  const rows = rowsFromText(ui.paste);
  if (!rows.length) {
    ui.error = "No rows were found. Paste the column names on the first line, then the data.";
    ws.announce(ui.error);
    return ws.rerender();
  }
  ui.paste = "";
  startDraft(ws, rows, "pasted data.csv");
}

/* ---------- form pieces ---------- */

const field = (label, id, control, note = null) =>
  h(
    "div",
    { class: "ms-field" },
    h("label", { for: id }, label),
    control,
    note ? h("p", { class: "pi-note ms-field-note" }, note) : null,
  );
const select = (id, value, options, onChange, extra = {}) =>
  h(
    "select",
    { id, ...extra, on: { change: (e) => onChange(e.target.value) } },
    options.map(([v, label]) => h("option", { value: v, selected: v === value }, label)),
  );

function detailsFields(state, idPrefix) {
  return h(
    "div",
    { class: "ms-fields" },
    field(
      "Name this source",
      `${idPrefix}Name`,
      h("input", {
        id: `${idPrefix}Name`,
        type: "text",
        maxlength: "80",
        value: state.name,
        autocomplete: "off",
        on: { input: (e) => (state.name = e.target.value) },
      }),
    ),
    field(
      "Type",
      `${idPrefix}Type`,
      select(
        `${idPrefix}Type`,
        state.type,
        SOURCE_TYPES.map((t) => [t, t]),
        (v) => (state.type = v),
      ),
    ),
    field(
      "School year",
      `${idPrefix}Year`,
      h("input", {
        id: `${idPrefix}Year`,
        type: "text",
        maxlength: "12",
        placeholder: "2023-24",
        value: state.year,
        autocomplete: "off",
        on: { input: (e) => (state.year = e.target.value) },
      }),
      "Optional. A label only.",
    ),
  );
}

/** Column -> role table with the reason for each suggestion. Changing a role redraws the page and keeps focus. */
function mappingEditor(ws, state, profile, prefix) {
  const rows = profile.columns.map((c, i) => {
    const id = `${prefix}Role${i}`;
    return [
      c.name,
      h("span", { class: "ms-sample" }, c.sample.length ? c.sample.join(" · ") : "(empty)"),
      select(
        id,
        state.roles[c.name] || "ignore",
        Object.entries(ROLES),
        (v) => {
          state.roles = setRole(state.roles, c.name, v);
          ui.focus = id;
          ws.rerender();
        },
        { "aria-label": `Role of column ${c.name}` },
      ),
      h(
        "span",
        {},
        `${confidenceWord(profile.confidence[c.name] ?? 0.5)} confidence. ${profile.why[c.name] || ""}`,
      ),
    ];
  });
  return table(
    "Columns in this file and what each one is",
    ["Column", "First values", "What it is", "Why"],
    rows,
    { className: "pi-table ms-map" },
  );
}

function previewTable(rows, headers) {
  const cols = headers.slice(0, 8);
  return table(
    `First ${Math.min(5, rows.length)} rows${headers.length > 8 ? ` (first 8 of ${headers.length} columns)` : ""}`,
    cols,
    rows.slice(0, 5).map((r) => cols.map((c) => String(r[c] ?? "").slice(0, 40))),
    { className: "pi-table ms-preview" },
  );
}

function linkLine(summary) {
  const bits = [
    `${summary.matched} of ${plural(summary.people, "person", "people")} in the file linked to your roster (${pct(summary.rate)}).`,
  ];
  if (summary.needsReview)
    bits.push(`${summary.needsReview} need${summary.needsReview === 1 ? "s" : ""} your review.`);
  if (summary.unmatched) bits.push(`${summary.unmatched} not found.`);
  if (summary.unidentifiedRows)
    bits.push(`${plural(summary.unidentifiedRows, "row")} had no ID or name.`);
  return bits.join(" ");
}

/** The form shared by a new file (draft) and by editing a saved source. */
function sourceForm(ws, st, { heading, headingId, saveLabel, onSave, onCancel, prefix }) {
  const profile = st.profile;
  const roster = rosterOf(ws);
  const roles = st.roles;
  const hasWho = Object.values(roles).some((r) => ["id", "name", "first"].includes(r));
  const hasScore = Object.values(roles).some((r) => NUMERIC_ROLES.includes(r));
  const summary = linkSource({ rows: st.rows, roles, links: st.links || {} }, roster).summary;
  const repeated = profile.repeats > 0 || Object.values(roles).includes("date");
  const problems = [
    !hasWho && "Choose a student ID or name column.",
    !hasScore && "Choose at least one score, percent or level column.",
  ].filter(Boolean);
  return h(
    "section",
    { class: "pi-card ms-form", "aria-labelledby": headingId },
    h("h3", { id: headingId }, heading),
    st.truncated
      ? h("p", { class: "pi-note", role: "note" }, `Only the first ${MAX_ROWS} rows are kept.`)
      : null,
    profile.headers.length > MAX_COLUMNS
      ? h(
          "p",
          { class: "pi-note", role: "note" },
          `Only the first ${MAX_COLUMNS} columns are kept.`,
        )
      : null,
    previewTable(st.rows, profile.headers),
    detailsFields(st, prefix),
    h(
      "div",
      { class: "ms-suggest", "data-ms-suggestion": "" },
      h("h4", {}, "What I found"),
      h(
        "ul",
        {},
        describeMapping(profile, roles).map((t) => h("li", {}, t)),
      ),
      profile.notes.length
        ? h(
            "ul",
            { class: "ms-warn", "aria-label": "Things to check" },
            profile.notes.map((n) => h("li", {}, n)),
          )
        : null,
      hasWho ? h("p", { class: "ms-link-line", "data-ms-linkline": "" }, linkLine(summary)) : null,
    ),
    repeated
      ? field(
          "When a student has several rows",
          `${prefix}Agg`,
          select(
            `${prefix}Agg`,
            st.agg || (Object.values(roles).includes("date") ? "latest" : "mean"),
            Object.entries(AGGREGATES),
            (v) => (st.agg = v),
          ),
          "Dated scores also get a change-over-time column.",
        )
      : null,
    h(
      "details",
      { class: "pi-more ms-change", open: problems.length > 0 },
      h("summary", {}, "Change the mapping"),
      mappingEditor(ws, st, profile, prefix),
    ),
    problems.length ? h("p", { class: "pi-error", role: "alert" }, problems.join(" ")) : null,
    h(
      "div",
      { class: "ms-actions" },
      h(
        "button",
        {
          type: "button",
          class: "btn btn-primary",
          "data-ms-save": "",
          disabled: problems.length > 0,
          on: { click: onSave },
        },
        saveLabel,
      ),
      h("button", { type: "button", class: "btn", on: { click: onCancel } }, "Cancel"),
    ),
  );
}

/* ---------- add / edit / remove ---------- */

function saveDraft(ws) {
  const d = ui.draft;
  const sources = library(ws);
  const base = {
    name: d.name.trim() || d.fileName,
    type: d.type,
    year: d.year.trim(),
    fileName: d.fileName,
    rows: d.rows,
    roles: d.roles,
    agg: d.agg,
  };
  if (d.replaceId) {
    const old = sources.find((s) => s.id === d.replaceId);
    const fresh = {
      ...reimport(old, d.rows, d.fileName),
      ...base,
      id: old.id,
      links: old.links,
      sample: false,
    };
    ui.draft = null;
    audit("sources-reimport", { rows: d.rows.length });
    return commit(
      ws,
      sources.map((s) => (s.id === old.id ? fresh : s)),
      `${fresh.name} updated.`,
      `msCard-${fresh.id}`,
    );
  }
  if (sources.length >= MAX_SOURCES) {
    ui.error = `The library holds up to ${MAX_SOURCES} sources. Remove one first.`;
    return ws.rerender();
  }
  const s = newSource(base);
  ui.draft = null;
  audit("sources-add", { rows: d.rows.length, type: d.type });
  return commit(
    ws,
    [...sources, s],
    `${s.name} added. ${linkLine(linkSource(s, rosterOf(ws)).summary)}`,
    `msCard-${s.id}`,
  );
}
function removeSource(ws, id) {
  ui.confirm = null;
  if (ui.review === id) ui.review = null;
  audit("sources-remove", {});
  commit(
    ws,
    library(ws).filter((s) => s.id !== id),
    "Source removed.",
    "msAdd",
  );
}

/* ---------- match review ---------- */

function studentOptions(ws, entry) {
  const names = new Map();
  for (const st of ws.students) names.set(st.name, (names.get(st.name) || 0) + 1);
  const label = (st) => (names.get(st.name) > 1 ? `${st.name} (${st.section || st.id})` : st.name);
  const sugg = new Set(entry.candidates.map((c) => c.studentId));
  const opt = (st) => h("option", { value: st.id }, label(st));
  return [
    h(
      "option",
      { value: "" },
      entry.status === "matched" && entry.via !== "teacher"
        ? "Keep the automatic match"
        : "Not linked yet",
    ),
    entry.candidates.length
      ? h("optgroup", { label: "Suggested" }, ws.students.filter((st) => sugg.has(st.id)).map(opt))
      : null,
    h("optgroup", { label: "All students" }, ws.students.filter((st) => !sugg.has(st.id)).map(opt)),
    h("option", { value: "skip" }, "Leave this person out"),
  ];
}
function entryRow(ws, source, e) {
  const id = `msLink-${source.id}-${e.key.replace(/\W+/g, "_")}`;
  const current = source.links[e.key] || "";
  const sel = h(
    "select",
    {
      id,
      "aria-label": `Link ${e.label} to a student`,
      on: {
        change: (ev) => {
          const links = resolveEntry(source.links, e.key, ev.target.value || null);
          commit(
            ws,
            library(ws).map((s) => (s.id === source.id ? { ...s, links } : s)),
            `Link for ${e.label} ${ev.target.value ? "saved" : "cleared"}.`,
            id,
          );
        },
      },
    },
    studentOptions(ws, e),
  );
  sel.value = current;
  const who = e.studentId ? ws.students.find((st) => st.id === e.studentId)?.name : "";
  return [
    h(
      "span",
      {},
      e.label || "(no name)",
      h(
        "small",
        { class: "ms-sub" },
        ` ${plural(e.rows.length, "row")}${e.id && e.name ? ` · ID ${e.id}` : ""}`,
      ),
    ),
    h("span", { class: `pi-chip ms-status is-${e.status}` }, STATUS_WORD[e.status]),
    `${e.note}${who ? ` Linked to ${who}.` : ""}`,
    sel,
  ];
}
function reviewPanel(ws, source, linked) {
  const todo = linked.entries.filter((e) =>
    ["possible", "ambiguous", "conflict", "unmatched"].includes(e.status),
  );
  const done = linked.entries.filter((e) => !todo.includes(e));
  const sugg = acceptSuggested(source.links, linked.entries);
  const none = rosterWithoutData(linked, ws.students);
  const head = ["Person in the file", "Status", "What I found", "Link to"];
  return h(
    "section",
    {
      class: "pi-card ms-review",
      id: `msReview-${source.id}`,
      "aria-labelledby": `msReviewH-${source.id}`,
    },
    h("h3", { id: `msReviewH-${source.id}`, tabindex: "-1" }, `Match review: ${source.name}`),
    h(
      "p",
      { class: "ms-link-line" },
      linkLine(linked.summary),
      " Nothing is linked until it is exact or you confirm it.",
    ),
    sugg.count
      ? h(
          "button",
          {
            type: "button",
            class: "btn",
            on: {
              click: () =>
                commit(
                  ws,
                  library(ws).map((s) => (s.id === source.id ? { ...s, links: sugg.links } : s)),
                  `${plural(sugg.count, "suggested match", "suggested matches")} accepted.`,
                  `msReviewH-${source.id}`,
                ),
            },
          },
          `Accept ${plural(sugg.count, "suggestion")} with one candidate`,
        )
      : null,
    todo.length
      ? table(
          `People who need a decision in ${source.name}`,
          head,
          todo.map((e) => entryRow(ws, source, e)),
          { className: "pi-table ms-entries" },
        )
      : h(
          "p",
          { class: "pi-note", role: "status" },
          "Every person in this file is linked or left out.",
        ),
    done.length
      ? h(
          "details",
          { class: "pi-more" },
          h("summary", {}, `Show the ${done.length} linked or skipped`),
          table(
            `Linked or skipped people in ${source.name}`,
            head,
            done.map((e) => entryRow(ws, source, e)),
            { className: "pi-table ms-entries" },
          ),
        )
      : null,
    none.length
      ? h(
          "p",
          { class: "pi-note" },
          `On your roster but not in this file: ${none
            .slice(0, 12)
            .map((s) => s.name)
            .join(", ")}${none.length > 12 ? ` and ${none.length - 12} more` : ""}.`,
        )
      : null,
    h(
      "button",
      {
        type: "button",
        class: "btn",
        on: {
          click: () => ((ui.review = null), (ui.focus = `msCard-${source.id}`), ws.rerender()),
        },
      },
      "Close review",
    ),
  );
}

/* ---------- source cards ---------- */

function card(ws, source, linked) {
  const roles = Object.entries(source.roles);
  const cols = roles.filter(([, r]) => NUMERIC_ROLES.includes(r)).map(([c]) => c);
  const sm = linked.summary;
  const reimportId = `msRe-${source.id}`;
  const file = h("input", {
    type: "file",
    id: reimportId,
    class: "pi-drop-input",
    accept: ".csv,.tsv,.txt,.xlsx",
    on: { change: (e) => e.target.files[0] && takeFile(ws, e.target.files[0], source.id) },
  });
  const confirming = ui.confirm === source.id;
  return h(
    "li",
    {
      class: "pi-card ms-card",
      id: `msCard-${source.id}`,
      tabindex: "-1",
      "data-ms-card": source.id,
    },
    h("h3", {}, source.name),
    h(
      "p",
      { class: "ms-tags" },
      h("span", { class: "pi-chip" }, source.type),
      source.year ? h("span", { class: "pi-chip" }, source.year) : null,
      source.sample ? h("span", { class: "pi-chip is-experimental" }, "Sample, fictional") : null,
    ),
    h(
      "p",
      {},
      `${plural(source.rows.length, "row")} · ${plural(sm.people, "person", "people")} · ${sm.matched} linked (${pct(sm.rate)})${sm.needsReview ? ` · ${sm.needsReview} to review` : ""}`,
    ),
    h(
      "p",
      { class: "pi-note" },
      cols.length ? `Scores: ${cols.join(", ")}` : "No score columns chosen.",
      source.fileName ? ` · from ${source.fileName}` : "",
    ),
    h(
      "div",
      { class: "ms-actions" },
      h(
        "button",
        {
          type: "button",
          class: "btn small",
          "aria-expanded": String(ui.review === source.id),
          on: {
            click: () => (
              (ui.review = ui.review === source.id ? null : source.id),
              (ui.edit = null),
              (ui.focus = ui.review ? `msReviewH-${source.id}` : `msCard-${source.id}`),
              ws.rerender()
            ),
          },
        },
        sm.needsReview ? `Review matches (${sm.needsReview})` : "Review matches",
      ),
      h(
        "button",
        {
          type: "button",
          class: "btn small",
          on: {
            click: () => (
              (ui.edit = {
                id: source.id,
                name: source.name,
                type: source.type,
                year: source.year,
                roles: { ...source.roles },
                agg: source.agg,
                rows: source.rows,
                profile: profileTable(source.rows),
                links: source.links,
              }),
              (ui.review = null),
              (ui.focus = "msEditName"),
              ws.rerender()
            ),
          },
        },
        "Edit name and columns",
      ),
      h("label", { class: "btn small", for: reimportId }, "Re-import file"),
      file,
      confirming
        ? h(
            "button",
            {
              type: "button",
              class: "btn small ms-danger",
              on: { click: () => removeSource(ws, source.id) },
            },
            `Confirm: remove ${source.name}`,
          )
        : h(
            "button",
            {
              type: "button",
              class: "btn small",
              on: {
                click: () => (
                  (ui.confirm = source.id),
                  (ui.focus = `msCard-${source.id}`),
                  ws.rerender()
                ),
              },
            },
            "Remove",
          ),
      confirming
        ? h(
            "button",
            {
              type: "button",
              class: "btn small",
              on: { click: () => ((ui.confirm = null), ws.rerender()) },
            },
            "Keep it",
          )
        : null,
    ),
  );
}

/* ---------- views ---------- */

function addPanel(ws) {
  const taking = (f) => takeFile(ws, f);
  const zone = dropZone(ws, {
    id: "msAdd",
    title: "Drop a data file here",
    onFile: taking,
    accept: ".csv,.tsv,.txt,.xlsx",
    sub: `CSV, TSV or Excel (.xlsx), up to ${MAX_FILE_BYTES / 1_000_000} MB. Read on this device; nothing is uploaded.`,
  });
  const area = h("textarea", {
    id: "msPaste",
    rows: "4",
    placeholder: "Student, Score\nAmara, 82",
    on: { input: (e) => (ui.paste = e.target.value) },
  });
  area.value = ui.paste;
  return h(
    "section",
    { class: "pi-card ms-add", "aria-labelledby": "msAddH" },
    h("h3", { id: "msAddH" }, "Add a source"),
    h(
      "p",
      {},
      "Any file with one row per student, or one row per score. Examples: MAP or i-Ready exports, unit tests, attendance, grades, reading levels, behavior logs.",
    ),
    zone,
    h(
      "details",
      { class: "pi-more" },
      h("summary", {}, "Paste cells from a spreadsheet instead"),
      h("label", { for: "msPaste" }, "Paste with the column names on the first line"),
      area,
      h(
        "button",
        { type: "button", class: "btn", on: { click: () => takePaste(ws) } },
        "Read the pasted cells",
      ),
    ),
    ws.mode === "demo"
      ? h(
          "p",
          { class: "pi-note" },
          "The sample class comes with three fictional sources so you can explore. ",
          h(
            "button",
            {
              type: "button",
              class: "linkish",
              on: {
                click: () => (
                  resetSample(),
                  (ws._ms = null),
                  (ui.focus = "msAdd"),
                  ws.announce("Sample sources restored."),
                  ws.rerender()
                ),
              },
            },
            "Restore the sample sources",
          ),
        )
      : null,
  );
}

function libraryView(ws, ctx) {
  const { sources, linkedById } = ctx;
  const editing = ui.edit && sources.find((s) => s.id === ui.edit.id);
  const reviewing = ui.review && sources.find((s) => s.id === ui.review);
  return h(
    "div",
    { class: "pi-stack" },
    addPanel(ws),
    ui.draft
      ? sourceForm(ws, ui.draft, {
          heading: `Check ${ui.draft.fileName}${ui.draft.replaceId ? " (re-import)" : ""}`,
          headingId: "msDraftH",
          prefix: "msDraft",
          saveLabel: ui.draft.replaceId
            ? "Use this mapping and update the source"
            : "Use this mapping and add the source",
          onSave: () => saveDraft(ws),
          onCancel: () => ((ui.draft = null), (ui.focus = "msAdd"), ws.rerender()),
        })
      : null,
    editing
      ? sourceForm(ws, ui.edit, {
          heading: `Edit ${editing.name}`,
          headingId: "msEditH",
          prefix: "msEdit",
          saveLabel: "Save changes",
          onCancel: () => ((ui.edit = null), (ui.focus = `msCard-${editing.id}`), ws.rerender()),
          onSave: () => {
            const e = ui.edit;
            ui.edit = null;
            commit(
              ws,
              sources.map((s) =>
                s.id === e.id
                  ? {
                      ...s,
                      name: e.name.trim() || s.name,
                      type: e.type,
                      year: e.year.trim(),
                      roles: e.roles,
                      agg: e.agg,
                    }
                  : s,
              ),
              "Source saved.",
              `msCard-${e.id}`,
            );
          },
        })
      : null,
    h(
      "h3",
      { class: "ms-list-h", id: "msListH" },
      `Your sources (${sources.length} of ${MAX_SOURCES})`,
    ),
    sources.length
      ? h(
          "ul",
          { class: "ms-cards", "aria-labelledby": "msListH" },
          sources.map((s) => card(ws, s, linkedById.get(s.id))),
        )
      : h(
          "p",
          { class: "pi-empty", role: "status" },
          ws.mode === "demo"
            ? "No sources. Use Restore the sample sources above, or add a file."
            : "No sources yet. Add a file above. WIDA ACCESS results are always included in comparisons.",
        ),
    reviewing ? reviewPanel(ws, reviewing, linkedById.get(reviewing.id)) : null,
  );
}

function coverageView(ws, ctx) {
  const c = ctx.cover;
  if (!ctx.sources.length)
    return h(
      "p",
      { class: "pi-empty", role: "status" },
      "Add a source to see which students have which data.",
    );
  const rows = c.rows.map((r) => [
    r.name,
    ...r.cells.map((x) =>
      x.present ? `${x.present} of ${plural(x.possible, "score")}` : "No data",
    ),
  ]);
  return h(
    "div",
    { class: "pi-stack" },
    h(
      "div",
      { class: "pi-kpis ms-kpis" },
      h(
        "div",
        { class: "pi-kpi" },
        h("span", { class: "pi-kpi-label" }, "Students in every source"),
        h("strong", { class: "pi-kpi-value" }, `${c.inAll} of ${c.total}`),
        h("span", { class: "pi-kpi-note" }, pct(c.inAllShare)),
      ),
      c.bySource.map((b) =>
        h(
          "div",
          { class: "pi-kpi" },
          h("span", { class: "pi-kpi-label" }, b.name),
          h("strong", { class: "pi-kpi-value" }, `${b.students} of ${c.total}`),
          h("span", { class: "pi-kpi-note" }, pct(b.share)),
        ),
      ),
    ),
    h(
      "p",
      { class: "pi-note" },
      "A student with no data in a source is left out of comparisons that use it. Nothing is filled in. Words, not colors, carry the meaning here.",
    ),
    table(
      "Which students have data in which source",
      ["Student", ...c.groups.map((g) => g.name)],
      rows,
      { className: "pi-table ms-coverage" },
    ),
  );
}

export function renderSources(ws) {
  const ctx = contextFor(ws);
  const cur = ["library", "coverage", "compare"].includes(ws.sub.sources)
    ? ws.sub.sources
    : "library";
  const body =
    cur === "coverage"
      ? coverageView(ws, ctx)
      : cur === "compare"
        ? renderCompare(ws, ctx)
        : libraryView(ws, ctx);
  afterPaint();
  return h(
    "div",
    { class: "pi-stack ms-view", "data-sources-view": "" },
    sectionHead(
      "Data sources",
      "Bring in MAP, i-Ready, unit tests, attendance, grades or any CSV or Excel file, link it to your students, and compare it with WIDA ACCESS.",
      h(
        "button",
        { type: "button", class: "btn small", on: { click: () => ws.go("data") } },
        "ACCESS score import",
      ),
    ),
    h(
      "p",
      { class: "pi-note ms-privacy", role: "note" },
      `Files are read in this browser and kept on this device only. Student data never leaves it. ${isSessionOnly() ? "Session-only mode is on, so sources disappear when you close this tab." : "Backup, restore and Delete everything in Data and privacy include these sources."}`,
    ),
    subnav(
      ws,
      "sources",
      [
        ["library", "Sources"],
        ["coverage", "Coverage"],
        ["compare", "Compare sources"],
      ],
      cur,
    ),
    ui.error ? h("p", { class: "pi-error", role: "alert" }, ui.error) : null,
    body,
  );
}
