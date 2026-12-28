// A set travels in two ways, both without a server: a small file, or a link whose part after # holds the whole set.
// A browser never sends the part after # to a server.
import { LIMITS, readSet } from "./set.js";

const MAX_CODE = 24_000;
const pack = (set) => [1, set.title, set.band, set.lang, set.words.map((r) => (r.x ? [r.w, r.d, r.x] : [r.w, r.d]))];
const unpack = (a) =>
  Array.isArray(a) && a.length === 5 && Array.isArray(a[4])
    ? { v: a[0], title: a[1], band: a[2], lang: a[3], words: a[4].map((r) => (Array.isArray(r) ? { w: r[0], d: r[1], x: r[2] } : null)) }
    : null;

const toCode = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromCode = (code) => Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Pipes bytes through a (de)compressor and stops at `max` output bytes, so a tiny link cannot unpack into a huge text. */
async function run(bytes, stream, max) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new Error("too large");
    }
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

/** Any JSON value as link code. "z…" is deflated, "p…" is plain (a browser with no CompressionStream). */
export async function packCode(value, max = LIMITS.chars * 4) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  if (typeof CompressionStream !== "function") return `p${toCode(bytes)}`;
  return `z${toCode(await run(bytes, new CompressionStream("deflate-raw"), max))}`;
}
/** The value inside link code, or null. The caller must still check its shape: a link is text anyone can write. */
export async function unpackCode(code, max = LIMITS.chars * 4) {
  const text = String(code || "");
  if (text.length > MAX_CODE || !/^[zp][\w-]+$/.test(text)) return null;
  try {
    const bytes = fromCode(text.slice(1));
    const out = text[0] === "z" ? await run(bytes, new DecompressionStream("deflate-raw"), max) : bytes;
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(out));
  } catch {
    return null;
  }
}
export const encodeSet = (set) => packCode(pack(set));
export async function decodeSet(code) {
  try {
    return readSet(unpack(await unpackCode(code)));
  } catch {
    return null;
  }
}
/** The code inside a page's #s=… part, or "". */
export const codeInHash = (hash) => /^#s=([zp][\w-]+)$/.exec(hash || "")?.[1] || "";

export const FILE_KIND = "language-page-word-set";
export const fileText = (set) => `${JSON.stringify({ kind: FILE_KIND, ...set }, null, 2)}\n`;
export const fileName = (set) =>
  `${set.title.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "word-set"}.words.json`;
export async function readFile(file) {
  if (!file || file.size > LIMITS.chars * 4) return null;
  try {
    const raw = JSON.parse(await file.text());
    return raw?.kind === FILE_KIND ? readSet(raw) : null;
  } catch {
    return null;
  }
}
