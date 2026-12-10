// Book Maker layout: turns what a student chose on each step (place, characters, thing, words, voice) into real Book
// Studio pages, so a guided book is an ordinary book: the reader, sharing, print, export and the full editor all work
// on it. Pure (no DOM, no storage): Node-testable. Coordinates are page percentages (model.js).
import { ART } from "./art.js";
import { GROUPS } from "./maker-ideas.js";
import { makeElement, makePage, newBook, normalizeBook, pick, textToHtml } from "./model.js";

const NAVY = "#17324D";
const INK = "#24323F";
const PAPER = "#fffaf0";
const RATIO = 3 / 4; // landscape page: height / width
const ART_BY_KEY = new Map(ART.map((a) => [a.key, a]));
const artName = (key, lang) => {
  const a = ART_BY_KEY.get(key);
  return a ? pick(a, lang) : "";
};
const isArt = (key) => ART_BY_KEY.has(key);

/**
 * The biggest text size (cqw) at which `text` fits a w × h box (page percentages), capped at `max`. Estimates glyph
 * width at 0.55em and line height 1.4, with a 15% allowance for ragged line ends.
 */
export function fitSize(text, w, h, max, min = 1.8) {
  const chars = String(text || "").length + 6;
  const wc = Math.max(1, w - 1.6);
  const hc = Math.max(1, h * RATIO - 1.2);
  const size = Math.sqrt((wc * hc) / (0.55 * 1.4 * 1.15 * chars));
  return Math.round(Math.max(min, Math.min(max, size)) * 10) / 10;
}

const charEl = (key, x, y, h, lang, flip = false) =>
  makeElement("art", {
    art: key,
    alt: artName(key, lang),
    x,
    y,
    w: Math.round(h * RATIO * (2 / 3) * 10) / 10,
    h,
    flip,
  });
const thingEl = (key, x, y, w, lang) =>
  makeElement("art", {
    art: key,
    alt: artName(key, lang),
    x,
    y,
    w,
    h: Math.round((w / RATIO) * 10) / 10,
  });

/**
 * One story page. `p` is { id, bg, who: [keys], thing, text, narration }. Short text sits in a band under the
 * picture; when that would make the words too small, the page switches to picture-left, words-right.
 */
export function storyPage(p, group, lang = "en") {
  const g = GROUPS[group] || GROUPS.middle;
  const text = String(p.text || "").trim();
  const band = { little: 26, middle: 30, upper: 34 }[group] || 30;
  const bottomSize = fitSize(text, 92, band, g.textSize);
  const side = text && bottomSize < g.textSize * 0.72;
  const who = (p.who || []).filter(isArt).slice(0, 2);
  const els = [];
  if (side) {
    const h = 66;
    if (who[0]) els.push(charEl(who[0], who[1] ? 2 : 10, 28, h, lang));
    if (who[1]) els.push(charEl(who[1], 22, 32, h - 6, lang, true));
    if (isArt(p.thing)) els.push(thingEl(p.thing, 28, 8, 15, lang));
    els.push(
      makeElement("text", {
        role: "body",
        x: 50,
        y: 5,
        w: 46,
        h: 90,
        html: textToHtml(text),
        style: {
          size: fitSize(text, 46, 90, g.textSize),
          color: INK,
          bg: `${PAPER}f2`,
          font: g.font,
          lineHeight: 1.4,
        },
      }),
    );
  } else {
    const top = 100 - band - 4;
    const h = top - 8;
    if (who[0]) els.push(charEl(who[0], who[1] ? 8 : 12, 6, h, lang));
    if (who[1]) els.push(charEl(who[1], 66, 8, h - 2, lang, true));
    if (isArt(p.thing)) els.push(thingEl(p.thing, who[1] ? 42 : 58, top - 24, 16, lang));
    if (text)
      els.push(
        makeElement("text", {
          role: "body",
          x: 4,
          y: top,
          w: 92,
          h: band,
          html: textToHtml(text),
          style: {
            size: bottomSize,
            color: INK,
            bg: `${PAPER}f2`,
            font: g.font,
            lineHeight: 1.4,
            align: group === "little" ? "center" : "left",
          },
        }),
      );
  }
  return makePage({
    id: p.id,
    bg: "#e8f1ee",
    bgArt: isArt(p.bg) ? p.bg : "",
    narration: p.narration || "",
    elements: els,
  });
}

/** The cover: the place behind, the title on a navy band, the hero in front and the author's name at the foot. */
export function coverPageFor(s, lang = "en") {
  const c = s.cover || {};
  const title = String(s.title || "").trim() || (lang === "es" ? "Mi libro" : "My book");
  const els = [];
  const hero = (c.who || []).find(isArt);
  if (hero) els.push(charEl(hero, 37, 34, 54, lang));
  if (isArt(c.thing)) els.push(thingEl(c.thing, hero ? 62 : 42, 58, 14, lang));
  const tSize = fitSize(title, 88, 25, 7, 3);
  // The band hugs the title: as many lines as the title needs at that size.
  const lines = Math.max(1, Math.ceil((title.length * 0.55 * tSize) / 84));
  const tH = Math.min(30, Math.round(((lines * tSize * 1.15 + 2.4) / RATIO) * 10) / 10);
  els.push(
    makeElement("text", {
      role: "title",
      x: 6,
      y: 5,
      w: 88,
      h: tH,
      html: textToHtml(title),
      style: {
        size: tSize,
        color: "#ffffff",
        bg: `${NAVY}eb`,
        align: "center",
        font: "fraunces",
        weight: 700,
        lineHeight: 1.1,
      },
    }),
  );
  const author = String(s.author || "").trim();
  if (author)
    els.push(
      makeElement("text", {
        role: "body",
        x: 25,
        y: 88,
        w: 50,
        h: 8,
        html: textToHtml(`${lang === "es" ? "por" : "by"} ${author}`),
        style: { size: 2.6, color: NAVY, bg: "#ffffffeb", align: "center", weight: 700 },
      }),
    );
  return makePage({ id: s.coverId, bg: NAVY, bgArt: isArt(c.bg) ? c.bg : "", elements: els });
}

/**
 * The whole book from the maker state. `base` is the stored book (keeps id, rev, dates, status, feedback and every
 * field the maker does not own); without one a new book is made.
 */
export function bookFromMaker(s, base = null, lang = "en") {
  const shell =
    base ||
    newBook({ kind: "picture", title: s.title, author: s.author, lang, format: "landscape" });
  const pages = [coverPageFor(s, lang), ...s.pages.map((p) => storyPage(p, s.group, lang))];
  return normalizeBook({
    ...shell,
    title: String(s.title || "").trim() || shell.title,
    author: String(s.author || "").trim(),
    kind: "picture",
    format: "landscape",
    templateId: `maker:${s.ideaId}`,
    pages,
  });
}

/** Words in a string (for the word meter). */
export const wordCount = (t) => (String(t || "").match(/[\p{L}\p{N}’']+/gu) || []).length;
