// Strategy Studio recommendation layer: deterministic, explainable rules (no AI call, no network).
// Every recommendation carries its reasons as i18n keys + params so the page can show WHY in either language.
// Proficiency changes which scaffold tier a teacher uses; it never filters out grade-level strategies.
import { domainLevel, isExited, isNewcomer, tierOf, TIERS } from "./engine.js";

/** Tier counts for one domain across a set of students (active only). */
export function tierMix(students, domain, today) {
  const mix = { high: 0, moderate: 0, light: 0, unscored: 0 };
  for (const s of students) {
    if (isExited(s.profile, today)) continue;
    mix[tierOf(domainLevel(s, domain)?.value) || "unscored"]++;
  }
  return mix;
}
/** The tier most students in the mix need (ties go to more support). */
export function dominantTier(mix) {
  const top = Math.max(mix.high || 0, mix.moderate || 0, mix.light || 0);
  return top > 0 ? TIERS.find((t) => (mix[t] || 0) === top) : null;
}

/**
 * Score every strategy for a teaching context. ctx fields are all optional:
 *   grade (0-12), subject (math|science|ela|social-studies), phase, domain (primary), domain2, klu, minutes,
 *   focus (focus id), mix (tier counts in the primary domain), newcomers (count), exclude (Set of slugs), routineOnly
 * Returns [{a, score, reasons: [{key, params}], tier}] best first. Grade is a hard limit (a strategy outside the grade
 * band is not shown); everything else only ranks.
 */
export function recommend(index, ctx = {}, limit = 6) {
  const out = [];
  const tier = ctx.mix ? dominantTier(ctx.mix) : null;
  for (const a of index) {
    if (ctx.exclude?.has(a.slug)) continue;
    if (typeof ctx.grade === "number" && (ctx.grade < a.g[0] || ctx.grade > a.g[1])) continue;
    if (ctx.routineOnly && a.format !== "routine") continue;
    let score = 0;
    const reasons = [];
    if (ctx.domain) {
      if (a.domains[0] === ctx.domain) {
        score += 4;
        reasons.push({ key: "ss.why.primary", params: { domain: ctx.domain } });
      } else if (a.domains.includes(ctx.domain)) {
        score += 2;
        reasons.push({ key: "ss.why.secondary", params: { domain: ctx.domain } });
      } else continue;
    }
    if (ctx.domain2 && a.domains.includes(ctx.domain2)) {
      score += 1;
      reasons.push({ key: "ss.why.alsoDomain", params: { domain: ctx.domain2 } });
    }
    if (ctx.klu) {
      if (a.klu.includes(ctx.klu)) {
        score += 3;
        reasons.push({ key: "ss.why.klu", params: { klu: ctx.klu } });
      } else score -= 1;
    }
    if (ctx.phase) {
      if (a.best === ctx.phase) {
        score += 3;
        reasons.push({ key: "ss.why.phase", params: { phase: ctx.phase } });
      } else if (a.also.includes(ctx.phase)) {
        score += 1.5;
        reasons.push({ key: "ss.why.phaseAlso", params: { phase: ctx.phase } });
      } else score -= 1;
    }
    if (ctx.subject && a.focus.includes(ctx.subject)) {
      score += 2;
      reasons.push({ key: "ss.why.subject", params: { subject: ctx.subject } });
    }
    if (ctx.focus && a.focus.includes(ctx.focus)) {
      score += 2;
      reasons.push({ key: "ss.why.focus", params: { focus: ctx.focus } });
    }
    if (typeof ctx.minutes === "number") {
      if (a.minutes[0] <= ctx.minutes) {
        score += 1;
        reasons.push({ key: "ss.why.fits", params: { min: a.minutes[0], max: a.minutes[1] } });
      } else score -= 3;
    }
    if (ctx.newcomers > 0 && a.focus.includes("newcomer")) {
      score += 2;
      reasons.push({ key: "ss.why.newcomer", params: { n: ctx.newcomers } });
    }
    if (tier) reasons.push({ key: `ss.why.tier.${tier}`, params: { domain: a.domains[0] } });
    out.push({ a, score, reasons, tier });
  }
  return out
    .sort((x, y) => y.score - x.score || x.a.title.en.localeCompare(y.a.title.en))
    .slice(0, limit);
}

/** Strategies to compare with this one: same sub-strand first, then same practice and primary domain. */
export function similar(index, a, limit = 4) {
  return index
    .filter((b) => b.slug !== a.slug)
    .map((b) => ({
      b,
      s:
        (b.sub === a.sub ? 3 : 0) +
        (b.practice === a.practice ? 1 : 0) +
        (b.domains[0] === a.domains[0] ? 1 : 0),
    }))
    .filter((x) => x.s >= 2)
    .sort((x, y) => y.s - x.s || x.b.title.en.localeCompare(y.b.title.en))
    .slice(0, limit)
    .map((x) => x.b);
}

/* ---------- flexible, task-specific grouping ---------- */

/**
 * The evidence a grouping decision rests on for one student and domain. A recent teacher-rated goal evidence entry in
 * that domain outranks a level; with neither, the student is "unscored" and is never silently placed by guesswork.
 */
export function groupingSignal(s, domain, goals = []) {
  const ev = goals
    .filter((g) => g.studentId === s.id && g.domain === domain)
    .flatMap((g) => g.evidence || [])
    .filter((e) => e.rating)
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);
  const RATING = { "not-yet": 1.5, approaching: 3, meets: 4.5, exceeds: 5.5 };
  if (ev) return { value: RATING[ev.rating], source: "evidence", rating: ev.rating };
  const lv = domainLevel(s, domain);
  return lv ? { value: lv.value, source: lv.source } : null;
}

/**
 * Suggest groups for one task. opts: {domain, size (2-8), mode: "similar"|"mixed", basis: "need"|"strength"}.
 *   similar  students with similar evidence together (targeted support), groups ordered most-support first
 *   mixed    each group spans the range (snake draft), so stronger models sit with emerging speakers
 *   strength (basis) groups by each student's strongest domain, so a group leads with what it does well
 * Returns {groups: [{id, studentIds, tier, reasonKey, params}], unscored: [ids]}. Teachers can move anyone afterwards.
 */
export function suggestGroups(
  students,
  goals,
  today,
  { domain = "Speaking", size = 4, mode = "similar", basis = "need" } = {},
) {
  const active = students.filter((s) => !isExited(s.profile, today));
  const n = Math.min(8, Math.max(2, size | 0));
  if (basis === "strength") {
    const by = new Map();
    const unscored = [];
    for (const s of active) {
      const best = ["Listening", "Speaking", "Reading", "Writing"]
        .map((d) => ({ d, v: domainLevel(s, d)?.value }))
        .filter((x) => typeof x.v === "number")
        .sort((x, y) => y.v - x.v)[0];
      if (!best) unscored.push(s.id);
      else by.set(best.d, [...(by.get(best.d) || []), s.id]);
    }
    const groups = [];
    for (const [d, ids] of by)
      for (let i = 0; i < ids.length; i += n)
        groups.push({
          id: `g${groups.length + 1}`,
          studentIds: ids.slice(i, i + n),
          tier: null,
          reasonKey: "ss.group.strength",
          params: { domain: d },
        });
    return { groups, unscored };
  }
  const scored = [];
  const unscored = [];
  for (const s of active) {
    const sig = groupingSignal(s, domain, goals);
    if (sig) scored.push({ id: s.id, v: sig.value, newcomer: isNewcomer(s, today) });
    else unscored.push(s.id);
  }
  scored.sort((a, b) => a.v - b.v || a.id.localeCompare(b.id));
  const count = Math.max(1, Math.ceil(scored.length / n));
  let groups;
  if (mode === "mixed") {
    groups = Array.from({ length: count }, () => []);
    scored.forEach((x, i) => {
      const round = Math.floor(i / count);
      const slot = round % 2 === 0 ? i % count : count - 1 - (i % count);
      groups[slot].push(x);
    });
  } else {
    groups = [];
    for (let i = 0; i < scored.length; i += n) groups.push(scored.slice(i, i + n));
  }
  return {
    groups: groups
      .filter((g) => g.length)
      .map((g, i) => {
        const avg = g.reduce((t, x) => t + x.v, 0) / g.length;
        const tier = mode === "mixed" ? null : tierOf(avg);
        return {
          id: `g${i + 1}`,
          studentIds: g.map((x) => x.id),
          tier,
          reasonKey: mode === "mixed" ? "ss.group.mixed" : `ss.group.similar.${tier}`,
          params: { domain, n: g.length, newcomers: g.filter((x) => x.newcomer).length },
        };
      }),
    unscored,
  };
}

/** A rotation schedule: every group visits every station once, rounds of `minutes`. */
export function rotation(groupIds, stations, minutes = 15) {
  const rounds = [];
  const k = Math.max(groupIds.length, stations.length);
  for (let r = 0; r < k; r++)
    rounds.push({
      round: r + 1,
      minutes,
      slots: groupIds.map((g, i) => ({ group: g, station: stations[(i + r) % stations.length] })),
    });
  return rounds;
}

/* ---------- lesson sequence ---------- */

/**
 * Build an editable lesson: the ten sequence steps (supports.json), minutes from each step's share of the time, a
 * recommended strategy for each step from that step's lesson phase, and the support for each tier inside the step.
 * ctx: {grade, subject, domain, domain2, klu, minutes, mix, newcomers}. Strategies are not repeated within a lesson.
 */
export function buildLesson(index, steps, ctx) {
  const total = Math.min(240, Math.max(20, ctx.minutes | 0 || 45));
  const mins = splitMinutes(total, steps.map((s) => s.share));
  const used = new Set();
  const out = steps.map((s, i) => {
    const pick = recommend(index, { ...ctx, phase: s.phase, minutes: mins[i] + 5, exclude: used, routineOnly: mins[i] < 15 }, 1)[0];
    if (pick) used.add(pick.a.slug);
    return { id: s.id, phase: s.phase, minutes: mins[i], strategy: pick?.a.slug || null, reasons: pick?.reasons || [], notes: "" };
  });
  return { total: out.reduce((t, s) => t + s.minutes, 0), steps: out };
}

/** Whole minutes for each step from its share: at least 2 each, summing exactly to total (largest remainder). */
export function splitMinutes(total, shares) {
  const raw = shares.map((s) => total * s);
  const out = raw.map((r) => Math.max(2, Math.floor(r)));
  let diff = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f || a.i - b.i);
  for (let k = 0; diff > 0; k = (k + 1) % out.length, diff--) out[order[k].i]++;
  const big = raw.map((r, i) => ({ i, r })).sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; diff < 0 && big.some((x) => out[x.i] > 2); k = (k + 1) % out.length) if (out[big[k].i] > 2) (out[big[k].i]--, diff++);
  return out;
}
