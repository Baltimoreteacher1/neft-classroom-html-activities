// Document Studio exporters: Document AST -> plain-text summary, standalone accessible HTML, and a real editable
// Word file (docx 9.7.1, vendored under assets/vendor/docx-9.7.1 and loaded only when a teacher exports). Pure
// apart from `loadDocx`; the AST helpers never touch the DOM. Every string is escaped for its output format.

const LABELS = {
  en: { note: "Note", warn: "Important" },
  es: { note: "Nota", warn: "Importante" },
};
export const DOCX_MODULE_URL = new URL("../../assets/vendor/docx-9.7.1/docx.mjs", import.meta.url)
  .href;

/** Dynamic import of the vendored docx build; the caller passes the module to `buildDocx`. */
export const loadDocx = () => import(DOCX_MODULE_URL);

const itemOf = (i) => (typeof i === "string" ? { text: i } : i);
const safeHref = (h) => (/^https?:\/\//.test(h || "") ? h : null);
const shortUrl = (h) => h.replace(/^https?:\/\//, "").replace(/\/$/, "");
const labelOf = (b, meta) => LABELS[b.lang || meta.lang]?.[b.kind] || LABELS.en[b.kind];

/** Plain text for the clipboard. */
export function astToText(ast) {
  const { meta, blocks } = ast;
  const out = [];
  for (const b of blocks) {
    if (b.type === "heading")
      out.push("", b.level === 1 ? b.text.toUpperCase() : `${b.text.toUpperCase()}`);
    else if (b.type === "para")
      out.push(b.label ? (b.text ? `${b.label}: ${b.text}` : b.label) : b.text);
    else if (b.type === "bullets")
      b.items
        .map(itemOf)
        .forEach((i) => out.push(`- ${i.text}${safeHref(i.href) ? ` (${i.href})` : ""}`));
    else if (b.type === "numbered")
      b.items.forEach((i, n) => out.push(`${n + 1}. ${itemOf(i).text}`));
    else if (b.type === "table")
      out.push("", b.caption, b.header.join(" | "), ...b.rows.map((r) => r.join(" | ")));
    else if (b.type === "callout") out.push(`${labelOf(b, meta)}: ${b.text}`);
    else if (b.type === "field") out.push(`${b.label}: ${b.text || "(blank)"}`);
    else if (b.type === "pagebreak") out.push("", "----", "");
  }
  return `${out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()}\n`;
}

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const attrLang = (b, meta) => (b.lang && b.lang !== meta.lang ? ` lang="${esc(b.lang)}"` : "");
const anchor = (i) => {
  const href = safeHref(i.href);
  return href
    ? `<a href="${esc(href)}">${esc(i.text)}</a> <span class="url">(${esc(shortUrl(href))})</span>`
    : esc(i.text);
};

const CSS = `
@page { margin: 1in; }
* { box-sizing: border-box; }
body { font: 11pt/1.5 Arial, Helvetica, sans-serif; color: #000; background: #fff; max-width: 48rem; margin: 0 auto; padding: 1.5rem 1rem; }
h1 { font-size: 20pt; margin: 0 0 .5rem; }
h2 { font-size: 15pt; margin: 1.6rem 0 .5rem; padding-bottom: .2rem; border-bottom: 2px solid #000; break-after: avoid; }
h3 { font-size: 12.5pt; margin: 1.2rem 0 .4rem; break-after: avoid; }
p { margin: .4rem 0; }
.note { font-style: italic; font-size: 10pt; }
.url { font-size: 9pt; overflow-wrap: anywhere; }
table { border-collapse: collapse; width: 100%; margin: .6rem 0; font-size: 11pt; }
table:has(th:nth-child(6)) { font-size: 10pt; }
caption { text-align: left; font-weight: 700; padding: .3rem 0; break-after: avoid; }
th, td { border: 1px solid #000; padding: .3rem .45rem; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
thead th { background: #d9d9d9; font-weight: 700; }
thead { display: table-header-group; }
tr { break-inside: avoid; page-break-inside: avoid; }
.callout { border: 2px solid #000; background: #f2f2f2; padding: .4rem .7rem; margin: .7rem 0; break-inside: avoid; }
.callout.warn { border-width: 4px; }
.field { margin: .7rem 0; break-inside: avoid; }
.field-label { font-weight: 700; margin-bottom: .1rem; }
.field-hint { font-size: 9.5pt; font-style: italic; margin: 0; }
.field-text { min-height: 2.2em; border-bottom: 1px solid #000; white-space: pre-wrap; margin-top: .2rem; }
.field-text.blank { min-height: 4.4em; }
.pagebreak { break-before: page; page-break-before: always; height: 0; }
footer { margin-top: 2rem; padding-top: .5rem; border-top: 1px solid #000; font-size: 9pt; }
a { color: #000; text-decoration: underline; }
@media print { body { max-width: none; padding: 0; } a { text-decoration: none; } }
`;

function htmlBlock(b, meta, shift) {
  const lg = attrLang(b, meta);
  switch (b.type) {
    case "heading": {
      const n = Math.min(6, b.level + shift);
      return `<h${n}${lg}>${esc(b.text)}</h${n}>`;
    }
    case "para": {
      const lead = b.label ? `<strong>${esc(b.label)}${b.text ? ": " : ""}</strong>` : "";
      const body = b.href ? anchor({ text: b.text, href: b.href }) : esc(b.text);
      return `<p${lg}${b.note ? ' class="note"' : ""}>${lead}${body}</p>`;
    }
    case "bullets":
      return `<ul${lg}>${b.items.map((i) => `<li>${anchor(itemOf(i))}</li>`).join("")}</ul>`;
    case "numbered":
      return `<ol${lg}>${b.items.map((i) => `<li>${anchor(itemOf(i))}</li>`).join("")}</ol>`;
    case "table":
      return `<table${lg}><caption>${esc(b.caption)}</caption><thead><tr>${b.header.map((t) => `<th scope="col">${esc(t)}</th>`).join("")}</tr></thead><tbody>${b.rows
        .map(
          (r) =>
            `<tr>${r.map((c, i) => (i === 0 && String(c).trim() ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join("")}</tr>`,
        )
        .join("")}</tbody></table>`;
    case "callout":
      return `<div class="callout ${b.kind === "warn" ? "warn" : "note"}" role="note"${lg}><p><strong>${esc(labelOf(b, meta))}: </strong>${esc(b.text)}</p></div>`;
    case "field":
      return `<div class="field"${lg}><p class="field-label">${esc(b.label)}</p>${b.hint ? `<p class="field-hint">${esc(b.hint)}</p>` : ""}<p class="field-text${b.text ? "" : " blank"}">${esc(b.text)}</p></div>`;
    case "pagebreak":
      return '<div class="pagebreak" aria-hidden="true"></div>';
    default:
      return "";
  }
}

/** A standalone, self-contained, accessible web page: lang, landmarks, captioned tables, print rules. */
export function astToHtml(ast) {
  const { meta, blocks } = ast;
  const firstH2 = blocks.findIndex((b) => b.type === "heading" && b.level === 2);
  const head = blocks.slice(0, firstH2 < 0 ? blocks.length : firstH2);
  let shift = 0;
  const main = blocks.slice(head.length).map((b) => {
    if (b.type === "pagebreak") shift = 1;
    return htmlBlock(b, meta, shift);
  });
  return `<!doctype html>
<html lang="${esc(meta.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(meta.title)}</title>
<style>${CSS}</style>
</head>
<body>
<header>${head.map((b) => htmlBlock(b, meta, 0)).join("\n")}</header>
<main>
${main.join("\n")}
</main>
<footer><p>${esc(meta.confidential)}</p></footer>
</body>
</html>
`;
}

// ---- Word ------------------------------------------------------------------------------------------------------

const PAGE_TWIPS = 9360; // 8.5in minus two 1in margins
const BLACK = "000000";
const line = (size = 6) => ({ style: "single", size, color: BLACK, space: 1 });

function columnWidths(header, rows) {
  const weight = header.map((h, i) =>
    Math.min(
      40,
      Math.max(
        Math.ceil(
          Math.min(
            22,
            Math.max(...[h, ...rows.map((r) => String(r[i] ?? ""))].flatMap((t) => t.split(/\s+/).map((w) => w.length))),
          ) * 1.45,
        ) + 2,
        7,
        h.length,
        ...rows.map((r) => String(r[i] ?? "").length),
      ),
    ),
  );
  const sum = weight.reduce((a, b) => a + b, 0);
  const w = weight.map((x) => Math.floor((PAGE_TWIPS * x) / sum));
  w[w.length - 1] += PAGE_TWIPS - w.reduce((a, b) => a + b, 0);
  return w;
}

/** AST -> Uint8Array holding a .docx. `lib` is the docx module (browser: loadDocx(); tests: the vendored file). */
export async function buildDocx(ast, lib) {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    WidthType,
    BorderStyle,
    HeadingLevel,
    AlignmentType,
    ExternalHyperlink,
    Footer,
    PageNumber,
    LevelFormat,
    PageBreak,
    ShadingType,
    TableLayoutType,
  } = lib;
  const { meta, blocks } = ast;
  const tag = (lang) => (lang === "es" ? "es-ES" : "en-US");
  const run = (text, o = {}, lang) =>
    new TextRun({
      text: String(text ?? ""),
      font: "Arial",
      ...o,
      ...(lang && lang !== meta.lang ? { language: { value: tag(lang) } } : {}),
    });
  const para = (children, o = {}) => new Paragraph({ spacing: { after: 100 }, ...o, children });
  let numberedList = 0;

  const linked = (i, lang, size) => {
    const href = safeHref(i.href);
    if (!href) return [run(i.text, { size }, lang)];
    return [
      new ExternalHyperlink({
        link: href,
        children: [run(i.text, { style: "Hyperlink", size }, lang)],
      }),
      run(` (${shortUrl(href)})`, { size: 17 }, lang),
    ];
  };
  const box = (kind) => {
    const b = { style: BorderStyle.SINGLE, size: kind === "warn" ? 18 : 8, color: BLACK, space: 4 };
    return { top: b, bottom: b, left: b, right: b };
  };

  const tableNode = (b) => {
    const w = b.widths || columnWidths(b.header, b.rows);
    const size = b.header.length >= 7 ? 18 : b.header.length >= 5 ? 20 : 22;
    const edge = { style: BorderStyle.SINGLE, size: 4, color: BLACK };
    const cell = (text, i, head) =>
      new TableCell({
        width: { size: w[i], type: WidthType.DXA },
        margins: { top: 50, bottom: 50, left: 80, right: 80 },
        ...(head ? { shading: { type: ShadingType.CLEAR, fill: "D9D9D9", color: "auto" } } : {}),
        children: [
          para(
            [run(text, { size, bold: head || (i === 0 && Boolean(String(text).trim())) }, b.lang)],
            { spacing: { after: 0 } },
          ),
        ],
      });
    return [
      para([run(b.caption, { bold: true, size: 20 }, b.lang)], {
        style: "Caption",
        keepNext: true,
        spacing: { before: 160, after: 60 },
      }),
      new Table({
        width: { size: PAGE_TWIPS, type: WidthType.DXA },
        columnWidths: w,
        layout: TableLayoutType.FIXED,
        borders: {
          top: edge,
          bottom: edge,
          left: edge,
          right: edge,
          insideHorizontal: edge,
          insideVertical: edge,
        },
        rows: [
          new TableRow({
            tableHeader: true,
            cantSplit: true,
            children: b.header.map((t, i) => cell(t, i, true)),
          }),
          ...b.rows.map(
            (r) =>
              new TableRow({
                cantSplit: true,
                children: b.header.map((_, i) => cell(r[i] ?? "", i, false)),
              }),
          ),
        ],
      }),
      para([], { spacing: { after: 60 } }),
    ];
  };

  const convert = (b) => {
    switch (b.type) {
      case "heading":
        return [
          new Paragraph({
            heading: [
              HeadingLevel.HEADING_1,
              HeadingLevel.HEADING_1,
              HeadingLevel.HEADING_2,
              HeadingLevel.HEADING_3,
            ][Math.min(b.level, 3)],
            children: [run(b.text, {}, b.lang)],
          }),
        ];
      case "para":
        return [
          para(
            [
              ...(b.label ? [run(`${b.label}${b.text ? ": " : ""}`, { bold: true }, b.lang)] : []),
              ...(b.href
                ? linked({ text: b.text, href: b.href }, b.lang)
                : b.text
                  ? [run(b.text, b.note ? { italics: true, size: 19 } : {}, b.lang)]
                  : []),
            ],
            b.note ? { style: "Note" } : {},
          ),
        ];
      case "bullets":
        return b.items.map((i) =>
          para(linked(itemOf(i), b.lang), { numbering: { reference: "bullets", level: 0 } }),
        );
      case "numbered": {
        const instance = ++numberedList;
        return b.items.map((i) =>
          para(linked(itemOf(i), b.lang), {
            numbering: { reference: "numbers", level: 0, instance },
          }),
        );
      }
      case "table":
        return tableNode(b);
      case "callout":
        return [
          para([run(`${labelOf(b, meta)}: `, { bold: true }, b.lang), run(b.text, {}, b.lang)], {
            border: box(b.kind),
            shading: { type: ShadingType.CLEAR, fill: "F2F2F2", color: "auto" },
            spacing: { before: 120, after: 160 },
            indent: { left: 120, right: 120 },
            keepLines: true,
            keepNext: true,
          }),
        ];
      case "field": {
        const lines = b.text ? [b.text] : ["", ""];
        return [
          para([run(b.label, { bold: true }, b.lang)], {
            keepNext: true,
            spacing: { before: 140, after: 20 },
          }),
          ...(b.hint
            ? [
                para([run(b.hint, { italics: true, size: 18 }, b.lang)], {
                  keepNext: true,
                  spacing: { after: 20 },
                }),
              ]
            : []),
          ...lines.map((t) =>
            para([run(t, {}, b.lang)], {
              border: { bottom: line(4) },
              spacing: { before: 40, after: 100 },
              keepLines: true,
            }),
          ),
        ];
      }
      case "pagebreak":
        return [new Paragraph({ children: [new PageBreak()] })];
      default:
        return [];
    }
  };

  const bullet = (format, text) => ({
    level: 0,
    format,
    text,
    alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 540, hanging: 270 } } },
  });
  const heading = (size, before, after, extra = {}) => ({
    run: { font: "Arial", size, bold: true, color: BLACK },
    paragraph: { spacing: { before, after }, keepNext: true, keepLines: true, ...extra },
  });
  const doc = new Document({
    title: meta.title,
    creator: "The Language Page, WIDA Data Studio",
    description: meta.planning,
    styles: {
      default: {
        document: {
          run: { font: "Arial", size: 22, language: { value: tag(meta.lang) } },
          paragraph: { spacing: { line: 276, after: 100 } },
        },
        heading1: heading(36, 0, 160),
        heading2: heading(28, 320, 120, { border: { bottom: line(8) } }),
        heading3: heading(24, 240, 80),
        hyperlink: { run: { underline: { type: "single" } } },
      },
      paragraphStyles: [
        {
          id: "Caption",
          name: "Caption",
          basedOn: "Normal",
          next: "Normal",
          run: { bold: true, size: 20 },
          paragraph: { keepNext: true },
        },
        { id: "Note", name: "Note", basedOn: "Normal", run: { italics: true, size: 19 } },
      ],
    },
    numbering: {
      config: [
        { reference: "bullets", levels: [bullet(LevelFormat.BULLET, "•")] },
        { reference: "numbers", levels: [bullet(LevelFormat.DECIMAL, "%1.")] },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440, footer: 720 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 20 },
                children: [run(meta.confidential, { size: 16 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  run(`${meta.page} `, { size: 16 }),
                  new TextRun({ font: "Arial", size: 16, children: [PageNumber.CURRENT] }),
                  run(` ${meta.of} `, { size: 16 }),
                  new TextRun({ font: "Arial", size: 16, children: [PageNumber.TOTAL_PAGES] }),
                ],
              }),
            ],
          }),
        },
        children: blocks.flatMap(convert),
      },
    ],
  });
  return Packer.pack(doc, "uint8array");
}

/** Load the vendored library and build the Word file (browser path). */
export async function exportDocx(ast) {
  return buildDocx(ast, await loadDocx());
}
