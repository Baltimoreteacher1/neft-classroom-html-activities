// Flexible Groups (Part 2 Feature 6): from the SAME anonymous evidence-code pool a class already
// collects (studio/core/evidence.js, LPE1. codes, no names), suggest 2-3 temporary groups with a
// stated reason each (the dominant tag signal in that student's own evidence - a listening rung
// still needed, a misconception recurring, a language function already produced, etc.). A student
// is identified only by their position in the pasted list ("Student 1", "Student 2", ...) - never a
// name, never a stored level. Groups are suggested, then the teacher can move any student between
// groups; nothing here is a permanent record.

import registry from "../flags/registry.js";

export const FLEXIBLE_GROUPS_FLAG_KEY = "bcpss_flexible_groups";
const MAX_GROUPS = 3;
const MIN_GROUPS = 2;

/** Flag on: registry default > local override (tests only). */
export function flexibleGroupsEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === FLEXIBLE_GROUPS_FLAG_KEY)?.default === true;
}

/** The single most frequent item tag across one student's attempt, or null if they have none. */
export function dominantTag(attempt) {
  const counts = new Map();
  for (const item of attempt?.items || []) {
    for (const tag of item.tags || []) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  if (!counts.size) return null;
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/** A short, teacher-readable reason for a tag, without inventing meaning the tag doesn't carry. */
export function reasonForTag(tag) {
  if (!tag) return "No tagged evidence yet - general practice";
  const [kind, detail] = String(tag).split(":");
  const label = detail ? detail.replace(/[-_]/g, " ") : kind.replace(/[-_]/g, " ");
  if (kind === "listening-rung") return `Still needs support at the "${label}" listening rung`;
  if (kind === "fade-rung" || kind === "frame-rung") return `Still needs the "${label}" sentence frame`;
  if (kind === "misconception") return `This unit's "${label}" misconception came up`;
  if (kind === "function" || kind === "klu") return `Already producing: ${label}`;
  return `Most common evidence tag: ${label}`;
}

/**
 * Suggest 2-3 groups from a class's pasted evidence attempts. Each attempt becomes one anonymous
 * student, numbered by paste order only. Students with the same dominant tag are grouped together;
 * groups are then capped to MAX_GROUPS by merging the smallest ones into "general practice" (a tag
 * of null) so a teacher is never handed more stations than they can realistically run.
 */
export function suggestGroups(attempts) {
  const students = (attempts || []).map((attempt, i) => ({
    seat: i + 1,
    tag: dominantTag(attempt),
  }));
  const byTag = new Map();
  for (const s of students) {
    const key = s.tag ?? "__none__";
    if (!byTag.has(key)) byTag.set(key, { tag: s.tag, seats: [] });
    byTag.get(key).seats.push(s.seat);
  }
  let groups = [...byTag.values()];
  while (groups.length > MAX_GROUPS) {
    groups.sort((a, b) => b.seats.length - a.seats.length);
    const smallest = groups.pop();
    const target = groups[groups.length - 1];
    target.seats.push(...smallest.seats);
  }
  if (groups.length < MIN_GROUPS && students.length >= MIN_GROUPS) {
    // Not enough distinct signals to form real groups - split the single pool roughly in half
    // rather than claim a one-group "suggestion" that isn't really flexible grouping.
    const all = students.map((s) => s.seat);
    const half = Math.ceil(all.length / 2);
    groups = [
      { tag: null, seats: all.slice(0, half) },
      { tag: null, seats: all.slice(half) },
    ];
  }
  return groups
    .filter((g) => g.seats.length)
    .map((g) => ({ reason: reasonForTag(g.tag), seats: g.seats.sort((a, b) => a - b) }));
}

/** Move a seat number from whichever group currently holds it into `toIndex`. No-op if invalid. */
export function moveSeat(groups, seat, toIndex) {
  if (!groups[toIndex]) return groups;
  const next = groups.map((g) => ({ ...g, seats: g.seats.filter((s) => s !== seat) }));
  next[toIndex] = { ...next[toIndex], seats: [...next[toIndex].seats, seat].sort((a, b) => a - b) };
  return next;
}

/** One printable station card per group: the group's reason and its (anonymous) seat numbers. */
export function stationCardsHtml(groups, unitTitle) {
  const cards = (groups || [])
    .map(
      (g, i) => `<section class="fg-card">
  <h2>Station ${i + 1}</h2>
  <p class="fg-reason">${escapeHtml(g.reason)}</p>
  <p class="fg-seats">Students: ${g.seats.map((s) => `#${s}`).join(", ") || "(none assigned)"}</p>
</section>`,
    )
    .join("\n");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Flexible Groups - station cards</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:2em;color:#111}.fg-card{break-inside:avoid;margin-bottom:1.5em;padding:1em;border:1px solid #999;border-radius:8px}.fg-reason{font-weight:600}.fg-seats{color:#444}</style>
</head><body>
<h1>${escapeHtml(unitTitle || "Flexible Groups")}</h1>
${cards || "<p>No evidence has been added for this class yet.</p>"}
</body></html>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}
