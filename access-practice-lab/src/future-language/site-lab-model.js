// Future Language Lab — Field Test Bench models (pure functions, no DOM).
//
// Each model turns a student's choices into outcomes they can see and compare. These are CLASSROOM MODELS: simplified,
// rounded numbers chosen so the trade-offs are visible and honest in direction, not engineering predictions. The UI
// says so next to every result. Figures that come from a mission's own clue (the 86% rim sunlight) are kept exact.

export const MONTH_DAYS = 28; // the model's lunar day-night cycle, rounded from 29.5 days so the timeline divides evenly

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ── Lunar South Pole base ────────────────────────────────────────────────────────────────────────────────────────
// Sites match the mission's hotspots: the Crater Rim (rim), the Shadowed Basin (ice) and, for contrast, an open plain
// far from the pole. Sunlight: the rim is lit 24 of 28 days (86%, the mission clue), the basin never (permanently
// shadowed), a non-polar plain half the time (two weeks of light, two weeks of dark).
export const LUNAR_SITES = Object.freeze([
  { id: "rim", en: "Crater Rim", es: "Borde del cráter", iceTrip: 1 },
  { id: "basin", en: "Shadowed Basin", es: "Cuenca en sombra", iceTrip: 0 },
  {
    id: "plain",
    en: "Open Plain (far from the pole)",
    es: "Llanura abierta (lejos del polo)",
    iceTrip: 3,
  },
]);
export const SHIELD_MAX = 3; // meters of regolith the crew can pile on the dome
export const SHIELD_TARGET = 2; // the mission clue: 2 m of regolith shields the crew
const BATTERY_DAYS = 3; // a full battery carries the base through about 3 dark days in this model

/** Is a lunar site in sunlight on model day `day` (0 ≤ day < 28)? */
export function lunarLit(siteId, day) {
  const d = ((Number(day) % MONTH_DAYS) + MONTH_DAYS) % MONTH_DAYS;
  if (siteId === "rim") return !((d >= 12 && d < 14) || (d >= 26 && d < 28));
  if (siteId === "plain") return d < 14;
  return false; // basin: permanently shadowed
}

/** Battery charge (0..1) at the end of each day of one month, starting full. Lit days recharge, dark days drain. */
export function lunarBattery(siteId) {
  const out = [];
  let charge = 1;
  for (let day = 0; day < MONTH_DAYS; day++) {
    charge = lunarLit(siteId, day) ? 1 : clamp(charge - 1 / BATTERY_DAYS, 0, 1);
    out.push(Number(charge.toFixed(3)));
  }
  return out;
}

/** Sunlit share of the month, as a whole percent. */
export function lunarSunPercent(siteId) {
  let lit = 0;
  for (let d = 0; d < MONTH_DAYS; d++) if (lunarLit(siteId, d)) lit++;
  return Math.round((lit / MONTH_DAYS) * 100);
}

/**
 * Outcomes for one lunar test. Each constraint is "met" | "weak" | "fail" with a reason key the UI words.
 *   power   does the battery ever run flat in a month?
 *   water   how many rover trips (0 = on site) to reach ice?
 *   safety  is the shield at least the mission's 2 m target?
 *   effort  digging days, which grow with shield depth (the trade-off for extra safety)
 */
export function lunarOutcome(siteId, shield) {
  const site = LUNAR_SITES.find((s) => s.id === siteId) || LUNAR_SITES[0];
  const depth = clamp(Math.round(Number(shield) || 0), 0, SHIELD_MAX);
  const battery = lunarBattery(site.id);
  const flatDay = battery.findIndex((c) => c <= 0);
  const sun = lunarSunPercent(site.id);
  const power = flatDay < 0 ? "met" : "fail";
  const water = site.iceTrip <= 1 ? "met" : site.iceTrip <= 2 ? "weak" : "fail";
  const safety = depth >= SHIELD_TARGET ? "met" : depth === 1 ? "weak" : "fail";
  const digDays = depth * 6; // a rounded, illustrative figure
  const met = [power, water, safety].filter((v) => v === "met").length;
  return {
    site: site.id,
    shield: depth,
    sun,
    battery,
    flatDay, // -1 when the battery never runs flat
    power,
    water,
    safety,
    digDays,
    ready: met === 3,
    met,
  };
}

// ── Sustainable City heat island ─────────────────────────────────────────────────────────────────────────────────
// Choices: tree canopy share (0–40%) and cool (light) pavement share (0–60%). Output: a relative afternoon street
// temperature change in °F against an all-asphalt block. The coefficients are rounded classroom values that keep the
// real direction (more shade and lighter surfaces cool the street) and a visible cost trade-off.
export function heatOutcome(canopy, coolPave) {
  const c = clamp(Math.round(Number(canopy) || 0), 0, 40);
  const p = clamp(Math.round(Number(coolPave) || 0), 0, 60);
  const cooling = c * 0.2 + p * 0.06; // °F cooler than the all-asphalt baseline
  const streetF = Math.round((98 - cooling) * 10) / 10;
  const cost = Math.round(c * 2 + p * 1); // relative budget points
  return {
    canopy: c,
    coolPave: p,
    streetF,
    cooling: Math.round(cooling * 10) / 10,
    cost,
    safe: streetF <= 92,
    budgetOk: cost <= 100,
  };
}

// ── Model registry: which scenes have a test bench ───────────────────────────────────────────────────────────────
export const BENCH_SCENES = Object.freeze(["lunar", "city"]);
export const hasBench = (mission) =>
  Boolean(mission && mission.system === "worlds" && BENCH_SCENES.includes(mission.sceneId));

/** A tidy, comparable trial row for the comparison table and saved progress. */
export function trialFor(sceneId, vars) {
  if (sceneId === "lunar") {
    const o = lunarOutcome(vars.site, vars.shield);
    return {
      site: o.site,
      shield: o.shield,
      power: o.power,
      water: o.water,
      safety: o.safety,
      digDays: o.digDays,
      ready: o.ready,
    };
  }
  const h = heatOutcome(vars.canopy, vars.coolPave);
  return {
    canopy: h.canopy,
    coolPave: h.coolPave,
    streetF: h.streetF,
    cost: h.cost,
    ready: h.safe && h.budgetOk,
  };
}
