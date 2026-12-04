// A small, language-focused example log. Ids start with "ex-" so "Remove the example" deletes only these.
import { addDays } from "./log-model.js";

export const EXAMPLE_PREFIX = "ex-";

export function exampleEntries(today) {
  const day = (n) => addDays(today, n);
  const e = (n, o) => ({
    id: `${EXAMPLE_PREFIX}${n}`,
    outcome: "",
    followUp: false,
    followUpDate: "",
    ...o,
  });
  return [
    e(1, {
      date: day(-1),
      student: "Amira Hassan",
      guardian: "Mr. Hassan",
      method: "Phone",
      reason: "Positive",
      lang: "Arabic",
      interpreter: "Phone interpreter",
      summary:
        "Shared that Amira read her paragraph aloud to the class for the first time. Her father was glad to hear it.",
    }),
    e(2, {
      date: day(-2),
      student: "Mateo Rivera",
      guardian: "Ms. Rivera",
      method: "Text",
      reason: "Missing work",
      lang: "Spanish",
      interpreter: "Translated message",
      summary:
        "Asked about two missing writing tasks. Mother will check the homework folder each night.",
      followUp: true,
      followUpDate: day(4),
      outcome: "Mother checks the folder nightly",
    }),
    e(3, {
      date: day(-4),
      student: "Linh Tran",
      guardian: "Mrs. Tran",
      method: "Email",
      reason: "Conference",
      lang: "Vietnamese",
      interpreter: "Translated message",
      summary: "Invited the family to a conference about Linh's progress in speaking and writing.",
      followUp: true,
      followUpDate: day(2),
      outcome: "Waiting for a reply",
    }),
    e(4, {
      date: day(-8),
      student: "Fatima Diallo",
      guardian: "Mr. Diallo",
      method: "Phone",
      reason: "Language progress",
      lang: "French",
      interpreter: "Bilingual staff",
      summary:
        "Talked about Fatima's move from WIDA 2 to 3 in speaking. Asked the family to keep talking with her at home in French.",
      followUp: true,
      followUpDate: day(-1),
    }),
    e(5, {
      date: day(-10),
      student: "Oleksandr Bondar",
      guardian: "Ms. Bondar",
      method: "In person",
      reason: "Academic",
      lang: "Ukrainian",
      interpreter: "In-person interpreter",
      summary:
        "Met at pickup with an interpreter. Agreed on a short reading routine of 15 minutes a night.",
      followUp: true,
      followUpDate: day(-3),
      followUpDone: true,
    }),
    e(6, {
      date: day(-13),
      student: "Sana Ahmed",
      guardian: "Ms. Ahmed",
      method: "Note home",
      reason: "Attendance",
      lang: "English",
      interpreter: "",
      summary: "Sent a note about three late arrivals this week.",
    }),
  ];
}
