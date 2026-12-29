// Word versions of the Four Operations packets and keys: real headings, lists and tables, with room to write.
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { keyRows } from "./fluency-ops-packet.mjs";

const NAVY = "17324D";
const WIDTH = 10080; // 7in of text on Letter with 0.75in margins
const run = (text, o = {}) => new TextRun({ text, font: "Arial", ...o });
const para = (text, o = {}, r = {}) =>
  new Paragraph({ children: [run(text, r)], spacing: { after: 100 }, ...o });
const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(text)] });
const h2 = (text, o = {}) =>
  new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(text)], keepNext: true, ...o });
const bullet = (text) => new Paragraph({ bullet: { level: 0 }, children: [run(text)] });
const line = { style: BorderStyle.SINGLE, size: 6, color: "6B7A8C" };
const borders = { top: line, bottom: line, left: line, right: line };
const cell = (children, width, o = {}) =>
  new TableCell({
    children,
    width: { size: width, type: WidthType.DXA },
    borders,
    margins: { top: 100, bottom: 100, left: 140, right: 140 },
    ...o,
  });

// Two problems a row; blank paragraphs inside each cell are the workspace.
function grid(items, body) {
  const rows = [];
  for (let i = 0; i < items.length; i += 2) {
    const one = (it) => cell(it ? body(it) : [new Paragraph("")], WIDTH / 2);
    rows.push(new TableRow({ cantSplit: true, children: [one(items[i]), one(items[i + 1])] }));
  }
  return new Table({
    width: { size: WIDTH, type: WidthType.DXA },
    columnWidths: [WIDTH / 2, WIDTH / 2],
    rows,
  });
}

const dotText = (it) => {
  if (it.op === "multiplication") return Array(it.a).fill("● ".repeat(it.b).trim());
  if (it.op === "division") return ["● ".repeat(it.a).trim()];
  if (!Number.isInteger(it.a) || it.a > 30) return [];
  if (it.op === "addition") return ["● ".repeat(it.a).trim(), "○ ".repeat(it.b).trim()];
  return ["○ ".repeat(it.a).trim()];
};

function doc(title, lang, children) {
  return Packer.toBuffer(
    new Document({
      title,
      creator: "EduWonderLab",
      description: title,
      styles: {
        default: {
          document: {
            run: {
              font: "Arial",
              size: 22,
              language: { value: lang === "es" ? "es-US" : "en-US" },
            },
          },
        },
        paragraphStyles: [
          {
            id: "Heading1",
            name: "Heading 1",
            basedOn: "Normal",
            next: "Normal",
            quickFormat: true,
            run: { size: 34, bold: true, color: NAVY, font: "Arial" },
            paragraph: { spacing: { after: 120 }, outlineLevel: 0 },
          },
          {
            id: "Heading2",
            name: "Heading 2",
            basedOn: "Normal",
            next: "Normal",
            quickFormat: true,
            run: { size: 28, bold: true, color: NAVY, font: "Arial" },
            paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 },
          },
        ],
      },
      sections: [
        {
          properties: {
            page: {
              size: { width: 12240, height: 15840 },
              margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 },
            },
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    run("EduWonderLab · ", { size: 18 }),
                    new TextRun({ children: [PageNumber.CURRENT], size: 18 }),
                  ],
                }),
              ],
            }),
          },
          children,
        },
      ],
    }),
  );
}

export function packetDocx(p) {
  const answer = () => para(`${p.w.answer}: ______________`);
  const big = (text) => para(text, {}, { bold: true, size: 30 });
  return doc(p.title, p.lang, [
    h1(p.title),
    para(p.w.packet),
    para(`${p.w.name}: ______________________     ${p.w.date}: ______________`),
    h2(p.w.directionsH),
    ...p.w.directions.map(bullet),
    ...(p.remainder ? [para(p.w.remainder)] : []),
    h2(`${p.w.review}: ${p.t(p.strategy.name)}`),
    para(p.t(p.idea)),
    para(p.t(p.strategy.idea), {}, { bold: true }),
    big(p.t(p.strategy.problem)),
    ...p.strategy.steps.map((s) => bullet(p.t(s))),
    ...p.sections.flatMap((s, i) => [
      h2(`${p.w.part} ${i + 1}: ${s.title}`, i === 0 ? { pageBreakBefore: true } : {}),
      para(s.sub, { keepNext: true }),
      grid(s.items, (it) => [
        big(it.question),
        ...(s.picture ? dotText(it).map((d) => para(d, {}, { size: 20 })) : []),
        new Paragraph(""),
        new Paragraph(""),
        new Paragraph(""),
        answer(),
      ]),
    ]),
    h2(`${p.w.part} 4: ${p.w.stories}`),
    grid(p.stories, (it) => [
      para(it.story),
      new Paragraph(""),
      new Paragraph(""),
      new Paragraph(""),
      answer(),
    ]),
    h2(`${p.w.part} 5: ${p.w.mistake}`, { pageBreakBefore: true }),
    para(p.w.mistakeHelp),
    grid(p.mistakes, (it) => [
      para(`${p.w.studentWrote}:`),
      big(`${it.prompt} = ${it.wrong}`),
      ...Array.from({ length: 4 }, () => para("_______________________________")),
      answer(),
    ]),
    h2(p.w.think),
    para(p.w.thinkHelp),
    ...p.checks.flatMap((c) => [
      para(p.t(c.q), { keepNext: true }, { bold: true }),
      ...c.choices.map((x) => para(`○  ${p.t(x)}`, { keepNext: true })),
      para(p.w.because),
    ]),
    h2(p.w.goal),
    para(p.w.goalLine),
    para(p.w.next),
  ]);
}

export function keyDocx(p) {
  const widths = [3000, 1600, WIDTH - 4600];
  const row = (values, header = false) =>
    new TableRow({
      tableHeader: header,
      cantSplit: true,
      children: values.map((v, i) =>
        cell([para(v, {}, { bold: header || i === 1, size: 20 })], widths[i]),
      ),
    });
  return doc(`Teacher answer key: ${p.title}`, "en", [
    h1(`Teacher answer key: ${p.title}`),
    para(
      "For teachers. Do not hand out. The English and Spanish packets use the same problems.",
      {},
      { bold: true },
    ),
    ...keyRows(p).flatMap((g) => [
      h2(g.title),
      new Table({
        width: { size: WIDTH, type: WidthType.DXA },
        columnWidths: widths,
        rows: [
          row(["Problem", "Answer", "Solution"], true),
          ...g.rows.map((r) => row([r.q, r.a, r.how])),
        ],
      }),
    ]),
  ]);
}
