// Future Language Lab — Editorial-Grade Reactive SVG Illustrations
// Designed for clarity, warmth, spatial hierarchy, and zero overlapping labels.
// Palette: Deep Harbor #15324a, Sea Teal #0d7a74, Warm Sun #f0b443, Terracotta #c85a38,
// Botanical Green #2a7f56, Warm Cream #faf6ee, Soft Sky #e3f2ee. Zero purple, zero neon.

import { raw } from "../util.js";
import { renderArchetypePortraitSVG } from "./character-archetypes.js";
import { ENGINE_FRAME, ENGINE_LABS, enginePoint } from "./engine-progress.js";

// Living Language Worlds and Language-Powered Simulations live in their own modules (worlds-*.js, sim-*.js);
// they are re-exported here so existing imports keep working.
export { renderSimulationSVG } from "./sim-registry.js";
export { renderWorldSVG } from "./worlds-render.js";

/**
 * The Language-to-Action Engine for the Explore Hub hero: a voice core with the six labs orbiting it. Each lab
 * star fills, and its beam to the core brightens, in proportion to the missions the learner has finished in that
 * lab (labProgress() in engine-progress.js). This is the static version every visitor sees; rive/fl-engine draws
 * the same picture in motion over it when Rive is allowed. Gentle CSS motion (comets, halo) stops under reduced
 * motion. Decorative: the legend beside it states each lab's progress in words.
 */
export function renderEngineSVG(progress, focus = "all") {
  const { width, height, cx, cy, rx, ry } = ENGINE_FRAME;
  const byId = Object.fromEntries((progress?.systems || []).map((s) => [s.id, s.value]));
  const overall = Math.max(0, Math.min(1, progress?.overall || 0));
  const mix = (lo, hi, v) => (lo + (hi - lo) * Math.max(0, Math.min(1, v))).toFixed(3);
  const stars = [
    [34, 30, 3], [92, 52, 2], [150, 22, 2.5], [300, 28, 2], [404, 34, 3], [438, 92, 2],
    [24, 140, 2], [440, 150, 2.5], [40, 240, 2.5], [118, 258, 2], [330, 256, 2], [420, 236, 3],
  ];
  const beams = ENGINE_LABS.map((l) => {
    const p = enginePoint(l.angle);
    return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="${l.color}" stroke-width="4" stroke-linecap="round" opacity="${mix(0.12, 0.95, byId[l.id] || 0)}"/>`;
  }).join("");
  const labs = ENGINE_LABS.map((l) => {
    const p = enginePoint(l.angle);
    const v = byId[l.id] || 0;
    const on = focus === "all" || focus === l.id;
    const scale = focus === l.id ? 1.3 : 1;
    return `<g class="fl-engine-lab${focus === l.id ? " is-focus" : ""}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${scale})" opacity="${on ? 1 : 0.4}">
      <circle r="32" fill="${l.color}" opacity="${mix(0.12, 0.95, v) * 0.23}"/>
      <circle r="22" fill="#0a1c2b" stroke="${l.color}" stroke-width="3"/>
      <circle r="${mix(17 * 0.22, 17, v)}" fill="${l.color}"/>
      <circle r="4.5" fill="#ffffff" opacity="0.9"/>
    </g>`;
  }).join("");
  const bars = [-16, -8, 0, 8, 16]
    .map((dx, i) => {
      const h = [10, 18, 26, 18, 10][i];
      return `<rect class="fl-engine-bar" style="--i:${i}" x="${cx + dx - 2.25}" y="${cy - h / 2}" width="4.5" height="${h}" rx="2.25" fill="#0e2639"/>`;
    })
    .join("");
  return raw(`<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" class="fl-hero-svg fl-engine-svg" aria-hidden="true" focusable="false">
    <rect width="${width}" height="${height}" rx="22" fill="#0e2639"/>
    ${stars.map(([x, y, r], i) => `<circle class="fl-engine-star" style="--i:${i}" cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="0.55"/>`).join("")}
    <ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.6}" ry="${ry * 0.6}" fill="none" stroke="#1c3d55" stroke-width="1.5"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#2d5670" stroke-width="2"/>
    ${beams}
    <g transform="translate(${cx} ${cy}) scale(1 ${(ry / rx).toFixed(4)})"><g class="fl-engine-orbit"><circle cx="${rx}" cy="0" r="3.5" fill="#ffffff"/><circle cx="${-rx}" cy="0" r="2.5" fill="#fde18c"/></g></g>
    ${labs}
    <circle class="fl-engine-halo" cx="${cx}" cy="${cy}" r="59" fill="#fde18c" opacity="${(0.35 * Number(mix(0.25, 1, overall))).toFixed(3)}"/>
    <circle cx="${cx}" cy="${cy}" r="35" fill="#f0b443"/>
    <circle cx="${cx}" cy="${cy}" r="29" fill="#fde18c"/>
    ${bars}
  </svg>`);
}

/**
 * A mission partner's portrait (76 px), drawn from the shared archetype set (character-archetypes.js) so every face in
 * the lab comes from one source. The wrapper is the Rive host (partner-rive.js): the animated partner draws over this
 * SVG with the same mood and archetype.
 */
export function renderCharacterSVG(name, mood = "curious", accent = "#0d7a74") {
  return renderArchetypePortraitSVG({ name, accent }, mood, 76);
}
