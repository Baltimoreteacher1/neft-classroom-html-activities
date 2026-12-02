// Compact pacing calendar for the family hub's "This week" card.
// Row: [isoDate, lessonId | 0, kind, curriculumUnit | 0] (see functions/_lib/pfa/this-week.js).
const KIND = {
  "Core Lesson": "L",
  "Continued Lesson": "L",
  "Catch-Up": "L",
  Review: "R",
  Assessment: "A",
  Project: "P",
  Flex: "F",
  "MCAP / Testing": "T",
  "No Instruction": "N",
};

export function calendarRows(baseline) {
  const unitOf = Object.fromEntries(baseline.units.map((u) => [u.key, u.curriculumUnit]));
  return baseline.days.map((d) => {
    const p = d.plan || {};
    const lesson = p.lessonId ? p.lessonId.replace(/-catchup$/, "") : 0;
    const kind = lesson ? "L" : (KIND[p.dayType] ?? "N");
    return [d.date, lesson, kind, unitOf[p.unitKey] || 0];
  });
}
