// Language Studio print: WRITING LAB steps 1-6 (notes, because/but/so, stretch, fragments, appositives, clue words).
// ONE layout per step for three kinds of file, so paper cannot drift from the screen:
//   blank packet   → the screen's prompts and ruled lines;
//   answer key     (ctx.answerKey) → the same layout with the model answers written in;
//   student's work (ctx.work)      → the same layout with what the student typed or picked written in.
// Words a student reads on screen (directions, labels, text already in the box) come from shared/bcpss/writing-step-copy.js.

import {
  ASK,
  appositiveFull,
  appositiveOwn,
  bbsFull,
  bbsLabel,
  bbsLead,
  CONJ,
  expandJoin,
  FRAG_FIX_LABEL,
  noteChoices,
  notesTitle,
  RULES,
  SYMBOLS,
  subFull,
  subOwn,
} from "../../../shared/bcpss/writing-step-copy.js";
import { B, b, frameRuns, i, shuffled, t } from "./studio-doc.js";

const TONE = { because: "Vocabulary", but: "Game", so: "Reading" };

export const text = (v) => (typeof v === "string" ? v.trim() : "");
export const cap = (s) => (s ? `${s[0].toUpperCase()}${s.slice(1)}` : s);
/** Paragraph blocks, one per line the student typed. */
export const paras = (v, extra) =>
  text(v)
    .split(/\n+/)
    .filter(Boolean)
    .map((p) => B.para([t(p)], extra));

/** "Lesson 4 · Join ideas around “evidence”" for a real lesson companion; the bare title for an authored focus. */
export const lessonOf = (w, id) => {
  const l = w.lessons.find((x) => x.id === id);
  if (!l) return "";
  return l.sequence ? `Lesson ${l.sequence} · ${l.title}` : l.title;
};
export const fromLesson = (w, id) =>
  id && lessonOf(w, id) ? { t: `  From ${lessonOf(w, id)}`, i: true, small: true } : t("");

/** Writing Lab step names, as the Lab shows them (bcpss-teachers/writing-lab/wl-app.js, shared/bcpss/writing-talk.js). */
export const STEP_NAMES = {
  notes: "Read & Take Notes",
  bbs: "Because · But · So",
  expand: "Stretch a Sentence",
  frag: "Sentence or Fragment?",
  appos: "Add an Appositive",
  sub: "Start With a Clue Word",
  plan: "Plan Your Paragraph",
  counter: "Answer the Other Side",
  oral: "Say It, Then Write It",
  draft: "Write Your Draft",
  revise: "Revise & Publish",
  mpo: "Go Further: Essay Plan",
};

/** What the student typed in one box of one step (empty when this is not their file, or the box is empty). */
export const typedOf = (ctx, sec, field) => (ctx.work ? text(ctx.work[sec]?.[field]) : "");

/** Runs for rule text kept as [text, style] parts. */
export const ruleRuns = (parts) =>
  parts.map(([s, st]) => (st === "b" ? b(s) : st === "i" ? i(s) : t(s)));

/**
 * One place to write.
 *   key  → ruled lines with the model written in;
 *   work → the student's text as it reads on screen (`whole` joins the pre-filled `lead` and what they typed);
 *   blank→ the label, the pre-filled `lead` words, then ruled lines.
 */
export function spot(
  ctx,
  { sec, field, lead = "", model = "", n = 1, label = "", whole = (v) => v },
) {
  if (ctx.answerKey) return [B.lines(n, { ...(label ? { label } : {}), fill: [model] })];
  const typed = typedOf(ctx, sec, field);
  const head = label ? [B.para([b(label)], { size: "sm" })] : [];
  if (typed) return [...head, ...paras(whole(typed))];
  return [...head, ...(lead ? [B.para([t(lead)], { size: "sm" })] : []), B.lines(n)];
}

/** Student's own words if they wrote any, otherwise ruled lines (steps with no model answer). */
export function own(ctx, sec, field, n = 1, extra) {
  const typed = typedOf(ctx, sec, field);
  return typed ? paras(typed, extra) : [B.lines(n)];
}

const band = (number, domain, title, minutes, grouping) =>
  B.band({ number, domain, title, minutes, grouping });

export function notesBlocks(w, ctx) {
  const starter = ctx.level === "l1_2";
  const rows = w.notes.map((n, k) => {
    const left = { runs: [b(`${k + 1}. `), t(n.sentence)] };
    if (!starter)
      return [left, { blocks: spot(ctx, { sec: "notes", field: `t${k}`, model: n.note }) }];
    // Starter: pick the best of three notes, as on screen.
    const opts = shuffled(noteChoices(w.notes, k), `${n.sentence}-note`).map((o) => o.v);
    const picked = typedOf(ctx, "notes", `p${k}`);
    const mark = ctx.answerKey
      ? opts.findIndex((o) => o.ok)
      : opts.findIndex((o) => picked && o.t === picked);
    return [
      left,
      {
        blocks: [
          B.checklist(
            opts.map((o) => o.t),
            { style: "bubble", letters: true, ...(mark >= 0 ? { mark } : {}) },
          ),
        ],
      },
    ];
  });
  return [
    band(1, "Reading", "Read & Take Notes", 12, "Solo"),
    B.para(
      [
        t(
          starter
            ? "Read the text. Then pick the best note for each sentence: key words and symbols, not the whole sentence."
            : "Read the text. Then turn each sentence into a note: key words, symbols and abbreviations, never a full sentence.",
        ),
      ],
      { mission: true },
    ),
    B.callout(
      "Reading",
      [B.para([b(w.source.title)], { size: "lg" }), B.para([t(w.source.text)])],
      {
        label: lessonOf(w, w.source.lesson) ? `From ${lessonOf(w, w.source.lesson)}` : "Source",
        icon: "book",
      },
    ),
    B.chips(
      SYMBOLS.map(([s, m]) => `${s} ${m}`),
      { label: "Note symbols", tone: "Writing" },
    ),
    B.table(rows, {
      headers: ["Sentence", starter ? `${notesTitle(ctx.level)}` : "My note"],
      widths: [58, 42],
      tone: "Reading",
    }),
  ];
}

/** { head, tail }: tail is the starter's third item, which prints on the next page. */
export function bbsBlocks(w, ctx) {
  const level = ctx.level;
  const starter = level === "l1_2";
  const gloss = CONJ.map(({ c, meaning }) => `${cap(c)} ${meaning}.`).join(" ");
  const head = [
    band(2, "Writing", "Because · But · So", 10, "Solo"),
    B.para(
      [
        t(
          starter
            ? `Draw a line from each word to the ending that fits. ${gloss}`
            : `${level === "l5_6" ? "Write each whole sentence" : "Finish each sentence"} three ways. ${gloss}`,
        ),
      ],
      { mission: true },
    ),
  ];
  const tail = [];
  // K-2 paper practice: two items per packet page (the interactive Lab and the student's own file keep all of them).
  const items = ctx.early && !ctx.work ? w.bbs.slice(0, 2) : w.bbs;
  items.forEach((x, k) => {
    const to = starter && k >= 2 ? tail : head;
    const title = B.para([b(`${k + 1}. ${x.kernel} …`), fromLesson(w, x.lesson)]);
    if (starter) {
      const order = shuffled(
        CONJ.map(({ c }) => c),
        x.kernel,
      ).map((o) => o.v);
      const flags = ctx.work?.bbs?.[`m${k}`] || {};
      const answers = ctx.answerKey
        ? CONJ.map(({ c }) => order.indexOf(c))
        : ctx.work
          ? CONJ.map(({ c }) => (flags[c] === true ? order.indexOf(c) : -1))
          : null;
      to.push(
        title,
        B.matchColumns({
          leftLabel: "Word",
          rightLabel: "Ending",
          left: CONJ.map(({ c }) => c),
          right: order.map((c) => x[c]),
          ...(answers ? { answers } : {}),
        }),
        ...(ctx.early || ctx.work
          ? []
          : [
              B.lines(1, {
                label: "Write one whole sentence",
                ...(ctx.answerKey ? { fill: [`${x.kernel} because ${x.because}`] } : {}),
              }),
            ]),
      );
      return;
    }
    const rows = CONJ.map((conj) => [
      { runs: [b(bbsLabel(conj))], tone: TONE[conj.c] },
      {
        blocks: spot(ctx, {
          sec: "bbs",
          field: `${k}${conj.c}`,
          lead: bbsLead(level, x.kernel, conj.c),
          model: `${x.kernel} ${conj.c} ${x[conj.c]}`,
          whole: (v) => bbsFull(level, x.kernel, conj.c, v),
        }),
      },
    ]);
    to.push(title, B.table(rows, { widths: [34, 66], compact: true }));
  });
  if (ctx.early && starter && !ctx.work)
    head.push(
      B.lines(1, {
        label: "Pick one. Write the whole sentence.",
        ...(ctx.answerKey ? { fill: [`${w.bbs[0].kernel} because ${w.bbs[0].because}`] } : {}),
      }),
    );
  return { head, tail };
}

export function expandBlocks(w, ctx) {
  const level = ctx.level;
  const starter = level === "l1_2";
  const join = expandJoin(level);
  const out = [band(3, "Writing", "Stretch a Sentence", 10, "Solo")];
  w.expand.forEach((e, k) => {
    // K-2 packet print uses large type: two question words per kernel keep the page whole.
    const keys = Object.keys(e.parts).slice(0, ctx.early && !ctx.work ? 2 : 6);
    const chosen = ctx.work?.expand?.[`c${k}`];
    out.push(
      B.para([b(`${k + 1}. Kernel: ${e.kernel}`), fromLesson(w, e.lesson)]),
      B.table(
        keys.map((q) => [
          { runs: [b(ASK[q] || `${cap(q)}?`)], tone: "Writing" },
          starter || ctx.answerKey
            ? {
                runs: [
                  i(`${Array.isArray(chosen) && chosen.includes(q) ? "✓ " : ""}${e.parts[q]}`),
                ],
              }
            : { blocks: spot(ctx, { sec: "expand", field: `${k}${q}`, model: e.parts[q] }) },
        ]),
        { widths: [20, 80], compact: true },
      ),
      ...spot(ctx, { sec: "expand", field: `s${k}`, label: join.label, model: e.model, n: 2 }),
    );
  });
  return out;
}

export function fragBlocks(w, ctx) {
  const out = [
    band(4, "Game", "Sentence or Fragment?", 8, "Partners"),
    B.para([...ruleRuns(RULES.frag), t(" Circle S or F. Fix every fragment.")], { mission: true }),
  ];
  w.fragments.forEach((f, k) => {
    const pick = typedOf(ctx, "frag", `a${k}`);
    const mark = ctx.answerKey ? (f.is_sentence ? 0 : 1) : pick === "S" ? 0 : pick === "F" ? 1 : -1;
    const fixed = typedOf(ctx, "frag", `f${k}`);
    out.push(
      B.checklist([[b(`${k + 1}. `), t(f.text)]], { style: "dot", tone: "Game" }),
      B.checklist(["S  Sentence", "F  Fragment"], {
        style: "bubble",
        ...(mark >= 0 ? { mark } : {}),
      }),
      ...(f.is_sentence && !fixed
        ? []
        : spot(ctx, { sec: "frag", field: `f${k}`, label: FRAG_FIX_LABEL, model: f.fix })),
    );
  });
  return out;
}

export function apposBlocks(w, ctx) {
  const level = ctx.level;
  const starter = level === "l1_2";
  const out = [
    band(5, "Vocabulary", "Add an Appositive", 8, "Solo"),
    B.para(
      [
        ...ruleRuns(RULES.appos),
        t(
          starter
            ? " Choose the best one, then write the sentence."
            : " Choose the best one. Then write your own.",
        ),
      ],
      { mission: true },
    ),
  ];
  w.appositives.forEach((a, k) => {
    const picked = typedOf(ctx, "appos", `p${k}`);
    const mark = ctx.answerKey ? a.answer : a.options.indexOf(picked);
    out.push(
      B.para([
        b(`${k + 1}. `),
        ...frameRuns(a.sentence.replace("___", picked || "[appositive]")),
        fromLesson(w, a.lesson),
      ]),
      B.checklist(a.options, {
        style: "bubble",
        letters: true,
        ...(mark >= 0 ? { mark } : {}),
      }),
    );
    // Starter has no writing box on screen; its paper keeps one line to copy the finished sentence.
    if (starter) {
      if (!ctx.work) out.push(...spot(ctx, { sec: "appos", field: `o${k}`, model: a.model }));
      return;
    }
    const mine = appositiveOwn(level, a.noun);
    out.push(
      ...spot(ctx, {
        sec: "appos",
        field: `o${k}`,
        label: mine.label,
        lead: mine.lead,
        model: a.model,
        whole: (v) => appositiveFull(level, a.noun, v),
      }),
    );
  });
  return out;
}

export function subBlocks(w, ctx) {
  const level = ctx.level;
  const out = [
    band(6, "Speaking", "Start With a Clue Word", 8, "Solo"),
    B.para(ruleRuns(RULES.sub), { mission: true }),
  ];
  w.subordinate.forEach((s, k) => {
    const c = cap(s.conjunction);
    const typed = typedOf(ctx, "sub", `t${k}`);
    if (typed) {
      out.push(
        B.para([
          b(`${k + 1}. `),
          t(subFull(level, s.conjunction, s.stem, typed)),
          fromLesson(w, s.lesson),
        ]),
      );
      return;
    }
    const stretch = level === "l5_6" && !ctx.answerKey;
    out.push(
      B.para(
        stretch
          ? [
              b(`${k + 1}. `),
              t(subOwn(level, s.conjunction, s.stem).label),
              fromLesson(w, s.lesson),
            ]
          : [
              b(`${k + 1}. ${c} `),
              { gap: "clue part" },
              t(`, ${s.stem}.`),
              fromLesson(w, s.lesson),
            ],
      ),
      B.lines(level === "l5_6" ? 2 : 1, ctx.answerKey ? { fill: [s.model] } : {}),
    );
  });
  return out;
}
