// Luma's journey: what a family has done with Luma on this device, the badges that follow from it, today's idea and
// the searchable library. Pure data and functions (Node tests import it).
// Everything here is DERIVED from `prefs.done` and `prefs.saved` (ids only) and from today's date. Nothing new is
// stored, nothing is sent, and no badge ever measures a child: badges count what the family chose to do together.
import { fold } from "./contract.js";
import { ACTIVITIES } from "./activities.js";
import { LESSONS } from "./lessons.js";
import { SCENARIOS } from "./scenarios.js";

export const KINDS = ["lessons", "scenarios", "activities"];
const BANK = { lessons: LESSONS, scenarios: SCENARIOS, activities: ACTIVITIES };
const KIND_OF = new Map(KINDS.flatMap((k) => BANK[k].map((x) => [x.id, k])));
export const kindOf = (id) => KIND_OF.get(id) || "";

/** Counts per bank. Unknown ids (a lesson that was renamed) are ignored, never counted. */
export function progress(done = []) {
  const seen = new Set(done);
  const out = { total: 0 };
  for (const k of KINDS) {
    const n = BANK[k].filter((x) => seen.has(x.id)).length;
    out[k] = { done: n, total: BANK[k].length };
    out.total += n;
  }
  return out;
}

/** Badges: each is a milestone the family reaches by doing things, never a score. */
export const BADGES = [
  {
    id: "first-step",
    icon: "spark",
    title: { en: "First step", es: "Primer paso" },
    how: { en: "Finish anything with Luma.", es: "Termine cualquier cosa con Luma." },
    need: (p) => p.total >= 1,
  },
  {
    id: "word-explorer",
    icon: "book",
    title: { en: "Word explorer", es: "Palabras nuevas" },
    how: { en: "Finish 3 visual lessons.", es: "Termine 3 lecciones visuales." },
    need: (p) => p.lessons.done >= 3,
  },
  {
    id: "brave-speaker",
    icon: "chat",
    title: { en: "Brave speaker", es: "Hablante valiente" },
    how: { en: "Finish 1 English role play.", es: "Termine 1 práctica de conversación." },
    need: (p) => p.scenarios.done >= 1,
  },
  {
    id: "family-team",
    icon: "heart",
    title: { en: "Family team", es: "Equipo familiar" },
    how: { en: "Do 3 family activities.", es: "Hagan 3 actividades en familia." },
    need: (p) => p.activities.done >= 3,
  },
  {
    id: "real-conversations",
    icon: "chat",
    title: { en: "Real conversations", es: "Conversaciones reales" },
    how: { en: "Finish 5 English role plays.", es: "Termine 5 prácticas de conversación." },
    need: (p) => p.scenarios.done >= 5,
  },
  {
    id: "habit",
    icon: "heart",
    title: { en: "A family habit", es: "Un hábito familiar" },
    how: { en: "Do 10 family activities.", es: "Hagan 10 actividades en familia." },
    need: (p) => p.activities.done >= 10,
  },
  {
    id: "all-lessons",
    icon: "trophy",
    title: { en: "Every lesson", es: "Todas las lecciones" },
    how: { en: "Finish every visual lesson.", es: "Termine todas las lecciones visuales." },
    need: (p) => p.lessons.done >= p.lessons.total,
  },
  {
    id: "luma-friend",
    icon: "trophy",
    title: { en: "Luma's friend", es: "Amistad con Luma" },
    how: { en: "Finish 20 things with Luma.", es: "Termine 20 cosas con Luma." },
    need: (p) => p.total >= 20,
  },
];
export const earned = (done = []) => {
  const p = progress(done);
  return BADGES.filter((b) => b.need(p)).map((b) => b.id);
};
/** Badges reached by adding `id` to `done` (for the celebration). */
export const newBadges = (done, id) => {
  const before = new Set(earned(done));
  return BADGES.filter((b) => !before.has(b.id) && earned([...done, id]).includes(b.id));
};

/** Day number from the device's own calendar date (no time zone drift inside one day). */
export const dayNumber = (d = new Date()) =>
  Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

const PHRASES = SCENARIOS.flatMap((s) => s.words.map((w) => ({ ...w, scenario: s.id }))).filter(
  (w) => w.en && w.es,
);
/** Today's idea: one short family activity and one English phrase from the role plays. Same all day, every device. */
export function today(d = new Date()) {
  const n = dayNumber(d);
  const short = ACTIVITIES.filter((a) => a.minutes <= 10);
  return { activity: short[(n * 7) % short.length], phrase: PHRASES[n % PHRASES.length] };
}

/** One library row for any bank item: title, a short line, minutes or level. */
export function entry(kind, x) {
  if (kind === "lessons") return { kind, id: x.id, title: x.title, sub: x.goal };
  if (kind === "scenarios") return { kind, id: x.id, title: x.place, sub: x.goal, level: x.level };
  return { kind, id: x.id, title: x.title, sub: x.why, minutes: x.minutes, goal: x.goal };
}

/**
 * The library list for a tab ("lessons" | "scenarios" | "activities" | "saved"), filtered by a search in either
 * language (accent-blind; every word must appear). Saved keeps the order the family starred things in.
 */
export function library(tab, query = "", saved = []) {
  const rows =
    tab === "saved"
      ? saved.filter(kindOf).map((id) =>
          entry(
            kindOf(id),
            BANK[kindOf(id)].find((x) => x.id === id),
          ),
        )
      : (BANK[tab] || []).map((x) => entry(tab, x));
  const words = fold(query).split(" ").filter(Boolean);
  if (!words.length) return rows;
  return rows.filter((r) => {
    const hay = fold(`${r.title.en} ${r.title.es || ""} ${r.sub?.en || ""} ${r.sub?.es || ""}`);
    return words.every((w) => hay.includes(w));
  });
}

/** Star or unstar an id; returns the new list (ids only, newest last). */
export const toggleSaved = (saved = [], id) =>
  saved.includes(id) ? saved.filter((s) => s !== id) : kindOf(id) ? [...saved, id] : saved;
