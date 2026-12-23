#!/usr/bin/env node
/**
 * Removing a vocabulary card once reordered problems on the 3-3 family page and
 * dropped two notes blanks. Saved answers are keyed by position, so earlier work
 * landed on the wrong question. The fixture holds the order as it was at the
 * commit named inside it.
 */
/* Word cards load from a shared file, so the signature reads that file too. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { homeworkSignature, notesSignature } from "./lib/saved-work-signature.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const loadShared = (name) => readFileSync(join(ROOT, "assets", "homework", name), "utf8");
const fixture = JSON.parse(
  readFileSync(join(ROOT, "tools", "fixtures", "saved-work-order.json"), "utf8"),
);

for (const [path, expected] of Object.entries(fixture.pages)) {
  test(`${path} keeps the order saved work is keyed by`, () => {
    const html = readFileSync(join(ROOT, path), "utf8");
    const actual = path.endsWith("homework.html")
      ? homeworkSignature(html, loadShared)
      : notesSignature(html);
    assert.deepEqual(actual, expected);
  });
}
