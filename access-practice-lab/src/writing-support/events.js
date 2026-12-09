// Click and input handling for the writing helpers. Everything edits the page in place so the learner's place,
// typing and focus are never lost. The learner's plan boxes are saved in the practice record (record.organizer);
// the rest is disposable (state.js). The lab's own input handler keeps saving the draft: helpers that change the
// text do it through the textarea and fire its normal "input" event.
import { toHtml } from "../util.js";
import { bankKey, bankWordsUsed } from "../lang/analyze.js";
import { wordBank } from "../learning.js";
import { canSpeak, speak } from "../speech.js";
import { organizerFor, organizerText } from "./organizers.js";
import { buildInnerHTML, checklistInnerHTML, marksInnerHTML, panelBody, planFor } from "./render.js";
import { isInOrder, sentenceOf } from "./sentence-builder.js";
import { wsState } from "./state.js";
import { writingPicture } from "./scene-map.js";

const note = () => document.querySelector("[data-note]");

/** Put text at the caret (or at the end), keep it a clean separate piece, and let the lab save it. */
function insertText(text, { block = false } = {}) {
  const box = note();
  if (!box) return false;
  const value = box.value;
  const at = typeof box.selectionStart === "number" && document.activeElement === box ? box.selectionStart : value.length;
  const before = value.slice(0, at);
  const after = value.slice(at);
  const lead = !before ? "" : block ? (before.endsWith("\n") ? "" : "\n") : /\s$/.test(before) ? "" : " ";
  box.value = `${before}${lead}${text}${after}`;
  const caret = (before + lead + text).length;
  box.setSelectionRange(caret, caret);
  box.dispatchEvent(new Event("input", { bubbles: true }));
  box.focus();
  return true;
}

function renderBuild(c, a, focusSelector) {
  const plan = planFor(a, c.cur.level);
  const host = document.querySelector("[data-ws-build]");
  if (!plan || !host) return;
  host.innerHTML = toHtml(buildInnerHTML(a, c.I, plan));
  host.querySelector(focusSelector)?.focus();
}

function openTool(c, a, name) {
  const next = wsState.tool.get(a.id) === name ? "" : name;
  wsState.tool.set(a.id, next);
  for (const b of document.querySelectorAll("[data-ws-tool]")) b.setAttribute("aria-expanded", String(b.dataset.wsTool === next));
  for (const p of document.querySelectorAll("[data-ws-panel]")) p.hidden = p.dataset.wsPanel !== next;
}

function download(c, a, text) {
  const body = [a.title, "", a.prompt || "", "", c.I.S("My writing", "Mi escritura"), "", text, ""].join("\n");
  import("../download/run.js").then(({ saveFile }) => saveFile(new TextEncoder().encode(body), `my-writing-${a.id}.txt`, "text/plain;charset=utf-8"));
  c.announce(c.I.S("Your writing was saved as a text file.", "Tu escritura se guardó como archivo de texto."));
}

function print(c, a, text) {
  const win = window.open("", "_blank");
  if (!win) return c.announce(c.I.S("Your browser blocked the print window. Allow pop-ups and try again.", "Tu navegador bloqueó la ventana de impresión. Permite las ventanas emergentes e inténtalo otra vez."));
  const scene = writingPicture(a, "en");
  const blocks = [
    a.picture?.src ? { t: "picture", src: a.picture.src, alt: a.picture.alt } : scene && scene.id !== "idea-card" ? { t: "picture", scene: scene.id, alt: scene.alt } : null,
    { t: "label", text: c.I.S("Prompt", "Consigna") },
    { t: "p", text: a.prompt || a.title },
    { t: "label", text: c.I.S("My writing", "Mi escritura") },
    ...text.split(/\n+/).map((t) => ({ t: "p", text: t })),
  ].filter(Boolean);
  const doc = { lang: c.I.spanish ? "es" : "en", title: a.title, meta: "", blocks, labels: { name: c.I.S("Name", "Nombre"), date: c.I.S("Date", "Fecha"), scan: "" } };
  import("../download/print.js").then(({ openPrintView }) => openPrintView(win, doc, { print: c.I.S("Print", "Imprimir"), close: c.I.S("Close", "Cerrar"), howTo: c.I.S("Print this page or save it as a PDF.", "Imprime esta página o guárdala como PDF.") }));
}

/** Handles a click on a writing helper. Returns true when it did. `c` = { cur, I, save, announce }. */
export function onWritingClick(e, c) {
  const t = e.target.closest?.("[data-ws-tool],[data-ws-insert],[data-ws-chip],[data-ws-chip-back],[data-ws-undo],[data-ws-clear],[data-ws-use-sentence],[data-ws-org-use],[data-ws-hint],[data-ws-marks],[data-ws-more],[data-ws-download],[data-ws-print]");
  if (!t || !c.cur) return false;
  const a = c.cur.activity;
  const text = c.cur.record.notes[a.id] || "";
  const ids = wsState.built.get(a.id) || [];
  if (t.matches("[data-ws-tool]")) openTool(c, a, t.dataset.wsTool);
  else if (t.matches("[data-ws-insert]")) {
    insertText(t.dataset.wsInsert);
    c.announce(c.I.S("Added to your writing.", "Agregado a tu escritura."));
  } else if (t.matches("[data-ws-chip]")) {
    const next = [...ids, t.dataset.wsChip];
    wsState.built.set(a.id, next);
    renderBuild(c, a, "[data-ws-chip], [data-ws-use-sentence], [data-ws-undo]");
    const plan = planFor(a, c.cur.level);
    if (plan && isInOrder(plan, next) && canSpeak()) speak(sentenceOf(plan, next));
  } else if (t.matches("[data-ws-chip-back]")) {
    wsState.built.set(a.id, ids.filter((id) => id !== t.dataset.wsChipBack));
    renderBuild(c, a, "[data-ws-chip]");
  } else if (t.matches("[data-ws-undo]")) {
    wsState.built.set(a.id, ids.slice(0, -1));
    renderBuild(c, a, "[data-ws-chip]");
  } else if (t.matches("[data-ws-clear]")) {
    wsState.built.set(a.id, []);
    renderBuild(c, a, "[data-ws-chip]");
  } else if (t.matches("[data-ws-use-sentence]")) {
    const plan = planFor(a, c.cur.level);
    if (plan && isInOrder(plan, ids)) {
      insertText(sentenceOf(plan, ids), { block: true });
      c.announce(c.I.S("Your sentence was added to your writing.", "Tu oración se agregó a tu escritura."));
    }
  } else if (t.matches("[data-ws-org-use]")) {
    const lines = organizerText(organizerFor(a), c.cur.record.organizer?.[a.id]);
    if (lines) {
      insertText(lines, { block: true });
      c.announce(c.I.S("Your plan was added to your writing.", "Tu plan se agregó a tu escritura."));
    } else c.announce(c.I.S("Fill a box first.", "Primero llena un cuadro."));
  } else if (t.matches("[data-ws-hint]")) {
    wsState.hints.set(a.id, (wsState.hints.get(a.id) || 0) + 1);
    const panel = document.querySelector('[data-ws-panel="stuck"]');
    if (panel) panel.innerHTML = toHtml(panelBody("stuck", a, c.I, organizerFor(a), c.cur.level));
    panel?.querySelector("[data-ws-hint]")?.focus();
  } else if (t.matches("[data-ws-more]")) {
    const open = t.getAttribute("aria-expanded") !== "true";
    for (const li of document.querySelectorAll("[data-ws-extra]")) li.hidden = !open;
    t.setAttribute("aria-expanded", String(open));
    t.textContent = open ? c.I.S("Show fewer words", "Mostrar menos palabras") : `${c.I.S("Show more words", "Mostrar más palabras")} (${document.querySelectorAll("[data-ws-extra]").length})`;
  } else if (t.matches("[data-ws-marks]")) {
    const open = !wsState.marks.has(a.id);
    wsState.marks[open ? "add" : "delete"](a.id);
    t.setAttribute("aria-expanded", String(open));
    const out = document.querySelector("[data-ws-marks-out]");
    if (out) {
      out.hidden = !open;
      out.innerHTML = open ? toHtml(marksInnerHTML(c.I, text)) : "";
    }
  } else if (t.matches("[data-ws-download]")) download(c, a, text);
  else if (t.matches("[data-ws-print]")) print(c, a, text);
  return true;
}

/** Plan boxes save into the practice record. Returns true when the target was a plan box. */
export function onWritingInput(e, c) {
  const box = e.target.closest?.("[data-ws-org]");
  if (!box || !c.cur) return false;
  const rec = c.cur.record;
  const id = c.cur.activity.id;
  rec.organizer ||= {};
  rec.organizer[id] ||= {};
  rec.organizer[id][box.dataset.wsOrg] = box.value;
  c.save();
  return true;
}

/** Keeps the checklist and the open connecting-words view in step with the draft as the learner types. */
export function syncWritingLive(c, text) {
  const list = document.querySelector("[data-ws-checklist]");
  if (list) list.innerHTML = toHtml(checklistInnerHTML(c.I, text));
  const a = c.cur?.activity;
  if (a) {
    const used = new Set(bankWordsUsed(text, wordBank(a)).map(bankKey));
    for (const li of document.querySelectorAll(".wsp-word")) {
      const on = used.has(li.dataset.word);
      li.classList.toggle("is-used", on);
    }
  }
  const id = a?.id;
  const out = document.querySelector("[data-ws-marks-out]");
  if (out && id && wsState.marks.has(id)) out.innerHTML = toHtml(marksInnerHTML(c.I, text));
}
