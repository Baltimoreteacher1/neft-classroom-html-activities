// Pure cohort & domain diagnostic analytics engine for the WIDA Data Studio (no DOM).
// Provides:
//   1. Strengths-based language profile archetypes (never deficit labels)
//   2. SEM-aware year-over-year scale-score velocity (strictly within one scale era, never crossing 2025-26 reset)
//   3. Teacher-configured exit/reclassification threshold distance breakdown (planning view only; never supplies
//      or invents state policy and never makes a placement or exit decision)
//   4. Side-by-side student comparison across domains, scale scores with SEM, composites and practice volume.
import { comparableSteps, domainProfile } from "./interpret.js";
import { median } from "./lab-stats.js";
import { recordsOf } from "./records.js";
import { ASSESSMENTS, COMPOSITES, DOMAINS, SCALE_RESET_YEAR } from "./rules.js";
import { usageSummary } from "./usage.js";

export const ARCHETYPES = Object.freeze({
  balanced: {
    id: "balanced",
    label: "Balanced across domains",
    summary: "All four reported domains sit within 0.8 levels of each other.",
    move: "Continue integrated four-domain instruction with grade-level academic tasks.",
  },
  receptiveLeading: {
    id: "receptiveLeading",
    label: "Receptive-leading (Listening & Reading)",
    summary: "Understanding English (Listening/Reading) sits notably ahead of productive output (Speaking/Writing).",
    move: "Pair structured oral rehearsal and graphic organizers with low-friction speaking and writing frames.",
  },
  oralLeading: {
    id: "oralLeading",
    label: "Oral-leading (Listening & Speaking)",
    summary: "Spoken interaction (Listening/Speaking) sits notably ahead of academic literacy (Reading/Writing).",
    move: "Bridge strong oral explanations directly into academic reading and sentence-combining writing routines.",
  },
  literacyLeading: {
    id: "literacyLeading",
    label: "Literacy-leading (Reading & Writing)",
    summary: "Print literacy (Reading/Writing) sits notably ahead of spoken domains (Listening/Speaking).",
    move: "Use text-anchored discussions, read-aloud partner protocols and structured audio listening checks.",
  },
  singleFocus: {
    id: "singleFocus",
    label: "Single-domain priority",
    summary: "One domain sits at least 1.0 level below the student's own middle level.",
    move: "Target focused small-group practice on that single domain while leveraging the three stronger domains.",
  },
  incomplete: {
    id: "incomplete",
    label: "Partial profile",
    summary: "Fewer than all four domains have reported levels on the latest result.",
    move: "Check whether a domain was not assessed or needs verification against the official score report.",
  },
});

const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

/**
 * Classify one student's latest official domain profile into a descriptive, strengths-based pattern.
 * Never labels ability or risk; describes relative domain balance only.
 */
export function classifyProfile(student) {
  const rec = recordsOf(student).at(-1);
  if (!rec) return null;
  const levels = Object.fromEntries(DOMAINS.map((d) => [d, rec.domains[d]?.level ?? null]));
  const present = DOMAINS.filter((d) => levels[d] != null);
  if (present.length < 4) {
    return {
      student,
      record: rec,
      archetype: ARCHETYPES.incomplete,
      spread: null,
      lowest: present.length ? [...present].sort((a, b) => levels[a] - levels[b])[0] : null,
      highest: present.length ? [...present].sort((a, b) => levels[b] - levels[a])[0] : null,
      levels,
      overall: rec.composites.Overall?.level ?? null,
    };
  }
  const vals = present.map((d) => levels[d]);
  const hi = Math.max(...vals);
  const lo = Math.min(...vals);
  const spread = Math.round((hi - lo) * 10) / 10;
  const med = median(vals);
  const sorted = [...present].sort((a, b) => levels[a] - levels[b]);
  const lowest = sorted[0];
  const highest = sorted.at(-1);
  const gapFromMed = Math.round((med - levels[lowest]) * 10) / 10;

  const receptive = mean([levels.Listening, levels.Reading]);
  const productive = mean([levels.Speaking, levels.Writing]);
  const oral = mean([levels.Listening, levels.Speaking]);
  const literacy = mean([levels.Reading, levels.Writing]);

  let archetype = ARCHETYPES.balanced;
  if (spread <= 0.8) {
    archetype = ARCHETYPES.balanced;
  } else if (receptive - productive >= 0.8 && Math.min(levels.Listening, levels.Reading) > Math.max(levels.Speaking, levels.Writing) - 0.3) {
    archetype = ARCHETYPES.receptiveLeading;
  } else if (oral - literacy >= 0.8) {
    archetype = ARCHETYPES.oralLeading;
  } else if (literacy - oral >= 0.8) {
    archetype = ARCHETYPES.literacyLeading;
  } else if (gapFromMed >= 1.0) {
    archetype = ARCHETYPES.singleFocus;
  } else if (receptive - productive >= 0.6) {
    archetype = ARCHETYPES.receptiveLeading;
  } else {
    archetype = ARCHETYPES.singleFocus;
  }

  return {
    student,
    record: rec,
    archetype,
    spread,
    gapFromMed,
    receptiveGap: Math.round((receptive - productive) * 10) / 10,
    oralLiteracyGap: Math.round((oral - literacy) * 10) / 10,
    lowest,
    highest,
    levels,
    overall: rec.composites.Overall?.level ?? null,
  };
}

/** Group a class by descriptive language profile archetypes. */
export function classArchetypes(students = []) {
  const rows = students.map(classifyProfile).filter(Boolean);
  const groups = Object.values(ARCHETYPES)
    .map((arch) => {
      const members = rows.filter((r) => r.archetype.id === arch.id);
      return { ...arch, count: members.length, members };
    })
    .filter((g) => g.count > 0);
  return { total: rows.length, rows, groups };
}

/**
 * Year-over-year scale-score velocity within one scale era (same assessment & scaleVersion; NEVER crosses
 * the 2025-26 scale reset). Preserves combined measurement error (1.96 * sqrt(sem1^2 + sem2^2)) when
 * SEMs are supplied on both records.
 */
export function scaleVelocity(students = [], domain = "Reading") {
  const rows = [];
  let blockedByReset = 0;
  let noScale = 0;
  for (const st of students) {
    const steps = comparableSteps(st).filter(
      (s) => ASSESSMENTS[s.to.assessmentType]?.kind === "annual",
    );
    const comparable = steps.filter((s) => s.scalesComparable).at(-1);
    if (!comparable) {
      if (steps.some((s) => /reset/i.test(s.why || ""))) blockedByReset++;
      continue;
    }
    const entry = comparable.rows.find((r) => r.key === domain);
    if (!entry || entry.from.scale == null || entry.to.scale == null) {
      noScale++;
      continue;
    }
    const semFrom = entry.from.sem;
    const semTo = entry.to.sem;
    const margin =
      semFrom != null && semTo != null
        ? Math.round(1.96 * Math.hypot(semFrom, semTo))
        : null;
    rows.push({
      student: st,
      id: st.id,
      name: st.name,
      fromYear: comparable.from.academicYear,
      toYear: comparable.to.academicYear,
      fromGrade: comparable.from.grade ?? null,
      toGrade: comparable.to.grade ?? null,
      fromScale: entry.from.scale,
      toScale: entry.to.scale,
      scaleChange: entry.scaleChange,
      margin,
      beyondError: entry.beyondError,
      direction:
        entry.beyondError === true
          ? entry.scaleChange > 0
            ? "gain"
            : "drop"
          : entry.beyondError === false
            ? "within"
            : "untested",
    });
  }
  rows.sort((a, b) => b.scaleChange - a.scaleChange || a.name.localeCompare(b.name));
  const changes = rows.map((r) => r.scaleChange);
  const medChange = changes.length ? median(changes) : null;
  const gains = rows.filter((r) => r.direction === "gain").length;
  const drops = rows.filter((r) => r.direction === "drop").length;
  const within = rows.filter((r) => r.direction === "within").length;
  const untested = rows.filter((r) => r.direction === "untested").length;
  const typicalMargin = median(rows.map((r) => r.margin).filter((v) => v != null));

  return {
    domain,
    rows,
    n: rows.length,
    medianChange: medChange,
    typicalMargin,
    gains,
    drops,
    within,
    untested,
    blockedByReset,
    noScale,
    resetYear: SCALE_RESET_YEAR,
  };
}

/**
 * Planning-only distance-to-criterion calculator using teacher-entered thresholds (never supplies
 * official state policy, never makes an exit or placement decision).
 */
export function thresholdDistance(
  students = [],
  { overallTarget = 4.5, domainFloor = null } = {},
) {
  const ovT = Number(overallTarget);
  const flT = domainFloor == null || domainFloor === "" ? null : Number(domainFloor);
  if (!Number.isFinite(ovT) || ovT < 1 || ovT > 6) {
    return { valid: false, rows: [], summary: null };
  }
  const rows = [];
  for (const st of students) {
    const rec = recordsOf(st).at(-1);
    if (!rec) continue;
    const overall = rec.composites.Overall?.level ?? null;
    const domainGaps = DOMAINS.map((d) => {
      const lv = rec.domains[d]?.level ?? null;
      const gap = flT != null && lv != null ? Math.round((flT - lv) * 10) / 10 : null;
      return { domain: d, level: lv, gap, met: flT == null ? null : lv != null && lv >= flT };
    });
    const overallGap = overall != null ? Math.round((ovT - overall) * 10) / 10 : null;
    const meetsOverall = overall != null && overall >= ovT;
    const domainsBelowFloor = flT != null ? domainGaps.filter((x) => x.level != null && x.level < flT) : [];
    const missingAny =
      overall == null || (flT != null && domainGaps.some((x) => x.level == null));

    let status = "incomplete";
    if (!missingAny) {
      if (meetsOverall && domainsBelowFloor.length === 0) status = "at-or-above";
      else if ((overallGap ?? 99) <= 0.5 && domainsBelowFloor.length <= 1) status = "close";
      else status = "building";
    }
    const lowestDomain = domainGaps
      .filter((x) => x.level != null)
      .sort((a, b) => a.level - b.level)[0] || null;

    rows.push({
      student: st,
      id: st.id,
      name: st.name,
      grade: rec.grade ?? null,
      year: rec.academicYear,
      assessment: ASSESSMENTS[rec.assessmentType]?.short || rec.assessmentType,
      overall,
      overallGap,
      meetsOverall,
      domainGaps,
      domainsBelowFloor,
      lowestDomain,
      status,
    });
  }

  const order = { "at-or-above": 0, close: 1, building: 2, incomplete: 3 };
  rows.sort(
    (a, b) =>
      order[a.status] - order[b.status] ||
      (a.overallGap ?? 99) - (b.overallGap ?? 99) ||
      a.name.localeCompare(b.name),
  );

  return {
    valid: true,
    overallTarget: ovT,
    domainFloor: flT,
    rows,
    summary: {
      total: rows.length,
      atOrAbove: rows.filter((r) => r.status === "at-or-above").length,
      close: rows.filter((r) => r.status === "close").length,
      building: rows.filter((r) => r.status === "building").length,
      incomplete: rows.filter((r) => r.status === "incomplete").length,
    },
  };
}

/** Build a structured side-by-side comparison payload for 2-3 selected students. */
export function compareStudents(students = [], ids = []) {
  const picked = ids
    .map((id) => students.find((s) => s.id === id))
    .filter(Boolean)
    .slice(0, 3);
  return picked.map((st) => {
    const rec = recordsOf(st).at(-1);
    const prof = rec ? domainProfile(rec) : null;
    const arch = classifyProfile(st);
    const use = usageSummary(st.entries || []);
    return {
      id: st.id,
      name: st.name,
      section: st.section || "",
      record: rec,
      assessment: rec ? `${ASSESSMENTS[rec.assessmentType]?.short || rec.assessmentType} ${rec.academicYear}` : "No result",
      grade: rec?.grade ?? null,
      domains: Object.fromEntries(
        DOMAINS.map((d) => [
          d,
          {
            level: rec?.domains[d]?.level ?? null,
            scale: rec?.domains[d]?.scale ?? null,
            sem: rec?.domains[d]?.sem ?? null,
            status: rec?.domains[d]?.status || "missing",
          },
        ]),
      ),
      composites: Object.fromEntries(
        COMPOSITES.map((c) => [
          c,
          {
            level: rec?.composites[c]?.level ?? null,
            scale: rec?.composites[c]?.scale ?? rec?.composites[c]?.calculatedScale ?? null,
          },
        ]),
      ),
      strength: prof?.strength || null,
      need: prof?.need || null,
      archetype: arch?.archetype?.label || "—",
      practiceTotal: use.total,
      independentShare: use.independentShare,
    };
  });
}
