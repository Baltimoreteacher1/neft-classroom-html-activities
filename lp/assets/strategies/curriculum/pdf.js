// Digital PDF, page by page, through the site's own copy of PDF.js (which does its parsing in its own worker).
// Scripts in a PDF are not run: only the text layer is read. A PDF with no text layer is a scan and is refused.
import { clean, makePart, skipCounter, SourceError } from "./limits.js";

const VENDOR = "/assets/vendor/pdfjs-3.11.174";
let ready = null;
function loadPdfJs() {
  ready ||= new Promise((resolve, reject) => {
    const use = () => {
      const lib = globalThis.pdfjsLib;
      if (!lib) return reject(new SourceError("corrupt", "PDF reader missing"));
      lib.GlobalWorkerOptions.workerSrc = `${VENDOR}.worker.min.js`;
      resolve(lib);
    };
    if (globalThis.pdfjsLib) return use();
    const el = document.createElement("script");
    el.src = `${VENDOR}.min.js`;
    el.onload = use;
    el.onerror = () => {
      ready = null;
      reject(new Error("The PDF reader could not load."));
    };
    document.head.append(el);
  });
  return ready;
}

/** Text items as lines: items on one baseline join left to right; a wide gap becomes a column break. */
export function linesOf(items, budget) {
  const rows = [];
  for (const [i, it] of items.entries()) {
    if (i % 500 === 499) budget?.tick(); // a page of scattered single letters compares every row
    if (!it.str?.trim()) continue;
    const [, , , d, x, y] = it.transform;
    const h = Math.abs(d) || it.height || 10;
    const row = rows.find((r) => Math.abs(r.y - y) < Math.min(r.h, h) * 0.5);
    const cell = { x, end: x + (it.width || 0), str: it.str };
    if (row) row.cells.push(cell);
    else rows.push({ y, h, cells: [cell] });
  }
  rows.sort((a, b) => b.y - a.y);
  return rows.map((r) => {
    r.cells.sort((a, b) => a.x - b.x);
    let text = "";
    let end = null;
    const cols = [];
    for (const c of r.cells) {
      const gap = end == null ? 0 : c.x - end;
      if (gap > r.h * 1.8) {
        cols.push(clean(text));
        text = "";
      } else if (gap > r.h * 0.15) text += " ";
      text += c.str;
      end = Math.max(end ?? 0, c.end);
    }
    cols.push(clean(text));
    return { h: r.h, cols: cols.filter(Boolean) };
  });
}

/** Runs of two or more lines with the same number (2+) of columns are read as a table. */
function splitTables(lines) {
  const text = [];
  const tables = [];
  for (let i = 0; i < lines.length; ) {
    const n = lines[i].cols.length;
    let j = i;
    while (n > 1 && j < lines.length && lines[j].cols.length === n) j++;
    if (j - i >= 2) {
      tables.push(lines.slice(i, j).map((l) => l.cols));
      i = j;
    } else {
      text.push(lines[i].cols.join(" "));
      i++;
    }
  }
  return { text, tables };
}

export async function readPdf(u8, budget, warn, pdfjs) {
  const lib = pdfjs || (await loadPdfJs());
  const task = lib.getDocument({
    data: u8,
    isEvalSupported: false,
    enableXfa: false,
    disableFontFace: true,
    useSystemFonts: false,
    stopAtErrors: false,
    maxImageSize: 16_000_000, // larger pictures are not decoded
    verbosity: 0,
  });
  let timer;
  const late = new Promise((_, reject) => {
    const check = () => {
      try {
        budget.tick();
        timer = setTimeout(check, 250);
      } catch (err) {
        reject(err);
      }
    };
    check();
  });
  const read = async () => {
    const doc = await task.promise;
    if (doc.numPages > budget.lim.pages) throw new SourceError("too-many", "pages");
    const parts = [];
    let blank = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      budget.progress(n - 1, doc.numPages);
      const page = await doc.getPage(n);
      const lines = linesOf((await page.getTextContent()).items, budget);
      const part = makePart(n, { en: `Page ${n}`, es: `Página ${n}` }, splitTables(lines));
      const skip = skipCounter();
      const ops = (await page.getOperatorList()).fnArray;
      const { paintImageXObject, paintInlineImageXObject, paintImageMaskXObject } = lib.OPS;
      skip.add(
        "image",
        ops.filter((f) =>
          [paintImageXObject, paintInlineImageXObject, paintImageMaskXObject].includes(f),
        ).length,
      );
      part.skipped = skip.list();
      // The first line is the title only when it is set larger than the page's usual text.
      const sizes = lines.map((l) => l.h).sort((a, b) => a - b);
      const usual = sizes[Math.floor((sizes.length - 1) / 2)];
      if (lines.length > 1 && lines[0].cols.length === 1 && lines[0].h > usual * 1.15)
        part.title = part.text.shift() || "";
      if (!lines.length) blank++;
      parts.push(part);
      page.cleanup();
    }
    if (blank === parts.length)
      throw new SourceError(parts.some((p) => p.skipped.length) ? "scanned" : "empty");
    if (blank) warn("pages-without-text");
    return parts;
  };
  try {
    return await Promise.race([read(), late]);
  } catch (err) {
    if (err instanceof SourceError || err?.name === "AbortError") throw err;
    if (err?.name === "PasswordException") throw new SourceError("encrypted");
    throw new SourceError("corrupt", err?.message);
  } finally {
    clearTimeout(timer);
    task.destroy().catch?.(() => {});
  }
}
