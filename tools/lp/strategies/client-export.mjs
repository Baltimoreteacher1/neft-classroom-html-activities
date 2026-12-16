// Browser-side Word and PowerPoint export for Strategy Studio resources. Bundled by build-export.mjs into
// lp/assets/strategies/export.bundle.js and loaded with import() only when a teacher picks .docx or .pptx.
// Input is plain text in a small block model (no HTML), so nothing a teacher types can become markup.
// No network: no images, no fonts, no remote templates.
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  HeightRule,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import PptxGenJS from "pptxgenjs";

const LINE = "_".repeat(60);
const cellBorder = { style: BorderStyle.SINGLE, size: 6, color: "444444" };
const borders = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };
const str = (v) => String(v ?? "");

const para = (text, opts = {}) =>
  new Paragraph({
    children: [new TextRun({ text: str(text), ...opts.run })],
    spacing: { after: 120 },
    ...opts.p,
  });

function lines(n) {
  return Array.from(
    { length: Math.max(1, Math.min(20, n || 1)) },
    () =>
      new Paragraph({
        children: [new TextRun(" ")],
        spacing: { before: 280 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "555555", space: 1 } },
      }),
  );
}
function boxTable(label, height = 1800) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        height: { value: height, rule: HeightRule.ATLEAST },
        children: [new TableCell({ borders, children: [para(label, { run: { bold: true } })] })],
      }),
    ],
  });
}
function gridTable(columns, rows) {
  const head = new TableRow({
    tableHeader: true,
    children: columns.map(
      (c) => new TableCell({ borders, children: [para(c, { run: { bold: true } })] }),
    ),
  });
  const body = Array.from(
    { length: Math.max(1, Math.min(20, rows || 1)) },
    () =>
      new TableRow({
        height: { value: 600, rule: HeightRule.ATLEAST },
        children: columns.map(() => new TableCell({ borders, children: [new Paragraph("")] })),
      }),
  );
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [head, ...body] });
}

/** One block of the shared model -> docx children. */
function block(b) {
  switch (b.k) {
    case "h":
      return [
        new Paragraph({
          text: str(b.text),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
        }),
      ];
    case "p":
      return [para(b.text, { run: { bold: Boolean(b.strong), italics: b.cls === "note" } })];
    case "list":
    case "reveal":
      return [
        ...(b.summary ? [para(b.summary, { run: { bold: true } })] : []),
        ...b.items.map((x, i) =>
          para(`${b.ordered ? `${i + 1}.` : "•"} ${x}`, { p: { indent: { left: 360 } } }),
        ),
      ];
    case "frames":
      return b.items.map((x) =>
        para(x, {
          p: {
            border: { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder },
            spacing: { after: 160 },
          },
        }),
      );
    case "checklist":
      return b.items.map((x) => para(`☐ ${x}`));
    case "words":
      return [para(b.items.join("   ·   "), { run: { bold: true } })];
    case "lines":
      return [...(b.label ? [para(b.label, { run: { bold: true } })] : []), ...lines(b.n)];
    case "box":
      return [boxTable(b.label), para("")];
    case "table":
      return [gridTable(b.columns, b.rows), para("")];
    case "slide":
      return [
        new Paragraph({
          text: str(b.title),
          heading: HeadingLevel.HEADING_2,
          pageBreakBefore: !b.first,
        }),
        ...b.blocks.flatMap(block),
      ];
    case "cards":
      return b.cards.flatMap((c) => [
        new Paragraph({
          text: str(c.title),
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 240, after: 80 },
        }),
        ...c.rows.flatMap(block),
      ]);
    default:
      return [];
  }
}

const INK = "17324D";
const TEAL = "0B6E6A";
const small = (text, o = {}) => new TextRun({ text: str(text), size: 18, color: "555555", ...o });

/** Trade-style cover block: eyebrow, large title, subtitle, a rule and a short list of facts. */
function coverBlock(c) {
  const rule = { bottom: { style: BorderStyle.SINGLE, size: 18, color: TEAL, space: 8 } };
  return [
    new Paragraph({ spacing: { before: 2400 } }),
    new Paragraph({
      children: [
        new TextRun({
          text: str(c.eyebrow).toUpperCase(),
          bold: true,
          size: 22,
          color: TEAL,
          characterSpacing: 40,
        }),
      ],
      spacing: { after: 160 },
    }),
    new Paragraph({
      children: [new TextRun({ text: str(c.title), bold: true, size: 68, color: INK })],
      spacing: { after: 160, line: 240 },
    }),
    ...(c.subtitle
      ? [
          new Paragraph({
            children: [new TextRun({ text: str(c.subtitle), size: 30, color: "3A4A58" })],
            border: rule,
            spacing: { after: 320 },
          }),
        ]
      : []),
    ...(c.facts || []).map(
      (f) =>
        new Paragraph({
          children: [
            new TextRun({ text: `${str(f.label)}  `, bold: true, size: 22, color: TEAL }),
            new TextRun({ text: str(f.value), size: 22 }),
          ],
          spacing: { after: 80 },
        }),
    ),
    ...(c.note
      ? [new Paragraph({ children: [small(c.note, { italics: true })], spacing: { before: 480 } })]
      : []),
  ];
}

const footerFor = (text) =>
  new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        border: { top: { style: BorderStyle.SINGLE, size: 4, color: "BBBBBB", space: 6 } },
        children: [
          small(`${text}  |  `),
          new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "555555" }),
          small(" / "),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: "555555" }),
        ],
      }),
    ],
  });
const headerFor = (text, tone) =>
  new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: str(text), bold: true, size: 18, color: tone || TEAL })],
      }),
    ],
  });

/**
 * A Word document. sections: [{heading, blocks, pageBreakBefore, meta: [string], part}]. Returns a Blob.
 * The teacher-notes section is passed with pageBreakBefore so it never shares a page with the student page.
 * Optional: cover {eyebrow, title, subtitle, facts: [{label, value}], note} adds a cover page without a footer;
 * footer is the running footer text (page numbers are always added); a section with `part` starts a new
 * Word section whose running header is that text (used for the answer-key break).
 */
export async function makeDocx({ title, sections, cover, footer }) {
  const groups = [{ part: "", children: [] }];
  for (const s of sections) {
    if (s.part) groups.push({ part: s.part, children: [] });
    const children = groups[groups.length - 1].children;
    if (s.heading)
      children.push(
        new Paragraph({
          text: str(s.heading),
          heading: HeadingLevel.HEADING_1,
          pageBreakBefore: Boolean(s.pageBreakBefore && !s.part && children.length),
          keepNext: true,
        }),
      );
    for (const m of s.meta || [])
      children.push(para(m, { run: { color: TEAL, bold: true, size: 20 } }));
    for (const b of s.blocks || []) children.push(...block(b));
  }
  const text = footer || str(title);
  const body = groups
    .filter((g) => g.children.length)
    .map((g, i) => ({
      properties: i === 0 && !cover ? {} : { type: "nextPage" },
      headers: { default: headerFor(g.part || title, g.part ? "B42318" : undefined) },
      footers: { default: footerFor(text) },
      children: g.children,
    }));
  const heading = (size, color, before, after) => ({
    run: { font: "Arial", bold: true, size, color },
    paragraph: { spacing: { before, after }, keepNext: true },
  });
  const doc = new Document({
    creator: "The Language Page",
    title: str(title),
    styles: {
      default: {
        document: { run: { font: "Arial", size: 24 }, paragraph: { spacing: { line: 300 } } },
      },
      paragraphStyles: [
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          ...heading(40, INK, 0, 200),
        },
        {
          id: "Heading2",
          name: "Heading 2",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          ...heading(28, TEAL, 280, 120),
        },
        {
          id: "Heading3",
          name: "Heading 3",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          ...heading(24, INK, 200, 80),
        },
      ],
    },
    sections: [...(cover ? [{ properties: {}, children: coverBlock(cover) }] : []), ...body],
  });
  return Packer.toBlob(doc);
}

/** Plain-text lines for a slide body from model blocks. */
function slideLines(blocks) {
  const out = [];
  for (const b of blocks || []) {
    if (b.k === "h" || b.k === "p") out.push({ text: str(b.text), bold: b.k === "h" });
    else if (b.k === "lines")
      out.push(
        ...(b.label ? [{ text: str(b.label), bold: true }] : []),
        ...Array.from({ length: Math.min(3, b.n || 1) }, () => ({ text: LINE.slice(0, 40) })),
      );
    else if (b.k === "box") out.push({ text: `${str(b.label)}: [ ]`, bold: true });
    else if (b.k === "words") out.push({ text: b.items.join("  ·  "), bold: true });
    else if (b.k === "checklist") out.push(...b.items.map((x) => ({ text: `☐ ${x}` })));
    else if (Array.isArray(b.items))
      out.push(...b.items.map((x) => ({ text: str(x), bullet: true })));
  }
  return out;
}

/**
 * A 16:9 deck. slides: [{title, blocks, notes}]. Teacher notes go in each slide's speaker notes, never on the slide.
 * Returns a Blob.
 */
export async function makePptx({ title, slides }) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = str(title);
  pptx.company = "The Language Page";
  for (const s of slides) {
    const slide = pptx.addSlide();
    slide.background = { color: "FFFFFF" };
    slide.addText(str(s.title), {
      x: 0.5,
      y: 0.3,
      w: 12.3,
      h: 0.9,
      fontFace: "Arial",
      fontSize: 30,
      bold: true,
      color: "17324D",
    });
    const body = slideLines(s.blocks);
    if (body.length)
      slide.addText(
        body.map((l) => ({
          text: l.text,
          options: { bullet: Boolean(l.bullet), bold: Boolean(l.bold), breakLine: true },
        })),
        {
          x: 0.6,
          y: 1.4,
          w: 12.1,
          h: 5.6,
          fontFace: "Arial",
          fontSize: body.length > 8 ? 18 : 24,
          color: "24323F",
          valign: "top",
          align: "left",
          fit: "shrink",
        },
      );
    if (s.notes) slide.addNotes(str(s.notes));
  }
  return pptx.write({ outputType: "blob" });
}
