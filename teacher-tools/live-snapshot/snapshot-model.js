// Live Class Snapshot & Auto-Grouper: pure logic (no DOM, no storage), tested with plain node.
//
// A snapshot row is { id, name, wida, lang, score, level }.
//   mode "level": level is 1 (Not yet), 2 (Getting there) or 3 (Got it)  -> 0, 50, 100 percent
//   mode "score": score is points out of `max`                           -> score / max percent
// Percent is the one number every grouping, average and comparison uses.

export const STORE_KEY = "nt-live-snapshot:v1";
export const LEVELS = [
  { value: 1, label: "Not yet", pct: 0 },
  { value: 2, label: "Getting there", pct: 50 },
  { value: 3, label: "Got it", pct: 100 },
];
export const TIER_NAMES = ["Support", "On-level", "Extension"];
export const PRESETS = [
  "Exit ticket",
  "Vocabulary check",
  "Reading check",
  "Speaking check",
  "Listening check",
  "Writing check",
];
export const DEFAULT_CUTS = [50, 75];
export const DEFAULT_PLANS = [
  "Pull for a short teacher table. Reteach the target language with a sentence frame and a picture or gesture, then check one response each.",
  "Guided practice with a partner. Do one response together with the frame, then release to try it alone.",
  "Independent task with a stretch prompt: add a reason or a second example. Pair as speaking partners for the Support group.",
];

const clean = (s, n = 80) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);
const nameKey = (s) => clean(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const num = (v) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const pad = (n) => String(n).padStart(2, "0");
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function pctOf(row, mode, max) {
  if (mode === "level") return LEVELS.find((l) => l.value === row.level)?.pct ?? null;
  const score = num(row.score);
  return score == null || !(max > 0) ? null : Math.round((1000 * score) / max) / 10;
}

/** 0 = Support (below the first cut), 2 = Extension (above the second), 1 = On-level (from the first cut up to the second). */
export const tierOf = (pct, cuts = DEFAULT_CUTS) => (pct < cuts[0] ? 0 : pct > cuts[1] ? 2 : 1);

export function normalizeCuts(cuts) {
  const [a, b] = (Array.isArray(cuts) ? cuts : DEFAULT_CUTS).map(num);
  const lo = a == null ? DEFAULT_CUTS[0] : Math.max(0, Math.min(100, a));
  const hi = b == null ? DEFAULT_CUTS[1] : Math.max(0, Math.min(100, b));
  return lo <= hi ? [lo, hi] : [hi, lo];
}

export function groupCount(groupMode, scored, size) {
  return groupMode === "mixed" ? Math.max(1, Math.ceil(scored.length / Math.max(2, size))) : 3;
}

/**
 * Assigns every scored row to a group index.
 * "level": Support / On-level / Extension from the cut scores.
 * "mixed": snake-drafts students sorted by WIDA level, then by percent, so every group gets both
 *          higher and lower proficiency and both higher and lower check results.
 */
export function autoGroups({ rows, mode, max, groupMode, cuts, size }) {
  const scored = rows.map((r) => ({ ...r, pct: pctOf(r, mode, max) })).filter((r) => r.pct != null);
  const assign = {};
  if (groupMode === "mixed") {
    const k = groupCount(groupMode, scored, size);
    const order = [...scored].sort(
      (a, b) => (b.wida || 0) - (a.wida || 0) || b.pct - a.pct || a.name.localeCompare(b.name),
    );
    order.forEach((r, i) => {
      const lap = Math.floor(i / k);
      const pos = i % k;
      assign[r.id] = lap % 2 === 0 ? pos : k - 1 - pos;
    });
    return { assign, count: k, scored };
  }
  for (const r of scored) assign[r.id] = tierOf(r.pct, cuts);
  return { assign, count: 3, scored };
}

/** Teacher moves win over the automatic assignment, as long as the group still exists. */
export function applyMoves(assign, moves, count) {
  const out = { ...assign };
  for (const [id, g] of Object.entries(moves || {})) {
    if (id in out && Number.isInteger(g) && g >= 0 && g < count) out[id] = g;
  }
  return out;
}

export function buildGroups({ rows, assign, count, mode, max }) {
  const groups = Array.from({ length: count }, () => []);
  for (const r of rows) {
    if (!(r.id in assign)) continue;
    groups[assign[r.id]].push({ ...r, pct: pctOf(r, mode, max) });
  }
  for (const g of groups)
    g.sort(
      (a, b) => a.pct - b.pct || (a.wida || 0) - (b.wida || 0) || a.name.localeCompare(b.name),
    );
  return groups;
}

export const averagePct = (rows, mode, max) => {
  const p = rows.map((r) => pctOf(r, mode, max)).filter((x) => x != null);
  return p.length ? Math.round(p.reduce((a, b) => a + b, 0) / p.length) : null;
};

export function scoreLabel(row, mode, max) {
  const pct = pctOf(row, mode, max);
  if (pct == null) return "";
  return mode === "level"
    ? LEVELS.find((l) => l.value === row.level).label
    : `${row.score}/${max} (${Math.round(pct)}%)`;
}

/**
 * Pasted results. Each line is "Name, 3", "Name<TAB>3", or just "3" (the next student in roster order).
 * Returns entries [{ name?, score }] and the lines that held no usable number.
 */
export function parseScoreLines(text, max) {
  const entries = [];
  const bad = [];
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const cells = line.split(/\t|,|;/).map((c) => c.trim());
    const last = cells.at(-1).replace(/%$/, "");
    const score = /^\d+(\.\d+)?$/.test(last) ? Number(last) : null;
    if (score == null || (max > 0 && score > max)) {
      bad.push(line);
      continue;
    }
    const name = clean(cells.slice(0, -1).join(", "));
    entries.push(name ? { name, score } : { score });
  }
  return { entries, bad };
}

/** Applies parsed entries: matches by name (or roster order when a line has no name), adds unknown names. */
export function applyScores(rows, entries) {
  const out = rows.map((r) => ({ ...r }));
  let nextBlank = 0;
  let added = 0;
  for (const e of entries) {
    let row;
    if (e.name) {
      row = out.find((r) => nameKey(r.name) === nameKey(e.name));
      if (!row) {
        row = { id: newId(out), name: e.name, wida: 0, lang: "", score: null, level: null };
        out.push(row);
        added++;
      }
    } else {
      while (nextBlank < out.length && out[nextBlank].scoreSet) nextBlank++;
      row = out[nextBlank++];
      if (!row) continue;
    }
    row.score = e.score;
    row.scoreSet = true;
  }
  for (const r of out) delete r.scoreSet;
  return { rows: out, added };
}

export function newId(rows) {
  const taken = new Set(rows.map((r) => r.id));
  let i = rows.length + 1;
  while (taken.has(`n${i}`)) i++;
  return `n${i}`;
}

/** Roster rows for the check: keeps results for names already on the list. */
export function rowsFromRoster(students, existing = []) {
  const byName = new Map(existing.map((r) => [nameKey(r.name), r]));
  return students.map((s) => {
    const old = byName.get(nameKey(s.name));
    return {
      id: old?.id || s.id,
      name: s.name,
      wida: s.wida || 0,
      lang: s.lang || "",
      score: old?.score ?? null,
      level: old?.level ?? null,
    };
  });
}

// ── Compare ────────────────────────────────────────────────────────────────
/** Compares a snapshot with an earlier one: class average, and who moved between Support / On-level / Extension. */
export function compareSnapshots(prev, cur) {
  const pctPrev = new Map(prev.rows.map((r) => [nameKey(r.name), pctOf(r, prev.mode, prev.max)]));
  const moves = [];
  const added = [];
  const same = [];
  for (const r of cur.rows) {
    const now = pctOf(r, cur.mode, cur.max);
    if (now == null) continue;
    const before = pctPrev.get(nameKey(r.name));
    if (before == null) {
      added.push(r.name);
      continue;
    }
    const from = tierOf(before, normalizeCuts(prev.cuts));
    const to = tierOf(now, normalizeCuts(cur.cuts));
    (from === to ? same : moves).push({ name: r.name, from, to, change: Math.round(now - before) });
  }
  const a0 = averagePct(prev.rows, prev.mode, prev.max);
  const a1 = averagePct(cur.rows, cur.mode, cur.max);
  return {
    avgPrev: a0,
    avgCur: a1,
    delta: a0 == null || a1 == null ? null : a1 - a0,
    up: moves.filter((m) => m.to > m.from),
    down: moves.filter((m) => m.to < m.from),
    same,
    added,
  };
}

/** The earlier snapshot to compare with: the latest on an earlier date with the same title, else the latest earlier check. */
export function previousSnapshot(snaps, cur) {
  const earlier = snaps.filter((s) => s.id !== cur.id && s.date < cur.date).sort((a, b) => (a.date === b.date ? a.savedAt - b.savedAt : a.date < b.date ? -1 : 1));
  const sameTitle = earlier.filter((s) => nameKey(s.title) === nameKey(cur.title));
  return (sameTitle.length ? sameTitle : earlier).at(-1) || null;
}

// ── Text and CSV ───────────────────────────────────────────────────────────
export function groupNames(groupMode, count) {
  return groupMode === "mixed"
    ? Array.from({ length: count }, (_, i) => `Group ${i + 1}`)
    : TIER_NAMES;
}

export function rostersText({ title, date, names, groups, notes }) {
  const lines = [`${title || "Quick check"} (${date})`, ""];
  groups.forEach((g, i) => {
    lines.push(`${names[i].toUpperCase()}${g.length ? ` (${g.length})` : ""}:`);
    lines.push(g.length ? g.map((r) => r.name).join(", ") : "No students");
    if (notes?.[i]) lines.push(`Plan: ${notes[i]}`);
    lines.push("");
  });
  return `${lines.join("\n").trim()}\n`;
}

function cell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows) {
  return `${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}

export function snapshotCsvRows(snap, groupOfId, names) {
  const rows = [
    ["Check", "Date", "Student", "WIDA level", "Home language", "Result", "Percent", "Group"],
  ];
  for (const r of snap.rows) {
    const pct = pctOf(r, snap.mode, snap.max);
    if (pct == null) continue;
    rows.push([
      snap.title,
      snap.date,
      r.name,
      r.wida || "",
      r.lang || "",
      scoreLabel(r, snap.mode, snap.max),
      Math.round(pct),
      names[groupOfId[r.id]] ?? "",
    ]);
  }
  return rows;
}

// ── Stored draft and snapshots ─────────────────────────────────────────────
export function blankDraft(date = today()) {
  return {
    title: "",
    date,
    mode: "level",
    max: 4,
    groupMode: "level",
    size: 4,
    cuts: [...DEFAULT_CUTS],
    rows: [],
    moves: {},
    notes: [...DEFAULT_PLANS],
  };
}

export function normalizeRow(r) {
  const wida = Number(r?.wida);
  const level = Number(r?.level);
  return {
    id: clean(r?.id, 40) || "x",
    name: clean(r?.name),
    wida: Number.isInteger(wida) && wida >= 1 && wida <= 6 ? wida : 0,
    lang: clean(r?.lang, 40),
    score: num(r?.score),
    level: [1, 2, 3].includes(level) ? level : null,
  };
}

export function normalizeDraft(raw) {
  const base = blankDraft();
  if (!raw || typeof raw !== "object") return base;
  const seen = new Set();
  const rows = (Array.isArray(raw.rows) ? raw.rows : [])
    .map(normalizeRow)
    .filter((r) => r.name && !seen.has(r.id) && seen.add(r.id));
  return {
    title: clean(raw.title, 80),
    date: /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : base.date,
    mode: raw.mode === "score" ? "score" : "level",
    max: num(raw.max) > 0 ? Number(raw.max) : base.max,
    groupMode: raw.groupMode === "mixed" ? "mixed" : "level",
    size: Math.max(2, Math.min(12, Math.round(num(raw.size) || base.size))),
    cuts: normalizeCuts(raw.cuts),
    rows,
    moves: raw.moves && typeof raw.moves === "object" ? raw.moves : {},
    notes: [0, 1, 2].map((i) =>
      typeof raw.notes?.[i] === "string" ? clean(raw.notes[i], 400) : DEFAULT_PLANS[i],
    ),
  };
}

export function normalizeStore(raw) {
  const snaps = (Array.isArray(raw?.snaps) ? raw.snaps : [])
    .filter((s) => s && typeof s.id === "string")
    .map((s) => ({ ...normalizeDraft(s), id: s.id, savedAt: Number(s.savedAt) || 0 }));
  return { v: 1, draft: normalizeDraft(raw?.draft), snaps };
}
