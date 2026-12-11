// Scene library: one registry for every scene (400 x 250, named objects) and card (160 x 120) the picture layer draws.
// Authors never write art per item: an item names a scene id or card ids in content/assess/pictures.json, and this
// module draws them. See docs/design-system.md for the style rules and how to add a scene.
import { CARDS as LR_CARDS, SCENES as LR_SCENES } from "./scenes-lr.js";
import { CARDS as SW_CARDS, SCENES as SW_SCENES } from "./scenes-sw.js";

export const SCENES = Object.freeze({ ...LR_SCENES, ...SW_SCENES });
export const CARDS = Object.freeze({ ...LR_CARDS, ...SW_CARDS });
const NS = "http://www.w3.org/2000/svg";
let serial = 0;

/** Gradient and clip ids are made unique per drawing, so two pictures on one page never share a definition. */
const uniq = (markup) => {
  const k = `pic${++serial}`;
  return markup
    .replace(/id="([\w-]+)"/g, `id="$1-${k}"`)
    .replace(/url\(#([\w-]+)\)/g, `url(#$1-${k})`);
};

function svg(doc, { view, markup, cls }) {
  const el = doc.createElementNS(NS, "svg");
  el.setAttribute("viewBox", view);
  el.setAttribute("class", cls);
  el.setAttribute("focusable", "false");
  el.innerHTML = uniq(markup);
  return el;
}

/** Text that names a scene's objects, for the "In the picture" list and for tests. */
export const objectsOf = (id) =>
  (SCENES[id]?.objects || []).map(([oid, label]) => ({ id: oid, label }));

/**
 * A scene as an image with a text alternative. decorative: true hides it from assistive tech (use only when the same
 * information is already on screen as text).
 */
export function sceneElement(doc, id, { decorative = false } = {}) {
  const scene = SCENES[id];
  if (!scene) throw new Error(`unknown scene ${id}`);
  const el = svg(doc, { view: "0 0 400 250", markup: scene.draw(), cls: "acc-scene" });
  el.dataset.scene = id;
  if (decorative) el.setAttribute("aria-hidden", "true");
  else {
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", scene.alt);
  }
  return el;
}

/** A card picture. Cards sit beside text that already names the choice, so by default they are decorative. */
export function cardElement(doc, id, { decorative = true } = {}) {
  const card = CARDS[id];
  if (!card) throw new Error(`unknown card ${id}`);
  const el = svg(doc, { view: "0 0 160 120", markup: card.draw(), cls: "acc-art" });
  el.dataset.card = id;
  if (decorative || !card.alt) el.setAttribute("aria-hidden", "true");
  else {
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", card.alt);
  }
  return el;
}

/** Marks one named object in a drawn scene (feedback and hotspots); pass null to clear. */
export function spotlight(sceneEl, objectId) {
  for (const g of sceneEl.querySelectorAll("[data-object]"))
    g.classList.toggle("is-spotlit", g.dataset.object === objectId);
  sceneEl.classList.toggle("has-spotlight", Boolean(objectId));
}
