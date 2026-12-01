// Classroom evidence: storage helpers, validation, cycles, timelines, cycle comparison and the feedback loop
// (pure, no DOM). Reminders live in evidence-reminders.js and fabricated demo data in evidence-demo.js. Classroom evidence is kept apart from official ACCESS scores: nothing here reads,
// converts or compares an ACCESS level or scale score.
//
// Storage contract (ws.state):
//   evidence:  { [studentId]: [ entry ] }
//   cycles:    { [id]: { id, label, studentIds[], startDate, reviewDate, focus:{domain,klu?}, status } }
//   reminders: [ { id, studentId | groupId, dueDate, kind, text, done } ]
//   feedbackLoops (this module only): { "<studentId>|<objectiveId>": { response, feedback, planUpdated } } dates or null
// Every writer returns a NEW state and leaves its input untouched.
import { criterionIds, rubricById } from "./evidence-rubrics.js";
import { mean } from "./evidence-stats.js";

export const DOMAINS = Object.freeze(["Listening", "Speaking", "Reading", "Writing"]);
export const ENTRY_KINDS = Object.freeze([
  "writing",
  "speaking",
  "reading",
  "listening",
  "discussion",
  "objective",
  "independent",
  "note",
]);
export const ATTEMPTS = Object.freeze(["first", "revised", "independent"]);
export const SUPPORT_LEVELS = Object.freeze(["high", "some", "none"]);
export const CYCLE_STATUSES = Object.freeze(["planned", "active", "reviewed"]);
export const REMINDER_KINDS = Object.freeze(["reassess", "review", "collect"]);
export const MAX_NOTE = 1000;
export const CYCLE_DAYS = 14;
export const CADENCE_DAYS = 28;

const DAY_MS = 864e5;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const has = (o, k) => Object.hasOwn(o, k);
export const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const idOrNull = (v) => (typeof v === "string" && v.trim() && v.length <= 80 ? v.trim() : null);

// ---------- dates ----------
export const isIsoDate = (v) => {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === v;
};
/** 'YYYY-MM-DD' from a Date (local calendar day) or a valid ISO string. */
export function asIso(d) {
  if (typeof d === "string") return d.slice(0, 10);
  const x = d instanceof Date ? d : new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}
export const addDays = (iso, n) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (a, b) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);

let idSeq = 0;
export const defaultId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${(++idSeq).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---------- entries ----------
/**
 * Validate and normalize one evidence entry. `strict` (new input) requires every rubric criterion to be a
 * score 1-4 or an explicit null ("not seen"); lenient mode (stored data) treats a missing criterion as not
 * seen and drops anything it cannot trust instead of failing.
 * Returns { ok, errors, entry }.
 */
export function validateEntry(
  raw,
  { today = new Date(), strict = true, makeId = () => defaultId("ev") } = {},
) {
  const errors = [];
  const fail = (m) => errors.push(m);
  if (!isObj(raw)) return { ok: false, errors: ["Entry must be an object."], entry: null };
  const t = asIso(today);

  const date = raw.date;
  if (!isIsoDate(date)) fail("Date must be a real date written YYYY-MM-DD.");
  else if (strict && date > addDays(t, 1)) fail("Date cannot be more than a day in the future.");

  const domain = raw.domain;
  if (!DOMAINS.includes(domain)) fail(`Domain must be one of ${DOMAINS.join(", ")}.`);

  let rubric = null;
  const rb = isObj(raw.rubric) ? rubricById(raw.rubric.id) : null;
  if (raw.rubric != null) {
    if (!rb) {
      if (strict) fail("Unknown rubric.");
    } else {
      const given = isObj(raw.rubric.scores) ? raw.rubric.scores : {};
      if (!isObj(raw.rubric.scores) && strict) fail("Rubric scores are missing.");
      const scores = {};
      for (const key of Object.keys(given))
        if (!criterionIds(rb.id).includes(key) && strict)
          fail(`"${key}" is not a criterion of this rubric.`);
      for (const c of rb.criteria) {
        if (!has(given, c.id)) {
          if (strict) fail(`Score "${c.label}" 1 to 4, or mark it not seen.`);
          continue;
        }
        const v = given[c.id];
        if (v === null) continue;
        if (Number.isInteger(v) && v >= 1 && v <= 4) scores[c.id] = v;
        else if (strict) fail(`"${c.label}" must be a whole number from 1 to 4, or not seen.`);
      }
      if (!Object.keys(scores).length) {
        if (strict) fail("Score at least one criterion.");
      } else rubric = { id: rb.id, scores };
      if (rb.domain && DOMAINS.includes(domain) && rb.domain !== domain)
        fail(`This rubric is a ${rb.domain} rubric.`);
    }
  }

  const noteIn = typeof raw.note === "string" ? raw.note.trim() : "";
  if (noteIn.length > MAX_NOTE && strict) fail(`Note is longer than ${MAX_NOTE} characters.`);
  const note = noteIn.slice(0, MAX_NOTE);
  if (!rubric && !note) fail("Add a rubric score or a note.");

  let kind = raw.kind;
  if (kind == null || kind === "") kind = rb?.kind || "note";
  if (!ENTRY_KINDS.includes(kind)) {
    if (strict) fail(`Kind must be one of ${ENTRY_KINDS.join(", ")}.`);
    kind = rb?.kind || "note";
  }
  const enumOrNull = (v, list, label) => {
    if (v == null || v === "") return null;
    if (list.includes(v)) return v;
    if (strict) fail(`${label} must be one of ${list.join(", ")}.`);
    return null;
  };
  const attempt = enumOrNull(raw.attempt, ATTEMPTS, "Attempt");
  const supportLevel = enumOrNull(raw.supportLevel, SUPPORT_LEVELS, "Support level");

  if (errors.length) return { ok: false, errors, entry: null };
  return {
    ok: true,
    errors: [],
    entry: {
      id: typeof raw.id === "string" && raw.id ? raw.id : makeId(),
      date,
      domain,
      kind,
      rubric,
      note,
      objectiveId: idOrNull(raw.objectiveId),
      cycleId: idOrNull(raw.cycleId),
      attempt,
      supportLevel,
      sourceNote: str(raw.sourceNote, 200),
    },
  };
}

/** Normalize a stored evidence map; entries that cannot be trusted are dropped (counted in `dropped`). */
export function normalizeEvidence(map, opts = {}) {
  const out = {};
  let dropped = 0;
  if (!isObj(map)) return { evidence: out, dropped };
  for (const [sid, list] of Object.entries(map)) {
    if (!Array.isArray(list)) continue;
    const clean = [];
    const seen = new Set();
    for (const raw of list) {
      const r = validateEntry(raw, { ...opts, strict: false });
      if (!r.ok || seen.has(r.entry.id)) {
        dropped++;
        continue;
      }
      seen.add(r.entry.id);
      clean.push(r.entry);
    }
    out[sid] = clean;
  }
  return { evidence: out, dropped };
}

export const evidenceOf = (state, studentId) =>
  normalizeEvidence({ [studentId]: state?.evidence?.[studentId] || [] }).evidence[studentId];

const withEvidence = (state, studentId, list) => ({
  ...state,
  evidence: { ...(state?.evidence || {}), [studentId]: list },
});

/** Add one entry. Returns { ok, errors, state, entry }; `state` is unchanged when not ok. */
export function addEvidence(state, studentId, raw, opts = {}) {
  if (typeof studentId !== "string" || !studentId)
    return { ok: false, errors: ["Choose a student."], state, entry: null };
  const r = validateEntry(raw, { ...opts, strict: true });
  if (!r.ok) return { ...r, state };
  const list = state?.evidence?.[studentId] || [];
  if (list.some((e) => e?.id === r.entry.id))
    return { ok: false, errors: ["An entry with this id already exists."], state, entry: null };
  return {
    ok: true,
    errors: [],
    state: withEvidence(state, studentId, [...list, r.entry]),
    entry: r.entry,
  };
}

/** Entry in input form: every rubric criterion present (null = not seen) so it can be re-validated strictly. */
const toInput = (e) => ({
  ...e,
  rubric: e.rubric
    ? {
        id: e.rubric.id,
        scores: Object.fromEntries(
          criterionIds(e.rubric.id).map((c) => [c, e.rubric.scores[c] ?? null]),
        ),
      }
    : null,
});

export function updateEvidence(state, studentId, entryId, patch, opts = {}) {
  const list = state?.evidence?.[studentId] || [];
  const idx = list.findIndex((e) => e?.id === entryId);
  if (idx < 0) return { ok: false, errors: ["Entry not found."], state, entry: null };
  const current = evidenceOf(state, studentId).find((e) => e.id === entryId);
  if (!current) return { ok: false, errors: ["Entry could not be read."], state, entry: null };
  const merged = { ...toInput(current), ...(isObj(patch) ? patch : {}), id: entryId };
  const r = validateEntry(merged, { ...opts, strict: true });
  if (!r.ok) return { ...r, state };
  const next = list.map((e, i) => (i === idx ? r.entry : e));
  return { ok: true, errors: [], state: withEvidence(state, studentId, next), entry: r.entry };
}

export function removeEvidence(state, studentId, entryId) {
  const list = state?.evidence?.[studentId] || [];
  if (!list.some((e) => e?.id === entryId))
    return { ok: false, errors: ["Entry not found."], state, entry: null };
  return {
    ok: true,
    errors: [],
    state: withEvidence(
      state,
      studentId,
      list.filter((e) => e?.id !== entryId),
    ),
    entry: null,
  };
}

// ---------- cycles ----------
export function normalizeCycle(raw) {
  if (!isObj(raw)) return null;
  const label = str(raw.label, 80);
  const studentIds = Array.isArray(raw.studentIds)
    ? [...new Set(raw.studentIds.filter((x) => typeof x === "string" && x))]
    : [];
  if (!raw.id || typeof raw.id !== "string" || !label || !studentIds.length) return null;
  if (!isIsoDate(raw.startDate) || !isIsoDate(raw.reviewDate) || raw.reviewDate < raw.startDate)
    return null;
  const f = isObj(raw.focus) ? raw.focus : {};
  const focus = { domain: DOMAINS.includes(f.domain) ? f.domain : null };
  if (typeof f.klu === "string" && f.klu) focus.klu = f.klu.slice(0, 40);
  return {
    id: raw.id,
    label,
    studentIds,
    startDate: raw.startDate,
    reviewDate: raw.reviewDate,
    focus,
    status: CYCLE_STATUSES.includes(raw.status) ? raw.status : "planned",
  };
}

export const cyclesOf = (state) =>
  Object.values(isObj(state?.cycles) ? state.cycles : {})
    .map(normalizeCycle)
    .filter(Boolean)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id));

/** Add or replace a cycle. Returns { ok, errors, state, cycle }. */
export function upsertCycle(state, raw, { makeId = () => defaultId("cy") } = {}) {
  const errors = [];
  if (!isObj(raw)) return { ok: false, errors: ["Cycle must be an object."], state, cycle: null };
  if (!str(raw.label, 80)) errors.push("Give the cycle a label.");
  if (!Array.isArray(raw.studentIds) || !raw.studentIds.length)
    errors.push("Choose at least one student.");
  if (!isIsoDate(raw.startDate)) errors.push("Start date must be a real date.");
  if (!isIsoDate(raw.reviewDate)) errors.push("Review date must be a real date.");
  else if (isIsoDate(raw.startDate) && raw.reviewDate < raw.startDate)
    errors.push("Review date cannot be before the start date.");
  if (raw.focus?.domain && !DOMAINS.includes(raw.focus.domain))
    errors.push("Focus domain is not valid.");
  if (errors.length) return { ok: false, errors, state, cycle: null };
  const cycle = normalizeCycle({ ...raw, id: raw.id || makeId() });
  return {
    ok: true,
    errors: [],
    state: { ...state, cycles: { ...(state?.cycles || {}), [cycle.id]: cycle } },
    cycle,
  };
}

/** The cycle covering `date` for a student (active first, then the latest start), or null. */
export function cycleFor(state, studentId, date) {
  const hits = cyclesOf(state).filter(
    (c) => c.studentIds.includes(studentId) && c.startDate <= date && date <= c.reviewDate,
  );
  return (
    hits.sort(
      (a, b) =>
        (b.status === "active") - (a.status === "active") || b.startDate.localeCompare(a.startDate),
    )[0] || null
  );
}

// ---------- timeline and series ----------
const domainRank = (d) => DOMAINS.indexOf(d);
const rubricMean = (e) => {
  const v = Object.values(e.rubric?.scores || {});
  return v.length ? mean(v) : null;
};

/** Entries for one student, sorted by date, then domain, kind and id. `mean` is null (never 0) when unscored. */
export function timeline(state, studentId, { domain, kind, rubricId, cycleId, from, to } = {}) {
  return evidenceOf(state, studentId)
    .filter(
      (e) =>
        (!domain || e.domain === domain) &&
        (!kind || e.kind === kind) &&
        (!rubricId || e.rubric?.id === rubricId) &&
        (!cycleId || e.cycleId === cycleId) &&
        (!from || e.date >= from) &&
        (!to || e.date <= to),
    )
    .map((e) => ({
      ...e,
      mean: rubricMean(e),
      scoredCount: Object.keys(e.rubric?.scores || {}).length,
    }))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        domainRank(a.domain) - domainRank(b.domain) ||
        a.kind.localeCompare(b.kind) ||
        a.id.localeCompare(b.id),
    );
}

/** Per-criterion points for ONE rubric. A criterion left unscored on a date has no point (a gap, not a zero). */
export function perCriterionSeries(state, studentId, rubricId, filters = {}) {
  const rb = rubricById(rubricId);
  if (!rb) return { rubric: null, criteria: [], entries: 0 };
  const rows = timeline(state, studentId, { ...filters, rubricId });
  return {
    rubric: rb,
    entries: rows.length,
    criteria: rb.criteria.map((c) => ({
      id: c.id,
      label: c.label,
      points: rows
        .filter((e) => Number.isInteger(e.rubric.scores[c.id]))
        .map((e) => ({ date: e.date, score: e.rubric.scores[c.id], entryId: e.id })),
      missingDates: rows.filter((e) => !Number.isInteger(e.rubric.scores[c.id])).map((e) => e.date),
    })),
  };
}

// ---------- cycle comparison ----------
const SAME = 0.05;
const meanOrNull = (v) => (v.length ? mean(v) : null);

/** Compare a student's evidence in two cycles, same rubric to same rubric only. Never merges rubrics. */
export function cycleComparison(state, studentId, cycleIdA, cycleIdB) {
  const cycles = new Map(cyclesOf(state).map((c) => [c.id, c]));
  const a = cycles.get(cycleIdA);
  const b = cycles.get(cycleIdB);
  const result = {
    comparable: false,
    reasons: [],
    cycleA: a || null,
    cycleB: b || null,
    comparisons: [],
    onlyA: [],
    onlyB: [],
  };
  const no = (m) => result.reasons.push(m);
  if (!a || !b) no("Choose two cycles.");
  else if (a.id === b.id) no("Choose two different cycles.");
  if (result.reasons.length) return result;
  for (const [c, name] of [
    [a, "first"],
    [b, "second"],
  ])
    if (!c.studentIds.includes(studentId)) no(`This student is not in the ${name} cycle.`);
  const rowsA = timeline(state, studentId, { cycleId: a.id }).filter((e) => e.rubric);
  const rowsB = timeline(state, studentId, { cycleId: b.id }).filter((e) => e.rubric);
  if (!rowsA.length) no(`No rubric scores are tagged to "${a.label}" for this student.`);
  if (!rowsB.length) no(`No rubric scores are tagged to "${b.label}" for this student.`);
  if (result.reasons.length) return result;
  const idsA = [...new Set(rowsA.map((e) => e.rubric.id))];
  const idsB = [...new Set(rowsB.map((e) => e.rubric.id))];
  const shared = idsA.filter((id) => idsB.includes(id));
  result.onlyA = idsA.filter((id) => !shared.includes(id));
  result.onlyB = idsB.filter((id) => !shared.includes(id));
  if (!shared.length) {
    no(
      "The two cycles were scored with different rubrics, and different rubrics are never compared. Score the same rubric in both cycles to compare them.",
    );
    return result;
  }
  result.comparable = true;
  for (const id of shared) {
    const rb = rubricById(id);
    const side = (rows, cid) =>
      rows
        .filter((e) => e.rubric.id === id)
        .flatMap((e) => (Number.isInteger(e.rubric.scores[cid]) ? [e.rubric.scores[cid]] : []));
    const crit = rb.criteria.map((c) => {
      const sa = side(rowsA, c.id);
      const sb = side(rowsB, c.id);
      const ma = meanOrNull(sa);
      const mb = meanOrNull(sb);
      return {
        id: c.id,
        label: c.label,
        a: { mean: ma, n: sa.length },
        b: { mean: mb, n: sb.length },
        diff: ma != null && mb != null ? mb - ma : null,
      };
    });
    const nA = rowsA.filter((e) => e.rubric.id === id).length;
    const nB = rowsB.filter((e) => e.rubric.id === id).length;
    const both = crit.filter((c) => c.diff != null);
    const overall = both.length ? mean(both.map((c) => c.diff)) : null;
    const words =
      overall == null
        ? "These cycles have no criterion scored in both."
        : Math.abs(overall) <= SAME
          ? "The averages are about the same."
          : overall > 0
            ? "Averages are higher in the second cycle."
            : "Averages are lower in the second cycle.";
    result.comparisons.push({
      rubricId: id,
      title: rb.title,
      nA,
      nB,
      criteria: crit,
      overallDiff: overall,
      summary: `${words} Based on ${nA} entr${nA === 1 ? "y" : "ies"} in the first cycle and ${nB} in the second.${nA < 3 || nB < 3 ? " With so few entries, treat this as a starting point for a conversation." : ""}`,
    });
  }
  return result;
}

// ---------- feedback loop ----------
export const LOOP_STAGES = Object.freeze([
  ["evidence", "Evidence of the need recorded"],
  ["response", "Instructional response planned"],
  ["attempt", "Student first attempt recorded"],
  ["feedback", "Feedback given"],
  ["revision", "Student revision recorded"],
  ["independent", "New independent attempt recorded"],
  ["planning", "Planning updated"],
]);
const LOOP_KEYS = ["response", "feedback", "planUpdated"];
const loopKey = (sid, oid) => `${sid}|${oid}`;

/** Record (or clear with null) the date of a loop step the entries cannot show: response, feedback, planUpdated. */
export function setLoopStep(state, studentId, objectiveId, step, date) {
  if (!LOOP_KEYS.includes(step) || !studentId || !objectiveId)
    return { ok: false, errors: ["Unknown loop step."], state };
  if (date !== null && !isIsoDate(date))
    return { ok: false, errors: ["Date must be a real date."], state };
  const k = loopKey(studentId, objectiveId);
  const cur = state?.feedbackLoops?.[k] || { response: null, feedback: null, planUpdated: null };
  return {
    ok: true,
    errors: [],
    state: {
      ...state,
      feedbackLoops: { ...(state?.feedbackLoops || {}), [k]: { ...cur, [step]: date } },
    },
  };
}

export function objectivesOf(state, studentId) {
  const fromEntries = evidenceOf(state, studentId)
    .map((e) => e.objectiveId)
    .filter(Boolean);
  const fromLoops = Object.keys(state?.feedbackLoops || {})
    .filter((k) => k.startsWith(`${studentId}|`))
    .map((k) => k.slice(studentId.length + 1));
  return [...new Set([...fromEntries, ...fromLoops])].sort();
}

/**
 * Where one objective is in the loop: Evidence, instructional response, student attempt, feedback, revision,
 * new independent attempt, updated planning. `next` is the first stage not yet done; `missing` lists every
 * stage not done; `outOfOrder` flags later work recorded before an earlier step.
 */
export function feedbackCycleStatus(state, studentId, objectiveId) {
  const rows = evidenceOf(state, studentId).filter((e) => e.objectiveId === objectiveId);
  const loop = state?.feedbackLoops?.[loopKey(studentId, objectiveId)] || {};
  const firsts = rows.filter((e) => e.attempt === "first");
  const revs = rows.filter((e) => e.attempt === "revised");
  const inds = rows.filter((e) => e.attempt === "independent");
  const unsupported = inds.filter((e) => !e.supportLevel || e.supportLevel === "none");
  const done = {
    evidence: [
      rows.length > 0,
      rows.length
        ? `${rows.length} entr${rows.length === 1 ? "y" : "ies"} for this objective.`
        : "Record at least one entry that shows the need for this objective.",
    ],
    response: [
      Boolean(loop.response),
      loop.response
        ? `Planned on ${loop.response}.`
        : "Record the lesson or support you planned in response.",
    ],
    attempt: [
      firsts.length > 0,
      firsts.length
        ? `First attempt on ${firsts[0].date}.`
        : "Record the student's first attempt (attempt: first).",
    ],
    feedback: [
      Boolean(loop.feedback),
      loop.feedback ? `Feedback given on ${loop.feedback}.` : "Record when feedback was given.",
    ],
    revision: [
      revs.length > 0,
      revs.length
        ? `Revision on ${revs.at(-1).date}.`
        : "Record the student's revision (attempt: revised).",
    ],
    independent: [
      unsupported.length > 0,
      unsupported.length
        ? `Independent attempt on ${unsupported.at(-1).date}.`
        : inds.length
          ? "An independent attempt was recorded with support. Record one with no support."
          : "Record a new independent attempt with no support.",
    ],
    planning: [
      Boolean(loop.planUpdated),
      loop.planUpdated
        ? `Plan updated on ${loop.planUpdated}.`
        : "Update the plan using what the new attempt showed.",
    ],
  };
  const stages = LOOP_STAGES.map(([id, label]) => ({
    id,
    label,
    done: done[id][0],
    detail: done[id][1],
  }));
  const firstOpen = stages.findIndex((s) => !s.done);
  const next = firstOpen < 0 ? null : stages[firstOpen].id;
  const outOfOrder =
    firstOpen < 0
      ? []
      : stages
          .slice(firstOpen + 1)
          .filter((s) => s.done)
          .map((s) => s.id);
  return {
    objectiveId,
    stages,
    next,
    complete: next === null,
    missing: stages.filter((s) => !s.done).map((s) => s.label),
    outOfOrder,
    summary:
      next === null
        ? "The loop is complete for this objective."
        : `Next: ${stages[firstOpen].label.toLowerCase()}. ${stages[firstOpen].detail}`,
  };
}

