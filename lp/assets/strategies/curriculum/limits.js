// Limits, errors and the content hash shared by every reader. Pure: runs in a page, a module worker and node.

const MB = 1024 * 1024;
/** Ceilings for one file. A file over a ceiling is refused with a reason, never cut short without saying so. */
export const LIMITS = {
  fileBytes: 40 * MB,
  textChars: 1_000_000,
  zipEntries: 4000,
  entryBytes: 30 * MB, // one unpacked part
  totalBytes: 160 * MB, // everything unpacked, declared and actual
  xmlNodes: 1_500_000,
  pages: 150,
  slides: 200,
  sheets: 40,
  rows: 5000,
  cells: 100_000,
  cellChars: 4000,
  images: 200,
  imageBytes: 6 * MB,
  imagesTotalBytes: 40 * MB,
  ms: 45_000,
};

export const SOURCE_CODES = [
  "type",
  "size",
  "signature",
  "macro",
  "encrypted",
  "zip-bomb",
  "too-many",
  "xml",
  "timeout",
  "scanned",
  "empty",
  "corrupt",
];

/** A refusal with a stable code. The page shows SOURCE_ERRORS[code]; `message` is for the console only. */
export class SourceError extends Error {
  constructor(code, detail = "") {
    super(detail ? `${code}: ${detail}` : code);
    this.name = "SourceError";
    this.code = SOURCE_CODES.includes(code) ? code : "corrupt";
  }
}

/** A deadline every reader checks while it loops, so a slow file stops even without a worker to terminate. */
export function makeBudget(limits = {}, { signal, onProgress } = {}) {
  const lim = { ...LIMITS, ...limits };
  const end = Date.now() + lim.ms;
  return {
    lim,
    tick() {
      if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
      if (Date.now() > end) throw new SourceError("timeout");
    },
    progress(done, total) {
      onProgress?.({ done, total });
    },
  };
}

/** Short content id (cyrb53, 53 bits). It names a file for comparing versions; it is not a security check. */
export function hashBytes(bytes) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < bytes.length; i++) {
    a = Math.imul(a ^ bytes[i], 2654435761);
    b = Math.imul(b ^ bytes[i], 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, "0");
}
export const hashText = (s) => hashBytes(new TextEncoder().encode(String(s ?? "")));

// Control characters, zero-width characters and direction overrides can hide or reorder text on screen.
const HIDDEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f​‎‏‪-‮⁠-⁩﻿￾￿]/g;
/** One line of plain text. */
export const clean = (s) =>
  String(s ?? "")
    .replace(HIDDEN, "")
    .replace(/\s+/g, " ")
    .trim();
/** Text that may keep its line breaks. */
export const cleanLines = (s) =>
  String(s ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(HIDDEN, "");

/** A part with every field present, so no page has to guard against a missing list. */
export const makePart = (n, label, over = {}) => ({
  n,
  label,
  title: "",
  text: [],
  tables: [],
  notes: [],
  images: [],
  skipped: [],
  ...over,
});

/** Counter for things a reader saw and did not carry over. */
export function skipCounter() {
  const m = new Map();
  return {
    add(kind, n = 1) {
      if (n > 0) m.set(kind, (m.get(kind) || 0) + n);
    },
    list: () => [...m].map(([kind, count]) => ({ kind, count })),
  };
}
