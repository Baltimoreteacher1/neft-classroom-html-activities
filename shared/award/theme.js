// Design system theme & skin controller for the Award Lab.
// Supports: light | dark theme, K–5 "friendly" | 6–8 "focused" skin, and K–2 pre-reader mode.

const THEME_KEY = "accessPracticeLab:v1:award:appearance";
export const THEMES = ["light", "dark"];
export const SKINS = ["friendly", "focused"];

export function getAppearance(store = globalThis.localStorage) {
  try {
    const raw = store?.getItem?.(THEME_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      theme: THEMES.includes(parsed.theme) ? parsed.theme : "light",
      skin: SKINS.includes(parsed.skin) ? parsed.skin : "friendly",
      preReader: Boolean(parsed.preReader),
    };
  } catch {
    return { theme: "light", skin: "friendly", preReader: false };
  }
}

export function skinForBand(band) {
  return band === "6-8" ? "focused" : "friendly";
}

export function setAppearance(patch, store = globalThis.localStorage, doc = globalThis.document) {
  const next = { ...getAppearance(store), ...patch };
  if (!THEMES.includes(next.theme)) next.theme = "light";
  if (!SKINS.includes(next.skin)) next.skin = "friendly";
  next.preReader = Boolean(next.preReader);
  try {
    store?.setItem?.(THEME_KEY, JSON.stringify(next));
  } catch {}
  applyAppearance(next, doc);
  return next;
}

export function applyAppearance(appearance = getAppearance(), doc = globalThis.document) {
  const root = doc?.documentElement;
  if (!root?.setAttribute) return appearance;
  root.setAttribute("data-award-theme", appearance.theme);
  root.setAttribute("data-award-skin", appearance.skin);
  root.setAttribute("data-award-prereader", appearance.preReader ? "1" : "0");
  return appearance;
}

/** Lazy-loads award.css once per document so the lab shell pays zero blocking CSS weight. */
export function ensureAwardStyles(doc = globalThis.document) {
  applyAppearance(getAppearance(), doc);
  if (!doc?.head || doc.getElementById("aw-award-css")) return false;
  const link = doc.createElement("link");
  link.id = "aw-award-css";
  link.rel = "stylesheet";
  link.href = "/shared/award/award.css";
  doc.head.appendChild(link);
  return true;
}
