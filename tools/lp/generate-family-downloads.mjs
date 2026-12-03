#!/usr/bin/env node
// Generates publisher-grade, bilingual (EN + ES) Family-Teacher Conference Reference Sheets
// as editable Word (.docx) and print-ready PDF (.pdf) for each grade band (k-1, 2-3, 4-5, 6-8).
// Outputs to lp/assets/downloads/conference-guide-<grade>.{docx,pdf}.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { renderDocx, renderHtml } from "./family-kit-render.mjs";
import { buildKits } from "./family-kits.mjs";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = JSON.parse(
  fs.readFileSync(path.join(ROOT, "tools/lp/data/family-resources.json"), "utf8"),
);
const TOOLKITS = JSON.parse(
  fs.readFileSync(path.join(ROOT, "tools/lp/data/family-toolkits.json"), "utf8"),
);
const OUT_DIR = path.join(ROOT, "lp/assets/downloads");
fs.mkdirSync(OUT_DIR, { recursive: true });

// Atlas brand palette (strictly zero purple — navy, teal, warm sand, amber)
const NAVY = "17324D";
const TEAL = "0B6E6A";
const TEAL_TINT = "E6F4F3";
const AMBER_TINT = "FDF5E2";
const CREAM = "F7F4EC";
const LINE = "D6CFC0";
const INK = "22303C";
const MUTED = "4F5B66";
const WHITE = "FFFFFF";

const borderBox = (color = LINE, size = 4) => ({
  top: { style: BorderStyle.SINGLE, size, color },
  bottom: { style: BorderStyle.SINGLE, size, color },
  left: { style: BorderStyle.SINGLE, size, color },
  right: { style: BorderStyle.SINGLE, size, color },
});

const noBorders = {
  top: { style: BorderStyle.NONE, size: 0, color: WHITE },
  bottom: { style: BorderStyle.NONE, size: 0, color: WHITE },
  left: { style: BorderStyle.NONE, size: 0, color: WHITE },
  right: { style: BorderStyle.NONE, size: 0, color: WHITE },
};

const pad = (top = 100, bottom = 100, left = 140, right = 140) => ({ top, bottom, left, right });

function sectionBar(en, es) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: "auto", fill: NAVY },
            margins: pad(90, 90, 160, 160),
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: en.toUpperCase(),
                    bold: true,
                    color: WHITE,
                    font: "Calibri",
                    size: 20,
                  }),
                  new TextRun({ text: `   ·   ${es}`, color: "D4E8E7", font: "Calibri", size: 18 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function fieldCell(en, es) {
  return new TableCell({
    width: { size: 50, type: WidthType.PERCENTAGE },
    borders: borderBox(LINE, 4),
    shading: { type: ShadingType.CLEAR, color: "auto", fill: CREAM },
    margins: pad(80, 140, 120, 120),
    children: [
      new Paragraph({
        spacing: { before: 0, after: 40 },
        children: [
          new TextRun({ text: en, bold: true, color: NAVY, font: "Calibri", size: 18 }),
          new TextRun({ text: ` / ${es}`, color: MUTED, font: "Calibri", size: 16 }),
        ],
      }),
      new Paragraph({
        spacing: { before: 120, after: 0 },
        children: [
          new TextRun({ text: "________________________________________", color: LINE, size: 16 }),
        ],
      }),
    ],
  });
}

function subjectCard(subj) {
  const children = [
    new Paragraph({
      spacing: { before: 0, after: 40 },
      children: [
        new TextRun({ text: subj.name.en, bold: true, color: NAVY, font: "Calibri", size: 22 }),
        new TextRun({
          text: `  ·  ${subj.name.es}`,
          bold: true,
          color: TEAL,
          font: "Calibri",
          size: 19,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 0, after: 90 },
      children: [
        new TextRun({
          text: `${subj.focus.en} `,
          italics: true,
          color: MUTED,
          font: "Calibri",
          size: 17,
        }),
        new TextRun({
          text: `(${subj.focus.es})`,
          italics: true,
          color: MUTED,
          font: "Calibri",
          size: 16,
        }),
      ],
    }),
  ];

  for (const q of subj.questions) {
    children.push(
      new Paragraph({
        spacing: { before: 30, after: 20 },
        indent: { left: 160, hanging: 160 },
        children: [
          new TextRun({ text: "☐  ", bold: true, color: TEAL, font: "Calibri", size: 20 }),
          new TextRun({ text: q.en, bold: false, color: INK, font: "Calibri", size: 19 }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 70 },
        indent: { left: 200 },
        children: [new TextRun({ text: q.es, color: MUTED, font: "Calibri", size: 17 })],
      }),
    );
  }

  children.push(
    new Paragraph({
      spacing: { before: 70, after: 20 },
      children: [
        new TextRun({
          text: "Teacher's Answer & My Notes / Respuesta del maestro y mis notas:",
          bold: true,
          color: NAVY,
          font: "Calibri",
          size: 17,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [
        new TextRun({
          text: "______________________________________________________________________________________",
          color: LINE,
          size: 16,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 60, after: 0 },
      children: [
        new TextRun({
          text: "______________________________________________________________________________________",
          color: LINE,
          size: 16,
        }),
      ],
    }),
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: LINE },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE },
      right: { style: BorderStyle.SINGLE, size: 4, color: LINE },
      left: { style: BorderStyle.SINGLE, size: 18, color: TEAL },
    },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: "auto", fill: WHITE },
            margins: pad(110, 110, 160, 150),
            children,
          }),
        ],
      }),
    ],
  });
}

async function buildDocx(grade) {
  const half = Math.ceil(DATA.strengthChips.length / 2);
  const leftChips = DATA.strengthChips.slice(0, half);
  const rightChips = DATA.strengthChips.slice(half);

  const strengthRows = leftChips.map(
    (lc, i) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: noBorders,
            margins: pad(35, 35, 60, 60),
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({ text: "☐ ", bold: true, color: TEAL, size: 19 }),
                  new TextRun({ text: lc.en, color: INK, font: "Calibri", size: 18 }),
                  new TextRun({ text: ` · ${lc.es}`, color: MUTED, font: "Calibri", size: 16 }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: noBorders,
            margins: pad(35, 35, 60, 60),
            children: rightChips[i]
              ? [
                  new Paragraph({
                    spacing: { before: 0, after: 0 },
                    children: [
                      new TextRun({ text: "☐ ", bold: true, color: TEAL, size: 19 }),
                      new TextRun({
                        text: rightChips[i].en,
                        color: INK,
                        font: "Calibri",
                        size: 18,
                      }),
                      new TextRun({
                        text: ` · ${rightChips[i].es}`,
                        color: MUTED,
                        font: "Calibri",
                        size: 16,
                      }),
                    ],
                  }),
                ]
              : [new Paragraph("")],
          }),
        ],
      }),
  );

  const doc = new Document({
    title: `Family-Teacher Conference Reference Sheet (${grade.short})`,
    description: `Bilingual grade-level family-teacher conference support sheet for ${grade.label.en} from The Language Page.`,
    creator: "The Language Page (thelanguagepage.com)",
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 780, right: 780 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `The Language Page  ·  Family–Teacher Conference Reference Sheet (${grade.short})`,
                    color: MUTED,
                    font: "Calibri",
                    size: 16,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Free family resource from thelanguagepage.com  ·  Original, private, no login required  ·  Page ",
                    color: MUTED,
                    font: "Calibri",
                    size: 16,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    color: MUTED,
                    font: "Calibri",
                    size: 16,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          // Masthead Banner
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: noBorders,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, color: "auto", fill: NAVY },
                    margins: pad(160, 160, 200, 200),
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 40 },
                        children: [
                          new TextRun({
                            text: `THE LANGUAGE PAGE  ·  ${grade.label.en.toUpperCase()}  ·  ${grade.label.es.toUpperCase()}`,
                            bold: true,
                            color: "9CE0DD",
                            font: "Calibri",
                            size: 17,
                          }),
                        ],
                      }),
                      new Paragraph({
                        spacing: { before: 0, after: 50 },
                        children: [
                          new TextRun({
                            text: "Family–Teacher Conference Reference Sheet",
                            bold: true,
                            color: WHITE,
                            font: "Calibri",
                            size: 32,
                          }),
                        ],
                      }),
                      new Paragraph({
                        spacing: { before: 0, after: 0 },
                        children: [
                          new TextRun({
                            text: "Hoja de Referencia para Conferencia Familia–Maestro  —  Bring this sheet to your conference! Check the questions you want to ask and jot notes as you talk.",
                            color: "E9F3F5",
                            font: "Calibri",
                            size: 18,
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 120, after: 0 } }),

          // Conference Details
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  fieldCell("Child's Name", "Nombre del estudiante"),
                  fieldCell("Teacher(s)", "Maestro(s)"),
                ],
              }),
              new TableRow({
                children: [
                  fieldCell("Date & Time", "Fecha y hora"),
                  fieldCell(
                    "Free Interpreter Requested? (Language)",
                    "¿Intérprete gratuito? (Idioma)",
                  ),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 0 } }),

          // About My Child
          sectionBar("1. About My Child", "Sobre mi hijo o hija"),
          new Paragraph({
            spacing: { before: 80, after: 60 },
            children: [
              new TextRun({
                text: "Check strengths you want to share with the teacher / Marque las fortalezas que desea compartir:",
                bold: true,
                color: NAVY,
                font: "Calibri",
                size: 18,
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: borderBox(LINE, 4),
            rows: strengthRows,
          }),
          new Paragraph({ spacing: { before: 90, after: 0 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  fieldCell("What works well at home / interests", "Qué funciona bien en casa"),
                  fieldCell("My #1 goal or question today", "Mi meta o pregunta #1 hoy"),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 160, after: 0 } }),

          // Subject-by-Subject Questions
          sectionBar("2. Subject-by-Subject Questions & Notes", "Preguntas y notas por materia"),
          new Paragraph({
            spacing: { before: 70, after: 90 },
            children: [
              new TextRun({
                text: `Pick 3–5 questions that matter most to you today — you never need to ask them all!  ·  Elija 3 a 5 preguntas que más le importen hoy.`,
                italics: true,
                color: MUTED,
                font: "Calibri",
                size: 17,
              }),
            ],
          }),
          ...grade.subjects.flatMap((s, idx) => [
            ...(idx === 3 ? [new Paragraph({ children: [new PageBreak()] })] : []),
            subjectCard(s),
            new Paragraph({ spacing: { before: 90, after: 0 } }),
          ]),

          // Next-Step Plan
          sectionBar("3. Our Next-Step Plan", "Nuestro plan de próximos pasos"),
          new Paragraph({ spacing: { before: 80, after: 0 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  fieldCell(
                    "1 thing the school / teacher will do",
                    "1 cosa que hará la escuela o el maestro",
                  ),
                  fieldCell(
                    "1 simple thing we'll try at home (10 min)",
                    "1 cosa sencilla en casa (10 min)",
                  ),
                ],
              }),
              new TableRow({
                children: [
                  fieldCell("Best way to stay in touch", "Mejor forma de comunicarnos"),
                  fieldCell("Follow-up check-in date", "Fecha de seguimiento"),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 0 } }),

          // Helpful Phrases + Rights Callout
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: borderBox(TEAL, 8),
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: 62, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, color: "auto", fill: TEAL_TINT },
                    margins: pad(110, 110, 140, 140),
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 60 },
                        children: [
                          new TextRun({
                            text: "HELPFUL PHRASES YOU CAN READ OR POINT TO  ·  FRASES ÚTILES",
                            bold: true,
                            color: NAVY,
                            font: "Calibri",
                            size: 18,
                          }),
                        ],
                      }),
                      ...DATA.conferencePhrases.map(
                        (p) =>
                          new Paragraph({
                            spacing: { before: 30, after: 40 },
                            children: [
                              new TextRun({ text: "• ", bold: true, color: TEAL, size: 18 }),
                              new TextRun({
                                text: `${p.en} `,
                                bold: true,
                                color: INK,
                                font: "Calibri",
                                size: 17,
                              }),
                              new TextRun({
                                text: `/ ${p.es}`,
                                color: MUTED,
                                font: "Calibri",
                                size: 16,
                              }),
                            ],
                          }),
                      ),
                    ],
                  }),
                  new TableCell({
                    width: { size: 38, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, color: "auto", fill: AMBER_TINT },
                    margins: pad(110, 110, 140, 140),
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 60 },
                        children: [
                          new TextRun({
                            text: "KNOW YOUR RIGHTS  ·  SUS DERECHOS",
                            bold: true,
                            color: NAVY,
                            font: "Calibri",
                            size: 18,
                          }),
                        ],
                      }),
                      new Paragraph({
                        spacing: { before: 0, after: 60 },
                        children: [
                          new TextRun({
                            text: "Free Interpreter: ",
                            bold: true,
                            color: INK,
                            font: "Calibri",
                            size: 17,
                          }),
                          new TextRun({
                            text: "Public schools must provide a free, trained interpreter for meetings and translate vital notices. Your child should not have to translate for you.",
                            color: INK,
                            font: "Calibri",
                            size: 16,
                          }),
                        ],
                      }),
                      new Paragraph({
                        spacing: { before: 0, after: 0 },
                        children: [
                          new TextRun({
                            text: "Intérprete gratuito: ",
                            bold: true,
                            color: NAVY,
                            font: "Calibri",
                            size: 16,
                          }),
                          new TextRun({
                            text: "Las escuelas públicas deben ofrecer un intérprete capacitado sin costo y avisos traducidos.",
                            color: MUTED,
                            font: "Calibri",
                            size: 16,
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  const outPath = path.join(OUT_DIR, `conference-guide-${grade.id}.docx`);
  fs.writeFileSync(outPath, buf);
  return outPath;
}

function pdfHtmlForGrade(grade) {
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const subjectsHtml = grade.subjects
    .map(
      (s, i) => `
    <section class="subj${i === 3 ? " page-break" : ""}">
      <div class="subj-head">
        <h3>${esc(s.name.en)} <span class="es-inline">· ${esc(s.name.es)}</span></h3>
        <p class="focus">${esc(s.focus.en)} <span class="es-muted">(${esc(s.focus.es)})</span></p>
      </div>
      <ul class="q-list">
        ${s.questions
          .map(
            (q) => `<li>
          <span class="box" aria-hidden="true"></span>
          <div>
            <div class="q-en">${esc(q.en)}</div>
            <div class="q-es">${esc(q.es)}</div>
          </div>
        </li>`,
          )
          .join("")}
      </ul>
      <div class="notes">
        <div class="notes-label">Teacher's Answer &amp; My Notes · Respuesta del maestro y mis notas:</div>
        <div class="line"></div>
        <div class="line"></div>
      </div>
    </section>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Family-Teacher Conference Reference Sheet (${esc(grade.short)})</title>
<style>
  @page { size: letter; margin: 0.48in 0.52in; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1f2d3a;
    font-size: 9.6pt;
    line-height: 1.38;
    background: #fff;
  }
  .masthead {
    background: #17324d;
    color: #fff;
    padding: 14px 18px;
    border-radius: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 14px;
    margin-bottom: 12px;
  }
  .kicker {
    font-size: 7.8pt;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #9ce0dd;
    font-weight: 700;
    margin: 0 0 3px;
  }
  .masthead h1 {
    margin: 0 0 3px;
    font-size: 16.5pt;
    line-height: 1.15;
    letter-spacing: -0.01em;
  }
  .masthead p {
    margin: 0;
    font-size: 8.8pt;
    color: #e4f0f2;
  }
  .grade-pill {
    background: #f2c15b;
    color: #17324d;
    font-weight: 800;
    font-size: 11pt;
    padding: 8px 14px;
    border-radius: 8px;
    white-space: nowrap;
    text-align: center;
  }
  .grade-pill small { display: block; font-size: 7.4pt; font-weight: 700; }
  .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
    margin-bottom: 12px;
  }
  .meta-box {
    background: #f7f4ec;
    border: 1px solid #d6cfc0;
    border-radius: 7px;
    padding: 7px 10px 10px;
  }
  .meta-box label {
    display: block;
    font-size: 8pt;
    font-weight: 700;
    color: #17324d;
    margin-bottom: 10px;
  }
  .meta-box label span { font-weight: 400; color: #4f5b66; }
  .meta-line { border-bottom: 1px solid #b5ac99; height: 10px; }
  .sec-bar {
    background: #17324d;
    color: #fff;
    padding: 5px 12px;
    border-radius: 6px;
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.03em;
    margin: 10px 0 8px;
    display: flex;
    justify-content: space-between;
  }
  .sec-bar span { color: #b7e6e4; font-weight: 500; }
  .chips {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 4px 12px;
    border: 1px solid #d6cfc0;
    border-radius: 7px;
    padding: 8px 10px;
    margin-bottom: 8px;
    background: #fbfaf6;
  }
  .chip { display: flex; align-items: flex-start; gap: 6px; font-size: 8.4pt; }
  .box {
    display: inline-block;
    width: 11px;
    height: 11px;
    border: 1.5px solid #0b6e6a;
    border-radius: 2.5px;
    margin-top: 2px;
    flex-shrink: 0;
    background: #fff;
  }
  .es-muted { color: #4f5b66; font-size: 8pt; }
  .subj {
    border: 1px solid #d6cfc0;
    border-left: 4px solid #0b6e6a;
    border-radius: 7px;
    padding: 8px 11px;
    margin-bottom: 9px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .page-break { break-before: page; page-break-before: always; }
  .subj-head h3 {
    margin: 0 0 2px;
    font-size: 10.5pt;
    color: #17324d;
  }
  .es-inline { color: #0b6e6a; font-weight: 600; font-size: 9.2pt; }
  .focus { margin: 0 0 6px; font-size: 8.2pt; color: #4f5b66; }
  .q-list { list-style: none; margin: 0 0 6px; padding: 0; display: grid; gap: 4px; }
  .q-list li { display: flex; align-items: flex-start; gap: 7px; }
  .q-en { font-size: 8.9pt; color: #1f2d3a; font-weight: 500; }
  .q-es { font-size: 8pt; color: #4f5b66; }
  .notes { margin-top: 5px; }
  .notes-label { font-size: 7.8pt; font-weight: 700; color: #17324d; margin-bottom: 4px; }
  .line { border-bottom: 1px solid #c9c1ad; height: 15px; }
  .callout-grid {
    display: grid;
    grid-template-columns: 1.45fr 1fr;
    gap: 10px;
    margin-top: 10px;
    break-inside: avoid;
  }
  .callout {
    border-radius: 8px;
    padding: 9px 11px;
    font-size: 8.2pt;
  }
  .callout-teal { background: #e6f4f3; border: 1.2px solid #0b6e6a; }
  .callout-amber { background: #fdf5e2; border: 1.2px solid #d99b26; }
  .callout h4 {
    margin: 0 0 5px;
    font-size: 8.6pt;
    color: #17324d;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .callout ul { margin: 0; padding-left: 14px; display: grid; gap: 3px; }
  .footer-note {
    margin-top: 10px;
    text-align: center;
    font-size: 7.5pt;
    color: #4f5b66;
  }
</style>
</head>
<body>
  <header class="masthead">
    <div>
      <p class="kicker">The Language Page · Family Resources</p>
      <h1>Family–Teacher Conference Reference Sheet</h1>
      <p>Hoja de Referencia para Conferencia Familia–Maestro · Check 3–5 questions you want to ask and bring this sheet!</p>
    </div>
    <div class="grade-pill">${esc(grade.short)}<small>${esc(grade.label.es)}</small></div>
  </header>

  <div class="meta-grid">
    <div class="meta-box"><label>Child's Name <span>/ Nombre</span></label><div class="meta-line"></div></div>
    <div class="meta-box"><label>Teacher(s) <span>/ Maestro(s)</span></label><div class="meta-line"></div></div>
    <div class="meta-box"><label>Date &amp; Time <span>/ Fecha y hora</span></label><div class="meta-line"></div></div>
    <div class="meta-box"><label>Free Interpreter Needed? <span>/ ¿Intérprete?</span></label><div class="meta-line"></div></div>
  </div>

  <div class="sec-bar">1. ABOUT MY CHILD <span>Sobre mi hijo o hija</span></div>
  <div class="chips">
    ${DATA.strengthChips
      .map(
        (c) =>
          `<div class="chip"><span class="box"></span><div><strong>${esc(c.en)}</strong> <span class="es-muted">· ${esc(c.es)}</span></div></div>`,
      )
      .join("")}
  </div>
  <div class="meta-grid">
    <div class="meta-box"><label>What works well at home <span>/ Qué funciona en casa</span></label><div class="meta-line"></div></div>
    <div class="meta-box"><label>My #1 goal or question today <span>/ Mi meta #1 hoy</span></label><div class="meta-line"></div></div>
  </div>

  <div class="sec-bar">2. SUBJECT-BY-SUBJECT QUESTIONS &amp; NOTES <span>Preguntas y notas por materia</span></div>
  ${subjectsHtml}

  <div class="sec-bar">3. OUR NEXT-STEP PLAN <span>Nuestro plan de próximos pasos</span></div>
  <div class="meta-grid">
    <div class="meta-box"><label>1 thing the school / teacher will do <span>/ Hará la escuela</span></label><div class="meta-line"></div></div>
    <div class="meta-box"><label>1 simple thing at home (10 min) <span>/ En casa (10 min)</span></label><div class="meta-line"></div></div>
    <div class="meta-box"><label>Best way to stay in touch <span>/ Cómo comunicarnos</span></label><div class="meta-line"></div></div>
    <div class="meta-box"><label>Follow-up date <span>/ Fecha de seguimiento</span></label><div class="meta-line"></div></div>
  </div>

  <div class="callout-grid">
    <div class="callout callout-teal">
      <h4>Helpful Phrases You Can Read or Point To · Frases útiles</h4>
      <ul>
        ${DATA.conferencePhrases
          .map(
            (p) =>
              `<li><strong>${esc(p.en)}</strong> <span class="es-muted">/ ${esc(p.es)}</span></li>`,
          )
          .join("")}
      </ul>
    </div>
    <div class="callout callout-amber">
      <h4>Know Your Rights · Sus derechos</h4>
      <p style="margin:0 0 5px"><strong>Free Interpreter:</strong> Public schools must provide a free, trained interpreter for meetings and translated vital notices. Your child should not have to translate for you.</p>
      <p style="margin:0" class="es-muted"><strong>Intérprete gratuito:</strong> Las escuelas públicas deben ofrecer un intérprete capacitado sin costo y avisos traducidos.</p>
    </div>
  </div>

  <p class="footer-note">Free, original family resource from <strong>thelanguagepage.com</strong> · Powered by EduWonderLab · Interactive HTML, Word (.docx) &amp; PDF editions available online.</p>
</body>
</html>`;
}

async function main() {
  const docxFiles = [];
  for (const g of DATA.grades) {
    docxFiles.push(await buildDocx(g));
  }
  const kits = buildKits(DATA, TOOLKITS);
  for (const k of kits) fs.writeFileSync(path.join(OUT_DIR, `${k.id}.docx`), await renderDocx(k));
  console.log(`docx: generated ${docxFiles.length + kits.length} files in lp/assets/downloads/`);

  // Render crisp, exact-layout PDFs using Playwright Chromium (fallback to soffice if unavailable)
  let chromium = null;
  try {
    ({ chromium } = require("@playwright/test"));
  } catch {
    // ignore
  }
  if (chromium) {
    const browser = await chromium.launch({
      executablePath:
        process.env.PW_CHROMIUM_PATH ||
        (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined),
    });
    try {
      const page = await browser.newPage();
      for (const g of DATA.grades) {
        await page.setContent(pdfHtmlForGrade(g), { waitUntil: "load" });
        const pdfPath = path.join(OUT_DIR, `conference-guide-${g.id}.pdf`);
        await page.pdf({
          path: pdfPath,
          format: "Letter",
          printBackground: true,
          preferCSSPageSize: true,
          tagged: true,
        });
      }
      for (const k of kits) {
        await page.setContent(renderHtml(k), { waitUntil: "load" });
        await page.pdf({
          path: path.join(OUT_DIR, `${k.id}.pdf`),
          format: "Letter",
          printBackground: true,
          preferCSSPageSize: true,
          tagged: true,
        });
      }
      console.log(
        `pdf: generated ${DATA.grades.length + kits.length} files in lp/assets/downloads/`,
      );
    } finally {
      await browser.close();
    }
  } else {
    throw new Error("Playwright Chromium not available to render PDFs");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
