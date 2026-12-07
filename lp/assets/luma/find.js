// "Reading practice for grade 4" -> the one verified practice page for that grade and skill, with how many sets it
// holds and how long they take (practice-index.generated.js, built from the sets themselves). Pure: Node tests it.
import { fold } from "./contract.js";
import { PRACTICE_INDEX } from "./practice-index.generated.js";

const SKILLS = {
  listening: /\b(listening|listen|escuchar|escucha|comprension auditiva)\b/,
  reading: /\b(reading|read|lectura|leer)\b/,
  speaking: /\b(speaking|speak|hablar|habla)\b/,
  writing: /\b(writing|write|escribir|escritura)\b/,
};
// A request for practice, not just a mention of a skill.
const ASKING = /\b(practice|practise|practicing|practicar|practica|exercises?|ejercicios?|activit\w*|actividad\w*)\b/;
// A parent describing a worry deserves an answer to the worry, not a worksheet.
const WORRY = /\b(repeat|behind|fail\w*|struggl\w*|bull\w*|worr\w*|refus\w*|cry\w*|repetir|atrasad\w*|reprob\w*|preocup\w*|llora\w*|burla\w*)\b/;
const CHILD = /\b(child|son|daughter|kid|student|\w*grader|hij\w*|nin\w*|estudiante)\b/;
// An adult asking about their own English. "for me to do with my son" and "para mi hijo" are about the child.
const ADULT =
  /\b(my (own )?english|mi (propio )?ingles|myself|yo mismo|for me(?! to)|para mi(?! (hij|nin|estudiante))|i (need|want|would like) to (learn|improve)|i (need|want) to practice (my )?english|(quiero|necesito) (aprender|mejorar|practicar) (el |mi )?ingles)\b/;
const MAX_WORDS = 16;

const ORDINALS = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8,
  primer: 1, primero: 1, segundo: 2, tercer: 3, tercero: 3, cuarto: 4, quinto: 5, sexto: 6, septimo: 7, octavo: 8,
};
const WORD = Object.keys(ORDINALS).join("|");
const GRADE_PATTERNS = [
  /\b(?:grade|grado)\s*(\d{1,2})\b/,
  /\b(\d{1,2})\s*(?:st|nd|rd|th|o|a|er|do|ro|to|mo|vo)?[\s-]*(?:grade|grader|grado)\b/,
  new RegExp(`\\b(${WORD})[\\s-]+(?:grade|grader|grado)\\b`),
  new RegExp(`\\bgrado\\s+(${WORD})\\b`),
  /\ben\s+(cuarto|quinto|sexto|septimo|octavo)\b/,
];

const bandOf = (n) => (n >= 2 && n <= 3 ? "2-3" : n >= 4 && n <= 5 ? "4-5" : n >= 6 && n <= 8 ? "6-8" : "other");

/** The grade band a question names; "other" for a grade with no sets (K, 1, 9+); null when none is named. */
export function gradeIn(question) {
  const q = fold(question);
  if (/\b(kinder|kindergarten|kindergartner|pre ?k)\b/.test(q)) return "other";
  for (const pattern of GRADE_PATTERNS) {
    const found = q.match(pattern)?.[1];
    if (found) return bandOf(ORDINALS[found] ?? Number(found));
  }
  return null;
}

/**
 * The practice page that fits, or null. It needs one skill, a request for practice, and a grade: one named in the
 * question, or (only when none is named) the family's saved grade for a question about their child. Long or worried
 * questions and adults practicing their own English get null.
 */
export function findPractice(question, savedGrade = "") {
  const q = fold(question);
  if (!ASKING.test(q) || ADULT.test(q) || WORRY.test(q) || q.split(" ").length > MAX_WORDS) return null;
  const skills = Object.keys(SKILLS).filter((d) => SKILLS[d].test(q));
  if (skills.length !== 1) return null;
  const grade = gradeIn(question) ?? (CHILD.test(q) ? savedGrade : "");
  return PRACTICE_INDEX.find((row) => row.grade === grade && row.domain === skills[0]) ?? null;
}

// Topics whose cue words overlap a practice request ("listening" is a privacy word, "speaking practice" an adult
// one). A grade-and-skill request outranks them; every other topic keeps its answer.
const YIELDS = new Set(["reading-practice", "explore", "help-child", "privacy", "learn-english"]);

/** What `ask()` should do with a screened question: the practice row to recommend, or null to use the topic. */
export const practiceFor = (question, savedGrade, topicId) =>
  !topicId || YIELDS.has(topicId) ? findPractice(question, savedGrade) : null;

const NAMES = {
  listening: { en: "listening", es: "escuchar" },
  reading: { en: "reading", es: "lectura" },
  speaking: { en: "speaking", es: "hablar" },
  writing: { en: "writing", es: "escritura" },
};
const TEXT = {
  en: "For grades {grade}, {skill}: there are {sets} practice sets, about {low} to {high} minutes each. Let your child pick one, and ask them to tell you about it afterward, in any language.",
  es: "Para los grados {grade}, {skill}: hay {sets} grupos de práctica, de unos {low} a {high} minutos cada uno. Deje que su hijo o hija elija uno y pídale que le cuente después, en cualquier idioma.",
};

const ONE = {
  en: { range: "{low} to {high}", single: "{low}" },
  es: { range: "{low} a {high}", single: "{low}" },
};

/** Luma's answer for a match, in both languages. */
export function practiceAnswer(row) {
  const [low, high] = row.minutes;
  const fill = (lang) =>
    (low === high ? TEXT[lang].replace(ONE[lang].range, ONE[lang].single) : TEXT[lang]).replace(
      /\{(\w+)\}/g,
      (_, k) =>
        ({
          grade: row.grade.replace("-", "–"),
          skill: NAMES[row.domain][lang],
          sets: row.sets,
          low,
          high,
        })[k],
    );
  return { en: fill("en"), es: fill("es") };
}
