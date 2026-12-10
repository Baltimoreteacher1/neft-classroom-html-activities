// Editable Word edition of the Family–Teacher Conference Kit. Same five pages and the same model as the PDF.
// Real Heading styles, alt text on every picture, document language set, and no layout built from empty paragraphs
// except the write-in lines (which families fill in by hand or on screen).

import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import JSZip from "jszip";
import { NOT_SURE, PLACEMENTS, SCORE_COPY as SC, SCORE_SUBJECTS } from "./scores.mjs";

const NAVY = "17324D";
const TEAL = "0B6E6A";
const MUTED = "4F5B66";
const INK = "1F2D3A";
const LINE = "D6CFC0";
const WRITE = "8F8777";
const WHITE = "FFFFFF";
const AMBER_T = "FDF5E2";
const TEAL_T = "F1F9F8";
const FONT = "Calibri";
const CONTENT = 10560; // Letter, 0.6in side margins, in twips

const none = { style: BorderStyle.NONE, size: 0, color: WHITE };
const noBorders = {
  top: none,
  bottom: none,
  left: none,
  right: none,
  insideHorizontal: none,
  insideVertical: none,
};
const edge = (color = LINE, size = 8, style = BorderStyle.SINGLE) => ({ style, size, color });
const boxed = (color = LINE, size = 8, style) => ({
  top: edge(color, size, style),
  bottom: edge(color, size, style),
  left: edge(color, size, style),
  right: edge(color, size, style),
});

const run = (text, o = {}) => new TextRun({ text, font: FONT, color: INK, size: 21, ...o });
const par = (children, o = {}) =>
  new Paragraph({
    spacing: { before: 0, after: 40 },
    ...o,
    children: Array.isArray(children) ? children : [children],
  });
const bi = (o, { size = 21, after = 30, bold = false, color = INK, indent } = {}) => [
  par(run(o.en, { size, bold, color }), { spacing: { before: 0, after: 0 }, indent }),
  par(run(o.es, { size: size - 3, color: MUTED }), { spacing: { before: 0, after }, indent }),
];

function cell(children, { width, fill, borders = noBorders, margins, valign, span } = {}) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.DXA } : undefined,
    columnSpan: span,
    shading: fill ? { type: ShadingType.CLEAR, color: "auto", fill } : undefined,
    borders,
    verticalAlign: valign,
    margins: margins ?? { top: 70, bottom: 70, left: 120, right: 120 },
    children,
  });
}
const table = (rows, widths, o = {}) =>
  new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    layout: TableLayoutType.FIXED,
    borders: noBorders,
    ...o,
    rows,
  });
const gap = (n = 100) => new Paragraph({ spacing: { before: n, after: 0 }, children: [] });

export async function renderConferenceDocx(m, png) {
  const img = (name, size, alt) =>
    new ImageRun({
      type: "png",
      data: png[name],
      transformation: { width: size, height: size },
      altText: {
        name,
        title: alt || "Decorative picture",
        description: alt || "Decorative picture",
      },
    });
  const picPar = (name, size, alt, align = AlignmentType.CENTER) =>
    par(img(name, size, alt), { alignment: align, spacing: { before: 0, after: 40 } });

  const h1 = (title, { first = false } = {}) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      pageBreakBefore: !first,
      spacing: { before: 0, after: 80 },
      shading: { type: ShadingType.CLEAR, color: "auto", fill: NAVY },
      children: [
        run(` ${title.en}`, { bold: true, color: WHITE, size: 34 }),
        run(`   ·   ${title.es}`, { color: "CFE9E7", size: 24 }),
      ],
    });
  const h2 = (en, es) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      keepNext: true,
      spacing: { before: 140, after: 60 },
      children: [
        run(en, { bold: true, color: NAVY, size: 26 }),
        run(`   ·   ${es}`, { color: TEAL, size: 20 }),
      ],
    });
  const hint = (o) =>
    table(
      [
        new TableRow({
          cantSplit: true,
          children: [
            cell(bi(o, { size: 21, after: 0 }), {
              width: CONTENT,
              fill: AMBER_T,
              borders: { ...noBorders, left: edge("D99B26", 24) },
            }),
          ],
        }),
      ],
      [CONTENT],
    );

  const writeLine = (n = 1) =>
    Array.from(
      { length: n },
      () =>
        new Paragraph({
          spacing: { before: 170, after: 0 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: WRITE, space: 1 } },
          children: [],
        }),
    );
  const field = (en, es, lines = 1, width = CONTENT / 2) =>
    cell(
      [
        par(
          [
            run(en, { bold: true, color: NAVY, size: 20 }),
            run(`   ${es}`, { color: MUTED, size: 17 }),
          ],
          { keepNext: true, spacing: { before: 0, after: 0 } },
        ),
        ...writeLine(lines),
        gap(20),
      ],
      { width },
    );
  const twoUp = (a, b) =>
    table([new TableRow({ cantSplit: true, children: [a, b] })], [CONTENT / 2, CONTENT / 2]);

  const body = [];

  // ---- Page 1: Get ready
  body.push(
    table(
      [
        new TableRow({
          cantSplit: true,
          children: [
            cell(
              [
                par(
                  run("THE LANGUAGE PAGE  ·  FAMILY RESOURCES", {
                    bold: true,
                    color: "9CE0DD",
                    size: 17,
                  }),
                  { spacing: { before: 60, after: 40 } },
                ),
                new Paragraph({
                  heading: HeadingLevel.TITLE,
                  spacing: { after: 30 },
                  children: [run(m.title.en, { bold: true, color: WHITE, size: 44 })],
                }),
                par(run(m.title.es, { bold: true, color: "CFE9E7", size: 26 }), {
                  spacing: { after: 100 },
                }),
                par(
                  run(` ${m.grade.label.en}  ·  ${m.grade.label.es} `, {
                    bold: true,
                    color: NAVY,
                    size: 22,
                    shading: { type: ShadingType.CLEAR, color: "auto", fill: "F2C15B" },
                  }),
                  { spacing: { after: 60 } },
                ),
              ],
              {
                width: 6700,
                fill: NAVY,
                valign: VerticalAlign.CENTER,
                margins: { top: 140, bottom: 140, left: 260, right: 100 },
              },
            ),
            cell(
              [
                par(
                  new ImageRun({
                    type: "png",
                    data: png.grade,
                    transformation: { width: 240, height: 150 },
                    altText: {
                      name: "grade-art",
                      title: "Classroom illustration",
                      description: `Illustration of a ${m.grade.label.en} classroom`,
                    },
                  }),
                  { alignment: AlignmentType.RIGHT, spacing: { before: 0, after: 0 } },
                ),
              ],
              {
                width: 3860,
                fill: NAVY,
                valign: VerticalAlign.CENTER,
                margins: { top: 100, bottom: 100, left: 100, right: 160 },
              },
            ),
          ],
        }),
      ],
      [6700, 3860],
    ),
  );
  body.push(h2("Your conference in 4 steps", "Su conferencia en 4 pasos"));
  const stepW = CONTENT / 4;
  body.push(
    table(
      [
        new TableRow({
          cantSplit: true,
          children: m.flow.map((f, i) =>
            cell(
              [
                par(run(`STEP ${i + 1}  ·  PASO ${i + 1}`, { bold: true, color: TEAL, size: 15 }), {
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20 },
                }),
                picPar(f.icon, 58, `${f.title.en} (step ${i + 1})`),
                par(run(f.title.en, { bold: true, color: NAVY, size: 22 }), {
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                }),
                par(run(f.title.es, { color: TEAL, size: 18 }), {
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                }),
                par(run(f.text.en, { size: 18 }), {
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                }),
                par(run(f.text.es, { size: 16, color: MUTED }), {
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                }),
              ],
              {
                width: stepW,
                borders: boxed(LINE, 8),
                margins: { top: 80, bottom: 90, left: 90, right: 90 },
              },
            ),
          ),
        }),
      ],
      Array(4).fill(stepW),
    ),
  );
  body.push(h2("Conference details", "Datos de la conferencia"));
  body.push(
    twoUp(
      field("Child's first name or nickname (optional)", "Nombre o apodo", 1),
      field("Teacher(s)", "Maestro(s)", 1),
    ),
    twoUp(
      field("Date & time", "Fecha y hora", 1),
      field("Free interpreter needed? Which language?", "¿Intérprete gratuito? ¿Qué idioma?", 1),
    ),
  );
  body.push(h2("What makes my child shine", "Lo que hace brillar a mi hijo o hija"));
  const half = Math.ceil(m.strengths.length / 2);
  const chipCell = (list) =>
    cell(
      list.flatMap((c) => [
        par([run("☐  ", { bold: true, color: TEAL, size: 24 }), run(c.en, { size: 21 })], {
          spacing: { before: 30, after: 0 },
          indent: { left: 340, hanging: 340 },
        }),
        par(run(c.es, { size: 17, color: MUTED }), {
          spacing: { after: 30 },
          indent: { left: 340 },
        }),
      ]),
      { width: CONTENT / 2 },
    );
  body.push(
    table(
      [
        new TableRow({
          children: [chipCell(m.strengths.slice(0, half)), chipCell(m.strengths.slice(half))],
        }),
      ],
      [CONTENT / 2, CONTENT / 2],
    ),
  );
  body.push(
    twoUp(
      field("What works well at home / interests", "Qué funciona bien en casa / intereses", 2),
      field("My #1 goal or question today", "Mi meta o pregunta #1 hoy", 2),
    ),
  );

  // ---- Scores and grades: i-Ready placements, class grade, what they mean, questions to ask
  const tick = (o) => [
    par([run("☐  ", { bold: true, color: TEAL, size: 24 }), run(o.en, { size: 21 })], {
      spacing: { before: 30, after: 0 },
      indent: { left: 340, hanging: 340 },
    }),
    par(run(o.es, { size: 17, color: MUTED }), { spacing: { after: 30 }, indent: { left: 340 } }),
  ];
  const oneUp = (c) => table([new TableRow({ children: [c] })], [CONTENT]);
  body.push(h1(SC.title));
  body.push(hint(SC.hint));
  for (const sub of SCORE_SUBJECTS) {
    body.push(h2(sub.en, sub.es));
    body.push(...[...PLACEMENTS, NOT_SURE].flatMap(tick));
    body.push(oneUp(field("Score (optional)", "Puntaje (opcional)", 1, CONTENT)));
  }
  body.push(oneUp(field(SC.classGrade.en, SC.classGrade.es, 2, CONTENT)));
  body.push(h2(SC.meaningTitle.en, SC.meaningTitle.es));
  for (const pl of PLACEMENTS) {
    body.push(
      par([run(`${pl.en}: `, { bold: true }), run(pl.mean.en)], {
        spacing: { before: 40, after: 0 },
      }),
      par(run(`${pl.es}: ${pl.mean.es}`, { size: 17, color: MUTED }), { spacing: { after: 40 } }),
    );
  }
  for (const f of SC.facts) body.push(...bi(f, { size: 20 }));
  body.push(h2(SC.questionsTitle.en, SC.questionsTitle.es));
  body.push(...SC.questions.flatMap(tick));
  body.push(oneUp(field(SC.teacherSaid.en, SC.teacherSaid.es, 2, CONTENT)));

  // ---- Page 2: Ask the teacher
  body.push(h1({ en: "Ask the teacher", es: "Pregunte al maestro" }));
  body.push(
    hint({
      en: "Check 3 to 5 questions that matter most. You do not need to ask them all.",
      es: "Marque de 3 a 5 preguntas que más le importen. No necesita hacerlas todas.",
    }),
  );
  body.push(gap(80));
  for (const s of m.subjects) {
    body.push(
      table(
        [
          new TableRow({
            cantSplit: true,
            children: [
              cell([picPar(s.id, 54, `${s.name.en} icon`, AlignmentType.CENTER)], {
                width: 1000,
                valign: VerticalAlign.TOP,
                borders: {
                  ...noBorders,
                  left: edge(LINE, 8),
                  top: edge(LINE, 8),
                  bottom: edge(LINE, 8),
                },
              }),
              cell(
                [
                  par(
                    [
                      run(s.name.en, { bold: true, color: NAVY, size: 24 }),
                      run(`   ·   ${s.name.es}`, { bold: true, color: TEAL, size: 19 }),
                    ],
                    { spacing: { before: 0, after: 50 }, keepNext: true },
                  ),
                  ...s.questions.flatMap((q) => [
                    par([run("☐  ", { bold: true, color: TEAL, size: 24 }), run(q.en)], {
                      spacing: { before: 20, after: 0 },
                      indent: { left: 340, hanging: 340 },
                    }),
                    par(run(q.es, { size: 17, color: MUTED }), {
                      spacing: { after: 50 },
                      indent: { left: 340 },
                    }),
                  ]),
                ],
                {
                  width: CONTENT - 1000,
                  borders: {
                    ...noBorders,
                    right: edge(LINE, 8),
                    top: edge(LINE, 8),
                    bottom: edge(LINE, 8),
                  },
                },
              ),
            ],
          }),
        ],
        [1000, CONTENT - 1000],
      ),
      gap(90),
    );
  }

  // ---- Notes at the meeting: one box per teacher (quick answer + grade-level prompts)
  body.push(h1({ en: "Notes at the meeting", es: "Notas en la reunión" }));
  body.push(
    hint({
      en: "One box per teacher. Check a quick answer and write a few words.",
      es: "Un recuadro por maestro. Marque una respuesta rápida y escriba unas palabras.",
    }),
  );
  for (let i = 0; i < 2; i++) {
    body.push(
      gap(80),
      twoUp(field("Teacher", "Maestro(a)", 1), field("Subject or role", "Materia o función", 1)),
      par(
        m.quickAnswers.flatMap((a) => [
          run("☐  ", { bold: true, color: TEAL, size: 22 }),
          run(`${a.en} · ${a.es}      `, { size: 19 }),
        ]),
        { spacing: { before: 60, after: 60 } },
      ),
      twoUp(field(m.cues[0].en, m.cues[0].es, 1), field(m.cues[1].en, m.cues[1].es, 1)),
      twoUp(field(m.cues[2].en, m.cues[2].es, 1), field(m.cues[3].en, m.cues[3].es, 1)),
    );
  }

  // ---- Page 3: Talk with your child
  body.push(h1(m.labels.title));
  body.push(hint(m.talk.intro));
  const momentRows = (list) =>
    table(
      list.map(
        (q) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell([picPar(q.icon, 46, "", AlignmentType.CENTER)], {
                width: 900,
                borders: { ...noBorders, bottom: edge(LINE, 4, BorderStyle.DASHED) },
                valign: VerticalAlign.CENTER,
              }),
              cell(
                [
                  ...bi(q.ask, { size: 22, bold: true, color: NAVY }),
                  ...(q.try
                    ? [
                        par(
                          [
                            run(`${m.labels.try.en} `, { bold: true, color: TEAL, size: 19 }),
                            run(q.try.en, { size: 19 }),
                            run(`   ${m.labels.try.es} ${q.try.es}`, { size: 16, color: MUTED }),
                          ],
                          { spacing: { before: 0, after: 20 } },
                        ),
                      ]
                    : []),
                ],
                {
                  width: CONTENT - 900,
                  borders: { ...noBorders, bottom: edge(LINE, 4, BorderStyle.DASHED) },
                  valign: VerticalAlign.CENTER,
                },
              ),
            ],
          }),
      ),
      [900, CONTENT - 900],
    );
  body.push(h2(m.labels.before.en, m.labels.before.es), momentRows(m.talk.before));
  body.push(h2(m.labels.subjects.en, m.labels.subjects.es));
  const talkTable = (list) =>
    table(
      list.map((t) => {
        const s = m.subjects.find((x) => x.id === t.subject);
        return new TableRow({
          cantSplit: true,
          children: [
            cell([picPar(t.subject, 46, "", AlignmentType.CENTER)], {
              width: 900,
              borders: { ...noBorders, bottom: edge(LINE, 4, BorderStyle.DASHED) },
              valign: VerticalAlign.CENTER,
            }),
            cell(
              [
                par(
                  run(`${s.name.en.toUpperCase()}  ·  ${s.name.es.toUpperCase()}`, {
                    bold: true,
                    color: TEAL,
                    size: 16,
                  }),
                  { spacing: { after: 0 }, keepNext: true },
                ),
                ...bi(t.ask, { size: 22, bold: true, color: NAVY, after: 20 }),
                par(
                  [
                    run(`${m.labels.listen.en} `, { bold: true, color: TEAL, size: 19 }),
                    run(t.listen.en, { size: 19, color: TEAL }),
                  ],
                  { spacing: { after: 0 } },
                ),
                par(run(`${m.labels.listen.es} ${t.listen.es}`, { size: 16, color: MUTED }), {
                  spacing: { after: 20 },
                }),
              ],
              {
                width: CONTENT - 900,
                borders: { ...noBorders, bottom: edge(LINE, 4, BorderStyle.DASHED) },
                valign: VerticalAlign.CENTER,
              },
            ),
          ],
        });
      }),
      [900, CONTENT - 900],
    );
  const split = Math.ceil(m.talk.subjects.length / 2);
  body.push(talkTable(m.talk.subjects.slice(0, split)));
  body.push(
    h1({ en: `${m.labels.title.en} (continued)`, es: `${m.labels.title.es} (continuación)` }),
  );
  body.push(talkTable(m.talk.subjects.slice(split)));
  body.push(h2(m.labels.after.en, m.labels.after.es), momentRows(m.talk.after));

  // ---- Page 4: Our plan
  body.push(h1({ en: "Our plan", es: "Nuestro plan" }));
  body.push(
    par(
      run("Fill out together before you leave  ·  Llenen juntos antes de salir", {
        bold: true,
        color: NAVY,
        size: 22,
      }),
      { spacing: { before: 60, after: 60 } },
    ),
  );
  body.push(
    twoUp(
      field("1 thing the school or teacher will do", "1 cosa que hará la escuela o el maestro", 2),
      field(
        "1 simple thing we will try at home (10 min)",
        "1 cosa sencilla que probaremos en casa (10 min)",
        2,
      ),
    ),
    twoUp(
      field("Best way to stay in touch", "Mejor forma de comunicarnos", 1),
      field("Follow-up date", "Fecha de seguimiento", 1),
    ),
  );
  const listCell = (title, list, mark, fill, borderColor) =>
    cell(
      [
        par(run(title, { bold: true, color: NAVY, size: 22 }), { spacing: { after: 60 } }),
        ...list.flatMap((x) => [
          par([run(`${mark}  `, { bold: true, color: TEAL, size: 22 }), run(x.en, { size: 19 })], {
            spacing: { before: 20, after: 0 },
            indent: { left: 320, hanging: 320 },
          }),
          par(run(x.es, { size: 16, color: MUTED }), {
            spacing: { after: 40 },
            indent: { left: 320 },
          }),
        ]),
      ],
      {
        width: CONTENT / 2,
        fill,
        borders: boxed(borderColor, 10),
        margins: { top: 100, bottom: 100, left: 140, right: 140 },
      },
    );
  body.push(gap(100));
  body.push(
    table(
      [
        new TableRow({
          children: [
            listCell(
              "Phrases you can point to  ·  Frases para señalar",
              m.phrases,
              "•",
              TEAL_T,
              TEAL,
            ),
            listCell("What to bring  ·  Qué llevar", m.bring, "☐", AMBER_T, "D99B26"),
          ],
        }),
      ],
      [CONTENT / 2, CONTENT / 2],
    ),
  );
  body.push(h2("Your rights", "Sus derechos"));
  for (const r of m.rights) {
    body.push(
      par([run("•  ", { bold: true, color: TEAL }), run(r.title.en)], {
        spacing: { after: 0 },
        indent: { left: 320, hanging: 320 },
      }),
      par(run(r.title.es, { size: 17, color: MUTED }), {
        spacing: { after: 40 },
        indent: { left: 320 },
      }),
    );
  }
  body.push(
    par(run("thelanguagepage.com/access-guide/families/resources/", { size: 17, color: TEAL }), {
      spacing: { before: 40 },
    }),
  );
  body.push(h2("More notes", "Más notas"), ...writeLine(4));

  // ---- Page 5: My turn
  body.push(h1(m.child.title));
  body.push(hint(m.child.intro));
  body.push(h2(m.child.feelingAsk.en, m.child.feelingAsk.es));
  const feelW = CONTENT / m.feelings.length;
  body.push(
    table(
      [
        new TableRow({
          cantSplit: true,
          children: m.feelings.map((f) =>
            cell(
              [
                picPar(`face-${f.id}`, 74, `${f.en} face`),
                par(run(f.en, { bold: true, color: NAVY, size: 20 }), {
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                }),
                par(run(f.es, { size: 16, color: MUTED }), {
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                }),
              ],
              { width: feelW },
            ),
          ),
        }),
      ],
      Array(m.feelings.length).fill(feelW),
    ),
  );
  if (m.child.draw) {
    body.push(h2(m.child.draw.en, m.child.draw.es));
    body.push(
      table(
        [
          new TableRow({
            height: { value: 4300, rule: "exact" },
            children: [
              cell([par(run(""), {})], {
                width: CONTENT,
                borders: boxed(WRITE, 14, BorderStyle.DASHED),
              }),
            ],
          }),
        ],
        [CONTENT],
      ),
    );
  }
  for (const s of m.child.starters) {
    body.push(
      par(
        [
          run(s.en, { bold: true, color: NAVY, size: 22 }),
          run(`   ${s.es}`, { size: 17, color: MUTED }),
        ],
        { spacing: { before: 200, after: 0 }, keepNext: true },
      ),
      ...writeLine(1),
    );
  }

  const doc = new Document({
    title: `${m.title.en} (${m.grade.short})`,
    subject: "Family–teacher conference kit",
    description: `Bilingual family–teacher conference kit for ${m.grade.label.en}: steps, questions for the teacher, questions to talk through with your child, a plan, and a page for your child.`,
    creator: "The Language Page (thelanguagepage.com)",
    styles: {
      default: { document: { run: { font: FONT, size: 21, language: { value: "en-US" } } } },
      paragraphStyles: [
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { font: FONT, bold: true, color: WHITE, size: 34 },
          paragraph: { spacing: { before: 0, after: 80 }, outlineLevel: 0 },
        },
        {
          id: "Heading2",
          name: "Heading 2",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { font: FONT, bold: true, color: NAVY, size: 26 },
          paragraph: { spacing: { before: 200, after: 70 }, outlineLevel: 1 },
        },
        {
          id: "Title",
          name: "Title",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { font: FONT, bold: true, color: WHITE, size: 44 },
          paragraph: { spacing: { after: 30 } },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 720, bottom: 800, left: 840, right: 840 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  run(
                    "thelanguagepage.com  ·  Family–Teacher Conference Kit  ·  Spanish is a draft awaiting native-speaker review  ·  Page ",
                    { color: MUTED, size: 15 },
                  ),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT,
                    color: MUTED,
                    size: 15,
                  }),
                  run(" of ", { color: MUTED, size: 15 }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: FONT,
                    color: MUTED,
                    size: 15,
                  }),
                ],
              }),
            ],
          }),
        },
        children: body,
      },
    ],
  });
  return markLayoutTables(await Packer.toBuffer(doc));
}

/** The docx library cannot caption tables. Every table here is page layout (columns, cards, write-in boxes), so say
 * so in the XML: screen readers then skip table navigation instead of announcing rows and columns that mean nothing. */
async function markLayoutTables(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const xml = await zip.file("word/document.xml").async("string");
  const marked = xml.replace(
    /<\/w:tblPr>/g,
    '<w:tblCaption w:val="Layout"/><w:tblDescription w:val="Layout table for page design, not data."/></w:tblPr>',
  );
  zip.file("word/document.xml", marked);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
