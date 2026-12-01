// Vocabulary Academy PDF generator: the standalone document must carry every design token and font the print
// stylesheet reads. The on-site print route inherits them from ds.css; the generator builds a page of its own, and
// it used to omit them, so the PDFs lost the fill-in-the-blank underline (var(--ink) undefined made the whole
// border declaration invalid), the page tints and rules, and fell back to Times because the shipped font is no longer Atkinson.
//   node --test tools/vocab-academy-pdf-tokens.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fontCss, printCss, tokenCss } from "./generate-vocab-academy-pdfs.mjs";

const doc = `${fontCss()}\n${tokenCss()}\n${printCss()}`;
const defined = new Set([...doc.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));

test("every custom property the print stylesheet reads is defined in the standalone document", () => {
  const used = new Set(
    [...printCss().matchAll(/var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)/g)].map((m) => m[1]),
  );
  // --va-* belong to the on-screen toolbar (.vap-toolbar is no-print); --step is set inline per passage line by lines.js.
  const screenOnly = (v) => v.startsWith("--va-") || v === "--step";
  const missing = [...used].filter((v) => !screenOnly(v) && !defined.has(v));
  assert.deepEqual(missing, [], `undefined in the generated PDF document: ${missing.join(", ")}`);
});

test("the fonts the tokens name are embedded, not left to system fallback", () => {
  const ds = readFileSync(new URL("../access-practice-lab/ds.css", import.meta.url), "utf8");
  const stack = /--font:\s*"([^"]+)"/.exec(ds)[1];
  assert.match(fontCss(), new RegExp(`font-family:\\s*"${stack}"`), `${stack} @font-face missing`);
  const display = /--font-display:\s*"([^"]+)"/.exec(ds)[1];
  assert.match(
    fontCss(),
    new RegExp(`font-family:\\s*"${display}"`),
    `${display} @font-face missing`,
  );
});

test("fonts are inlined as data: URIs (a file:// font is refused from a setContent page)", () => {
  assert.doesNotMatch(fontCss(), /url\(file:/);
  assert.match(fontCss(), /url\(data:font\/woff2;base64,/);
});
