// Vocabulary ecosystem · word popup, Wordbook drawer and click-to-define.
//
// The popup is a modal dialog with a real close button, Escape, a focus trap
// and focus restored to the word that opened it. On a phone it becomes a
// bottom sheet. Audio is always paired with a visible label; nothing depends
// on sound, colour or animation.
import { termPicture } from "../term-pictures.js";
import { BASE, esc, announce } from "../util.js";
import { frameForBand, senseId } from "./model.js";
import { lookupVocab, loadRegistry } from "./registry.js";
import { say, saySlow, saySpanish, spanishVoiceStatus } from "./speech.js";
import { deleteEntry, listEntries, review, saveWord, updateEntry } from "./store.js";

let lastDialog = null;
let handlersWired = false;

const safe = (value) => esc(value == null ? "" : value);

function isSaved(vocabId) {
  return listEntries().some((entry) => entry.vocabId === vocabId);
}

function focusables(root) {
  return [...root.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")]
    .filter((el) => !el.disabled && el.offsetParent !== null);
}

function trap(event, root) {
  if (event.key !== "Tab") return;
  const list = focusables(root);
  if (!list.length) return;
  const first = list[0];
  const last = list[list.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function closeDialog({ restore = true } = {}) {
  if (!lastDialog) return;
  const { scrim, opener } = lastDialog;
  lastDialog = null;
  removeEventListener("keydown", onKey, true);
  scrim.remove();
  document.documentElement.classList.remove("vx-dialog-open");
  if (restore && opener?.isConnected) opener.focus({ preventScroll: true });
}

function media(item) {
  if (item.imageUrl) {
    return `<div class="vx-card-media"><img src="${safe(item.imageUrl)}" alt="${safe(item.imageAlt || `Illustration for ${item.word}`)}" loading="lazy" width="900" height="506" /></div>`;
  }
  const pic = termPicture(item.word);
  const letter = pic?.emoji || (item.word || "?").slice(0, 1).toUpperCase();
  return `<div class="vx-card-art" role="img" aria-label="${safe(item.imageAlt || pic?.alt || `Word card for ${item.word}`)}"><span aria-hidden="true">${safe(letter)}</span></div>`;
}

function morphLine(item) {
  const m = item.morphology;
  if (!m) return "";
  const parts = [];
  if (m.prefix) parts.push(`${m.prefix}${m.prefixMeaning ? ` (${m.prefixMeaning})` : ""}`);
  if (m.root) parts.push(`${m.root}${m.rootMeaning ? ` (${m.rootMeaning})` : ""}`);
  if (m.suffix) parts.push(`${m.suffix}${m.suffixMeaning ? ` (${m.suffixMeaning})` : ""}`);
  if (!parts.length) return "";
  const family = m.wordFamily?.length ? ` Family: ${m.wordFamily.join(", ")}.` : "";
  return `<p class="vx-morph"><strong>Word parts:</strong> ${safe(parts.join(" + "))}.${safe(family)}</p>`;
}

/** Open the dictionary card for one bank word. */
export function openVocabCard(item, { sourceLabel = "", band = "", opener = null } = {}) {
  if (!item) return null;
  closeDialog({ restore: false });
  const vocabId = senseId(item);
  const saved = isSaved(vocabId);
  const frame = frameForBand(item, band);
  const scrim = document.createElement("div");
  scrim.className = "vx-scrim";
  scrim.dataset.vxScrim = "";
  scrim.innerHTML = `
    <section class="vx-card" role="dialog" aria-modal="true" aria-labelledby="vxCardTitle" aria-describedby="vxCardDef">
      ${media(item)}
      <button type="button" class="vx-card-close" data-vx-close aria-label="Close definition">✕</button>
      <div class="vx-card-body">
        <div class="vx-card-head">
          <div>
            <h2 id="vxCardTitle">${safe(item.word)}</h2>
            <p class="vx-meta">${safe([item.syllables, item.partOfSpeech, item.tier].filter(Boolean).join(" · "))}${
              item.pronunciation ? ` · <span lang="en">${safe(item.pronunciation)}</span>` : ""
            }</p>
          </div>
          <div class="vx-audio" role="group" aria-label="Hear the word">
            <button type="button" class="vx-btn secondary" data-vx-say="normal">🔊 Listen</button>
            <button type="button" class="vx-btn secondary" data-vx-say="slow">Slow</button>
          </div>
        </div>
        <p class="vx-def-main" id="vxCardDef">${safe(item.simpleDefinition)}</p>
        ${item.extendedDefinition ? `<p class="vx-note">${safe(item.extendedDefinition)}</p>` : ""}
        ${item.exampleSentence ? `<p class="vx-quote">“${safe(item.exampleSentence)}”</p>` : ""}
        ${
          item.spanishTranslation
            ? `<div class="vx-bridge"><span aria-hidden="true">🌐</span><div><strong>${safe(item.homeLanguage || "Español")}:</strong> <span lang="es">${safe(item.spanishTranslation)}</span>${
                item.isCognate ? ` · <strong>Cognate</strong>` : ""
              }${item.cognateNote ? `<br /><span class="vx-note">${safe(item.cognateNote)}</span>` : ""}</div></div>`
            : ""
        }
        ${morphLine(item)}
        ${frame ? `<p class="vx-frame"><strong>Sentence frame:</strong> ${safe(frame)}</p>` : ""}
        ${sourceLabel ? `<p class="vx-note">From: ${safe(sourceLabel)}</p>` : ""}
        <div class="vx-card-actions">
          <button type="button" class="vx-btn" data-vx-save ${saved ? "disabled" : ""}>${saved ? "✓ In My Living Dictionary" : "＋ Add to My Living Dictionary"}</button>
          <button type="button" class="vx-btn secondary" data-vx-open-book>Open wordbook</button>
        </div>
      </div>
    </section>`;
  document.body.append(scrim);
  document.documentElement.classList.add("vx-dialog-open");
  const card = scrim.querySelector(".vx-card");
  const cardBand = band || item.gradeBands[item.gradeBands.length - 1] || "";
  lastDialog = { scrim, opener: opener || document.activeElement };

  const saveButton = scrim.querySelector("[data-vx-save]");
  saveButton?.addEventListener("click", () => {
    saveWord(item, { source: sourceLabel || "Vocabulary popup", gradeBand: cardBand });
    saveButton.disabled = true;
    saveButton.textContent = "✓ In My Living Dictionary";
    announce(`${item.word} is in My Living Dictionary.`);
    globalThis.dispatchEvent?.(new CustomEvent("lp:vocab-changed"));
  });
  scrim.querySelector("[data-vx-open-book]")?.addEventListener("click", () => {
    closeDialog({ restore: true });
    location.href = `${BASE}/wordbook`;
  });
  scrim.querySelectorAll("[data-vx-say]").forEach((button) => {
    button.addEventListener("click", () => {
      const ok = button.dataset.vxSay === "slow" ? saySlow(item.word) : say(item.word);
      if (!ok) announce("This device cannot read the word aloud. Read the syllables on the card.");
    });
  });
  addEventListener("keydown", onKey, true);
  scrim.addEventListener("mousedown", (event) => {
    if (event.target === scrim) closeDialog();
  });
  scrim.querySelector("[data-vx-close]")?.focus();
  return card;
}

function onKey(event) {
  if (!lastDialog) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeDialog();
    return;
  }
  trap(event, lastDialog.scrim);
}

/** Open the Wordbook drawer from an activity without leaving the page. */
export function openWordbookDrawer({ opener = null } = {}) {
  closeDrawer();
  const entries = listEntries().slice(0, 12);
  const scrim = document.createElement("div");
  scrim.className = "vx-drawer-scrim";
  scrim.dataset.vxDrawerScrim = "";
  const drawer = document.createElement("aside");
  drawer.className = "vx-drawer";
  drawer.setAttribute("role", "dialog");
  drawer.setAttribute("aria-modal", "true");
  drawer.setAttribute("aria-labelledby", "vxDrawerTitle");
  drawer.innerHTML = `
    <header>
      <h2 id="vxDrawerTitle">My Living Dictionary</h2>
      <button type="button" class="vx-card-close" data-vx-drawer-close aria-label="Close wordbook" style="position:static">✕</button>
    </header>
    <div class="vx-drawer-body">
      <p class="vx-note">${listEntries().length} word${listEntries().length === 1 ? "" : "s"} saved on this device.</p>
      ${
        entries.length
          ? entries
              .map(
                (entry) => `<article class="vx-entry">
                  <strong class="vx-entry-word">${safe(entry.word)}</strong>
                  <span class="vx-badge ${safe(entry.mastery)}">${safe(entry.mastery)}</span>
                  <p class="vx-def">${safe(entry.simpleDefinition || "Your own word")}</p>
                  <button type="button" class="vx-btn quiet" data-vx-drawer-review="${safe(entry.id)}">Hear it · mark reviewed</button>
                </article>`,
              )
              .join("")
          : `<div class="vx-empty"><p>No words yet. Open a vocabulary word in any activity and choose <strong>Add to My Living Dictionary</strong>.</p></div>`
      }
    </div>
    <footer>
      <a class="vx-btn" href="${BASE}/wordbook">Open My Living Dictionary</a>
      <a class="vx-btn secondary" href="${BASE}/reading-studio">Reading Studio</a>
    </footer>`;
  document.body.append(scrim, drawer);
  document.documentElement.classList.add("vx-dialog-open");
  const close = () => closeDrawer({ opener });
  scrim.addEventListener("click", close);
  drawer.querySelector("[data-vx-drawer-close]")?.addEventListener("click", close);
  drawer.querySelectorAll("[data-vx-drawer-review]").forEach((button) => {
    button.addEventListener("click", () => {
      const entry = listEntries().find((row) => row.id === button.dataset.vxDrawerReview);
      if (!entry) return;
      say(entry.word);
      review(entry.id, true);
      button.textContent = "Reviewed";
      button.disabled = true;
      announce(`${entry.word} moved along in your review schedule.`);
    });
  });
  const onKeyDrawer = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };
  addEventListener("keydown", onKeyDrawer, true);
  drawer._onKey = onKeyDrawer;
  drawer._opener = opener || document.activeElement;
  drawer.querySelector("[data-vx-drawer-close]")?.focus();
}

export function closeDrawer({ opener = null } = {}) {
  const drawer = document.querySelector(".vx-drawer");
  const scrim = document.querySelector("[data-vx-drawer-scrim]");
  if (drawer?._onKey) removeEventListener("keydown", drawer._onKey, true);
  const back = opener || drawer?._opener;
  drawer?.remove();
  scrim?.remove();
  if (!document.querySelector(".vx-card")) document.documentElement.classList.remove("vx-dialog-open");
  if (back?.isConnected) back.focus({ preventScroll: true });
}

/** Turn `<span data-vocab="…">` into a keyboard-reachable help control. */
export function enhanceVocabulary(root = document) {
  if (!root?.querySelectorAll) return;
  for (const node of root.querySelectorAll("[data-vocab]")) {
    if (node.dataset.vxReady) continue;
    node.dataset.vxReady = "1";
    node.classList.add("vx-term");
    if (node.tagName !== "BUTTON" && node.tagName !== "A") {
      node.setAttribute("role", "button");
      node.tabIndex = 0;
    }
  }
  if (!handlersWired) {
    handlersWired = true;
    document.addEventListener("click", (event) => {
      const node = event.target.closest?.("[data-vocab]");
      if (!node) return;
      const item = lookupVocab(node.dataset.vocab);
      if (!item) return;
      event.preventDefault();
      openVocabCard(item, {
        sourceLabel: node.dataset.vocabSource || node.closest("[data-vocab-source]")?.dataset.vocabSource || "",
        band: node.dataset.vocabBand || document.documentElement.dataset.labBand || "",
        opener: node,
      });
    });
    document.addEventListener("keydown", (event) => {
      const node = event.target.closest?.("[data-vocab]");
      if (!node || (event.key !== "Enter" && event.key !== " ")) return;
      if (node.tagName === "BUTTON" || node.tagName === "A") return;
      event.preventDefault();
      node.click();
    });
  }
}

/** A small inline "word + saved state" control for a passage or list. */
export function vocabTermHTML(item, { band = "", source = "" } = {}) {
  return `<button type="button" class="vx-term" data-vocab="${safe(item.id)}" data-vocab-band="${safe(band)}" data-vocab-source="${safe(source)}">${safe(item.word)}</button>`;
}

/** Wire the drawer and the popup for a page that shows its own chrome. */
export function mountVocabUI() {
  return loadRegistry();
}

export { saySpanish, spanishVoiceStatus, deleteEntry, updateEntry, listEntries };
