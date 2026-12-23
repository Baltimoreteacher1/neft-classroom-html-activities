/* A reader's bookmarks and saved clues for one book. Saved on this device only, under new keys
 * (ewl_axiom_<book>_marks and _clues), beside the engine's own saved state.
 */

export const CLUE_LIMIT = 60;

/** `store` is { get(name, fallback), set(name, value) } for the open book. */
export function createNotebook(store) {
  const watchers = new Set();
  const list = (name) => {
    const v = store.get(name, []);
    return Array.isArray(v) ? v : [];
  };
  const save = (name, value) => {
    store.set(name, value);
    for (const fn of watchers) fn();
  };
  const marks = () => list("marks").filter((n) => Number.isInteger(n) && n >= 0);
  const clues = () =>
    list("clues").filter((c) => Number.isInteger(c?.p) && typeof c.t === "string");
  const isSame = (a, b) => a.p === b.p && a.t === b.t;
  const hasClue = (clue) => clues().some((c) => isSame(c, clue));

  return {
    marks,
    clues,
    hasMark: (page) => marks().includes(page),
    hasClue,
    toggleMark(page) {
      const now = marks();
      const next = now.includes(page)
        ? now.filter((n) => n !== page)
        : [...now, page].sort((a, b) => a - b);
      save("marks", next);
      return next.includes(page);
    },
    /** Keeps or removes a clue. A full notebook keeps the newest CLUE_LIMIT. */
    toggleClue({ p, t, who = "" }) {
      const clue = { p, t, who };
      const kept = !hasClue(clue);
      const rest = clues().filter((c) => !isSame(c, clue));
      save("clues", kept ? [...rest, clue].slice(-CLUE_LIMIT) : rest);
      return kept;
    },
    onChange: (fn) => watchers.add(fn),
  };
}
