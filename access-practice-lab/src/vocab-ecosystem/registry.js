// Vocabulary ecosystem · runtime registry.
//
// The shipped bank is the default. A lesson can add its own words at runtime;
// they live for that page only and never change the shipped file. Lookup is by
// sense id, by word, and by inflected form, so a passage can mark "predicts"
// and still open the "predict" card.
import { bankIndex, loadBank } from "./data.js";
import { normalizeItem } from "./model.js";

let items = [];
let index = new Map();
let loading = null;
let extra = [];

function rebuild() {
  const all = [...items, ...extra];
  index = bankIndex(all);
  return all;
}

export function loadRegistry() {
  if (!loading) {
    loading = loadBank().then((bank) => {
      items = bank;
      rebuild();
      return items;
    });
  }
  return loading;
}

export function registerVocabulary(entries, { source = "" } = {}) {
  const added = (Array.isArray(entries) ? entries : []).map((entry) =>
    normalizeItem({ source: entry.source || source, ...entry }),
  );
  extra = [...extra.filter((e) => !added.some((a) => a.id === e.id)), ...added.filter(Boolean)];
  rebuild();
  return added.filter(Boolean).length;
}

export function registeredVocab() {
  return items.length ? rebuild() : items;
}

export function lookupVocab(key) {
  if (!key) return null;
  return index.get(String(key)) || index.get(String(key).toLowerCase()) || null;
}

export function vocabItems() {
  return items.length ? rebuild() : items;
}
