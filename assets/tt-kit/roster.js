// Teacher-tools class roster (assets/tt-kit/roster.js): one class list, kept in this browser only, that every
// teacher tool can read so names are typed once. Nothing here is ever sent to a server.
//
// Shape (localStorage "ttkit:v1:roster"):
//   { v: 1, activeId: "c1", classes: [{ id, name, students: [{ id, name, wida, lang, note }] }] }
//   wida: 0 (unknown) or 1-6 (WIDA proficiency level); lang: home language, free text; note: short free text.
// Tools call readRoster()/activeClass(), and listen for the "ttkit:roster" window event to refresh.
export const ROSTER_KEY = "ttkit:v1:roster";
export const ROSTER_EVENT = "ttkit:roster";
const MAX_NAME = 80;

const clean = (s, n = MAX_NAME) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);
const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const empty = () => ({ v: 1, activeId: "", classes: [] });

export function normalizeStudent(s) {
  const wida = Number(s?.wida);
  return {
    id: clean(s?.id, 40) || uid("s"),
    name: clean(s?.name),
    wida: Number.isInteger(wida) && wida >= 1 && wida <= 6 ? wida : 0,
    lang: clean(s?.lang, 40),
    note: clean(s?.note, 160),
  };
}

export function normalizeRoster(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.classes)) return empty();
  const classes = raw.classes
    .filter((c) => c && typeof c === "object")
    .map((c) => ({
      id: clean(c.id, 40) || uid("c"),
      name: clean(c.name, 60) || "Class",
      students: (Array.isArray(c.students) ? c.students : [])
        .map(normalizeStudent)
        .filter((s) => s.name),
    }));
  const activeId = classes.some((c) => c.id === raw.activeId) ? raw.activeId : classes[0]?.id || "";
  return { v: 1, activeId, classes };
}

const defaultStorage = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
};

export function readRoster(storage = defaultStorage()) {
  try {
    return normalizeRoster(JSON.parse(storage.getItem(ROSTER_KEY) || "null"));
  } catch {
    return empty();
  }
}

/** Saves and tells every open tool on this page. Returns false when storage is blocked or full. */
export function writeRoster(roster, storage = defaultStorage()) {
  const next = normalizeRoster(roster);
  try {
    storage.setItem(ROSTER_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  globalThis.dispatchEvent?.(new CustomEvent(ROSTER_EVENT, { detail: next }));
  return true;
}

export const activeClass = (roster = readRoster()) =>
  roster.classes.find((c) => c.id === roster.activeId) || roster.classes[0] || null;

/** Student names of the active class, in list order. */
export const rosterNames = (roster = readRoster()) =>
  (activeClass(roster)?.students || []).map((s) => s.name);

/**
 * Turns pasted text into students. One per line; a comma or tab splits optional columns:
 * name, WIDA level (1-6), home language, note. "Last, First" is kept as a name when the second
 * cell is not a level, so a class list pasted from a gradebook still works.
 */
export function parseRosterText(text) {
  const out = [];
  const seen = new Set();
  for (const line of String(text ?? "").split(/\r?\n/)) {
    const cells = line.split(/\t|,/).map((c) => c.trim());
    if (!cells[0]) continue;
    let [name, b, c, d] = cells;
    let wida = 0;
    let lang = "";
    let note = "";
    if (/^[1-6]$/.test(b || "")) {
      wida = Number(b);
      lang = c || "";
      note = d || "";
    } else if (b && !/^[1-6]$/.test(b) && cells.length === 2) {
      name = `${cells[0]}, ${b}`;
    } else {
      lang = b || "";
      note = c || "";
    }
    name = clean(name);
    const k = name.toLowerCase();
    if (!name || seen.has(k)) continue;
    seen.add(k);
    out.push(normalizeStudent({ name, wida, lang, note }));
  }
  return out;
}

export function studentsToText(students) {
  return students
    .map((s) => [s.name, s.wida || "", s.lang, s.note].join("\t").replace(/\t+$/, ""))
    .join("\n");
}

export function addClass(name, students = []) {
  const r = readRoster();
  const c = { id: uid("c"), name: clean(name, 60) || "Class", students };
  r.classes.push(c);
  r.activeId = c.id;
  writeRoster(r);
  return c;
}

export function updateClass(id, patch) {
  const r = readRoster();
  const c = r.classes.find((x) => x.id === id);
  if (!c) return false;
  Object.assign(c, patch);
  return writeRoster(r);
}

export function removeClass(id) {
  const r = readRoster();
  r.classes = r.classes.filter((c) => c.id !== id);
  return writeRoster(r);
}

export function setActive(id) {
  const r = readRoster();
  if (!r.classes.some((c) => c.id === id)) return false;
  r.activeId = id;
  return writeRoster(r);
}

/** Calls fn(roster) now and whenever the roster changes in this tab or another one. */
export function onRoster(fn) {
  const run = () => fn(readRoster());
  const onStorage = (e) => e.key === ROSTER_KEY && run();
  globalThis.addEventListener?.(ROSTER_EVENT, run);
  globalThis.addEventListener?.("storage", onStorage);
  run();
  return () => {
    globalThis.removeEventListener?.(ROSTER_EVENT, run);
    globalThis.removeEventListener?.("storage", onStorage);
  };
}
