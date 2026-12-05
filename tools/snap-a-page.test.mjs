/**
 * Snap a Page (access-practice-lab/src/snap/snap-core.js and src/views/snap-a-page.js).
 * Part 1: pure logic with deliberately bad inputs (a text file named .png, empty and oversize files, a header that
 * claims a 70,000-pixel-wide image, NaN sizes, garbage and hostile OCR text, a glossary with unreviewed Spanish).
 * Part 2: the view in jsdom with the camera and the OCR replaced by stand-ins: success, cancel followed by a late result,
 * two files back to back, hostile text, clear and leave, Spanish mode, the flag switched off.
 * Part 3: the privacy promise. The only requests are the flag check and the word list, and nothing touches
 * localStorage, sessionStorage, IndexedDB, XMLHttpRequest or sendBeacon; the sources hold no host names or storage calls.
 * The real OCR runs in tools/snap-a-page-e2e.mjs.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const core = await import(join(LAB, "src/snap/snap-core.js"));
const {
  buildGlossaryIndex,
  checkImageFile,
  confidenceHint,
  fitSize,
  MAX_FILE_BYTES,
  MAX_OCR_PIXELS,
  MAX_OCR_SIDE,
  normalizeOcrText,
  ocrQuality,
  pickVocabulary,
  readDimensions,
  scanFile,
  SnapError,
  sniffImageType,
} = core;

// ---------------------------------------------------------------------------------------- synthetic image headers
const bytes = (...parts) => Uint8Array.from(parts.flat());
const be32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const le16 = (n) => [n & 255, (n >> 8) & 255];
const le32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
const ascii = (s) => [...s].map((c) => c.charCodeAt(0));
const png = (w, h) =>
  bytes(
    [0x89, ...ascii("PNG"), 13, 10, 26, 10],
    be32(13),
    ascii("IHDR"),
    be32(w),
    be32(h),
    [8, 2, 0, 0, 0],
    new Array(32).fill(0),
  );
const jpeg = (w, h) =>
  bytes(
    [0xff, 0xd8, 0xff, 0xe0, 0, 16, ...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0],
    [
      0xff,
      0xc0,
      0,
      17,
      8,
      (h >> 8) & 255,
      h & 255,
      (w >> 8) & 255,
      w & 255,
      3,
      1,
      0x22,
      0,
      2,
      0x11,
      1,
      3,
      0x11,
      1,
    ],
    new Array(16).fill(0),
  );
const gif = (w, h) => bytes(ascii("GIF89a"), le16(w), le16(h), new Array(16).fill(0));
const bmp = (w, h) =>
  bytes([0x42, 0x4d], new Array(16).fill(0), le32(w), le32(h), new Array(16).fill(0));
const webpX = (w, h) =>
  bytes(
    ascii("RIFF"),
    le32(30),
    ascii("WEBP"),
    ascii("VP8X"),
    le32(10),
    [0, 0, 0, 0],
    [(w - 1) & 255, ((w - 1) >> 8) & 255, ((w - 1) >> 16) & 255],
    [(h - 1) & 255, ((h - 1) >> 8) & 255, ((h - 1) >> 16) & 255],
    new Array(8).fill(0),
  );
const webpL = (w, h) => {
  const v = (w - 1) | ((h - 1) << 14);
  return bytes(
    ascii("RIFF"),
    le32(30),
    ascii("WEBP"),
    ascii("VP8L"),
    le32(10),
    [0x2f],
    le32(v),
    new Array(8).fill(0),
  );
};
const heic = () => bytes([0, 0, 0, 24], ascii("ftypheic"), new Array(16).fill(0));
const asFile = (u8, name = "page.png", type = "image/png") => new File([u8], name, { type });

// ------------------------------------------------------------------------------------------------ part 1: pure logic
test("sniffImageType trusts the first bytes, not the name or MIME type", () => {
  assert.equal(sniffImageType(png(10, 10)), "png");
  assert.equal(sniffImageType(jpeg(10, 10)), "jpeg");
  assert.equal(sniffImageType(gif(10, 10)), "gif");
  assert.equal(sniffImageType(webpX(10, 10)), "webp");
  assert.equal(sniffImageType(bmp(10, 10)), "bmp");
  assert.equal(sniffImageType(heic()), "heic");
  for (const bad of [
    new TextEncoder().encode("hello, this is just text"),
    new Uint8Array(0),
    bytes([0x89, 0x50]),
    bytes(ascii("%PDF-1.7 ...")),
    bytes(ascii("<svg xmlns='http://www.w3.org/2000/svg'/>")),
    null,
    undefined,
  ])
    assert.equal(sniffImageType(bad), null);
});

test("readDimensions reads each format and refuses a header it cannot read", () => {
  assert.deepEqual(readDimensions(png(640, 480), "png"), { width: 640, height: 480 });
  assert.deepEqual(readDimensions(jpeg(3024, 4032), "jpeg"), { width: 3024, height: 4032 });
  assert.deepEqual(readDimensions(gif(300, 200), "gif"), { width: 300, height: 200 });
  assert.deepEqual(readDimensions(bmp(120, 90), "bmp"), { width: 120, height: 90 });
  assert.deepEqual(readDimensions(webpX(800, 600), "webp"), { width: 800, height: 600 });
  assert.deepEqual(readDimensions(webpL(800, 600), "webp"), { width: 800, height: 600 });
  assert.equal(readDimensions(png(0, 50), "png"), null, "zero width");
  assert.equal(readDimensions(bytes(0xff, 0xd8, 0xff), "jpeg"), null, "truncated jpeg");
  assert.equal(readDimensions(new Uint8Array(0), "png"), null);
  assert.equal(readDimensions(png(5, 5), "tiff"), null);
});

test("checkImageFile rejects what is not a usable picture, with a code for each", async () => {
  const reject = async (file, code) =>
    await assert.rejects(
      () => checkImageFile(file),
      (e) => e instanceof SnapError && e.code === code,
      `expected ${code}`,
    );
  await reject(null, "not-a-file");
  await reject({ size: 10 }, "not-a-file");
  await reject(asFile(new Uint8Array(0)), "empty");
  await reject(
    asFile(new TextEncoder().encode("this is a plain text file"), "worksheet.png", "image/png"),
    "not-image",
  );
  await reject(asFile(bytes(ascii("%PDF-1.4 fake")), "page.jpg", "image/jpeg"), "not-image");
  await reject(asFile(heic(), "IMG_0001.HEIC", "image/heic"), "heic");
  await reject(asFile(png(70000, 70000)), "too-many-pixels");
  await reject(asFile(png(0, 0)), "unreadable");
  await reject(
    asFile(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0), "cut.jpg", "image/jpeg"),
    "unreadable",
  );
  const huge = {
    size: MAX_FILE_BYTES + 1,
    slice: () => assert.fail("must not read an oversize file"),
  };
  await reject(huge, "too-big");
  assert.deepEqual(await checkImageFile(asFile(png(1200, 1600))), {
    kind: "png",
    width: 1200,
    height: 1600,
  });
  assert.deepEqual(await checkImageFile(asFile(jpeg(4000, 3000), "p.jpg", "image/jpeg")), {
    kind: "jpeg",
    width: 4000,
    height: 3000,
  });
});

test("fitSize keeps every size inside the safe maximum and rejects nonsense", () => {
  const big = fitSize(6000, 4000);
  assert.ok(
    Math.max(big.width, big.height) <= MAX_OCR_SIDE && big.width * big.height <= MAX_OCR_PIXELS,
    JSON.stringify(big),
  );
  assert.equal(big.scaled, true);
  const same = fitSize(1200, 1600);
  assert.deepEqual([same.width, same.height, same.scaled, same.small], [1200, 1600, false, false]);
  assert.equal(fitSize(500, 400).small, true);
  const sliver = fitSize(20000, 3);
  assert.ok(sliver.width <= MAX_OCR_SIDE && sliver.height >= 1);
  const tiny = fitSize(1, 1);
  assert.deepEqual([tiny.width, tiny.height], [1, 1]);
  assert.ok(fitSize(63_000_000 / 7000, 7000).width * 7000 <= 64_000_000);
  for (const [w, h] of [
    [Number.NaN, 10],
    [10, Number.POSITIVE_INFINITY],
    [0, 10],
    [-5, 10],
    ["a", 10],
    [undefined, 10],
    [9000, 9000],
  ])
    assert.throws(() => fitSize(w, h), SnapError, `${w}x${h}`);
});

test("normalizeOcrText joins wrapped lines, keeps lists, and removes hostile characters", () => {
  assert.equal(
    normalizeOcrText("The plants need sun-\nlight to grow and\nmake food."),
    "The plants need sunlight to grow and make food.",
  );
  assert.equal(
    normalizeOcrText("Read the text.\n\n1. Name the parts.\n2. Draw a plant."),
    "Read the text.\n\n1. Name the parts.\n2. Draw a plant.",
  );
  assert.equal(normalizeOcrText("Hello‮ world\u0000​!\r\n\r\n\r\n\r\nNext"), "Hello world!\n\nNext");
  assert.equal(normalizeOcrText("|||\n~~ ;;\nReal words here.\n---"), "Real words here.");
  assert.equal(normalizeOcrText(null), "");
  assert.equal(normalizeOcrText(undefined), "");
  const hostile = '<img src=x onerror="alert(1)"> and <script>alert(2)</script>';
  assert.equal(
    normalizeOcrText(hostile),
    hostile,
    "markup stays as text; escaping happens where it is shown",
  );
  assert.ok(
    normalizeOcrText("word ".repeat(20000)).length > 90000,
    "a very long text is kept whole",
  );
});

test("ocrQuality tells empty, garbage and usable text apart", () => {
  assert.equal(ocrQuality("").state, "empty");
  assert.equal(ocrQuality("   \n\t ").state, "empty");
  assert.equal(ocrQuality("|||| ~~~ ;;; `` 12 99 --").state, "empty");
  assert.equal(ocrQuality("xkq zzzzt bnmrt qwrtp fghjk lmnbv").state, "garbage");
  assert.equal(ocrQuality("a").state, "garbage");
  assert.equal(ocrQuality("#@$%^& l1l1 |_| ~~ b b b").state, "garbage");
  const ok = ocrQuality("The water cycle moves water from the ocean to the sky and back again.");
  assert.equal(ok.state, "ok");
  assert.ok(ok.words >= 12);
});

test("confidenceHint accepts only a real number and bands it", () => {
  assert.equal(confidenceHint(undefined), null);
  assert.equal(confidenceHint(Number.NaN), null);
  assert.equal(confidenceHint("90"), null);
  assert.deepEqual(confidenceHint(91.4), { pct: 91, band: "clear" });
  assert.deepEqual(confidenceHint(70), { pct: 70, band: "mixed" });
  assert.deepEqual(confidenceHint(12), { pct: 12, band: "fuzzy" });
  assert.deepEqual(confidenceHint(500), { pct: 100, band: "clear" });
  assert.deepEqual(confidenceHint(-40), { pct: 0, band: "fuzzy" });
});

test("the glossary index keeps Spanish only for an entry marked reviewed, and ignores malformed rows", () => {
  const index = buildGlossaryIndex([
    { term: "Evaporation", def: "water turning into gas", es: "evaporación" },
    { term: "condense", def: "turn from gas to liquid", es: "condensar", reviewStatus: "reviewed" },
    { term: "", def: "x" },
    { term: "noDef" },
    null,
    "text",
    { term: "evaporation", def: "duplicate ignored" },
  ]);
  assert.equal(index.size, 2);
  assert.deepEqual(index.get("evaporation"), { def: "water turning into gas" });
  assert.deepEqual(index.get("condense"), { def: "turn from gas to liquid", es: "condensar" });
  assert.equal(buildGlossaryIndex(null).size, 0);
  assert.equal(buildGlossaryIndex("nope").size, 0);
});

test("pickVocabulary lists subject words first, once each, capped, with meanings where the glossary has them", () => {
  const glossary = buildGlossaryIndex([
    { term: "plant", def: "a living thing that makes food from light" },
  ]);
  const analysis = {
    tier3Words: ["Photosynthesis", "plants", "photosynthesis"],
    tier2Words: ["require", "plants", "", null, "demonstrate"],
  };
  const out = pickVocabulary(analysis, glossary);
  assert.deepEqual(
    out.map((w) => w.word),
    ["photosynthesis", "plants", "require", "demonstrate"],
  );
  assert.deepEqual(
    out.map((w) => w.kind),
    ["subject", "subject", "academic", "academic"],
  );
  assert.equal(out[1].def, "a living thing that makes food from light", "a plural finds its entry");
  assert.equal(out[0].def, undefined);
  assert.equal(pickVocabulary(analysis, glossary, 2).length, 2);
  assert.deepEqual(pickVocabulary(null, null), []);
  assert.deepEqual(pickVocabulary({ tier3Words: "nope" }, null), []);
});

const goodDecode = async () => ({
  canvas: { width: 10, height: 10 },
  width: 10,
  height: 10,
  scaled: false,
  small: false,
});

test("scanFile: success, garbage, and a cancel that arrives before a late result", async () => {
  const okText =
    "The researchers demonstrated that the plants require sunlight.\n\nPhotosynthesis uses chlorophyll.";
  const ok = await scanFile(asFile(png(900, 1200)), {
    decode: goodDecode,
    ocr: async () => ({ text: okText, confidence: 88 }),
  });
  assert.equal(ok.text, okText);
  assert.equal(ok.quality.state, "ok");
  assert.deepEqual(ok.confidence, { pct: 88, band: "clear" });

  const garbage = await scanFile(asFile(png(900, 1200)), {
    decode: goodDecode,
    ocr: async () => ({ text: "|| ~~ ## qzx", confidence: 5 }),
  });
  assert.notEqual(garbage.quality.state, "ok");

  const empty = await scanFile(asFile(png(900, 1200)), {
    decode: goodDecode,
    ocr: async () => ({ text: "", confidence: undefined }),
  });
  assert.equal(empty.quality.state, "empty");
  assert.equal(empty.confidence, null);

  const controller = new AbortController();
  let release;
  const slow = scanFile(asFile(png(900, 1200)), {
    decode: goodDecode,
    signal: controller.signal,
    ocr: () =>
      new Promise((resolve) => {
        release = () => resolve({ text: "late words that must never appear", confidence: 90 });
      }),
  });
  await new Promise((r) => setTimeout(r, 5));
  controller.abort();
  release();
  await assert.rejects(slow, (e) => e instanceof SnapError && e.code === "cancelled");

  await assert.rejects(
    scanFile(asFile(new TextEncoder().encode("not a picture at all"), "x.png"), {
      decode: () => assert.fail("must not decode"),
      ocr: () => assert.fail("must not read"),
    }),
    (e) => e.code === "not-image",
  );
});

test("scanFile clears the canvas it was given, even when the OCR throws", async () => {
  const canvas = { width: 800, height: 600 };
  await assert.rejects(
    scanFile(asFile(png(800, 600)), {
      decode: async () => ({ canvas, width: 800, height: 600 }),
      ocr: async () => {
        throw new SnapError("ocr-failed");
      },
    }),
    SnapError,
  );
  assert.deepEqual([canvas.width, canvas.height], [0, 0]);
});

// -------------------------------------------------------------------------------------------- part 2: the view in jsdom
const spies = [];
function installBrowser(flagOn = true) {
  const dom = new JSDOM(
    `<!doctype html><html lang="en"><head>
       <link rel="stylesheet" href="/access-practice-lab/snap-a-page.css">
       <link rel="stylesheet" href="/access-practice-lab/shared-ui.css">
     </head><body><div id="app"></div></body></html>`,
    { url: "http://127.0.0.1/access-practice-lab/snap-a-page", pretendToBeVisual: true },
  );
  const w = dom.window;
  const calls = { fetch: [], forbidden: [], printed: [] };
  const glossaryText = readFileSync(join(LAB, "content/glossary.json"), "utf8");
  const set = (key, value) =>
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  set("window", w);
  set("document", w.document);
  set("location", w.location);
  set("navigator", w.navigator);
  set("HTMLElement", w.HTMLElement);
  set("fetch", async (url, init = {}) => {
    calls.fetch.push({
      url: String(url),
      method: (init.method || "GET").toUpperCase(),
      body: init.body ?? null,
    });
    if (String(url).includes("/api/flags"))
      return new Response(JSON.stringify({ ok: true, flags: { snap_a_page: flagOn } }), {
        status: 200,
      });
    if (String(url).endsWith("/content/glossary.json"))
      return new Response(glossaryText, { status: 200 });
    return new Response("", { status: 404 });
  });
  // Reading a saved lab preference (the shared header reads the audience mode) is fine; writing anything is not.
  for (const name of ["localStorage", "sessionStorage"]) {
    const store = {
      length: 0,
      getItem: () => null,
      key: () => null,
      setItem: (k) => calls.forbidden.push(`${name}.setItem(${k})`),
      removeItem: (k) => calls.forbidden.push(`${name}.removeItem(${k})`),
      clear: () => calls.forbidden.push(`${name}.clear`),
    };
    for (const target of [globalThis, w])
      Object.defineProperty(target, name, { configurable: true, get: () => store });
  }
  for (const name of ["indexedDB", "XMLHttpRequest", "WebSocket"]) {
    const trap = () => {
      calls.forbidden.push(name);
      throw new Error(`${name} must not be used`);
    };
    for (const target of [globalThis, w])
      Object.defineProperty(target, name, { configurable: true, get: trap });
  }
  Object.defineProperty(w.navigator, "sendBeacon", {
    configurable: true,
    value: () => {
      calls.forbidden.push("sendBeacon");
    },
  });
  Object.defineProperty(w.navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (t) => {
        calls.copied = t;
      },
    },
  });
  w.print = () => calls.printed.push(w.document.getElementById("sheetPrint")?.innerHTML ?? "");
  spies.push(calls);
  return { dom, w, calls, doc: w.document };
}

const view = await import(join(LAB, "src/views/snap-a-page.js"));
const ctxFor = (lang = "en") => ({ prefs: { lang }, route: { view: "snap-a-page" } });
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, label) => {
  for (let i = 0; i < 200; i++) {
    if (fn()) return;
    await wait(10);
  }
  assert.fail(`timed out waiting for ${label}`);
};
const toMarkup = async (out) => (await import(join(LAB, "src/util.js"))).toHtml(out.html);

async function open(lang = "en", flagOn = true) {
  const env = installBrowser(flagOn);
  const ctx = ctxFor(lang);
  const out = await view.render(ctx);
  const root = env.doc.getElementById("app");
  root.innerHTML = await toMarkup(out);
  view.mount(root, ctx);
  const choose = async (file, which = 1) => {
    const input = root.querySelectorAll("[data-sp-file]")[which];
    Object.defineProperty(input, "files", { configurable: true, value: [file] });
    input.dispatchEvent(new env.w.Event("change", { bubbles: true }));
  };
  const q = (s) => root.querySelector(s);
  return { ...env, ctx, root, choose, q, close: () => view.unmount() };
}

const HARD =
  "The researchers demonstrated that the plants require sunlight. They utilize water too, notwithstanding considerable environmental variability. Photosynthesis uses chlorophyll.";

test("the page offers a camera input and a plain one, a labelled box, and the privacy line", async () => {
  const s = await open();
  const inputs = [...s.root.querySelectorAll("[data-sp-file]")];
  assert.equal(inputs.length, 2);
  assert.equal(inputs[0].getAttribute("capture"), "environment");
  assert.equal(inputs[1].getAttribute("capture"), null);
  assert.ok(inputs.every((i) => i.accept === "image/*"));
  assert.ok(s.q("label[for=sp-text]"), "the text box has a label");
  assert.match(s.q("[data-sp-privacy]").textContent, /Nothing leaves this device/);
  assert.match(s.root.textContent, /Check the scan against the page/);
  assert.equal(s.q("[data-sp-cancel]").hidden, true);
  assert.match(s.q("[data-sp-level]").textContent, /Add a page or type/);
  s.close();
});

test("a scan fills the box and the three checks; editing the box updates them; nothing is stored or sent", async () => {
  const s = await open();
  view.hooks.decode = goodDecode;
  view.hooks.ocr = async () => ({ text: HARD, confidence: 82 });
  await s.choose(asFile(png(900, 1200)));
  await until(() => s.q("[data-sp-text]").value === HARD, "text in the box");
  await until(() => s.q("[data-sp-simple] textarea"), "simpler version");
  assert.match(s.q("[data-sp-conf]").textContent, /about 82%/);
  assert.ok(s.q("[data-sp-level] .lp-level-chip"), "the shared level chip is shown");
  assert.match(
    s.q("[data-sp-level]").textContent,
    /reads closer to level|fits level|above level 6/,
  );
  assert.match(s.q("[data-sp-vocab]").textContent, /photosynthesis/i);
  assert.match(s.q("[data-sp-vocab]").textContent, /Spanish translations are not shown/);
  assert.match(s.q("[data-sp-simple-text]").value, /showed that the plants need sunlight/);
  assert.ok(
    !/\bscore\b/i.test(s.q("[data-sp-level]").textContent.replace(/not a score/gi, "")),
    "never framed as a score",
  );
  // The teacher edits a word; the checks follow the box, not the scan.
  const box = s.q("[data-sp-text]");
  box.value = "The cat sat on the mat. It was warm.";
  box.dispatchEvent(new s.w.Event("input", { bubbles: true }));
  await until(() => /fits level/.test(s.q("[data-sp-level]").textContent), "level re-check");
  s.q("[data-sp-target]").value = "1";
  s.q("[data-sp-target]").dispatchEvent(new s.w.Event("change", { bubbles: true }));
  await until(
    () => s.q("[data-sp-level] .lp-level-chip")?.textContent.includes("1"),
    "target change",
  );
  // Copy and print go through the page and the print sheet, not the network.
  box.value = HARD;
  box.dispatchEvent(new s.w.Event("input", { bubbles: true }));
  await until(() => s.q("[data-sp-copy=simple]"), "copy button");
  s.q("[data-sp-copy=simple]").click();
  await until(() => s.calls.copied, "copied");
  assert.match(s.calls.copied, /plants need sunlight/);
  s.q("[data-sp-print=simple]").click();
  assert.equal(s.calls.printed.length, 1);
  assert.match(s.calls.printed[0], /Teacher draft/);
  assert.deepEqual(s.calls.forbidden, []);
  const allowed = s.calls.fetch.every(
    (f) =>
      f.method === "GET" &&
      f.body === null &&
      (f.url.includes("/api/flags") || f.url.endsWith("/content/glossary.json")),
  );
  assert.ok(allowed, JSON.stringify(s.calls.fetch));
  s.close();
});

test("a file that is not a picture, and garbage OCR, give a plain message and leave the box alone", async () => {
  const s = await open();
  view.hooks.decode = goodDecode;
  view.hooks.ocr = async () => ({ text: "|| ~~ qzx ##", confidence: 3 });
  s.q("[data-sp-text]").value = "My own typed text.";
  await s.choose(asFile(new TextEncoder().encode("I am a text file renamed .png"), "scan.png"));
  await until(() => /not a picture/.test(s.q("[data-sp-status]").textContent), "bad file message");
  assert.equal(s.q("[data-sp-text]").value, "My own typed text.");
  assert.equal(s.q("[data-sp-preview]").children.length, 0);
  await s.choose(asFile(png(900, 1200)));
  await until(() => /readable words/.test(s.q("[data-sp-status]").textContent), "garbage message");
  assert.equal(s.q("[data-sp-text]").value, "My own typed text.");
  view.hooks.ocr = async () => ({ text: "   ", confidence: 0 });
  await s.choose(asFile(png(900, 1200)));
  await until(() => /No text was found/.test(s.q("[data-sp-status]").textContent), "empty message");
  s.close();
});

test("cancel during the read keeps a late result out of the box", async () => {
  const s = await open();
  view.hooks.decode = goodDecode;
  let release;
  view.hooks.ocr = () =>
    new Promise((resolve) => {
      release = () => resolve({ text: HARD, confidence: 90 });
    });
  await s.choose(asFile(png(900, 1200)));
  await until(() => !s.q("[data-sp-cancel]").hidden, "cancel button");
  await until(() => s.q("[data-sp-preview] canvas"), "a small preview drawn from memory");
  s.q("[data-sp-cancel]").click();
  await until(() => s.q("[data-sp-cancel]").hidden, "idle again");
  release();
  await wait(60);
  assert.equal(s.q("[data-sp-text]").value, "");
  assert.match(s.q("[data-sp-status]").textContent, /Cancelled/);
  assert.equal(s.q("[data-sp-preview]").children.length, 0);
  s.close();
});

test("choosing a second file while the first is reading: only the second result is used", async () => {
  const s = await open();
  view.hooks.decode = goodDecode;
  const releases = [];
  view.hooks.ocr = () =>
    new Promise((resolve) => releases.push((text) => resolve({ text, confidence: 80 })));
  await s.choose(asFile(png(900, 1200)));
  await until(() => releases.length === 1, "first read started");
  await s.choose(asFile(png(900, 1200)));
  await until(() => releases.length === 2, "second read started");
  releases[1]("The second page is about rivers and mountains in the north.");
  await until(() => /second page/.test(s.q("[data-sp-text]").value), "second result");
  releases[0]("The first page was stale and must not appear anywhere.");
  await wait(60);
  assert.match(s.q("[data-sp-text]").value, /second page/);
  assert.ok(!s.root.textContent.includes("stale"));
  s.close();
});

test("hostile text from a page stays text in the box, the lists and the printout", async () => {
  const s = await open();
  const evil =
    'Photosynthesis uses chlorophyll in the leaves of every green plant. <img src=x onerror="window.__pwned=1"> The researchers demonstrated it with water and light <script>window.__pwned=2</script> and "quoted" words & more.';
  view.hooks.decode = goodDecode;
  view.hooks.ocr = async () => ({ text: evil, confidence: 70 });
  await s.choose(asFile(png(900, 1200)));
  await until(
    () =>
      s.q("[data-sp-text]").value !== "" ||
      /readable words/.test(s.q("[data-sp-status]").textContent),
    "scan finished",
  );
  assert.equal(s.q("[data-sp-text]").value, evil, s.q("[data-sp-status]").textContent);
  await until(() => s.q("[data-sp-vocab] ul"), "key words painted");
  assert.equal(
    s.root.querySelectorAll("img, script").length,
    0,
    "no element was created from page text",
  );
  assert.equal(s.w.__pwned, undefined);
  const copyBtn = s.q("[data-sp-print=vocab]");
  if (copyBtn) {
    copyBtn.click();
    assert.ok(!/<img|<script/i.test(s.calls.printed.at(-1)), "print markup is escaped");
  }
  s.close();
});

test("text over the engine limit says so; clear empties everything; leaving the page drops it all", async () => {
  const s = await open();
  const long = `${HARD} `.repeat(60);
  const box = s.q("[data-sp-text]");
  box.value = long;
  box.dispatchEvent(new s.w.Event("input", { bubbles: true }));
  await until(
    () => /read only the first 6,000/.test(s.q("[data-sp-count]").textContent),
    "limit note",
  );
  await until(
    () => s.q("[data-sp-simple] textarea") || s.q("[data-sp-simple]").textContent.length > 30,
    "checks",
  );
  s.q("[data-sp-clear]").click();
  await until(() => box.value === "", "cleared");
  assert.match(s.q("[data-sp-level]").textContent, /Add a page or type/);
  assert.match(s.q("[data-sp-status]").textContent, /Nothing is kept/);
  box.value = "Some text before leaving.";
  box.dispatchEvent(new s.w.Event("input", { bubbles: true }));
  view.unmount();
  const again = await view.render(ctxFor());
  assert.ok(
    !(await toMarkup(again)).includes("Some text before leaving"),
    "state was cleared on unmount",
  );
  assert.deepEqual(s.calls.forbidden, []);
});

test("Spanish mode shows Spanish interface text and keeps the page text English", async () => {
  const s = await open("es");
  assert.match(s.q("[data-sp-privacy]").textContent, /Nada sale de este dispositivo/);
  assert.match(s.root.textContent, /Revisión del nivel de lectura/);
  assert.equal(s.q("[data-sp-text]").getAttribute("lang"), "en");
  s.close();
});

test("with the flag off the page says the tool is off and offers no file input", async () => {
  const s = await open("en", false);
  assert.match(s.root.textContent, /turned off/);
  assert.equal(s.root.querySelectorAll("[data-sp-file]").length, 0);
  s.close();
});

// ------------------------------------------------------------------------------------- part 3: the privacy promise
test("the sources hold no host names, storage calls, network calls or speech and camera APIs", () => {
  for (const file of ["src/snap/snap-core.js", "src/views/snap-a-page.js"]) {
    const code = readFileSync(join(LAB, file), "utf8");
    for (const [name, re] of Object.entries({
      host: /https?:\/\/|wss?:\/\//i,
      "api route": /["'`]\/api\//,
      localStorage: /localStorage/,
      sessionStorage: /sessionStorage/,
      indexedDB: /indexedDB/,
      fetch: /\bfetch\s*\(/,
      xhr: /XMLHttpRequest/,
      beacon: /sendBeacon/,
      websocket: /WebSocket/,
      "camera or microphone": /getUserMedia|webkitSpeechRecognition|SpeechRecognition/,
      "image upload": /FormData|\.toBlob\(|\.toDataURL\(/,
    }))
      assert.ok(!re.test(code), `${file} contains ${name}`);
  }
  const core = readFileSync(join(LAB, "src/snap/snap-core.js"), "utf8");
  assert.match(core, /cacheMethod: "none"/, "the OCR must not cache its data in IndexedDB");
  assert.match(core, /workerPath/);
  assert.match(core, /corePath/);
  assert.match(core, /langPath/);
});

test("no purple, violet or indigo in the stylesheet", () => {
  const css = readFileSync(join(LAB, "snap-a-page.css"), "utf8");
  assert.ok(!/purple|violet|indigo|magenta/i.test(css));
});
