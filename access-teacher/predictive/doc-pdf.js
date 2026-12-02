// Document Studio PDF: Document AST -> a real PDF file made on the teacher's device with the site's own vendored
// pdfmake 0.2.20 (assets/vendor/pdfmake-0.2.20, loaded only when a teacher exports). Nothing is sent anywhere.
// What the file has: selectable text, the document language and title, repeating table header rows, no orphan
// headings, Letter pages with 1 inch margins, 11 pt body text and a confidentiality and page-number footer.
// What it does not have: PDF tags. pdfmake 0.2 does not write a structure tree, so screen readers get text in reading
// order but no headings or table roles. For a tagged PDF the Studio offers the browser's print view; the Word file
// keeps real headings and table headers.

const VENDOR = new URL("../../assets/vendor/pdfmake-0.2.20/", import.meta.url).href;

const BLACK = "#000000";
const PAGE_WIDTH = 468; // Letter minus two 1 inch margins, in points
const itemOf = (i) => (typeof i === "string" ? { text: i } : i);
const safeHref = (h) => (/^https?:\/\//.test(h || "") ? h : null);
const shortUrl = (h) => h.replace(/^https?:\/\//, "").replace(/\/$/, "");
// Control and zero-width characters have no glyph; everything else Roboto covers (Latin, punctuation, ¿ ¡ « » ± ≥).
const NO_GLYPH = (c) =>
  (c < 32 && c !== 9 && c !== 10 && c !== 13) ||
  (c >= 0x200b && c <= 0x200f) ||
  c === 0x2028 ||
  c === 0x2029 ||
  c === 0xfeff;
const clean = (s) =>
  [...String(s ?? "")].filter((ch) => !NO_GLYPH(ch.codePointAt(0))).join("");
const LABELS = {
  en: { note: "Note", warn: "Important" },
  es: { note: "Nota", warn: "Importante" },
};

const link = (text, href) => ({ text: clean(text), link: href, decoration: "underline", color: BLACK });
const linked = (i) => {
  const href = safeHref(i.href);
  return href
    ? { text: [link(i.text, href), { text: ` (${shortUrl(href)})`, fontSize: 9 }] }
    : { text: clean(i.text) };
};

const SHORT_TABLE = 14; // rows
const CELL_PAD = 3; // points, each side; widths below leave room for it and for the 0.5 pt rules
/**
 * Column widths in points that fit inside the margins. Each column gets room for its longest word (an estimate of
 * 0.58 em per character, a little over Roboto's bold average) and shares what is left by text length.
 */
function columnWidths(header, rows, size) {
  const n = header.length;
  const avail = PAGE_WIDTH - n * CELL_PAD * 2 - (n + 1) * 0.5;
  const cols = header.map((h, i) => {
    const cells = [h, ...rows.map((r) => String(r[i] ?? ""))];
    const longest = Math.max(...cells.flatMap((t) => t.split(/\s+/).map((w) => w.length)));
    return {
      min: Math.ceil(longest * size * 0.58),
      weight: Math.max(1, Math.min(40, ...[Math.max(...cells.map((t) => t.length))])),
    };
  });
  const minSum = cols.reduce((a, c) => a + c.min, 0);
  const scale = minSum > avail ? avail / minSum : 1;
  const extra = Math.max(0, avail - minSum);
  const weights = cols.reduce((a, c) => a + c.weight, 0);
  return cols.map((c) => Math.floor(c.min * scale + (extra * c.weight) / weights));
}

const boxLayout = (width) => ({
  hLineWidth: () => width,
  vLineWidth: () => width,
  hLineColor: () => BLACK,
  vLineColor: () => BLACK,
});
const gridLayout = {
  ...boxLayout(0.5),
  paddingLeft: () => CELL_PAD,
  paddingRight: () => CELL_PAD,
  paddingTop: () => 3,
  paddingBottom: () => 3,
};
const ruleLayout = {
  hLineWidth: (i, node) => (i === node.table.body.length ? 0.5 : 0),
  vLineWidth: () => 0,
  hLineColor: () => BLACK,
  paddingLeft: () => 0,
  paddingRight: () => 0,
  paddingTop: () => 2,
  paddingBottom: () => 2,
};

function blockNodes(b, meta) {
  const label = (LABELS[b.lang || meta.lang] || LABELS.en)[b.kind];
  switch (b.type) {
    case "heading": {
      const size = b.level <= 1 ? 18 : b.level === 2 ? 14 : 12.5;
      return [
        {
          text: clean(b.text),
          bold: true,
          fontSize: size,
          headlineLevel: 1,
          margin: [0, b.level <= 1 ? 0 : 14, 0, b.level <= 1 ? 6 : 4],
        },
      ];
    }
    case "para": {
      const lead = b.label ? [{ text: clean(`${b.label}${b.text ? ": " : ""}`), bold: true }] : [];
      const body = b.href
        ? [link(b.text, safeHref(b.href) || "")]
        : b.text
          ? [{ text: clean(b.text) }]
          : [];
      return [
        { text: [...lead, ...body], italics: Boolean(b.note), margin: [0, 2, 0, 4] },
      ];
    }
    case "bullets":
      return [{ ul: b.items.map((i) => linked(itemOf(i))), margin: [0, 2, 0, 6] }];
    case "numbered":
      return [{ ol: b.items.map((i) => linked(itemOf(i))), margin: [0, 2, 0, 6] }];
    case "table": {
      const size = b.header.length >= 7 ? 9 : b.header.length >= 5 ? 10 : 11;
      const cell = (t, i, head) => ({
        text: clean(t),
        fontSize: size,
        bold: head || (i === 0 && Boolean(String(t).trim())),
        ...(head ? { fillColor: "#d9d9d9" } : {}),
      });
      const caption = { text: clean(b.caption), bold: true, headlineLevel: 2, margin: [0, 8, 0, 3] };
      const grid = {
        table: {
          headerRows: 1,
          keepWithHeaderRows: 1,
          dontBreakRows: true,
          widths: columnWidths(b.header, b.rows, size),
          body: [
            b.header.map((t, i) => cell(t, i, true)),
            ...b.rows.map((r) => b.header.map((_, i) => cell(r[i] ?? "", i, false))),
          ],
        },
        layout: gridLayout,
        margin: [0, 0, 0, 8],
      };
      // A short table moves to the next page with its caption; a long one may split, and its caption is kept with
      // the first rows by pageBreakBefore.
      return b.rows.length <= SHORT_TABLE
        ? [{ unbreakable: true, stack: [caption, grid] }]
        : [caption, grid];
    }
    case "callout":
      return [
        {
          unbreakable: true,
          margin: [0, 6, 0, 8],
          table: {
            widths: ["*"],
            body: [
              [
                {
                  text: [{ text: `${label}: `, bold: true }, { text: clean(b.text) }],
                  fillColor: "#f2f2f2",
                  margin: [4, 3, 4, 3],
                },
              ],
            ],
          },
          layout: boxLayout(b.kind === "warn" ? 2 : 1),
        },
      ];
    case "field": {
      const rows = b.text ? [[{ text: clean(b.text) }]] : [[{ text: " " }], [{ text: " " }]];
      return [
        {
          unbreakable: true,
          margin: [0, 6, 0, 6],
          stack: [
            { text: clean(b.label), bold: true },
            ...(b.hint ? [{ text: clean(b.hint), italics: true, fontSize: 10 }] : []),
            { table: { widths: ["*"], body: rows }, layout: ruleLayout, margin: [0, 3, 0, 0] },
          ],
        },
      ];
    }
    case "pagebreak":
      return [{ text: "", pageBreak: "before" }];
    default:
      return [];
  }
}

/**
 * A heading is kept on the same page as the block after it by putting the two in one unbreakable stack. A table is not
 * wrapped (it can be longer than a page): its caption carries headlineLevel 2 and pageBreakBefore keeps it with the
 * first rows.
 */
function keepHeadingsWithContent(nodes) {
  const out = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const next = nodes[i + 1];
    if (node.headlineLevel === 1 && next && next.headlineLevel !== 2 && next.pageBreak !== "before") {
      out.push({ unbreakable: true, stack: [node, next] });
      i++;
    } else out.push(node);
  }
  return out;
}

/** AST -> pdfmake document definition. Pure. */
export function astToPdfDefinition(ast) {
  const { meta, blocks } = ast;
  return {
    info: {
      title: clean(meta.title),
      author: "The Language Page, WIDA Data Studio",
      subject: clean(meta.planning),
      creator: "The Language Page, WIDA Data Studio",
    },
    language: meta.lang,
    displayTitle: true,
    pageSize: "LETTER",
    pageMargins: [72, 72, 72, 72],
    defaultStyle: { font: "Roboto", fontSize: 11, lineHeight: 1.25, color: BLACK },
    footer: (page, pages) => ({
      margin: [72, 10, 72, 0],
      stack: [
        { text: clean(meta.confidential), fontSize: 8.5, alignment: "center" },
        { text: `${meta.page} ${page} ${meta.of} ${pages}`, fontSize: 8.5, alignment: "center" },
      ],
    }),
    // A heading or table caption never ends a page: when only headings are left on it, start the next page.
    pageBreakBefore: (node, following) =>
      Boolean(node.headlineLevel) && following.every((n) => n.headlineLevel),
    content: keepHeadingsWithContent(blocks.flatMap((b) => blockNodes(b, meta))),
  };
}

/** AST -> Promise<Uint8Array> holding a .pdf. `pdfMake` is the vendored library with its fonts loaded. */
export function buildPdf(ast, pdfMake) {
  return new Promise((resolve, reject) => {
    try {
      pdfMake.createPdf(astToPdfDefinition(ast)).getBuffer((buf) => resolve(buf));
    } catch (err) {
      reject(err);
    }
  });
}

let pdfMakeReady = null;
const loadScript = (src) =>
  new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.onload = resolve;
    el.onerror = () =>
      reject(new Error("The PDF maker could not load. Use Print and choose Save as PDF instead."));
    document.head.append(el);
  });
/** The site's self-hosted pdfmake and its fonts (assets/vendor), loaded on the first PDF export only. */
export function loadPdfMake() {
  pdfMakeReady ||= (async () => {
    if (!globalThis.pdfMake?.createPdf) await loadScript(`${VENDOR}pdfmake.min.js`);
    await loadScript(`${VENDOR}vfs_fonts.js`); // registers the Roboto files on pdfMake when it runs
    return globalThis.pdfMake;
  })().catch((err) => {
    pdfMakeReady = null;
    throw err;
  });
  return pdfMakeReady;
}

/** Load the vendored library and build the PDF (browser path). */
export async function exportPdf(ast) {
  return buildPdf(ast, await loadPdfMake());
}
