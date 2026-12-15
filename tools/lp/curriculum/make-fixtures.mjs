#!/usr/bin/env node
// Writes the synthetic fixtures in ./fixtures from ratio-lesson.mjs. Dates and ids are fixed, so running it again
// gives the same bytes (with the same library versions).
//   node tools/lp/curriculum/make-fixtures.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as D from "docx";
import JSZip from "jszip";
import PptxGenJS from "pptxgenjs";
import sharp from "sharp";
import {
  ELEMENTARY,
  GRAPH,
  MIDDLE,
  OBJECTIVE,
  PICTURE_ALT,
  SCOPE,
  SCOPE_REVISED,
  SLIDES,
  TITLE,
} from "./ratio-lesson.mjs";
import { jspdf } from "./vendor.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "fixtures");
const jsPDF = jspdf();
const WHEN = new Date("2026-01-05T12:00:00Z");
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), data);

const cup = (x, fill) =>
  `<path d="M${x} 60h60l-6 90h-48z" fill="#fff" stroke="#17324d" stroke-width="4"/><path d="M${x + 4} 90h52l-4 56h-44z" fill="${fill}"/>`;
const picture = await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="200"><rect width="480" height="200" fill="#f7f4ec"/>${cup(20, "#c8453b")}${cup(100, "#c8453b")}${cup(210, "#9fd3e6")}${cup(290, "#9fd3e6")}${cup(370, "#9fd3e6")}</svg>`,
  ),
)
  .png()
  .toBuffer();

/** Rewrite an Office file with fixed timestamps. */
async function settle(buf) {
  const src = await JSZip.loadAsync(buf);
  const out = new JSZip();
  for (const name of Object.keys(src.files).sort()) {
    if (src.files[name].dir) continue;
    let data = await src.files[name].async("nodebuffer");
    if (name === "docProps/core.xml")
      data = Buffer.from(
        data.toString().replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, "2026-01-05T12:00:00Z"),
      );
    else if (/\.xlsx$/.test(name)) data = await settle(data);
    out.file(name, data, { date: WHEN, createFolders: false });
  }
  return out.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

async function deck() {
  const p = new PptxGenJS();
  p.title = TITLE;
  p.author = "Synthetic fixture";
  p.defineSlideMaster({
    title: "LESSON",
    objects: [
      {
        placeholder: {
          options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 9, h: 0.9, fontSize: 28 },
          text: "",
        },
      },
      {
        placeholder: {
          options: { name: "body", type: "body", x: 0.5, y: 1.4, w: 9, h: 1.6, fontSize: 18 },
          text: "",
        },
      },
    ],
    slideNumber: { x: 9.2, y: 5.2 },
  });
  for (const s of SLIDES) {
    const slide = p.addSlide({ masterName: "LESSON" });
    slide.addText(s.title, { placeholder: "title" });
    slide.addText(
      s.lines.map((text) => ({ text, options: { breakLine: true } })),
      { placeholder: "body" },
    );
    if (s.image)
      slide.addImage({
        data: `image/png;base64,${picture.toString("base64")}`,
        x: 2.5,
        y: 3.1,
        w: 4.8,
        h: 2,
        altText: PICTURE_ALT,
      });
    if (s.table)
      slide.addTable(
        s.table.map((r) => r.map((text) => ({ text }))),
        { x: 0.5, y: 3.1, w: 9, border: { pt: 1, color: "17324D" } },
      );
    if (s.chart)
      slide.addChart(
        p.ChartType.line,
        [{ name: "Cups of water", labels: GRAPH.labels, values: GRAPH.values }],
        { x: 1, y: 2.6, w: 8, h: 2.8 },
      );
    if (s.notes) slide.addNotes(s.notes.join("\n"));
  }
  write("ratio-deck.pptx", await settle(await p.write({ outputType: "nodebuffer" })));
}

async function word() {
  const para = (text, heading) => new D.Paragraph({ text, heading });
  const children = [];
  for (const [i, s] of SLIDES.entries()) {
    children.push(para(s.title, i ? D.HeadingLevel.HEADING_1 : D.HeadingLevel.TITLE));
    children.push(...s.lines.map((l) => para(l)));
    if (s.image)
      children.push(
        new D.Paragraph({
          children: [
            new D.ImageRun({
              type: "png",
              data: picture,
              transformation: { width: 360, height: 150 },
              altText: { title: "Cups", description: PICTURE_ALT, name: "Cups" },
            }),
          ],
        }),
      );
    if (s.table)
      children.push(
        new D.Table({
          rows: s.table.map(
            (r) =>
              new D.TableRow({ children: r.map((c) => new D.TableCell({ children: [para(c)] })) }),
          ),
        }),
      );
  }
  const doc = new D.Document({
    title: TITLE,
    creator: "Synthetic fixture",
    sections: [{ children }],
  });
  write("ratio-lesson.docx", await settle(await D.Packer.toBuffer(doc)));
}

function newPdf() {
  const pdf = new jsPDF({ unit: "pt", format: "letter" });
  pdf.setCreationDate(WHEN);
  pdf.setFileId("0123456789ABCDEF0123456789ABCDEF");
  return pdf;
}
function digitalPdf() {
  const pdf = newPdf();
  SLIDES.forEach((s, i) => {
    if (i) pdf.addPage();
    pdf.setFontSize(20);
    pdf.text(s.title, 60, 80);
    pdf.setFontSize(12);
    let y = 120;
    for (const l of s.lines)
      for (const part of pdf.splitTextToSize(l, 480)) {
        pdf.text(part, 60, y);
        y += 20;
      }
    for (const r of s.table || []) {
      r.forEach((c, k) => {
        pdf.text(c, k ? 160 + k * 60 : 60, y + 10);
      });
      y += 20;
    }
  });
  write("ratio-lesson.pdf", Buffer.from(pdf.output("arraybuffer")));
}
/** A page that is only a picture of text, as a scanner makes. */
async function scannedPdf() {
  const scan = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="850" height="1100"><rect width="850" height="1100" fill="#fbfaf6"/><g font-family="Helvetica" font-size="26" fill="#333"><text x="80" y="120">${TITLE}</text><text x="80" y="180" font-size="20">${OBJECTIVE}</text></g></svg>`,
    ),
  )
    .grayscale()
    .jpeg({ quality: 50 })
    .toBuffer();
  const pdf = newPdf();
  pdf.addImage(new Uint8Array(scan), "JPEG", 0, 0, 612, 792);
  write("scanned.pdf", Buffer.from(pdf.output("arraybuffer")));
}

const csv = (rows) =>
  `${rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replaceAll('"', '""')}"` : c)).join(",")).join("\r\n")}\r\n`;

/** A small workbook written by hand: shared strings, one sheet, and one hidden sheet that must not be read. */
async function workbook(rows) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const strings = [...new Set(rows.flat())];
  const sheet = (rs) =>
    `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rs
      .map(
        (r, i) =>
          `<row r="${i + 1}">${r.map((c, k) => (c ? `<c r="${String.fromCharCode(65 + k)}${i + 1}" t="s"><v>${strings.indexOf(c)}</v></c>` : "")).join("")}</row>`,
      )
      .join("")}</sheetData></worksheet>`;
  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const P = "http://schemas.openxmlformats.org/package/2006/relationships";
  const M = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const z = new JSZip();
  z.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${M}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${M}.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="${M}.worksheet+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="${M}.sharedStrings+xml"/></Types>`,
  );
  z.file(
    "_rels/.rels",
    `<Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  );
  z.file(
    "xl/workbook.xml",
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="Grade 2" sheetId="1" r:id="rId1"/><sheet name="Private" sheetId="2" state="hidden" r:id="rId2"/></sheets></workbook>`,
  );
  z.file(
    "xl/_rels/workbook.xml.rels",
    `<Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`,
  );
  z.file("xl/worksheets/sheet1.xml", sheet(rows));
  z.file("xl/worksheets/sheet2.xml", sheet([["Retell a fable"]]));
  z.file(
    "xl/sharedStrings.xml",
    `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${strings.map((s) => `<si><t>${esc(s)}</t></si>`).join("")}</sst>`,
  );
  return settle(await z.generateAsync({ type: "nodebuffer" }));
}

fs.mkdirSync(OUT, { recursive: true });
await deck();
await word();
digitalPdf();
await scannedPdf();
write("grade6-scope.csv", csv(SCOPE));
write("grade6-scope-revised.csv", csv(SCOPE_REVISED));
write("grade7-science.csv", csv(MIDDLE));
write("grade2-scope.xlsx", await workbook(ELEMENTARY));
console.log(
  fs
    .readdirSync(OUT)
    .map((f) => `${f} ${fs.statSync(path.join(OUT, f)).size}`)
    .join("\n"),
);
