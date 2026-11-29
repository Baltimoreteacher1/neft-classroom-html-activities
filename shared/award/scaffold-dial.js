// Feature 2: 5-Level Scaffold Dial & Independence Index (0–100).
// Records the lowest scaffold level at which a learner succeeds per skill, computes
// an Independence Index with a time-series trend line, provides adaptive start-level
// logic, and identifies skills ready for teachers to fade support first.

import { estimateMasteryBySkill } from "./mastery.js";
import { getSkill } from "./skill-graph.js";

export const SCAFFOLD_LEVELS = Object.freeze([
  {
    level: 5,
    code: "L5",
    labelEn: "Full Spanish + sentence frame + glossary + slow audio",
    labelEs: "Español completo + marco de oración + glosario + audio lento",
    shortEn: "Full support",
    shortEs: "Apoyo completo",
    audioRate: 0.75,
    showSpanish: true,
    showFrame: true,
    showGlossary: "bilingual",
    showPictures: true,
    showHint: true,
    independenceScore: 20,
    needs_review: true,
  },
  {
    level: 4,
    code: "L4",
    labelEn: "Spanish glossary + sentence frame",
    labelEs: "Glosario en español + marco de oración",
    shortEn: "Glossary + frame",
    shortEs: "Glosario y marco",
    audioRate: 0.9,
    showSpanish: false,
    showFrame: true,
    showGlossary: "es",
    showPictures: true,
    showHint: true,
    independenceScore: 40,
    needs_review: true,
  },
  {
    level: 3,
    code: "L3",
    labelEn: "Pictures + English glossary",
    labelEs: "Imágenes + glosario en inglés",
    shortEn: "Pictures + glossary",
    shortEs: "Imágenes y glosario",
    audioRate: 1.0,
    showSpanish: false,
    showFrame: false,
    showGlossary: "en",
    showPictures: true,
    showHint: true,
    independenceScore: 60,
    needs_review: true,
  },
  {
    level: 2,
    code: "L2",
    labelEn: "One hint",
    labelEs: "Una pista",
    shortEn: "One hint",
    shortEs: "Una pista",
    audioRate: 1.0,
    showSpanish: false,
    showFrame: false,
    showGlossary: "none",
    showPictures: false,
    showHint: true,
    independenceScore: 80,
    needs_review: true,
  },
  {
    level: 1,
    code: "L1",
    labelEn: "On your own (test-like)",
    labelEs: "Por tu cuenta (como en la prueba)",
    shortEn: "On my own",
    shortEs: "Por mi cuenta",
    audioRate: 1.0,
    showSpanish: false,
    showFrame: false,
    showGlossary: "none",
    showPictures: false,
    showHint: false,
    independenceScore: 100,
    needs_review: true,
  },
]);

export function getScaffoldConfig(level) {
  const clamped = Math.max(1, Math.min(5, Math.round(Number(level) || 3)));
  return SCAFFOLD_LEVELS.find((s) => s.level === clamped) || SCAFFOLD_LEVELS[2];
}

export function scaffoldToIndependence(level) {
  const clamped = Math.max(1, Math.min(5, Math.round(Number(level) || 5)));
  return (6 - clamped) * 20; // 5->20, 4->40, 3->60, 2->80, 1->100
}

/**
 * Compute the lowest successful scaffold level per skill from the event log.
 */
export function lowestScaffoldBySkill(events = []) {
  const bySkill = new Map();
  for (const ev of events) {
    if (!ev?.correct) continue;
    const lvl = Math.max(1, Math.min(5, Math.round(Number(ev.scaffoldLevel) || 3)));
    for (const skillId of ev.skills || []) {
      const prev = bySkill.get(skillId);
      if (prev === undefined || lvl < prev) bySkill.set(skillId, lvl);
    }
  }
  return bySkill;
}

/**
 * Adaptive start-level logic:
 * - For a new skill with no prior attempts, starts at the learner's most recent successful
 *   scaffold level across any skill minus 1 (clamped 1..5), or level 4 if brand new.
 * - For a skill already practiced:
 *   - If the last 2 attempts on that skill succeeded at level L, step down to max(1, L - 1).
 *   - If the last 2 attempts missed at level L, step up support to min(5, L + 1).
 *   - Otherwise hold at the most recent level used on that skill.
 */
export function recommendStartScaffold(skillId, events = []) {
  const sorted = [...events].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  const skillEvents = sorted.filter((e) => Array.isArray(e.skills) && e.skills.includes(skillId));

  if (skillEvents.length === 0) {
    const lastSuccess = [...sorted].reverse().find((e) => e.correct);
    if (!lastSuccess) return 4;
    const prevLvl = Math.max(1, Math.min(5, Math.round(Number(lastSuccess.scaffoldLevel) || 4)));
    return Math.max(1, prevLvl - 1);
  }

  const last = skillEvents[skillEvents.length - 1];
  const lastLvl = Math.max(1, Math.min(5, Math.round(Number(last.scaffoldLevel) || 3)));
  if (skillEvents.length >= 2) {
    const prev = skillEvents[skillEvents.length - 2];
    const prevLvl = Math.max(1, Math.min(5, Math.round(Number(prev.scaffoldLevel) || 3)));
    if (last.correct && prev.correct && prevLvl === lastLvl) {
      return Math.max(1, lastLvl - 1);
    }
    if (!last.correct && !prev.correct && prevLvl === lastLvl) {
      return Math.min(5, lastLvl + 1);
    }
  }
  return lastLvl;
}

/**
 * Compute overall Independence Index (0–100), weekly trend points, and celebration flag.
 */
export function computeIndependenceIndex(events = [], now = Date.now()) {
  const lowest = lowestScaffoldBySkill(events);
  const scores = [...lowest.values()].map(scaffoldToIndependence);
  const index = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

  // Build daily/weekly trend buckets
  const sorted = [...events]
    .filter((e) => e?.correct)
    .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  const dayBuckets = new Map();
  const runningLowest = new Map();

  for (const ev of sorted) {
    const ts = Number(ev.timestamp) || now;
    const dayKey = new Date(ts).toISOString().slice(0, 10);
    const lvl = Math.max(1, Math.min(5, Math.round(Number(ev.scaffoldLevel) || 3)));
    for (const sk of ev.skills || []) {
      const prev = runningLowest.get(sk);
      if (prev === undefined || lvl < prev) runningLowest.set(sk, lvl);
    }
    const vals = [...runningLowest.values()].map(scaffoldToIndependence);
    const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    dayBuckets.set(dayKey, avg);
  }

  const trend = [...dayBuckets.entries()].map(([date, value]) => ({ date, value }));
  const weekAgo = now - 7 * 86_400_000;
  const olderEvents = events.filter((e) => (e.timestamp || 0) <= weekAgo);
  const olderLowest = lowestScaffoldBySkill(olderEvents);
  const olderScores = [...olderLowest.values()].map(scaffoldToIndependence);
  const lastWeekIndex = olderScores.length
    ? Math.round(olderScores.reduce((a, b) => a + b, 0) / olderScores.length)
    : null;

  const improvedSinceLastWeek = lastWeekIndex !== null && index > lastWeekIndex;
  return {
    index,
    skillsTracked: lowest.size,
    lastWeekIndex,
    deltaFromLastWeek: lastWeekIndex === null ? 0 : index - lastWeekIndex,
    improvedSinceLastWeek,
    trend,
  };
}

/**
 * Teacher Fade Planner: surfaces skills stuck at high scaffolds (4–5) and prioritizes
 * which ones are ready to fade first (high success rate at high scaffold -> drop 1 level).
 */
export function buildTeacherFadePlan(events = [], now = Date.now()) {
  const mastery = estimateMasteryBySkill(events, now);
  const stuckAtHigh = [];
  const readyToFade = [];

  for (const [skillId, rec] of mastery.entries()) {
    const skill = getSkill(skillId);
    const low = rec.lowestSuccessfulScaffold ?? 5;
    const accuracy = rec.attempts ? rec.correctCount / rec.attempts : 0;
    const item = {
      skillId,
      canDoEn: skill?.canDoEn || skillId,
      canDoEs: skill?.canDoEs || skillId,
      lowestSuccessfulScaffold: low,
      recommendedNextLevel: recommendStartScaffold(skillId, events),
      attempts: rec.attempts,
      accuracy: Number(accuracy.toFixed(2)),
      pMastery: rec.pMastery,
    };
    if (low >= 4 && rec.attempts >= 2) {
      if (accuracy >= 0.7) readyToFade.push(item);
      else stuckAtHigh.push(item);
    }
  }
  readyToFade.sort((a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts);
  stuckAtHigh.sort((a, b) => a.accuracy - b.accuracy);
  return { readyToFade, stuckAtHigh };
}

/**
 * Render an inline SVG sparkline chart of the Independence Index over time.
 */
export function renderIndependenceTrendSvg(trend = []) {
  const width = 420;
  const height = 120;
  const pad = 18;
  if (!trend.length) {
    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Independence trend chart: no practice recorded yet" style="background:var(--aw-surface);border-radius:8px;max-width:100%"><text x="20" y="64" fill="var(--aw-ink-muted)" font-size="14">Complete an activity to start your Independence trend.</text></svg>`;
  }
  const pts = trend.map((pt, i) => {
    const x = trend.length === 1 ? width / 2 : pad + (i / (trend.length - 1)) * (width - pad * 2);
    const y = height - pad - (Math.max(0, Math.min(100, pt.value)) / 100) * (height - pad * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), ...pt };
  });
  const polyline = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const dots = pts
    .map(
      (p) =>
        `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="var(--aw-brand)"><title>${p.date}: ${p.value}/100</title></circle>`,
    )
    .join("");
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Independence Index trend from ${pts[0].value} to ${pts[pts.length - 1].value}" style="background:var(--aw-surface);border-radius:8px;max-width:100%">
    <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="var(--aw-border)" stroke-width="1"/>
    <line x1="${pad}" y1="${pad}" x2="${width - pad}" y2="${pad}" stroke="var(--aw-border)" stroke-dasharray="4 4" stroke-width="1"/>
    <polyline fill="none" stroke="var(--aw-brand)" stroke-width="3" points="${polyline}"/>
    ${dots}
  </svg>`;
}
