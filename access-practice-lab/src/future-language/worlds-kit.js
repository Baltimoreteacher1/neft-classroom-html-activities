// Future Language Lab — shared drawing kit for the Living Language Worlds dioramas (worlds-scenes-a/b.js).
//
// Every scene is a complete static picture: a concept the student's words triggered is drawn in its FINAL state,
// so the SVG alone tells the story. Motion is CSS only (fl-worlds-sims.css): `fl-amb` marks slow ambient loops,
// `fl-grow` marks a group that just became true (plays once). Both stop under calm motion.

export const FONT = "Atkinson Hyperlegible, Inter, system-ui, sans-serif";

/**
 * Concept aliases: the rubric's contentConcepts ids are the primary names (they become data-fl-zone values);
 * older ids some missions or saved evaluations used still light the same part of the picture.
 */
export const CONCEPT_ALIASES = {
  sunlight: ["sunlight", "sun", "south"],
  accessibility: ["accessibility", "ramp", "path"],
  sensor: ["sensor", "temperature"],
  protect: ["protect", "coralSafe", "shade", "current"],
  cooling: ["cooling", "canopy", "reflect"],
  runoff: ["runoff", "bioswale", "stormwater"],
  "power-water": ["power-water", "solar", "power", "water"],
  shielding: ["shielding", "regolith", "shield"],
};

/** State helpers for one render: on(concept), fresh(concept) (newly true → plays fl-grow), saw(clue). */
export function sceneState(triggeredIds = [], discoveredIds = [], grow = []) {
  const t = new Set(triggeredIds || []);
  const g = new Set(grow || []);
  const any = (set, id) => (CONCEPT_ALIASES[id] || [id]).some((a) => set.has(a));
  return {
    on: (id) => any(t, id),
    fresh: (id) => any(t, id) && any(g, id),
    saw: (id) => (discoveredIds || []).includes(id),
  };
}

/**
 * A concept zone: `<g data-fl-zone>` the coordinator can highlight (highlightWorldZone). `halo` = [cx, cy, rx, ry]
 * draws the dashed blueprint ring that only shows under `.is-blueprint`.
 */
export function zone(id, body, { grow = false, i = 0, halo = null } = {}) {
  const ring = halo
    ? `<ellipse class="fl-zone-halo" cx="${halo[0]}" cy="${halo[1]}" rx="${halo[2]}" ry="${halo[3]}" fill="none" stroke="#1fa6a2" stroke-width="4" stroke-dasharray="10 8"/>`
    : "";
  return `<g class="fl-zone${grow ? " fl-grow" : ""}" data-fl-zone="${id}" style="--i:${i}">${ring}${body}</g>`;
}

/** Rounded label pill. Font 26 viewBox units stays >= 12px when the 680-wide scene is shown at a 390px phone. */
export function pill(
  x,
  y,
  text,
  { w = 0, fill = "#fafcff", ink = "#15324a", stroke = "#15324a", icon = "" } = {},
) {
  const width = w || 28 + text.length * 17 + (icon ? 30 : 0);
  const tx = x + (icon ? 15 : 0);
  return `<g class="fl-world-pill">
    <rect x="${x - width / 2}" y="${y - 23}" width="${width}" height="46" rx="23" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
    ${icon ? `<g transform="translate(${x - width / 2 + 24} ${y})">${icon}</g>` : ""}
    <text x="${tx}" y="${y + 10}" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="800" fill="${ink}">${text}</text>
  </g>`;
}

/** Tiny sun glyph centred on 0,0 (for "hours of sun" pills). */
export const SUN_GLYPH = `<circle r="7" fill="#f0b443" stroke="#15324a" stroke-width="1.6"/><g stroke="#c98a12" stroke-width="2" stroke-linecap="round"><line x1="0" y1="-13" x2="0" y2="-10"/><line x1="0" y1="10" x2="0" y2="13"/><line x1="-13" y1="0" x2="-10" y2="0"/><line x1="10" y1="0" x2="13" y2="0"/></g>`;

/** Thermometer glyph centred on 0,0; `level` 0..1 fills the column. */
export const thermoGlyph = (level, color) =>
  `<rect x="-4" y="-14" width="8" height="22" rx="4" fill="#fafcff" stroke="#15324a" stroke-width="1.6"/><rect x="-2" y="${(6 - 18 * level).toFixed(1)}" width="4" height="${(18 * level).toFixed(1)}" rx="2" fill="${color}"/><circle cy="10" r="6" fill="${color}" stroke="#15324a" stroke-width="1.6"/>`;

/** A small swimming fish centred on 0,0, facing right. */
export const fish = (x, y, color, s = 1, cls = "fl-amb fl-amb-swim", i = 0) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}" style="--i:${i}"><ellipse rx="15" ry="7.5" fill="${color}" stroke="#15324a" stroke-width="1.6"/><path d="M-13 0 L-24 -8 L-24 8 Z" fill="${color}" stroke="#15324a" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8" cy="-2" r="1.8" fill="#15324a"/></g></g>`;

/** Butterfly centred on 0,0 (sun-gold or terracotta wings). */
export const butterfly = (x, y, color, i = 0) =>
  `<g transform="translate(${x} ${y})"><g class="fl-amb fl-amb-flutter" style="--i:${i}"><ellipse cx="-7" cy="-4" rx="8" ry="6" fill="${color}" stroke="#15324a" stroke-width="1.4"/><ellipse cx="7" cy="-4" rx="8" ry="6" fill="${color}" stroke="#15324a" stroke-width="1.4"/><ellipse cx="-5" cy="5" rx="5" ry="4" fill="${color}" stroke="#15324a" stroke-width="1.4"/><ellipse cx="5" cy="5" rx="5" ry="4" fill="${color}" stroke="#15324a" stroke-width="1.4"/><line x1="0" y1="-8" x2="0" y2="8" stroke="#15324a" stroke-width="2.4" stroke-linecap="round"/></g></g>`;

/** Simple person silhouette standing at x (feet on y); `wheel` draws a wheelchair user, `wagon` adds a wagon. */
export function neighbor(x, y, { wheel = false, wagon = false, color = "#15324a" } = {}) {
  if (wheel)
    return `<g transform="translate(${x} ${y})" fill="${color}"><circle cx="0" cy="-46" r="8"/><path d="M-6 -36 h12 v18 h12 v6 h-24 Z"/><circle cx="-2" cy="-10" r="12" fill="none" stroke="${color}" stroke-width="3.5"/><circle cx="16" cy="-3" r="3.5"/></g>`;
  return `<g transform="translate(${x} ${y})" fill="${color}"><circle cx="0" cy="-54" r="8"/><path d="M-8 -44 h16 l3 24 h-6 l-2 20 h-6 l-1 -20 l-1 20 h-6 l-1 -20 h-6 Z"/>${
    wagon
      ? `<rect x="14" y="-16" width="26" height="12" rx="3" fill="#c85a38" stroke="${color}" stroke-width="1.6"/><circle cx="19" cy="-2" r="4"/><circle cx="35" cy="-2" r="4"/><line x1="8" y1="-28" x2="16" y2="-12" stroke="${color}" stroke-width="2.4"/>`
      : ""
  }</g>`;
}

/** Wrap a scene body in the shared 680×360 frame (decorative: the stage wrapper carries the accessible name). */
export const frame = (sceneId, body) =>
  `<svg viewBox="0 0 680 360" width="680" height="360" class="fl-stage-svg fl-world-svg" data-fl-scene="${sceneId}" aria-hidden="true" focusable="false">${body}</svg>`;
