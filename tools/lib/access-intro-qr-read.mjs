// Reads QR codes out of PNG images with jsQR, a pure-JS decoder independent of shared/qr/qr-code.mjs, so "the
// encoder works" is proved by a scanner and not by itself. Used by the introduction guide tests on the QR PNG and
// on rasterized pages of the PDFs and Word files. Runs anywhere Node runs (it used to need macOS CoreImage).
// Each image is scanned whole and then in overlapping tiles, so a page with one small QR still decodes.
import { readFileSync } from "node:fs";
import jsQR from "jsqr";
import { PNG } from "pngjs";

function scan(data, width, height) {
  const hit = jsQR(data, width, height, { inversionAttempts: "attemptBoth" });
  return hit?.data || null;
}

function decode(path) {
  const { data, width, height } = PNG.sync.read(readFileSync(path));
  const pixels = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
  const whole = scan(pixels, width, height);
  if (whole) return [whole];
  // A page with one QR among text: scan overlapping tiles.
  const found = new Set();
  const tile = Math.max(240, Math.floor(Math.min(width, height) / 2));
  const step = Math.floor(tile / 2);
  for (let y = 0; y < height; y += step)
    for (let x = 0; x < width; x += step) {
      const w = Math.min(tile, width - x);
      const h = Math.min(tile, height - y);
      if (w < 60 || h < 60) continue;
      const crop = new Uint8ClampedArray(w * h * 4);
      for (let row = 0; row < h; row++)
        crop.set(
          pixels.subarray(((y + row) * width + x) * 4, ((y + row) * width + x + w) * 4),
          row * w * 4,
        );
      const text = scan(crop, w, h);
      if (text) found.add(text);
    }
  return [...found];
}

/** { path: [decoded strings] } for each PNG. */
export function readQrCodes(pngPaths) {
  const result = {};
  for (const path of pngPaths) {
    try {
      result[path] = decode(path);
    } catch {
      result[path] = [];
    }
  }
  return result;
}
