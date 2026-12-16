// Renders one family kit (a list of bilingual blocks) to an editable Word file and to print-ready HTML (for PDF).
// Block types: masthead, h, p, bullets, checks, cards, callout, lines, letter, pagebreak.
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

const NAVY = "17324D";
const TEAL = "0B6E6A";
const TEAL_TINT = "E6F4F3";
const AMBER_TINT = "FDF5E2";
const LINE = "D6CFC0";
const INK = "22303C";
const MUTED = "4F5B66";
const WHITE = "FFFFFF";

const none = {
  top: { style: BorderStyle.NONE, size: 0, color: WHITE },
  bottom: { style: BorderStyle.NONE, size: 0, color: WHITE },
  left: { style: BorderStyle.NONE, size: 0, color: WHITE },
  right: { style: BorderStyle.NONE, size: 0, color: WHITE },
};
const box = (color = LINE, size = 4, left = size) => ({
  top: { style: BorderStyle.SINGLE, size, color },
  bottom: { style: BorderStyle.SINGLE, size, color },
  right: { style: BorderStyle.SINGLE, size, color },
  left: { style: BorderStyle.SINGLE, size: left, color },
});
const margins = (t = 100, b = 100, l = 150, r = 150) => ({ top: t, bottom: b, left: l, right: r });
const run = (text, o = {}) => new TextRun({ text, font: "Calibri", color: INK, size: 19, ...o });
const gap = (n = 100, keepNext = false) =>
  new Paragraph({ spacing: { before: n, after: 0 }, keepNext, children: [] });
const full = { size: 100, type: WidthType.PERCENTAGE };

function cell(children, fill, m = margins()) {
  return new TableCell({
    shading: fill ? { type: ShadingType.CLEAR, color: "auto", fill } : undefined,
    margins: m,
    children,
  });
}
const oneCell = (children, { fill, borders, cantSplit = true } = {}) =>
  new Table({
    width: full,
    borders: borders ?? none,
    rows: [new TableRow({ cantSplit, children: [cell(children, fill)] })],
  });

const para = (en, es, { size = 19, after = 50, indent } = {}) => [
  new Paragraph({ spacing: { before: 0, after }, indent, children: [run(en, { size })] }),
  ...(es
    ? [
        new Paragraph({
          spacing: { before: 0, after: after + 20 },
          indent,
          children: [run(es, { size: size - 2, color: MUTED })],
        }),
      ]
    : []),
];
const multi = (text, lang, size = 19) =>
  String(text)
    .split("\n")
    .map(
      (line) =>
        new Paragraph({
          spacing: { before: 0, after: line ? 50 : 20 },
          children: [run(line, { size, color: lang === "es" ? MUTED : INK })],
        }),
    );

function docxBlock(b) {
  switch (b.t) {
    case "masthead":
      return [
        oneCell(
          [
            new Paragraph({
              spacing: { after: 40 },
              children: [run(b.kicker.toUpperCase(), { bold: true, color: "9CE0DD", size: 17 })],
            }),
            new Paragraph({
              spacing: { after: 50 },
              children: [run(b.title, { bold: true, color: WHITE, size: 34 })],
            }),
            new Paragraph({
              spacing: { after: 40 },
              children: [run(b.titleEs, { bold: true, color: "D4E8E7", size: 24 })],
            }),
            new Paragraph({ children: [run(b.sub, { color: "E9F3F5", size: 18 })] }),
          ],
          { fill: NAVY },
        ),
        gap(140),
      ];
    case "h":
      return [
        gap(120),
        oneCell(
          [
            new Paragraph({
              keepNext: true,
              children: [
                run(b.en.toUpperCase(), { bold: true, color: WHITE, size: 20 }),
                run(`   ·   ${b.es}`, { color: "D4E8E7", size: 18 }),
              ],
            }),
          ],
          { fill: NAVY },
        ),
        gap(70, true),
      ];
    case "p":
      return [...para(b.en, b.es), gap(40)];
    case "bullets":
    case "checks": {
      const mark = b.t === "checks" ? "☐  " : "•  ";
      return b.items.flatMap((i) => [
        new Paragraph({
          spacing: { before: 30, after: 10 },
          indent: { left: 260, hanging: 260 },
          children: [
            run(mark, { bold: true, color: TEAL, size: 21 }),
            ...(i.lead ? [run(`${i.lead}  `, { bold: true, color: NAVY })] : []),
            run(i.en),
          ],
        }),
        new Paragraph({
          spacing: { before: 0, after: 50 },
          indent: { left: 260 },
          children: [run(i.es, { color: MUTED, size: 17 })],
        }),
      ]);
    }
    case "cards":
      return b.items.flatMap((c) => [
        oneCell(
          [
            ...(c.tag
              ? [
                  new Paragraph({
                    spacing: { after: 20 },
                    children: [run(c.tag.toUpperCase(), { bold: true, color: TEAL, size: 15 })],
                  }),
                ]
              : []),
            new Paragraph({
              spacing: { after: 50 },
              children: [
                run(c.title.en, { bold: true, color: NAVY, size: 22 }),
                ...(c.title.es === c.title.en
                  ? []
                  : [run(`  ·  ${c.title.es}`, { bold: true, color: TEAL, size: 18 })]),
              ],
            }),
            ...para(c.en, c.es),
            ...(c.bullets ?? []).flatMap((x) => [
              new Paragraph({
                spacing: { before: 20, after: 0 },
                indent: { left: 240, hanging: 240 },
                children: [run("•  ", { bold: true, color: TEAL }), run(x.en)],
              }),
              new Paragraph({
                spacing: { after: 40 },
                indent: { left: 240 },
                children: [run(x.es, { color: MUTED, size: 17 })],
              }),
            ]),
          ],
          { fill: WHITE, borders: box(LINE, 4, 18) },
        ),
        gap(80),
      ]);
    case "callout":
      return [
        oneCell(
          [
            new Paragraph({
              spacing: { after: 40 },
              children: [run(b.title.toUpperCase(), { bold: true, color: NAVY, size: 18 })],
            }),
            ...para(b.en, b.es),
          ],
          {
            fill: b.tone === "amber" ? AMBER_TINT : TEAL_TINT,
            borders: box(b.tone === "amber" ? "D99B26" : TEAL, 8),
          },
        ),
        gap(80),
      ];
    case "lines":
      return [
        new Paragraph({
          spacing: { before: 60, after: 10 },
          children: [run(`${b.en} / ${b.es}`, { bold: true, color: NAVY, size: 17 })],
        }),
        ...Array.from(
          { length: b.n ?? 3 },
          () =>
            new Paragraph({
              spacing: { before: 140, after: 0 },
              children: [run("_".repeat(92), { color: LINE, size: 16 })],
            }),
        ),
        gap(60),
      ];
    case "letter":
      return [
        oneCell(
          [
            new Paragraph({
              spacing: { after: 20 },
              children: [run(b.tag.en.toUpperCase(), { bold: true, color: TEAL, size: 15 })],
            }),
            new Paragraph({
              spacing: { after: 70 },
              children: [
                run(b.title.en, { bold: true, color: NAVY, size: 22 }),
                run(`  ·  ${b.title.es}`, { bold: true, color: TEAL, size: 18 }),
              ],
            }),
            ...multi(b.en, "en", 18),
            new Paragraph({
              spacing: { before: 60, after: 40 },
              border: { top: { style: BorderStyle.DASHED, size: 4, color: LINE, space: 4 } },
              children: [],
            }),
            ...multi(b.es, "es", 17),
          ],
          { fill: WHITE, borders: box(LINE, 4, 18) },
        ),
        gap(100),
      ];
    case "pagebreak":
      return [new Paragraph({ children: [new PageBreak()] })];
    default:
      return [];
  }
}

export async function renderDocx(kit) {
  const doc = new Document({
    title: kit.title,
    description: kit.description,
    creator: "The Language Page (thelanguagepage.com)",
    sections: [
      {
        properties: { page: { margin: { top: 720, bottom: 720, left: 780, right: 780 } } },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [run(`The Language Page  ·  ${kit.title}`, { color: MUTED, size: 16 })],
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
                  run(
                    "Free family resource from thelanguagepage.com  ·  Original, private, no login  ·  Not affiliated with WIDA  ·  Page ",
                    { color: MUTED, size: 15 },
                  ),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    color: MUTED,
                    font: "Calibri",
                    size: 15,
                  }),
                ],
              }),
            ],
          }),
        },
        children: kit.blocks.flatMap(docxBlock),
      },
    ],
  });
  return Packer.toBuffer(doc);
}

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const lines = (s) => esc(s).replace(/\n/g, "<br>");

function htmlBlock(b) {
  switch (b.t) {
    case "masthead":
      return `<header class="mast"><div><p class="kick">${esc(b.kicker)}</p><h1>${esc(b.title)}</h1><p class="h1es">${esc(b.titleEs)}</p><p class="sub">${esc(b.sub)}</p></div>${b.badge ? `<div class="badge">${esc(b.badge)}</div>` : ""}</header>`;
    case "h":
      return `<div class="bar">${esc(b.en)} <span>${esc(b.es)}</span></div>`;
    case "p":
      return `<p class="pp">${esc(b.en)}</p><p class="pe">${esc(b.es)}</p>`;
    case "bullets":
    case "checks":
      return `<ul class="list ${b.t}">${b.items
        .map(
          (i) =>
            `<li><span class="mk">${b.t === "checks" ? "" : "•"}</span><div>${i.lead ? `<strong class="lead">${esc(i.lead)}</strong> ` : ""}<div class="en">${esc(i.en)}</div><div class="es">${esc(i.es)}</div></div></li>`,
        )
        .join("")}</ul>`;
    case "cards":
      return `<div class="grid${b.cols === 1 ? " one" : ""}">${b.items
        .map(
          (c) =>
            `<section class="card">${c.tag ? `<p class="tag">${esc(c.tag)}</p>` : ""}<h3>${esc(c.title.en)}${c.title.es === c.title.en ? "" : ` <span>· ${esc(c.title.es)}</span>`}</h3><p class="en">${esc(c.en)}</p><p class="es">${esc(c.es)}</p>${(
              c.bullets ?? []
            )
              .map(
                (x) =>
                  `<div class="bl"><div class="en">• ${esc(x.en)}</div><div class="es">${esc(x.es)}</div></div>`,
              )
              .join("")}</section>`,
        )
        .join("")}</div>`;
    case "callout":
      return `<div class="call ${b.tone === "amber" ? "amber" : "teal"}"><h4>${esc(b.title)}</h4><p class="en">${esc(b.en)}</p><p class="es">${esc(b.es)}</p></div>`;
    case "lines":
      return `<div class="notes"><div class="nl">${esc(b.en)} / ${esc(b.es)}</div>${'<div class="ln"></div>'.repeat(b.n ?? 3)}</div>`;
    case "letter":
      return `<section class="card letter"><p class="tag">${esc(b.tag.en)}</p><h3>${esc(b.title.en)} <span>· ${esc(b.title.es)}</span></h3><p class="en">${lines(b.en)}</p><p class="es">${lines(b.es)}</p></section>`;
    case "pagebreak":
      return "";
    default:
      return "";
  }
}

/** Print footer for the PDF: source line and "Page n of N" on every page. Chromium draws it in the bottom margin. */
export const PDF_FOOTER = `<div style="width:100%;font-size:8px;color:#4f5b66;text-align:center;padding-bottom:0.3in;font-family:-apple-system,Helvetica,Arial,sans-serif">Free, original family resource from thelanguagepage.com · Not affiliated with, endorsed by, or sponsored by WIDA · Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`;

export function renderHtml(kit) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(kit.title)}</title><style>
@page{size:letter;margin:.5in .55in .75in}
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1f2d3a;font-size:10pt;line-height:1.42}
.mast{background:#17324d;color:#fff;padding:15px 18px;border-radius:10px;display:flex;justify-content:space-between;gap:14px;align-items:center;margin-bottom:10px}
.kick{margin:0 0 3px;font-size:7.8pt;letter-spacing:.08em;text-transform:uppercase;color:#9ce0dd;font-weight:700}
.mast h1{margin:0;font-size:19pt;line-height:1.12}
.h1es{margin:2px 0 4px;color:#b7e6e4;font-size:11pt;font-weight:600}
.sub{margin:0;font-size:8.8pt;color:#e4f0f2}
.badge{background:#f2c15b;color:#17324d;font-weight:800;font-size:11pt;padding:8px 14px;border-radius:8px;white-space:nowrap}
.bar{background:#17324d;color:#fff;padding:5px 12px;border-radius:6px;font-size:9pt;font-weight:700;letter-spacing:.03em;margin:12px 0 8px;break-after:avoid;text-transform:uppercase}
.bar span{color:#b7e6e4;font-weight:500;text-transform:none;margin-left:8px}
.pp{margin:0 0 1px}.pe{margin:0 0 8px;color:#4f5b66;font-size:9pt}
.en{color:#1f2d3a}.es{color:#4f5b66;font-size:.9em}
.list{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:5px}
.list li{display:flex;gap:8px;align-items:flex-start;break-inside:avoid}
.mk{color:#0b6e6a;font-weight:800;width:11px;flex-shrink:0}
.checks .mk{border:1.5px solid #0b6e6a;border-radius:2.5px;height:11px;margin-top:2px;background:#fff}
.lead{color:#17324d}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px}.grid.one{display:block}.grid.one>.card{margin-bottom:8px}
.card{border:1px solid #d6cfc0;border-left:4px solid #0b6e6a;border-radius:7px;padding:8px 11px;break-inside:avoid;background:#fff}
.card h3{margin:0 0 3px;font-size:10.4pt;color:#17324d}.card h3 span{color:#0b6e6a;font-size:8.8pt;font-weight:600}
.card p{margin:0 0 3px}.tag{color:#0b6e6a;font-size:7pt!important;font-weight:800;letter-spacing:.07em;text-transform:uppercase}
.bl{margin-top:3px}
.letter{margin-bottom:8px}.letter .es{border-top:1px dashed #c9c1ad;padding-top:5px;margin-top:5px}
.call{border-radius:8px;padding:9px 12px;margin-bottom:8px;break-inside:avoid}.call h4{margin:0 0 4px;font-size:8.6pt;color:#17324d;text-transform:uppercase;letter-spacing:.04em}.call p{margin:0 0 2px}
.teal{background:#e6f4f3;border:1.2px solid #0b6e6a}.amber{background:#fdf5e2;border:1.2px solid #d99b26}
.notes{margin:6px 0 8px;break-inside:avoid}.nl{font-size:8pt;font-weight:700;color:#17324d}.ln{border-bottom:1px solid #c9c1ad;height:19px}
.pb{break-after:page}
</style></head><body>${kit.blocks.map(htmlBlock).join("")}</body></html>`;
}
