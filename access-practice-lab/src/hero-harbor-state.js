// State for the home hero harbor (Rive asset rive/hero-harbor, contract rive/hero-harbor/contract.json).
// Pure: the host (views/home-hero-harbor.js) reads the role door under the pointer or focus and writes these values
// to the Rive view model. Rive only draws them. Tested in tools/hero-harbor-rive.test.mjs.

/** data-audience-door id -> hoverRole. The order is the contract's: 1 student ... 5 future. */
export const HERO_ROLES = Object.freeze({
  student: 1,
  family: 2,
  teacher: 3, // the Classroom Teacher door (data-door-role="classroom")
  esol: 4,
  "future-language": 5,
});

/** hoverRole for a door id; 0 (no role) for anything else, including search, district and tour links. */
export function heroRoleFor(doorId) {
  return typeof doorId === "string" && Object.hasOwn(HERO_ROLES, doorId) ? HERO_ROLES[doorId] : 0;
}

/** The view model values for a hoverRole. Out-of-range or non-integer input means "no role". */
export function heroHarborValues(role) {
  const hoverRole = Number.isInteger(role) && role >= 0 && role <= 5 ? role : 0;
  return { hoverRole, beam: hoverRole > 0 };
}

/**
 * Whether the animated hero may run. The page's Comfort "calm motion" choice (<html data-a11y-motion>, set by
 * lp/assets/a11y-profile.js, which also mirrors the device's reduced-motion request) and the low-data choice
 * (<html data-a11y-lowdata>, the runtime is about 500 KB compressed) keep the static picture.
 */
export function heroMotionAllowed({ calmMotion = false, lowData = false } = {}) {
  return !calmMotion && !lowData;
}
