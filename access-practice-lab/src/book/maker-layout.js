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

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const round1 = (n) => Math.round(n * 10) / 10;
export const FEELINGS = Object.freeze(["happy", "surprised", "worried", "sad", "angry", "thinking"]);
export const MOODS = Object.freeze(["", "fireflies", "snow", "rain", "dust"]);
export const SAY_KINDS = Object.freeze(["speech", "thought", "shout"]);

/**
 * Where each picture part of a story page goes: the default spot for the layout, moved, resized and flipped by the
 * student (p.pos[slot] = { x, y, s, f }: top-left in page %, size factor, flipped). Slots: who0, who1, thing.
 * Returned in drawing order, which is also the order of their elements on the page.
 */
export function pictureItems(p, group, side) {
  const band = { little: 26, middle: 30, upper: 34 }[group] || 30;
  const who = (p.who || []).filter(isArt).slice(0, 2);
  const top = 100 - band - 4;
  const items = [];
  const ch = (h) => round1(h * RATIO * (2 / 3));
  if (side) {
    if (who[0]) items.push({ slot: "who0", key: who[0], x: who[1] ? 2 : 10, y: 28, w: ch(66), h: 66, flip: false });
    if (who[1]) items.push({ slot: "who1", key: who[1], x: 22, y: 32, w: ch(60), h: 60, flip: true });
    if (isArt(p.thing)) items.push({ slot: "thing", key: p.thing, x: 28, y: 8, w: 15, h: round1(15 / RATIO), flip: false });
  } else {
    const h = top - 8;
    if (who[0]) items.push({ slot: "who0", key: who[0], x: who[1] ? 8 : 12, y: 6, w: ch(h), h, flip: false });
    if (who[1]) items.push({ slot: "who1", key: who[1], x: 66, y: 8, w: ch(h - 2), h: h - 2, flip: true });
    if (isArt(p.thing))
      items.push({ slot: "thing", key: p.thing, x: who[1] ? 42 : 58, y: top - 24, w: 16, h: round1(16 / RATIO), flip: false });
  }
  for (const it of items) {
    const o = p.pos?.[it.slot];
    if (!o) continue;
    const sc = clamp(Number(o.s) || 1, 0.4, 2.2);
    it.w = round1(it.w * sc);
    it.h = round1(it.h * sc);
    if (Number.isFinite(o.x)) it.x = round1(clamp(o.x, -it.w / 2, 100 - it.w / 2));
    if (Number.isFinite(o.y)) it.y = round1(clamp(o.y, -it.h / 2, 100 - it.h / 3));
    if (o.f) it.flip = !it.flip;
  }
  return items;
}

/** Whether a page's words need the picture-left, words-right layout (too long for the band under the picture). */
export function isSideLayout(p, group) {
  const g = GROUPS[group] || GROUPS.middle;
  const text = String(p.text || "").trim();
  const band = { little: 26, middle: 30, upper: 34 }[group] || 30;
  return !!text && fitSize(text, 92, band, g.textSize) < g.textSize * 0.72;
}

/**
 * One story page. `p` is { id, bg, who: [keys], thing, text, narration, pos, feel, mood, say }. Short text sits in a
 * band under the picture; when that would make the words too small, the page switches to picture-left, words-right.
 * The student's characters can wear a feeling (p.feel[slot]), the scene a mood (p.mood: ambience) and the first
 * character can say or think something (p.say: { text, kind }).
 */
export function storyPage(p, group, lang = "en") {
  const g = GROUPS[group] || GROUPS.middle;
  const text = String(p.text || "").trim();
  const band = { little: 26, middle: 30, upper: 34 }[group] || 30;
  const side = isSideLayout(p, group);
  const items = pictureItems(p, group, side);
  const els = items.map((it) => {
    const feel = FEELINGS.includes(p.feel?.[it.slot]) ? p.feel[it.slot] : "";
    return makeElement("art", {
      art: it.key,
      alt: artName(it.key, lang) + (feel ? ` (${feel})` : ""),
      x: it.x,
      y: it.y,
      w: it.w,
      h: it.h,
      flip: it.flip,
      ...(feel ? { expression: feel } : {}),
    });
  });
  const said = String(p.say?.text || "").trim();
  const speaker = items.find((it) => it.slot === "who0") || items.find((it) => it.slot === "who1");
  if (said && speaker) {
    const w = 34;
    const h = clamp(round1(fitSize(said, w, 18, 3.4) < 2.4 ? 24 : 18), 14, 26);
    const rightSide = speaker.x + speaker.w / 2 > 60;
    els.push(
      makeElement("bubble", {
        variant: SAY_KINDS.includes(p.say?.kind) ? p.say.kind : "speech",
        tail: rightSide ? "bottom-right" : "bottom-left",
        x: round1(clamp(rightSide ? speaker.x - w + speaker.w * 0.35 : speaker.x + speaker.w * 0.65, 1, 99 - w)),
        y: round1(clamp(speaker.y - h - 2, 1, 70)),
        w,
        h,
        html: textToHtml(said),
        style: { size: fitSize(said, w - 4, h - 4, 3.4, 1.8), color: INK, font: "comic", align: "center" },
      }),
    );
  }
  if (text)
    els.push(
      side
        ? makeElement("text", {
            role: "body",
            x: 50,
            y: 5,
            w: 46,
            h: 90,
            html: textToHtml(text),
            style: { size: fitSize(text, 46, 90, g.textSize), color: INK, bg: `${PAPER}f2`, font: g.font, lineHeight: 1.4 },
          })
        : makeElement("text", {
            role: "body",
            x: 4,
            y: 100 - band - 4,
            w: 92,
            h: band,
            html: textToHtml(text),
            style: {
              size: fitSize(text, 92, band, g.textSize),
              color: INK,
              bg: `${PAPER}f2`,
              font: g.font,
              lineHeight: 1.4,
              align: group === "little" ? "center" : "left",
            },
          }),
    );
  const page = makePage({
    id: p.id,
    bg: "#e8f1ee",
    bgArt: isArt(p.bg) ? p.bg : "",
    narration: p.narration || "",
    elements: els,
  });
  if (MOODS.includes(p.mood) && p.mood) page.scene = { actions: [], ambience: p.mood, parallax: false };
  return page;
}

/** "This book is for…": the dedication page after the cover. */
export function dedicationPage(s, lang = "en") {
  const words = String(s.dedication || "").trim();
  return makePage({
    id: s.dedId,
    bg: "#fffaf0",
    elements: [
      makeElement("art", { art: "obj-heart", alt: lang === "es" ? "Corazón" : "Heart", x: 44, y: 14, w: 12, h: 16 }),
      makeElement("text", {
        role: "heading",
        x: 12,
        y: 36,
        w: 76,
        h: 40,
        html: textToHtml(words),
        style: { size: fitSize(words, 76, 40, 5, 2.4), color: NAVY, align: "center", font: "fraunces", lineHeight: 1.3 },
      }),
    ],
  });
}

/** "About the Author": the last page, in the student's own words, with the picture they chose for themselves. */
export function aboutPage(s, group, lang = "en") {
  const words = String(s.about || "").trim();
  const g = GROUPS[group] || GROUPS.middle;
  const heading = lang === "es" ? "Sobre el autor" : "About the Author";
  const els = [
    makeElement("text", {
      role: "heading",
      x: 6,
      y: 6,
      w: 88,
      h: 14,
      html: textToHtml(heading),
      style: { size: 5, color: NAVY, font: "fraunces", weight: 700 },
    }),
  ];
  if (isArt(s.authorPic))
    els.push(makeElement("art", { art: s.authorPic, alt: artName(s.authorPic, lang), x: 8, y: 24, w: 24, h: 70 }));
  els.push(
    makeElement("text", {
      role: "body",
      x: 38,
      y: 26,
      w: 56,
      h: 66,
      html: textToHtml(words),
      style: { size: fitSize(words, 56, 66, g.textSize), color: INK, bg: `${PAPER}f2`, font: g.font, lineHeight: 1.45 },
    }),
  );
  return makePage({ id: s.aboutId, bg: "#e6f4f2", elements: els });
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
  const pages = [
    coverPageFor(s, lang),
    ...(String(s.dedication || "").trim() && s.dedId ? [dedicationPage(s, lang)] : []),
    ...s.pages.map((p) => storyPage(p, s.group, lang)),
    ...(String(s.about || "").trim() && s.aboutId ? [aboutPage(s, s.group, lang)] : []),
  ];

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
