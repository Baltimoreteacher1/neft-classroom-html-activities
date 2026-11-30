// Language Studio print: WRITING LAB — "My finished work". The student's own answers from the Lab (see writing-work.js)
// laid out through the SAME step pages as the blank packet (studio-doc-writing.js writingSteps), so a printed step shows
// exactly what the step shows on screen: every prompt and box, with the student's answer written in or ruled lines left
// where nothing was written. Prompts come from detail.writing (never from the browser); only the answers come from the student.

import {
  B,
  b,
  gradeLabel,
  i,
  isEarlyGrade,
  LEVEL_LABEL,
  newDoc,
  section,
  subjectTone,
  t,
} from "./studio-doc.js";
import { GENRE, LEVEL_NAME, writingSteps } from "./studio-doc-writing.js";
import { paras, text } from "./studio-doc-writing-steps.js";

const SCOPE_TITLE = {
  notes: "Read & take notes",
  bbs: "Because · But · So",
  expand: "Stretch a sentence",
  frag: "Sentence or fragment?",
  appos: "Add an appositive",
  sub: "Start with a clue word",
  spo: "My plan",
  counter: "Answer the other side",
  pic: "Draw and tell",
  oral: "Say it, then write it",
  draft: "My paragraph",
  revise: "Revise & publish",
  mpo: "My essay plan",
};

/** The unit header, then the pages: the header joins the first page so a single step is one tidy sheet. */
function withHeader(detail, opts, pages, { name, subtitle, chips, suffix, fallbackTitle }) {
  const w = detail.writing;
  const u = detail.unit;
  const header = [
    B.hero({
      tone: subjectTone(u.subject),
      kicker: `Writing Lab · ${u.unit_title}`,
      title: w.title,
      subtitle,
      chips,
      nameDate: !name,
    }),
    ...(name ? [B.para([b("Name: "), t(name)])] : []),
  ];
  const [first, ...rest] = pages.length
    ? pages
    : [
        section(
          [
            B.heading(fallbackTitle, 1, { icon: "pencil", tone: "Writing" }),
            B.lines(10, { label: "Write here" }),
          ],
          {
            tone: "Writing",
          },
        ),
      ];
  return newDoc(detail, opts, [{ ...first, blocks: [...header, ...first.blocks] }, ...rest], {
    titleSuffix: suffix,
  });
}

export function buildWritingWork(detail, opts) {
  const w = detail?.writing;
  if (!w) throw new Error("writing lab not authored for this unit");
  const work = opts.work || {};
  const level = opts.level;
  const u = detail.unit;
  const name = text(work.pub?.name);
  // "writing-published": the finished piece alone, laid out like the Lab's published page (wl-coach-ui.js
  // publishedPiece): kicker, title, byline, the paragraph, then unit, length and the task in small type.
  if (opts.published) {
    const draft = paras(work.draft?.text, { size: "lg" });
    const words = text(work.draft?.text).split(/\s+/).filter(Boolean).length;
    const audience = text(work.pub?.readerLabel);
    const purpose = text(work.pub?.purpose);
    const piece = [
      B.hero({
        tone: subjectTone(u.subject),
        kicker: `${GENRE[w.genre]} writing · ${u.subject} · ${gradeLabel(u)}`,
        title: w.title,
        subtitle: name ? `by ${name}` : "",
        chips: [],
        nameDate: !name,
      }),
      audience || purpose
        ? B.para(
            [
              ...(audience ? [b("For: "), t(audience)] : []),
              ...(purpose ? [b(" · I want my reader to understand: "), t(purpose)] : []),
            ],
            { size: "sm" },
          )
        : null,
      ...(draft.length ? draft : [B.lines(10, { label: "Write your paragraph" })]),
      B.para([i(`${u.unit_title} · ${words} words · ${LEVEL_NAME[level]} level`)], { size: "sm" }),
      B.para([b("Task: "), t(w.prompt[level])], { size: "sm" }),
    ];
    return newDoc(detail, opts, [section(piece.filter(Boolean), { tone: "Writing" })], {
      titleSuffix: " · Published",
    });
  }
  const ctx = { ...opts, work, early: isEarlyGrade(u) };
  const { pages, byStep } = writingSteps(detail, ctx);
  const chips = [gradeLabel(u), u.subject, `${LEVEL_NAME[level]} · ${LEVEL_LABEL[level]}`];
  // work.only: print or download ONE step (notes, bbs, ... mpo) so a student or teacher can hand in a single step.
  if (work.only)
    return withHeader(detail, opts, byStep[work.only] || [], {
      name,
      subtitle: SCOPE_TITLE[work.only],
      chips,
      suffix: ` · ${SCOPE_TITLE[work.only]}`,
      fallbackTitle: SCOPE_TITLE[work.only],
    });
  return withHeader(detail, opts, pages, {
    name,
    subtitle: w.prompt[level],
    chips: [chips[0], chips[1], `${GENRE[w.genre]} writing`, chips[2]],
    suffix: " · My Writing",
    fallbackTitle: "My writing",
  });
}
