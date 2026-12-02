// Any lab page as a downloadable document: pageDocument(root, opts) walks what a learner SEES on the page and returns
// the same neutral model the bank activities use (model.js), so the one Word writer (docx.js), the one print view
// (print.js) and the PDF writer (pdf.js) draw it with no per-page code. This is what puts Word, PDF and print on every
// lesson and skill page without editing each view.
//   - Reads only what is on screen: controls, audio, menus, status lines and feedback are left out. Text a learner
//     typed is kept; an empty answer box becomes ruled lines to write on by hand.
//   - Takes no answer data from anywhere but the page, and the page never holds answers before they are earned:
//     feedback, model-answer and key regions are skipped by name below.
//   - Pure DOM reading (no layout): runs the same in a browser and under jsdom in tools/access-page-download.test.mjs.
import { labelsFor } from "./labels.js";
import { fileSlug, finish } from "./model.js";

const EN = "en";
const MAX_BLOCKS = 800;

/** Regions that are never part of the document. */
const SKIP = [
  "script,style,noscript,template,svg,canvas,audio,video,iframe,object,embed,select,datalist,dialog",
  "nav,[role=navigation],[role=banner],[role=contentinfo],[role=status],[role=alert],[role=progressbar],[aria-live]",
  "[hidden],[aria-hidden=true],[inert]",
  ".no-print,.sr-only,.visually-hidden,.skip-link,[data-print-hide],[data-dl-skip]",
  ".dl-menu,.dl-room,.dl-page",
  ".feedback,.saved-note,.model-answer,.answer-key,.teacher-only,[data-answer],[data-key]",
].join(",");

/** Buttons that act (navigate, play, submit) rather than carry content such as a word tile or a choice chip. */
const ACTION_BUTTON =
  ".btn,[data-dl],[data-print],[type=submit],[type=reset],[aria-haspopup],[aria-expanded],[data-action],[data-nav],[data-say],[data-say-es],[data-stop-audio]";

const BLOCK = new Set(
  "address article aside blockquote details div dl dd dt fieldset figure figcaption footer form header li main ol p pre section summary table ul textarea hr".split(
    " ",
  ),
);

const INLINE = new Set("a abbr b bdi bdo cite code dfn em i kbd mark q s samp small strong sub sup time u var".split(" "));

const clean = (s) =>
  String(s ?? "")
    // Emoji and picture glyphs are decoration here; the Word and PDF fonts do not carry them.
    .replace(/[\p{Extended_Pictographic}︎️‍]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

const hidden = (el) => {
  if (el.matches(SKIP)) return true;
  if (el.matches("button, a") && el.matches(ACTION_BUTTON)) return true;
  if (el.style?.display === "none" || el.style?.visibility === "hidden") return true;
  return typeof el.checkVisibility === "function" && !el.checkVisibility();
};

/** Visible text of a node, skipping hidden regions. Form controls speak through their own blocks, not here. */
function textOf(node) {
  if (node.nodeType === 3) return node.nodeValue;
  if (node.nodeType !== 1 || hidden(node)) return "";
  const tag = node.localName;
  if (tag === "input" || tag === "textarea" || tag === "br") return tag === "br" ? " " : "";
  if (tag === "img") return "";
  const parts = [];
  for (const child of node.childNodes) parts.push(textOf(child));
  // Wrapper spans carry separate pieces ("Build sentences" + "Strong sentences come first"): keep them apart.
  // Emphasis inside a word (strong, em, a…) stays joined.
  const spaced = BLOCK.has(tag) || !INLINE.has(tag);
  return spaced ? ` ${parts.join("")} ` : parts.join("");
}

const labelOf = (el) => {
  const direct = el.labels?.[0] ? clean(textOf(el.labels[0])) : "";
  return direct || clean(el.getAttribute("aria-label")) || clean(el.getAttribute("placeholder"));
};

const rowsOf = (table) => [...table.rows].map((tr) => [...tr.cells].map((c) => clean(textOf(c))));

function tableBlock(table) {
  const all = rowsOf(table);
  if (!all.some((r) => r.some(Boolean))) return null;
  const caption = clean(table.caption ? textOf(table.caption) : "");
  const headRow =
    table.tHead?.rows?.[0] || ([...table.rows][0]?.querySelector("th") && table.rows[0]);
  const headers = headRow ? [...headRow.cells].map((c) => clean(textOf(c))) : null;
  const rows = headRow ? all.filter((_, i) => table.rows[i] !== headRow) : all;
  return { t: "table", caption, headers, rows, lang: EN };
}

/**
 * The blocks for everything inside `root`. Order follows the page. Consecutive text is joined into one paragraph;
 * a list, table, heading, field or picture ends the paragraph before it.
 */
function blocksOf(root, { t, firstH1 }) {
  const blocks = [];
  let inline = [];
  let titled = false;
  const flush = () => {
    const text = clean(inline.join(""));
    inline = [];
    if (text) blocks.push({ t: "p", text, lang: EN });
  };
  const push = (b) => {
    flush();
    const last = blocks[blocks.length - 1];
    // Pages repeat a line in a heading and again in a card: keep the first.
    if (last && last.t === b.t && last.text && last.text === b.text) return;
    blocks.push(b);
  };

  const field = (el) => {
    const label = labelOf(el);
    if (label) push({ t: "label", text: label, lang: EN });
    const value = String(el.value ?? "").trim();
    if (value) push({ t: "p", text: value, lang: EN });
    else {
      const rows = Number(el.getAttribute("rows")) || (el.localName === "textarea" ? 4 : 1);
      push({ t: "lines", n: Math.min(8, Math.max(1, rows)) });
    }
  };

  const visit = (node) => {
    if (blocks.length > MAX_BLOCKS) return;
    if (node.nodeType === 3) {
      inline.push(node.nodeValue);
      return;
    }
    if (node.nodeType !== 1 || hidden(node)) return;
    const tag = node.localName;

    if (/^h[1-6]$/.test(tag)) {
      const text = clean(textOf(node));
      if (!text) return;
      if (tag === "h1" && !titled && text === firstH1) {
        titled = true;
        return; // the title is written once by the document, not repeated as a heading
      }
      push(
        tag === "h1" || tag === "h2" ? { t: "h", text, lang: EN } : { t: "label", text, lang: EN },
      );
      return;
    }
    if (tag === "ul" || tag === "ol") {
      flush();
      let n = 0;
      for (const li of node.children) {
        if (li.localName !== "li" || hidden(li)) continue;
        const text = clean(textOf(li));
        if (!text) continue;
        n += 1;
        push({ t: "p", text: tag === "ol" ? `${n}. ${text}` : `• ${text}`, lang: EN });
      }
      return;
    }
    if (tag === "table") {
      const b = tableBlock(node);
      if (b) push(b);
      return;
    }
    if (
      tag === "textarea" ||
      (tag === "input" && /^(text|search|email|number|url|)$/.test(node.type || ""))
    ) {
      field(node);
      return;
    }
    if (tag === "input" && (node.type === "checkbox" || node.type === "radio")) {
      const on = node.checked;
      const mark = node.type === "radio" ? (on ? "●" : "○") : on ? "☒" : "☐";
      const label = labelOf(node);
      if (label && !node.closest("label")) push({ t: "p", text: `${mark}  ${label}`, lang: EN });
      else inline.push(`${mark} `);
      return;
    }
    if (tag === "img") {
      const alt = clean(node.getAttribute("alt"));
      if (alt) push({ t: "picture", altLabel: t("picture"), alt, src: "" });
      return;
    }
    if (tag === "hr") {
      flush();
      return;
    }
    if (tag === "summary") {
      const text = clean(textOf(node));
      if (text) push({ t: "label", text, lang: EN });
      return;
    }
    if (tag === "label" && !node.querySelector("input[type=checkbox],input[type=radio]")) {
      // A label that names a text field is written by that field (field() above), so it is not text of its own.
      const own =
        node.control || (node.htmlFor ? node.ownerDocument.getElementById(node.htmlFor) : null);
      if (own && own.matches("textarea,input")) {
        if (node.contains(own)) visit(own);
        return;
      }
    }
    if (tag === "label" && node.querySelector("input[type=checkbox],input[type=radio]")) {
      flush();
      const input = node.querySelector("input[type=checkbox],input[type=radio]");
      const mark = input.type === "radio" ? (input.checked ? "●" : "○") : input.checked ? "☒" : "☐";
      const text = clean(textOf(node));
      if (text) push({ t: "p", text: `${mark}  ${text}`, lang: EN });
      return;
    }
    if (BLOCK.has(tag)) {
      flush();
      for (const child of node.childNodes) visit(child);
      flush();
      return;
    }
    // Inline element (span, a, strong, a word tile…): its text joins the paragraph it sits in.
    if (node.matches("button")) {
      const text = clean(textOf(node));
      if (text && text.length <= 48) inline.push(` ${text} · `);
      return;
    }
    for (const child of node.childNodes) visit(child);
  };

  visit(root);
  flush();
  // A paragraph made only of "·" separators from tile buttons is noise.
  return blocks
    .filter((b) => b.t !== "p" || /[\p{L}\p{N}]/u.test(b.text))
    .map((b) => (b.t === "p" ? { ...b, text: b.text.replace(/\s*·\s*$/, "") } : b));
}

/**
 * The student document for the page inside `root`.
 *   opts.title  – fallback when the page has no h1 (the page's own h1 is the title when there is one)
 *   opts.meta   – the small line under the title ("Grades 3–5 · The Language Page")
 *   opts.url    – the page address, shown as a link and a QR in print
 *   opts.lang   – "en" | "es" | "bi": interface language of the labels
 */
export function pageDocument(root, { title = "", meta = "", url = "", lang = "en" } = {}) {
  if (!root?.querySelector) throw new Error("pageDocument: a page element is required");
  const { t, S } = labelsFor(lang);
  const h1 = clean(textOf(root.querySelector("h1") || { nodeType: 0 }));
  const heading = h1 || clean(title) || S("The Language Page", "The Language Page");
  const blocks = blocksOf(root, { t, firstH1: h1 });
  if (!blocks.some((b) => b.t === "p" || b.t === "list" || b.t === "table" || b.t === "lines"))
    throw new Error("pageDocument: nothing printable on this page");
  return finish({ t, S }, { title: heading, meta, url, blocks, lang, slug: fileSlug(heading) });
}
