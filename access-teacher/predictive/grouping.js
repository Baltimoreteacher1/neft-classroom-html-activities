// Flexible grouping. Pure and deterministic: no DOM, no randomness, no external dependencies.
//
// Students are grouped on (a) the chosen domain's most recent reported level, compared only with students whose
// result shares a grade cluster, assessment family and score version, (b) teacher-confirmed focus tags and
// (c) classroom rubric evidence. Never on an overall level, never on protected attributes, never on a raw
// cross-grade level comparison. Groups are named by instructional focus. They are temporary: every group
// carries a reassess date and the plan always says to regroup after the cycle.
//
// Method: students joined by `together` form units. Locked units are placed first. Empty groups are seeded by
// farthest-first selection, the rest join the nearest group that has room, a repair pass fills groups below the
// minimum, then best-improvement moves and swaps lower the within-group distance. Locks, `separate`, `together`
// and size limits are hard constraints. Any constraint that cannot be met is reported in `warnings`.
import {
  DEFAULT_KLU,
  DOMAIN_LIST,
  FOCUS,
  FOCUS_ORDER,
  gradeClusterOf,
  KLUS,
} from "./instruction-data.js";
import {
  addDays,
  focusOfText,
  languageObjectiveFor,
  MIN_RUBRIC_ITEMS,
  recommendOne,
  resourcesFor,
  summarizeEvidence,
} from "./instruction.js";
import { recordsOf } from "./records.js";
import { familyOf, LEVEL_WORDS } from "./rules.js";

export const GROUPING_VERSION = "2026-12-01.1";
export const DEFAULT_CONSTRAINTS = Object.freeze({
  minSize: 2,
  maxSize: 5,
  groupCount: null,
  minutesAvailable: 20,
});
export const CYCLE_DAYS = 14;
const NEUTRAL = 0.5;
const W = { level: 1, evidence: 1.5, focus: 2 };
const EPS = 1e-9;

const median = (xs) => {
  const a = xs.filter(Number.isFinite).sort((p, q) => p - q);
  if (!a.length) return null;
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

/** Normalise teacher input into usable constraints (clamped, integers). */
export function normalizeConstraints(c = {}) {
  const minSize = Math.max(1, Math.floor(Number(c.minSize) || DEFAULT_CONSTRAINTS.minSize));
  const maxSize = Math.max(minSize, Math.floor(Number(c.maxSize) || DEFAULT_CONSTRAINTS.maxSize));
  const gc = Math.floor(Number(c.groupCount));
  return {
    minSize,
    maxSize,
    groupCount: Number.isFinite(gc) && gc >= 1 ? gc : null,
    minutesAvailable: Math.max(
      0,
      Math.floor(Number(c.minutesAvailable ?? DEFAULT_CONSTRAINTS.minutesAvailable)) || 0,
    ),
    locks: { ...(c.locks || {}) },
    separate: (c.separate || []).filter((p) => Array.isArray(p) && p.length === 2 && p[0] !== p[1]),
    together: (c.together || []).filter((p) => Array.isArray(p) && p.length === 2 && p[0] !== p[1]),
  };
}

/** Focus keys from teacher-confirmed tags: state.skillTags[id] or state.notes[id].skillTags (arrays of text). */
export function tagsFromState(state, ids) {
  const out = {};
  for (const id of ids) {
    const raw = state?.skillTags?.[id] ?? state?.notes?.[id]?.skillTags;
    if (Array.isArray(raw)) out[id] = raw.map(String);
  }
  return out;
}
const focusOfTag = (t) => (FOCUS[t] ? t : focusOfText(t));

/**
 * What the grouping may know about one student for one domain. The level is the most recent reported domain
 * level; `cohort` names the grade cluster, assessment family and score versions that level may be compared in.
 */
export function profileOf(student, domain, { evidence = {}, tags = {} } = {}) {
  const anchor =
    recordsOf(student)
      .filter((r) => r.domains[domain]?.level != null)
      .at(-1) || null;
  const cluster = anchor ? gradeClusterOf(anchor.grade) : null;
  const cohort =
    anchor && cluster
      ? `${familyOf(anchor.assessmentType)}|${anchor.scaleVersion}|${anchor.levelVersion}|${cluster}`
      : null;
  const summary = summarizeEvidence(evidence[student.id], domain);
  const n = summary.criteria.reduce((s, c) => s + c.n, 0);
  const evMean = n ? summary.criteria.reduce((s, c) => s + c.mean * c.n, 0) / n / 4 : null;
  const tagKeys = [...new Set((tags[student.id] || []).map(focusOfTag).filter(Boolean))].sort(
    (a, b) => FOCUS_ORDER.indexOf(a) - FOCUS_ORDER.indexOf(b),
  );
  const evidenceFocus =
    summary.lowest && summary.rubricN >= MIN_RUBRIC_ITEMS ? focusOfText(summary.lowest.name) : null;
  return {
    id: student.id,
    name: student.name,
    level: anchor ? anchor.domains[domain].level : null,
    grade: anchor?.grade ?? null,
    cluster,
    cohort,
    cohortWords: anchor
      ? `${familyOf(anchor.assessmentType)} ${anchor.academicYear}, ${LEVEL_WORDS[anchor.levelVersion] || anchor.levelVersion}${cluster ? `, grade cluster ${cluster}` : ", grade not recorded"}`
      : null,
    verified: anchor ? anchor.sourceVerified : true,
    summary,
    evMean,
    focusKey: tagKeys[0] || evidenceFocus || null,
    focusBasis: tagKeys[0] ? "tag" : evidenceFocus ? "evidence" : null,
  };
}

/** Distance in [0,1] between two profiles. Only comparable parts count; no shared part gives a neutral 0.5. */
export function distance(a, b) {
  const parts = [];
  if (a.cohort && a.cohort === b.cohort && a.level != null && b.level != null)
    parts.push([Math.abs(a.level - b.level) / 5, W.level]);
  if (a.evMean != null && b.evMean != null) parts.push([Math.abs(a.evMean - b.evMean), W.evidence]);
  if (a.focusKey && b.focusKey) parts.push([a.focusKey === b.focusKey ? 0 : 1, W.focus]);
  if (!parts.length) return NEUTRAL;
  return parts.reduce((s, [d, w]) => s + d * w, 0) / parts.reduce((s, [, w]) => s + w, 0);
}

const orderKey = (p) =>
  `${p.cohort || "~"}|${String(p.level == null ? 9 : p.level).padStart(4, "0")}|${p.id}`;
const byOrder = (P) => (a, b) =>
  orderKey(P[a]) < orderKey(P[b]) ? -1 : orderKey(P[a]) > orderKey(P[b]) ? 1 : 0;

/** Units: students bound by `together`. Returns { units: [{ids, lock}], warnings }. */
function buildUnits(ids, P, c, groupIds) {
  const warnings = [];
  const parent = new Map(ids.map((i) => [i, i]));
  const find = (x) =>
    parent.get(x) === x ? x : (parent.set(x, find(parent.get(x))), parent.get(x));
  for (const [a, b] of c.together) if (parent.has(a) && parent.has(b)) parent.set(find(a), find(b));
  const sets = new Map();
  for (const id of ids) {
    const r = find(id);
    if (!sets.has(r)) sets.set(r, []);
    sets.get(r).push(id);
  }
  const sep = new Set(c.separate.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  const units = [];
  for (const members of sets.values()) {
    const locks = [...new Set(members.map((m) => c.locks[m]).filter((g) => groupIds.includes(g)))];
    const clash = members.some((x) => members.some((y) => sep.has(`${x}|${y}`)));
    if (members.length > 1 && (locks.length > 1 || clash)) {
      warnings.push(
        `${members.map((m) => P[m].name).join(", ")} cannot stay together: ${clash ? "one of them is marked to be separated from another" : "they are locked to different groups"}. Locks and separations were kept.`,
      );
      for (const m of members)
        units.push({ ids: [m], lock: groupIds.includes(c.locks[m]) ? c.locks[m] : null });
    } else units.push({ ids: members, lock: locks[0] || null });
  }
  return { units, warnings };
}

/** Group count that honors the size limits where possible. */
function groupTotal(n, c, lockedMax) {
  const kMin = Math.max(1, Math.ceil(n / c.maxSize));
  const kMax = Math.max(kMin, Math.floor(n / c.minSize));
  let k = c.groupCount
    ? Math.min(c.groupCount, Math.max(1, n))
    : Math.round(n / ((c.minSize + c.maxSize) / 2));
  k = c.groupCount ? k : Math.min(kMax, Math.max(kMin, k));
  return Math.max(1, k, lockedMax);
}

function optimize(units, P, c, groupIds) {
  const D = new Map();
  const dist = (a, b) => {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!D.has(key)) D.set(key, distance(P[a], P[b]));
    return D.get(key);
  };
  const sepSet = new Set(c.separate.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  const sizeOf = (g) => g.reduce((s, u) => s + u.ids.length, 0);
  const idsOf = (g) => g.flatMap((u) => u.ids);
  const gcost = (members) => {
    let s = 0;
    for (let i = 0; i < members.length; i++)
      for (let j = i + 1; j < members.length; j++) s += dist(members[i], members[j]);
    return members.length > 1 ? s / (members.length - 1) : 0;
  };
  const fits = (unit, members) =>
    !unit.ids.some((x) => members.some((y) => sepSet.has(`${x}|${y}`)));
  const viol = (n) => Math.max(0, c.minSize - n) + Math.max(0, n - c.maxSize);
  const warnings = [];
  const groups = groupIds.map(() => []);
  const gi = (id) => groupIds.indexOf(id);
  const order = byOrder(P);
  const rank = new Map();
  [...units].sort((a, b) => order(a.ids[0], b.ids[0])).forEach((u, i) => rank.set(u, i));
  const sorted = [...units].sort((a, b) => rank.get(a) - rank.get(b));

  for (const u of sorted.filter((x) => x.lock)) groups[gi(u.lock)].push(u);
  const placed = () => groups.flat();
  const unitDist = (u, members) =>
    members.length
      ? members.reduce((s, m) => s + u.ids.reduce((t, x) => t + dist(x, m), 0) / u.ids.length, 0) /
        members.length
      : NEUTRAL;
  // Seed empty groups by farthest-first.
  for (let g = 0; g < groups.length; g++) {
    if (groups[g].length) continue;
    const pool = sorted.filter((u) => !u.lock && !placed().includes(u));
    if (!pool.length) break;
    const all = idsOf(placed());
    let best = pool[0];
    if (all.length) {
      let bestScore = -1;
      for (const u of pool) {
        const score = Math.min(
          ...all.map((m) => u.ids.reduce((t, x) => t + dist(x, m), 0) / u.ids.length),
        );
        if (score > bestScore + EPS) [best, bestScore] = [u, score];
      }
    }
    groups[g].push(best);
  }
  // Nearest group with room.
  // Larger units first, so a together pair is not left without room at the end.
  const rest = sorted.filter((x) => !placed().includes(x)).sort((a, b) => b.ids.length - a.ids.length || rank.get(a) - rank.get(b));
  for (const u of rest) {
    const open = groups
      .map((g, i) => ({ g, i }))
      .filter(({ g }) => sizeOf(g) + u.ids.length <= c.maxSize && fits(u, idsOf(g)));
    let pick;
    if (open.length) {
      const needy = open.filter(({ g }) => sizeOf(g) < c.minSize);
      const pool = needy.length ? needy : open;
      pick = pool.reduce((b, x) =>
        unitDist(u, idsOf(x.g)) < unitDist(u, idsOf(b.g)) - EPS ? x : b,
      );
    } else {
      pick = groups
        .map((g, i) => ({ g, i }))
        .filter(({ g }) => fits(u, idsOf(g)))
        .sort((a, b) => sizeOf(a.g) - sizeOf(b.g) || a.i - b.i)[0] || { g: groups[0], i: 0 };
      warnings.push(
        `${P[u.ids[0]].name} could not be placed within the maximum group size of ${c.maxSize}; group ${pick.i + 1} is over the limit.`,
      );
    }
    pick.g.push(u);
  }
  const totalViol = () => groups.reduce((s, g) => s + viol(sizeOf(g)), 0);
  const total = () => groups.reduce((s, g) => s + gcost(idsOf(g)), 0);
  // Repair groups under the minimum.
  for (let guard = 0; guard < 100; guard++) {
    const need = groups.findIndex((g) => sizeOf(g) < c.minSize && g.length >= 0);
    if (need < 0 || groups.length < 2) break;
    let best = null;
    for (let d = 0; d < groups.length; d++) {
      if (d === need) continue;
      for (const u of groups[d]) {
        if (u.lock || sizeOf(groups[d]) - u.ids.length < c.minSize || !fits(u, idsOf(groups[need])))
          continue;
        if (sizeOf(groups[need]) + u.ids.length > c.maxSize) continue;
        const delta =
          gcost([...idsOf(groups[need]), ...u.ids]) +
          gcost(idsOf(groups[d]).filter((x) => !u.ids.includes(x))) -
          gcost(idsOf(groups[need])) -
          gcost(idsOf(groups[d]));
        if (!best || delta < best.delta - EPS) best = { d, u, delta };
      }
    }
    if (!best) break;
    groups[best.d].splice(groups[best.d].indexOf(best.u), 1);
    groups[need].push(best.u);
  }
  // Best-improvement moves and swaps.
  for (let pass = 0; pass < 200; pass++) {
    let best = null;
    const before = totalViol();
    for (let a = 0; a < groups.length; a++)
      for (const u of groups[a]) {
        if (u.lock) continue;
        const restA = idsOf(groups[a]).filter((x) => !u.ids.includes(x));
        for (let b = 0; b < groups.length; b++) {
          if (b === a) continue;
          const sa = sizeOf(groups[a]) - u.ids.length;
          const sb = sizeOf(groups[b]) + u.ids.length;
          if (
            fits(u, idsOf(groups[b])) &&
            totalViol() - viol(sizeOf(groups[a])) - viol(sizeOf(groups[b])) + viol(sa) + viol(sb) <=
              before
          ) {
            const delta =
              gcost(restA) +
              gcost([...idsOf(groups[b]), ...u.ids]) -
              gcost(idsOf(groups[a])) -
              gcost(idsOf(groups[b]));
            if (delta < -EPS && (!best || delta < best.delta - EPS))
              best = { kind: "move", a, b, u, delta };
          }
          for (const v of groups[b]) {
            if (v.lock) continue;
            const restB = idsOf(groups[b]).filter((x) => !v.ids.includes(x));
            const na = sa + v.ids.length;
            const nb = sizeOf(groups[b]) - v.ids.length + u.ids.length;
            if (
              totalViol() -
                viol(sizeOf(groups[a])) -
                viol(sizeOf(groups[b])) +
                viol(na) +
                viol(nb) >
              before
            )
              continue;
            if (!fits(u, restB) || !fits(v, restA)) continue;
            const delta =
              gcost([...restA, ...v.ids]) +
              gcost([...restB, ...u.ids]) -
              gcost(idsOf(groups[a])) -
              gcost(idsOf(groups[b]));
            if (delta < -EPS && (!best || delta < best.delta - EPS))
              best = { kind: "swap", a, b, u, v, delta };
          }
        }
      }
    if (!best) break;
    groups[best.a].splice(groups[best.a].indexOf(best.u), 1);
    if (best.kind === "swap") {
      groups[best.b].splice(groups[best.b].indexOf(best.v), 1);
      groups[best.a].push(best.v);
    }
    groups[best.b].push(best.u);
  }
  for (let g = 0; g < groups.length; g++) {
    const n = sizeOf(groups[g]);
    if (n && (n < c.minSize || n > c.maxSize))
      warnings.push(
        `Group ${g + 1} has ${n} student${n === 1 ? "" : "s"}; the limits are ${c.minSize} to ${c.maxSize}. The students, locks and separations given could not satisfy both.`,
      );
  }
  return {
    membership: Object.fromEntries(groupIds.map((id, i) => [id, idsOf(groups[i])])),
    warnings,
    cost: total(),
  };
}

/** Minutes per group, in proportion to size, at least 5 each when the time allows. Sums to the time given. */
export function allocateMinutes(sizes, total) {
  const n = sizes.length;
  if (!n || total <= 0) return sizes.map(() => 0);
  const sum = sizes.reduce((a, b) => a + b, 0) || 1;
  const base = total >= 5 * n ? 5 : 0;
  const rest = total - base * n;
  const raw = sizes.map((s) => (rest * s) / sum);
  const out = raw.map((r) => Math.floor(r));
  let left = rest - out.reduce((a, b) => a + b, 0);
  const idx = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let i = 0; left > 0; i = (i + 1) % n, left--) out[idx[i][1]] += 1;
  return out.map((m) => m + base);
}

function memberWhy(p, group, goal, locked, moved) {
  const parts = [];
  if (p.level != null)
    parts.push(
      `Reported ${goal.domain} level ${p.level.toFixed(1)} (${p.cohortWords}).${p.verified ? "" : " Not yet checked against the score report."}`,
    );
  else
    parts.push(
      `No reported ${goal.domain} level that can be compared, so the level did not place this student.`,
    );
  const s = p.summary;
  if (s.n) {
    const low =
      p.focusBasis === "evidence"
        ? ` The rubric criterion "${s.lowest.name}" averages ${s.lowest.mean} of 4 across ${s.lowest.n} items.`
        : "";
    parts.push(
      `Classroom evidence: ${s.n} ${goal.domain.toLowerCase()} item${s.n === 1 ? "" : "s"}${s.rubricN ? ` (${s.rubricN} with rubric scores)` : ""}.${low}`,
    );
  } else parts.push("No classroom evidence yet in this domain.");
  if (p.focusBasis === "tag")
    parts.push(`Teacher-confirmed focus: ${FOCUS[p.focusKey].label.toLowerCase()}.`);
  if (group.mixed && p.cohort !== group.cohort)
    parts.push(
      "Their level is from a different grade cluster or score version, so it was not compared with the others.",
    );
  if (moved) parts.push("You moved this student here.");
  else if (locked) parts.push("You locked this student to this group.");
  return parts.join(" ");
}

/**
 * Turn a membership map into full groups: members with reasons, focus name, objective, criteria, activity,
 * minutes and reassess date. Used for proposals and re-run after every teacher move (live re-explaining).
 */
export function describeGroups({
  membership,
  students,
  goal,
  evidence = {},
  tags = {},
  constraints = {},
  locks = {},
  overrides = [],
  today = new Date(),
}) {
  const c = normalizeConstraints(constraints);
  const domain = goal.domain;
  const klu = goal.klu || DEFAULT_KLU;
  const byId = new Map(students.map((s) => [s.id, s]));
  const P = Object.fromEntries(
    [...byId.keys()].map((id) => [id, profileOf(byId.get(id), domain, { evidence, tags })]),
  );
  const gids = Object.keys(membership);
  const minutes = allocateMinutes(
    gids.map((g) => membership[g].length),
    c.minutesAvailable,
  );
  const movedTo = new Map(overrides.map((o) => [o.studentId, o.to]));
  const warnings = [];
  const groups = gids.map((gid, gx) => {
    const ids = membership[gid].filter((id) => P[id]);
    const profiles = ids.map((id) => P[id]);
    const counts = new Map();
    for (const p of profiles) if (p.cohort) counts.set(p.cohort, (counts.get(p.cohort) || 0) + 1);
    const cohort =
      [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] || null;
    const noCohort = profiles.some((p) => !p.cohort);
    const mixed = counts.size > 1 || (counts.size === 1 && noCohort && profiles.length > 1);
    const focusCounts = new Map();
    for (const p of profiles)
      if (p.focusKey) focusCounts.set(p.focusKey, (focusCounts.get(p.focusKey) || 0) + 1);
    const top = [...focusCounts.entries()].sort(
      (a, b) => b[1] - a[1] || FOCUS_ORDER.indexOf(a[0]) - FOCUS_ORDER.indexOf(b[0]),
    )[0];
    const focusKey = top ? top[0] : null;
    const inCohort = profiles.filter((p) => p.cohort === cohort);
    const level = median(inCohort.map((p) => p.level));
    const pooled = ids.flatMap((id) => (Array.isArray(evidence[id]) ? evidence[id] : []));
    const grade = inCohort.length ? inCohort[0].grade : null;
    const rec = recommendOne({
      grade,
      domain,
      level,
      klu: goal.klu || null,
      evidence: pooled,
      focusKey,
      today,
    });
    const name = `Group ${gx + 1}: ${FOCUS[rec.focus.key].label}`;
    const group = { id: gid, mixed, cohort };
    const members = profiles.map((p) => {
      const locked = Boolean(locks[p.id]);
      return {
        id: p.id,
        name: p.name,
        level: p.level,
        cohort: p.cohort,
        focusKey: p.focusKey,
        evidenceCount: p.summary.n,
        locked,
        moved: movedTo.get(p.id) === gid,
        why: memberWhy(p, group, goal, locked, movedTo.get(p.id) === gid),
      };
    });
    const why = top
      ? `${top[1]} of ${profiles.length} student${profiles.length === 1 ? "" : "s"} have the focus "${FOCUS[focusKey].label.toLowerCase()}" from ${profiles.some((p) => p.focusBasis === "tag") ? "teacher-confirmed tags or " : ""}classroom rubric evidence.`
      : `No confirmed focus yet. These students were placed by closeness of reported ${domain.toLowerCase()} level within a shared grade cluster and score version, and by classroom evidence where there is any. "${FOCUS[rec.focus.key].label}" is a starting point to confirm with classroom work.`;
    const n = ids.length;
    if (n && (n < c.minSize || n > c.maxSize))
      warnings.push(
        `${name} has ${n} student${n === 1 ? "" : "s"}; your limits are ${c.minSize} to ${c.maxSize}.`,
      );
    return {
      id: gid,
      name,
      index: gx + 1,
      members,
      focus: { key: rec.focus.key, label: rec.focus.label, confirmed: Boolean(top) },
      why,
      comparability: mixed
        ? {
            mixed: true,
            note: "These students' reported levels come from different grade clusters, assessments or score versions. Levels were not compared across them; this group rests on classroom evidence and the shared focus.",
          }
        : {
            mixed: false,
            note: cohort
              ? "All reported levels in this group share a grade cluster, assessment family and score version."
              : "No comparable reported levels; placed on classroom evidence only.",
          },
      level,
      objective: `${languageObjectiveFor(rec, goal.objective || "")}`,
      successCriteria: rec.successCriteria,
      activity: {
        routine: rec.strategy.routines[0],
        sequence: rec.strategy.sequence,
        resources: resourcesFor(rec, { max: 3 }),
      },
      recommendation: rec,
      needsConfirmation: rec.needsConfirmation,
      minutes: minutes[gx],
      reassess: addDays(today, CYCLE_DAYS),
      flexible: true,
    };
  });
  for (const sep of c.separate) {
    const g = groups.find((x) => sep.every((id) => x.members.some((m) => m.id === id)));
    if (g)
      warnings.push(
        `${P[sep[0]]?.name} and ${P[sep[1]]?.name} are marked to be separated but are in "${g.name}".`,
      );
  }
  for (const tog of c.together) {
    const gs = tog.map((id) => groups.find((x) => x.members.some((m) => m.id === id)));
    if (gs[0] && gs[1] && gs[0] !== gs[1])
      warnings.push(
        `${P[tog[0]]?.name} and ${P[tog[1]]?.name} are marked to stay together but are in different groups.`,
      );
  }
  return { groups, warnings, profiles: P };
}

/**
 * Propose flexible groups for one goal. Returns a plain JSON-serializable plan:
 * { id, createdAt, goal, constraints, membership, locks, overrides, groups, warnings, flexible, regroupNote, ... }.
 */
export function proposeGroups({
  students = [],
  goal,
  constraints = {},
  evidence = {},
  tags = {},
  today = new Date(),
  id = null,
} = {}) {
  if (!goal || !DOMAIN_LIST.includes(goal.domain))
    throw new TypeError(
      "proposeGroups: goal.domain must be Listening, Speaking, Reading or Writing",
    );
  if (goal.klu && !KLUS.includes(goal.klu))
    throw new TypeError("proposeGroups: goal.klu must be Narrate, Inform, Explain or Argue");
  const c = normalizeConstraints(constraints);
  const list = [...new Map(students.map((s) => [s.id, s])).values()];
  const warnings = [];
  if (!list.length) return emptyPlan({ goal, c, today, id, warnings: ["No students to group."] });
  const P = Object.fromEntries(
    list.map((s) => [s.id, profileOf(s, goal.domain, { evidence, tags })]),
  );
  const known = new Set(list.map((s) => s.id));
  const locks = Object.fromEntries(
    Object.entries(c.locks).filter(([sid, g]) => known.has(sid) && /^g\d+$/.test(g)),
  );
  for (const sid of Object.keys(c.locks))
    if (!(sid in locks))
      warnings.push("A lock was ignored because it names a student or group that does not exist.");
  const lockedMax = Math.max(0, ...Object.values(locks).map((g) => Number(g.slice(1))));
  const k = groupTotal(list.length, c, lockedMax);
  const gids = Array.from({ length: k }, (_, i) => `g${i + 1}`);
  const cc = {
    ...c,
    locks,
    separate: c.separate.filter((p) => known.has(p[0]) && known.has(p[1])),
    together: c.together.filter((p) => known.has(p[0]) && known.has(p[1])),
  };
  if (
    c.groupCount &&
    (k > Math.floor(list.length / c.minSize) || k < Math.ceil(list.length / c.maxSize))
  )
    warnings.push(
      `${k} group${k === 1 ? "" : "s"} for ${list.length} students cannot all fall between ${c.minSize} and ${c.maxSize}; the closest fit was used.`,
    );
  if (list.length < c.minSize)
    warnings.push(
      `There are fewer students (${list.length}) than the minimum group size (${c.minSize}).`,
    );
  const { units, warnings: uw } = buildUnits(
    list.map((s) => s.id),
    P,
    cc,
    gids,
  );
  const res = optimize(units, P, cc, gids);
  const membership = res.membership;
  const noEvidence = list.filter((s) => !P[s.id].summary.n).length;
  if (noEvidence === list.length)
    warnings.push(
      "No classroom evidence is on file for this domain, so groups rest on reported levels only. Treat them as a starting point to confirm with classroom work.",
    );
  const cohorts = new Map();
  for (const p of Object.values(P))
    cohorts.set(p.cohort || "none", (cohorts.get(p.cohort || "none") || 0) + 1);
  const described = describeGroups({
    membership,
    students: list,
    goal,
    evidence,
    tags,
    constraints: cc,
    locks,
    today,
  });
  const groups = described.groups.filter((g) => g.members.length);
  const mixed = groups.some((g) => g.comparability.mixed);
  return {
    id:
      id ||
      `gp-${today instanceof Date ? today.toISOString().slice(0, 10) : String(today).slice(0, 10)}-${goal.domain.toLowerCase()}-${goal.klu || "any"}`,
    createdAt: new Date(today).toISOString(),
    version: GROUPING_VERSION,
    goal: { domain: goal.domain, klu: goal.klu || null, objective: goal.objective || "" },
    constraints: {
      minSize: c.minSize,
      maxSize: c.maxSize,
      groupCount: c.groupCount,
      minutesAvailable: c.minutesAvailable,
      separate: cc.separate,
      together: cc.together,
    },
    membership: Object.fromEntries(Object.entries(membership).filter(([, ids]) => ids.length)),
    locks,
    overrides: [],
    groups,
    warnings: [...warnings, ...uw, ...res.warnings, ...described.warnings].filter(
      (w, i, a) => a.indexOf(w) === i,
    ),
    flexible: true,
    mixedComparability: mixed,
    cohorts: [...cohorts.entries()].map(([key, count]) => ({ key, count })),
    reassess: addDays(today, CYCLE_DAYS),
    regroupNote: `Regroup after this cycle (reassess by ${addDays(today, CYCLE_DAYS)}) using new classroom evidence. Groups are temporary.`,
  };
}

function emptyPlan({ goal, c, today, id, warnings }) {
  return {
    id: id || `gp-${new Date(today).toISOString().slice(0, 10)}-${goal.domain.toLowerCase()}`,
    createdAt: new Date(today).toISOString(),
    version: GROUPING_VERSION,
    goal,
    constraints: c,
    membership: {},
    locks: {},
    overrides: [],
    groups: [],
    warnings,
    flexible: true,
    mixedComparability: false,
    cohorts: [],
    reassess: addDays(today, CYCLE_DAYS),
    regroupNote: `Regroup after this cycle (reassess by ${addDays(today, CYCLE_DAYS)}) using new classroom evidence.`,
  };
}

/** Re-explain a saved plan after membership changed (live re-explaining). Returns a new plan; the input is untouched. */
export function reexplain(
  plan,
  { students, evidence = {}, tags = {}, today = new Date(plan.createdAt) },
) {
  const d = describeGroups({
    membership: plan.membership,
    students,
    goal: plan.goal,
    evidence,
    tags,
    constraints: { ...plan.constraints, locks: plan.locks },
    locks: plan.locks,
    overrides: plan.overrides,
    today,
  });
  return {
    ...plan,
    groups: d.groups.filter((g) => g.members.length),
    warnings: d.warnings,
    mixedComparability: d.groups.some((g) => g.comparability.mixed),
  };
}

/** A teacher move: changes membership, records the override, locks the student to the new group. */
export function moveStudent(
  plan,
  studentId,
  toGroupId,
  ctx,
  { at = new Date().toISOString() } = {},
) {
  const from = Object.keys(plan.membership).find((g) => plan.membership[g].includes(studentId));
  if (!from || from === toGroupId || !(toGroupId in plan.membership || /^g\d+$/.test(toGroupId)))
    return plan;
  const membership = Object.fromEntries(
    Object.entries(plan.membership).map(([g, ids]) => [g, ids.filter((x) => x !== studentId)]),
  );
  membership[toGroupId] = [...(membership[toGroupId] || []), studentId];
  const moved = {
    ...plan,
    membership: Object.fromEntries(Object.entries(membership).filter(([, ids]) => ids.length)),
    locks: { ...plan.locks, [studentId]: toGroupId },
    overrides: [...plan.overrides, { studentId, from, to: toGroupId, at }],
  };
  return reexplain(moved, ctx);
}

/** Toggle one student's lock to their current group. */
export function toggleLock(plan, studentId, ctx) {
  const locks = { ...plan.locks };
  const cur = Object.keys(plan.membership).find((g) => plan.membership[g].includes(studentId));
  if (locks[studentId]) delete locks[studentId];
  else if (cur) locks[studentId] = cur;
  return reexplain({ ...plan, locks }, ctx);
}

/** The reminder the Reassess button creates (shape agreed with the evidence worker). */
export function reassessReminder(plan, group) {
  return {
    id: `rem-${plan.id}-${group.id}`,
    groupId: group.id,
    dueDate: group.reassess || plan.reassess,
    kind: "reassess",
    text: `Reassess "${group.name}" (${plan.goal.domain}${plan.goal.klu ? `, ${plan.goal.klu}` : ""}) with a new independent sample, then regroup.`,
    done: false,
  };
}
/** Add a reminder to state.reminders whether it is absent, an array or an object keyed by id. No duplicates. */
export function addReminder(state, reminder) {
  const cur = state.reminders;
  if (Array.isArray(cur)) {
    if (!cur.some((r) => r.id === reminder.id)) cur.push(reminder);
  } else if (cur && typeof cur === "object") cur[reminder.id] ||= reminder;
  else state.reminders = [reminder];
  return reminder;
}

/** True when a reminder with this id is already in state.reminders (array or object). */
export function reminderExists(state, id) {
  const cur = state.reminders;
  return Array.isArray(cur) ? cur.some((r) => r.id === id) : Boolean(cur && typeof cur === "object" && cur[id]);
}

/** Plain-text summary for copy or export. Uses names and ids already in the teacher's own workspace. */
export function groupPlanText(plan) {
  const lines = [
    `Flexible groups: ${plan.goal.domain}${plan.goal.klu ? `, ${plan.goal.klu}` : ""}`,
    plan.regroupNote,
    "",
  ];
  for (const g of plan.groups) {
    lines.push(`${g.name} (${g.members.length} students, ${g.minutes} min)`);
    lines.push(`  Students: ${g.members.map((m) => m.name).join(", ")}`);
    lines.push(`  Why this group: ${g.why}`);
    lines.push(`  Language objective: ${g.objective}`);
    lines.push(`  Success criteria: ${g.successCriteria.join(" | ")}`);
    lines.push(
      `  Activity: ${g.activity.routine.label}${g.activity.resources.length ? `; practice: ${g.activity.resources.map((r) => r.title).join(", ")}` : ""}`,
    );
    lines.push(`  Reassess by: ${g.reassess}`, "");
  }
  if (plan.warnings.length) lines.push("Notes:", ...plan.warnings.map((w) => `- ${w}`));
  return lines.join("\n");
}
