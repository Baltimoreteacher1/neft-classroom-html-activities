// Which students the tool treats as "my class", and what it knows about each one's home language. Pure.
import { loggedStudents, studentKey } from "./log-model.js";

/** Adds home language and WIDA level from the class list to pasted names that match a class student. */
const enrich = (names, classStudents) => {
  const byKey = new Map(classStudents.map((s) => [studentKey(s.name), s]));
  return names.map((name) => {
    const s = byKey.get(studentKey(name));
    return { name, lang: s?.lang || "", wida: s?.wida || 0 };
  });
};

/**
 * Lists the student lists on offer and picks one. pref is the teacher's saved choice ("class", "list", "logged");
 * when it is empty or unavailable the first list that has students wins: class, then pasted, then logged.
 */
export function studentSources({ className, classStudents, pasted, entries }, pref = "") {
  const options = [];
  if (classStudents.length)
    options.push({ id: "class", label: `My class: ${className}`, students: classStudents });
  if (pasted.length)
    options.push({ id: "list", label: "Pasted list", students: enrich(pasted, classStudents) });
  const logged = loggedStudents(entries);
  if (logged.length)
    options.push({ id: "logged", label: "Students I have logged", students: logged });
  const active = options.find((o) => o.id === pref) ||
    options[0] || { id: "", label: "", students: [] };
  return { options, active };
}

/** Every name the tool can suggest: class, pasted list, and anyone already logged. Sorted, no duplicates. */
export function suggestionNames({ classStudents, pasted, entries }) {
  const seen = new Map();
  for (const n of [
    ...classStudents.map((s) => s.name),
    ...pasted,
    ...entries.map((e) => e.student),
  ])
    if (!seen.has(studentKey(n))) seen.set(studentKey(n), n);
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export const homeInfo = (classStudents, name) =>
  classStudents.find((s) => studentKey(s.name) === studentKey(name)) || null;
