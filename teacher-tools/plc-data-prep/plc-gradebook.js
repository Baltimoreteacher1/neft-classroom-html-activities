// PLC Data Prep: optional import from the eduwonderlab.com gradebook. The /api route exists only on that site,
// so the page loads this file only there and only when the teacher clicks Import.
import { blankAssessment } from "./plc-store.js";

const TEACHER_KEY_LS = "neft.teacher.key";

/** Resolves { error } or { groups: { <activity title>: [records] } }. */
export async function fetchGradebook() {
  let key = localStorage.getItem(TEACHER_KEY_LS);
  if (!key) {
    key = String(prompt("Enter your teacher key to import from the gradebook:") ?? "").trim();
    if (!key) return { cancelled: true };
    localStorage.setItem(TEACHER_KEY_LS, key);
  }
  let res;
  try {
    res = await fetch("/api/progress/grades?format=json", { headers: { "x-teacher-key": key } });
  } catch {
    return { error: "Could not reach the gradebook. Check your connection." };
  }
  if (res.status === 401) {
    localStorage.removeItem(TEACHER_KEY_LS);
    return { error: "The teacher key was rejected. Try again." };
  }
  if (res.status === 503) return { error: "The gradebook is not set up on this site." };
  if (!res.ok) return { error: `Could not read the gradebook (error ${res.status}).` };
  const data = await res.json().catch(() => null);
  if (!data?.ok || !Array.isArray(data.records)) return { error: "The gradebook returned no usable data." };
  const groups = {};
  for (const r of data.records) {
    const title = r?.activity == null ? "" : String(r.activity).trim();
    if (title) (groups[title] ||= []).push(r);
  }
  return Object.keys(groups).length ? { groups } : { error: "No assessments in the gradebook yet." };
}

/** Gradebook scores are percents, so the new assessment is out of 100. */
export const toStudents = (records) =>
  records.map((r) => ({ name: r?.name == null ? "" : String(r.name), score: r?.score == null ? null : Number(r.score) }));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Asks for the gradebook, lets the teacher pick one assessment, and hands the new assessment to add(). */
export async function importGradebook({ msg, add, root }) {
  msg("Loading the gradebook…");
  const res = await fetchGradebook();
  if (res.cancelled) return msg("");
  if (res.error) return msg(res.error, "err");
  root.hidden = false;
  root.innerHTML = `<label class="tt-label plc-pick" for="importPick">Gradebook assessment<select class="tt-field" id="importPick"><option value="">Choose one to import</option>${Object.keys(res.groups)
    .sort()
    .map((t) => `<option value="${esc(t)}">${esc(t)} (${res.groups[t].length} students)</option>`)
    .join("")}</select></label>`;
  const select = root.querySelector("select");
  select.addEventListener("change", () => {
    const title = select.value;
    if (!title) return;
    const a = blankAssessment();
    Object.assign(a, { name: title, max: 100, students: toStudents(res.groups[title]) });
    root.hidden = true;
    add(a, `Imported ${a.students.length} students from “${title}”.`);
  });
  select.focus();
  msg(`Found ${Object.keys(res.groups).length} assessments. Pick one.`, "ok");
}
