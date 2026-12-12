// Pure usage & practice intelligence engine for the WIDA Data Studio (no DOM).
// Computes class engagement telemetry, weekly velocity & momentum, support-to-independence
// progression, practice-to-WIDA-need alignment, and academic language-use coverage.
// Practice evidence is NEVER converted into a WIDA proficiency level or score.
import { domainEvidence } from "./bottleneck.js";
import { domainProfile } from "./interpret.js";
import { recordsOf } from "./records.js";
import { DOMAINS } from "./rules.js";
import { independenceByDomain, usageSummary, weeklyActivity } from "./usage.js";

const DAY = 86_400_000;
const WEEK = 7 * DAY;

export const LANGUAGE_USES = Object.freeze(["Narrate", "Inform", "Explain", "Argue"]);

export const ALIGNMENT_STATUS = Object.freeze({
  aligned: {
    id: "aligned",
    label: "Aligned with focus",
    note: "At least 30% of logged practice targets the student's lowest reported domain.",
  },
  rebalance: {
    id: "rebalance",
    label: "Consider rebalancing",
    note: "Active on The Language Page, with less than 20% of practice in the lowest reported domain.",
  },
  partial: {
    id: "partial",
    label: "Building focus",
    note: "Some practice targets the lowest reported domain (20% to 29%).",
  },
  light: {
    id: "light",
    label: "Light activity",
    note: "Fewer than 4 activities logged in this window; too few to judge domain balance.",
  },
  none: {
    id: "none",
    label: "No practice logged",
    note: "No practice entries recorded in this window.",
  },
  "no-score": {
    id: "no-score",
    label: "No WIDA profile yet",
    note: "Practice is recorded, but no official multi-domain WIDA result is on file to compare.",
  },
});

const toTime = (t) => {
  const v = typeof t === "number" ? t : Date.parse(t);
  return Number.isFinite(v) ? v : null;
};

/** Filter ledger entries to a recent day window anchored to `now` (null/0 means all time). */
export function filterEntriesByWindow(entries = [], { days = 0, now = Date.now(), domain = "" } = {}) {
  const cutoff = days > 0 ? now - days * DAY : null;
  return entries.filter((e) => {
    if (!e) return false;
    if (domain && DOMAINS.includes(domain) && e.domain !== domain) return false;
    if (cutoff == null) return true;
    const t = toTime(e.t);
    return t != null && t >= cutoff && t <= now + DAY;
  });
}

/** Find the anchor timestamp for relative windows: uses `today` or the latest entry timestamp. */
export function referenceTime(students = [], today = new Date()) {
  const t = today instanceof Date ? today.getTime() : toTime(today);
  if (Number.isFinite(t)) return t;
  const maxEntry = Math.max(
    0,
    ...students.flatMap((s) => (s.entries || []).map((e) => toTime(e.t) || 0)),
  );
  return maxEntry || Date.now();
}

/**
 * Determine the student's focus domain from their latest official WIDA result (if at least 2 domains
 * have reported levels). Returns { domain, level, strength, strengthLevel, year } or null.
 */
export function focusDomainOf(student) {
  const rec = recordsOf(student).at(-1);
  if (!rec) return null;
  const prof = domainProfile(rec);
  if (!prof.need) return null;
  return {
    domain: prof.need,
    level: rec.domains[prof.need]?.level ?? null,
    strength: prof.strength || null,
    strengthLevel: prof.strength ? (rec.domains[prof.strength]?.level ?? null) : null,
    year: rec.academicYear,
    grade: rec.grade ?? null,
  };
}

/** Classify how a student's logged practice aligns with their lowest reported WIDA domain. */
export function classifyAlignment({ total, focusDomain, focusCount }) {
  if (!total) return ALIGNMENT_STATUS.none;
  if (!focusDomain) return ALIGNMENT_STATUS["no-score"];
  if (total < 4) return ALIGNMENT_STATUS.light;
  const share = focusCount / total;
  if (share >= 0.3) return ALIGNMENT_STATUS.aligned;
  if (share < 0.2) return ALIGNMENT_STATUS.rebalance;
  return ALIGNMENT_STATUS.partial;
}

/**
 * Build a complete per-student usage & alignment row, keeping WIDA official scores visibly separate
 * from Language Page practice counts.
 */
export function studentUsageRow(student, { days = 0, now = Date.now(), domain = "" } = {}) {
  const entries = filterEntriesByWindow(student.entries || [], { days, now, domain });
  const sum = usageSummary(entries);
  const ev = domainEvidence({ ...student, entries }, { now });
  const focus = focusDomainOf(student);
  const focusCount = focus ? sum.byDomain[focus.domain] || 0 : 0;
  const focusShare = sum.total && focus ? focusCount / sum.total : null;
  const alignment = classifyAlignment({
    total: sum.total,
    focusDomain: focus?.domain || null,
    focusCount,
  });

  // Readiness to fade scaffolds: supported accuracy >= 75% in at least one domain while independent share < 50%.
  const fadeCandidates = DOMAINS.filter((d) => {
    const x = ev[d];
    return (
      x &&
      x.supported.n >= 2 &&
      x.supported.mean != null &&
      x.supported.mean >= 0.75 &&
      (x.independent.n === 0 || (x.independent.mean != null && x.independent.mean < x.supported.mean - 0.15))
    );
  });

  const daysSince = sum.last ? Math.max(0, Math.floor((now - sum.last.getTime()) / DAY)) : null;

  return {
    student,
    id: student.id,
    name: student.name,
    section: student.section || "",
    total: sum.total,
    weeks: sum.weeks,
    last: sum.last,
    daysSince,
    activeRecent: daysSince != null && daysSince <= 14,
    byDomain: sum.byDomain,
    most: sum.most,
    least: sum.least,
    independentShare: sum.independentShare,
    focus,
    focusCount,
    focusShare,
    alignment,
    fadeCandidates,
    evidence: ev,
  };
}

/**
 * Compute class-wide usage & engagement intelligence across all students.
 */
export function classUsageReport(students = [], { days = 0, today = new Date(), domain = "" } = {}) {
  const now = referenceTime(students, today);
  const rows = students.map((st) => studentUsageRow(st, { days, now, domain }));
  const allEntries = students.flatMap((st) =>
    filterEntriesByWindow(st.entries || [], { days, now, domain }),
  );
  const summary = usageSummary(allEntries);
  const weeks = weeklyActivity(allEntries, { max: 16 });
  const indep = independenceByDomain(allEntries);

  // Momentum: compare most recent 4 weeks of activity against the prior 4 weeks.
  const weekTotals = weeks.map((w) => DOMAINS.reduce((a, d) => a + (w.byDomain[d] || 0), 0));
  const recent4 = weekTotals.slice(-4).reduce((a, b) => a + b, 0);
  const prior4 = weekTotals.slice(-8, -4).reduce((a, b) => a + b, 0);
  const momentumPct = prior4 > 0 ? Math.round(((recent4 - prior4) / prior4) * 100) : null;

  // Alignment distribution across students.
  const alignmentCounts = {
    aligned: 0,
    partial: 0,
    rebalance: 0,
    light: 0,
    none: 0,
    "no-score": 0,
  };
  for (const r of rows) alignmentCounts[r.alignment.id] = (alignmentCounts[r.alignment.id] || 0) + 1;

  // Language-use coverage (Narrate / Inform / Explain / Argue).
  const useCounts = Object.fromEntries(LANGUAGE_USES.map((u) => [u, 0]));
  for (const e of allEntries) {
    if (e.use && useCounts[e.use] != null) useCounts[e.use]++;
  }
  const useCoverage = LANGUAGE_USES.map((u) => ({
    use: u,
    count: useCounts[u],
    share: allEntries.length ? useCounts[u] / allEntries.length : 0,
  }));

  // Subskill breakdown from receptive question logs (main idea, detail, sequence, etc.).
  const skillMap = new Map();
  for (const e of allEntries) {
    for (const q of e.m?.questions || []) {
      if (!q?.skill) continue;
      const cur = skillMap.get(q.skill) || { skill: q.skill, n: 0, ok: 0, domains: new Set() };
      cur.n++;
      if (q.ok) cur.ok++;
      if (e.domain) cur.domains.add(e.domain);
      skillMap.set(q.skill, cur);
    }
  }
  const skills = [...skillMap.values()]
    .map((s) => ({
      skill: s.skill,
      n: s.n,
      ok: s.ok,
      rate: s.n ? s.ok / s.n : null,
      domains: [...s.domains].sort(),
    }))
    .sort((a, b) => a.rate - b.rate || b.n - a.n);

  // Domain-level support vs independent averages across all entries.
  const domainSupport = DOMAINS.map((d) => {
    const supVals = [];
    const indVals = [];
    let items = 0;
    for (const r of rows) {
      const ev = r.evidence[d];
      if (!ev) continue;
      items += ev.n;
      if (ev.supported.mean != null) supVals.push(ev.supported.mean);
      if (ev.independent.mean != null) indVals.push(ev.independent.mean);
    }
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
    const indepRow = indep.find((x) => x.domain === d);
    return {
      domain: d,
      count: summary.byDomain[d] || 0,
      items,
      independentShare: indepRow ? indepRow.independentShare : null,
      supportedMean: avg(supVals),
      independentMean: avg(indVals),
    };
  });

  const activeStudents = rows.filter((r) => r.total > 0).length;
  const activeRecent = rows.filter((r) => r.activeRecent).length;
  const rebalanceStudents = rows.filter((r) => r.alignment.id === "rebalance");
  const fadeStudents = rows.filter((r) => r.fadeCandidates.length > 0);
  const inactiveStudents = rows.filter((r) => !r.activeRecent);

  return {
    now,
    days,
    domain,
    totalStudents: students.length,
    activeStudents,
    activeRecent,
    totalActivities: summary.total,
    activeWeeks: summary.weeks,
    lastActivity: summary.last,
    independentShare: summary.independentShare,
    byDomain: summary.byDomain,
    mostDomain: summary.most,
    leastDomain: summary.least,
    recent4,
    prior4,
    momentumPct,
    weeks,
    domainSupport,
    alignmentCounts,
    useCoverage,
    skills,
    rows,
    rebalanceStudents,
    fadeStudents,
    inactiveStudents,
  };
}

/** Escape a CSV cell per RFC 4180 and neutralize spreadsheet formula prefixes. */
function csvCell(v) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** Export class usage & alignment report as a clean, formula-safe CSV string. */
export function usageToCSV(report) {
  const header = [
    "Student",
    "Total activities",
    "Active weeks",
    "Last practice",
    "Independent share (%)",
    ...DOMAINS.map((d) => `${d} activities`),
    "WIDA focus domain",
    "WIDA focus level",
    "Focus domain practice (%)",
    "Practice alignment",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const r of report.rows) {
    lines.push(
      [
        r.name,
        r.total,
        r.weeks,
        r.last ? r.last.toISOString().slice(0, 10) : "",
        r.independentShare == null ? "" : Math.round(r.independentShare * 100),
        ...DOMAINS.map((d) => r.byDomain[d] || 0),
        r.focus?.domain || "",
        r.focus?.level != null ? r.focus.level.toFixed(1) : "",
        r.focusShare == null ? "" : Math.round(r.focusShare * 100),
        r.alignment.label,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}
