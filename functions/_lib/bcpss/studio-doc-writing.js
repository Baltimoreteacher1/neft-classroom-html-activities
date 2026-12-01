// Language Studio print: WRITING LAB (The Writing Revolution sentence-to-paragraph path).
//   part "writing"     → student packet for one WIDA band (?wida=1_2|3_4|5_6); answerKey fills every line.
//   part "writing-key" → teacher guide: all three bands, models, answers, rubric.
// Source: detail.writing (contract: db/seeds/bcpss/v2/writing-schema.mjs). Same document model as every other part,
// so HTML/PDF (studio-print-html.js) and Word (studio-docx.js) render it with no layout logic of their own.

import {
  CONJ,
  MPO_CONCLUSION_LABEL,
  MPO_THESIS_LABEL,
  mpoBodyLabel,
  RATING,
  RUBRIC,
  reviseChecks,
} from "../../../shared/bcpss/writing-step-copy.js";
import {
  B,
  b,
  frameRuns,
  gradeLabel,
  LEVEL_LABEL,
  newDoc,
  section,
  shuffled,
  subjectTone,
  t,
} from "./studio-doc.js";
import {
  apposBlocks,
  bbsBlocks,
  expandBlocks,
  fragBlocks,
  notesBlocks,
  own,
  paras,
  STEP_NAMES,
  spot,
  subBlocks,
  text,
  typedOf,
} from "./studio-doc-writing-steps.js";
import { mpoCounterBlocks, talkKeySection, talkPages } from "./studio-doc-writing-talk.js";

// Topic-sentence starter labels on paper (a teacher's custom starters come from shared/bcpss/writing-custom.js).
const STARTER_PRINT = { teacher: "From your teacher" };
export const LEVEL_NAME = { l1_2: "Starter", l3_4: "Core", l5_6: "Stretch" };
export const GENRE = { explain: "Explain", argue: "Argue", inform: "Inform", narrate: "Narrate" };
const draftLines = { l1_2: 7, l3_4: 13, l5_6: 17 };
// K-2 pages print larger type, so the same page holds fewer lines.
const draftLinesEarly = { l1_2: 6, l3_4: 9, l5_6: 11 };

function cover(detail, ctx) {
  const u = detail.unit;
  const w = detail.writing;
  return {
    layout: "portrait",
    bleed: true,
    blocks: [
      B.hero({
        tone: subjectTone(u.subject),
        kicker: `Writing Lab · ${u.unit_title}`,
        title: w.title,
        subtitle: w.prompt[ctx.level],
        chips: [
          gradeLabel(u),
          u.subject,
          `${GENRE[w.genre]} writing`,
          `${LEVEL_NAME[ctx.level]} · ${LEVEL_LABEL[ctx.level]}`,
          ...(w.lessons.every((l) => l.sequence)
            ? [`Lessons ${w.lessons.map((l) => l.sequence).join(", ")}`]
            : []),
        ],
        nameDate: true,
      }),
    ],
  };
}

/** The details a student chose and wrote on the plan: picked notes first, then their own lines. */
function plannedDetails(ctx) {
  const s = ctx.work?.spo || {};
  return [
    ...(Array.isArray(s.picked) ? s.picked : []),
    ...text(s.own)
      .split("\n")
      .map((x) => x.trim()),
  ].filter(Boolean);
}

function planPage(w, ctx) {
  const p = w.spo;
  const notes = shuffled([...p.details.map((d) => d.note), ...p.distractors], `${w.title}-spo`).map(
    (e) => e.v,
  );
  const chosen = plannedDetails(ctx);
  const rowCount = Math.max(ctx.level === "l1_2" || ctx.early ? 3 : 4, chosen.length);
  const detailRows = Array.from({ length: rowCount }, (_, k) => [
    { runs: [b("–")], align: "center" },
    {
      blocks: chosen[k]
        ? [B.para([t(chosen[k])])]
        : [B.lines(1, ctx.answerKey && p.details[k] ? { fill: [p.details[k].note] } : {})],
    },
  ]);
  const sentenceLines = ctx.level === "l5_6" && !ctx.early ? 2 : 1;
  return section(
    [
      B.band({
        number: 7,
        domain: "Writing",
        title: "Plan Your Paragraph",
        minutes: 12,
        grouping: "Solo",
      }),
      B.callout(
        "Writing",
        [
          B.para([b(w.prompt[ctx.level])], { size: "lg" }),
          ...(w.teacher_note
            ? [B.para([b("From your teacher: "), t(w.teacher_note)], { size: "sm" })]
            : []),
        ],
        {
          label: "Your task",
          icon: "pencil",
        },
      ),
      // Starters print at Stretch; a teacher's own starters (customized) print at every level.
      ...(ctx.level !== "l5_6" && !p.starters.some((x) => x.type === "teacher")
        ? []
        : [
            B.callout(
              "neutral",
              p.starters.map((s) =>
                B.para([b(`${STARTER_PRINT[s.type] || s.type}: `), t(s.text)], { size: "sm" }),
              ),
              { label: "Topic-sentence starters", icon: "bulb" },
            ),
          ]),
      ...(ctx.level === "l5_6"
        ? []
        : [
            B.chips(notes, {
              label: "Note bank · two notes do not belong: cross them out",
              tone: "neutral",
            }),
          ]),
      B.table(
        [
          [
            { runs: [b("T.S.")], tone: "Reading" },
            {
              blocks: [
                B.para(frameRuns(p.topic[ctx.level]), { size: "sm" }),
                ...own(ctx, "spo", "ts", sentenceLines),
              ],
            },
          ],
          ...detailRows,
          [
            { runs: [b("C.S.")], tone: "Reading" },
            {
              blocks: [
                B.para(frameRuns(p.conclusion[ctx.level]), { size: "sm" }),
                ...own(ctx, "spo", "cs", sentenceLines),
              ],
            },
          ],
        ],
        {
          headers: ["", "Single-paragraph outline · key words for details"],
          widths: [10, 90],
          tone: "Writing",
        },
      ),
    ],
    { tone: "Writing" },
  );
}

function draftPage(detail, ctx) {
  const w = detail.writing;
  const words = [...(detail.studio?.vocab || []).map((v) => v.term), ...(w.extra_words || [])];
  const rows = (ctx.early ? draftLinesEarly : draftLines)[ctx.level];
  return section(
    [
      B.band({
        number: 8,
        domain: "Writing",
        title: "Write Your Draft",
        minutes: 20,
        grouping: "Solo",
      }),
      B.para(
        [t("Turn each note into a full sentence. Connect your sentences with transition words.")],
        { mission: true },
      ),
      B.chips(w.transitions, { label: "Transitions", tone: "Game" }),
      ...(words.length ? [B.chips(words, { label: "Unit words", tone: "Vocabulary" })] : []),
      ...(ctx.answerKey
        ? [B.lines(rows, { fill: [w.model[ctx.level]] })]
        : own(ctx, "draft", "text", rows, { size: "lg" })),
    ],
    { tone: "Writing" },
  );
}

const TICK = (on) => (on ? "☑" : "☐");

function revisePage(w, ctx) {
  const checks = reviseChecks(w.revise, ctx.level);
  const rev = ctx.work?.revise || {};
  const done = new Set(Array.isArray(rev.done) ? rev.done : []);
  // A tick the file carries that is not on this list (an older device's wording) still prints.
  const listed = ctx.work ? [...checks, ...[...done].filter((d) => !checks.includes(d))] : checks;
  const draft = ctx.work ? paras(ctx.work.draft?.text, { size: "lg" }) : [];
  return section(
    [
      B.band({
        number: 9,
        domain: "Listening",
        title: "Revise & Rate",
        minutes: 10,
        grouping: "Partners",
      }),
      B.para(
        [
          t(
            "Read your paragraph aloud to a partner. Check each box when it is true, then fix what is not.",
          ),
        ],
        { mission: true },
      ),
      ...(ctx.work
        ? listed.map((c) => B.para([t(`${TICK(done.has(c))} ${c}`)]))
        : [B.checklist(checks, { style: "box", tone: "Listening" })]),
      ...(draft.length
        ? [B.heading("My paragraph", 2, { icon: "pencil", tone: "Writing" }), ...draft]
        : []),
      B.heading("Rate my writing", 2, { icon: "star", tone: "Reading" }),
      B.table(
        RUBRIC.map(({ k, label, rows }) => [
          { runs: [b(label)], tone: "Reading" },
          ...rows.map((c, n) => ({ runs: [t(`${TICK(Number(rev[k]) === n + 1)} ${c}`)] })),
        ]),
        {
          headers: ["", ...RATING],
          widths: [16, 28, 28, 28],
          compact: true,
          tone: "Reading",
        },
      ),
    ],
    { tone: "Listening" },
  );
}

function mpoPage(w, ctx) {
  if (!w.mpo) return null;
  const m = w.mpo;
  return section(
    [
      B.band({
        number: 10,
        domain: "Reading",
        title: "Go Further: Essay Plan",
        minutes: 20,
        grouping: "Solo",
      }),
      B.para(
        [
          t(
            "Grow your paragraph into a short essay. Write a thesis, plan each body paragraph in key words, then plan the conclusion.",
          ),
        ],
        { mission: true },
      ),
      ...spot(ctx, { sec: "mpo", field: "thesis", label: MPO_THESIS_LABEL, model: m.thesis, n: 2 }),
      ...m.paragraphs.map((p, k) =>
        B.callout(
          "neutral",
          typedOf(ctx, "mpo", `p${k}`)
            ? paras(typedOf(ctx, "mpo", `p${k}`))
            : [
                B.lines(1, { label: "Topic", ...(ctx.answerKey ? { fill: [p.topic] } : {}) }),
                B.lines(3, ctx.answerKey ? { fill: p.notes } : {}),
              ],
          { label: mpoBodyLabel(k + 1), plain: true },
        ),
      ),
      ...mpoCounterBlocks(w, ctx),
      ...spot(ctx, {
        sec: "mpo",
        field: "conclusion",
        label: MPO_CONCLUSION_LABEL,
        model: m.conclusion,
        n: 2,
      }),
    ],
    { tone: "Reading" },
  );
}

/**
 * Every step's pages, built once for the blank packet, the answer key and a student's own file.
 *   pages  → the packet's pagination (some steps share a page);
 *   byStep → the pages of one step, keyed by the Lab's scope names (what "Print this step" prints).
 */
export function writingSteps(detail, ctx) {
  const w = detail.writing;
  const notes = section(notesBlocks(w, ctx), { tone: "Reading" });
  const bbs = bbsBlocks(w, ctx);
  const expand = expandBlocks(w, ctx);
  const frag = fragBlocks(w, ctx);
  const appos = apposBlocks(w, ctx);
  const sub = subBlocks(w, ctx);
  const plan = planPage(w, ctx);
  const talk = talkPages(detail, ctx);
  const draft = draftPage(detail, ctx);
  const revise = revisePage(w, ctx);
  const mpo = mpoPage(w, ctx);
  return {
    pages: [
      notes,
      section(bbs.head, { tone: "Writing" }),
      section([...bbs.tail, ...expand], { tone: "Writing" }),
      section([...frag, ...sub], { tone: "Game" }),
      section(appos, { tone: "Vocabulary" }),
      plan,
      ...talk.pages,
      draft,
      revise,
      mpo,
    ].filter(Boolean),
    byStep: {
      notes: [notes],
      bbs: [section([...bbs.head, ...bbs.tail], { tone: "Writing" })],
      expand: [section(expand, { tone: "Writing" })],
      frag: [section(frag, { tone: "Game" })],
      appos: [section(appos, { tone: "Vocabulary" })],
      sub: [section(sub, { tone: "Speaking" })],
      spo: [plan],
      ...talk.byStep,
      draft: [draft],
      revise: [revise],
      mpo: mpo ? [mpo] : [],
    },
  };
}

export function buildWriting(detail, opts) {
  const w = detail?.writing;
  if (!w) throw new Error("writing lab not authored for this unit");
  const ctx = { ...opts, early: ["K", "1", "2"].includes(String(detail.unit.grade)) };
  const sections = [cover(detail, ctx), ...writingSteps(detail, ctx).pages];
  return newDoc(detail, ctx, sections, {
    titleSuffix: ` · Writing Lab${ctx.answerKey ? " (answer key)" : ""}`,
  });
}

// Teacher guide: how the path works, all three task levels, model paragraphs, and every answer.
export function buildWritingKey(detail, opts) {
  const w = detail?.writing;
  if (!w) throw new Error("writing lab not authored for this unit");
  const levels = ["l1_2", "l3_4", "l5_6"];
  const overview = section(
    [
      B.heading(`${w.title} · Teacher guide`, 1, { icon: "pencil", tone: "Writing" }),
      B.para(
        [
          t(
            `${gradeLabel(detail.unit)} ${detail.unit.subject} · ${detail.unit.unit_title} · ${GENRE[w.genre]} writing`,
          ),
        ],
        { size: "sm" },
      ),
      B.callout("Writing", [B.para([t(w.tip)])], { label: "Teacher tip", icon: "bulb" }),
      w.lessons.every((l) => l.sequence)
        ? B.table(
            w.lessons.map((l) => [
              { runs: [b(`Lesson ${l.sequence}`)], align: "center" },
              { runs: [b(l.title), ...(l.skill ? [t(` — I can ${l.skill}.`)] : [])] },
              { runs: [t((l.steps || []).map((k) => STEP_NAMES[k] || k).join(" · "))] },
            ]),
            {
              headers: [
                "Lesson",
                "Title and skill (language objective)",
                "Writing steps that practice it",
              ],
              widths: [14, 52, 34],
              compact: true,
              tone: "Reading",
            },
          )
        : B.table(
            w.lessons.map((l) => [{ runs: [b(l.id)], align: "center" }, { runs: [t(l.title)] }]),
            {
              headers: ["", "Lessons the writing draws on"],
              widths: [8, 92],
              compact: true,
              tone: "Reading",
            },
          ),
      B.table(
        [
          [
            { runs: [b("1 Notes")] },
            { runs: [t("Key words, symbols, abbreviations. Never full sentences.")] },
          ],
          [
            { runs: [b("2 Because · But · So")] },
            {
              runs: [
                t(
                  "One kernel, three endings: reason, change, result. Builds explanation and precise thinking.",
                ),
              ],
            },
          ],
          [
            { runs: [b("3 Expansion")] },
            {
              runs: [
                t(
                  "Question words (who, what, when, where, why, how) stretch a kernel into a detailed sentence.",
                ),
              ],
            },
          ],
          [
            { runs: [b("4 Fragments")] },
            { runs: [t("Spot and fix incomplete sentences in unit content.")] },
          ],
          [
            { runs: [b("5 Appositives")] },
            { runs: [t("Rename a noun between commas to pack in content knowledge.")] },
          ],
          [
            { runs: [b("6 Clue words")] },
            { runs: [t("Subordinating conjunctions show time, contrast and cause.")] },
          ],
          [
            { runs: [b("7-9 Outline, draft, revise")] },
            {
              runs: [
                t(
                  "Single-paragraph outline (T.S., notes, C.S.), then draft with transitions, then revise with the checklist.",
                ),
              ],
            },
          ],
        ],
        {
          headers: ["The path", "What students practice"],
          widths: [26, 74],
          compact: true,
          tone: "Writing",
        },
      ),
      B.table(
        levels.map((l) => [
          { runs: [b(LEVEL_NAME[l]), t(` · ${LEVEL_LABEL[l]}`)], tone: "Writing" },
          { runs: [t(w.prompt[l])] },
        ]),
        { headers: ["Level", "Writing task"], widths: [24, 76], tone: "Writing" },
      ),
    ],
    { pageBreakBefore: false },
  );
  const models = section([
    B.heading("Model responses", 1, { icon: "star", tone: "Reading" }),
    ...levels.map((l) =>
      B.callout("Reading", [B.para([t(w.model[l])])], {
        label: `${LEVEL_NAME[l]} · ${LEVEL_LABEL[l]}`,
        icon: "book",
      }),
    ),
    ...(w.mpo
      ? [
          B.callout(
            "neutral",
            [
              B.para([b("Thesis: "), t(w.mpo.thesis)]),
              ...w.mpo.paragraphs.map((p, k) =>
                B.para([b(`¶${k + 1} `), t(`${p.topic} — ${p.notes.join("; ")}`)], { size: "sm" }),
              ),
              B.para([b("Conclusion: "), t(w.mpo.conclusion)]),
            ],
            { label: "Essay plan (grades 5-8)", icon: "pencil" },
          ),
        ]
      : []),
  ]);
  const answers = section([
    B.heading("Answer key", 1, { icon: "abc", tone: "Vocabulary" }),
    B.table(
      w.notes.map((n) => [{ runs: [t(n.sentence)] }, { runs: [b(n.note)] }]),
      { headers: ["Sentence", "Sample note"], widths: [62, 38], compact: true, tone: "Reading" },
    ),
    B.table(
      w.bbs.flatMap((x) =>
        CONJ.map(({ c }) => [{ runs: [b(c)] }, { runs: [t(`${x.kernel} ${c} ${x[c]}`)] }]),
      ),
      { headers: ["", "Because · But · So"], widths: [12, 88], compact: true, tone: "Writing" },
    ),
    B.table(
      w.expand.map((e) => [{ runs: [b(e.kernel)] }, { runs: [t(e.model)] }]),
      { headers: ["Kernel", "Expanded"], widths: [26, 74], compact: true, tone: "Writing" },
    ),
    B.table(
      w.fragments.map((f) => [
        { runs: [t(f.text)] },
        { runs: [b(f.is_sentence ? "Sentence" : "Fragment")] },
        { runs: [t(f.fix || "—")] },
      ]),
      { headers: ["Item", "Answer", "Fix"], widths: [38, 16, 46], compact: true, tone: "Game" },
    ),
    B.table(
      w.appositives.map((a) => [{ runs: [t(a.model)] }]),
      { headers: ["Appositives"], compact: true, tone: "Vocabulary" },
    ),
    B.table(
      w.subordinate.map((s) => [{ runs: [b(s.conjunction)] }, { runs: [t(s.model)] }]),
      { headers: ["Clue word", "Model"], widths: [16, 84], compact: true, tone: "Speaking" },
    ),
    B.table(
      [
        ...w.spo.details.map((d) => [{ runs: [t(d.note)] }, { runs: [b("supports")] }]),
        ...w.spo.distractors.map((d) => [{ runs: [t(d)] }, { runs: [b("cross out")] }]),
      ],
      { headers: ["Note bank", ""], widths: [78, 22], compact: true, tone: "Writing" },
    ),
  ]);
  const rubric = section([
    B.heading("Rubric", 1, { icon: "star", tone: "Reading" }),
    B.table(
      RUBRIC.map(({ label, rows }) => [
        { runs: [b(label)], tone: "Reading" },
        ...rows.map((c) => ({ runs: [t(c)] })),
      ]),
      {
        headers: ["", "1 · Starting", "2 · Getting there", "3 · Got it"],
        widths: [16, 28, 28, 28],
        tone: "Reading",
      },
    ),
    B.checklist(w.revise, {
      style: "box",
      label: "Unit-specific revision checks",
      tone: "Listening",
    }),
  ]);
  return newDoc(
    detail,
    { ...opts, answerKey: true },
    [overview, models, answers, talkKeySection(detail), rubric],
    {
      titleSuffix: " · Writing Lab Teacher Guide",
      dense: true,
    },
  );
}
