// Live Class Snapshot & Auto-Grouper: page wiring. Results stay in this browser (localStorage); nothing is sent.
import { registerKeys } from "/assets/tt-kit/backup.js";
import { activeClass, onRoster } from "/assets/tt-kit/roster.js";
import {
  applyMoves,
  applyScores,
  autoGroups,
  averagePct,
  buildGroups,
  compareSnapshots,
  groupNames,
  newId,
  normalizeCuts,
  normalizeStore,
  PRESETS,
  parseScoreLines,
  pctOf,
  previousSnapshot,
  rostersText,
  rowsFromRoster,
  STORE_KEY,
  snapshotCsvRows,
  TIER_NAMES,
  toCsv,
} from "./snapshot-model.js";
import { chip, compareHtml, entryTableHtml, esc, groupHtml, snapsHtml } from "./snapshot-view.js";

const $ = (id) => document.getElementById(id);
const EXAMPLE = [
  ["Amina", 2, "Arabic", 1],
  ["Bruno", 4, "Portuguese", 4],
  ["Chen", 3, "Mandarin", 3],
  ["Dalia", 1, "Spanish", 2],
  ["Emre", 5, "Turkish", 4],
  ["Farah", 2, "Arabic", 1],
  ["Gabriel", 3, "Spanish", 3],
  ["Hana", 4, "Vietnamese", 4],
  ["Ivan", 2, "Russian", 2],
  ["Jun", 3, "Korean", 3],
];

function load() {
  try {
    return normalizeStore(JSON.parse(localStorage.getItem(STORE_KEY) || "null"));
  } catch {
    return normalizeStore(null);
  }
}
let store = load();
let kit = null;
let openCompare = null;
registerKeys("nt-live-snapshot");

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    $("actionMsg").textContent =
      "This browser is blocking storage. Copy or download before you leave.";
  }
}
const d = () => store.draft;
const say = (id, msg) => {
  $(id).textContent = msg;
};

// ── Derived state ──────────────────────────────────────────────────────────
function derive(draft = d()) {
  const auto = autoGroups(draft);
  const assign = applyMoves(auto.assign, draft.moves, auto.count);
  const groups = buildGroups({ ...draft, assign, count: auto.count });
  return {
    assign,
    groups,
    count: auto.count,
    names: groupNames(draft.groupMode, auto.count),
    scored: auto.scored,
  };
}
const snapshotOf = (draft = d()) => ({ ...draft, id: "draft", savedAt: Number.MAX_SAFE_INTEGER });

// ── Rendering ──────────────────────────────────────────────────────────────
function renderControls() {
  const draft = d();
  const score = draft.mode === "score";
  $("title").value = draft.title;
  $("date").value = draft.date;
  $("max").value = draft.max;
  $("maxWrap").hidden = !score;
  $("modeChips").innerHTML =
    chip('data-mode="level"', "Tap mastery levels", !score) +
    chip('data-mode="score"', "Enter scores", score);
  $("presets").innerHTML = PRESETS.map((p) =>
    chip(`data-preset="${esc(p)}"`, p, draft.title === p),
  ).join("");
  const mixed = draft.groupMode === "mixed";
  $("groupModeChips").innerHTML =
    chip('data-gmode="level"', "Support / On-level / Extension", !mixed) +
    chip('data-gmode="mixed"', "Mixed groups, balanced by WIDA level", mixed);
  $("sizeWrap").hidden = !mixed;
  $("cutsWrap").hidden = mixed;
  $("size").value = draft.size;
  [$("cut1").value, $("cut2").value] = draft.cuts;
}

function renderEntry() {
  const draft = d();
  const focused = document.activeElement?.closest?.("[data-row]");
  $("entryEmpty").hidden = draft.rows.length > 0;
  $("entry").hidden = !draft.rows.length;
  $("entry").innerHTML = draft.rows.length ? entryTableHtml(draft) : "";
  if (focused) {
    const again = $("entry").querySelector(
      `[data-row="${CSS.escape(focused.dataset.row)}"] ${focused.tagName === "INPUT" ? "input" : `[data-level="${focused.dataset.level}"]`}`,
    );
    again?.focus();
  }
  $("useClass").disabled = !kit?.students.length;
  $("classNote").textContent = kit?.students.length
    ? `${kit.name}: ${kit.students.length} students.`
    : "No class saved yet. Open Class & tools (bottom right) to add one.";
}

function renderGroups() {
  const draft = d();
  const { assign, groups, count, names, scored } = derive();
  const avg = averagePct(draft.rows, draft.mode, draft.max);
  const label = draft.title || "Quick check";
  $("printHead").textContent = `${label} · ${draft.date}`;
  $("summary").textContent = scored.length
    ? `${scored.length} of ${draft.rows.length} students entered. Class average ${avg}%.`
    : "Enter results above and the groups appear here.";
  $("groups").innerHTML = scored.length
    ? groups.map((g, i) => groupHtml({ g, i, count, names, draft })).join("")
    : "";
  const missing = draft.rows.filter((r) => !(r.id in assign));
  $("unscored").textContent =
    scored.length && missing.length
      ? `Not entered yet: ${missing.map((r) => r.name).join(", ")}.`
      : "";
  const prev = scored.length ? previousSnapshot(store.snaps, snapshotOf()) : null;
  $("compare").innerHTML = prev ? compareHtml(compareSnapshots(prev, draft), prev, TIER_NAMES) : "";
  for (const id of ["copyBtn", "printBtn", "csvBtn", "saveBtn"]) $(id).disabled = !scored.length;
  $("regroup").disabled = !draft.rows.length;
}

function renderSnaps() {
  $("snaps").innerHTML = snapsHtml(store.snaps, openCompare, (s) => {
    const p = previousSnapshot(store.snaps, s);
    return p
      ? compareHtml(compareSnapshots(p, s), p, TIER_NAMES)
      : '<p class="tt-note">No earlier snapshot to compare with.</p>';
  });
}

function render() {
  renderControls();
  renderEntry();
  renderGroups();
  renderSnaps();
}

// ── Editing ────────────────────────────────────────────────────────────────
function edit(fn, { entry = false } = {}) {
  fn(d());
  save();
  if (entry) renderEntry();
  renderGroups();
}

function setRows(rows) {
  d().rows = rows;
  d().moves = {};
  save();
  render();
}

function addStudent(name) {
  const clean = name.trim();
  if (!clean) return;
  edit(
    (x) =>
      x.rows.push({ id: newId(x.rows), name: clean, wida: 0, lang: "", score: null, level: null }),
    { entry: true },
  );
  $("addName").value = "";
  $("addName").focus();
}

function clearResults() {
  const has = d().rows.some((r) => pctOf(r, d().mode, d().max) != null);
  if (
    has &&
    !window.confirm("Clear every result? The class list stays. Saved snapshots are not touched.")
  )
    return;
  edit(
    (x) => {
      for (const r of x.rows) Object.assign(r, { score: null, level: null });
      x.moves = {};
    },
    { entry: true },
  );
}

function pasteResults() {
  const { entries, bad } = parseScoreLines(
    $("pasteBox").value,
    d().mode === "score" ? d().max : 100,
  );
  if (!entries.length) {
    say(
      "pasteMsg",
      bad.length
        ? `No usable lines. Each line needs a number (up to ${d().max}).`
        : "Paste at least one line.",
    );
    return;
  }
  const result = applyScores(d().rows, entries);
  d().mode = "score";
  setRows(result.rows);
  say(
    "pasteMsg",
    `${entries.length} results used${result.added ? `, ${result.added} students added` : ""}${bad.length ? `. Skipped: ${bad.join(" | ")}` : ""}.`,
  );
}

function move(id, dir) {
  const { assign, count } = derive();
  const to = assign[id] + dir;
  if (to < 0 || to >= count) return;
  edit((x) => {
    x.moves[id] = to;
  });
}

// ── Output ─────────────────────────────────────────────────────────────────
function flash(msg) {
  say("actionMsg", msg);
  window.ttKit?.toast?.(msg);
}

async function copyGroups() {
  const draft = d();
  const { groups, names } = derive();
  const text = rostersText({
    title: draft.title,
    date: draft.date,
    names,
    groups,
    notes: draft.notes,
  });
  try {
    await navigator.clipboard.writeText(text);
    flash("Groups copied.");
  } catch {
    const box = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(box);
    box.select();
    const ok = document.execCommand?.("copy");
    box.remove();
    flash(
      ok ? "Groups copied." : "Your browser blocked copying. Use Download CSV or Print instead.",
    );
  }
}

function download() {
  const draft = d();
  const { assign, names } = derive();
  const rows = snapshotCsvRows({ ...draft, title: draft.title || "Quick check" }, assign, names);
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(new Blob([`﻿${toCsv(rows)}`], { type: "text/csv;charset=utf-8" })),
    download: `snapshot-${draft.date}.csv`,
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function saveSnapshot() {
  const draft = structuredClone(d());
  draft.title ||= "Quick check";
  const same = store.snaps.find(
    (s) => s.date === draft.date && s.title.toLowerCase() === draft.title.toLowerCase(),
  );
  const snap = { ...draft, id: same?.id || `s${Date.now().toString(36)}`, savedAt: Date.now() };
  store.snaps = [...store.snaps.filter((s) => s.id !== snap.id), snap];
  d().title = draft.title;
  save();
  render();
  flash(same ? "Snapshot updated." : "Snapshot saved.");
}

function openSnapshot(id) {
  const s = store.snaps.find((x) => x.id === id);
  if (!s) return;
  if (
    d().rows.length &&
    !window.confirm(
      "Replace the current check with this snapshot? Save the current one first if you want to keep it.",
    )
  )
    return;
  const { id: _id, savedAt: _t, ...draft } = structuredClone(s);
  store.draft = draft;
  save();
  render();
}

function deleteSnapshot(id) {
  const s = store.snaps.find((x) => x.id === id);
  if (!s || !window.confirm(`Delete the snapshot "${s.title}" from ${s.date}?`)) return;
  store.snaps = store.snaps.filter((x) => x.id !== id);
  save();
  renderGroups();
  renderSnaps();
}

// ── Events ─────────────────────────────────────────────────────────────────
const on = (id, ev, fn) => $(id).addEventListener(ev, fn);

on("title", "input", (e) => edit((x) => (x.title = e.target.value)));
on("date", "change", (e) => e.target.value && edit((x) => (x.date = e.target.value)));
on(
  "max",
  "input",
  (e) =>
    Number(e.target.value) > 0 && edit((x) => (x.max = Number(e.target.value)), { entry: true }),
);
on("size", "input", (e) =>
  edit((x) => (x.size = Math.max(2, Math.min(12, Number(e.target.value) || 4)))),
);
for (const id of ["cut1", "cut2"]) {
  on(id, "change", () => {
    edit((x) => (x.cuts = normalizeCuts([$("cut1").value, $("cut2").value])));
    renderControls();
  });
}
on("useClass", "click", () => {
  if (!kit?.students.length) return;
  setRows(rowsFromRoster(kit.students, d().rows));
});
on("example", "click", () => {
  const rows = EXAMPLE.map(([name, wida, lang, level], i) => ({
    id: `e${i}`,
    name,
    wida,
    lang,
    score: null,
    level,
  }));
  Object.assign(d(), { mode: "level", title: d().title || "Vocabulary check", moves: {} });
  setRows(rows);
});
on("clearResults", "click", clearResults);
on("addBtn", "click", () => addStudent($("addName").value));
on(
  "addName",
  "keydown",
  (e) => e.key === "Enter" && (e.preventDefault(), addStudent($("addName").value)),
);
on("pasteBtn", "click", pasteResults);
on("regroup", "click", () => {
  const hadMoves = Object.keys(d().moves).length;
  if (hadMoves && !window.confirm("Re-run the Auto-Grouper and undo your manual moves?")) return;
  edit((x) => (x.moves = {}));
  say("actionMsg", hadMoves ? "Groups rebuilt from the results." : "Groups are up to date.");
});
on("copyBtn", "click", copyGroups);
on("printBtn", "click", () => window.print());
on("csvBtn", "click", download);
on("saveBtn", "click", saveSnapshot);

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const x = t.dataset;
  if (x.mode) {
    edit((s) => (s.mode = x.mode), { entry: true });
    renderControls();
  } else if (x.preset !== undefined) {
    edit((s) => (s.title = x.preset));
    renderControls();
  } else if (x.gmode) {
    edit((s) => {
      s.groupMode = x.gmode;
      s.moves = {};
    });
    renderControls();
  } else if (x.level) {
    edit(
      (s) => {
        const r = s.rows.find((q) => q.id === t.closest("[data-row]").dataset.row);
        r.level = r.level === Number(x.level) ? null : Number(x.level);
      },
      { entry: true },
    );
  } else if (x.remove) {
    edit((s) => (s.rows = s.rows.filter((q) => q.id !== x.remove)), { entry: true });
  } else if (x.move) move(x.id, Number(x.move));
  else if (x.snapOpen) openSnapshot(x.snapOpen);
  else if (x.snapDelete) deleteSnapshot(x.snapDelete);
  else if (x.snapCompare !== undefined) {
    openCompare = openCompare === x.snapCompare ? null : x.snapCompare;
    renderSnaps();
  }
});

on("entry", "input", (e) => {
  const input = e.target.closest("input[data-score]");
  if (!input) return;
  const row = d().rows.find((r) => r.id === input.closest("[data-row]").dataset.row);
  const v = input.value === "" ? null : Number(input.value);
  const bad = v != null && (v < 0 || v > d().max);
  input.setAttribute("aria-invalid", String(bad));
  edit(() => {
    row.score = bad ? null : v;
  });
});
on("entry", "keydown", (e) => {
  if (e.key !== "Enter" || !e.target.matches("input[data-score]")) return;
  e.preventDefault();
  const rows = [...$("entry").querySelectorAll("input[data-score]")];
  rows[rows.indexOf(e.target) + 1]?.focus();
});
on("groups", "input", (e) => {
  const area = e.target.closest("textarea[data-note]");
  if (!area) return;
  edit((x) => (x.notes[Number(area.dataset.note)] = area.value));
  area.closest(".ls-plan").dataset.text = area.value;
});

try {
  onRoster((r) => {
    const cls = activeClass(r);
    kit = cls ? { name: cls.name, students: cls.students } : null;
    renderEntry();
  });
} catch {
  kit = null; // storage blocked: names can still be typed or pasted
}
render();
