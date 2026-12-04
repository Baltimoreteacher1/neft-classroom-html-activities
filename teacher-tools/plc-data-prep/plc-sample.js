// PLC Data Prep: a worked example for the "Try an example" button. A language assessment with item scores,
// skills, WIDA levels and home languages, so every part of the tool has something to show. Fixed numbers, no randomness.
import { blankAssessment } from "./plc-store.js";

const ITEMS = [
  { label: "Q1", skill: "Main idea", max: 1 },
  { label: "Q2", skill: "Main idea", max: 1 },
  { label: "Q3", skill: "Details", max: 1 },
  { label: "Q4", skill: "Details", max: 1 },
  { label: "Q5", skill: "Details", max: 1 },
  { label: "Q6", skill: "Inference", max: 1 },
  { label: "Q7", skill: "Inference", max: 1 },
  { label: "Q8", skill: "Word meaning", max: 1 },
  { label: "Q9", skill: "Word meaning", max: 1 },
  { label: "Q10", skill: "Written response", max: 2 },
  { label: "Q11", skill: "Written response", max: 2 },
];

// name, WIDA level, home language, then a 0-100 "strength" used to decide which items the student answers right.
const ROWS = [
  ["Ana Lopez", 2, "Spanish", 48],
  ["Ahmed Hassan", 3, "Arabic", 66],
  ["Linh Tran", 4, "Vietnamese", 82],
  ["Mateo Rivera", 1, "Spanish", 30],
  ["Fatima Noor", 2, "Somali", 44],
  ["Chen Wei", 5, "Mandarin", 94],
  ["Sofia Mendez", 3, "Spanish", 62],
  ["Yusuf Ali", 2, "Arabic", 52],
  ["Priya Nair", 5, "Malayalam", 88],
  ["Diego Herrera", 4, "Spanish", 76],
  ["Amira Khalil", 3, "Arabic", 70],
  ["Jun Park", 4, "Korean", 80],
  ["Camila Torres", 1, "Spanish", 34],
  ["Omar Said", 3, "Arabic", 58],
  ["Mai Nguyen", 5, "Vietnamese", 90],
  ["Luis Ortega", 2, "Spanish", 40],
  ["Zainab Farah", 4, "Somali", 74],
  ["Hao Li", 3, "Mandarin", 64],
  ["Elena Petrova", 6, "Russian", 98],
  ["Kofi Mensah", 4, "Twi", 78],
  ["Isabel Cruz", 2, "Spanish", 46],
  ["Rania Aziz", 3, "Arabic", 60],
  ["Tuan Pham", 1, "Vietnamese", 28],
  ["Nia Johnson", 6, "English", 92],
];

// Item difficulty: a student answers an item right when their strength beats this number.
const HARD = [22, 28, 38, 42, 32, 66, 76, 50, 52, 34, 58];

const answer = (strength, item, who) => {
  const wobble = ((who * 7 + item * 13) % 17) - 8;
  const cleared = strength + 8 + wobble - HARD[item];
  const max = ITEMS[item].max;
  if (cleared < 0) return 0;
  return max === 2 ? (cleared > 18 ? 2 : 1) : 1;
};

export function sampleAssessment() {
  const a = blankAssessment();
  Object.assign(a, {
    name: "Reading check: main idea and details",
    standard: "WIDA ELD-LA",
    max: ITEMS.reduce((t, i) => t + i.max, 0),
    items: ITEMS.map((it, i) => ({ key: `i${i + 1}`, ...it })),
  });
  a.students = ROWS.map(([name, wida, lang, strength], who) => {
    const items = Object.fromEntries(ITEMS.map((_, i) => [`i${i + 1}`, answer(strength, i, who)]));
    return { name, wida, lang, items, score: Object.values(items).reduce((t, v) => t + v, 0) };
  });
  return a;
}
