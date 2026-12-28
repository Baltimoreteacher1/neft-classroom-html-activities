/**
 * qr-code.mjs: a small, correct QR encoder for the take-home sheet (byte mode, error correction L, versions 1-5,
 * all eight masks scored, penalty rules N1-N4). Output is a module matrix and a single-path vector SVG.
 *
 * `{ large: true }` also allows versions 6-15 (up to MAX_BYTES_LARGE), for a link that carries a whole lesson
 * (access-practice-lab/src/my-lesson/). It is opt-in: a small sheet stays small, and a caller that prints at one
 * fixed size decides for itself whether the denser code still scans at that size. tools/qr-large.test.mjs reads
 * every one of those versions back with jsQR.
 *
 * Why not `engine/core/qr-mini.js`: its masks and format bits were never checked against a decoder; its output
 * does not decode (verified with CoreImage's QR detector, 2026-10-28). This one is verified the same way in
 * `tools/qr-code.test.mjs` by an independent read path and, on a Mac, by CoreImage across every lesson URL.
 */

// version -> { data codewords, ec codewords per block, blocks: data codewords of each block }, level L (ISO 18004, table 9)
const blocksOf = (...groups) => groups.flatMap(([n, len]) => new Array(n).fill(len));
const V = (ec, ...groups) => {
  const blocks = blocksOf(...groups);
  return { ec, blocks, data: blocks.reduce((a, b) => a + b, 0) };
};
const VERSIONS = [
  null,
  V(7, [1, 19]),
  V(10, [1, 34]),
  V(15, [1, 55]),
  V(20, [1, 80]),
  V(26, [1, 108]),
  V(18, [2, 68]),
  V(20, [2, 78]),
  V(24, [2, 97]),
  V(30, [2, 116]),
  V(18, [2, 68], [2, 69]),
  V(20, [4, 81]),
  V(24, [2, 92], [2, 93]),
  V(26, [4, 107]),
  V(30, [3, 115], [1, 116]),
  V(22, [5, 87], [1, 88]),
];
const ALIGN = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
];
/** Whether a text fits the largest code `{ large: true }` draws. */
export const fitsLarge = (text) => bitsFor(parts(text, true), 15) <= VERSIONS[15].data * 8;
/** Bytes of text a version holds: mode (4 bits) and count (8 bits, 16 from version 10) come out of the data. */
const capacity = (v) => VERSIONS[v].data - (v >= 10 ? 3 : 2);
export const MAX_BYTES = capacity(5);
export const MAX_BYTES_LARGE = capacity(15);

const EXP = new Array(512);
const LOG = new Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const gmul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function rsRemainder(data, ecLen) {
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gmul(gen[j], EXP[i]);
    }
    gen = next;
  }
  const rem = new Array(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem.shift();
    rem.push(0);
    for (let i = 0; i < ecLen; i++) rem[i] ^= gmul(gen[i + 1], factor);
  }
  return rem;
}

/** A large code writes a long run of digits at the end of a link as numbers: 10 bits for 3 digits instead of 24. */
const parts = (text, large) => {
  const [, head, digits] = (large && /^([^]*?)(\d{12,})$/.exec(text)) || [null, text, ""];
  return { bytes: [...new TextEncoder().encode(head)], digits };
};
const digitBits = (n) => Math.floor(n / 3) * 10 + [0, 4, 7][n % 3];
const bitsFor = ({ bytes, digits }, version) =>
  4 + (version >= 10 ? 16 : 8) + bytes.length * 8 + (digits ? 4 + (version >= 10 ? 12 : 10) + digitBits(digits.length) : 0);

function codewords(text, version, large) {
  const { bytes, digits } = parts(text, large);
  const { data, ec, blocks } = VERSIONS[version];
  const bits = [];
  const put = (value, count) => {
    for (let i = count - 1; i >= 0; i--) bits.push((value >> i) & 1);
  };
  put(0b0100, 4);
  put(bytes.length, version >= 10 ? 16 : 8);
  for (const b of bytes) put(b, 8);
  if (digits) {
    put(0b0001, 4);
    put(digits.length, version >= 10 ? 12 : 10);
    for (let i = 0; i < digits.length; i += 3) {
      const group = digits.slice(i, i + 3);
      put(Number(group), [0, 4, 7, 10][group.length]);
    }
  }
  put(0, Math.min(4, data * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let pad = 0xec; out.length < data; pad ^= 0xec ^ 0x11) out.push(pad);
  if (blocks.length === 1) return [...out, ...rsRemainder(out, ec)];
  // Several blocks: each has its own error correction, and the codewords are read off column by column.
  let at = 0;
  const split = blocks.map((len) => out.slice(at, (at += len)));
  const checks = split.map((part) => rsRemainder(part, ec));
  const words = [];
  for (let i = 0; i < Math.max(...blocks); i++)
    for (const part of split) if (i < part.length) words.push(part[i]);
  for (let i = 0; i < ec; i++) for (const check of checks) words.push(check[i]);
  return words;
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function formatBits(mask) {
  const data = (0b01 << 3) | mask; // level L = 01
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

function blank(size) {
  return {
    m: Array.from({ length: size }, () => new Array(size).fill(false)),
    fn: Array.from({ length: size }, () => new Array(size).fill(false)),
  };
}

function drawFunctionPatterns(g, version) {
  const size = g.m.length;
  const set = (r, c, dark) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    g.m[r][c] = dark;
    g.fn[r][c] = true;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [r0, c0] of [
    [0, 0],
    [0, size - 7],
    [size - 7, 0],
  ]) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const d = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        set(r0 + dr, c0 + dc, d !== 2 && d !== 4);
      }
    }
  }
  const pos = ALIGN[version];
  for (const r of pos) {
    for (const c of pos) {
      if ((r === 6 && c === 6) || (r === 6 && c === pos.at(-1)) || (r === pos.at(-1) && c === 6))
        continue;
      for (let dr = -2; dr <= 2; dr++)
        for (let dc = -2; dc <= 2; dc++)
          set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }
  }
  if (version >= 7) {
    // Version information: 6 bits and 12 check bits, in two 3 by 6 areas.
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }
  setFormat(g, 0);
  set(size - 8, 8, true);
}

function setFormat(g, mask) {
  const size = g.m.length;
  const bits = formatBits(mask);
  const bit = (i) => ((bits >> i) & 1) === 1;
  const set = (r, c, v) => {
    g.m[r][c] = v;
    g.fn[r][c] = true;
  };
  for (let i = 0; i <= 5; i++) set(i, 8, bit(i));
  set(7, 8, bit(6));
  set(8, 8, bit(7));
  set(8, 7, bit(8));
  for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i));
  for (let i = 0; i < 8; i++) set(8, size - 1 - i, bit(i));
  for (let i = 8; i < 15; i++) set(size - 15 + i, 8, bit(i));
  set(size - 8, 8, true);
}

function placeData(g, words) {
  const size = g.m.length;
  const bits = words.flatMap((w) => Array.from({ length: 8 }, (_, i) => (w >> (7 - i)) & 1));
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < size; v++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const r = ((right + 1) & 2) === 0 ? size - 1 - v : v;
        if (!g.fn[r][c] && k < bits.length) g.m[r][c] = bits[k++] === 1;
      }
    }
  }
}

function penalty(m) {
  const n = m.length;
  let score = 0;
  const runs = (line) => {
    let s = 0;
    let run = 1;
    for (let i = 1; i <= line.length; i++) {
      if (i < line.length && line[i] === line[i - 1]) run++;
      else {
        if (run >= 5) s += run - 2;
        run = 1;
      }
    }
    const str = line.map((x) => (x ? "1" : "0")).join("");
    for (const pat of ["10111010000", "00001011101"]) {
      for (let i = str.indexOf(pat); i !== -1; i = str.indexOf(pat, i + 1)) s += 40;
    }
    return s;
  };
  for (let i = 0; i < n; i++) {
    score += runs(m[i]);
    score += runs(m.map((row) => row[i]));
  }
  for (let r = 0; r < n - 1; r++)
    for (let c = 0; c < n - 1; c++)
      if (m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1])
        score += 3;
  const dark = m.flat().filter(Boolean).length;
  score += Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
  return score;
}

/** Module matrix (true = dark, no quiet zone) for `text`. Throws when it does not fit version 5 (15 when `large`). */
export function qrModules(text, { large = false } = {}) {
  const segments = parts(text, large);
  let version = 1;
  const top = large ? 15 : 5;
  while (version <= top && bitsFor(segments, version) > VERSIONS[version].data * 8) version++;
  if (version > top)
    throw new Error(
      `qr-code: ${segments.bytes.length} bytes${segments.digits ? ` and ${segments.digits.length} digits` : ""} does not fit (max ${large ? MAX_BYTES_LARGE : MAX_BYTES})`,
    );
  const size = 17 + 4 * version;
  const base = blank(size);
  drawFunctionPatterns(base, version);
  placeData(base, codewords(text, version, large));
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const g = { m: base.m.map((r) => r.slice()), fn: base.fn };
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++) if (!g.fn[r][c] && MASKS[mask](r, c)) g.m[r][c] = !g.m[r][c];
    setFormat(g, mask);
    const score = penalty(g.m);
    if (!best || score < best.score) best = { score, m: g.m };
  }
  return best.m;
}

/** A vector QR: one path, four-module quiet zone, `px` CSS pixels square. Black on white only (scanner-safe). */
export function qrSvg(text, { px = 96, label = "", large = false } = {}) {
  const m = qrModules(text, { large });
  const n = m.length;
  const q = 4;
  let d = "";
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!m[r][c]) {
        c++;
        continue;
      }
      let w = 1;
      while (c + w < n && m[r][c + w]) w++;
      d += `M${c + q} ${r + q}h${w}v1h-${w}z`;
      c += w;
    }
  }
  const total = n + 2 * q;
  const aria = label
    ? ` role="img" aria-label="${label.replace(/"/g, "&quot;")}"`
    : ' aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}" shape-rendering="crispEdges"${aria}><rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
