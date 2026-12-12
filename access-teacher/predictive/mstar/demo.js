// Fictional demonstration class for the MSTAR lab.
//
// Twelve invented students, written to exercise the cases a teacher actually meets: a student who shows the
// mathematics but not yet the writing, a student with a thin profile, a missing domain, an unverified record, a
// student whose only WIDA record predates the 2025-26 scale reset, a MODEL interim result beside an ACCESS
// annual result, a high oral / low literacy split, and two students in a grade that only has readiness analysis
// for science and social studies.
//
// NOTHING HERE IS REAL. Names are invented, scores are invented, and every screen and export that uses them says
// so. Synthetic data cannot validate a model: this class is for learning the tool, not for testing accuracy.
import { schoolYearOf } from "./registry.js";

export const DEMO_CLASS = "Demonstration class (fictional)";
export const DEMO_TODAY = "2026-09-15";
export const DEMO_YEAR = "2026-27";

const row = (o) => ({
  assessment: "ACCESS",
  year: "2025-26",
  date: "2026-02-10",
  grade: 6,
  levels: {},
  overall: null,
  composites: {},
  scale: {},
  sem: {},
  verified: true,
  synthetic: true,
  ...o,
});

const student = (n, name, section, official) => ({
  id: `demo-mstar-${n}`,
  name,
  section,
  official,
  interim: [],
  entries: [],
  records: {},
  onRoster: true,
  synthetic: true,
});

export const DEMO_STUDENTS = Object.freeze([
  student(1, "Amina K.", DEMO_CLASS, [
    row({
      levels: { Listening: 3.6, Speaking: 3.9, Reading: 3.1, Writing: 2.9 },
      overall: 3.4,
      composites: { Overall: 3.4, Oral: 3.8, Literacy: 3.0, Comprehension: 3.2 },
      scale: { Listening: 402, Speaking: 418, Reading: 371, Writing: 352, Overall: 386 },
      sem: { Listening: 22, Speaking: 26, Reading: 25, Writing: 24 },
    }),
  ]),
  student(2, "Diego R.", DEMO_CLASS, [
    row({
      levels: { Listening: 4.2, Speaking: 4.0, Reading: 4.4, Writing: 4.1 },
      overall: 4.2,
      composites: { Overall: 4.2, Oral: 4.1, Literacy: 4.3, Comprehension: 4.3 },
      scale: { Listening: 455, Speaking: 441, Reading: 468, Writing: 449, Overall: 454 },
      sem: { Listening: 21, Speaking: 25, Reading: 22, Writing: 23 },
    }),
  ]),
  student(3, "Mai T.", DEMO_CLASS, [
    row({
      levels: { Listening: 2.6, Speaking: 2.2, Reading: 2.9, Writing: 2.1 },
      overall: 2.5,
      composites: { Overall: 2.5, Oral: 2.4, Literacy: 2.5, Comprehension: 2.8 },
      scale: { Listening: 315, Speaking: 298, Reading: 342, Writing: 301, Overall: 316 },
      sem: { Listening: 27, Speaking: 29, Reading: 26, Writing: 28 },
    }),
  ]),
  student(4, "Jamal B.", DEMO_CLASS, [
    row({
      levels: { Listening: 3.9, Speaking: 4.1, Reading: 4.0, Writing: 3.7 },
      overall: 3.9,
      composites: { Overall: 3.9, Oral: 4.0, Literacy: 3.9, Comprehension: 4.0 },
      scale: { Listening: 430, Speaking: 436, Reading: 433, Writing: 412, Overall: 428 },
      sem: { Listening: 23, Speaking: 24, Reading: 22, Writing: 25 },
    }),
  ]),
  student(5, "Sofia G.", DEMO_CLASS, [
    row({
      levels: { Listening: 1.9, Speaking: 1.6, Reading: 2.0, Writing: 1.7 },
      overall: 1.8,
      composites: { Overall: 1.8, Oral: 1.8, Literacy: 1.9, Comprehension: 2.0 },
      scale: { Listening: 220, Speaking: 205, Reading: 245, Writing: 212, Overall: 226 },
      sem: { Listening: 30, Speaking: 32, Reading: 29, Writing: 31 },
    }),
  ]),
  student(6, "Omar H.", DEMO_CLASS, [
    row({
      levels: { Listening: 4.8, Speaking: 4.5, Reading: 4.9, Writing: 4.6 },
      overall: 4.7,
      composites: { Overall: 4.7, Oral: 4.7, Literacy: 4.8, Comprehension: 4.9 },
      scale: { Listening: 478, Speaking: 462, Reading: 486, Writing: 470, Overall: 476 },
      sem: { Listening: 19, Speaking: 23, Reading: 20, Writing: 21 },
    }),
  ]),
  student(7, "Lina P.", DEMO_CLASS, [
    row({
      levels: { Listening: 3.2, Speaking: 3.0, Writing: 2.8 },
      overall: 3.0,
      composites: { Overall: 3.0, Oral: 3.1, Literacy: 2.8 },
      notAssessed: ["Reading"],
      scale: { Listening: 372, Speaking: 361, Writing: 344, Overall: 358 },
      sem: { Listening: 24, Speaking: 26, Writing: 27 },
      flags: ["Reading not reported"],
    }),
  ]),
  student(8, "Noah W.", DEMO_CLASS, [
    row({
      levels: { Listening: 3.3, Speaking: 3.1, Reading: 3.4, Writing: 3.0 },
      overall: 3.2,
      composites: { Overall: 3.2, Oral: 3.2, Literacy: 3.2, Comprehension: 3.4 },
      scale: { Listening: 381, Speaking: 372, Reading: 389, Writing: 360, Overall: 375 },
      sem: { Listening: 25, Speaking: 27, Reading: 24, Writing: 26 },
      verified: false,
    }),
  ]),
  student(9, "Fatima S.", DEMO_CLASS, [
    row({
      year: "2024-25",
      date: "2025-02-12",
      grade: 7,
      levels: { Listening: 3.6, Speaking: 3.4, Reading: 3.5, Writing: 3.2 },
      overall: 3.4,
      composites: { Overall: 3.4, Oral: 3.5, Literacy: 3.4 },
      scale: { Listening: 388, Speaking: 376, Reading: 384, Writing: 366, Overall: 379 },
      sem: { Listening: 24, Speaking: 26, Reading: 23, Writing: 25 },
    }),
    row({
      year: "2025-26",
      date: "2026-02-11",
      grade: 8,
      levels: { Listening: 4.1, Speaking: 3.9, Reading: 4.0, Writing: 3.8 },
      overall: 4.0,
      composites: { Overall: 4.0, Oral: 4.0, Literacy: 3.9, Comprehension: 4.1 },
      scale: { Listening: 431, Speaking: 418, Reading: 428, Writing: 410, Overall: 424 },
      sem: { Listening: 22, Speaking: 24, Reading: 21, Writing: 23 },
    }),
  ]),
  student(10, "Kenji M.", DEMO_CLASS, [
    row({
      year: "2024-25",
      date: "2025-02-12",
      grade: 6,
      levels: { Listening: 4.0, Speaking: 3.8, Reading: 3.9, Writing: 3.6 },
      overall: 3.8,
      composites: { Overall: 3.8, Oral: 3.9, Literacy: 3.8 },
      scale: { Listening: 424, Speaking: 410, Reading: 420, Writing: 398, Overall: 414 },
      sem: { Listening: 23, Speaking: 25, Reading: 22, Writing: 24 },
    }),
  ]),
  student(11, "Priya N.", DEMO_CLASS, [
    row({
      levels: { Listening: 4.6, Speaking: 4.4, Reading: 2.8, Writing: 2.6 },
      overall: 3.4,
      composites: { Overall: 3.4, Oral: 4.5, Literacy: 2.7, Comprehension: 3.4 },
      scale: { Listening: 468, Speaking: 452, Reading: 352, Writing: 338, Overall: 402 },
      sem: { Listening: 20, Speaking: 22, Reading: 27, Writing: 28 },
    }),
  ]),
  student(12, "Luis A.", DEMO_CLASS, [
    row({
      year: "2025-26",
      date: "2026-02-13",
      grade: 8,
      levels: { Listening: 2.2, Speaking: 2.0, Reading: 2.3, Writing: 1.9 },
      overall: 2.1,
      composites: { Overall: 2.1, Oral: 2.1, Literacy: 2.1, Comprehension: 2.3 },
      scale: { Listening: 268, Speaking: 254, Reading: 279, Writing: 241, Overall: 262 },
      sem: { Listening: 29, Speaking: 31, Reading: 28, Writing: 30 },
    }),
  ]),
]);

/** Interim MODEL result for Jamal, so one student shows an interim beside an annual record. */
export const DEMO_INTERIM = Object.freeze({
  "demo-mstar-4": [
    {
      assessment: "MODEL_ONLINE",
      year: "2026-27",
      date: "2026-09-09",
      grade: 7,
      levels: { Listening: 4.1, Speaking: 4.2, Reading: 4.0, Writing: 3.8 },
      overall: 4.0,
      composites: { Overall: 4.0, Oral: 4.1, Literacy: 3.9 },
      scale: { Overall: 391 },
      sem: {},
      verified: true,
      synthetic: true,
    },
  ],
});

/** Fictional academic evidence, shaped exactly like the lab's own store. */
export const DEMO_ACADEMIC = Object.freeze([
  { id: "demo-ac-1", studentId: "demo-mstar-1", subject: "math", kind: "MCAP", year: "2024-25", grade: "6", level: 3, score: 742, percent: null, date: "2025-05-14", note: "Fictional. Mathematics, met the standard.", verified: true, source: "demo" },
  { id: "demo-ac-2", studentId: "demo-mstar-1", subject: "ela", kind: "MCAP", year: "2024-25", grade: "6", level: 2, score: 728, percent: null, date: "2025-05-15", note: "Fictional. ELA, partially met.", verified: true, source: "demo" },
  { id: "demo-ac-3", studentId: "demo-mstar-2", subject: "math", kind: "MCAP", year: "2024-25", grade: "6", level: 4, score: 781, percent: null, date: "2025-05-14", note: "Fictional. Mathematics, exceeded.", verified: true, source: "demo" },
  { id: "demo-ac-4", studentId: "demo-mstar-3", subject: "math", kind: "MCAP", year: "2024-25", grade: "6", level: 2, score: 719, percent: null, date: "2025-05-14", note: "Fictional. Mathematics, partially met.", verified: true, source: "demo" },
  { id: "demo-ac-5", studentId: "demo-mstar-5", subject: "math", kind: "MCAP", year: "2024-25", grade: "6", level: 1, score: 688, percent: null, date: "2025-05-14", note: "Fictional. Mathematics, did not meet.", verified: true, source: "demo" },
  { id: "demo-ac-6", studentId: "demo-mstar-6", subject: "math", kind: "MCAP", year: "2024-25", grade: "6", level: 4, score: 795, percent: null, date: "2025-05-14", note: "Fictional. Mathematics, exceeded.", verified: true, source: "demo" },
  { id: "demo-ac-7", studentId: "demo-mstar-8", subject: "math", kind: "benchmark", year: "2025-26", grade: "6", level: null, score: null, percent: 58, date: "2026-03-04", note: "Fictional district benchmark.", verified: false, source: "demo" },
  { id: "demo-ac-8", studentId: "demo-mstar-9", subject: "math", kind: "MCAP", year: "2024-25", grade: "7", level: 3, score: 748, percent: null, date: "2025-05-14", note: "Fictional. Mathematics, met.", verified: true, source: "demo" },
  { id: "demo-ac-9", studentId: "demo-mstar-11", subject: "math", kind: "MCAP", year: "2024-25", grade: "6", level: 3, score: 738, percent: null, date: "2025-05-14", note: "Fictional. Mathematics, met; reading and writing are the lower domains.", verified: true, source: "demo" },
  { id: "demo-ac-10", studentId: "demo-mstar-12", subject: "math", kind: "MCAP", year: "2024-25", grade: "8", level: 1, score: 672, percent: null, date: "2025-05-14", note: "Fictional. Mathematics, did not meet.", verified: true, source: "demo" },
]);

/** A ready demonstration class, assembled the shape the interface expects. */
export function demoStudents() {
  return DEMO_STUDENTS.map((s) => ({
    ...s,
    official: s.official.map((r) => ({ ...r })),
    interim: s.interim.map((r) => ({ ...r })),
  })).map((s) => (DEMO_INTERIM[s.id] ? { ...s, interim: DEMO_INTERIM[s.id].map((r) => ({ ...r })) } : s));
}

export const demoAcademic = () => DEMO_ACADEMIC.map((r) => ({ ...r }));

export const DEMO_BANNER =
  "Fictional demonstration class. Twelve invented students and invented scores, built to show the difficult cases: a missing domain, an unverified record, a record from before the 2025-26 ACCESS reset, and a subject with no state test. Synthetic data cannot validate a model.";

export const demoYear = () => DEMO_YEAR || schoolYearOf(new Date(`${DEMO_TODAY}T12:00:00Z`));
