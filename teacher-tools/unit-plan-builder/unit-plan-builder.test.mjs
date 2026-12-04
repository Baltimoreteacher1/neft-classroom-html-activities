import assert from "node:assert/strict";
import test from "node:test";
import {
  addDays,
  fillDates,
  isSchoolDay,
  makeCalendar,
  parseSkipDays,
  shiftDate,
} from "./dates.js";
import { exampleState } from "./example.js";
import { buildPlan, fileName, PLAN_HEADERS, toCSV } from "./plan.js";
import { emptyState, isBlank, normalizeState } from "./state.js";
import { validate } from "./validate.js";

// Captured from the first version of this page (builder.js before the rewrite) for the inputs below.
const GOLDEN =
  'course_url,https://example.instructure.com/courses/12345\r\nmodule_name,"Unit 3 — Writing, ""Our"" Community"\r\nmodule_unlock,2026-12-07\r\ndefault_release_time,8:00 AM\r\ndefault_due_time,11:59 PM\r\npublish,No\r\nnotify,No\r\n\r\norder,date,type,title,body,links,points,available_from,due,until,module,notes\r\n1,2026-12-07,Module,"Unit 3 — Writing, ""Our"" Community",,,,,,,,\r\n2,2026-12-07,Announcement,Today: L1 — Describe a place,"Good morning, open L1.",,,,,,,\r\n3,2026-12-07,Page,L1 — Describe a place,"Objective: I can describe a place.\nUse: There is/are ...",https://thelanguagepage.com/,,,,,,\r\n4,2026-12-07,Assignment,L1 — Describe a place — Exit Ticket,"Objective: I can describe a place.\nUse: There is/are ...",,10,,,,,\r\n5,2026-12-08,Page,"L2 — Compare, then write","Objective: compare, with commas",,,,,,,';
const setup = {
  course_url: "https://example.instructure.com/courses/12345",
  module_name: 'Unit 3 — Writing, "Our" Community',
  module_unlock: "2026-12-07",
  default_release_time: "8:00 AM",
  default_due_time: "11:59 PM",
  publish: "No",
  notify: "No",
};
const oldLessons = [
  {
    date: "2026-12-07",
    title: "L1 — Describe a place",
    body: "Objective: I can describe a place.\nUse: There is/are ...",
    links: "https://thelanguagepage.com/",
    points: "10",
    announce: "Good morning, open L1.",
  },
  {
    date: "2026-12-08",
    title: "L2 — Compare, then write",
    body: "Objective: compare, with commas",
    links: "",
    points: "",
    announce: "",
  },
  { date: "", title: "", body: "", links: "", points: "", announce: "" },
];

test("download output is byte-identical to the first version", () => {
  const state = normalizeState({ setup, lessons: oldLessons });
  assert.equal(toCSV(state.setup, buildPlan(state.setup, state.lessons)), GOLDEN);
});

test("saved state from the first version opens, and the new fields are optional", () => {
  const s = normalizeState({ setup, lessons: oldLessons });
  assert.equal(s.lessons.length, 3);
  assert.deepEqual(s.lessons[0].extras, []);
  assert.equal(s.setup.notify, "No");
  assert.equal(normalizeState(null).lessons.length, 1);
  assert.equal(normalizeState({ setup: {}, lessons: [] }).setup.default_due_time, "11:59 PM");
});

test("extra assignments add rows after the exit ticket and only when titled", () => {
  const s = normalizeState({
    setup,
    lessons: [
      {
        ...oldLessons[0],
        extras: [
          { title: "Planner", points: "5", body: "" },
          { title: "", points: "3" },
        ],
      },
    ],
  });
  const rows = buildPlan(s.setup, s.lessons);
  assert.deepEqual(
    rows.map((r) => r.type),
    ["Module", "Announcement", "Page", "Assignment", "Assignment"],
  );
  assert.equal(rows[4].title, "Planner");
  assert.equal(rows[4].body, oldLessons[0].body);
});

test("file names and headers", () => {
  assert.equal(fileName("Unit 3: Writing!"), "Unit-Plan-unit-3-writing.csv");
  assert.equal(fileName(""), "Unit-Plan-unit-plan.csv");
  assert.equal(PLAN_HEADERS.length, 12);
});

test("school-day helpers skip weekends and no-school days", () => {
  const cal = makeCalendar({
    weekdays: [1, 2, 3, 4, 5],
    skip: "2026-12-09\n12/21/2026 to 2027-01-01",
  });
  assert.equal(isSchoolDay("2026-12-05", cal), false);
  assert.equal(isSchoolDay("2026-12-09", cal), false);
  assert.deepEqual(fillDates(4, "2026-12-05", cal), [
    "2026-12-07",
    "2026-12-08",
    "2026-12-10",
    "2026-12-11",
  ]);
  assert.equal(shiftDate("2026-12-18", 1, cal), "2027-01-04");
  assert.equal(shiftDate("2027-01-04", -1, cal), "2026-12-18");
  assert.equal(shiftDate("", 3, cal), "");
  assert.equal(addDays("2026-02-28", 1), "2026-03-01");
  const parsed = parseSkipDays("2026-12-24, nonsense, 2026-02-30");
  assert.equal(parsed.days.size, 1);
  assert.deepEqual(parsed.bad, ["nonsense", "2026-02-30"]);
});

test("validation separates blocking errors from warnings", () => {
  const blank = validate(emptyState());
  assert.ok(blank.errors.some((e) => e.focus === "course_url"));
  assert.ok(blank.errors.some((e) => e.focus === "module_name"));
  assert.ok(blank.errors.some((e) => e.message.includes("at least one lesson")));
  const ex = exampleState("2026-12-04");
  assert.ok(validate(ex).errors.some((e) => /example course address/.test(e.message)));
  ex.setup.course_url = "https://school.instructure.com/courses/777";
  const ok = validate(ex);
  assert.deepEqual(ok.errors, []);
  ex.lessons[1].date = "2026-12-05";
  ex.lessons[2].points = "ten";
  ex.lessons[3].title = ex.lessons[0].title;
  ex.setup.default_due_time = "midnight";
  const v = validate(ex);
  assert.ok(v.errors.some((e) => /points must be a number/.test(e.message)));
  assert.ok(v.warnings.some((w) => /day off/.test(w.message)));
  assert.ok(v.warnings.some((w) => /same title/.test(w.message)));
  assert.ok(v.warnings.some((w) => /midnight/.test(w.message)));
});

test("the example unit is language-focused and builds a complete file", () => {
  const ex = exampleState("2026-12-04");
  assert.equal(isBlank(ex), false);
  assert.equal(isBlank(emptyState()), true);
  assert.equal(ex.lessons[0].date, "2026-12-04");
  const rows = buildPlan(ex.setup, ex.lessons);
  assert.equal(rows.filter((r) => r.type === "Page").length, 5);
  assert.doesNotMatch(JSON.stringify(ex), /ratio|fraction|equation|Reveal/i);
});
