// Teacher tools tab, personal shelf (access-teacher/tools-shelf.js): the tools a teacher starred and the ones opened
// most recently. Both lists are slugs kept in this browser only ("ttkit:" keys are included in Back up & restore).
const FAV_KEY = "ttkit:v1:favorites";
const RECENT_KEY = "ttkit:v1:recent";
const MAX_RECENT = 6;

const read = (key) => {
  try {
    const list = JSON.parse(globalThis.localStorage?.getItem(key) || "[]");
    return Array.isArray(list) ? list.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
};
const write = (key, list) => {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(list));
  } catch {
    /* blocked storage: the shelf just does not persist */
  }
};

export const favorites = () => read(FAV_KEY);
export const recents = () => read(RECENT_KEY);
export const isFavorite = (slug) => favorites().includes(slug);

export function toggleFavorite(slug) {
  const list = favorites();
  const next = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug];
  write(FAV_KEY, next);
  return next.includes(slug);
}

export function recordOpen(slug) {
  write(RECENT_KEY, [slug, ...recents().filter((s) => s !== slug)].slice(0, MAX_RECENT));
}
