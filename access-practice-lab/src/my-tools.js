// My level and My tools for the lab's players. The tools themselves are shared with the BCPSS studio
// (/shared/activity-tools); this file connects them to the lab: its languages, its word rows, its saved-work prefix
// (so "Start everything fresh" clears them too) and its redraw-everything views, which keep one live bar per activity.
import { createActivityTools } from "../../shared/activity-tools/activity-tools.js";
import { applyHelp, levelPickerHTML, readLevel, saveLevel } from "../../shared/activity-tools/level.js";
import { mentions } from "../../shared/activity-tools/topic-pictures.js";
import { activityGlossary } from "./glossary.js";
import { PREFIX } from "./store.js";
import { ensureTermPictures, termPicture } from "./term-pictures.js";
import { announce, ensureStylesheet, html, raw, toHtml } from "./util.js";

const STAGE_OF = { l1_2: "guided", l3_4: "supported", l5_6: "independent" };
const LEVEL_OF = { guided: "l1_2", supported: "l3_4", independent: "l5_6" };

/** The level chosen on this device; Core until someone chooses. */
export const myLevel = () => readLevel() || "l3_4";
/** The stage a Speaking or Writing task should start at, or "" when no level was chosen yet. */
export const stageFromLevel = () => STAGE_OF[readLevel()] || "";
export const saveStageAsLevel = (stage) => saveLevel(LEVEL_OF[stage]);
export { saveLevel };

const markup = (I) => (en, es) => toHtml(I.T(en, es));

/** "My level" with three choices. `value` overrides the saved level (a teacher link can set it). */
export const levelHTML = (I, value = myLevel()) => raw(levelPickerHTML(value, markup(I)));

/** Saves a tapped level and returns its id, or "" when the tap was something else. */
export function levelClick(e) {
  const id = e.target.closest?.("[data-my-level]")?.dataset.myLevel || "";
  if (id) saveLevel(id);
  return id;
}

/** Where the tools bar goes in a view's markup. */
export const toolsSlot = () => raw(`<div data-my-tools data-nsr-ignore></div>`);

/** Vocabulary rows ([word, meaning, "es: meaning"] or {term, definition, spanish}) as tool words with pictures. */
export function toolWords(vocabulary = []) {
  const rows = Array.isArray(vocabulary[0])
    ? activityGlossary(vocabulary)?.terms || []
    : vocabulary.map((v) => ({ term: v.term || v.word, def: v.definition || v.def, es: v.spanish || v.es }));
  return rows.filter((w) => w.term).map((w) => ({ ...w, icon: termPicture(w.term)?.emoji || "" }));
}

let live = null;
let generation = 0;
const memories = new Map();

/** Call after every redraw. The same activity keeps its bar, its open panel and any recording. */
export async function mountMyTools(root, I, { id, level = myLevel(), words, frames, domain, omit, home = false, hideMeanings, picture, onUse }) {
  const owner = ++generation;
  await Promise.all([ensureTermPictures(), ensureStylesheet("../shared/activity-tools/activity-tools.css")]);
  if (owner !== generation || !root.isConnected) return;
  const slot = root.querySelector("[data-my-tools]");
  if (!slot) return disposeMyTools();
  const key = `${id}|${level}|${I.mode}`;
  if (live?.key !== key) {
    live?.tools.dispose();
    live = {
      key,
      tools: createActivityTools({
        key: `${PREFIX}:tools:${id}`,
        words: toolWords(words),
        frames,
        level,
        domain,
        omit,
        home,
        hideMeanings,
        picture,
        receptive: ["Listening", "Reading"].includes(domain),
        onUse,
        t: (en, es) => I.S(en, es),
        announce,
      }),
    };
  }
  slot.append(live.tools.bar);
}
export function disposeMyTools() {
  generation++;
  live?.tools.dispose();
  live = null;
}

/** Open, leave or fold the page's own help for the level; remembers what the student opened in this visit. */
export function helpForLevel(root, I, id, opts) {
  const key = `${id}|${myLevel()}`;
  if (!memories.has(key)) memories.set(key, {});
  applyHelp(root, myLevel(), { ...opts, memory: memories.get(key), t: markup(I) });
}

/** Pictures of this text's own words. Nothing when fewer than two match: an unrelated picture is worse than none. */
export function textPicturesHTML(I, text, vocabulary) {
  const seen = new Set();
  const words = toolWords(vocabulary)
    .filter((w) => w.icon && mentions([text].flat().join(" "), w.term) && !seen.has(w.icon) && seen.add(w.icon))
    .slice(0, 5);
  if (words.length < 2) return "";
  return html`<details class="no-print"><summary>${I.T("Optional picture words", "Palabras con imágenes: apoyo opcional")}</summary><ul class="at-pics" aria-label="${I.S("Pictures for this text", "Dibujos para este texto")}">
    ${words.map((w) => html`<li><span aria-hidden="true">${w.icon}</span><b lang="en">${w.term}</b></li>`)}
  </ul></details>`;
}
