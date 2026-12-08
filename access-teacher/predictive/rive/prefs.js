// Display preferences every studio graphic receives: the device's own requests plus the Language Page access
// profile (lp/assets/a11y-profile.js, window.lpA11y). Either source saying "less motion" wins.
const media = (q) => globalThis.matchMedia?.(q);
const REDUCE = "(prefers-reduced-motion: reduce)";
const MORE = "(prefers-contrast: more)";

export function readPrefs() {
  const p = globalThis.lpA11y?.resolved?.() || {};
  return {
    prefersReducedMotion: Boolean(p.reduceMotion || media(REDUCE)?.matches),
    highContrast: Boolean(p.theme === "contrast" || media(MORE)?.matches),
    textScale: (Number(p.size) || 100) / 100,
    lowData: Boolean(p.lowData),
  };
}

const listeners = new Set();
const emit = () => {
  const p = readPrefs();
  for (const fn of listeners) fn(p);
};
for (const q of [REDUCE, MORE]) media(q)?.addEventListener?.("change", emit);
globalThis.lpA11y?.subscribe?.(emit);

/** Calls fn(prefs) on every change; returns the unsubscribe. */
export function onPrefs(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
