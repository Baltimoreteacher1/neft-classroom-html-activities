// Playlist Builder: pure logic (no DOM, no storage) so it can be tested in plain node.
// A playlist payload is { v, title, note, date, items: [catalog ids], mode?, pick?, g? } and travels in the link after #p=.

export const LP_ORIGIN = "https://thelanguagepage.com";
export const EDU_ORIGIN = "https://eduwonderlab.com";
export const LP_HOST = /(^|\.)thelanguagepage\.com$/;
export const DEFAULT_MINUTES = 15;
export const SKILLS = ["listening", "reading", "speaking", "writing"];
export const GRADES = ["2-3", "4-5", "6-8"];
export const GRADE_LABEL = { "2-3": "Grades 2-3", "4-5": "Grades 4-5", "6-8": "Grades 6-8" };
export const TIME_BUCKETS = [
  { id: "short", label: "10 min or less", test: (m) => m <= 10 },
  { id: "medium", label: "11 to 15 min", test: (m) => m > 10 && m <= 15 },
  { id: "long", label: "16 min or more", test: (m) => m > 15 },
];
/** Level bands a student link can aim at. Practice sets hold items for WIDA 1-2, 3-4 and 5 in that order. */
export const BANDS = [
  { id: "1-2", label: "WIDA 1-2" },
  { id: "3-4", label: "WIDA 3-4" },
  { id: "5", label: "WIDA 5-6" },
];
/** The starter playlist: a short, mixed-skill set for Grades 4-5. */
export const STARTER = {
  title: "Starter: reading, speaking and writing",
  note: "Do these in order. Use the word popups when you get stuck.",
  items: ["lp-grades-4-5-reading-1", "lp-grades-4-5-speaking-1", "lp-grades-4-5-writing-1"],
};

const cleanText = (v, n) =>
  String(v ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .trim()
    .slice(0, n);

// ---- link encoding (URL-safe base64 of UTF-8 JSON) ----
export function encodePlaylist(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Reads a #p= value. Returns a clean payload or null. Accepts links made by every earlier version. */
export function decodePlaylist(str) {
  try {
    let b64 = String(str).replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    return Array.isArray(obj?.items) ? cleanPayload(obj) : null;
  } catch {
    return null;
  }
}

export function cleanPayload(raw) {
  const pick = Number.parseInt(raw.pick, 10);
  const out = {
    v: 1,
    title: cleanText(raw.title, 120),
    note: cleanText(raw.note, 400),
    date: /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : "",
    items: raw.items.filter((id) => typeof id === "string").slice(0, 60),
  };
  if (raw.mode === "choice" && pick >= 1) {
    out.mode = "choice";
    out.pick = Math.min(pick, 60);
  }
  if (BANDS.some((b) => b.id === raw.g)) out.g = raw.g;
  return out;
}

// ---- catalog helpers ----
export const minutesOf = (item) => item.minutes || DEFAULT_MINUTES;
export const totalMinutes = (items) => items.reduce((n, it) => n + minutesOf(it), 0);
/** "about 45 min" / "about 1 hr 10 min". Marks the figure as an estimate when any item has no listed time. */
export function timeText(items) {
  const m = totalMinutes(items);
  const guess = items.some((it) => !it.minutes) ? "about " : "";
  if (m < 60) return `${guess}${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return `${guess}${h} hr${r ? ` ${r} min` : ""}`;
}

export function resolveHref(item, hostname) {
  const onLp = LP_HOST.test(hostname || "");
  if (item.site === "lp") return onLp ? item.href : `${LP_ORIGIN}${item.href}`;
  return onLp ? `${EDU_ORIGIN}${item.href}` : item.href;
}

export function facetValues(items, key) {
  return [...new Set(items.map((i) => i[key]).filter(Boolean))].sort();
}

/** filters: { query, skills: [], grades: [], time: "", topic: "", use: "" }. Empty means no filter. */
export function filterCatalog(items, f = {}) {
  const words = String(f.query || "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const bucket = TIME_BUCKETS.find((b) => b.id === f.time);
  return items.filter((it) => {
    if (f.skills?.length && !f.skills.includes(it.skill)) return false;
    if (f.grades?.length && !f.grades.includes(it.grade)) return false;
    if (bucket && !(it.minutes && bucket.test(it.minutes))) return false;
    if (f.topic && it.topic !== f.topic) return false;
    if (f.use && it.use !== f.use) return false;
    if (!words.length) return true;
    const hay = [
      it.title,
      it.summary,
      it.kind,
      it.skill,
      it.topic,
      it.use,
      it.gradeLevel,
      GRADE_LABEL[it.grade],
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export const hasFilters = (f) =>
  Boolean(f.query || f.skills?.length || f.grades?.length || f.time || f.topic || f.use);

// ---- draft (what the builder autosaves) ----
export const emptyDraft = () => ({
  title: "",
  note: "",
  date: "",
  items: [],
  mode: "order",
  pick: 3,
  id: "",
});

/** Normalises saved data. Ids that are no longer in the catalog are dropped and counted. */
export function normalizeDraft(raw, hasId) {
  const r = raw && typeof raw === "object" ? raw : {};
  const ids = Array.isArray(r.items) ? r.items.filter((x) => typeof x === "string") : [];
  const kept = [...new Set(ids.filter(hasId))];
  const pick = Number.parseInt(r.pick, 10);
  return {
    draft: {
      ...emptyDraft(),
      title: cleanText(r.title, 120),
      note: cleanText(r.note, 400),
      date: /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : "",
      items: kept,
      mode: r.mode === "choice" ? "choice" : "order",
      pick: pick >= 1 ? Math.min(pick, 60) : 3,
      id: cleanText(r.id, 40),
    },
    dropped: ids.length - kept.length,
  };
}

export function payloadOf(draft, band = "") {
  const p = {
    v: 1,
    title: draft.title,
    note: draft.note,
    date: draft.date,
    items: draft.items.slice(),
  };
  if (draft.mode === "choice") Object.assign(p, { mode: "choice", pick: draft.pick });
  if (band) p.g = band;
  return cleanPayload(p);
}

/** Moves the item at `from` by `delta` places. Returns a new array (same array when nothing moves). */
export function moveItem(list, from, delta) {
  const to = from + delta;
  if (from < 0 || from >= list.length || to < 0 || to >= list.length) return list;
  const next = list.slice();
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

// ---- roster-aware supports ----
export const bandOfWida = (wida) => (wida >= 5 ? "5" : wida >= 3 ? "3-4" : wida >= 1 ? "1-2" : "");

const HINTS = {
  items: {
    "1-2": "Start with questions 1-2. Try 3-4 when they feel easy.",
    "3-4": "Aim for questions 3-4, then try 5-6.",
    5: "Go for questions 5-6. Do 1-4 first if you want a warm-up.",
  },
  tasks: {
    "1-2": "Use the sentence starters and word popups. Do the first task.",
    "3-4": "Do both tasks with the sentence starters.",
    5: "Do both tasks and add a reason or detail of your own.",
  },
};

/** One line of "where to start" for a practice set at a level band. Empty for items without level-tiered work. */
export function levelHint(item, band) {
  if (!item.levels || !band) return "";
  const kind = item.skill === "listening" || item.skill === "reading" ? "items" : "tasks";
  return HINTS[kind][band] || "";
}

/** Groups a class by level band. Students with no WIDA level go in `unplaced`. */
export function groupStudents(students) {
  const groups = BANDS.map((b) => ({ ...b, names: [] }));
  const unplaced = [];
  for (const s of students) {
    const g = groups.find((x) => x.id === bandOfWida(s.wida));
    (g ? g.names : unplaced).push(s.name);
  }
  return { groups: groups.filter((g) => g.names.length), unplaced };
}

/** A ready-to-paste assignment message. linkFor(bandId) returns the student link for that group. */
export function assignmentNote({ draft, items, groups, unplaced, linkFor }) {
  const lines = [`Assignment: ${draft.title || "Practice playlist"}`];
  const when = draft.date ? ` (due ${draft.date})` : "";
  lines.push(`${items.length} activities, ${timeText(items)}${when}`);
  if (draft.mode === "choice") lines.push(`Choose any ${draft.pick}.`);
  if (draft.note) lines.push(draft.note);
  for (const g of groups) {
    lines.push("", `${g.label}: ${g.names.join(", ")}`, `Link: ${linkFor(g.id)}`);
    const tip = items.map((it) => levelHint(it, g.id)).find(Boolean);
    if (tip) lines.push(tip);
  }
  if (unplaced.length || !groups.length) {
    lines.push(
      "",
      unplaced.length ? `Everyone else: ${unplaced.join(", ")}` : "Everyone",
      `Link: ${linkFor("")}`,
    );
  }
  return lines.join("\n");
}

// ---- exports ----
const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function playlistToCsv(items, hostname) {
  const head = ["Order", "Activity", "Kind", "Skill", "Grades", "Minutes", "Link"];
  const rows = items.map((it, i) => [
    i + 1,
    it.title,
    it.kind,
    it.skill || "",
    GRADE_LABEL[it.grade] || "",
    it.minutes || "",
    resolveHref(it, hostname),
  ]);
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export function playlistToText(draft, items, hostname) {
  const lines = [
    draft.title || "Practice playlist",
    `${items.length} activities, ${timeText(items)}`,
  ];
  if (draft.note) lines.push(draft.note);
  lines.push("");
  items.forEach((it, i) =>
    lines.push(
      `${i + 1}. ${it.title}${it.minutes ? ` (${it.minutes} min)` : ""}`,
      `   ${resolveHref(it, hostname)}`,
    ),
  );
  return lines.join("\n");
}

// ---- saved playlists library ----
export const MAX_SAVED = 40;

export function readLibrary(raw) {
  const lists = Array.isArray(raw?.lists) ? raw.lists : [];
  return {
    v: 1,
    lists: lists
      .filter((l) => l && typeof l.id === "string" && l.draft)
      .map((l) => ({
        id: l.id,
        savedAt: Number(l.savedAt) || 0,
        draft: { ...emptyDraft(), ...l.draft, id: l.id },
      }))
      .slice(0, MAX_SAVED),
  };
}

const newId = () => `pl${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Saves the draft under its id (new id when it has none). Returns { library, id } or null when the library is full. */
export function saveToLibrary(lib, draft, now = Date.now()) {
  const id = draft.id || newId();
  const entry = { id, savedAt: now, draft: { ...draft, id, items: draft.items.slice() } };
  const exists = lib.lists.some((l) => l.id === id);
  if (!exists && lib.lists.length >= MAX_SAVED) return null;
  const lists = exists ? lib.lists.map((l) => (l.id === id ? entry : l)) : [entry, ...lib.lists];
  return { library: { v: 1, lists }, id };
}

export function duplicateInLibrary(lib, id, now = Date.now()) {
  const src = lib.lists.find((l) => l.id === id);
  if (!src) return null;
  const copy = { ...src.draft, id: "", title: `${src.draft.title || "Playlist"} (copy)` };
  return saveToLibrary(lib, copy, now);
}

export const removeFromLibrary = (lib, id) => ({
  v: 1,
  lists: lib.lists.filter((l) => l.id !== id),
});
