// The investigation registry: one list, stable ids, looked up by "grade:skill" (a skill may later carry several scenarios).
// To add an investigation, see README.md: write a definition in defs/, import it here, run the validator.
import k from "./defs/k-hidden-parts.js";
import g1 from "./defs/g1-make-10.js";
import g2 from "./defs/g2-place-1000.js";
import g3 from "./defs/g3-mul-0-5.js";
import g4 from "./defs/g4-fraction-equiv.js";
import g5 from "./defs/g5-fraction-add.js";
import g7r from "./defs/g7-unit-rate.js";
import g7p from "./defs/g7-probability.js";
import g8s from "./defs/g8-slope.js";
import g8p from "./defs/g8-pythagorean.js";

export const INVESTIGATIONS = [k, g1, g2, g3, g4, g5, g7r, g7p, g8s, g8p];

export const investigationsFor = (grade, skill) => INVESTIGATIONS.filter((d) => d.grade === Number(grade) && d.skill === skill);
export const investigationFor = (grade, skill) => investigationsFor(grade, skill)[0] ?? null;
export const investigationById = (id) => INVESTIGATIONS.find((d) => d.id === id) ?? null;
export const investigationsAtGrade = (grade) => INVESTIGATIONS.filter((d) => d.grade === Number(grade));
export const gradeBand = (grade) => (grade <= 2 ? "k2" : grade <= 5 ? "35" : "78");
