// The readiness practice packet is a student download, so it must not carry the answers. The key
// lives in a second file whose name the middleware gate refuses without the teacher password.
//
// Usage: node tools/readiness-docx-keys.test.mjs

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import JSZip from "jszip";
import { onRequest } from "../functions/_middleware.js";
import { listLessonDirs } from "./lib/curriculum-source.mjs";

const ROOT = new URL("../", import.meta.url);
const file = (path) => new URL(path, ROOT);
const LESSONS = listLessonDirs().filter((id) =>
  existsSync(file(`lessons/${id}/readiness/practice.docx`)),
);
const KEY_WORDS = /answer key|teacher key|clave de respuestas/i;

async function textOf(path) {
  const zip = await JSZip.loadAsync(readFileSync(file(path)));
  const xml = await zip.file("word/document.xml").async("string");
  return xml.replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "");
}

test("every readiness packet is found", () => {
  assert.ok(LESSONS.length >= 78, `only ${LESSONS.length} packets`);
});

test("no student packet carries an answer key", async () => {
  const leaking = [];
  for (const id of LESSONS) {
    if (KEY_WORDS.test(await textOf(`lessons/${id}/readiness/practice.docx`))) leaking.push(id);
  }
  assert.deepEqual(leaking, []);
});

test("each packet has a teacher key with one answer for every item", async () => {
  for (const id of LESSONS) {
    const path = `lessons/${id}/readiness/practice-answer-key.docx`;
    assert.ok(existsSync(file(path)), `${path} is missing`);
    const text = await textOf(path);
    assert.match(text, KEY_WORDS, path);
    const data = JSON.parse(readFileSync(file(`scripts/readiness/data/${id}.json`), "utf8"));
    const items = data.tiers.reduce((n, tier) => n + tier.items.length, data.exit.length);
    const answers = text.split("\n").filter((line) => /^\d+\. \S/.test(line));
    assert.equal(answers.length, items, `${path}: answers`);
  }
});

test("the site refuses the key and serves the packet", async () => {
  const statusFor = async (path) => {
    const response = await onRequest({
      request: new Request(`https://eduwonderlab.com${path}`),
      env: { SITE_PASSWORD: "test-only" },
      next: async () => new Response("file", { status: 200 }),
      waitUntil() {},
    });
    return response.status;
  };
  for (const id of LESSONS) {
    const base = `/lessons/${id}/readiness/`;
    assert.equal(await statusFor(`${base}practice-answer-key.docx`), 401, `${base} key`);
    assert.equal(await statusFor(`${base}practice.docx`), 200, `${base} packet`);
  }
});
