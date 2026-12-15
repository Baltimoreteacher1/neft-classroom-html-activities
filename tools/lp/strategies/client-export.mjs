// Browser-side Word and PowerPoint export for Strategy Studio resources. Bundled by build-export.mjs into
// lp/assets/strategies/export.bundle.js and loaded with import() only when a teacher picks .docx or .pptx.
// Input is plain text in a small block model (no HTML), so nothing a teacher types can become markup.
// No network: no images, no fonts, no remote templates.
import {
  BorderStyle,
  Document,
  HeadingLevel,
  HeightRule,
  Packer,
  Paragraph,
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

/**
 * A Word document. sections: [{heading, blocks, pageBreakBefore, meta: [string]}]. Returns a Blob.
 * The teacher-notes section is passed with pageBreakBefore so it never shares a page with the student page.
 */
export async function makeDocx({ title, sections }) {
  const children = [];
  for (const s of sections) {
    if (s.heading)
      children.push(
        new Paragraph({
          text: str(s.heading),
          heading: HeadingLevel.HEADING_1,
          pageBreakBefore: Boolean(s.pageBreakBefore && children.length),
        }),
      );
    for (const m of s.meta || []) children.push(para(m));
    for (const b of s.blocks || []) children.push(...block(b));
  }
  const doc = new Document({
    creator: "The Language Page",
    title: str(title),
    styles: { default: { document: { run: { font: "Arial", size: 24 } } } },
    sections: [{ properties: {}, children }],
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
