// Pure state behind the expedition-world Rive asset (rive/expedition-world/contract.json).
// Rive decides nothing: every value here is read from the lab's own expedition state (expedition.repaired, the selected
// destination, world.theme). No DOM, no imports, so the browser host and the tests read one mapping.

/** The six scenery looks; the order is the WorldTheme enum in rive/expedition-world/expedition-world.rml. */
export const WORLD_THEMES = Object.freeze(['ocean', 'mountain', 'factory', 'citadel', 'observatory', 'city']);
export const SITE_COUNT = 3;
/** Units 1 and 10 keep their SVG alone (Joel, 2026-12-08: "do not do units 1 and 10"; the same rule as assets/rive/rive-map.mjs). */
export const WORLD_RIVE_UNITS = Object.freeze({ min: 2, max: 9 });

/** Whether a lab may draw the Rive world. A lab with no numeric unit (a Challenge Mission shell) is not eligible. */
export function worldRiveEligible(lab) {
  const unit = lab?.unit;
  return Number.isInteger(unit) && unit >= WORLD_RIVE_UNITS.min && unit <= WORLD_RIVE_UNITS.max;
}

/**
 * View-model values for the scene. `repaired` is the lab's list of restored site indexes (0-2), `selected` the destination
 * that is open (-1 for none). Anything out of range is ignored, never guessed. Returns null for an unknown theme.
 */
export function worldViewModel(theme, repaired = [], selected = -1) {
  if (!WORLD_THEMES.includes(theme)) return null;
  const done = new Set((Array.isArray(repaired) ? repaired : []).filter((n) => Number.isInteger(n) && n >= 0 && n < SITE_COUNT));
  const open = Number.isInteger(selected) && selected >= 0 && selected < SITE_COUNT ? selected : -1;
  return {
    theme,
    site0Restored: done.has(0),
    site1Restored: done.has(1),
    site2Restored: done.has(2),
    selected: open,
  };
}
