// Sample class data (fictional students, deterministic). Same shape the original eduwonderlab Data Studio demo used:
// four unit checks across four standards, two class periods, plus supplemental attendance and support fields.
import { clamp } from "./cd-core.js";

export const SAMPLE_STANDARDS = ["6.AT.D.11 Variables", "6.GR.A.1 Area", "6.GR.A.2 Volume", "6.DS.A.1 Statistical Questions"];
export const SAMPLE_ASSESSMENTS = ["Unit 1 Check", "Unit 2 Check", "Unit 3 Check", "Unit 4 Check"];
export const SAMPLE_NAMES = [
  "Amara", "Ben", "Camila", "Diego", "Elena", "Farah", "Gabriel", "Hana",
  "Isaac", "Janelle", "Khalil", "Lucia", "Mateo", "Noor", "Omar", "Priya",
];

/** { rows, extraRows } for the given fictional names (the demo class passes its own twelve). */
export function sampleData(names = SAMPLE_NAMES) {
  const rows = [];
  names.forEach((student, si) => {
    const base = 50 + (si % 6) * 6 + Math.floor(si / 6) * 3;
    SAMPLE_ASSESSMENTS.forEach((assessment, ai) =>
      SAMPLE_STANDARDS.forEach((standard, sti) => {
        const noise = ((si * 7 + ai * 5 + sti * 11) % 17) - 8;
        rows.push({
          "Student Name": student,
          "Class/Period": si < Math.ceil(names.length / 2) ? "Period 1" : "Period 2",
          Assessment: assessment,
          Standard: standard,
          "Score (%)": clamp(base + ai * 5 - (sti === 1 ? 6 : 0) + noise, 28, 99),
        });
      }),
    );
  });
  const extraRows = names.map((student, i) => ({
    "Student Name": student,
    "Attendance (%)": clamp(78 + ((i * 9) % 23), 70, 100),
    "Missing Assignments": (i * 3) % 7,
    "Intervention Group": i % 4 === 0 ? "Small Group" : i % 4 === 1 ? "Check-ins" : "Core Only",
  }));
  return { rows, extraRows };
}
