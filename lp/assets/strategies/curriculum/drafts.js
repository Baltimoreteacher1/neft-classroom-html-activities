// Starter activities for lessons with no match, in the Activity Builder's block format. Templates only: no model and
// no network. Where a passage, a recording or a fact is needed the draft has a marked blank for the teacher, because
// a template cannot know it. Teacher-only material lives in `teacher` and never enters a student copy.
import { gradeNumber, value } from "./facts.js";
import { clean, hashText } from "./limits.js";
import { target } from "./language.js";

export const DRAFT_KINDS = ["listening", "reading", "discussion", "writing"];
/** Every box must be ticked before a student copy can be opened, printed or shown. */
export const CHECKS = ["source", "accuracy", "pedagogy", "standards", "translation", "rights"];
const ACCENT = "#17324d";

const BLANK = /\[\[Add: ([^\]]+)\]\]/g;
const blank = (what) => `[[Add: ${what}]]`;

const FRAMES = {
  Narrate: ["First, ___.", "Then, ___ because ___.", "At the end, ___."],
  Inform: ["___ is ___.", "___ and ___ are alike because ___.", "One important detail is ___."],
  Explain: ["I know ___ because ___.", "First I ___, then I ___.", "This works because ___."],
  Argue: ["I think ___ because ___.", "My evidence is ___.", "Some people think ___, but ___."],
};

/** Parts every draft shares, built from the lesson's own words. */
function shared(lesson) {
  const map = lesson.map || {};
  const ws = (map.words || []).slice(0, 8);
  const name = value(lesson, "title").replace(/^(lesson|lecci[oó]n)\s+[\d.]+\s*[:.–-]?\s*/i, "");
  const frames = FRAMES[map.klu] || FRAMES.Explain;
  const aim = target(value(lesson, "objective"));
  return {
    name,
    aim,
    frames,
    ws,
    question: blank(`one question students answer about: ${aim || name}`),
    warmup: {
      type: "short",
      prompt: ws.length
        ? `Warm-up: Which of these words do you know? ${ws.join(", ")}. Draw or write what one of them means.`
        : `Warm-up: What do you already know about ${name}? Draw or write one idea.`,
      lines: 3,
    },
    vocab: {
      type: "passage",
      title: "Words to use",
      text: ws.length
        ? ws.map((w) => `${w}: ${blank(`a short meaning or picture for "${w}"`)}`).join("\n\n")
        : blank("three to five key words with short meanings"),
    },
    support: {
      type: "passage",
      title: "Choose your support",
      text: "Pictures: point to or draw your idea first, then say it.\n\nSentence starters: use the starters below.\n\nOn my own: answer in your own sentences.\n\nEveryone answers the same question.",
    },
    family: {
      type: "passage",
      title: "Talk about it at home",
      text: `Tell someone at home one thing you learned about ${name}. You can use any language. Ask what they know about it.`,
    },
  };
}
const transfer = (s) => ({
  type: "short",
  prompt: `On your own: ${blank(`a new example that uses the same idea as "${s.name}"`)} Answer without the sentence starters.`,
  lines: 5,
});

const CORE = {
  listening: (s) => ({
    blocks: [
      {
        type: "audio",
        prompt: "Listen two times. The first time, just listen. The second time, listen for the answer.",
        text: blank("the text to be read aloud, 60 to 120 words; it is also the transcript"),
      },
      { type: "short", prompt: `What did you hear? ${s.question}`, lines: 4 },
      { type: "frames", prompt: "Say your answer to a partner. Then write it.", frames: s.frames },
    ],
    missing: ["audio"],
    look: "The answer uses a detail that is only in the recording.",
  }),
  reading: (s) => ({
    blocks: [
      {
        type: "passage",
        title: s.name,
        text: blank("a passage you may use, or one you wrote, 80 to 200 words"),
      },
      { type: "short", prompt: `Read the text. ${s.question}`, lines: 3 },
      { type: "short", prompt: "Copy the sentence from the text that helped you most.", lines: 3 },
      {
        type: "frames",
        prompt: "Explain how that sentence supports your answer.",
        frames: ["The text says ___.", "This shows that ___ because ___."],
      },
    ],
    missing: ["passage"],
    look: "The copied sentence supports the answer, and the explanation links the two.",
  }),
  discussion: (s) => ({
    blocks: [
      {
        type: "passage",
        title: "Get ready to talk",
        text: `${s.question}\n\nThink for one minute. Say your idea quietly to yourself. Then take turns with a partner.`,
      },
      { type: "frames", prompt: "Share your idea. You can start like this.", frames: s.frames },
      {
        type: "frames",
        prompt: "Answer your partner.",
        frames: ["I heard you say ___.", "I agree because ___.", "Can you say more about ___?"],
      },
      { type: "short", prompt: "What did your partner help you think about?", lines: 3 },
    ],
    missing: ["visual"],
    look: "Each partner gives an idea with a reason and answers the other person's idea.",
  }),
  writing: (s) => ({
    blocks: [
      { type: "short", prompt: `Write one sentence that answers the question. ${s.question}`, lines: 2 },
      {
        type: "frames",
        prompt: "Make your sentence stronger. Finish each one with a different idea.",
        frames: ["___ because ___.", "___, but ___.", "___, so ___."],
      },
      {
        type: "short",
        prompt: "Plan: write your main idea and two details. Notes are fine.",
        lines: 4,
      },
      {
        type: "short",
        prompt: "Write a paragraph. Start with your main idea, add your two details, and end with why it matters.",
        lines: 8,
      },
    ],
    missing: [],
    look: "The paragraph has one main idea and two details that belong with it.",
  }),
};

/**
 * One starter draft. `student` is what students would see; `teacher` holds the key, the rubric, the source pointers
 * and what is still missing. Nothing in `student` quotes the teacher's file.
 */
export function makeDraft(kind, { curriculum, lesson, now }) {
  if (!DRAFT_KINDS.includes(kind)) throw new Error("unknown draft kind");
  const s = shared(lesson);
  const core = CORE[kind](s);
  const grade = value(lesson, "grade");
  return {
    id: `draft-${hashText(`${curriculum.id}|${lesson.id}|${kind}`)}`,
    kind,
    curriculumId: curriculum.id,
    lessonId: lesson.id,
    title: s.name.slice(0, 120),
    grade: gradeNumber(grade),
    student: {
      title: s.name.slice(0, 120),
      accent: ACCENT,
      blocks: [
        s.warmup,
        s.vocab,
        s.support,
        ...core.blocks,
        transfer(s),
        {
          type: "rubric",
          title: "Check yourself",
          criteria: [
            "I answered the question.",
            "I gave a reason or a detail.",
            s.ws.length ? "I used at least one key word." : "I used a word from the lesson.",
          ],
        },
        s.family,
      ],
    },
    teacher: {
      objective: value(lesson, "objective"),
      language: lesson.map?.lang || "",
      standards: value(lesson, "standards"),
      look: core.look,
      rubric: [
        "Idea: the answer fits the question and is correct.",
        "Support: the student gives a reason or a detail.",
        "Language: key words are used with the right meaning. Grammar slips that do not change the meaning do not lower the score.",
      ],
      key: "",
      missing: core.missing,
      sources: ["objective", "standards", "title"]
        .map((f) => lesson.facts[f]?.src && { field: f, ...lesson.facts[f].src })
        .filter(Boolean),
    },
    checks: Object.fromEntries(CHECKS.map((c) => [c, false])),
    updated: now,
  };
}

/** Text fields of a student block, as [path, text]; the blanks and the student copy both read these. */
const TEXT_KEYS = ["title", "text", "prompt"];
const LIST_KEYS = ["frames", "criteria"];
/** The blanks a teacher still has to fill: [{block, key, what}] in reading order. */
export function openBlanks(draft) {
  const out = [];
  const scan = (block, key, text) => {
    for (const m of String(text ?? "").matchAll(BLANK)) out.push({ block, key, what: m[1] });
  };
  scan(-1, "title", draft.student.title);
  draft.student.blocks.forEach((b, i) => {
    for (const k of TEXT_KEYS) scan(i, k, b[k]);
    for (const k of LIST_KEYS) for (const x of b[k] || []) scan(i, k, x);
  });
  return out;
}
/** Put the teacher's words in place of one blank, everywhere that blank appears in the student copy. */
export function fillBlank(draft, what, text) {
  const words = String(text ?? "").trim().replaceAll("[[", "[ [").slice(0, 6000);
  if (!words) return false;
  const put = (s) => (typeof s === "string" ? s.split(blank(what)).join(words) : s);
  for (const b of draft.student.blocks) {
    for (const k of TEXT_KEYS) if (b[k]) b[k] = put(b[k]);
    for (const k of LIST_KEYS) if (b[k]) b[k] = b[k].map(put);
  }
  // New words need a new look: what was checked before no longer covers the draft.
  draft.checks = Object.fromEntries(CHECKS.map((c) => [c, false]));
  return true;
}
export const isReady = (draft) =>
  !openBlanks(draft).length && CHECKS.every((c) => draft.checks?.[c] === true);

/**
 * The student copy: only title, colour and known block fields are copied, so nothing a teacher added elsewhere can
 * slip through. Null until every blank is filled and every check is ticked.
 */
export function studentCopy(draft) {
  if (!isReady(draft)) return null;
  return {
    title: clean(draft.student.title),
    accent: draft.student.accent || ACCENT,
    blocks: draft.student.blocks.map((b) => {
      const out = { type: b.type };
      for (const k of TEXT_KEYS) if (typeof b[k] === "string") out[k] = b[k];
      for (const k of LIST_KEYS) if (Array.isArray(b[k])) out[k] = b[k].map(String);
      if (b.type === "short") out.lines = Math.min(12, Math.max(1, Number(b.lines) || 4));
      return out;
    }),
  };
}
