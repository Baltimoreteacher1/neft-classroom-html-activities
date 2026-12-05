// Snap-a-Page core: everything that is not drawing the page.
// A teacher photographs or uploads a page; this decodes it in memory, reads it with the on-device OCR already vendored
// for the lesson-plan generator, and tidies the text. Nothing here fetches data, stores anything or sends the image:
// the only network use is loading the vendored OCR files from this site's own origin (see loadTesseract).
//
// Pure helpers (sniff, size, clean, vocabulary) take plain values so Node tests drive the same code the page runs.
// decodeToCanvas and recognizeCanvas need a browser and are injected by the view, so tests can swap them.
import { MAX_TEXT_CHARS } from "../level/index.js";

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_SOURCE_PIXELS = 64_000_000; // refuse to decode anything larger (a header can claim any size)
export const MAX_OCR_SIDE = 3000; // longest edge handed to the OCR
export const MAX_OCR_PIXELS = 8_000_000;
export const SMALL_SIDE = 900; // below this the scan is probably too small to read well
export const TEXT_LIMIT = MAX_TEXT_CHARS;
export const MAX_VOCAB = 24;
export const TESS_DIR = "/teacher-tools/lesson-plan-generator/vendor/tesseract/";

/** A failure the page explains in plain words. `code` is the key the view maps to English and Spanish. */
export class SnapError extends Error {
  constructor(code, detail = "") {
    super(code);
    this.name = "SnapError";
    this.code = code;
    this.detail = detail;
  }
}

const ascii = (b, from, to) => String.fromCharCode(...b.slice(from, to));
const u16be = (b, i) => (b[i] << 8) | b[i + 1];
const u32be = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u32le = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const u16le = (b, i) => b[i] | (b[i + 1] << 8);

/** The real format from the first bytes (never the extension or the MIME type): png jpeg gif webp bmp, "heic", or null. */
export function sniffImageType(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 4) === "PNG") return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 6 && /^GIF8[79]a$/.test(ascii(b, 0, 6))) return "gif";
  if (b.length >= 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return "webp";
  if (b.length >= 26 && b[0] === 0x42 && b[1] === 0x4d) return "bmp";
  if (
    b.length >= 12 &&
    ascii(b, 4, 8) === "ftyp" &&
    /^(heic|heix|hevc|mif1|msf1|heim|heis)/.test(ascii(b, 8, 12))
  )
    return "heic";
  return null;
}

/** Width and height from the file header, without decoding. Returns { width, height } or null when unreadable. */
export function readDimensions(bytes, kind) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  let w = 0;
  let h = 0;
  if (kind === "png" && b.length >= 24) [w, h] = [u32be(b, 16), u32be(b, 20)];
  else if (kind === "gif" && b.length >= 10) [w, h] = [u16le(b, 6), u16le(b, 8)];
  else if (kind === "bmp" && b.length >= 26) [w, h] = [u32le(b, 18), Math.abs(u32le(b, 22) | 0)];
  else if (kind === "webp" && b.length >= 30) {
    const tag = ascii(b, 12, 16);
    if (tag === "VP8X")
      [w, h] = [
        1 + (b[24] | (b[25] << 8) | (b[26] << 16)),
        1 + (b[27] | (b[28] << 8) | (b[29] << 16)),
      ];
    else if (tag === "VP8L") {
      const v = u32le(b, 21);
      [w, h] = [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
    } else if (tag === "VP8 ") [w, h] = [u16le(b, 26) & 0x3fff, u16le(b, 28) & 0x3fff];
  } else if (kind === "jpeg") {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = b[i + 1];
      if (marker === 0xff) {
        i++;
        continue;
      }
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        [h, w] = [u16be(b, i + 5), u16be(b, i + 7)];
        break;
      }
      if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) i += 2;
      else i += 2 + u16be(b, i + 2);
    }
  }
  return Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0
    ? { width: w, height: h }
    : null;
}

/**
 * Checks a chosen file before anything is decoded. Throws SnapError: not-a-file, empty, too-big, not-image, heic,
 * unreadable, too-many-pixels. Returns { kind, width, height }.
 */
export async function checkImageFile(file) {
  if (!file || typeof file.size !== "number" || typeof file.slice !== "function")
    throw new SnapError("not-a-file");
  if (file.size === 0) throw new SnapError("empty");
  if (file.size > MAX_FILE_BYTES) throw new SnapError("too-big");
  const head = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer());
  const kind = sniffImageType(head);
  if (!kind) throw new SnapError("not-image");
  if (kind === "heic") throw new SnapError("heic");
  const size = readDimensions(head, kind);
  if (!size) throw new SnapError("unreadable");
  if (size.width * size.height > MAX_SOURCE_PIXELS) throw new SnapError("too-many-pixels");
  return { kind, ...size };
}

/** The size to draw at: never above MAX_OCR_SIDE or MAX_OCR_PIXELS, never below 1. Rejects NaN, zero and absurd sizes. */
export function fitSize(width, height) {
  const ok = (n) => Number.isFinite(n) && n >= 1;
  if (!ok(width) || !ok(height)) throw new SnapError("unreadable");
  if (width * height > MAX_SOURCE_PIXELS) throw new SnapError("too-many-pixels");
  const scale = Math.min(
    1,
    MAX_OCR_SIDE / Math.max(width, height),
    Math.sqrt(MAX_OCR_PIXELS / (width * height)),
  );
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scaled: scale < 1,
    small: Math.max(width, height) < SMALL_SIDE,
  };
}

// -------------------------------------------------------------------------------------------------- text tidy-up

const KEEP_BREAK = /^\s*(?:\d{1,3}[.)]|[A-Za-z][.)]\s|[-•*●▪◦]\s|[A-Z][A-Z\s]{3,}$)/;

/** Joins wrapped lines and split words, drops stray marks, and keeps lists and paragraph breaks. Never invents words. */
export function normalizeOcrText(input) {
  let t = String(input ?? "")
    .replace(/\r\n?/g, "\n")
    // biome-ignore lint/suspicious/noControlCharactersInRegex: strips control characters from untrusted OCR output
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁦-⁩﻿]/g, "")
    .replace(/[ \t ]+/g, " ");
  const lines = t.split("\n").map((l) => l.trim());
  const kept = lines.filter((l) => l === "" || /[\p{L}\p{N}]/u.test(l));
  const out = [];
  for (const line of kept) {
    const prev = out[out.length - 1];
    if (line === "" || prev === undefined || prev === "") {
      out.push(line);
      continue;
    }
    if (/[\p{L}]-$/u.test(prev) && /^\p{Ll}/u.test(line))
      out[out.length - 1] = prev.slice(0, -1) + line;
    else if (!KEEP_BREAK.test(line) && /^\p{Ll}/u.test(line) && !/[.!?:;]$/.test(prev))
      out[out.length - 1] = `${prev} ${line}`;
    else out.push(line);
  }
  t = out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return t;
}

/** How usable the recognised text looks: "empty", "garbage" or "ok", with the shares behind the call. */
export function ocrQuality(text) {
  const s = String(text ?? "");
  const tokens = s.split(/\s+/).filter(Boolean);
  const letters = (s.match(/\p{L}/gu) || []).length;
  const visible = s.replace(/\s/g, "").length;
  if (!letters) return { state: "empty", words: 0, letterShare: 0, wordShare: 0 };
  const wordLike = tokens.filter((tk) => {
    const w = tk.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
    return (
      w.length >= 1 &&
      /^[\p{L}'’-]+$/u.test(w) &&
      (w.length <= 2 || /[aeiouyáéíóúüAEIOUY]/i.test(w))
    );
  }).length;
  const letterShare = letters / Math.max(1, visible);
  const wordShare = wordLike / Math.max(1, tokens.length);
  const garbage = letters < 8 || letterShare < 0.5 || wordShare < 0.5;
  return { state: garbage ? "garbage" : "ok", words: tokens.length, letterShare, wordShare };
}

/** The OCR engine's own mean confidence as a hint ("clear", "mixed", "fuzzy"), or null when it gave none. */
export function confidenceHint(confidence) {
  if (typeof confidence !== "number" || !Number.isFinite(confidence)) return null;
  const pct = Math.max(0, Math.min(100, Math.round(confidence)));
  return { pct, band: pct >= 85 ? "clear" : pct >= 65 ? "mixed" : "fuzzy" };
}

// ---------------------------------------------------------------------------------------------------- vocabulary

/** A word -> glossary entry index. Spanish is kept only for an entry marked reviewed (none is today). */
export function buildGlossaryIndex(terms) {
  const index = new Map();
  for (const e of Array.isArray(terms) ? terms : []) {
    if (!e || typeof e.term !== "string" || typeof e.def !== "string") continue;
    const key = e.term.trim().toLowerCase();
    if (!key || index.has(key)) continue;
    const reviewed = e.reviewStatus === "reviewed" && typeof e.es === "string" && e.es.trim();
    index.set(key, { def: e.def.trim(), ...(reviewed ? { es: e.es.trim() } : {}) });
  }
  return index;
}

const lookupWord = (index, word) => {
  if (!index) return null;
  const w = word.toLowerCase();
  const stems = [w, w.replace(/ies$/, "y"), w.replace(/es$/, ""), w.replace(/s$/, "")];
  for (const k of stems) if (index.has(k)) return index.get(k);
  return null;
};

/**
 * The key vocabulary for a page: subject words first (tier 3), then academic words (tier 2), each once, at most
 * `max`. `analysis` is analyzeText() output. A word carries the lab glossary's plain English meaning when it has one.
 */
export function pickVocabulary(analysis, glossary = null, max = MAX_VOCAB) {
  const seen = new Set();
  const out = [];
  const add = (list, kind) => {
    for (const raw of Array.isArray(list) ? list : []) {
      const word = String(raw ?? "")
        .trim()
        .toLowerCase();
      if (!word || seen.has(word) || out.length >= max) continue;
      seen.add(word);
      const g = lookupWord(glossary, word);
      out.push({ word, kind, ...(g ? { def: g.def, ...(g.es ? { es: g.es } : {}) } : {}) });
    }
  };
  add(analysis?.tier3Words, "subject");
  add(analysis?.tier2Words, "academic");
  return out;
}

// ---------------------------------------------------------------------------------------------------- pipeline

/** The image's own pixels, drawn on white, at a safe size. Browser only. Returns { canvas, width, height, scaled, small }. */
export async function decodeToCanvas(file, env = globalThis) {
  const doc = env.document;
  let source;
  let release = () => {};
  try {
    source = await env
      .createImageBitmap(file, { imageOrientation: "from-image" })
      .catch(() => env.createImageBitmap(file));
    release = () => source.close?.();
  } catch {
    const url = env.URL.createObjectURL(file);
    release = () => env.URL.revokeObjectURL(url);
    source = await new Promise((resolve, reject) => {
      const img = new env.Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new SnapError("unreadable"));
      img.src = url;
    });
  }
  try {
    const sw = source.width || source.naturalWidth;
    const sh = source.height || source.naturalHeight;
    const fit = fitSize(sw, sh);
    const canvas = doc.createElement("canvas");
    canvas.width = fit.width;
    canvas.height = fit.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, fit.width, fit.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, fit.width, fit.height);
    return { canvas, ...fit };
  } finally {
    release();
  }
}

let tesseractPromise = null;
/** The vendored OCR script, from this site's own origin. Resolves window.Tesseract or throws SnapError("ocr-unavailable"). */
export function loadTesseract(env = globalThis) {
  if (env.Tesseract) return Promise.resolve(env.Tesseract);
  tesseractPromise ??= new Promise((resolve, reject) => {
    const s = env.document.createElement("script");
    s.src = `${TESS_DIR}tesseract.min.js`;
    s.onload = () =>
      env.Tesseract ? resolve(env.Tesseract) : reject(new SnapError("ocr-unavailable"));
    s.onerror = () => reject(new SnapError("ocr-unavailable"));
    env.document.head.append(s);
  }).catch((error) => {
    tesseractPromise = null;
    throw error;
  });
  return tesseractPromise;
}

/**
 * Reads the canvas on this device. English only (the vendored data). `signal` aborts: the worker is terminated and the
 * promise rejects with SnapError("cancelled"). Recognition data is never cached in the browser (cacheMethod "none").
 */
export async function recognizeCanvas(canvas, { signal, onProgress, env = globalThis } = {}) {
  if (signal?.aborted) throw new SnapError("cancelled");
  const Tesseract = await loadTesseract(env);
  let worker = null;
  let stopped = false;
  const stop = () => {
    stopped = true;
    worker?.terminate?.();
  };
  signal?.addEventListener("abort", stop, { once: true });
  try {
    try {
      worker = await Tesseract.createWorker("eng", 1, {
        workerPath: `${TESS_DIR}worker.min.js`,
        corePath: TESS_DIR,
        langPath: TESS_DIR,
        gzip: true,
        cacheMethod: "none",
        logger: (m) => onProgress?.(m),
      });
    } catch {
      throw new SnapError(stopped ? "cancelled" : "ocr-unavailable");
    }
    if (stopped) {
      worker.terminate();
      throw new SnapError("cancelled");
    }
    const result = await worker.recognize(canvas).catch((error) => {
      throw new SnapError(stopped ? "cancelled" : "ocr-failed", String(error?.message || error));
    });
    if (stopped) throw new SnapError("cancelled");
    return { text: String(result?.data?.text ?? ""), confidence: result?.data?.confidence };
  } finally {
    signal?.removeEventListener("abort", stop);
    if (!stopped) await worker?.terminate?.();
  }
}

/**
 * The whole scan: check, decode, read, tidy. `decode` and `ocr` are injectable; the image never leaves them.
 * Resolves { text, confidence, quality, size } or throws SnapError.
 */
export async function scanFile(
  file,
  { decode = decodeToCanvas, ocr = recognizeCanvas, signal, onStage, onProgress } = {},
) {
  const gate = (code = "cancelled") => {
    if (signal?.aborted) throw new SnapError(code);
  };
  onStage?.("check");
  await checkImageFile(file);
  gate();
  onStage?.("decode");
  const decoded = await decode(file);
  try {
    gate();
    onStage?.("read");
    const { text, confidence } = await ocr(decoded.canvas, { signal, onProgress });
    gate();
    const clean = normalizeOcrText(text);
    return {
      text: clean,
      confidence: confidenceHint(confidence),
      quality: ocrQuality(clean),
      size: {
        width: decoded.width,
        height: decoded.height,
        scaled: decoded.scaled,
        small: decoded.small,
      },
    };
  } finally {
    if (decoded?.canvas) {
      decoded.canvas.width = 0;
      decoded.canvas.height = 0;
    }
  }
}
