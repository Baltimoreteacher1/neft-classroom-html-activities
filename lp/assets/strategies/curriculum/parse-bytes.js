// One file's bytes -> parts. Decides the reader from the name AND the first bytes: they must agree.
import { readDocx } from "./docx.js";
import { hashBytes, makeBudget, SourceError } from "./limits.js";
import { readPdf } from "./pdf.js";
import { readPptx } from "./pptx.js";
import { decodeText, separatorOf, tablePart, textParts } from "./text.js";
import { readXlsx } from "./xlsx.js";

const EXT = {
  pptx: "pptx",
  docx: "docx",
  xlsx: "xlsx",
  pdf: "pdf",
  csv: "csv",
  tsv: "csv",
  txt: "text",
  md: "text",
};
const MACRO = /^(pptm|potm|ppsm|ppam|docm|dotm|xlsm|xltm|xlam|xlsb)$/;

/** The kind a file name asks for. Throws for a macro file or a type with no reader. */
export function kindOfName(name) {
  const ext = /\.([a-z0-9]+)\s*$/i.exec(String(name || ""))?.[1].toLowerCase() || "";
  if (MACRO.test(ext)) throw new SourceError("macro");
  if (!Object.hasOwn(EXT, ext)) throw new SourceError("type");
  return { kind: EXT[ext], ext };
}

function checkMagic(u8, kind) {
  const starts = (...b) => b.every((x, i) => u8[i] === x);
  const zip = starts(0x50, 0x4b, 0x03, 0x04);
  const ole = starts(0xd0, 0xcf, 0x11, 0xe0);
  // PDF allows a little before its header; nothing else does.
  const pdf = new TextDecoder("latin1").decode(u8.subarray(0, 1024)).includes("%PDF-");
  if (/^(pptx|docx|xlsx)$/.test(kind)) {
    // Office stores a password-protected file inside the older OLE container.
    if (ole) {
      const marker = [..."EncryptedPackage"].flatMap((c) => [c.charCodeAt(0), 0]);
      const at = (i) => marker.every((x, k) => u8[i + k] === x);
      for (let i = 512; i < u8.length - marker.length; i += 2)
        if (u8[i] === 0x45 && at(i)) throw new SourceError("encrypted");
    }
    if (!zip) throw new SourceError("signature");
  } else if (kind === "pdf") {
    if (!pdf) throw new SourceError("signature");
  } else if (zip || ole || starts(0x25, 0x50, 0x44, 0x46)) throw new SourceError("signature");
}

const count = (parts) => ({
  parts: parts.length,
  tables: parts.reduce((n, p) => n + p.tables.length, 0),
  images: new Set(parts.flatMap((p) => p.images.map((i) => i.id))).size,
  notes: parts.filter((p) => p.notes.length).length,
  skipped: parts.reduce((n, p) => n + p.skipped.reduce((m, s) => m + s.count, 0), 0),
});

/** Put a Source together, or refuse when nothing was read. */
export function finish({ id, name, kind, parts, warnings }) {
  const words = parts.some(
    (p) => p.title || p.text.length || p.tables.some((t) => t.some((r) => r.some(Boolean))),
  );
  // A sheet always has a name, so a workbook needs at least one filled cell.
  const filled = kind === "xlsx" ? parts.some((p) => p.tables.length) : words;
  const counts = count(parts);
  if (!filled && !counts.images) throw new SourceError("empty");
  if (!filled) warnings.add("no-text");
  return { id, name, kind, parts, warnings: [...warnings], counts };
}

/** `pdfjs` is only passed by tests; a page loads the site's copy. */
export async function parseBytes(u8, name, { limits, signal, onProgress, pdfjs } = {}) {
  const budget = makeBudget(limits, { signal, onProgress });
  const { kind, ext } = kindOfName(name);
  if (u8.length > budget.lim.fileBytes) throw new SourceError("size");
  if (!u8.length) throw new SourceError("empty");
  checkMagic(u8, kind);
  const id = `s-${hashBytes(u8)}`;
  const warnings = new Set();
  const warn = (code) => warnings.add(code);
  let parts;
  try {
    if (kind === "pptx") parts = await readPptx(u8, budget, warn);
    else if (kind === "docx") parts = await readDocx(u8, budget, warn);
    else if (kind === "xlsx") parts = await readXlsx(u8, budget, warn);
    else if (kind === "pdf") parts = await readPdf(u8, budget, warn, pdfjs);
    else {
      const text = decodeText(u8);
      parts =
        kind === "csv"
          ? [tablePart(text, ext === "tsv" ? "\t" : separatorOf(text), budget, warn)]
          : textParts(text, budget, warn);
    }
  } catch (err) {
    if (err instanceof SourceError || err?.name === "AbortError") throw err;
    throw new SourceError("corrupt", err?.message); // an unexpected shape is a damaged file, not a crash
  }
  return finish({ id, name, kind, parts, warnings });
}
