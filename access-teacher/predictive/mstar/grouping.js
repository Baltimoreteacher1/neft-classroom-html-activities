// Flexible instructional grouping for the MSTAR lab.
//
// Groups are temporary and editable, and they are built on a shared CONTENT + LANGUAGE need, not on the WIDA
// Overall score. The rule is deliberately transparent (small classes do not support meaningful clustering, and
// a cluster a teacher cannot explain is worse than no cluster):
//   1. Each student's first priority demand in this subject.
//   2. Split by language band: still-building (below 3.0), developing (3.0 to 3.9), secure (4.0 and above).
//   3. Split any group larger than the maximum size, keeping the band together.
// A student with no priority demand goes into a "keep grade-level work" group, which is real information.
import { bandOf } from "./evidence.js";
import { demandById, languageContentClass } from "./demands.js";

export const GROUPING_VERSION = "2026-12-12.1";

export function recommendGroups({ students, bundles, subject = "math", maxSize = 5 }) {
  const buckets = new Map();
  for (const st of students) {
    const r = bundles[st.id]?.readinessBySubject?.[subject];
    const priority = r?.priorities?.[0] || null;
    const level = r?.wida?.overall ?? null;
    const band = bandOf(level);
    const bandKey = level == null ? "unknown" : level < 3 ? "building" : level < 4 ? "developing" : "secure";
    const demandId = priority?.demand?.id || "grade-level-transfer";
    const key = `${demandId}|${bandKey}`;
    if (!buckets.has(key))
      buckets.set(key, {
        demandId,
        bandKey,
        band: band.label,
        members: [],
        levels: [],
      });
    const b = buckets.get(key);
    b.members.push({ student: st, readiness: r, level, priority });
    if (level != null) b.levels.push(level);
  }
  const groups = [];
  let n = 0;
  for (const b of [...buckets.values()].sort((x, y) => y.members.length - x.members.length)) {
    for (let i = 0; i < b.members.length; i += maxSize) {
      const members = b.members.slice(i, i + maxSize);
      const demand = demandById(b.demandId);
      n++;
      groups.push({
        id: `g${n}-${b.demandId.slice(0, 12)}`,
        name: demand ? `${demand.label} (${b.band})` : `Grade-level transfer (${b.band})`,
        subject,
        demandId: b.demandId,
        demandLabel: demand?.label || "Grade-level transfer",
        unlikelyToNeed: !demand,
        grade: members[0]?.readiness?.grade ?? null,
        low: Math.min(...b.levels.filter((x) => x != null), Infinity),
        band: b.band,
        className: demand ? languageContentClass(demand) : "transfer",
        rationale: demand
          ? `${members.length} student${members.length === 1 ? "" : "s"} share one demand (${demand.label}) and sit in the ${b.band} language band. Grouped together so the same visual support and the same sentence frame work for everyone.`
          : `${members.length} student${members.length === 1 ? "" : "s"} have no demand above their WIDA profile in this subject. Keep grade-level work and check transfer.`,
        priorities: demand ? [demand.plain, demand.functions[0]] : ["Keep grade-level content; monitor independent transfer."],
        activities: demand ? demand.classroomTask.steps : ["Grade-level task, then a short written explanation."],
        formative: demand ? demand.diagnostic.written.prompt : "One written explanation of today's task.",
        resources: [],
        regroupWhen: demand ? demand.fadeWhen : "After the transfer task, if the explanation holds unaided.",
        members: members.map((m) => ({
          studentId: m.student.id,
          name: m.student.name,
          level: m.level,
          priority: m.priority?.demand?.label || null,
        })),
      });
    }
  }
  return {
    groups,
    subject,
    rule: `Shared priority demand, then language band (below 3.0 / 3.0-3.9 / 4.0 and above), then groups of at most ${maxSize}.`,
    caveat:
      "A group is a planning arrangement, not a placement. Move students as soon as the fade criterion is met, and never use a group to decide access to grade-level content.",
  };
}

/** Edit helper: move one student between groups; returns new groups, never mutates. */
export function moveMember(groups, studentId, toGroupId) {
  const next = groups.map((g) => ({ ...g, members: g.members.filter((m) => m.studentId !== studentId) }));
  const target = next.find((g) => g.id === toGroupId);
  if (!target) return groups;
  const from = groups.find((g) => g.members.some((m) => m.studentId === studentId));
  const member = from?.members.find((m) => m.studentId === studentId);
  if (!member) return groups;
  target.members = [...target.members, member];
  return next.filter((g) => g.members.length);
}
