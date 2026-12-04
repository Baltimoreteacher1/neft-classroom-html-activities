// PLC Data Prep: drafts the data-team protocol (glows, grows, patterns, next steps, re-teach groups) from the analysis.
// Every sentence states a number the teacher can see in the tables; nothing is guessed. Pure functions.
import { r0, shown, timeline } from "./plc-score.js";

export const FIELDS = [
  { key: "strengths", label: "Glows", hint: "What went well, with numbers." },
  { key: "gaps", label: "Grows", hint: "Where students lost points." },
  { key: "patterns", label: "Patterns", hint: "Who or what the scores line up with." },
  { key: "reteachNotes", label: "Re-teach groups", hint: "Who meets with you, and for what." },
  { key: "actions", label: "Next steps", hint: "What the team will do, and by when." },
];

const MAX_NAMES = 12;
const pct = (n) => `${r0(n)}%`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function names(list, mode) {
  const all = list.map((s) => shown(s.name ?? s, mode));
  return all.length > MAX_NAMES
    ? `${all.slice(0, MAX_NAMES).join(", ")}, and ${all.length - MAX_NAMES} more`
    : all.join(", ");
}

const rated = (list) => list.filter((x) => x.pct !== null);

function glows(a, an, prev) {
  if (!an.count) return "Add scores to draft this section.";
  const lines = [
    `${an.atProf} of ${plural(an.count, "student")} (${pct(an.atProfPct)}) scored Proficient or above${a.standard ? ` on ${a.standard}` : ""}. The class average was ${pct(an.avgPct)}.`,
  ];
  const best = rated(an.items).sort((x, y) => y.pct - x.pct)[0];
  if (best && best.pct >= an.cuts.pr)
    lines.push(`Strongest item: ${best.label} (${pct(best.pct)} of points).`);
  const bestSkill = [...an.skills].sort((x, y) => y.pct - x.pct)[0];
  if (bestSkill && an.skills.length > 1 && bestSkill.pct >= an.cuts.pr) {
    lines.push(`Strongest skill: ${bestSkill.skill} (${pct(bestSkill.pct)}).`);
  }
  if (prev) {
    const d = an.avgPct - prev.avgPct;
    lines.push(
      `Compared with ${prev.name}: the average ${d >= 0 ? "rose" : "fell"} ${Math.abs(r0(d))} points and ${pct(an.atProfPct)} are Proficient or above (was ${pct(prev.atProfPct)}).`,
    );
  }
  return lines.join("\n");
}

function grows(an) {
  if (!an.count) return "Add scores to find where students lost points.";
  const low = an.bands.ap.length + an.bands.be.length;
  const lines = [
    low
      ? `${plural(low, "student")} scored under the Proficient cut of ${an.cuts.pr}%.`
      : `Nobody fell under the Proficient cut of ${an.cuts.pr}%. Look at the Exceeds band for a stretch task.`,
  ];
  const hard = rated(an.items)
    .filter((i) => i.pct < an.cuts.pr)
    .sort((x, y) => x.pct - y.pct)
    .slice(0, 3);
  if (hard.length)
    lines.push(`Hardest items: ${hard.map((i) => `${i.label} (${pct(i.pct)})`).join(", ")}.`);
  const weak = an.skills
    .filter((s) => s.pct < an.cuts.pr)
    .sort((x, y) => x.pct - y.pct)
    .slice(0, 2);
  if (weak.length)
    lines.push(`Weakest skills: ${weak.map((s) => `${s.skill} (${pct(s.pct)})`).join(", ")}.`);
  return lines.join("\n");
}

const levelBand = (an, from, to) => {
  const rows = an.wida.filter((g) => g.key >= from && g.key <= to);
  const n = rows.reduce((t, g) => t + g.n, 0);
  return { n, avg: n ? rows.reduce((t, g) => t + g.avgPct * g.n, 0) / n : 0 };
};

function patterns(an) {
  if (!an.count) return "Add scores to look for patterns.";
  const lines = [];
  const low = levelBand(an, 1, 2);
  const high = levelBand(an, 4, 6);
  if (low.n >= 3 && high.n >= 3) {
    const gap = high.avg - low.avg;
    lines.push(
      gap >= 15
        ? `Students at WIDA 1-2 averaged ${pct(low.avg)}, ${r0(gap)} points under students at WIDA 4-6 (${pct(high.avg)}). Check whether the items asked for more reading than their level supports before changing the plan.`
        : `Scores were close across WIDA levels: WIDA 1-2 averaged ${pct(low.avg)} and WIDA 4-6 averaged ${pct(high.avg)}.`,
    );
  }
  const lang = an.langs.filter((g) => g.n >= 3).sort((x, y) => x.avgPct - y.avgPct)[0];
  if (lang && an.avgPct - lang.avgPct >= 15) {
    lines.push(
      `Students who speak ${lang.label} (${lang.n}) averaged ${pct(lang.avgPct)}, ${r0(an.avgPct - lang.avgPct)} points under the class.`,
    );
  }
  const everyone = rated(an.items).filter((i) => i.pct < 50);
  if (everyone.length)
    lines.push(
      `Missed by about half the class or more: ${everyone.map((i) => i.label).join(", ")}. That points to the teaching or the item, not to a few students.`,
    );
  const few = rated(an.items).filter(
    (i) =>
      i.pct >= 50 &&
      i.pct < an.cuts.pr &&
      i.missedLow >= i.missedBy.length * 0.8 &&
      i.missedBy.length > 0,
  );
  if (few.length)
    lines.push(
      `Missed mostly by students in the Approaching and Below bands: ${few.map((i) => i.label).join(", ")}.`,
    );
  if (!lines.length)
    lines.push("No clear pattern yet. Add item columns or WIDA levels to see more.");
  if (an.count < 8 || an.wida.some((g) => g.n < 5))
    lines.push("Groups under 5 students are a lead to check, not a finding.");
  return lines.join("\n");
}

function reteach(an, mode) {
  if (!an.count) return "Groups will appear here after scores are added.";
  const lines = [];
  if (an.bands.be.length) lines.push(`Below, intensive re-teach: ${names(an.bands.be, mode)}`);
  if (an.bands.ap.length)
    lines.push(`Approaching, targeted small group: ${names(an.bands.ap, mode)}`);
  for (const s of an.skills.filter((x) => x.below.length))
    lines.push(`Skill group, ${s.skill}: ${names(s.below, mode)}`);
  if (an.bands.ex.length) lines.push(`Exceeds, extension: ${names(an.bands.ex, mode)}`);
  return lines.join("\n") || "Nobody needs a re-teach group on this assessment.";
}

function steps(an) {
  if (!an.count) return "- \n- ";
  const lines = [];
  const everyone = rated(an.items).filter((i) => i.pct < 50);
  const weak = an.skills.filter((s) => s.pct < an.cuts.pr).sort((x, y) => x.pct - y.pct)[0];
  if (everyone.length)
    lines.push(
      `- Whole class: re-teach ${everyone.map((i) => i.label).join(", ")} in a short mini-lesson this week.`,
    );
  else if (weak) lines.push(`- Whole class: revisit ${weak.skill} with a short mini-lesson.`);
  const low = an.bands.ap.length + an.bands.be.length;
  if (low)
    lines.push(
      `- Small group: meet the ${plural(low, "student")} under ${an.cuts.pr}% within a week.`,
    );
  const lowWida = levelBand(an, 1, 2);
  const highWida = levelBand(an, 4, 6);
  if (lowWida.n >= 3 && highWida.n >= 3 && highWida.avg - lowWida.avg >= 15) {
    lines.push(
      "- Language support: add sentence frames and visuals to the items WIDA 1-2 students missed, then check again.",
    );
  }
  lines.push("- Re-check this standard after re-teaching, on: ____________");
  return lines.join("\n");
}

/** The most recent earlier assessment in the saved list, as a { name, avgPct, atProfPct } row, or null. */
export function previousOf(list, a) {
  const rows = timeline(list);
  const i = rows.findIndex((r) => r.id === a.id);
  return i > 0 ? rows[i - 1] : null;
}

export function draftProtocol(a, an, { mode = "names", prev = null } = {}) {
  return {
    strengths: glows(a, an, prev),
    gaps: grows(an),
    patterns: patterns(an),
    reteachNotes: reteach(an, mode),
    actions: steps(an),
  };
}
