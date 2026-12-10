// Math Literacy Studio: every vocabulary word of the skill on screen becomes a button that opens the shared word popup
// (shared/bcpss/word-popup.js): a picture, the skill's own student-friendly definition, an example, the Spanish cognate and Listen.
//
// One pass per render, from math-literacy.js mount(): the skill comes from the route, the words from that skill's `vocab[]`.
// The picture is the word's own math picture (`vocab[].visual`, drawn by visuals.js) when it has one, otherwise an emoji from
// word-pictures.js (MLS words and better meanings) or from the shared term bank. Headings, buttons, form controls, answer choices
// and any panel that asks a question stay plain text, so the popup never gives an answer away.
import { loadSkill } from "./content.js";
import { renderVisual } from "./visuals.js";
import { MLS_WORD_PICTURES } from "./word-pictures.js";

const SKILL_ID = /^g[0-8]\.[a-z]+$/;
const dotted = (seg) => String(seg || "").replace(/^(g[0-8])-/, "$1.");

/** Represent & Explain tasks are not stored per skill; these are the skills whose words each task uses. */
export const EXPLAIN_SKILLS = {
  "ratio-tape": ["g6.ratios"],
  "compare-bars": ["g4.multcompare"],
  "unit-rate-steps": ["g6.unitrates"],
  "two-strategies": ["g6.unitrates", "g6.ratios"],
  "find-the-mistake": ["g6.ratios", "g6.unitrates", "g6.fracdec"],
};

/** The skill ids whose words this route shows: /<view>/<skill>[/<skill>], /tool/<x>?skill=<id>, /explain/<task>. */
export function skillIdsForRoute(route = {}, search = "") {
  if (route.id === "explain") return EXPLAIN_SKILLS[route.sub] || [];
  const ids = [route.sub, route.sub2, new URLSearchParams(search).get("skill")]
    .map(dotted)
    .filter((id) => SKILL_ID.test(id));
  return [...new Set(ids)].slice(0, 1);
}

/** Places that stay plain text: titles, navigation, controls, tiles a student builds with, answer areas, hidden text. */
export const SKIP = [
  "h1, h2, h3, h4, h5, h6, [role='heading'], nav, [role='navigation'], legend, label, option",
  "[class*='hero'], .crumbs, .breadcrumb, .eyebrow, .visually-hidden, .sr-only, [aria-hidden='true'], [hidden]",
  "[role='button'], [role='radio'], [role='option'], [role='tab'], [role='checkbox'], [role='switch'], [role='menuitem']",
  "[draggable='true'], .mlq-tile, code, pre, kbd, math, canvas",
].join(", ");

// A question with answers to pick: choice buttons, answer radios, a list box, tiles to place. Text in the same panel is left
// alone. A typed answer box alone does not count: its prompt (a word problem, a sentence with a blank) is reading the popup helps.
const ANSWER = [
  "[class*='choice'], [class*='-opt'], [class*='options'], [role='listbox'], input[type='radio'][name*='answer']",
  "[draggable='true'], .mlq-tile",
].join(", ");
const ZONE =
  "section, article, fieldset, form, dialog, [role='group'], [role='region'], [role='dialog'], .panel, li";

// Pages that mark every question themselves with data-no-wordpop (Language Quest) skip the guess above.
const MARKED = ".mlq-page, [data-wordpop-marked]";

/** True when `el` sits in the nearest panel that also asks a question (the popup would answer it). */
export function inAnswerZone(el) {
  if (el?.closest?.(MARKED)) return false;
  const zone = el?.closest?.(ZONE);
  return Boolean(zone?.querySelector(ANSWER));
}

const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** { image?, emoji, alt } for one vocabulary word, or null when there is no picture at all. */
export function pictureFor(word, slug, shared = {}) {
  const own = MLS_WORD_PICTURES[slug];
  const bank = shared[slug]?.emoji ? shared[slug] : null;
  const emoji = own?.[0] || bank?.emoji || "";
  const alt = own?.[1] || bank?.alt || "";
  if (word.visual) {
    try {
      const v = renderVisual(word.visual);
      if (v?.svg) return { image: svgUrl(v.svg), emoji: emoji || "🔢", alt: v.alt || alt };
    } catch {
      // a picture that cannot be drawn falls back to the emoji below
    }
  }
  return emoji ? { emoji, alt } : null;
}

/** Popup entries for the words of `skills`, one per term (the first skill that defines a term wins). */
export function entriesFor(skills, { slug, shared = {} }) {
  const out = new Map();
  for (const skill of skills || [])
    for (const word of skill?.vocab || []) {
      const id = slug(word.term || "");
      if (!id || out.has(id) || !word.def) continue;
      out.set(id, {
        term: word.term,
        def: word.def,
        example: word.example || "",
        es: word.cognateEs || "",
        ...pictureFor(word, id, shared),
      });
    }
  return [...out.values()];
}

/** Attach the popups for `skills` inside `page` with the given popup module; returns the popup module's disconnect(). */
export function attachSkillWords(page, skills, { popup, slug, shared }) {
  return popup.attachWordPopups(page, entriesFor(skills, { slug, shared }), {
    skip: SKIP,
    accept: (el) => !inAnswerZone(el),
  });
}

// ---------------------------------------------------------------------------------------------------- page lifecycle
let stop = null;
let popupModule = null;
let turn = 0;
let sharedPictures = null;
const loadShared = () => {
  sharedPictures ||= fetch("/shared/bcpss/term-pictures.json")
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => {
      sharedPictures = null;
      return {};
    });
  return sharedPictures;
};

/** Call after every render of a Math Literacy Studio page. Safe to call again: the previous pass is undone first. */
export function mountWordPops(root, ctx) {
  const mine = ++turn;
  stop?.();
  stop = null;
  const page = root?.querySelector?.(".ml-page");
  const ids = skillIdsForRoute(ctx?.route, location.search);
  if (!page || !ids.length) return;
  Promise.all([
    import("/shared/bcpss/word-popup.js"),
    import("/bcpss-teachers/bcpss-term-match.js"),
    loadShared(),
    Promise.all(ids.map((id) => loadSkill(id).catch(() => null))),
  ])
    .then(([popup, match, shared, skills]) => {
      if (mine !== turn || !page.isConnected) return;
      popupModule = popup;
      stop = attachSkillWords(page, skills.filter(Boolean), {
        popup,
        slug: match.termSlug,
        shared,
      });
    })
    .catch((e) => console.warn("[math-literacy] word popups unavailable", e));
}

/** Call when leaving the studio: closes an open popup and restores the plain words. */
export function unmountWordPops() {
  turn++;
  stop?.();
  stop = null;
  popupModule?.closeWordPopup?.();
}
