// Rebuild with: node tools/access-grammar-workbooks.mjs
// Verify the checked-in download shelf without Chromium: add --check.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { BorderStyle, Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { chromium } from "playwright";
import { GRADES } from "../access-practice-lab/src/grammar/model.js";
import { workbookOf } from "../access-practice-lab/src/grammar/workbook.js";

const lab = new URL("../access-practice-lab/", import.meta.url);
const output = new URL("grammar-workbooks/", lab);
const manifestFile = new URL("manifest.json", output);
const check = process.argv.includes("--check");
const hash = (data) => createHash("sha256").update(data).digest("hex");
const contentFiles = [...new Set(GRADES.map((grade) => grade.file))];
const sourceHash = hash(
  Buffer.concat(
    await Promise.all([
      readFile(new URL(import.meta.url)),
      readFile(new URL("src/grammar/model.js", lab)),
      readFile(new URL("src/grammar/workbook.js", lab)),
      ...contentFiles.map((file) => readFile(new URL(`content/grammar/program/${file}.json`, lab))),
    ]),
  ),
);
const previous = JSON.parse(
  await readFile(manifestFile, "utf8").catch((e) => {
    if (e.code !== "ENOENT" || check) throw e;
    return "{}";
  }),
);
const manifest = { sourceHash, files: {} };
const esc = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const label = (book) =>
  `THE LANGUAGE PAGE  /  ${book.grade.toUpperCase()}  /  LESSON ${book.lesson}`;
const identification = "Name ___________________________________     Date _______________";
const choiceText = (text, index) => `${String.fromCharCode(65 + index)}. ${text}`;
const nameText = (book) => `${book.title} — Grammar Workbook`;

const pdfCSS = `
@page { size: Letter; margin: .5in; }
* { box-sizing: border-box; }
body { margin: 0; font: 11pt/1.35 Arial, sans-serif; color: #24323f; }
.early { font-size: 12pt; }
section { break-after: page; position: relative; min-height: 9.75in; }
section:last-child { break-after: auto; }
header { margin-bottom: 12pt; border-top: 4pt solid #17324d; padding-top: 8pt; }
h1, h2, .book-title { font-family: Georgia, serif; color: #17324d; }
h1, .book-title { font-size: 27pt; line-height: 1.05; margin: 3pt 0 5pt; }
h2 { font-size: 19pt; margin: 8pt 0 8pt; line-height: 1.16; }
h3 { font-size: 12.5pt; margin: 10pt 0 3pt; color: #17324d; break-after: avoid; }
p { margin: 3pt 0 5pt; }
.mast, footer { font: bold 8pt Arial, sans-serif; letter-spacing: .08em; color: #17324d; }
.mast { margin: 0; }
.name { white-space: pre-wrap; margin: 8pt 0; }
.box, .example { padding: 5pt 9pt; background: #f7f4ec; border-left: 3pt solid #397873; }
.example { background: #eef5f4; }
.example strong { text-decoration: underline; text-underline-offset: 2pt; }
.example small { font-size: 8pt; color: #3a5057; font-weight: bold; }
.task { margin: 4pt 0 6pt; padding-left: 19pt; break-inside: avoid; }
.number { display: inline-block; width: 19pt; margin-left: -19pt; color: #17324d; font-weight: bold; }
.choices { margin: 3pt 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 2pt 14pt; }
.line { margin: 0; min-height: 19pt; border-bottom: .5pt solid #62707b; }
.early .line { min-height: 23pt; }
.sortLabel { font-weight: bold; margin: 4pt 0 0; }
footer { position: absolute; inset: auto 0 0; border-top: .5pt solid #a3aaaf; padding-top: 5pt; display: flex; justify-content: space-between; }
`;
function pdfBlock(block) {
  const { type, text, number, parts, lines, choices } = block;
  const rules = '<p class="line" aria-hidden="true">&nbsp;</p>';
  if (type === "line") return rules;
  if (type === "heading") return `<h3>${esc(text)}</h3>`;
  if (type === "example")
    return `<p class="example">${parts
      .map(({ t, emphasis, label: role }) =>
        emphasis
          ? `<strong>${esc(t)}</strong>${role ? ` <small>(${esc(role)})</small>` : ""}`
          : esc(t),
      )
      .join("")}</p>`;
  if (type === "item")
    return `<div class="task"><span class="number">${number}.</span>${esc(text)}${
      choices
        ? `<ul class="choices">${choices.map((choice, i) => `<li>${esc(choiceText(choice, i))}</li>`).join("")}</ul>`
        : ""
    }${rules.repeat(lines)}</div>`;
  return `<p class="${type}">${type === "check" ? '<span aria-hidden="true">□ </span>' : ""}${esc(text)}</p>`;
}
function pdfHTML(book) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(nameText(book))}</title>
    <style>${pdfCSS}</style><main class="${book.early ? "early" : ""}">${book.pages
      .map(
        (page, i) => `<section>
      <header><p class="mast">${label(book)}</p>${i ? `<p class="book-title">${esc(book.title)}</p>` : `<h1>${esc(book.title)}</h1>`}
        ${i ? "" : `<p class="name">${identification}</p>`}</header>
      <h2>${esc(page.title)}</h2>${page.blocks.map(pdfBlock).join("")}
      <footer><span>GRAMMAR WORKBOOK</span><span>${i + 1} / ${book.pages.length}</span></footer>
    </section>`,
      )
      .join("")}</main></html>`;
}

const navy = "17324D";
const ink = "24323F";
const ruleBorder = { color: "62707B", space: 2, size: 4, style: BorderStyle.SINGLE };
const accentBorder = { color: "397873", space: 9, size: 16, style: BorderStyle.SINGLE };
const toned = {
  shading: { fill: "F7F4EC" },
  indent: { left: 190, right: 120 },
  border: { left: accentBorder },
};
function wordParagraph(text, options = {}, run = {}) {
  return new Paragraph({ ...options, children: [new TextRun({ text, ...run })] });
}
function wordLine(early) {
  return wordParagraph("", {
    spacing: { line: early ? 420 : 350, before: 0, after: 0, lineRule: "exact" },
    border: { bottom: ruleBorder, between: ruleBorder },
  });
}
function wordBlock(block, early) {
  const { type, text, number, parts, lines, choices } = block;
  if (type === "heading")
    return [wordParagraph(text, { heading: HeadingLevel.HEADING_3, keepNext: true })];
  if (type === "line") return [wordLine(early)];
  if (type === "example")
    return [
      new Paragraph({
        ...toned,
        shading: { fill: "EEF5F4" },
        children: parts.flatMap(({ t, emphasis, label: role }) => [
          new TextRun({ text: t, bold: emphasis, underline: emphasis ? {} : undefined }),
          ...(role ? [new TextRun({ text: ` (${role})`, bold: true, size: 17 })] : []),
        ]),
      }),
    ];
  if (type === "item")
    return [
      new Paragraph({
        keepLines: true,
        keepNext: Boolean(lines || choices),
        children: [
          new TextRun({ text: `${number}.  `, bold: true, color: navy }),
          new TextRun(text),
        ],
      }),
      ...(choices
        ? choices.map((option, index) =>
            wordParagraph(choiceText(option, index), {
              indent: { left: 300 },
              keepLines: true,
              keepNext: index < choices.length - 1,
              spacing: { before: 0, after: 12 },
            }),
          )
        : []),
      ...Array.from({ length: lines }, () => wordLine(early)),
    ];
  return [
    wordParagraph(
      type === "check" ? `□  ${text}` : text,
      {
        ...(type === "box" ? toned : {}),
        keepNext: type === "sortLabel",
      },
      { bold: type === "sortLabel" },
    ),
  ];
}
function wordDocument(book) {
  return new Document({
    title: nameText(book),
    creator: "The Language Page",
    description: "Editable student grammar practice workbook",
    styles: {
      default: {
        document: {
          run: {
            font: "Arial",
            size: book.early ? 23 : 21,
            color: ink,
            language: { value: "en-US" },
          },
          paragraph: { spacing: { before: 0, after: 61, line: 276 } },
        },
        heading1: {
          run: { font: "Georgia", size: 50, bold: true, color: navy },
          paragraph: { spacing: { before: 25, after: 75 } },
        },
        heading2: {
          run: { font: "Georgia", size: 35, bold: true, color: navy },
          paragraph: { spacing: { before: 80, after: 85 } },
        },
        heading3: {
          run: { font: "Arial", size: 25, bold: true, color: navy },
          paragraph: { spacing: { before: 135, after: 40 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: book.pages.flatMap((page, i) => [
          wordParagraph(
            label(book),
            {
              pageBreakBefore: i > 0,
              keepNext: true,
              border: { top: { color: navy, space: 8, size: 26, style: BorderStyle.SINGLE } },
              spacing: { before: 110, after: 40 },
            },
            { color: navy, size: 17, bold: true },
          ),
          wordParagraph(book.title, { heading: HeadingLevel.HEADING_1, keepNext: true }),
          ...(i ? [] : [wordParagraph(identification, { keepNext: true })]),
          wordParagraph(page.title, { heading: HeadingLevel.HEADING_2, keepNext: true }),
          ...page.blocks.flatMap((block) => wordBlock(block, book.early)),
        ]),
      },
    ],
  });
}

const browser = check ? null : await chromium.launch();
try {
  const page = await browser?.newPage({ viewport: { width: 720, height: 960 } });
  await page?.emulateMedia({ media: "print" });
  for (const grade of GRADES) {
    const file = await readFile(new URL(`content/grammar/program/${grade.file}.json`, lab));
    const lessons = JSON.parse(file).grades[grade.key];
    const folder = new URL(`grade-${grade.id}/`, output);
    if (!check) await mkdir(folder, { recursive: true });
    assert.equal(lessons.length, 8);
    for (const [index, lesson] of lessons.entries()) {
      const stem = `grade-${grade.id}/${lesson.id}`;
      if (check) {
        for (const ext of ["docx", "pdf"]) {
          const path = `${stem}.${ext}`;
          const bytes = await readFile(new URL(path, output));
          assert.ok(bytes.length > 4000, `${path} is truncated`);
          assert.equal(
            bytes.subarray(0, ext === "pdf" ? 5 : 2).toString(),
            ext === "pdf" ? "%PDF-" : "PK",
            path,
          );
          manifest.files[path] = hash(bytes);
        }
      } else {
        const book = workbookOf(grade, lesson, index);
        await page.setContent(pdfHTML(book));
        const overlaps = await page.locator("section").evaluateAll((sections) =>
          sections.flatMap((section, index) => {
            const footer = section.querySelector("footer");
            const last = footer.previousElementSibling;
            return last.getBoundingClientRect().bottom > footer.getBoundingClientRect().top
              ? [index + 1]
              : [];
          }),
        );
        assert.deepEqual(overlaps, [], `${stem} overflowing pages`);
        const pdf = await page.pdf({
          tagged: true,
          printBackground: true,
          preferCSSPageSize: true,
          outline: true,
        });
        const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length;
        assert.equal(pages, book.pages.length, `${stem} PDF page count`);
        const word = await Packer.toBuffer(wordDocument(book));
        for (const [ext, bytes] of [
          ["docx", word],
          ["pdf", pdf],
        ]) {
          const path = `${stem}.${ext}`;
          await writeFile(new URL(path, output), bytes);
          manifest.files[path] = hash(bytes);
        }
      }
    }
    const expected = lessons.flatMap((l) => [`${l.id}.docx`, `${l.id}.pdf`]).sort();
    assert.deepEqual(
      (await readdir(folder)).sort(),
      expected,
      `grade-${grade.id} workbook inventory`,
    );
  }
  if (check)
    assert.deepEqual(
      manifest,
      previous,
      "Rebuild the grammar workbooks to refresh the download shelf.",
    );
  else await writeFile(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
  console.log(
    `Grammar workbooks: ${Object.keys(manifest.files).length} student downloads ${check ? "verified" : "generated"}.`,
  );
} finally {
  await browser?.close();
}
