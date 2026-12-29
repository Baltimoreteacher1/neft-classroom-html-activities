import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildBlocksDocx, DOCX_MIME, slugifyFilename } from "../bcpss-teachers/export-bar.js";

const ROOT = path.resolve(import.meta.dirname, "..");

test("buildBlocksDocx creates a valid OOXML .docx archive with escaped XML and tables", () => {
  const bytes = buildBlocksDocx({
    title: "Unit 1: Energy & Matter <Grade 6>",
    subtitle: "WIDA L3–4 · Student Activity Book",
    blocks: [
      { type: "heading", level: 2, text: "Key Vocabulary" },
      { type: "paragraph", text: 'Compare kinetic & potential energy in "real" systems.' },
      { type: "bullet", text: "Thermal energy moves from warmer to cooler objects." },
      {
        type: "table",
        hasHeader: true,
        rows: [
          ["Term", "Meaning"],
          ["Conduction", "Heat transfer through direct contact"],
        ],
      },
    ],
  });

  assert.equal(
    DOCX_MIME,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  );
  assert.ok(bytes instanceof Uint8Array, "returns Uint8Array");
  assert.ok(bytes.length > 500, "non-trivial docx byte length");
  // ZIP local file header signature PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);

  const raw = new TextDecoder().decode(bytes);
  for (const part of [
    "[Content_Types].xml",
    "_rels/.rels",
    "word/_rels/document.xml.rels",
    "word/styles.xml",
    "docProps/core.xml",
    "word/document.xml",
  ]) {
    assert.ok(raw.includes(part), `archive includes ${part}`);
  }
  assert.ok(raw.includes("Unit 1: Energy &amp; Matter &lt;Grade 6&gt;"), "XML-escapes title");
  assert.ok(raw.includes("kinetic &amp; potential energy"), "XML-escapes paragraph");
  assert.ok(raw.includes("<w:tblHeader/>"), "marks table header row for accessibility");
  assert.ok(raw.includes("Conduction"), "includes table cell content");
});

test("slugifyFilename normalizes titles safely", () => {
  assert.equal(slugifyFilename("Lesson 3: Café & Energy!"), "lesson-3-cafe-energy");
  assert.equal(slugifyFilename("   ", "fallback"), "fallback");
});

test("all BCPSS subpages wire top Print & Download controls", () => {
  const autoPages = [
    "bcpss-teachers/pathways/index.html",
    "bcpss-teachers/small-groups/index.html",
    "bcpss-teachers/speaking-studio/index.html",
    "bcpss-teachers/my-work/index.html",
    "bcpss-teachers/draft-assistant/index.html",
    "bcpss-teachers/insights/index.html",
    "bcpss-teachers/aggregate/index.html",
    "bcpss-teachers/efficacy/index.html",
    "bcpss-teachers/trust/index.html",
    "bcpss-teachers/demo/index.html",
  ];
  for (const rel of autoPages) {
    const html = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.ok(html.includes("/bcpss-teachers/export-bar.css"), `${rel} includes export-bar.css`);
    assert.ok(
      html.includes("/bcpss-teachers/export-bar-auto.js"),
      `${rel} includes export-bar-auto.js`,
    );
  }

  for (const rel of [
    "bcpss-teachers/language-studio/index.html",
    "bcpss-teachers/writing-lab/index.html",
    "bcpss-teachers/studio/index.html",
    "bcpss-teachers/studio/play/index.html",
  ]) {
    const html = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.ok(html.includes("/bcpss-teachers/export-bar.css"), `${rel} includes export-bar.css`);
  }

  // Main unit workspace has top #resourceExportBar
  const mainHtml = fs.readFileSync(path.join(ROOT, "bcpss-teachers/index.html"), "utf8");
  assert.ok(
    mainHtml.includes('id="resourceExportBar"'),
    "bcpss-teachers/index.html has #resourceExportBar",
  );

  // Language Studio wires top card on Home, Activity view, and Lesson view
  const lsHome = fs.readFileSync(
    path.join(ROOT, "bcpss-teachers/language-studio/studio-home.js"),
    "utf8",
  );
  const lsApp = fs.readFileSync(
    path.join(ROOT, "bcpss-teachers/language-studio/studio-app.js"),
    "utf8",
  );
  const lsLessons = fs.readFileSync(
    path.join(ROOT, "bcpss-teachers/language-studio/studio-lessons.js"),
    "utf8",
  );
  assert.ok(lsHome.includes("createExportCard"), "studio-home.js mounts createExportCard");
  assert.ok(lsApp.includes("createExportCard"), "studio-app.js mounts createExportCard");
  // The lesson page is task-first (a37a212862): its Print & Download is a button that opens the export dialog with
  // print, PDF and Word links for each part, not a card above the lesson (Joel, 2026-12-17: "Yes, match live").
  assert.ok(
    lsLessons.includes("openExportDialog(") &&
      ["printUrl", "pdfUrl", "docxUrl"].every((k) => lsLessons.includes(k)),
    "studio-lessons.js offers Print & Download for each lesson part",
  );

  // Writing Lab wires topSaveCard on Overview and every Step
  const wlApp = fs.readFileSync(path.join(ROOT, "bcpss-teachers/writing-lab/wl-app.js"), "utf8");
  assert.ok(wlApp.includes("topSaveCard("), "wl-app.js mounts topSaveCard");
});

test("every Language Studio activity card exposes HTML, PDF and DOCX in teacher and family views", () => {
  const home = fs.readFileSync(
    path.join(ROOT, "bcpss-teachers/language-studio/studio-home.js"),
    "utf8",
  );
  const start = home.indexOf("function activityCard(");
  const end = home.indexOf("// Language Snapshot", start);
  const card = home.slice(start, end);
  assert.ok(start >= 0 && end > start, "activityCard source is present");
  assert.ok(
    !/app\.family\s*\?\s*null\s*:/.test(card),
    "family mode does not hide activity downloads",
  );
  assert.ok(
    card.includes('exportUrl(app.unitId, "html", `activity-${index}`'),
    "card links to HTML / Print",
  );
  assert.ok(card.includes('exportUrl(app.unitId, "pdf", `activity-${index}`'), "card links to PDF");
  assert.ok(
    card.includes('exportUrl(app.unitId, "docx", `activity-${index}`'),
    "card links to DOCX",
  );
});
