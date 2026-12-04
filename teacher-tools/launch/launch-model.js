// Launch Mode: pure logic (links, favorites, recents, lesson search). No DOM, no storage; tested with plain node.

export const STORE_KEY = "nt-launch:v1";
export const MAX_RECENTS = 10;
export const MAX_FAVORITES = 30;
const BAD_LINK =
  "That does not look like a page address. Use a full address that starts with https:// or a path that starts with /.";

/**
 * Checks a pasted link or path. Only http(s) pages are allowed, so javascript:, data:, file: and the like
 * never reach an href or window.open. A path on this site comes back as a path; anything else as a full address.
 */
export function safeLink(input, base) {
  const raw = String(input ?? "").trim();
  if (!raw) return { ok: false, reason: "Paste a link or a path first." };
  if (/[\u0000-\u001f\u007f\s]/.test(raw) || raw.startsWith("//")) return { ok: false, reason: BAD_LINK };
  let text = raw;
  if (!raw.startsWith("/") && !/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    if (!/^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(raw)) return { ok: false, reason: BAD_LINK };
    text = `https://${raw}`;
  }
  let u;
  try {
    u = new URL(text, base);
  } catch {
    return { ok: false, reason: BAD_LINK };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { ok: false, reason: BAD_LINK };
  const external = u.origin !== new URL(base).origin;
  return { ok: true, url: external ? u.href : u.pathname + u.search + u.hash, abs: u.href, external };
}

/** The same page with ?present=1, which opens a lesson activity as slides. */
export function presentUrl(url) {
  return `${url}${url.includes("?") ? "&" : "?"}present=1`;
}

export const titleFromLink = (url) => {
  try {
    const u = new URL(url, "https://x.invalid");
    const last = u.pathname.split("/").filter(Boolean).at(-1);
    if (!last) return u.hostname === "x.invalid" ? url : u.hostname;
    return decodeURIComponent(last).replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ");
  } catch {
    return url;
  }
};

const cleanItem = (it, base) => {
  const link = safeLink(it?.url, base);
  if (!link.ok) return null;
  const title = String(it.title || "").replace(/\s+/g, " ").trim().slice(0, 120) || titleFromLink(link.url);
  return { url: link.url, title, at: Number(it.at) || 0 };
};

export function normalizeState(raw, base) {
  const list = (v, max) => {
    const seen = new Set();
    return (Array.isArray(v) ? v : [])
      .map((it) => cleanItem(it, base))
      .filter((it) => it && !seen.has(it.url) && seen.add(it.url))
      .slice(0, max);
  };
  return { favs: list(raw?.favs, MAX_FAVORITES), recents: list(raw?.recents, MAX_RECENTS) };
}

export function pushRecent(recents, item, now = Date.now()) {
  return [{ url: item.url, title: item.title, at: now }, ...recents.filter((r) => r.url !== item.url)].slice(
    0,
    MAX_RECENTS,
  );
}

export const isFavorite = (favs, url) => favs.some((f) => f.url === url);

export function toggleFavorite(favs, item) {
  if (isFavorite(favs, item.url)) return favs.filter((f) => f.url !== item.url);
  return [{ url: item.url, title: item.title, at: Date.now() }, ...favs].slice(0, MAX_FAVORITES);
}

/** Lessons for a unit filter and a search: every word must appear somewhere in id, title, standard or objective. */
export function filterLessons(lessons, { unit = "all", query = "" } = {}) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = lessons.filter((l) => {
    if (unit !== "all" && String(l.unit) !== String(unit)) return false;
    const hay = `${l.id} ${l.title} ${l.standard} ${l.objective}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  if (!words.length) return hit;
  const rank = (l) => (l.title.toLowerCase().startsWith(words[0]) || l.id.startsWith(words[0]) ? 0 : 1);
  return hit.map((l, i) => [l, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([l]) => l);
}

/** Lessons keep only resource links that pass safeLink, so a bad manifest entry cannot become a broken or unsafe button. */
export function safeResources(resources, base) {
  const out = {};
  for (const [key, value] of Object.entries(resources || {})) {
    if (typeof value !== "string") continue;
    const link = safeLink(value, base);
    if (link.ok) out[key] = link.url;
  }
  return out;
}
