// Parent Contact Log: wires the views, the form, storage, undo, import, export, and print together.
import { onRoster, activeClass, readRoster } from "/assets/tt-kit/roster.js";
import { registerKeys } from "/assets/tt-kit/backup.js";
import { toast } from "/assets/tt-kit/shell.js";
import { dedupe, entriesToCsv, importCsv } from "./csv.js";
import { $, copyText, download, esc, fillSelect } from "./dom.js";
import { EXAMPLE_PREFIX, exampleEntries } from "./example.js";
import { createForm } from "./form.js";
import {
  LANGUAGES,
  METHODS,
  REASONS,
  followUpState,
  newId,
  summaryStats,
  todayISO,
  addDays,
  isDue,
} from "./log-model.js";
import { printHtml } from "./print.js";
import { LOG_KEY, PREFS_KEY, ROSTER_KEY, createStore } from "./store.js";
import { homeInfo, studentSources, suggestionNames } from "./students.js";
import { initMessages } from "./view-messages.js";
import { renderCoverage, renderFamily, renderFollowUps } from "./view-people.js";
import { filteredEntries, hasFilters, readFilters, renderLog } from "./view-log.js";

registerKeys(LOG_KEY, ROSTER_KEY, PREFS_KEY);

const store = createStore();
let entries = store.loadLog();
let prefs = store.loadPrefs();
let pasted = store.loadRoster();
let tab = "log";
let covMissed = [];
let undoTimer;
const TABS = ["log", "follow", "coverage", "family", "messages"];
const today = () => todayISO();

function classData() {
  const roster = readRoster();
  const c = activeClass(roster);
  return { className: c?.name || "", classStudents: c?.students || [] };
}

function ctx() {
  const { classStudents } = classData();
  return { entries, today: today(), classStudents, prefs };
}

function savePrefs(patch) {
  prefs = { ...prefs, ...patch };
  store.savePrefs(prefs);
}

function commit(next) {
  entries = next;
  const ok = store.saveLog(entries);
  renderAll();
  return ok;
}

function showUndo(text, restore) {
  $("undoText").textContent = text;
  $("undo").hidden = false;
  $("undoBtn").onclick = () => {
    clearTimeout(undoTimer);
    $("undo").hidden = true;
    restore();
  };
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => {
    $("undo").hidden = true;
  }, 10000);
}

function renderStats() {
  const { classStudents } = classData();
  const sources = studentSources({ ...classData(), pasted, entries }, prefs.source);
  const total = sources.active.students.length;
  const s = summaryStats(entries, total, today());
  const stat = (n, label, go, warn) =>
    `<button type="button" class="pcl-stat${warn ? " is-warn" : ""}" data-go="${go}"><b>${n}</b><span>${label}</span></button>`;
  $("stats").innerHTML =
    stat(s.week, "contacts in the last 7 days", "log") +
    stat(s.due, "follow-ups due or overdue", "follow", s.due > 0) +
    stat(
      total ? `${Math.min(s.reached30, total)} of ${total}` : s.reached30,
      "students reached in 30 days",
      "coverage",
    );
  $("followBadge").textContent = s.due || "";
  $("followBadge").setAttribute("aria-label", s.due ? `${s.due} due` : "");
  return classStudents;
}

function renderDatalists() {
  const { classStudents } = classData();
  $("studentNames").innerHTML = suggestionNames({ classStudents, pasted, entries })
    .map((n) => `<option value="${esc(n)}"></option>`)
    .join("");
  const langs = [...new Set([...LANGUAGES, ...entries.map((e) => e.lang).filter(Boolean)])];
  $("langNames").innerHTML = langs.map((n) => `<option value="${esc(n)}"></option>`).join("");
  fillSelect(
    $("fLang"),
    [...new Set(entries.map((e) => e.lang).filter(Boolean))].sort(),
    "All languages",
  );
}

function renderCoverageTab() {
  const sources = studentSources({ ...classData(), pasted, entries }, prefs.source);
  const sel = $("covSource");
  sel.innerHTML = sources.options.length
    ? sources.options.map((o) => `<option value="${o.id}">${esc(o.label)}</option>`).join("")
    : `<option value="">No students yet</option>`;
  sel.value = sources.active.id;
  $("covFromWrap").hidden = $("covPeriod").value !== "custom";
  covMissed = renderCoverage({
    entries,
    today: today(),
    students: sources.active.students,
    sourceLabel: sources.active.label,
    period: $("covPeriod").value,
    from: $("covFrom").value,
    only: $("covOnly").getAttribute("aria-pressed") === "true",
  });
}

function renderAll() {
  const { classStudents } = classData();
  renderStats();
  renderDatalists();
  renderLog(entries, today());
  renderFollowUps(entries, today());
  renderCoverageTab();
  renderFamily({ entries, today: today(), name: $("famName").value, classStudents });
  $("btnClearExample").hidden = !entries.some((e) => e.id.startsWith(EXAMPLE_PREFIX));
  $("banner").hidden = !store.blocked;
  if (store.blocked) {
    $("banner").textContent =
      "This browser is blocking storage, so contacts will be lost when you close the page. Export a CSV to keep a copy.";
  }
}

function setTab(name, focus = false) {
  tab = TABS.includes(name) ? name : "log";
  for (const t of TABS) {
    const b = $(`tab-${t}`);
    b.setAttribute("aria-selected", String(t === tab));
    b.tabIndex = t === tab ? 0 : -1;
    $(`panel-${t}`).hidden = t !== tab;
  }
  if (tab === "messages") messages.show();
  if (focus) $(`tab-${tab}`).focus();
}

const form = createForm(ctx, (entry, isNew) => {
  const next = isNew ? [...entries, entry] : entries.map((e) => (e.id === entry.id ? entry : e));
  savePrefs({ lastMethod: entry.method, lastReason: entry.reason });
  const saved = commit(next);
  toast(saved ? "Contact saved." : "Saved for this visit only. Storage is blocked.");
});

const messages = initMessages(ctx, {
  toast,
  savePrefs,
  logIt: (prefill) => form.open(prefill),
});

function removeEntry(id) {
  const index = entries.findIndex((e) => e.id === id);
  if (index < 0) return;
  const [gone] = entries.slice(index, index + 1);
  commit(entries.filter((e) => e.id !== id));
  showUndo(`Deleted the contact for ${gone.student}.`, () =>
    commit([...entries.slice(0, index), gone, ...entries.slice(index)]),
  );
}

function patchEntry(id, patch) {
  commit(entries.map((e) => (e.id === id ? { ...e, ...patch } : e)));
}

const ACTIONS = {
  edit: (el) => form.open(entries.find((e) => e.id === el.dataset.id)),
  del: (el) => removeEntry(el.dataset.id),
  done: (el) => {
    patchEntry(el.dataset.id, { followUpDone: true });
    toast("Follow-up marked done.");
  },
  snooze: (el) => {
    const e = entries.find((x) => x.id === el.dataset.id);
    const base = e.followUpDate && e.followUpDate > today() ? e.followUpDate : today();
    patchEntry(e.id, { followUpDate: addDays(base, 7) });
    toast("Follow-up moved one week.");
  },
  family: (el) => {
    $("famName").value = el.dataset.name;
    renderAll();
    setTab("family");
  },
  "log-for": (el) => form.open({ student: el.dataset.name }),
  example: () => loadExample(),
  "clear-filters": () => clearFilters(),
};

function clearFilters() {
  for (const id of ["fSearch", "fMethod", "fReason", "fLang"]) $(id).value = "";
  for (const id of ["fOpen", "fInterp"]) $(id).setAttribute("aria-pressed", "false");
  renderLog(entries, today());
}

function loadExample() {
  if (entries.some((e) => e.id.startsWith(EXAMPLE_PREFIX)))
    return toast("The example is already loaded.");
  if (
    entries.length &&
    !confirm("Add six example contacts to your log? You can remove them afterward from More.")
  )
    return;
  commit([...entries, ...exampleEntries(today())]);
  toast("Example loaded. Remove it any time from More.");
}

function currentScope() {
  if (tab === "family" && $("famName").value.trim()) {
    const name = $("famName").value.trim().toLowerCase();
    return {
      rows: entries.filter((e) => e.student.toLowerCase() === name),
      title: `Contact record: ${$("famName").value.trim()}`,
      scope: "All logged contacts with this family.",
    };
  }
  const f = readFilters();
  const rows = filteredEntries(entries, today());
  return {
    rows,
    title: "Parent and guardian contact log",
    scope: hasFilters(f) ? "Filtered view of the log." : "Full log.",
  };
}

function buildPrint() {
  const { rows, title, scope } = currentScope();
  $("printArea").innerHTML = printHtml({
    entries: rows,
    title,
    scope,
    teacher: prefs.teacher,
    today: today(),
  });
}

function exportCsv() {
  const { rows } = currentScope();
  if (!rows.length) return toast("There is nothing to export yet.");
  download(
    `parent-contact-log-${today()}.csv`,
    entriesToCsv(rows, today()),
    "text/csv;charset=utf-8",
  );
  toast(`Exported ${rows.length} contact${rows.length === 1 ? "" : "s"}.`);
}

function previewImport() {
  const text = $("importText").value;
  if (!text.trim()) return null;
  const parsed = importCsv(text, newId);
  if (parsed.missing.length) {
    $("importResult").textContent = `The first row needs a ${parsed.missing.join(" and ")} column.`;
    return null;
  }
  const { fresh, duplicates } = dedupe(entries, parsed.entries);
  const skipped = parsed.skipped
    .map((s) => `row ${s.line}: ${s.reason}`)
    .slice(0, 4)
    .join("; ");
  $("importResult").textContent =
    `${fresh.length} new contact${fresh.length === 1 ? "" : "s"} ready to add.` +
    (duplicates ? ` ${duplicates} already in your log.` : "") +
    (parsed.skipped.length ? ` ${parsed.skipped.length} skipped (${skipped}).` : "");
  return fresh;
}

function wire() {
  $("btnNew").addEventListener("click", () => form.open());
  $("btnPrint").addEventListener("click", () => window.print());
  $("btnCsv").addEventListener("click", exportCsv);
  $("btnExample").addEventListener("click", () => {
    $("btnExample").closest("details").open = false;
    loadExample();
  });
  $("btnClearExample").addEventListener("click", () => {
    const before = entries;
    commit(entries.filter((e) => !e.id.startsWith(EXAMPLE_PREFIX)));
    showUndo("Removed the example contacts.", () => commit(before));
  });
  $("btnClearAll").addEventListener("click", () => {
    if (!entries.length) return toast("The log is already empty.");
    if (!confirm(`Delete all ${entries.length} contacts? Export a CSV first if you want a copy.`))
      return;
    const before = entries;
    commit([]);
    showUndo(`Deleted ${before.length} contacts.`, () => commit(before));
  });
  $("btnImport").addEventListener("click", () => {
    $("btnImport").closest("details").open = false;
    $("importText").value = "";
    $("importResult").textContent = "";
    $("importDialog").showModal();
  });
  $("importFile").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (file) {
      $("importText").value = await file.text();
      previewImport();
    }
  });
  $("importText").addEventListener("input", previewImport);
  $("importGo").addEventListener("click", () => {
    const fresh = previewImport();
    if (!fresh?.length) return;
    commit([...entries, ...fresh]);
    $("importDialog").close();
    toast(`Added ${fresh.length} contact${fresh.length === 1 ? "" : "s"}.`);
  });
  $("importDialog").addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) $("importDialog").close();
  });

  document.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]");
    if (act && ACTIONS[act.dataset.act]) ACTIONS[act.dataset.act](act);
    const go = e.target.closest("[data-go]");
    if (go) setTab(go.dataset.go);
  });
  $("tabs").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) setTab(t.dataset.tab);
  });
  $("tabs").addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) setTab(TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length], true);
  });

  fillSelect($("fMethod"), METHODS, "All methods");
  fillSelect($("fReason"), REASONS, "All reasons");
  for (const id of ["fSearch", "fMethod", "fReason", "fLang", "fSort"]) {
    $(id).addEventListener("input", () => renderLog(entries, today()));
  }
  for (const id of ["fOpen", "fInterp", "covOnly"]) {
    $(id).addEventListener("click", () => {
      $(id).setAttribute("aria-pressed", String($(id).getAttribute("aria-pressed") !== "true"));
      id === "covOnly" ? renderCoverageTab() : renderLog(entries, today());
    });
  }
  $("fClear").addEventListener("click", clearFilters);

  $("covSource").addEventListener("change", () => {
    savePrefs({ source: $("covSource").value });
    renderAll();
  });
  $("covPeriod").addEventListener("change", renderCoverageTab);
  $("covFrom").addEventListener("change", renderCoverageTab);
  $("covCopy").addEventListener("click", async () => {
    if (!covMissed.length) return toast("Everyone on the list has been reached.");
    const ok = await copyText(covMissed.map((r) => r.name).join("\n"));
    toast(
      ok
        ? `Copied ${covMissed.length} name${covMissed.length === 1 ? "" : "s"}.`
        : "Copy did not work.",
    );
  });
  $("pasteText").value = pasted.join("\n");
  $("pasteSave").addEventListener("click", () => {
    pasted = $("pasteText")
      .value.split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    store.saveRoster(pasted);
    savePrefs({ source: pasted.length ? "list" : "" });
    renderAll();
    toast(`Saved a list of ${pasted.length} student${pasted.length === 1 ? "" : "s"}.`);
  });

  $("famName").addEventListener("input", () => renderAll());
  $("famNew").addEventListener("click", () => form.open({ student: $("famName").value.trim() }));

  addEventListener("beforeprint", buildPrint);
  addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    if (e.ctrlKey || e.metaKey || e.altKey || typing || document.querySelector("dialog[open]"))
      return;
    if (e.key.toLowerCase() === "n") {
      e.preventDefault();
      form.open();
    } else if (e.key === "/") {
      e.preventDefault();
      setTab("log");
      $("fSearch").focus();
    } else if (/^[1-5]$/.test(e.key)) setTab(TABS[Number(e.key) - 1], true);
  });
  onRoster(renderAll);
}

wire();
setTab("log");
renderAll();
