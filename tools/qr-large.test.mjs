// The larger QR codes (versions 6-15, `{ large: true }`) that carry a whole lesson link must scan. jsQR, which shares no
// code with the encoder, reads each one back from rendered pixels, for every version and for text with accents.
import assert from "node:assert/strict";
import { test } from "node:test";
import jsQR from "jsqr";
import { fitsLarge, MAX_BYTES, MAX_BYTES_LARGE, qrModules, qrSvg } from "../shared/qr/qr-code.mjs";

/** The matrix as RGBA pixels: 4 pixels a module and a 4-module quiet zone, like a phone photo without the blur. */
function read(modules) {
  const scale = 4;
  const side = (modules.length + 8) * scale;
  const px = new Uint8ClampedArray(side * side * 4).fill(255);
  modules.forEach((row, r) =>
    row.forEach((dark, c) => {
      if (!dark) return;
      for (let y = 0; y < scale; y++)
        for (let x = 0; x < scale; x++) {
          const at = (((r + 4) * scale + y) * side + (c + 4) * scale + x) * 4;
          px[at] = px[at + 1] = px[at + 2] = 0;
        }
    }),
  );
  return jsQR(px, side, side);
}

const filler = "https://thelanguagepage.com/access-practice-lab/my-lesson#l=zAbC-9_";
const textOf = (n) => filler.repeat(Math.ceil(n / filler.length)).slice(0, n);

test("every version from 1 to 15 reads back, at its smallest and its fullest", () => {
  const seen = new Set();
  let from = 1;
  for (let version = 1; version <= 15; version++) {
    const size = 17 + 4 * version;
    let most = from;
    while (most < MAX_BYTES_LARGE && qrModules(textOf(most + 1), { large: true }).length === size)
      most++;
    for (const n of new Set([from, most])) {
      const m = qrModules(textOf(n), { large: true });
      assert.equal(m.length, size, `${n} bytes uses version ${version}`);
      assert.equal(read(m)?.data, textOf(n), `version ${version}, ${n} bytes`);
    }
    seen.add(version);
    from = most + 1;
  }
  assert.equal(seen.size, 15);
  assert.equal(from - 1, MAX_BYTES_LARGE);
});

test("a long run of digits at the end is stored as numbers: it reads back the same and makes a smaller code", () => {
  const head = "https://thelanguagepage.com/access-practice-lab/my-lesson#n=";
  for (const n of [12, 13, 14, 60, 200, 401, 640, 1100]) {
    const text = head + "0190357246813".repeat(90).slice(0, n);
    assert.ok(fitsLarge(text), `${n} digits fit`);
    const m = qrModules(text, { large: true });
    assert.equal(read(m)?.data, text, `${n} digits`);
    // Never bigger than the same length as letters, and clearly smaller once the digits are a real share of the link.
    const asLetters = qrModules(textOf(Math.min(text.length, MAX_BYTES_LARGE)), {
      large: true,
    }).length;
    if (text.length <= MAX_BYTES_LARGE)
      assert.ok(
        n >= 200 ? m.length < asLetters : m.length <= asLetters,
        `${n} digits: ${m.length} vs ${asLetters}`,
      );
  }
  assert.ok(!fitsLarge(head + "9".repeat(1200)));
  assert.throws(() => qrModules(head + "9".repeat(1200), { large: true }), /does not fit/);
  assert.equal(fitsLarge(textOf(MAX_BYTES_LARGE)), true);
  assert.equal(fitsLarge(textOf(MAX_BYTES_LARGE + 1)), false);
});

test("accents and other languages survive", () => {
  const text = `${"la clorofila · ¿cómo? · fotosíntesis · ñandú ".repeat(5)}fin`;
  const code = read(qrModules(text, { large: true }));
  assert.equal(new TextDecoder().decode(new Uint8Array(code.binaryData)), text);
});

test("large codes are opt-in, and too much text is refused rather than cut", () => {
  assert.throws(() => qrModules(textOf(MAX_BYTES + 1)), /does not fit/);
  assert.throws(() => qrModules(textOf(MAX_BYTES_LARGE + 1), { large: true }), /does not fit/);
  assert.match(qrSvg(textOf(400), { large: true, px: 200 }), /^<svg [^>]*width="200"/);
});

test("a damaged code does not read back as something else", () => {
  const m = qrModules(textOf(300), { large: true }).map((row) => row.slice());
  for (let r = 10; r < 40; r++) for (let c = 10; c < 40; c++) m[r][c] = !m[r][c];
  assert.notEqual(read(m)?.data, textOf(300));
});
