// The student handout content shared by the PDF and Word renderers.
// Practice item numbers follow the teacher key. Worked models come from the lesson's separate examples.
import {
  closeDash, isEarlyGrade, parseBuild, parseFix, parseMark, parsePick, parseRich, pickSentence,
  plain, ROLES, scrambled, shuffled, sortCards,
} from "./model.js";

const heading = (text) => ({ type: "heading", text });
const body = (text) => ({ type: "body", text });
const box = (text) => ({ type: "box", text });
const line = () => ({ type: "line", text: "" });
const item = (text, index, lines = 0) => ({ type: "item", text, number: index + 1, lines });
const present = (text) => closeDash(text).trim();

export function workbookOf(grade, lesson, index) {
  const early = isEarlyGrade(grade);
  const find = lesson.tap.slice(1).map((s, i) => item(plain(s), i));
  const cards = shuffled(sortCards(lesson), lesson.id).map((c) => plain(c.t)).join("   •   ");
  const pick = lesson.pick.map((s, i) => {
    const p = parsePick(s);
    const choices = shuffled(p.options.map((_, j) => j), `${lesson.id}:pick:${i}`);
    return {
      ...item(p.whole ? "" : plain(`${p.before} ____ ${p.after}`), i),
      choices: choices.map((j) => p.whole ? plain(pickSentence(p, j)) : plain(p.options[j])),
    };
  });
  const build = lesson.build.map((s, i) =>
    item(scrambled(parseBuild(s).words, s).join("  /  "), i, 1));
  const marks = (lesson.mark?.s || []).map((s, i) => {
    const parsed = parseMark(s, lesson.mark.m);
    const unpunctuated = plain(parsed.words.map((w) => w.t + w.rest).join(" "));
    return item(unpunctuated + (parsed.cue[0] ? ` (${parsed.cue[0]})` : ""), i, 1);
  });
  const edits = lesson.fix.map((s, i) => {
    const p = parseFix(s);
    return item(plain(`${p.before}${p.wrong}${p.after}`), i, 1);
  });
  const compare = lesson.flip.r[0].split("|").map((s, i) => ({
    type: "example",
    parts: [{ t: `${lesson.flip.l[i][0]}   `, emphasis: true }, { t: plain(s) }],
  }));
  const write = lesson.write;
  return {
    title: lesson.t[0],
    grade: grade.name[0],
    lesson: index + 1,
    early,
    pages: [
      {
        title: "Notice the pattern",
        blocks: [
          box(lesson.can[0]),
          heading("Read the rule"),
          body(lesson.rule[0]),
          ...lesson.show.map((s) => ({
            type: "example",
            parts: parseRich(closeDash(s)).map(({ t, role }) => ({
              t, emphasis: Boolean(role), label: role && !["x", "q"].includes(role) ? ROLES[role][0] : "",
            })),
          })),
          heading("Find it"),
          body(lesson.tap[0][0].replace(/^Tap\b/, "Circle")),
          ...find,
          heading("Sort the words and phrases"),
          body(lesson.sort.q[0]),
          box(cards),
          ...lesson.sort.b.flatMap((b) => ([{ type: "sortLabel", text: b[0] }, line()])),
        ],
      },
      {
        title: "Choose and build",
        blocks: [
          heading("Compare the examples"),
          ...compare,
          heading("Choose the best answer"),
          body("Circle one choice for each item. Read the whole sentence with your choice."),
          ...pick,
          heading("Put the words in order"),
          body("Use every word once. Write the whole sentence."),
          ...build,
        ],
      },
      {
        title: "Edit for your reader",
        blocks: [
          ...(marks.length ? [
            heading("Add the missing punctuation"),
            body(`Use these marks: ${[...lesson.mark.m].join("   ")}`),
            body("Rewrite each sentence with the marks it needs."),
            ...marks,
          ] : []),
          ...(edits.length ? [
            heading("Fix the error"),
            body("Rewrite each example. Change only what needs fixing."),
            ...edits,
          ] : []),
          ...(!marks.length && !edits.length ? [
            heading("Study a revision"),
            ...lesson.oops.slice(0, 1).flatMap((pair) => {
              const [before, after] = pair.split("|");
              return [box(`Before   ${present(before)}`), box(`After   ${present(after)}`)];
            }),
            body("Mark the words that changed in the revision."),
            body(early ? "Tell someone why the change helps." : "Explain what the revision makes clearer."),
            line(),
            line(),
          ] : []),
          heading("Check the rule"),
          body(early ? "Tell a partner how you checked your answer." : "Choose one of your edits. Explain how it follows the rule."),
          line(),
          ...(early ? [] : [line()]),
        ],
      },
      {
        title: "Write and revise",
        blocks: [
          box(write.p[0]),
          heading("Start here if you need help"),
          ...write.f.map((f) => body(present(f.replace(/___/g, "________")))),
          body(write.w.split(";").join("   •   ")),
          heading("Draft"),
          ...Array.from({ length: early ? 3 : 4 }, line),
          heading("Read it back"),
          ...write.c.map((c) => ({ type: "check", text: c[0] })),
          heading("Revise"),
          body("Write your final version here."),
          ...Array.from({ length: early ? 3 : 4 }, line),
        ],
      },
    ],
  };
}
