// A bounded ZIP reader for Office files. Sizes written in a ZIP directory can lie, so both the declared size and the
// bytes that actually come out are counted, and unpacking stops at the limit instead of after it.
import { SourceError } from "./limits.js";

const SLICE = 4096; // small inputs keep one inflate step small: deflate grows at most about 1000 times
const utf8 = new TextDecoder();

/** Unpack one raw-deflate stream, stopping as soon as `max` bytes have come out. */
async function inflateBounded(data, max, budget) {
  let at = 0;
  const input = new ReadableStream(
    {
      pull(c) {
        if (at >= data.length) return c.close();
        c.enqueue(data.slice(at, at + SLICE));
        at += SLICE;
      },
    },
    { highWaterMark: 0 },
  );
  const reader = input.pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) throw new SourceError("zip-bomb", "more data than the limit");
      budget.tick();
      chunks.push(value);
    }
  } catch (err) {
    reader.cancel().catch(() => {});
    if (err instanceof SourceError || err?.name === "AbortError") throw err;
    throw new SourceError("corrupt", "bad compressed data");
  }
  const out = new Uint8Array(size);
  let p = 0;
  for (const c of chunks) {
    out.set(c, p);
    p += c.length;
  }
  return out;
}

function findEnd(dv) {
  const len = dv.byteLength;
  for (let i = len - 22; i >= Math.max(0, len - 65557); i--)
    if (dv.getUint32(i, true) === 0x06054b50) return i;
  return -1;
}

/** Open a ZIP: {names, has(name), bytes(name)}. Nothing is unpacked until bytes() is called. */
export function openZip(u8, budget) {
  const { lim } = budget;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const end = findEnd(dv);
  if (end < 0) throw new SourceError("corrupt", "no ZIP directory");
  const count = dv.getUint16(end + 10, true);
  const start = dv.getUint32(end + 16, true);
  if (count === 0xffff || start === 0xffffffff) throw new SourceError("too-many", "zip64");
  if (count > lim.zipEntries) throw new SourceError("too-many", "entries");
  const entries = new Map();
  let declared = 0;
  let p = start;
  for (let n = 0; n < count; n++) {
    if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50)
      throw new SourceError("corrupt", "bad directory");
    const flags = dv.getUint16(p + 8, true);
    const nameLen = dv.getUint16(p + 28, true);
    const name = utf8.decode(u8.subarray(p + 46, p + 46 + nameLen)).replace(/\\/g, "/");
    const e = {
      method: dv.getUint16(p + 10, true),
      packed: dv.getUint32(p + 20, true),
      size: dv.getUint32(p + 24, true),
      local: dv.getUint32(p + 42, true),
    };
    if (flags & 1) throw new SourceError("encrypted", "locked entry");
    // Two entries with one name let a file show one thing to a scanner and another to a reader.
    if (entries.has(name.toLowerCase())) throw new SourceError("corrupt", "repeated entry");
    declared += e.size;
    if (declared > lim.totalBytes) throw new SourceError("zip-bomb", "declared size");
    entries.set(name.toLowerCase(), { ...e, name });
    p += 46 + nameLen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  let actual = 0;
  return {
    names: [...entries.values()].map((e) => e.name),
    has: (name) => entries.has(name.toLowerCase()),
    async bytes(name) {
      const e = entries.get(name.toLowerCase());
      if (!e) return null;
      budget.tick();
      if (e.size > lim.entryBytes) throw new SourceError("zip-bomb", "declared part size");
      if (e.local + 30 > u8.length || dv.getUint32(e.local, true) !== 0x04034b50)
        throw new SourceError("corrupt", "bad entry");
      const from =
        e.local + 30 + dv.getUint16(e.local + 26, true) + dv.getUint16(e.local + 28, true);
      if (from + e.packed > u8.length) throw new SourceError("corrupt", "short entry");
      const data = u8.subarray(from, from + e.packed);
      let out;
      if (e.method === 0) out = data.slice();
      else if (e.method === 8)
        out = await inflateBounded(data, Math.min(e.size, lim.totalBytes - actual), budget);
      else throw new SourceError("corrupt", "unknown compression");
      if (out.length !== e.size) throw new SourceError("corrupt", "size mismatch");
      actual += out.length;
      if (actual > lim.totalBytes) throw new SourceError("zip-bomb", "total size");
      return out;
    },
  };
}
