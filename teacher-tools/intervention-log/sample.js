// Intervention Log: example data, so a first-time teacher can see a chart and every decision rule at work.
// Names are made up. Records carry sample: true so "Remove example data" can take them out again.
import { addDays, isoDate, normalizeRecord } from "./model.js";

const weekly = (start, scores) =>
  scores.map((score, i) => ({ date: addDays(start, i * 7), score }));

export function sampleRecords(today = isoDate()) {
  const d = (offset) => addDays(today, offset);
  const make = (r) => normalizeRecord({ ...r, sample: true, status: r.status || "Active" });
  return [
    make({
      student: "Amira (example)",
      wida: 2,
      lang: "Arabic",
      grade: "4",
      tier: "Tier 2",
      area: "Vocabulary",
      concern: "Academic words from the current unit",
      measure: "Of 10 taught words, how many the student says and uses in a sentence.",
      baseline: 3,
      goal: 8,
      unit: "words of 10",
      strategy:
        "Pre-teach 5-6 words with pictures and the home-language word. Picture check at the start of each session.",
      frequency: "3x/week, 20-30 min, small group of 3-6",
      startDate: d(-42),
      reviewDate: d(14),
      points: weekly(d(-42), [3, 4, 4, 5, 6, 6.5]),
      notes: "Using new words in speaking. Watch for transfer to writing.",
    }),
    make({
      student: "Luis (example)",
      wida: 4,
      lang: "Spanish",
      grade: "5",
      tier: "Tier 3",
      area: "Reading",
      concern: "Reading fluency: accuracy and phrasing",
      measure: "Words read correctly in 1 minute on an unseen passage.",
      baseline: 38,
      goal: 70,
      unit: "words/min",
      strategy: "Repeated reading with a teacher model, then a retell in a sentence frame.",
      frequency: "5x/week, 30 min, 1:1 or pair",
      startDate: d(-35),
      reviewDate: d(21),
      status: "Monitoring",
      points: weekly(d(-35), [38, 40, 39, 41, 40]),
      notes: "Scores are flat. Bring to the next team meeting.",
    }),
    make({
      student: "Chen (example)",
      wida: 3,
      lang: "Mandarin",
      grade: "3",
      tier: "Tier 2",
      area: "Writing",
      concern: "Writing sentences and paragraphs",
      measure: "Score on a 10-minute prompt, 4-point rubric.",
      baseline: 1,
      goal: 3,
      unit: "rubric points",
      strategy: "Graphic organizer, then expand sentences with who, where, when and why.",
      frequency: "3x/week, 20-30 min, small group of 3-6",
      startDate: d(-14),
      reviewDate: d(42),
      points: weekly(d(-14), [1, 1.5]),
    }),
    make({
      student: "Sofia (example)",
      wida: 1,
      lang: "Spanish",
      grade: "2",
      tier: "Tier 2",
      area: "Oral language",
      concern: "Speaking in complete sentences",
      measure: "Speaking score from a 2-minute talk prompt.",
      baseline: 1,
      goal: 3,
      unit: "rubric points",
      strategy: "Daily conversations with sentence frames and visuals.",
      frequency: "3x/week, 20-30 min, small group of 3-6",
      startDate: d(-49),
      reviewDate: d(7),
      status: "Monitoring",
      points: weekly(d(-49), [1, 1.5, 2, 2.5, 3, 3, 3]),
      notes: "At goal for 3 weeks. Plan to fade support.",
    }),
  ];
}
