// Class data on the workspace object. load() calls installClassData(ws) once per mode, so the sample class and
// My class each keep their own class data. Views never touch storage: they read ws.cd / ws.cdData() and change it
// through ws.cdSet(), which saves and re-renders. Records are rebuilt only when the rows or the mapping change.
import {
  available,
  buildRecords,
  emptyState,
  filtered,
  supplement,
} from "./cd-core.js";
import { sampleData } from "./cd-sample.js";
import { loadClassData, MAX_ROWS, sampleFields, saveClassData } from "./cd-store.js";

const MERGED = ["fields", "filters", "advanced", "planning"];

export function installClassData(ws) {
  const demo = ws.mode === "demo";
  const sampleNames = demo ? ws.students.map((st) => st.name) : undefined;
  ws.cd = loadClassData(ws.mode, { sampleNames });

  let memo = null;
  ws.cdRecords = () => {
    const key = Object.values(ws.cd.fields).join("\u0001");
    const { rows } = ws.cd;
    if (!memo || memo.rows !== rows || memo.n !== rows.length || memo.key !== key)
      memo = { rows, n: rows.length, key, records: buildRecords(rows, ws.cd.fields), avail: null };
    return memo.records;
  };
  ws.cdData = () => {
    const records = ws.cdRecords();
    // A saved class, assessment or student that is no longer in the data would hide everything: fall back to All.
    const avail = ws.cdAvailable();
    const f = ws.cd.filters;
    for (const [key, list] of [["className", avail.classes], ["assessment", avail.assessments], ["focusStudent", avail.students]])
      if (f[key] !== "All" && !list.includes(f[key])) f[key] = "All";
    return filtered(ws.cd, records);
  };
  ws.cdAvailable = () => {
    const records = ws.cdRecords();
    memo.avail ||= available(records);
    return memo.avail;
  };
  ws.cdSupplement = () => supplement(ws.cd, ws.students);

  ws.cdSave = () => {
    if (ws.cd.rows.length > MAX_ROWS) {
      ws.announce(`Class data is limited to ${MAX_ROWS.toLocaleString()} rows, so this was not saved. Remove rows or split the file.`);
      return false;
    }
    if (!saveClassData(ws.mode, ws.cd)) {
      ws.announce("This browser could not save the class data (storage may be full). It is still on screen; save a project file to keep it.");
      return false;
    }
    return true;
  };

  /** Merge a patch into ws.cd (fields, filters, advanced and planning merge one level deep), save, re-render. */
  ws.cdSet = (patch, { render = true } = {}) => {
    const next = { ...ws.cd };
    for (const [k, v] of Object.entries(patch)) next[k] = MERGED.includes(k) ? { ...ws.cd[k], ...v } : v;
    if (patch.filters || patch.rows || patch.fields) next.analysisRun = false;
    ws.cd = next;
    const saved = ws.cdSave();
    if (render) ws.rerender();
    return saved;
  };

  /** Put the sample class data (fictional students) in this mode's class data. */
  ws.cdLoadSample = () => {
    const { rows, extraRows } = sampleData(sampleNames);
    const base = emptyState();
    ws.cdSet({
      rows,
      extraRows,
      sample: true,
      fields: sampleFields(),
      filters: base.filters,
      advanced: { ...base.advanced, corrField: "Attendance (%)" },
    });
    ws.announce("Sample class data loaded. These are fictional students.");
  };

  /** Remove this mode's class data. The sample class goes back to its sample scores; My class becomes empty. */
  ws.cdClear = () => {
    ws.cd = emptyState();
    ws.cdSave();
    ws.cd = loadClassData(ws.mode, { sampleNames });
    memo = null;
    ws.rerender();
    ws.announce(demo ? "Sample class data reset." : "Class data removed from this device.");
  };
}
