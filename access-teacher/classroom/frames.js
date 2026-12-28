// Classroom teachers' lesson kit (access-teacher/classroom/): the teacher's half. The frames, connecting words and
// partner talk are shared with the student's page, so they live in the lab and are re-exported here; the teaching
// moves, grades and general practice link below are for teachers only.
export * from "../../access-practice-lab/src/my-lesson/frames.js";
import { gradeInfo } from "../../access-practice-lab/src/my-lesson/frames.js";

// ── The rest of the lesson: teaching moves, grades and the student practice link ──────────────────────────────

/** Three moves that help English learners in any lesson, then three for the chosen language use. Authored, original. */
export const MOVES = Object.freeze({
  any: [
    "Pre-teach the key words with a picture and a gesture before the lesson starts.",
    "Give think time: count to ten before anyone answers.",
    "Let students plan in their home language, then share in English.",
  ],
  inform: [
    "Show one labeled picture or diagram and point to each part as you name it.",
    "Say one frame aloud with your own example before students try.",
    "Partners take turns: one fact each until they run out.",
  ],
  explain: [
    "Draw the steps as boxes with arrows; students point while they talk.",
    "Model “because” and “so” with one example from today's lesson.",
    "Ask “why?” a second time to stretch a short answer.",
  ],
  argue: [
    "State a claim yourself, then show where your evidence is in the text.",
    "Offer two positions to choose from before asking an open question.",
    "Take a quick vote, then partners defend their side with one reason.",
  ],
  compare: [
    "Use a T-chart or a Venn diagram and fill in one row together.",
    "Hold two pictures side by side as you model “both” and “but”.",
    "Ask each pair for one way they are alike and one way they differ.",
  ],
  narrate: [
    "Put three picture cards in order; students retell with first, next, last.",
    "Act it out: students move or point as you tell what happened.",
    "Students retell to a partner before they write.",
  ],
});

/** The practice skill that fits each language use best (the student practice link opens it). */
export const SKILL_FOR_USE = Object.freeze({
  inform: "Reading",
  explain: "Speaking",
  argue: "Writing",
  compare: "Writing",
  narrate: "Speaking",
});

/** Where students practice the lesson's language: the Student Hub for their grade, opened at the matching skill. */
export function studentLink(grade, use) {
  const info = gradeInfo(grade);
  if (info.early) return `/access-practice-lab/early?grades=${info.content}`;
  const skill = SKILL_FOR_USE[use] || "mix";
  return `/access-practice-lab/students?pick=${info.pick}&grades=${info.content}&skill=${skill}`;
}
