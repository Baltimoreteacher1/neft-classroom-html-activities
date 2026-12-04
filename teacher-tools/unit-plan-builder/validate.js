// Checks the builder's state before download. Errors block the download; warnings do not.
// Each issue names where to fix it: { step, focus: element id, message }.
import { isISO, isSchoolDay, makeCalendar, parseSkipDays } from "./dates.js";
import { usableLessons } from "./plan.js";

const TIME = /^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i;
const POINTS = /^\d+(\.\d+)?$/;

export function validate(state) {
  const errors = [];
  const warnings = [];
  const { setup } = state;
  const err = (step, focus, message) => errors.push({ step, focus, message });
  const warn = (step, focus, message) => warnings.push({ step, focus, message });

  if (!setup.course_url)
    err(
      0,
      "course_url",
      "Add your Canvas course address. Open your course in Canvas and copy the address from the browser bar.",
    );
  else if (!/^https?:\/\//i.test(setup.course_url))
    err(0, "course_url", "The course address must start with https://");
  else if (/example\.instructure\.com/i.test(setup.course_url))
    err(
      0,
      "course_url",
      "That is the example course address. Replace it with the address of your own Canvas course.",
    );
  else if (!/\/courses\/\d+/.test(setup.course_url))
    warn(
      0,
      "course_url",
      "Canvas course addresses usually contain /courses/ and a number. Check that you copied the whole address.",
    );

  if (!setup.module_name)
    err(0, "module_name", "Give the unit a name. It becomes the module title in Canvas.");
  if (setup.module_unlock && !isISO(setup.module_unlock))
    err(0, "module_unlock", "The unlock date is not a real date.");
  for (const k of ["default_release_time", "default_due_time"])
    if (setup[k] && !TIME.test(setup[k]))
      warn(0, k, `Write times like 7:00 AM or 11:59 PM. "${setup[k]}" may not be read correctly.`);

  const cal = makeCalendar(state.calendar);
  const bad = parseSkipDays(state.calendar.skip).bad;
  if (bad.length)
    warn(
      1,
      "calSkip",
      `These no-school days were not understood and are ignored: ${bad.slice(0, 3).join("; ")}.`,
    );

  const used = usableLessons(state.lessons);
  if (!used.length)
    err(1, `${state.lessons[0].id}_title`, "Add at least one lesson with a date and a title.");
  const seen = new Map();
  let previous = "";
  state.lessons.forEach((l, i) => {
    if (!l.title && !l.date) return;
    const n = i + 1;
    if (!l.title) err(1, `${l.id}_title`, `Lesson ${n} needs a title.`);
    if (!l.date) err(1, `${l.id}_date`, `Lesson ${n} needs a date.`);
    else if (!isISO(l.date)) err(1, `${l.id}_date`, `Lesson ${n} has a date that is not real.`);
    if (l.points && !POINTS.test(l.points))
      err(1, `${l.id}_points`, `Lesson ${n}: points must be a number, like 10.`);
    l.extras.forEach((x, j) => {
      if (x.points && !POINTS.test(x.points))
        err(
          1,
          `${l.id}_x${j}_points`,
          `Lesson ${n}, assignment ${j + 1}: points must be a number.`,
        );
      if (!x.title && (x.points || x.body))
        err(
          1,
          `${l.id}_x${j}_title`,
          `Lesson ${n}, assignment ${j + 1} needs a title, or remove it.`,
        );
    });
    if (isISO(l.date)) {
      if (!isSchoolDay(l.date, cal))
        warn(
          1,
          `${l.id}_date`,
          `Lesson ${n} (${l.date}) falls on a day off. Move it, or change your calendar.`,
        );
      if (previous && l.date < previous)
        warn(
          1,
          `${l.id}_date`,
          `Lesson ${n} is dated before the lesson above it. Use "Sort by date" if that is not on purpose.`,
        );
      previous = l.date;
    }
    if (l.title) {
      const key = l.title.trim().toLowerCase();
      if (seen.has(key))
        warn(1, `${l.id}_title`, `Lessons ${seen.get(key)} and ${n} have the same title.`);
      else seen.set(key, n);
    }
    if (l.title && !l.body)
      warn(
        1,
        `${l.id}_body`,
        `Lesson ${n} has no objective or directions. The Canvas page will be empty.`,
      );
  });
  const first = used.find((l) => isISO(l.date))?.date;
  if (setup.module_unlock && first && setup.module_unlock > first)
    warn(
      0,
      "module_unlock",
      "The unit unlocks after the first lesson date, so students cannot open that lesson on time.",
    );
  return { errors, warnings };
}
