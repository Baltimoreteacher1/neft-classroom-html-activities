// Every vocabulary word the Practice Lab can pop up has a picture and alt text, and the shipped map is current.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { build, collect, OUT_PATH } from "./build-lab-term-pictures.mjs";

test("every lab vocabulary word has a picture", () => {
  const { out, problems } = build();
  assert.deepEqual(problems, []);
  assert.equal(Object.keys(out).length, collect().words.size);
});

test("content/term-pictures.json is up to date", () => {
  const { out } = build();
  assert.equal(readFileSync(OUT_PATH, "utf8"), `${JSON.stringify(out)}\n`);
});
