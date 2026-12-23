/* The readable lines of a book page, in reading order, for read-aloud and the text view.
 *
 * Works on a live page (#pageL / #pageR) and on a page parsed from the book's PAGES markup, so it
 * relies on tags and classes only, never on computed style. Gate widgets, hints that are not showing,
 * worked examples and teacher notes are never lines. Tested by tools/gn-read.test.mjs.
 */

/** Books held exactly as they are (Units 1 and 10 change only when Joel says so). */
export const isHeldUnit = (unit) => /^\s*Unit (1|10)(?!\d)/.test(String(unit || ""));

const INLINE = new Set(
  "A ABBR B BUTTON CODE EM I LABEL MARK S SMALL SPAN STRONG SUB SUP TIME U WBR".split(" "),
);
const SKIP =
  "svg,script,style,[aria-hidden='true'],[hidden],.who,[data-gn-m],button:not(.gn-term),input,select,textarea,.gwidget,.gatefeedback,.sfx,.gn-face,.gn-art,.pagefoot,.chapterband,#certificate,.sr-only,[data-gnr]";
const BUBBLE = ".balloon,.caption,.gn-sign,.gateprompt,.gatehint,.gatesolved";
const BLOCK = "p,li,h1,h2,h3,h4,h5,h6,td,th,.kicker";

/** The element a piece of text is read as part of. */
function containerOf(el, root) {
  const inside = (hit) => (hit && hit !== root && root.contains(hit) ? hit : null);
  const named = inside(el.closest(BUBBLE)) || inside(el.closest(BLOCK));
  if (named) return named;
  let cur = el;
  while (cur !== root && cur.parentElement && INLINE.has(cur.tagName)) cur = cur.parentElement;
  return cur;
}

/** Walk the readable text under `root`, saying where lines break inside it. */
function walk(root, visit, pause) {
  for (const node of root.childNodes) {
    if (node.nodeType === 3) {
      if (node.data.trim()) visit(node);
      else pause(" ");
    } else if (node.nodeType === 1 && !node.matches(SKIP)) {
      const breaks = node.tagName === "BR" || !INLINE.has(node.tagName) || root.matches(".gn-sign");
      if (breaks) pause("\n");
      walk(node, visit, pause);
      if (breaks) pause("\n");
    }
  }
}

/** Join pieces; a line break inside a line is heard as a pause, never as two words run together. */
const tidy = (parts) =>
  parts
    .join("")
    .split("\n")
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .reduce((out, s) => (out ? `${out}${/[.,;:!?…”"]$/.test(out) ? "" : ","} ${s}` : s), "");

/** All the readable text of one element. */
export function plainText(el) {
  const parts = [];
  walk(
    el,
    (n) => parts.push(n.data),
    (c) => parts.push(c),
  );
  return tidy(parts);
}

function kindOf(el) {
  if (el.matches(".balloon")) return "balloon";
  if (el.matches(".caption")) return "caption";
  if (el.matches(".gn-sign")) return "sign";
  if (el.matches(".gateprompt,.gatehint,.gatesolved") || el.closest(".gatebox")) return "gate";
  if (el.matches("h1,h2,h3,h4,h5,h6,.kicker,.splashtitle")) return "title";
  return "text";
}

const whoOf = (el) => el.querySelector(":scope > .who")?.textContent.trim() || "";

/** The text of one line, read again when asked, so it follows Easy read. */
export function textOf(el, root) {
  const parts = [];
  walk(
    el,
    (n) => {
      if (containerOf(n.parentElement, root) === el) parts.push(n.data);
    },
    (c) => parts.push(c),
  );
  return tidy(parts);
}

/**
 * The lines under `root`: { el, kind, who, text() }. With `pictures`, each panel's art is a line too,
 * said by its description.
 */
export function linesIn(root, { pictures = false } = {}) {
  const found = new Set();
  const add = (el) => found.add(el);
  const visit = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        if (child.data.trim()) add(containerOf(node, root));
      } else if (child.nodeType === 1) {
        if (pictures && child.matches(".gn-art")) add(child);
        else if (!child.matches(SKIP)) visit(child);
      }
    }
  };
  visit(root);
  const lines = [];
  for (const el of found) {
    if (el.matches(".gn-art")) {
      const alt = el.getAttribute("aria-label") || "";
      if (alt) lines.push({ el, kind: "picture", who: "", text: () => alt });
      continue;
    }
    const text = () => textOf(el, root);
    if (/[\p{L}\p{N}]/u.test(text())) lines.push({ el, kind: kindOf(el), who: whoOf(el), text });
  }
  return lines;
}
