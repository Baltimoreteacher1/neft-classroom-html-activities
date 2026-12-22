// The "Student lesson" part of the kit: is the teacher's lesson ready to share, what is missing in plain words, and the
// links that open it for students and on the board. Drawing only; the lesson format and its rules live in the lab
// (access-practice-lab/src/my-lesson/lesson.js), the same code the student's page reads the link with.
import {
  LIMITS,
  cleanLesson,
  encodeLesson,
  lessonHref,
  scanHref,
} from "../../access-practice-lab/src/my-lesson/lesson.js";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const NAMES = { topic: "The topic", question: "The question", meaning: "The meaning of", spanish: "The Spanish for" };
/** One plain sentence per problem. `have` is how many key words the teacher has typed. */
export function problemText({ field, word, why }, have = 0) {
  if (field === "topic" && why === "empty") return "Add a topic.";
  if (field === "words")
    return have ? `Add ${LIMITS.minWords} or more key words. You have ${have}.` : `Add ${LIMITS.minWords} or more key words.`;
  const what = field === "word" ? `“${word}”` : word ? `${NAMES[field]} “${word}”` : NAMES[field];
  if (why === "letters") return `${what} is left out: use letters and numbers only.`;
  if (why === "long") return `${what} is left out: it is too long.`;
  return `${what} is left out: links, emails, phone numbers and some words cannot be shared with students.`;
}

/** { ready, student, board, missing[], notes[] } for a lesson: site paths, plus what stops it and what was left out. */
export async function lessonLinks({ grade, topic, question, use, rows }) {
  const { lesson, problems } = cleanLesson({
    grade,
    topic,
    question,
    use,
    words: rows.map((r) => ({ w: r.w, m: r.m, s: r.s })),
  });
  const say = (list) => [...new Set(list.map((p) => problemText(p, rows.length)))];
  const blocks = (p) => p.why === "empty" || p.why === "few" || p.field === "topic";
  const notes = say(problems.filter((p) => !blocks(p)));
  if (!lesson) return { ready: false, student: "", scan: "", board: "", missing: say(problems.filter(blocks)), notes };
  const code = await encodeLesson(lesson);
  return { ready: true, lesson, student: lessonHref(code), scan: scanHref(code), board: lessonHref(code, { board: true }), missing: [], notes };
}

const STEPS = [
  ["Words", "Sort your key words by how well they know them, with meanings they can hear."],
  ["Idea map", "Link two words at a time and say how they connect."],
  ["Say it", "Practice the answer aloud with sentence frames. Recording is optional."],
  ["Tell Sol", "Write the answer. Sol, a scripted guide, says what is clear and what is missing."],
  ["My page", "Print or copy a finished page to hand in."],
];
export const stepsHTML = () =>
  `<ol class="lc-path">${STEPS.map(([name, what], i) => `<li><span class="lc-path-n" aria-hidden="true">${i + 1}</span><span><strong>${name}</strong> <span>${what}</span></span></li>`).join("")}</ol>`;

/** What is missing, or what was left out; "" when there is nothing to say. */
export function readyHTML(links) {
  const list = links.ready ? links.notes : [...links.missing, ...links.notes];
  if (!list.length) return "";
  return `<div class="lc-ready${links.ready ? "" : " is-missing"}"><p><strong>${links.ready ? "Your lesson is ready. One thing to check:" : "To make the student lesson:"}</strong></p><ul>${list.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`;
}
