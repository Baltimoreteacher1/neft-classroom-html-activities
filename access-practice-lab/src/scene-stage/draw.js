// One picture from a set and a state. Strings only: no DOM, no decisions about right or wrong.
import { svg } from "../art/kit.js";

/** Runs `make` and returns its markup together with the gradients it asked for, ready to sit inside an <svg>. */
export function ink(make) {
  const s = svg({ w: 1, h: 1, title: "", body: make(), grain: false });
  return s.slice(s.indexOf("<defs>"), s.lastIndexOf("</svg>"));
}

/** The still background: a lesson picture the site already has, or a drawn set. */
export const baseSVG = (set, root) =>
  set.picture ? `<image href="${root}/${set.picture}" width="${set.w}" height="${set.h}"/>` : ink(() => set.base());

const at = (set, piece, spot) => {
  const [x, y] = set.spots[spot].at;
  const [dx, dy] = set.offset?.(piece, spot) || [0, 0];
  return [x + dx, y + dy];
};

/**
 * Everything that changes. state = { placed: {piece: spot}, trail: [spot], list: [piece], react, fresh }.
 * `react` is false in "on my own" mode, so the drawing never shows whether a move was right.
 */
export function liveSVG(set, state) {
  return ink(() => {
    const pieces = Object.entries(state.placed)
      .sort((a, b) => (set.depth?.(a[1]) ?? 0) - (set.depth?.(b[1]) ?? 0))
      .map(([p, s]) => {
        const [x, y] = at(set, p, s);
        return `<g transform="translate(${x} ${y})"><g class="stg-piece" data-piece="${p}">${set.piece(p, s)}</g></g>`;
      })
      .join("");
    return `${set.under?.(state) || ""}${pieces}${set.live(state)}`;
  });
}

/** A piece on its own, for the tray. */
export const pieceSVG = (set, id) => ink(() => set.piece(id, ""));
export const walkerSVG = (set, dir) => ink(() => set.walker(dir));
