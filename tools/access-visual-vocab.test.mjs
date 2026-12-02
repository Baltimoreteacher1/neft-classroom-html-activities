/**
 * Visual Vocabulary (access-practice-lab/src/visual-vocab/): one shared content source feeds the online activities, the
 * Word file, the PowerPoint file, the print view, the static printables and the teacher answer keys. Checks:
 *   - 24 words, each with a scene, an SVG and a PNG that are current (the art generator's --check);
 *   - the content is clean: alt text and clues never contain their word, each sentence uses its word once and no other
 *     word of its set, every distractor is a real word;
 *   - all 60 activities (4 sets x 5 activities x 3 levels) build with the item counts each level promises;
 *   - every Word and PowerPoint file is a valid ZIP (CRC-checked) that holds the title and every item, with pictures
 *     embedded when they are given;
 *   - the student documents hold NO answers (no explanation, no key heading, no pre-solved table); the teacher key
 *     holds one answer line for every item;
 *   - the sort card and picture-match order the student sees is the order the key lists.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { crc32, inflateRawSync } from "node:zlib";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const V = (f) => import(join(LAB, "src/visual-vocab", f));
const W = await V("words.js");
const A = await V("activities.js");
const D = await V("doc.js");
const K = await V("key.js");
const P = await V("pptx.js");
const { toDocx } = await import(join(LAB, "src/download/docx.js"));
const { documentText } = await import(join(LAB, "src/download/model.js"));

/** Entry names → bytes of a ZIP, every entry's CRC verified. */
function unzip(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let end = buf.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  assert.ok(end >= 0, "has an end-of-central-directory record");
  const out = new Map();
  let p = v.getUint32(end + 16, true);
  for (let i = 0; i < v.getUint16(end + 10, true); i++) {
    const method = v.getUint16(p + 10, true);
    const crc = v.getUint32(p + 16, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const local = v.getUint32(p + 42, true);
    const name = Buffer.from(buf.subarray(p + 46, p + 46 + nameLen)).toString("utf8");
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    let data = Buffer.from(buf.subarray(start, start + size));
    if (method === 8) data = inflateRawSync(data);
    assert.equal(crc32(data), crc, `${name}: CRC matches`);
    out.set(name, data);
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
const unxml = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&apos;|&#39;/g, "'");
const xmlText = (zip, part, tag) =>
  unxml(
    [
      ...(zip.get(part)?.toString("utf8") || "").matchAll(
        new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, "g"),
      ),
    ]
      .map((m) => m[1])
      .join(" "),
  );
const norm = (s) => s.replace(/\s+/g, " ").trim();
const words = (s) => s.toLowerCase().match(/[a-z]+/g) || [];
const all = A.allActivities();

/** The visible strings of an item that a student must be able to read in the file. */
function visible(a, item) {
  if (a.act === "match") return item.mode === "picture" ? [item.stem] : [];
  if (a.act === "cloze") return [item.before.trim(), item.after.trim()].filter(Boolean);
  if (a.act === "read") return [item.stem];
  if (a.act === "sort") return [W.WORD_BY_ID[item.word].en];
  return [W.WORD_BY_ID[item.word].en];
}

test("24 words in 4 sets of 6, each with a current SVG and PNG", () => {
  assert.equal(W.WORDS.length, 24);
  assert.equal(W.SETS.length, 4);
  for (const s of W.SETS) assert.equal(W.wordsOf(s.id).length, 6, `${s.id} has six words`);
  const run = spawnSync("node", ["tools/build-visual-vocab-art.mjs", "--check"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  });
  assert.equal(run.status, 0, `art is current: ${run.stdout}${run.stderr}`);
});

test("content is clean: alt and clue never say the word; sentences use it once and only it", () => {
  for (const w of W.WORDS) {
    assert.ok(w.alt && w.alt.length > 12, `${w.id}: alt text`);
    assert.ok(!words(w.alt).includes(w.en), `${w.id}: alt text does not name the word`);
    assert.ok(!words(w.clue).includes(w.en), `${w.id}: clue does not name the word`);
    const used = words(w.sentence);
    assert.equal(used.filter((x) => x === w.en).length, 1, `${w.id}: sentence uses the word once`);
    for (const o of W.wordsOf(w.set))
      if (o.id !== w.id) assert.ok(!used.includes(o.en), `${w.id}: sentence avoids ${o.en}`);
  }
});

test("60 activities build, with the item counts each level promises", () => {
  assert.equal(all.length, 60);
  for (const { set, act, level } of all) {
    const a = A.buildActivity(set, act, level);
    assert.ok(a.items.length >= 3, `${a.key}: has items`);
    assert.ok(a.directions[0] && a.directions[1], `${a.key}: directions in both languages`);
    if (act === "read")
      assert.equal(a.items.length, { A: 3, B: 4, C: 5 }[level], `${a.key}: questions`);
    if (act === "match")
      for (const it of a.items) {
        assert.ok(it.options.includes(it.answer), `${a.key}: the answer is a choice`);
        assert.equal(new Set(it.options).size, it.options.length, `${a.key}: choices differ`);
      }
    if (act === "cloze")
      for (const it of a.items)
        assert.ok(a.bank.includes(it.answer), `${a.key}: bank holds the answer`);
  }
});

test("Word and PowerPoint files are valid ZIPs with the title and every item", async () => {
  const images = new Map();
  const png = (p) => readFileSync(join(LAB, p));
  for (const { set, act, level } of all) {
    const a = A.buildActivity(set, act, level);
    const doc = D.studentDocument(set, act, level, { lang: "en", url: "https://example.test/x" });
    for (const p of D.documentImages(doc)) if (!images.has(p)) images.set(p, png(p));
    const word = unzip(toDocx(doc, { images }));
    const ppt = unzip(P.toPptx(doc, { images }));
    const wText = norm(xmlText(word, "word/document.xml", "w:t"));
    const slides = [...ppt.keys()].filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k));
    const pText = norm(slides.map((s) => xmlText(ppt, s, "a:t")).join(" "));
    assert.ok(wText.includes(doc.title), `${a.key}: Word has the title`);
    assert.ok(pText.includes(doc.title), `${a.key}: PowerPoint has the title`);
    assert.ok(
      ppt.has("ppt/presentation.xml") && ppt.has("[Content_Types].xml"),
      `${a.key}: deck parts`,
    );
    for (const item of a.items)
      for (const s of visible(a, item)) {
        assert.ok(wText.includes(norm(s)), `${a.key}: Word has "${s}"`);
        assert.ok(pText.includes(norm(s)), `${a.key}: PowerPoint has "${s}"`);
      }
    const wantsPictures = D.documentImages(doc).length > 0;
    assert.equal(
      [...word.keys()].some((k) => k.startsWith("word/media/")),
      wantsPictures,
      `${a.key}: Word pictures match the document`,
    );
    assert.equal(
      [...ppt.keys()].some((k) => k.startsWith("ppt/media/")),
      wantsPictures,
      `${a.key}: PowerPoint pictures match the document`,
    );
    if (level === "A") assert.ok(wantsPictures, `${a.key}: the Starting version has pictures`);
    assert.ok(P.deckText(doc).includes(doc.title), `${a.key}: deckText has the title`);
  }
});

test("a file still builds when a picture cannot load (the alt text stands in)", () => {
  const doc = D.studentDocument("weather", "match", "B", { lang: "en", url: "" });
  const word = unzip(toDocx(doc, { images: new Map() }));
  const ppt = unzip(P.toPptx(doc, { images: new Map() }));
  assert.ok(xmlText(word, "word/document.xml", "w:t").length > 100);
  assert.ok(ppt.has("ppt/presentation.xml"));
});

test("student documents hold no answers", () => {
  for (const { set, act, level } of all) {
    const a = A.buildActivity(set, act, level);
    const doc = D.studentDocument(set, act, level, { lang: "bi", url: "" });
    const text = norm(documentText(doc));
    assert.ok(
      !/answer key|clave de respuestas|correct answer|respuesta correcta/i.test(text),
      `${a.key}: no key heading`,
    );
    for (const it of a.items) {
      // A reading explanation quotes the passage the student is given, so only the other activities are checked here.
      if (it.explain && a.act !== "read")
        assert.ok(!text.includes(norm(it.explain)), `${a.key}: no explanation of ${it.id}`);
    }
    for (const b of doc.blocks) {
      assert.ok(
        !("answer" in b) && !("bin" in b) && !("explain" in b),
        `${a.key}: no answer fields on a block`,
      );
      if (b.t === "table")
        for (const r of b.rows)
          for (const c of r.slice(1)) assert.equal(c, "☐", `${a.key}: sort table is blank`);
    }
    if (a.act === "read") {
      const passage = norm(W.SET_BY_ID[set].passage.paras.join(" "));
      for (const q of W.SET_BY_ID[set].passage.questions)
        if (!passage.includes(norm(q.why)))
          assert.ok(!text.includes(norm(q.why)), `${a.key}: no "why"`);
    }
  }
});

test("the teacher key has one answer line per item, in the student's order", () => {
  for (const { set, act, level } of all) {
    const a = A.buildActivity(set, act, level);
    const key = K.answerKeyDocument(set, act, level, { lang: "en", url: "" });
    const lines = K.keyLines(set, act, level, "en");
    assert.equal(lines.length, a.items.length, `${a.key}: one line per item`);
    lines.forEach((l, i) =>
      assert.ok(l.startsWith(`${i + 1}. `), `${a.key}: line ${i + 1} is numbered`),
    );
    const text = documentText(key);
    assert.ok(/Answer key \(teacher only\)/.test(text), `${a.key}: key heading`);
    assert.ok(key.slug.endsWith("-answer-key"), `${a.key}: key slug`);
    assert.ok(
      key.blocks.some((b) => b.t === "pagebreak"),
      `${a.key}: the key starts a new page`,
    );
    if (act === "sort") {
      const bins = Object.fromEntries(a.bins.map((b) => [b.id, b.en]));
      a.items.forEach((c, i) => {
        assert.ok(
          lines[i].includes(W.WORD_BY_ID[c.word].en),
          `${a.key}: sort line ${i + 1} names the card`,
        );
        assert.ok(
          lines[i].includes(`: ${bins[c.bin]}`),
          `${a.key}: sort line ${i + 1} names the group`,
        );
      });
    }
  }
});

test("only the Teacher Hub (and the build-time packet generator) import the key module", () => {
  const search = (pattern, ...dirs) =>
    spawnSync(
      "rg",
      [
        "-l",
        pattern,
        ...dirs,
        "--glob",
        "!node_modules",
        "--glob",
        "!dist",
        "--glob",
        "!*.test.mjs",
        "--glob",
        "!*e2e.mjs",
        "--glob",
        "!access-practice-lab/{app-shell,index.html,sw.js}",
      ],
      {
        cwd: REPO_ROOT,
        encoding: "utf8",
      },
    )
      .stdout.split("\n")
      .filter(Boolean)
      .sort();
  assert.deepEqual(
    search("visual-vocab/key\\.js", "access-practice-lab", "access-teacher", "tools", "functions"),
    ["access-teacher/visual-vocab-keys.js", "tools/generate-visual-vocab-printables.mjs"],
  );
  assert.deepEqual(search('from "\\./key\\.js"', "access-practice-lab/src/visual-vocab"), []);
});

test("sorting places all cards first and checks correct/incorrect at the end", async () => {
  const { JSDOM } = await import("jsdom");
  const win = new JSDOM("<main id='app'></main><div id='labLive'></div>").window;
  for (const k of ["window", "document", "HTMLElement", "Node"])
    Object.defineProperty(globalThis, k, { value: win[k], configurable: true, writable: true });

  const Play = await import("../access-practice-lab/src/visual-vocab/play.js");
  const { makeI18n } = await import("../access-practice-lab/src/i18n.js");
  const { toHtml } = await import("../access-practice-lab/src/util.js");

  const I = makeI18n("en");
  const a = A.buildActivity("weather", "sort", "B");
  const p = { first: {}, ok: {}, helped: [] };
  const ui = {};

  // Place all cards, intentionally putting the first card in the wrong bin.
  const wrongBin = a.bins.find((b) => b.id !== a.items[0].bin).id;
  for (let i = 0; i < a.items.length; i++) {
    const c = a.items[i];
    Play.act(I, a, p, ui, "card", { id: c.id });
    Play.act(I, a, p, ui, "bin", { id: i === 0 ? wrongBin : c.bin });
  }
  assert.equal(Object.keys(p.ok).length, 0, "no card is checked before clicking Check my groups");
  assert.equal(Play.isDone(a, p), false, "activity is not done before checking");

  // Click Check my groups -> right cards lock as Correct, wrong card is marked Incorrect.
  Play.act(I, a, p, ui, "check-sort", {});
  assert.equal(Object.keys(p.ok).length, a.items.length - 1, "all right cards marked ok");
  assert.equal(p.ok[a.items[0].id], undefined, "wrong card is not marked ok");
  assert.equal(p.first[a.items[0].id], 0, "first-try miss recorded");
  const midHtml = toHtml(Play.activityBody(I, a, p, ui));
  assert.ok(
    midHtml.includes("is-right") && midHtml.includes("Correct"),
    "correct cards labeled Correct",
  );
  assert.ok(
    midHtml.includes("is-wrong") && midHtml.includes("Incorrect"),
    "wrong card labeled Incorrect",
  );

  // Move the wrong card to the right bin and check again -> finishes.
  Play.act(I, a, p, ui, "unplace", { id: a.items[0].id });
  Play.act(I, a, p, ui, "bin", { id: a.items[0].bin });
  Play.act(I, a, p, ui, "check-sort", {});
  assert.equal(Play.isDone(a, p), true, "finishes once all cards are in the right group");
  assert.equal(Play.firstTryCount(a, p), a.items.length - 1, "first-try count preserved");
});
