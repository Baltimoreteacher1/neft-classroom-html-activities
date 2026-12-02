// A real .pdf file of a downloadable document (model.js), so "Download PDF" saves a file like "Download Word" does,
// instead of only opening the print dialog. toPdfDefinition(doc) is pure (pdfmake document definition, tested in Node);
// pdfBlob(doc) loads the vendored pdfmake on first use (assets/vendor/pdfmake-0.2.20, MIT) and returns the file.
// The vendored Roboto covers Latin, Greek and Cyrillic, so English and Spanish are exact; check-box and bullet glyphs
// that Roboto lacks are written in plain characters, and picture glyphs are dropped.
const INK = "#143361";
const MUTE = "#4a5568";
const RULE = "#555555";
const WIDTH = 515; // Letter at 0.6 in margins

const GLYPHS = [
  [/[☐]/g, "[  ]"],
  [/[☒☑]/g, "[x]"],
  [/○/g, "( )"],
  [/●/g, "(•)"],
];
const text = (s) =>
  GLYPHS.reduce((acc, [re, to]) => acc.replace(re, to), String(s ?? ""))
    .replace(/[\p{Extended_Pictographic}︎️‍]/gu, "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

const lines = (n) =>
  Array.from({ length: n }, () => ({
    canvas: [{ type: "line", x1: 0, y1: 22, x2: WIDTH, y2: 22, lineWidth: 0.7, lineColor: RULE }],
    margin: [0, 0, 0, 2],
    unbreakable: true,
  }));

function table(b) {
  const cols = Math.max(1, ...[b.headers || [], ...b.rows].map((r) => r.length));
  const pad = (r) => Array.from({ length: cols }, (_, i) => text(r[i] ?? ""));
  const body = [
    ...(b.headers
      ? [pad(b.headers).map((c) => ({ text: c, bold: true, fillColor: "#eef3f8" }))]
      : []),
    ...b.rows.map(pad),
  ];
  return [
    ...(b.caption
      ? [{ text: text(b.caption), bold: true, margin: [0, 6, 0, 3], keepWithNext: true }]
      : []),
    {
      table: { headerRows: b.headers ? 1 : 0, widths: Array(cols).fill("*"), body },
      layout: {
        hLineColor: () => "#8a97a8",
        vLineColor: () => "#8a97a8",
        hLineWidth: () => 0.7,
        vLineWidth: () => 0.7,
      },
      margin: [0, 0, 0, 8],
    },
  ];
}

function blocks(list) {
  const out = [];
  for (const b of list) {
    switch (b.t) {
      case "h":
        out.push({
          text: text(b.text),
          fontSize: 14,
          bold: true,
          color: INK,
          margin: [0, 12, 0, 4],
          keepWithNext: true,
        });
        break;
      case "label":
        out.push({ text: text(b.text), bold: true, margin: [0, 8, 0, 3], keepWithNext: true });
        break;
      case "note":
        out.push({ text: text(b.text), italics: true, color: INK, margin: [0, 4, 0, 6] });
        break;
      case "p":
        out.push({
          text: text(b.text),
          bold: Boolean(b.strong),
          italics: Boolean(b.em),
          margin: [0, 0, 0, 5],
        });
        break;
      case "script":
        out.push({ text: text(b.label), bold: true, margin: [0, 8, 0, 3], keepWithNext: true });
        for (const l of b.lines) out.push({ text: text(l), margin: [10, 0, 0, 3] });
        break;
      case "passage":
        if (b.title)
          out.push({ text: text(b.title), bold: true, margin: [0, 8, 0, 3], keepWithNext: true });
        for (const p of b.paras) out.push({ text: text(p), margin: [10, 0, 0, 4] });
        break;
      case "picture":
        if (b.alt)
          out.push({
            text: [
              { text: `[${text(b.altLabel || "Picture")}] `, bold: true },
              { text: text(b.alt), italics: true },
            ],
            margin: [0, 2, 0, 5],
          });
        break;
      case "table":
        out.push(...table(b));
        break;
      case "choices":
        for (const it of b.items)
          out.push({
            text: text(`${it.mark}  ${it.letter}.  ${it.visual ? `${it.visual} ` : ""}${it.text}`),
            margin: [14, 0, 0, 4],
          });
        break;
      case "list":
        for (const it of b.items)
          out.push({ text: text(b.box ? `${b.box}  ${it}` : `•  ${it}`), margin: [14, 0, 0, 4] });
        break;
      case "lines":
        out.push(...lines(b.n));
        break;
      case "help":
        out.push({
          text: text(b.title),
          bold: true,
          color: "#1f766f",
          margin: [0, 10, 0, 1],
          keepWithNext: true,
        });
        out.push({ text: text(b.note), italics: true, color: MUTE, margin: [0, 0, 0, 4] });
        out.push(...blocks(b.blocks));
        break;
      case "link":
        out.push({ text: text(b.label), bold: true, margin: [0, 10, 0, 1], keepWithNext: true });
        out.push({ text: b.url, link: b.url, color: "#0b5bd3", fontSize: 9.5 });
        break;
      case "pagebreak":
        out.push({ text: "", pageBreak: "after" });
        break;
      case "honest":
        out.push({
          text: text(b.text),
          italics: true,
          fontSize: 9,
          color: MUTE,
          margin: [0, 10, 0, 0],
        });
        break;
      default:
        throw new Error(`pdf: unknown block "${b.t}"`);
    }
  }
  return out;
}

/** The pdfmake document definition for a model.js document. */
export function toPdfDefinition(doc) {
  return {
    info: { title: text(doc.title), subject: text(doc.meta || ""), creator: "The Language Page" },
    pageSize: "LETTER",
    pageMargins: [43, 43, 43, 50],
    defaultStyle: { fontSize: 11.5, lineHeight: 1.25, color: "#111111" },
    footer: (page, pages) => ({
      text: `${text(doc.title)}  ·  ${page} / ${pages}`,
      alignment: "center",
      fontSize: 8,
      color: MUTE,
      margin: [43, 14, 43, 0],
    }),
    content: [
      {
        columns: [
          { text: `${text(doc.labels.name)}: ________________________________`, width: "*" },
          { text: `${text(doc.labels.date)}: ______________`, width: "auto" },
        ],
        margin: [0, 0, 0, 12],
      },
      { text: text(doc.title), fontSize: 22, bold: true, color: INK, margin: [0, 0, 0, 2] },
      ...(doc.meta
        ? [{ text: text(doc.meta), fontSize: 10.5, color: MUTE, margin: [0, 0, 0, 8] }]
        : []),
      ...blocks(doc.blocks),
    ],
  };
}

/** The PDF as a Blob. Loads pdfmake on first use. */
export async function pdfBlob(doc) {
  const { loadPdfMake } = await import("../platform/vendor-loader.js");
  const pdfMake = await loadPdfMake();
  return new Promise((resolve, reject) => {
    try {
      pdfMake.createPdf(toPdfDefinition(doc)).getBlob(resolve);
    } catch (err) {
      reject(err);
    }
  });
}
