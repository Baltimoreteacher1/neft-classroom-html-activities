// "Visualize as you read": the per-passage picture cards, story-map templates and prompts for the shared companion
// (lp/assets/visualize.js). Coverage is data: a set with no entry in tools/lp/data/visualize/<band>.json gets no
// companion, so a passage is never shown with generic or mismatched pictures.
//
// Answer safety (tools/lp/visualize.test.mjs enforces it): cards show what the passage SAYS (people, places, events),
// never what it MEANS. The pool is fixed for the passage, so it cannot change with the question on screen, and no label,
// slot or prompt may repeat a correct choice or contain a digit.
import fs from "node:fs";
import { html } from "./util.mjs";

const DIR = new URL("../data/visualize/", import.meta.url);
let cache = null;

/** { setId: entry } across every band file. */
export function vizEntries() {
  if (cache) return cache;
  cache = {};
  for (const f of fs
    .readdirSync(DIR)
    .filter((x) => x.endsWith(".json"))
    .sort()) {
    const doc = JSON.parse(fs.readFileSync(new URL(f, DIR), "utf8"));
    for (const [id, entry] of Object.entries(doc.sets))
      cache[id] = { ...entry, id, cluster: doc.cluster };
  }
  return cache;
}

/** Client payload for a reading set, or null when the passage has no authored picture set. */
export function vizPayload(set) {
  const e = vizEntries()[set.id];
  if (!e || set.domain !== "reading") return null;
  return {
    id: set.id,
    cluster: set.cluster,
    paragraphs: set.passage.paragraphs.length,
    cards: e.cards,
    templates: e.templates,
    prompts: e.prompts,
  };
}

/** The mount point. Empty and hidden until visualize.js builds it, and never printed, so the page works without JS. */
export function vizMount(set) {
  if (!vizPayload(set)) return "";
  return html`<aside class="viz no-print" data-viz="${set.id}" aria-label="Visualize as you read" hidden></aside>`;
}

export const vizAssets = (set) =>
  vizPayload(set)
    ? {
        scripts: ["/lp/assets/visualize.js"],
        styles: ["/lp/assets/visualize.css"],
        data: { "viz-data": vizPayload(set) },
      }
    : { scripts: [], styles: [], data: {} };
