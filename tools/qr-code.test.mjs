/**
 * The take-home sheet's QR code must scan. This reads a module matrix back with an independent path (format bits ->
 * mask -> zig-zag codewords -> Reed-Solomon syndromes -> byte-mode text) and requires it to return the text that went
 * in, for every lesson URL and every mask. A decoder is the only honest proof of an encoder: `engine/core/qr-mini.js`
 * "worked" for years and its output does not decode (CoreImage, 2026-10-28).
 * Run on a Mac, `swift` + CoreImage CIDetector was used once over all 166 lesson URLs rendered through resvg: 166/166.
 */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { interactiveUrl } from "../scripts/lib/lesson-identity.mjs";
import { MAX_BYTES, qrModules, qrSvg } from "../shared/qr/qr-code.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";
import { decodeQr as decode } from "./lib/qr-decode.mjs";

const ids = readdirSync(join(REPO_ROOT, "data", "family-homework-notes")).map((f) =>
  f.slice(0, -5),
);
assert.ok(ids.length >= 160, `expected every family lesson, found ${ids.length}`);
for (const id of ids) {
  const url = interactiveUrl(id);
  assert.equal(decode(qrModules(url)), url, `QR for ${id} does not read back`);
}

// the decoder must be able to fail: a flipped data module breaks the syndrome check
const flipped = qrModules(interactiveUrl("4-5")).map((row) => row.slice());
const last = flipped.length - 1;
flipped[last][last] = !flipped[last][last];
assert.throws(() => decode(flipped), /syndrome|byte mode/, "a corrupted QR must not decode");

assert.throws(() => qrModules("x".repeat(MAX_BYTES + 1)), /does not fit/);
assert.match(qrSvg("https://example.com", { px: 80 }), /^<svg [^>]*width="80"/);
console.log(
  `qr-code.test: ${ids.length} lesson URLs encode and read back; corruption is detected.`,
);
