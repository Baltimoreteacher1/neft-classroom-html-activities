// Word popup: one accessible dialog that shows a vocabulary word with a picture and a simple definition.
// Browser ES module. Load shared/bcpss/word-popup.css on the page (this module also adds the link if it is missing).
//
//   openWordPopup({ term, def, emoji, image, alt, example, es, esDef, anchor, large }) -> { close, update }
//   wordButton({ term, def, emoji, image, alt, example, className, large })  -> <button> that opens the popup
//   attachWordPopups(root, entries, { band, observe }) -> disconnect()       wraps vocabulary words in running text
//   attachUnitWordPopups(root, { unitId, grade }) -> Promise<disconnect()>   the unit's own vocabulary, any page
//   termEntryFor(termOrId, band) -> Promise<{ term, def, emoji, alt } | null>
//
// The term bank (shared/bcpss/term-defs.json, built by tools/build-bcpss-terms.mjs) and the picture map
// (shared/bcpss/term-pictures.json, optional) are fetched on first use, never imported statically.
import { termRegex, termSlug } from "../../bcpss-teachers/bcpss-term-match.js";
import {
  stopSpeaking,
  tts,
  ttsAvailable,
} from "../../bcpss-teachers/language-studio/studio-core.js";

const BANDS = ["K-2", "3-5", "6-8"];
const DEFS_URL = new URL("./term-defs.json", import.meta.url);
const PICS_URL = new URL("./term-pictures.json", import.meta.url);
const CSS_URL = new URL("./word-popup.css", import.meta.url);

const emojiOf = (value) => {
  const t = String(value || "").trim();
  return t && /[^\x00-\x7f]/.test(t) ? t : "";
};

function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "text") node.textContent = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...kids.filter(Boolean));
  return node;
}

function ensureStyles() {
  if (document.querySelector('link[href*="word-popup.css"]')) return;
  document.head.append(el("link", { rel: "stylesheet", href: CSS_URL.href }));
}

// ---------- term data (lazy, cached; a failed load is retried on the next call) ----------
const cache = new Map();
function loadJson(url) {
  if (!cache.has(url.href)) {
    const p = (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url.pathname}: ${res.status}`);
      return res.json();
    })().catch(() => {
      cache.delete(url.href);
      return {};
    });
    cache.set(url.href, p);
  }
  return cache.get(url.href);
}

/** The definition for `band`, else the closest band that has one (simplest first when no band is given). */
function defFor(defs, band) {
  const have = BANDS.filter((b) => defs?.[b]);
  if (!have.length) return "";
  const want = BANDS.indexOf(band);
  if (want < 0) return defs[have[0]];
  const nearest = [...have].sort(
    (a, b) => Math.abs(BANDS.indexOf(a) - want) - Math.abs(BANDS.indexOf(b) - want),
  )[0];
  return defs[nearest];
}

/** Resolve a term (or its id) to { term, def, emoji, alt }. Null when the term bank does not have it. */
export async function termEntryFor(termOrId, band) {
  const id = termSlug(termOrId);
  const [terms, pics] = await Promise.all([loadJson(DEFS_URL), loadJson(PICS_URL)]);
  const t = terms[id];
  if (!t) return null;
  const pic = pics[id] || {};
  return { term: t.term, def: defFor(t.defs, band), emoji: emojiOf(pic.emoji), alt: pic.alt || "" };
}

// ---------- the dialog ----------
let current = null;
let uid = 0;
const FOCUSABLE = "button:not([disabled]), [href], input, [tabindex]:not([tabindex='-1'])";

function pictureNode({ image, emoji, alt, term }) {
  const label = alt || `Picture for ${term}`;
  const tile = el("div", { class: "wp-pic", role: "img", "aria-label": label });
  const showEmoji = () => {
    const glyphs = emojiOf(emoji) || "📖";
    // Several emoji share the tile: each gets smaller so the row fits on one line.
    const count =
      typeof Intl?.Segmenter === "function"
        ? [...new Intl.Segmenter().segment(glyphs)].length
        : [...glyphs].length;
    const span = el("span", { class: "wp-pic__emoji", "aria-hidden": "true", text: glyphs });
    if (count > 1) span.style.setProperty("--wp-emoji-n", String(count));
    tile.replaceChildren(span);
    tile.classList.toggle("wp-pic--blank", !emojiOf(emoji));
  };
  if (image) {
    const img = el("img", { class: "wp-pic__img", src: image, alt: "", loading: "lazy" });
    img.addEventListener("error", showEmoji);
    tile.append(img);
  } else showEmoji();
  return tile;
}

export function openWordPopup({
  term,
  def,
  emoji,
  image,
  alt,
  example,
  es,
  esDef,
  anchor,
  large,
} = {}) {
  if (!term) return null;
  ensureStyles();
  const opener = anchor || document.activeElement;
  current?.close({ restoreFocus: false });
  const id = ++uid;
  const fields = { term, def, emoji, image, alt, example, es, esDef };

  const overlay = el("div", { class: "wp-overlay", "data-no-wordpop": "" });
  const dialog = el("div", {
    class: `wp-dialog${large ? " wp-dialog--large" : ""}`,
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": `wpTerm${id}`,
    tabindex: "-1",
  });
  const closeBtn = el(
    "button",
    { type: "button", class: "wp-close", "aria-label": "Close" },
    el("span", { "aria-hidden": "true", text: "×" }),
  );
  const body = el("div", { class: "wp-body" });
  dialog.append(closeBtn, body);
  overlay.append(dialog);

  function paint() {
    const heading = el("h2", { class: "wp-term", id: `wpTerm${id}`, text: fields.term });
    const kids = [pictureNode(fields), heading];
    if (ttsAvailable()) {
      const listen = el(
        "button",
        {
          type: "button",
          class: "wp-listen",
          "aria-label": `Listen to the word ${fields.term} and its meaning`,
        },
        "Listen",
      );
      listen.addEventListener("click", () =>
        tts([fields.term, fields.def].filter(Boolean).join(". ")),
      );
      kids.push(listen);
    }
    if (fields.def)
      kids.push(
        el("p", {
          class: "wp-def",
          id: `wpDef${id}`,
          text: fields.def[0].toUpperCase() + fields.def.slice(1),
        }),
      );
    if (fields.example)
      kids.push(el("p", { class: "wp-example" }, el("b", { text: "Example: " }), fields.example));
    if (fields.es)
      kids.push(
        el(
          "p",
          { class: "wp-es", lang: "es" },
          el("b", { text: fields.es }),
          fields.esDef ? `: ${fields.esDef}` : "",
        ),
      );
    body.replaceChildren(...kids);
    if (fields.def) dialog.setAttribute("aria-describedby", `wpDef${id}`);
    else dialog.removeAttribute("aria-describedby");
  }
  paint();

  const handle = {
    close({ restoreFocus = true } = {}) {
      if (current !== handle) return;
      current = null;
      stopSpeaking();
      overlay.remove();
      if (restoreFocus && opener?.isConnected) opener.focus({ preventScroll: true });
    },
    /** Fill in fields that arrived late (definition, picture). Never blanks a field that is already shown. */
    update(more) {
      for (const [k, v] of Object.entries(more || {})) if (v && !fields[k]) fields[k] = v;
      if (current === handle) paint();
    },
  };
  closeBtn.addEventListener("click", () => handle.close());
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) handle.close();
  });
  overlay.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      handle.close();
    } else if (e.key === "Tab") {
      const stops = [...dialog.querySelectorAll(FOCUSABLE)];
      const at = stops.indexOf(document.activeElement);
      if (e.shiftKey && at <= 0) stops.at(-1).focus();
      else if (!e.shiftKey && at === stops.length - 1) stops[0].focus();
      else return;
      e.preventDefault();
    }
  });

  current = handle;
  document.body.append(overlay);
  dialog.focus({ preventScroll: true });
  return handle;
}

/** Close the open popup, if any, without moving focus (for a page that is being torn down). */
export const closeWordPopup = () => current?.close({ restoreFocus: false });

// ---------- buttons ----------
function makeButton(entry, label, className, band) {
  ensureStyles(); // the buttons are styled from the moment they exist, not from the first popup
  const btn = el("button", {
    type: "button",
    class: `wp-word${className ? ` ${className}` : ""}`,
    "aria-haspopup": "dialog",
    "data-wordpop": termSlug(entry.term),
    text: label,
  });
  btn.addEventListener("click", () => {
    const popup = openWordPopup({ ...entry, anchor: btn });
    if (popup && !(entry.def && entry.emoji)) {
      termEntryFor(entry.term, band).then(
        (t) => t && popup.update({ def: t.def, emoji: t.emoji, alt: t.alt }),
      );
    }
  });
  return btn;
}

/** A button showing the term; pressing it opens the popup. Missing definition or picture are looked up on press. */
export function wordButton({ term, def, emoji, image, alt, example, className, large } = {}) {
  return makeButton({ term, def, emoji, image, alt, example, large }, term, className);
}

// ---------- vocabulary words inside running text ----------
const SKIP =
  "a, button, input, textarea, select, script, style, svg, summary, [contenteditable], [data-no-wordpop], [data-wordpop]";
const BLOCK = "p, li, td, th, dd, dt, blockquote, h1, h2, h3, h4, h5, h6, figcaption, div";

/**
 * Turn the first whole-word occurrence of each entry's term, per paragraph-like block, into a word button.
 * entries: [{ term, def, emoji, image, alt, example }]. Returns a function that stops watching and restores the text.
 * With `observe` (default true) text added to `root` later is scanned too.
 * `skip` (a selector) adds places that stay plain text; `accept(element)` returning false leaves that text node's parent alone
 * (for example a quiz whose answer the popup would give away).
 */
export function attachWordPopups(root, entries, { band, observe = true, skip = "", accept } = {}) {
  const skipSel = skip ? `${SKIP}, ${skip}` : SKIP;
  const rules = (entries || [])
    .filter((e) => e?.term)
    .sort((a, b) => b.term.length - a.term.length)
    .map((entry) => ({ entry, key: termSlug(entry.term), re: termRegex(entry.term, "gi") }));
  const made = new Set();

  function wrapNode(node) {
    const text = node.data;
    const hits = [];
    for (const r of rules)
      for (const m of text.matchAll(r.re))
        hits.push({ start: m.index, end: m.index + m[0].length, rule: r });
    if (!hits.length) return;
    hits.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
    const block = node.parentElement.closest(BLOCK) || root;
    const used = new Set();
    const keep = [];
    let edge = 0;
    for (const h of hits) {
      if (h.start < edge || used.has(h.rule.key)) continue;
      if (block.querySelector(`[data-wordpop="${h.rule.key}"]`)) continue;
      used.add(h.rule.key);
      keep.push(h);
      edge = h.end;
    }
    if (!keep.length) return;
    const parts = [];
    let at = 0;
    for (const h of keep) {
      if (h.start > at) parts.push(text.slice(at, h.start));
      const btn = makeButton(h.rule.entry, text.slice(h.start, h.end), "wp-word--inline", band);
      made.add(btn);
      parts.push(btn);
      at = h.end;
    }
    if (at < text.length) parts.push(text.slice(at));
    node.replaceWith(...parts);
  }

  function scan(scope) {
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) =>
        n.data.trim() &&
        n.parentElement &&
        !n.parentElement.closest(skipSel) &&
        (!accept || accept(n.parentElement))
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT,
    });
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    for (const n of nodes) wrapNode(n);
  }

  scan(root);

  let watcher = null;
  let timer = 0;
  const pending = new Set();
  if (observe && typeof MutationObserver === "function") {
    const run = () => {
      timer = 0;
      for (const n of pending) if (n.isConnected && root.contains(n)) scan(n);
      pending.clear();
      watcher.takeRecords(); // our own wrapping must not wake the observer again
    };
    watcher = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") pending.add(r.target.parentElement || root);
        for (const n of r.addedNodes) {
          if (n.nodeType === 1 && n.hasAttribute("data-wordpop")) continue;
          pending.add(n.nodeType === 1 ? n : n.parentElement || root);
        }
      }
      if (pending.size && !timer) timer = window.setTimeout(run, 60);
    });
    watcher.observe(root, { childList: true, subtree: true, characterData: true });
  }

  return function disconnect() {
    watcher?.disconnect();
    window.clearTimeout(timer);
    pending.clear();
    for (const btn of made)
      if (btn.isConnected) btn.replaceWith(document.createTextNode(btn.textContent));
    made.clear();
    root.normalize();
  };
}

/** The reading band a grade belongs to (K-2, 3-5, 6-8); unknown grades get the simplest definitions. */
export const bandForGrade = (grade) => {
  const n = String(grade).toUpperCase() === "K" ? 0 : Number.parseInt(grade, 10);
  return Number.isNaN(n) ? "K-2" : n <= 2 ? "K-2" : n <= 5 ? "3-5" : "6-8";
};

/**
 * Make every vocabulary word of one unit clickable inside `root`: a picture and a simple definition for the
 * unit's grade band. One call per page; pages that switch units call the returned disconnect first.
 */
export async function attachUnitWordPopups(root, { unitId, grade } = {}) {
  if (!root || !unitId) return () => {};
  const band = bandForGrade(grade ?? unitId.match(/^g(k|\d+)-/i)?.[1]);
  const [terms, pics] = await Promise.all([loadJson(DEFS_URL), loadJson(PICS_URL)]);
  const entries = Object.entries(terms)
    .filter(([, t]) => t.units?.includes(unitId))
    .map(([id, t]) => {
      const pic = pics[id] || {};
      return {
        term: t.term,
        def: defFor(t.defs, band),
        emoji: emojiOf(pic.emoji),
        alt: pic.alt || "",
      };
    })
    .filter((e) => e.def);
  return attachWordPopups(root, entries, { band });
}
