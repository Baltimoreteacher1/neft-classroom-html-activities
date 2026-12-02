// "This week" for the family hub: which lesson should a family open, given the district pacing
// calendar and today's date. Pure (no DOM, no clock): the browser passes today's local date, tests
// pass mocked ones. Runs in the browser, so it uses no imports.
//
// Calendar rows (built by scripts/pfa/build-pfa-bundle.mjs from data/pacing-baseline-2026-27.json):
//   [isoDate, lessonId | 0, kind, curriculumUnit | 0]
//   kind  L lesson day   R review   A assessment   P project   F flex   T testing   N no school
// Weekends are absent. A "-catchup" lesson id is already reduced to its core lesson id.
//
// pickThisWeek(rows, todayIso) -> { mode, lesson, unit, week[], next? }
//   mode "lesson"  a lesson is being taught this week (or the next school week, on a weekend)
//   mode "review"  the week has no new lesson (review, test, project, flex): revisit the unit's latest lesson
//   mode "break"   no school this week: `lesson` is the first lesson after the break
//   mode "none"    outside the school year: no hero, the unit path only

const MS_DAY = 86400000;
const toMs = (iso) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (ms) => new Date(ms).toISOString().slice(0, 10);
const dow = (iso) => new Date(toMs(iso)).getUTCDay(); // 0 Sun .. 6 Sat

export function weekBounds(iso) {
  // Weekend looks ahead to the coming school week; Monday..Friday use their own week.
  let ms = toMs(iso);
  const d = dow(iso);
  if (d === 6) ms += 2 * MS_DAY;
  if (d === 0) ms += MS_DAY;
  const monday = ms - ((new Date(ms).getUTCDay() + 6) % 7) * MS_DAY;
  return { start: toIso(monday), end: toIso(monday + 4 * MS_DAY), ref: toIso(ms) };
}

export function pickThisWeek(rows, todayIso) {
  const { start, end, ref } = weekBounds(todayIso);
  const inWeek = rows.filter((r) => r[0] >= start && r[0] <= end);
  const week = [...new Set(inWeek.filter((r) => r[1]).map((r) => r[1]))];
  const today = rows.find((r) => r[0] === ref);

  if (today && today[1]) return { mode: "lesson", lesson: today[1], unit: today[3], week };
  if (week.length) {
    const upcoming = inWeek.find((r) => r[1] && r[0] >= ref);
    const lesson = upcoming ? upcoming[1] : week[week.length - 1];
    const row = inWeek.find((r) => r[1] === lesson);
    return { mode: "lesson", lesson, unit: row[3], week };
  }
  const school = inWeek.filter((r) => r[2] !== "N");
  if (school.length) {
    // Review, test, project or flex days only: send families to the latest lesson of that unit.
    const unit = (today?.[3] ? today : school[0])[3];
    let latest = 0;
    for (const r of rows) if (r[0] <= ref && r[1] && r[3] === unit) latest = r[1];
    return { mode: "review", lesson: latest || 0, unit, week: latest ? [latest] : [] };
  }
  const after = rows.find((r) => r[0] > ref && r[1]);
  if (inWeek.length && after) return { mode: "break", lesson: after[1], unit: after[3], week: [] };
  return { mode: "none", lesson: 0, unit: 0, week: [] };
}
