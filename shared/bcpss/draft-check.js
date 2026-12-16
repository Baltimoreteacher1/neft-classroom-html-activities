// Is each part of a piece of open writing really started? Shared by the player and its tests. This never judges whether
// the writing is right and never counts words: one true sentence is enough, and a long text in one box says nothing
// about the other boxes.

const words = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const BLANK = /_{2,}|\[[^\]]*\]/g;

/** True when the student wrote something of their own for this part (not an empty box, a copied frame or a bare starter). */
export function partWritten(text, frame = "") {
  const typed = words(text);
  if (!typed || /_{2,}/.test(String(text))) return false;
  const given = words(String(frame).replace(BLANK, " "));
  if (!given) return true;
  if (typed === given || typed === words(frame)) return false;
  const starter = words(String(frame).split(/_{2,}|\[/)[0]);
  return !(starter && `${starter} `.startsWith(`${typed} `));
}

/**
 * `structure` is the payload's [{ part, frame, optional? }]. `otherWay[i]` marks a part the student drew, said or wrote
 * on paper. Returns { complete, missing: [part names], done } for the required parts only.
 */
export function draftStatus(structure, parts, otherWay = []) {
  const missing = [];
  let done = 0;
  structure.forEach((s, i) => {
    if (otherWay[i] || partWritten(parts[i], s.frame)) done++;
    else if (!s.optional) missing.push(s.part);
  });
  return { complete: missing.length === 0, missing, done };
}

/** The parts with words in them, each still carrying its own label (an empty first box must not shift the rest). */
export const labeledParts = (structure, parts) =>
  structure
    .map((s, i) => ({ part: s.part, text: String(parts[i] ?? "").trim() }))
    .filter((x) => x.text);
