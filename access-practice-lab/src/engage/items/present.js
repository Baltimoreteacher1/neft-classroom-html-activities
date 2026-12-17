// Richer ways to show an existing item. The item, its answer key and the saved answer do not change: each of these
// draws the same data and returns the same answer shape, so switching the flag off (or an item this file does not
// know) falls back to the standard controls in src/items.js with the learner's answer intact.
//
//   drag-sort           sort items:   cards move into bins                      answer { itemId: category }
//   highlight-evidence  hotText items: sentences are marked inside running text answer [sentenceId]
//   word-tiles          cloze items:  word tiles fill the gaps                  answer { blankId: option }
//                       order items:  sentence tiles build the paragraph        answer [itemId]
//
// Which activities use one: content/interactions.json, or an `interaction` list on the activity itself.
import { initialOrder } from "../../items.js";
import { announce, asList, html, icon, raw } from "../../util.js";
import { applyTokens } from "../tokens.js";
import { enableDrag } from "./drag.js";

const IGN = raw("data-nsr-ignore");
const FITS = { "drag-sort": ["sort"], "highlight-evidence": ["hotText"], "word-tiles": ["cloze", "order"] };
export const PRESENT_KINDS = Object.freeze(Object.keys(FITS));

/** Every interaction listed for this activity: [kind]. */
export const kindsFor = (a, map) => asList(a?.interaction || map?.activities?.[a?.id]);
/** The one that draws the answer area, or "" for the standard controls. */
export const presentFor = (a, map) => kindsFor(a, map).find((kind) => FITS[kind]?.includes(a.type)) || "";

// What is picked up, which gap is open, and an unfinished tile order. This visit only, one activity at a time.
let st = { id: "", held: "", blank: "", order: null };
const state = (a) => {
  if (st.id !== a.id) st = { id: a.id, held: "", blank: "", order: null };
  return st;
};
const catsOf = (a) => (a.categories || []).map((c) => (typeof c === "string" ? c : c.id));
const locked = (reveal) => Boolean(reveal && reveal !== "none");
const grip = raw('<span class="eg-grip" data-eg-grip aria-hidden="true"></span>');
const tone = (reveal, ok) => (locked(reveal) ? (ok ? "is-right" : "is-wrong") : "");

// ── drawing ───────────────────────────────────────────────────────────────────
function dragSortHTML(I, a, answer, reveal) {
  const got = answer || {};
  const { held } = state(a);
  const off = locked(reveal) ? raw("disabled") : "";
  const card = (it) => html`<li><button type="button" class="eg-card ${got[it.id] ? tone(reveal, got[it.id] === it.answer) : ""}" data-eg-card="${it.id}" aria-pressed="${held === it.id}" ${off} ${IGN}>${locked(reveal) ? "" : grip}<span>${it.text}</span></button>
      ${reveal === "full" && got[it.id] !== it.answer ? html`<p class="sort-fix">${I.T("Belongs in:", "Va en:")} <strong>${it.answer}</strong></p>` : ""}</li>`;
  const left = a.items.filter((it) => !got[it.id]);
  return html`<div class="eg-sort" data-eg-present="drag-sort">
    <section class="eg-tray" data-eg-bin="" aria-label="${I.S("Cards to sort", "Tarjetas para clasificar")}">
      ${left.length ? html`<ul>${left.map(card)}</ul>` : html`<p class="eg-empty">${I.T("Every card has a place.", "Todas las tarjetas tienen su lugar.")}</p>`}
    </section>
    <div class="eg-bins">${catsOf(a).map((c) => {
      const inside = a.items.filter((it) => got[it.id] === c);
      return html`<section class="eg-bin" data-eg-bin="${c}"><h3>${c}</h3>
        ${held && !off ? html`<button type="button" class="eg-put" data-eg-put="${c}" ${IGN}>${I.T("Put it here", "Ponla aquí")}</button>` : ""}
        <ul aria-label="${c}">${inside.map(card)}</ul></section>`;
    })}</div>
    ${off ? "" : html`<p class="hint-line">${I.T("Tap a card, then tap where it goes. You can also drag it.", "Toca una tarjeta y luego toca su lugar. También puedes arrastrarla.")}</p>`}
  </div>`;
}

function highlightHTML(I, a, answer, reveal) {
  const chosen = new Set(answer || []);
  const right = new Set(a.answers || []);
  const line = (s) => html`<span role="button" tabindex="${locked(reveal) ? -1 : 0}" class="eg-mark ${chosen.has(s.id) ? tone(reveal, right.has(s.id)) : reveal === "full" && right.has(s.id) ? "is-answer" : ""}" aria-pressed="${chosen.has(s.id)}" ${locked(reveal) ? raw('aria-disabled="true"') : ""} data-eg-mark="${s.id}" ${IGN}>${s.text}</span> `;
  // When the passage holds every sentence, mark inside the real paragraphs; otherwise the sentences are the passage.
  const paras = asList(a.passage);
  const inText = paras.length && a.sentences.every((s) => paras.some((p) => p.includes(s.text)));
  const body = inText
    ? paras.map((p) => {
        const found = a.sentences.filter((s) => p.includes(s.text)).sort((x, y) => p.indexOf(x.text) - p.indexOf(y.text));
        let at = 0;
        const parts = found.map((s) => {
          const i = p.indexOf(s.text, at);
          if (i < 0) return "";
          const before = p.slice(at, i);
          at = i + s.text.length;
          return html`${before}${line(s)}`;
        });
        return html`<p>${parts}${p.slice(at)}</p>`;
      })
    : html`<p>${a.sentences.map(line)}</p>`;
  const n = right.size;
  return html`<div class="eg-highlight" data-eg-present="highlight-evidence" role="group" aria-label="${I.S("Mark the evidence", "Marca la evidencia")}">${body}
    ${locked(reveal) ? "" : html`<p class="hint-line">${icon("highlighter")} ${I.T(`Tap a sentence to highlight it. Choose ${n}.`, `Toca una oración para resaltarla. Elige ${n}.`)}</p>`}</div>`;
}

const blanksOf = (a) => (a.segments || []).filter((s) => s.blank).map((s) => s.blank);
const openBlank = (a, got) => {
  const blanks = blanksOf(a);
  return blanks.find((b) => b.id === state(a).blank) || blanks.find((b) => !got[b.id]) || blanks[0];
};

function gapTilesHTML(I, a, answer, reveal) {
  const got = answer || {};
  const open = openBlank(a, got);
  let n = 0;
  return html`<div class="eg-tiles" data-eg-present="word-tiles">
    <p class="eg-sentence">${(a.segments || []).map((s) => {
      if (!s.blank) return s.text;
      n++;
      const b = s.blank;
      const word = got[b.id];
      return html`<button type="button" class="eg-gap ${word ? tone(reveal, word === b.answer) : ""} ${!locked(reveal) && b.id === open?.id ? "is-open" : ""}" data-eg-gap="${b.id}" aria-label="${I.S(`Gap ${n}: ${word || "empty"}`, `Espacio ${n}: ${word || "vacío"}`)}" ${locked(reveal) ? raw("disabled") : ""} ${IGN}>${word || raw("&nbsp;")}</button>${reveal === "full" && word !== b.answer ? html`<span class="cloze-fix">${b.answer}</span>` : ""}`;
    })}</p>
    ${locked(reveal) || !open ? "" : html`<div class="eg-tray" role="group" aria-label="${I.S(`Word tiles for gap ${blanksOf(a).indexOf(open) + 1}`, `Fichas para el espacio ${blanksOf(a).indexOf(open) + 1}`)}">
      <p class="eg-tray-label">${I.T(`Gap ${blanksOf(a).indexOf(open) + 1}: which word fits?`, `Espacio ${blanksOf(a).indexOf(open) + 1}: ¿qué palabra va?`)}</p>
      <ul>${(open.options || []).map((o) => html`<li><button type="button" class="eg-tile" data-eg-tile="${o}" aria-pressed="${got[open.id] === o}" ${IGN}>${grip}<span>${o}</span></button></li>`)}</ul></div>
      <p class="hint-line">${I.T("Tap a tile to place it. Tap a gap to change it.", "Toca una ficha para ponerla. Toca un espacio para cambiarlo.")}</p>`}
  </div>`;
}

const orderOf = (a, answer) => state(a).order || (answer?.length ? answer : []);

function orderTilesHTML(I, a, answer, reveal) {
  const ids = locked(reveal) ? answer || [] : orderOf(a, answer);
  const by = new Map(a.items.map((it) => [it.id, it]));
  const left = initialOrder(a).filter((id) => !ids.includes(id));
  return html`<div class="eg-tiles is-order" data-eg-present="word-tiles">
    <ol class="eg-line" data-eg-line aria-label="${I.S("Your order", "Tu orden")}">
      ${ids.map((id, i) => html`<li><button type="button" class="eg-tile ${tone(reveal, a.answer[i] === id)}" data-eg-back="${id}" aria-label="${I.S(`${i + 1}: ${by.get(id)?.text}. Take it back`, `${i + 1}: ${by.get(id)?.text}. Quitar`)}" ${locked(reveal) ? raw("disabled") : ""} ${IGN}><span class="eg-n" aria-hidden="true">${i + 1}</span><span>${by.get(id)?.text}</span></button></li>`)}
      ${left.length && !locked(reveal) ? html`<li class="eg-slot"><span class="eg-n" aria-hidden="true">${ids.length + 1}</span> ${I.T("What comes next?", "¿Qué sigue?")}</li>` : ""}
    </ol>
    ${left.length && !locked(reveal) ? html`<div class="eg-tray" role="group" aria-label="${I.S("Tiles to place", "Fichas para colocar")}"><ul>${left.map((id) => html`<li><button type="button" class="eg-tile" data-eg-add="${id}" ${IGN}>${grip}<span>${by.get(id)?.text}</span></button></li>`)}</ul></div>` : ""}
    ${locked(reveal) ? "" : html`<p class="hint-line">${I.T("Tap the tiles in order. Tap a placed tile to take it back.", "Toca las fichas en orden. Toca una ficha colocada para quitarla.")}</p>`}
  </div>`;
}

export function presentHTML(kind, I, a, answer, { reveal = "none" } = {}) {
  applyTokens();
  if (kind === "drag-sort") return dragSortHTML(I, a, answer, reveal);
  if (kind === "highlight-evidence") return highlightHTML(I, a, answer, reveal);
  return a.type === "order" ? orderTilesHTML(I, a, answer, reveal) : gapTilesHTML(I, a, answer, reveal);
}

/** Whether Check can be pressed. An unfinished tile order is never sent as an answer. */
export function presentReady(kind, a, answer) {
  return kind === "word-tiles" && a.type === "order" ? orderOf(a, answer).length === a.items.length : undefined;
}

// ── answering ─────────────────────────────────────────────────────────────────
const textOf = (a, id) => a.items.find((it) => it.id === id)?.text || "";

function place(I, a, answer, id, cat) {
  const next = { ...(answer || {}) };
  if (cat) next[id] = cat;
  else delete next[id];
  state(a).held = "";
  announce(cat ? I.S(`${textOf(a, id)}: ${cat}.`, `${textOf(a, id)}: ${cat}.`) : I.S("Card taken back.", "Tarjeta devuelta."), { toast: false });
  const waiting = a.items.find((it) => !next[it.id]);
  return { answer: next, focus: waiting ? `[data-eg-card="${CSS.escape(waiting.id)}"]` : "[data-check]" };
}

function setOrder(a, ids, focus) {
  const s = state(a);
  s.order = ids;
  // Only a finished order is an answer, so the saved one always holds every item.
  return ids.length === a.items.length ? { answer: ids, focus: "[data-check]" } : { redraw: true, focus };
}

/** One click on a presented item: { answer } to save, { redraw } to draw again, or null when it was not for us. */
export function presentClick(kind, I, a, answer, t) {
  const s = state(a);
  if (kind === "drag-sort") {
    const put = t.closest("[data-eg-put]");
    if (put && s.held) return place(I, a, answer, s.held, put.dataset.egPut);
    const card = t.closest("[data-eg-card]");
    if (card) {
      s.held = s.held === card.dataset.egCard ? "" : card.dataset.egCard;
      if (s.held) announce(I.S("Picked up. Choose a group.", "Tarjeta elegida. Elige un grupo."), { toast: false });
      return { redraw: true, focus: s.held ? "[data-eg-put]" : `[data-eg-card="${CSS.escape(card.dataset.egCard)}"]` };
    }
    const bin = s.held && t.closest(".eg-bin[data-eg-bin]");
    return bin ? place(I, a, answer, s.held, bin.dataset.egBin) : null;
  }
  if (kind === "highlight-evidence") {
    const mark = t.closest("[data-eg-mark]");
    if (!mark) return null;
    const set = new Set(answer || []);
    set.has(mark.dataset.egMark) ? set.delete(mark.dataset.egMark) : set.add(mark.dataset.egMark);
    return { answer: [...set] };
  }
  if (a.type === "order") {
    const ids = orderOf(a, answer);
    const add = t.closest("[data-eg-add]");
    if (add && !ids.includes(add.dataset.egAdd)) {
      announce(`${ids.length + 1}: ${textOf(a, add.dataset.egAdd)}`, { toast: false });
      return setOrder(a, [...ids, add.dataset.egAdd], "[data-eg-add]");
    }
    const back = t.closest("[data-eg-back]");
    if (back) return setOrder(a, ids.filter((id) => id !== back.dataset.egBack), `[data-eg-add="${CSS.escape(back.dataset.egBack)}"]`);
    return null;
  }
  const got = answer || {};
  const gap = t.closest("[data-eg-gap]");
  if (gap) {
    s.blank = gap.dataset.egGap;
    return { redraw: true, focus: "[data-eg-tile]" };
  }
  const tile = t.closest("[data-eg-tile]");
  return tile ? fill(I, a, got, openBlank(a, got), tile.dataset.egTile) : null;
}

function fill(I, a, got, blank, word) {
  const next = { ...got, [blank.id]: word };
  const waiting = blanksOf(a).find((b) => !next[b.id]);
  state(a).blank = waiting?.id || blank.id;
  announce(I.S(`Gap ${blanksOf(a).indexOf(blank) + 1}: ${word}.`, `Espacio ${blanksOf(a).indexOf(blank) + 1}: ${word}.`), { toast: false });
  return { answer: next, focus: waiting ? "[data-eg-tile]" : "[data-check]" };
}

/** Dragging. `apply(result)` receives the same results presentClick returns. `answerNow` reads the saved answer. */
export function mountPresent(kind, root, I, a, answerNow, apply) {
  const area = root.querySelector("[data-eg-present]");
  if (!area) return () => {};
  if (kind === "drag-sort")
    return enableDrag(area, {
      card: "[data-eg-card]",
      place: "[data-eg-bin]",
      onDrop: (card, bin) => {
        const id = card.dataset.egCard;
        if (bin.dataset.egBin || answerNow()?.[id]) apply(place(I, a, answerNow(), id, bin.dataset.egBin));
      },
    });
  if (kind !== "word-tiles") return () => {};
  if (a.type === "order")
    return enableDrag(area, { card: "[data-eg-add]", place: "[data-eg-line]", onDrop: (card) => apply(presentClick(kind, I, a, answerNow(), card)) });
  return enableDrag(area, {
    card: "[data-eg-tile]",
    place: "[data-eg-gap]",
    onDrop: (card, gap) => {
      const blank = blanksOf(a).find((b) => b.id === gap.dataset.egGap);
      // A tile belongs to the open gap's word set; it can only land in a gap that offers that word.
      if (blank?.options.includes(card.dataset.egTile)) apply(fill(I, a, answerNow() || {}, blank, card.dataset.egTile));
    },
  });
}
