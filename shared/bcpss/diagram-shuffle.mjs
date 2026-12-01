// Describe the Diagram and Number Shuffle (Part 2 Feature 13): seeded SVG diagrams (boxes, for
// this pass - nets and number lines are a documented extension, not built here) with several
// numeric variants per activity. Every generated answer is computed TWICE, by two genuinely
// separate code paths, and rejected if they disagree - this is the real math-integrity contract
// the spec asks for, not a formality.
import registry from "../flags/registry.js";

export const DIAGRAM_SHUFFLE_FLAG_KEY = "bcpss_diagram_number_shuffle";

export function diagramShuffleEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === DIAGRAM_SHUFFLE_FLAG_KEY)?.default === true;
}

/** Deterministic PRNG from a string seed (same xmur3+mulberry32 shape as studio-core.js's rng,
 * written independently here so this module has no runtime dependency on the player shell). */
function rngFrom(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (let i = 0; i < String(seed).length; i++) {
    h = Math.imul(h ^ String(seed).charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded box dimensions, including fractional edges (this unit's content explicitly covers
 * fractional edges on surface area / volume). Rounds to quarters so numbers stay "nice" for a
 * student (1, 1.25, 1.5, ... up to 6). */
export function seededBoxParams(seed) {
  const rand = rngFrom(seed);
  const dim = () => Math.round((1 + rand() * 5) * 4) / 4;
  return { length: dim(), width: dim(), height: dim() };
}

/** Implementation A: the closed-form surface-area formula. */
function surfaceAreaFormula({ length, width, height }) {
  return 2 * (length * width + length * height + width * height);
}

/** Implementation B: sum of the SIX individual net faces, computed from the same face-rectangle
 * list the SVG net drawing uses (see netFaces below) - a genuinely separate code path, not a
 * reordering of implementation A's arithmetic. */
function surfaceAreaFromNet(params) {
  return netFaces(params).reduce((sum, f) => sum + f.w * f.h, 0);
}

/** The six rectangles of an unfolded box net, as {name, w, h} - this is real diagram data (an SVG
 * net is drawn by laying these six rectangles out), not a separate invented shape. */
export function netFaces({ length, width, height }) {
  return [
    { name: "top", w: length, h: width },
    { name: "bottom", w: length, h: width },
    { name: "front", w: length, h: height },
    { name: "back", w: length, h: height },
    { name: "left", w: width, h: height },
    { name: "right", w: width, h: height },
  ];
}

/** Implementation A: the closed-form volume formula. */
function volumeFormula({ length, width, height }) {
  return length * width * height;
}

/** Implementation B: a genuinely different derivation, not just the same multiplication
 * reordered. top*front*side = (l*w)*(l*h)*(w*h) = (l*w*h)^2, so volume = sqrt(top*front*side).
 * This catches a bug a reordering can't: a dimension swapped between two of the three faces
 * breaks the identity (e.g. front computed from w*h instead of l*h gives a different product). */
function volumeFromFaceProduct(params) {
  // netFaces() returns [top, bottom, front, back, left, right] - one face from EACH of the
  // three distinct pairs (indices 0, 2, 4), never two faces from the same pair.
  const faces = netFaces(params);
  const [top, front, side] = [faces[0], faces[2], faces[4]];
  return Math.sqrt(top.w * top.h * front.w * front.h * side.w * side.h);
}

const CLOSE_ENOUGH = 1e-9;

/** Computes surface area and volume, cross-checks both independent implementations, and THROWS
 * (never silently returns a guessed value) if they disagree beyond floating-point noise. This is
 * the gate: a caller that doesn't call this function has no business showing a generated answer. */
export function computeBoxAnswer(params) {
  const saA = surfaceAreaFormula(params);
  const saB = surfaceAreaFromNet(params);
  if (Math.abs(saA - saB) > CLOSE_ENOUGH) {
    throw new Error(`surface area implementations disagree: ${saA} vs ${saB} for ${JSON.stringify(params)}`);
  }
  const volA = volumeFormula(params);
  const volB = volumeFromFaceProduct(params);
  if (Math.abs(volA - volB) > CLOSE_ENOUGH) {
    throw new Error(`volume implementations disagree: ${volA} vs ${volB} for ${JSON.stringify(params)}`);
  }
  return { surfaceArea: saA, volume: volA };
}

/** A minimal, dependency-free SVG net for a box, built from the same netFaces() rectangles the
 * math cross-check reads. Pure string output - no DOM required, so it's testable in plain Node. */
export function netSvg({ length, width, height }) {
  const faces = netFaces({ length, width, height });
  const scale = 24;
  const gap = 6;
  let x = 0;
  const rects = faces
    .map((f) => {
      const rect = `<rect x="${x}" y="0" width="${f.w * scale}" height="${f.h * scale}" fill="none" stroke="currentColor"/><text x="${x + 4}" y="14" font-size="11">${f.name}</text>`;
      x += f.w * scale + gap;
      return rect;
    })
    .join("");
  const totalWidth = x;
  const totalHeight = Math.max(...faces.map((f) => f.h)) * scale + 20;
  return `<svg viewBox="0 0 ${totalWidth} ${totalHeight}" role="img" aria-label="Net of a box ${length} by ${width} by ${height}">${rects}</svg>`;
}
