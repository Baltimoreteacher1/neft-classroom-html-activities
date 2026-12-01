import assert from "node:assert/strict";
import test from "node:test";
import { extractPdfText, readUpload } from "../access-practice-lab/src/create/upload.js";

function fakePdf(lines, numPages = 1) {
  return {
    GlobalWorkerOptions: {},
    getDocument({ data, isEvalSupported }) {
      assert.ok(data instanceof Uint8Array);
      assert.equal(isEvalSupported, false);
      return {
        promise: Promise.resolve({
          numPages,
          async getPage() {
            return {
              async getTextContent() {
                return {
                  items: lines.map((str, i) => ({ str, transform: [1, 0, 0, 1, 0, 100 - i * 10] })),
                };
              },
            };
          },
          async destroy() {},
        }),
      };
    },
  };
}

test("PDF text extraction respects page limit and releases the parsed document", async () => {
  let pages = 0;
  let destroyed = false;
  const pdfjs = {
    getDocument() {
      return {
        promise: Promise.resolve({
          numPages: 20,
          async getPage() {
            pages += 1;
            return {
              async getTextContent() {
                return { items: [{ str: `Page ${pages}`, transform: [1, 0, 0, 1, 0, 100] }] };
              },
            };
          },
          async destroy() {
            destroyed = true;
          },
        }),
      };
    },
  };
  const result = await extractPdfText(new Uint8Array([1]), { pdfjs });
  assert.equal(pages, 10);
  assert.equal(result.text.split("\n").length, 10);
  assert.equal(result.truncated, true);
  assert.equal(destroyed, true);
});

test("Create reads digital PDF text locally into the existing reviewable activity pipeline", async () => {
  const previous = globalThis.pdfjsLib;
  globalThis.pdfjsLib = fakePdf([
    "1. Which number is prime?",
    "a) 4",
    "*b) 7",
    "c) 9",
    "",
    "2. What is 6 x 7?",
    "a) 36",
    "*b) 42",
    "c) 48",
  ]);
  try {
    const result = await readUpload({
      name: "practice.pdf",
      bytes: new Uint8Array([37, 80, 68, 70]),
    });
    assert.equal(result.ok, true);
    assert.equal(result.activity.title, "practice");
    assert.equal(result.activity.blocks.filter((block) => block.type === "question").length, 2);
  } finally {
    if (previous === undefined) delete globalThis.pdfjsLib;
    else globalThis.pdfjsLib = previous;
  }
});

test("scanned or textless PDFs receive a clear bilingual explanation", async () => {
  const previous = globalThis.pdfjsLib;
  globalThis.pdfjsLib = fakePdf([]);
  try {
    const result = await readUpload({ name: "scan.pdf", bytes: new Uint8Array([37, 80, 68, 70]) });
    assert.equal(result.ok, false);
    assert.match(result.error.en, /scanned PDFs are not supported/i);
    assert.match(result.error.es, /PDF escaneados/i);
  } finally {
    if (previous === undefined) delete globalThis.pdfjsLib;
    else globalThis.pdfjsLib = previous;
  }
});

test("truncated PDF imports show a teacher review notice", async () => {
  const previous = globalThis.pdfjsLib;
  globalThis.pdfjsLib = fakePdf(["1. Which number is prime?", "a) 4", "*b) 7", "c) 9"], 11);
  try {
    const result = await readUpload({
      name: "long-practice.pdf",
      bytes: new Uint8Array([37, 80, 68, 70]),
    });
    assert.equal(result.ok, true);
    assert.ok(result.review.some((message) => /first 10 pages/i.test(message.en)));
  } finally {
    if (previous === undefined) delete globalThis.pdfjsLib;
    else globalThis.pdfjsLib = previous;
  }
});

test("PDF uploads keep the existing 5 MB guard", async () => {
  const result = await readUpload({
    name: "large.pdf",
    bytes: new Uint8Array(5 * 1024 * 1024 + 1),
  });
  assert.equal(result.ok, false);
  assert.match(result.error.en, /larger than 5 MB/);
});
