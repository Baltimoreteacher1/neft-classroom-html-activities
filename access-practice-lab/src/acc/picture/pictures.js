// Picture map: reads content/assess/pictures.json (which picture goes with which stimulus or answer part) and checks it.
// Pure lookups and validation only; drawing lives in scenes.js, behaviour in layer.js.
import { CARDS, SCENES } from "./scenes.js";

/** "set:stim" for a normal set; a custom set names its stimuli "<set>__<stim>" (adapt/mastery.js assembleSet). */
export function stimulusKey(setId, stimId) {
  const at = String(stimId).indexOf("__");
  return at > 0 ? `${stimId.slice(0, at)}:${stimId.slice(at + 2)}` : `${setId}:${stimId}`;
}
export const stimulusSpec = (map, setId, stimId) =>
  map?.stimuli?.[stimulusKey(setId, stimId)] || null;
export const glossesFor = (map, setId, stimId) =>
  map?.glosses?.[stimulusKey(setId, stimId)] || null;
export const itemSpec = (map, itemId) => map?.items?.[itemId] || null;

/** The words a learner can read or hear in a stimulus (what evidence quotes and glosses must come from). */
export function stimulusText(stim) {
  if (!stim) return "";
  if (stim.kind === "audio")
    return [stim.script, ...(stim.turns || []).map((t) => t.text)].join(" ");
  if (stim.kind === "table")
    return [stim.caption, ...(stim.columns || []), ...(stim.rows || []).flat()].join(" ");
  return (stim.paragraphs || [stim.text || ""]).join(" ");
}

const sameKeys = (a, b) => [...a].sort().join("|") === [...b].sort().join("|");

/**
 * Every rule the picture map must keep. Returns error strings (empty = valid).
 * Fairness rule: a choice, step, token or zone set is pictured completely or not at all, so a lone picture can never
 * point at one answer.
 */
export function validatePictures(map, sets) {
  const errs = [];
  const sceneOk = (id, where) => SCENES[id] || errs.push(`${where}: unknown scene "${id}"`);
  const cardOk = (id, where) => CARDS[id] || errs.push(`${where}: unknown card "${id}"`);
  const stimById = new Map();
  const itemById = new Map();
  for (const set of sets) {
    for (const s of set.stimuli || []) stimById.set(`${set.id}:${s.id}`, s);
    for (const it of set.items) itemById.set(it.id, { item: it, set });
  }
  for (const [key, spec] of Object.entries(map.stimuli || {})) {
    const stim = stimById.get(key);
    if (!stim) errs.push(`stimuli.${key}: no such stimulus`);
    if (!spec.scene && !spec.panels) errs.push(`stimuli.${key}: needs a scene or panels`);
    if (spec.scene) sceneOk(spec.scene, `stimuli.${key}`);
    for (const p of spec.panels || []) cardOk(p, `stimuli.${key}`);
    if (
      spec.after !== undefined &&
      !(
        stim?.kind === "passage" &&
        Number.isInteger(spec.after) &&
        spec.after >= 1 &&
        spec.after <= stim.paragraphs.length
      )
    )
      errs.push(`stimuli.${key}: "after" must be a paragraph number of a passage`);
    if (spec.after !== undefined && !spec.caption)
      errs.push(`stimuli.${key}: an inline figure needs a caption`);
  }
  for (const [id, spec] of Object.entries(map.items || {})) {
    const found = itemById.get(id);
    if (!found) {
      errs.push(`items.${id}: no such item`);
      continue;
    }
    const { item, set } = found;
    const where = `items.${id}`;
    const check = (part, ids, label) => {
      if (!spec[part]) return;
      if (!ids) return errs.push(`${where}.${part}: this item type has no ${label}`);
      if (!sameKeys(Object.keys(spec[part]), ids))
        errs.push(`${where}.${part}: picture every ${label} or none (${ids.join(", ")})`);
      for (const c of Object.values(spec[part])) cardOk(c, `${where}.${part}`);
      if (new Set(Object.values(spec[part])).size !== Object.values(spec[part]).length)
        errs.push(`${where}.${part}: two ${label}s share one picture`);
    };
    check(
      "options",
      item.options?.map((o) => o.id),
      "choice",
    );
    check(
      "steps",
      item.ordering?.items.map((x) => x.id),
      "step",
    );
    check(
      "tokens",
      (item.matching?.left || item.dragDrop?.tokens)?.map((x) => x.id),
      "token",
    );
    check(
      "zones",
      (item.matching?.right || item.dragDrop?.zones)?.map((x) => x.id),
      "zone",
    );
    const text = stimulusText(set.stimuli?.find((s) => s.id === item.stimulus));
    for (const q of spec.evidence || [])
      if (!text.includes(q))
        errs.push(`${where}.evidence: quote not found word for word in the stimulus: "${q}"`);
    if (spec.partner && item.type !== "speaking-response")
      errs.push(`${where}.partner: only speaking items have a conversation partner`);
    if (
      spec.words &&
      !(
        Array.isArray(spec.words) &&
        spec.words.length >= 3 &&
        spec.words.every((w) => typeof w === "string" && w.trim())
      )
    )
      errs.push(`${where}.words: three or more words`);
    if (spec.words && !["speaking-response", "constructed-response"].includes(item.type))
      errs.push(`${where}.words: key words are for speaking and writing items`);
  }
  for (const [key, words] of Object.entries(map.glosses || {})) {
    const stim = stimById.get(key);
    if (!stim) {
      errs.push(`glosses.${key}: no such stimulus`);
      continue;
    }
    const text = stimulusText(stim).toLowerCase();
    for (const [w, g] of Object.entries(words)) {
      if (!new RegExp(`(?<![\\p{L}])${w.toLowerCase()}`, "u").test(text))
        errs.push(`glosses.${key}.${w}: word is not in the passage`);
      if (!g?.def || !g?.es) errs.push(`glosses.${key}.${w}: needs def and es`);
    }
  }
  return errs;
}
