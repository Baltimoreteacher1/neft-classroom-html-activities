// Participation tracker: pure logic (no DOM, no storage), so it can be tested with plain node.
//
// Data shapes (existing localStorage keys, unchanged):
//   "nt-participation:v1"        { "<monday yyyy-mm-dd>": { "<student id>": { spoke, wrote, last, pass?, dom? } } }
//   "nt-participation-class:v1"  { section, students: [{ id, name, wida?, lang? }] }
// New, additive: "nt-participation-prefs:v1" { pick, domain, away: { "<yyyy-mm-dd>": [ids] } }.
// "dom" is an optional language-domain tag count: { listening, speaking, reading, writing }.

export const KEYS = {
  tally: "nt-participation:v1",
  cls: "nt-participation-class:v1",
  prefs: "nt-participation-prefs:v1",
};
export const DOMAINS = ["listening", "speaking", "reading", "writing"];
export const PICK_MODES = ["least", "round", "weighted"];
const DAY_MS = 86400000;

const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** Monday-anchored week key (local time), so a tally means "this week" without a date picker. */
export function weekKey(d) {
  const t = d ? new Date(d) : new Date();
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  t.setHours(0, 0, 0, 0);
  return ymd(t);
}

export function shiftWeek(key, n) {
  const t = parseYmd(key);
  t.setDate(t.getDate() + 7 * n);
  return ymd(t);
}

export function weekLabel(key) {
  const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const start = parseYmd(key);
  return `${fmt(start)} – ${fmt(new Date(start.getTime() + 4 * DAY_MS))}`;
}

/** Tolerant read of a stored tally: drops anything that is not a week of per-student objects. */
export function normalizeStore(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [week, byId] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || !byId || typeof byId !== "object") continue;
    out[week] = {};
    for (const [id, t] of Object.entries(byId)) if (t && typeof t === "object") out[week][id] = t;
  }
  return out;
}

export const heard = (store, week, id) => {
  const t = store[week]?.[id];
  return t ? (t.spoke || 0) + (t.wrote || 0) : 0;
};

export const domainCounts = (t) => DOMAINS.map((d) => t?.dom?.[d] || 0);

/** Adds one tally (kind: spoke | wrote | pass). Returns what undoTally needs to put it back. */
export function recordTally(store, week, id, kind, { domain = "", now = Date.now() } = {}) {
  const byWeek = store[week] || (store[week] = {});
  const prev = byWeek[id] ? structuredClone(byWeek[id]) : null;
  const t = byWeek[id] || (byWeek[id] = { spoke: 0, wrote: 0, last: 0 });
  t[kind] = (t[kind] || 0) + 1;
  if (kind !== "pass") {
    t.last = now;
    if (DOMAINS.includes(domain)) {
      t.dom = t.dom || {};
      t.dom[domain] = (t.dom[domain] || 0) + 1;
    }
  }
  return { week, id, prev };
}

export function undoTally(store, { week, id, prev }) {
  if (prev) (store[week] || (store[week] = {}))[id] = prev;
  else if (store[week]) delete store[week][id];
}

// ── Picker ─────────────────────────────────────────────────────────────────
// "least"    random among the students heard from least (the cup of sticks, without your own memory)
// "round"    random, nobody twice until everyone has had a turn
// "weighted" anyone can come up, but fewer contributions means a much better chance
export const pickWeight = (n) => 1 / (1 + n) ** 2;

export function pickStudent({ mode, students, heardOf, excluded = new Set(), rng = Math.random }) {
  const eligible = students.filter((s) => !excluded.has(s.id));
  if (!eligible.length) return null;
  if (mode === "weighted") {
    const w = eligible.map((s) => pickWeight(heardOf(s.id)));
    let r = rng() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < eligible.length; i++) {
      r -= w[i];
      if (r < 0) return eligible[i];
    }
    return eligible.at(-1);
  }
  let pool = eligible;
  if (mode === "least") {
    const min = Math.min(...eligible.map((s) => heardOf(s.id)));
    pool = eligible.filter((s) => heardOf(s.id) === min);
  }
  return pool[Math.floor(rng() * pool.length)];
}

// ── Equity ─────────────────────────────────────────────────────────────────
/** counts: contributions per student. balance is 100 when everyone contributes equally. */
export function equity(counts) {
  const n = counts.length;
  const reached = counts.filter((c) => c > 0).length;
  const total = counts.reduce((a, b) => a + b, 0);
  const base = { n, reached, notReached: n - reached, total, balance: null, topShare: null };
  if (!n || !total) return { ...base, reach: n ? Math.round((100 * reached) / n) : 0 };
  const sorted = [...counts].sort((a, b) => a - b);
  const weighted = sorted.reduce((acc, x, i) => acc + (i + 1) * x, 0);
  const gini = (2 * weighted) / (n * total) - (n + 1) / n;
  const top = sorted.slice(n - Math.ceil(n / 4)).reduce((a, b) => a + b, 0);
  return {
    ...base,
    reach: Math.round((100 * reached) / n),
    balance: Math.max(0, Math.min(100, Math.round(100 * (1 - gini)))),
    topShare: Math.round((100 * top) / total),
  };
}

export function balanceLabel(balance) {
  if (balance == null) return "No tallies yet";
  if (balance >= 75) return "Spread well";
  if (balance >= 50) return "A little uneven";
  return "A few voices are carrying the room";
}

/** Oldest to newest week keys ending at endWeek. */
export const weekRange = (endWeek, count) =>
  Array.from({ length: count }, (_, i) => shiftWeek(endWeek, i - count + 1));

export function history(store, students, endWeek, count = 8) {
  return weekRange(endWeek, count).map((week) => {
    const counts = students.map((s) => heard(store, week, s.id));
    const e = equity(counts);
    return { week, total: e.total, reach: e.reach, reached: e.reached, balance: e.balance };
  });
}

// ── Roster ─────────────────────────────────────────────────────────────────
const nameKey = (s) => String(s).trim().toLowerCase();
const fold = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function freshId(name, taken) {
  const base =
    nameKey(name)
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "student";
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  taken.add(id);
  return id;
}

/** Students from {name, wida?, lang?} rows. A name already on the list keeps its id, so its tally survives. */
export function buildStudents(rows, existing = []) {
  const byName = new Map(existing.map((s) => [nameKey(s.name), s]));
  const taken = new Set(existing.map((s) => s.id));
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    const name = String(r.name || "").trim();
    if (!name || seen.has(nameKey(name))) continue;
    seen.add(nameKey(name));
    const old = byName.get(nameKey(name));
    const s = { id: old ? old.id : r.id && !taken.has(r.id) ? r.id : freshId(name, taken), name };
    if (!old && r.id) taken.add(s.id);
    const wida = Number(r.wida ?? old?.wida);
    if (wida >= 1 && wida <= 6) s.wida = wida;
    const lang = String(r.lang ?? old?.lang ?? "").trim();
    if (lang) s.lang = lang;
    out.push(s);
  }
  return out;
}

/** Adds students from the class roster that are missing and refreshes WIDA level and language. Never removes. */
export function mergeClass(current, incoming) {
  const before = new Set(current.map((s) => nameKey(s.name)));
  const incomingByName = new Map(incoming.map((s) => [nameKey(s.name), s]));
  const refreshed = current.map((s) => ({
    ...s,
    ...pickInfo(incomingByName.get(nameKey(s.name))),
  }));
  const fresh = incoming.filter((s) => !before.has(nameKey(s.name)));
  const students = buildStudents([...refreshed, ...fresh], current);
  return { students, added: students.length - current.length };
}

const pickInfo = (s) => (s ? { wida: s.wida || undefined, lang: s.lang || undefined } : {});

/** Whether the kit's class has students the tool's list lacks or describes differently. */
export function classDiffers(current, incoming) {
  const byName = new Map(current.map((s) => [nameKey(s.name), s]));
  return incoming.some((s) => {
    const mine = byName.get(nameKey(s.name));
    return !mine || (mine.wida || 0) !== (s.wida || 0) || (mine.lang || "") !== (s.lang || "");
  });
}

/** Students matching typed text: a number is the card number, letters match the start of the name or any word in it. */
export function matchStudents(students, query) {
  const q = fold(query).trim();
  if (!q) return [];
  if (/^\d+$/.test(q)) return students[Number(q) - 1] ? [students[Number(q) - 1]] : [];
  const full = [];
  const word = [];
  for (const s of students) {
    const n = fold(s.name);
    if (n.startsWith(q)) full.push(s);
    else if (n.split(/[\s,.-]+/).some((w) => w.startsWith(q))) word.push(s);
  }
  return [...full, ...word];
}

export function filterStudents(students, { wida = new Set(), lang = "" } = {}) {
  return students.filter(
    (s) =>
      (!wida.size || wida.has(s.wida || 0)) && (!lang || nameKey(s.lang || "") === nameKey(lang)),
  );
}

export const homeLanguages = (students) =>
  [...new Set(students.map((s) => (s.lang || "").trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );

// ── Preferences ────────────────────────────────────────────────────────────
export function normalizePrefs(raw, today) {
  const p = raw && typeof raw === "object" ? raw : {};
  const away = Array.isArray(p.away?.[today])
    ? p.away[today].filter((x) => typeof x === "string")
    : [];
  return {
    pick: PICK_MODES.includes(p.pick) ? p.pick : "least",
    domain: DOMAINS.includes(p.domain) ? p.domain : "",
    away: { [today]: away },
  };
}

// ── CSV ────────────────────────────────────────────────────────────────────
const CSV_HEAD = [
  "Week of",
  "Student",
  "WIDA level",
  "Home language",
  "Spoke",
  "Wrote",
  "Listening",
  "Speaking",
  "Reading",
  "Writing",
  "Passed",
  "Last heard from",
];

function cell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop a spreadsheet from running a name as a formula
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvRows(store, weeks, students) {
  const rows = [CSV_HEAD];
  for (const week of weeks) {
    for (const s of students) {
      const t = store[week]?.[s.id];
      if (!t) continue;
      const last = t.last ? new Date(t.last) : null;
      rows.push([
        week,
        s.name,
        s.wida || "",
        s.lang || "",
        t.spoke || 0,
        t.wrote || 0,
        ...domainCounts(t),
        t.pass || 0,
        last ? `${ymd(last)} ${pad(last.getHours())}:${pad(last.getMinutes())}` : "",
      ]);
    }
  }
  return rows;
}

/** One week as a full table: students with no tally yet appear with zeros, because the zeros are the point. */
export function weekCsvRows(store, week, students) {
  const filled = { ...store, [week]: { ...(store[week] || {}) } };
  for (const s of students) filled[week][s.id] ||= { spoke: 0, wrote: 0, last: 0 };
  return csvRows(filled, [week], students);
}

export const toCsv = (rows) => `${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;

export function lastLabel(ts, now = Date.now()) {
  if (!ts) return "not yet";
  const mins = Math.floor((now - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  return hrs < 24 ? `${hrs}h ago` : `${Math.floor(hrs / 24)}d ago`;
}
