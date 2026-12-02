/**
 * classify.mjs: pure, offline rules that turn one inventory record plus its saved Rekognition
 * findings into audit findings and a proposed action. No network, no file reads; the report
 * builder and tools/validate-image-alt-audit.mjs both call it, so the CSV can be re-derived
 * from the saved findings and compared.
 *
 * Proposed actions (worst wins): moderation-flag > alt-mismatch > needs-alt > decorative-ok.
 * Two bookkeeping actions sit outside that ladder: ok (alt present, nothing found) and
 * unreferenced (no page <img> uses the file, so there is no alt to judge; script-built pages
 * carry the alt in code).
 *
 * Labels are HINTS for a human writing alt text. Nothing here writes alt text.
 */

export const TEXT_MIN_CONF = 90; // a LINE below this is too uncertain to call "visible text"
export const EXACT_TEXT_CONF = 98; // every line must reach this before a fix is called unambiguous
export const CONTAINS_RATIO = 0.6; // share of visible words (3+ letters; numbers and axis ticks ignored) that must appear in the alt
export const MIN_TEXT_WORDS = 2;
export const MIN_TEXT_CHARS = 8;
export const INFORMATIVE_MIN_SIDE = 150;
const CREDIT = /getty|age fotostock|shutterstock|istock|alamy|photov\.com|©|\bmoment\//i;
const DECORATIVE_CLASS =
  /decor|background|\bbg\b|bg-|ornament|divider|spark|pattern|texture|confetti|flourish|sprite|icon/i;
const GENERIC_LABELS = new Set([
  "Art",
  "Person",
  "Adult",
  "Male",
  "Female",
  "Man",
  "Woman",
  "Head",
  "Face",
  "Painting",
  "Photography",
  "Modern Art",
  "Drawing",
  "Cartoon",
]);

const words = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .match(/[\p{L}\p{N}]+/gu) || [];

/** Visible text in reading order: LINE detections only, confident ones, photo credits removed. */
export function visibleText(textItems = []) {
  const lines = textItems
    .filter((t) => t.k === "LINE" && t.c >= TEXT_MIN_CONF && !CREDIT.test(t.t))
    .sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0));
  const text = lines.map((l) => l.t).join(" ");
  const w = words(text);
  const meaningful =
    w.length >= MIN_TEXT_WORDS && w.join("").length >= MIN_TEXT_CHARS && /\p{L}{3}/u.test(text);
  return {
    lines,
    text,
    wordCount: w.length,
    meaningful,
    minConf: lines.length ? Math.min(...lines.map((l) => l.c)) : 0,
  };
}

export const altState = (alt) =>
  alt === null || alt === undefined ? "missing" : alt.trim() === "" ? "empty" : "present";

/** Does the alt carry the visible text? Compares word sets, so punctuation and order do not matter. */
export function altContainsText(alt, text) {
  const need = words(text).filter((w) => /^\p{L}{3,}$/u.test(w));
  if (!need.length) return true;
  const have = new Set(words(alt || ""));
  return need.filter((w) => have.has(w)).length / need.length >= CONTAINS_RATIO;
}

export function keywordsFrom(labels = []) {
  const all = labels.filter((l) => l.c >= 75).map((l) => l.n);
  const specific = all.filter((n) => !GENERIC_LABELS.has(n));
  return (specific.length >= 3 ? specific : all).slice(0, 8);
}

/** Looks like a photograph with a person in it (AI-painted art can too): a human should look. */
export function personPhotoHint(labels = []) {
  const c = (n) => labels.find((l) => l.n === n)?.c || 0;
  return c("Person") >= 90 && (c("Photography") >= 80 || c("Portrait") >= 80);
}

export function classifyImage(rec, finding) {
  const codes = [];
  const out = {
    action: "ok",
    codes,
    visible: "",
    textMinConf: 0,
    moderation: [],
    keywords: [],
    exactFix: false,
  };
  if (rec.status !== "audit") {
    out.action = `skipped-${rec.status}`;
    codes.push(`skipped:${rec.status}`);
    return out;
  }
  if (!finding?.text || !finding?.moderation || !finding?.labels) {
    out.action = "not-audited";
    codes.push("incomplete-findings");
    return out;
  }
  const vt = visibleText(finding.text.items);
  out.visible = vt.meaningful ? vt.text : "";
  out.textMinConf = vt.meaningful ? vt.minConf : 0;
  out.moderation = finding.moderation.items;
  out.keywords = keywordsFrom(finding.labels.items);
  if (out.moderation.length) {
    const top = [...out.moderation].sort((a, b) => b.c - a.c).slice(0, 3);
    codes.push(`moderation:${top.map((m) => `${m.n}@${Math.round(m.c)}`).join(";")}`);
  }
  if (personPhotoHint(finding.labels.items)) codes.push("person-photo-hint");
  if (vt.meaningful) codes.push("image-of-text");

  const refs = rec.refs || [];
  let mismatch = false;
  let needsAlt = false;
  let allEmptyOrMissing = refs.length > 0;
  let alsoDecorative = false;
  for (const r of refs) {
    const st = altState(r.alt);
    if (st !== "present") {
      if (st === "missing") codes.push("alt-missing");
      if (vt.meaningful) {
        needsAlt = true;
        codes.push("alt-empty-with-text");
      } else if (r.inControl && !r.controlHasText) {
        needsAlt = true;
        codes.push("functional-image-no-name");
      } else {
        const small = Math.min(rec.width, rec.height) < INFORMATIVE_MIN_SIDE;
        const decorative =
          r.ariaHidden ||
          r.role === "presentation" ||
          r.role === "none" ||
          DECORATIVE_CLASS.test(r.cls || "") ||
          (r.figure && st === "empty");
        if (!small && !decorative && st === "empty") {
          needsAlt = true;
          codes.push("informative-candidate");
        } else if (st === "missing") needsAlt = true;
        else alsoDecorative = true;
      }
    } else {
      allEmptyOrMissing = false;
      if (vt.meaningful && !altContainsText(r.alt, vt.text)) {
        mismatch = true;
        codes.push("alt-mismatch");
      }
    }
  }
  // An image whose alt is non-empty for some pages and empty for others is itself inconsistent.
  const states = new Set(refs.map((r) => altState(r.alt)));
  if (states.has("present") && (states.has("empty") || states.has("missing")))
    codes.push("alt-inconsistent-across-pages");

  out.exactFix =
    vt.meaningful &&
    allEmptyOrMissing &&
    vt.lines.length > 0 &&
    vt.minConf >= EXACT_TEXT_CONF &&
    out.moderation.length === 0;

  if (out.moderation.length) out.action = "moderation-flag";
  else if (mismatch) out.action = "alt-mismatch";
  else if (needsAlt) out.action = "needs-alt";
  else if (refs.length === 0) out.action = "unreferenced";
  else if (alsoDecorative && refs.every((r) => altState(r.alt) !== "present"))
    out.action = "decorative-ok";
  else out.action = "ok";
  out.codes = [...new Set(codes)];
  return out;
}
