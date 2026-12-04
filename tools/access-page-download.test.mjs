/**
 * Print / Word / PDF on every lesson and skill page (src/download/page.js, pdf.js, mount.js):
 *   - the page reader keeps what a learner sees (headings, text, lists, tables, typed answers) and leaves out controls,
 *     feedback, model answers, hidden regions and the page's own download strip;
 *   - the document it returns builds a valid .docx, a pdfmake definition and a print view with no unknown block;
 *   - the menu offers Word, PDF file and Print for the "page" kind; a page that already has downloads gets no second strip;
 *   - dashboards, games and recorders are not offered a strip.
 */
import assert from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const dom = new JSDOM("<!doctype html><body></body>", {
  url: "https://thelanguagepage.com/access-practice-lab/twr",
});
Object.assign(globalThis, { window: dom.window, document: dom.window.document });
const { pageDocument } = await import(join(LAB, "src/download/page.js"));
const { toDocx } = await import(join(LAB, "src/download/docx.js"));
const { toPdfDefinition } = await import(join(LAB, "src/download/pdf.js"));
const { printDocumentHTML } = await import(join(LAB, "src/download/print.js"));
const MENU = await import(join(LAB, "src/download/menu.js"));
const { mountPageDownload, pageDownloadEligible } = await import(
  join(LAB, "src/download/mount.js")
);
const { documentText } = await import(join(LAB, "src/download/model.js"));
const { toHtml } = await import(join(LAB, "src/util.js"));

const page = (inner) => {
  const el = document.createElement("div");
  el.id = "app";
  el.innerHTML = inner;
  document.body.replaceChildren(el);
  return el;
};

const LESSON = `
  <header class="hero"><h1>Because, But, So</h1><p>Join two ideas with one small word.</p>
    <a class="btn" href="/x">Start</a></header>
  <section>
    <h2>Practice</h2>
    <p>Finish the sentence: I stayed inside <strong>because</strong> it was raining.</p>
    <ul><li>Because gives a reason.</li><li>But shows a surprise.</li></ul>
    <label for="a1">Write your own sentence</label><textarea id="a1" rows="3"></textarea>
    <label for="a2">Your best sentence</label><textarea id="a2">I like pizza, but I ate salad.</textarea>
    <table><caption>Connectors</caption><thead><tr><th>Word</th><th>Job</th></tr></thead>
      <tbody><tr><td>because</td><td>reason</td></tr><tr><td>but</td><td>surprise</td></tr></tbody></table>
    <label><input type="checkbox" checked> I used a capital letter</label>
    <button class="btn" data-check>Check my answer</button>
    <button class="tile">cat</button><button class="tile">sat</button>
    <div class="feedback">Correct! The answer is because.</div>
    <div class="model-answer">Model answer: I stayed in because it rained.</div>
    <div hidden>Secret hidden text</div>
    <div aria-hidden="true">decorative icon text</div>
    <nav><a href="/home">Home</a></nav>
    <div class="dl-page"><p>Print or download this page</p></div>
  </section>`;

test("page reader: keeps what the learner sees, leaves out controls, feedback, answers and hidden regions", () => {
  const doc = pageDocument(page(LESSON), {
    meta: "Grades 3–5 · The Language Page",
    url: "https://thelanguagepage.com/access-practice-lab/twr",
    lang: "en",
  });
  const text = documentText(doc);
  assert.equal(doc.title, "Because, But, So");
  assert.equal(doc.slug, "because-but-so");
  for (const keep of [
    "Practice",
    "Finish the sentence",
    "Because gives a reason",
    "Write your own sentence",
    "I like pizza, but I ate salad.",
    "Connectors",
    "reason",
    "I used a capital letter",
    "cat",
    "sat",
  ])
    assert.ok(text.includes(keep), `kept: ${keep}`);
  for (const drop of [
    "Check my answer",
    "Correct!",
    "Model answer",
    "Secret hidden",
    "decorative icon",
    "Home",
    "Print or download this page",
    "Start",
  ])
    assert.ok(!text.includes(drop), `left out: ${drop}`);
  // The title is written once, not again as a heading.
  assert.equal(doc.blocks.filter((b) => b.t === "h" && b.text === "Because, But, So").length, 0);
  // An empty answer box is ruled lines; a typed answer is kept as text.
  const labelIdx = doc.blocks.findIndex((b) => b.text === "Write your own sentence");
  assert.deepEqual(doc.blocks[labelIdx + 1], { t: "lines", n: 3 });
  assert.ok(
    doc.blocks.some((b) => b.t === "table" && b.headers?.[0] === "Word" && b.rows.length === 2),
  );
  assert.ok(doc.blocks.some((b) => b.text?.startsWith("☒")));
});

test("page reader: refuses an empty page", () => {
  assert.throws(
    () => pageDocument(page("<div hidden>nothing</div><h1>Empty</h1>")),
    /nothing printable/,
  );
});

test("the document builds a valid .docx, a pdf definition and a print view", () => {
  const doc = pageDocument(page(LESSON), {
    url: "https://thelanguagepage.com/access-practice-lab/twr",
    lang: "es",
  });
  const zip = toDocx(doc);
  assert.equal(String.fromCharCode(zip[0], zip[1]), "PK");
  const pdf = toPdfDefinition(doc);
  assert.equal(pdf.pageSize, "LETTER");
  assert.ok(pdf.content.length > 8);
  const flat = JSON.stringify(pdf.content);
  assert.ok(
    flat.includes("Because gives a reason") && flat.includes("[x]"),
    "check boxes written in plain characters",
  );
  assert.ok(!/☐|☒|●|○/.test(flat), "no glyphs the PDF font lacks");
  const html = printDocumentHTML(doc, { origin: "https://thelanguagepage.com" });
  assert.match(html, /<h1 lang="en">Because, But, So<\/h1>/);
  assert.match(html, /Solo práctica/);
});

test("pdf writer covers every block the model can hold", () => {
  const doc = {
    title: "All blocks",
    meta: "m",
    slug: "all",
    lang: "en",
    labels: { name: "Name", date: "Date", scan: "Scan" },
    blocks: [
      { t: "h", text: "H" },
      { t: "label", text: "L" },
      { t: "note", text: "N" },
      { t: "p", text: "P", strong: true },
      { t: "script", label: "S", lines: ["a"] },
      { t: "passage", title: "T", paras: ["p"] },
      { t: "picture", alt: "pic", altLabel: "Picture" },
      { t: "table", caption: "c", headers: ["a", "b"], rows: [["1", "2"], ["3"]] },
      { t: "choices", items: [{ mark: "○", letter: "A", text: "x", visual: "" }] },
      { t: "list", items: ["i"], box: "☐" },
      { t: "lines", n: 2 },
      { t: "help", title: "Help", note: "n", blocks: [{ t: "p", text: "inner" }] },
      { t: "link", label: "Online", url: "https://example.org" },
      { t: "pagebreak" },
      { t: "honest", text: "Practice only." },
    ],
  };
  assert.ok(toPdfDefinition(doc).content.length > 15);
  assert.throws(() => toPdfDefinition({ ...doc, blocks: [{ t: "nope" }] }), /unknown block/);
});

test("menu: the page kind offers Word, PDF file and Print", () => {
  const out = toHtml(MENU.downloadMenuHTML({ prefs: {}, route: {} }, "page", { id: "twr" }));
  for (const a of ["docx", "pdf-file", "pdf"]) assert.match(out, new RegExp(`data-dl="${a}"`));
  assert.match(out, /Print or download this page/);
  const es = toHtml(
    MENU.downloadMenuHTML({ prefs: { lang: "es" }, route: {} }, "page", { id: "twr" }),
  );
  assert.match(es, /Archivo PDF/);
});

test("mount: the strip goes after the whole hero, never inside a hero column", () => {
  const ctx = { band: "6-8", prefs: {}, route: {} };
  const root = page(
    `<header class="sk-hero"><div class="sk-hero-copy"><h1>Word Lab</h1><p>Words.</p></div>
      <div class="sk-hero-art"></div></header><section><h2>Words</h2></section>`,
  );
  const strip = mountPageDownload(root, ctx, { view: "wordlab" });
  assert.ok(strip);
  assert.equal(strip.parentElement, root, "a child of the page, not of the hero grid");
  assert.equal(root.querySelector("header").nextElementSibling, strip, "right after the hero");
});

test("mount: one strip under the hero; none when the page has downloads or is not a lesson page", () => {
  const ctx = { band: "3-5", prefs: {}, route: {} };
  const root = page(
    LESSON.replace('<div class="dl-page"><p>Print or download this page</p></div>', ""),
  );
  const strip = mountPageDownload(root, ctx, { view: "twr" });
  assert.ok(strip && root.querySelectorAll(".dl-page").length === 1);
  assert.equal(root.querySelector("header").nextElementSibling, strip, "right after the hero");
  assert.match(strip.textContent, /Print or download this page/);
  // Re-rendering the same page never stacks a second strip.
  mountPageDownload(root, ctx, { view: "twr" });
  assert.equal(root.querySelectorAll(".dl-page").length, 1);
  const own = page(`${LESSON}<div class="dl-menu"></div>`);
  assert.equal(mountPageDownload(own, ctx, { view: "activity" }), null);
  for (const view of ["home", "search", "passport", "games", "test", "class", "family", "speak"])
    assert.equal(pageDownloadEligible({ view }), false, view);
  for (const view of [
    "twr",
    "sentences",
    "newsroom",
    "evidence",
    "construction",
    "language-labs",
    "scaffold",
    "learn",
    "units",
    "write",
    "early",
  ])
    assert.equal(pageDownloadEligible({ view }), true, view);
  assert.equal(
    pageDownloadEligible({ view: "write", id: "start" }),
    false,
    "writing choices are navigation, not a printable lesson",
  );
  assert.equal(
    pageDownloadEligible({ view: "write" }),
    true,
    "Writing Lab keeps its page download strip",
  );
});
