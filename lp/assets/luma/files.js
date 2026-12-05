// Reading a file a family gives Luma (a school letter as PDF, Word, text, web page, email or photo), on this device
// only. Nothing is uploaded: the browser reads the bytes, Luma takes the words out, and the file is dropped. No
// library is loaded and no model sees the file: Word files are unzipped with the browser's own DecompressionStream,
// PDFs are read from their text layer (a scanned PDF has none), and photos are shown so the family can copy the words
// with the phone's own "copy text from photo" (Live Text, Google Lens), or read by the browser's TextDetector where it
// has one. Pure functions where possible, so Node tests can run them.

export const FILE_MAX = 10 * 1024 * 1024; // 10 MB: a letter, not an archive
export const ACCEPT =
  ".pdf,.docx,.txt,.text,.md,.html,.htm,.eml,.rtf,image/*,application/pdf,text/plain";

/** What kind of file this is, from its name and type (never from guessing at the bytes). */
export function fileKind({ name = "", type = "" } = {}) {
  const ext = (name.toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || "";
  if (ext === "pdf" || type === "application/pdf") return "pdf";
  if (ext === "docx" || type.includes("wordprocessingml")) return "docx";
  if (ext === "doc") return "doc";
  if (["html", "htm"].includes(ext) || type === "text/html") return "html";
  if (ext === "eml" || type === "message/rfc822") return "eml";
  if (ext === "rtf" || type.includes("rtf")) return "rtf";
  if (["txt", "text", "md", "csv"].includes(ext) || type.startsWith("text/")) return "text";
  if (
    type.startsWith("image/") ||
    ["jpg", "jpeg", "png", "heic", "heif", "webp", "gif"].includes(ext)
  )
    return "image";
  return "";
}

/* ---------- text-like files ---------- */
const ENT = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  ndash: "–",
  mdash: "—",
  hellip: "…",
};
export const decodeEntities = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENT[e.toLowerCase()] ?? m;
  });

/** Visible words of a web page or HTML email: no scripts, styles or tags; block ends become line breaks. */
export function htmlToText(html) {
  return tidy(
    decodeEntities(
      html
        .replace(/<(script|style|head|template)[\s\S]*?<\/\1\s*>/gi, " ")
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<br\s*\/?>|<\/(p|div|li|tr|h[1-6]|table|section|article|blockquote)\s*>/gi, "\n")
        .replace(/<[^>]+>/g, " "),
    ),
  ).replace(/ +([.,;:!?])/g, "$1");
}

/** An email file: the subject and the body (text part, or the HTML part made plain). Headers are dropped. */
export function emlToText(raw) {
  const cut = raw.search(/\r?\n\r?\n/);
  const head = cut < 0 ? "" : raw.slice(0, cut);
  const subject = (head.match(/^subject:\s*(.*)$/im) || [])[1] || "";
  let body = cut < 0 ? raw : raw.slice(cut);
  const qp = /content-transfer-encoding:\s*quoted-printable/i.test(raw);
  if (qp)
    body = body
      .replace(/=\r?\n/g, "")
      .replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  body = body.replace(/^--.*$|^content-[a-z-]+:.*$/gim, "");
  return tidy(`${subject}\n${/<html|<p[\s>]|<div[\s>]/i.test(body) ? htmlToText(body) : body}`);
}

/** Plain words from a simple RTF file (control words and groups like fonts and colours are removed). */
export function rtfToText(rtf) {
  return tidy(
    rtf
      .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|\*)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, "")
      .replace(/\\par[d]?\b ?|\\line\b ?/g, "\n")
      .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\u(-?\d+)\??/g, (_, n) => String.fromCharCode(+n < 0 ? +n + 65536 : +n))
      .replace(/\\[a-z]+-?\d* ?|[{}]/gi, ""),
  );
}

const tidy = (s) =>
  s
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/* ---------- compressed data (the browser's own inflate) ---------- */
async function inflate(bytes, format) {
  const ds = new DecompressionStream(format);
  const out = new Blob([bytes]).stream().pipeThrough(ds);
  // A damaged stream throws part way; keep what came out before it (PDF writers sometimes pad streams).
  const chunks = [];
  const reader = out.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
  } catch {}
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

/** One file out of a ZIP archive (a .docx is a ZIP), read through its central directory. */
export async function unzipEntry(bytes, wanted) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--)
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  if (eocd < 0) return null;
  let p = dv.getUint32(eocd + 16, true);
  const n = dv.getUint16(eocd + 10, true);
  for (let k = 0; k < n && dv.getUint32(p, true) === 0x02014b50; k++) {
    const method = dv.getUint16(p + 10, true);
    const size = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extra = dv.getUint16(p + 30, true);
    const comment = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    if (name === wanted) {
      const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      const data = bytes.subarray(start, start + size);
      if (method === 0) return data;
      if (method === 8) return inflate(data, "deflate-raw");
      return null;
    }
    p += 46 + nameLen + extra + comment;
  }
  return null;
}

/** The words of a Word (.docx) file, paragraph by paragraph. */
export async function docxText(bytes) {
  const xml = await unzipEntry(bytes, "word/document.xml");
  if (!xml) return "";
  const s = new TextDecoder().decode(xml);
  return tidy(
    decodeEntities(
      s
        .replace(/<w:tab\/>/g, " ")
        .replace(/<w:br[^>]*\/>|<\/w:p>/g, "\n")
        .replace(/<(?!\/?w:t[ >])[^>]+>/g, "")
        .replace(/<\/?w:t[^>]*>/g, ""),
    ),
  );
}

/* ---------- PDF text layer ---------- */
const latin1 = (b) => {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000)
    s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return s;
};
const WIN = {
  0x91: "‘",
  0x92: "’",
  0x93: "“",
  0x94: "”",
  0x95: "•",
  0x96: "–",
  0x97: "—",
  0x85: "…",
  0x80: "€",
};

/** Every object in the file, including those packed inside object streams (PDF 1.5+): Map(num -> {dict, stream}). */
async function pdfObjects(bytes, src) {
  const objs = new Map();
  const re = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g;
  for (const m of src.matchAll(re)) {
    const body = m[2];
    const sAt = body.search(/stream\r?\n/);
    if (sAt < 0) {
      objs.set(+m[1], { dict: body });
      continue;
    }
    const dict = body.slice(0, sAt);
    const dataStart =
      m.index + m[0].indexOf(body) + sAt + body.slice(sAt).match(/stream\r?\n/)[0].length;
    const len = +(dict.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/) || [])[1];
    const end =
      Number.isFinite(len) && len > 0 ? dataStart + len : m.index + m[0].lastIndexOf("endstream");
    objs.set(+m[1], { dict, raw: bytes.subarray(dataStart, end) });
  }
  for (const o of objs.values()) {
    if (!o.raw) continue;
    const filters = (o.dict.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/) || [])[1] || "";
    if (!filters) o.data = o.raw;
    else if (/^\/FlateDecode$|^\[\s*\/FlateDecode\s*\]$/.test(filters.trim()))
      o.data = await inflate(o.raw, "deflate");
  }
  for (const o of [...objs.values()]) {
    if (!/\/Type\s*\/ObjStm/.test(o.dict) || !o.data) continue;
    const s = latin1(o.data);
    const first = +(o.dict.match(/\/First\s+(\d+)/) || [])[1];
    const count = +(o.dict.match(/\/N\s+(\d+)/) || [])[1];
    const nums = s.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < count; i++) {
      const at = first + nums[2 * i + 1];
      const to = i + 1 < count ? first + nums[2 * i + 3] : s.length;
      if (!objs.has(nums[2 * i])) objs.set(nums[2 * i], { dict: s.slice(at, to) });
    }
  }
  return objs;
}

/** A font's ToUnicode map: Map(code -> text) and the code width in bytes. */
export function parseCMap(s) {
  const map = new Map();
  let width = 1;
  const hex = (h) => parseInt(h, 16);
  const uni = (h) => {
    let out = "";
    for (let i = 0; i + 4 <= h.length; i += 4) out += String.fromCharCode(hex(h.slice(i, i + 4)));
    return out;
  };
  for (const block of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))
    for (const m of block[1].matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]+)>/gi)) {
      if (m[1].length > 2) width = 2;
      map.set(hex(m[1]), uni(m[2]));
    }
  for (const block of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))
    for (const m of block[1].matchAll(
      /<([0-9a-f]+)>\s*<([0-9a-f]+)>\s*(<[0-9a-f]+>|\[[^\]]*\])/gi,
    )) {
      if (m[1].length > 2) width = 2;
      const lo = hex(m[1]);
      const hi = Math.min(hex(m[2]), lo + 0xffff);
      if (m[3][0] === "[") {
        const list = [...m[3].matchAll(/<([0-9a-f]+)>/gi)].map((x) => uni(x[1]));
        for (let c = lo; c <= hi && c - lo < list.length; c++) map.set(c, list[c - lo]);
      } else {
        const base = m[3].slice(1, -1);
        const start = hex(base.slice(-4));
        const prefix = uni(base.slice(0, -4));
        for (let c = lo; c <= hi; c++) map.set(c, prefix + String.fromCharCode(start + c - lo));
      }
    }
  return { map, width };
}

const refOf = (dict, key) =>
  +(dict.match(new RegExp(`/${key}\\s+(\\d+)\\s+\\d+\\s+R`)) || [])[1] || 0;
const strOf = (o) => (o?.data ? latin1(o.data) : o?.dict || "");

/** Font resource name -> cmap for one page (resources inline or by reference, fonts inline or by reference). */
function pageFonts(page, objs, cache) {
  let res = page.dict.match(/\/Resources\s*(<<[\s\S]*)/)?.[1] || "";
  const resRef = refOf(page.dict, "Resources");
  if (resRef) res = strOf(objs.get(resRef));
  let fonts = res.match(/\/Font\s*<<([\s\S]*?)>>/)?.[1] || "";
  const fontRef = +(res.match(/\/Font\s+(\d+)\s+\d+\s+R/) || [])[1];
  if (fontRef) fonts = strOf(objs.get(fontRef));
  const out = new Map();
  for (const m of fonts.matchAll(/\/([^\s/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g)) {
    const font = objs.get(+m[2]);
    const tu = font && refOf(font.dict, "ToUnicode");
    if (!tu) {
      out.set(m[1], null);
      continue;
    }
    if (!cache.has(tu)) cache.set(tu, parseCMap(strOf(objs.get(tu))));
    out.set(m[1], cache.get(tu));
  }
  return out;
}

function decodeString(raw, cmap) {
  if (!cmap) return [...raw].map((ch) => WIN[ch.charCodeAt(0)] || ch).join("");
  let out = "";
  for (let i = 0; i + cmap.width <= raw.length; i += cmap.width) {
    const code =
      cmap.width === 2 ? (raw.charCodeAt(i) << 8) | raw.charCodeAt(i + 1) : raw.charCodeAt(i);
    out += cmap.map.get(code) ?? "";
  }
  return out;
}

/** Tokens of a content stream: strings (as raw bytes), hex strings, numbers, names, arrays and operators. */
function* tokens(s) {
  const re =
    /\((?:\\[\s\S]|\((?:\\[\s\S]|[^\\()])*\)|[^\\()])*\)|<[0-9a-fA-F\s]*>|\[|\]|\/[^\s/<>[\]()]+|-?\d*\.?\d+|[A-Za-z'"*]+/g;
  for (const m of s.matchAll(re)) yield m[0];
}
const unescapePdf = (lit) =>
  lit.slice(1, -1).replace(/\\(\r?\n|[0-7]{1,3}|.)/g, (_, e) => {
    if (/^\r?\n$/.test(e)) return "";
    if (/^[0-7]/.test(e)) return String.fromCharCode(parseInt(e, 8) & 255);
    return { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" }[e] ?? e;
  });
const unhex = (h) => {
  const s = h.slice(1, -1).replace(/\s+/g, "");
  let out = "";
  for (let i = 0; i < s.length; i += 2)
    out += String.fromCharCode(parseInt(s[i] + (s[i + 1] || "0"), 16));
  return out;
};

function contentText(stream, fonts) {
  let out = "";
  let font = null;
  let arr = null;
  let y = null;
  const stack = [];
  const str = (t) => (t[0] === "(" ? unescapePdf(t) : unhex(t));
  const isStr = (t) => typeof t === "string" && (t[0] === "(" || t[0] === "<");
  const gap = () => {
    if (out && !/\s$/.test(out)) out += " ";
  };
  // A new line when the text moves up or down; a space when it moves along the same line.
  const moveTo = (ny, relative) => {
    const next = relative ? (y ?? 0) + ny : ny;
    if (y !== null && Math.abs(next - y) > 1) out += "\n";
    else gap();
    y = next;
  };
  for (const t of tokens(stream)) {
    if (t === "[") {
      arr = [];
      continue;
    }
    if (t === "]") {
      stack.push(arr || []);
      arr = null;
      continue;
    }
    if (arr) {
      arr.push(t);
      continue;
    }
    if (!/^[A-Za-z'"*]+$/.test(t)) {
      stack.push(t);
      continue;
    }
    const top = stack[stack.length - 1];
    if (t === "Tf") font = fonts.get(String(stack[stack.length - 2] || "").slice(1)) ?? null;
    else if (t === "Tj" && isStr(top)) out += decodeString(str(top), font);
    else if ((t === "'" || t === '"') && isStr(top)) out += `\n${decodeString(str(top), font)}`;
    else if (t === "TJ" && Array.isArray(top)) {
      for (const part of top)
        if (isStr(part)) out += decodeString(str(part), font);
        else if (+part < -180) gap();
    } else if (t === "Td" || t === "TD") moveTo(+top, true);
    else if (t === "Tm") moveTo(+top, false);
    else if (t === "T*") out += "\n";
    stack.length = 0;
  }
  return out;
}

/** The words of a PDF, page by page (empty when the PDF is a scan or uses an encoding Luma cannot read). */
export async function pdfText(bytes) {
  const src = latin1(bytes);
  if (!src.startsWith("%PDF")) return "";
  const objs = await pdfObjects(bytes, src);
  const cache = new Map();
  const pages = [...objs.values()].filter((o) => /\/Type\s*\/Page(?!s)\b/.test(o.dict));
  let text = "";
  for (const page of pages.slice(0, 30)) {
    const fonts = pageFonts(page, objs, cache);
    const arr = page.dict.match(/\/Contents\s*\[([^\]]*)\]/)?.[1];
    const refs = arr
      ? [...arr.matchAll(/(\d+)\s+\d+\s+R/g)].map((m) => +m[1])
      : [refOf(page.dict, "Contents")];
    for (const r of refs) {
      const o = objs.get(r);
      if (o?.data) text += `${contentText(latin1(o.data), fonts)}\n`;
    }
    text += "\n";
  }
  // Joined lines: a line that does not end a sentence runs on into the next (PDF lines are layout, not sentences).
  return tidy(text.replace(/([a-z,])[ \t]*\n+[ \t]*(?=[a-z])/g, "$1 "));
}

/** Enough real words to be worth reading (a scan or an unreadable encoding gives almost none). */
export const readable = (s) => (s.match(/[A-Za-z]{2,}/g) || []).length >= 4;

/**
 * Read a File/Blob. Returns { kind, text } for words, { kind:"image", url } for a photo (the caller shows it and
 * revokes the URL), or { kind, error } with error one of: "type", "size", "empty", "doc", "unreadable".
 */
export async function readFile(file) {
  const kind = fileKind(file);
  if (!kind) return { kind, error: "type" };
  if (file.size > FILE_MAX) return { kind, error: "size" };
  if (!file.size) return { kind, error: "empty" };
  if (kind === "doc") return { kind, error: "doc" };
  if (kind === "image") return { kind, url: URL.createObjectURL(file) };
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text = "";
  try {
    if (kind === "pdf") text = await pdfText(bytes);
    else if (kind === "docx") text = await docxText(bytes);
    else {
      const raw = new TextDecoder().decode(bytes);
      text =
        kind === "html"
          ? htmlToText(raw)
          : kind === "eml"
            ? emlToText(raw)
            : kind === "rtf"
              ? rtfToText(raw)
              : tidy(raw);
    }
  } catch {
    text = "";
  }
  return readable(text) ? { kind, text } : { kind, error: "unreadable" };
}

/** Words in a photo, where this browser can read them on the device (Chrome's TextDetector); otherwise "". */
export async function photoText(img) {
  if (typeof globalThis.TextDetector !== "function") return "";
  try {
    const found = await new globalThis.TextDetector().detect(img);
    return tidy(
      found
        .sort(
          (a, b) =>
            a.boundingBox.top - b.boundingBox.top || a.boundingBox.left - b.boundingBox.left,
        )
        .map((x) => x.rawValue)
        .join("\n"),
    );
  } catch {
    return "";
  }
}
