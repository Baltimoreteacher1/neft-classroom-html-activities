// The two computed models behind the interactive screens. Pure and deterministic, so tests can check them.

export const TEMPERATURES = Object.freeze({
  cold: { c: 5, en: "Cold (5 °C)", es: "Frío (5 °C)", base: 30 },
  room: { c: 20, en: "Room (20 °C)", es: "Ambiente (20 °C)", base: 20 },
  warm: { c: 35, en: "Warm (35 °C)", es: "Cálido (35 °C)", base: 12 },
});
export const DISTANCES = Object.freeze({
  near: { m: 2, en: "Near (2 m)", es: "Cerca (2 m)", factor: 1 },
  far: { m: 4, en: "Far (4 m)", es: "Lejos (4 m)", factor: 2 },
});

/**
 * Model seconds for the smell to reach the nose. A teaching model: it keeps the direction of the real effect
 * (warmer and nearer is sooner) and exaggerates its size so it can be seen. Trials repeat with a one-second
 * wobble, as measurements do.
 */
export function trialTime(temperature, distance, index = 0) {
  const t = TEMPERATURES[temperature];
  const d = DISTANCES[distance];
  if (!t || !d) throw new Error("unknown trial setting");
  return t.base * d.factor + [0, 1, -1][index % 3];
}

/** Do the last two trials change exactly one variable? */
export function fairness(trials) {
  if (trials.length < 2) return "need-more";
  const [a, b] = trials.slice(-2);
  const changed = Number(a.temperature !== b.temperature) + Number(a.distance !== b.distance);
  return changed === 0 ? "repeat" : changed === 1 ? "fair" : "two-variables";
}

/** Values of a(x + b), ax + ab and the comparison expression ax + b for one x. */
export const areaValues = ({ a, b, x }) => ({
  grouped: a * (x + b),
  expanded: a * x + a * b,
  partial: a * x + b,
});
