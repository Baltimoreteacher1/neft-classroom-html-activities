// Math Literacy Studio: the grade list. Kindergarten is grade 0, so "no grade chosen" is null, never 0 (0 is a real grade).
// Every menu, loader, search filter and label reads the list and the names from here.
export const GRADES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
/** "Kindergarten" or "Grade 3". */
export const gradeLabel = (g) => (g === 0 ? "Kindergarten" : `Grade ${g}`);
/** Spanish label: "Kínder" or "Grado 3". */
export const gradeLabelEs = (g) => (g === 0 ? "Kínder" : `Grado ${g}`);
/** The short form for a grade button: "K" or "3". */
export const gradeShort = (g) => (g === 0 ? "K" : String(g));
/** A grade from a URL or form value ("0", "k", "K", "3"), or null when it is missing or not a grade. */
export function parseGrade(v) {
  const t = String(v ?? "").trim().toLowerCase();
  if (t === "k") return 0;
  if (!/^[0-8]$/.test(t)) return null;
  return Number(t);
}
/** The grade of a skill id ("g0.count" -> 0), or null. */
export const gradeOfId = (id) => {
  const m = /^g([0-8])\./.exec(String(id));
  return m ? Number(m[1]) : null;
};
