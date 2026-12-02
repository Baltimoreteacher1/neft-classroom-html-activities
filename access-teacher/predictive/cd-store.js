// Persistence for the Class data destination. One key per mode (real class / sample class), written through the
// Studio's own read/write so session-only mode, backup, restore and delete-everything all cover it.
import { emptyState } from "./cd-core.js";
import { sampleData } from "./cd-sample.js";
import { KEYS, read, write } from "./store.js";

export const MAX_ROWS = 5000;
const keyFor = (mode) => (mode === "demo" ? KEYS.classDataDemo : KEYS.classData);

/** Saved state merged over defaults so older saves keep working when a field is added. */
export function loadClassData(mode, { sampleNames } = {}) {
  const base = emptyState();
  const saved = read(keyFor(mode), null);
  const st = saved
    ? {
        ...base,
        ...saved,
        fields: { ...base.fields, ...saved.fields },
        filters: { ...base.filters, ...saved.filters },
        advanced: { ...base.advanced, ...saved.advanced },
        planning: { ...base.planning, ...saved.planning },
      }
    : base;
  if (mode === "demo" && !st.rows.length) {
    const { rows, extraRows } = sampleData(sampleNames);
    Object.assign(st, { rows, extraRows, sample: true, fields: { ...st.fields, ...sampleFields() } });
    st.advanced.corrField = "Attendance (%)";
  }
  return st;
}
export const sampleFields = () => ({
  student: "Student Name",
  score: "Score (%)",
  standard: "Standard",
  assessment: "Assessment",
  className: "Class/Period",
  date: "",
});
export function saveClassData(mode, state) {
  if (state.rows.length > MAX_ROWS) return false;
  return write(keyFor(mode), state);
}
