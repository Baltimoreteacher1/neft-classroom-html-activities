// Dinner-Table Prompts (BCPSS language labs, Part 2 Feature 2): `family_card.dinner_table_prompts`
// has no writer anywhere in the DB — every real unit reads it as null or the generic one-line
// fallback in functions/_lib/bcpss/db.js. Every unit's Family Guide seed (db/seeds/bcpss/v2/family/
// <unitId>.mjs) already carries a hand-authored, bilingual `talk` array of 5 conversational prompts.
// This selects 3 and shapes them for a dinner-table use: short, answerable in a couple of minutes,
// nothing invented. Browser-safe: registry.js has no imports of its own.
import registry from "../flags/registry.js";

export const DINNER_PROMPTS_FLAG_KEY = "bcpss_dinner_table_prompts";

/** Flag on (default true): registry default, unless a test passes its own override. */
export function dinnerTablePromptsEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === DINNER_PROMPTS_FLAG_KEY)?.default === true;
}

/** Keep only prompts short enough to answer at the table (a rough proxy: under ~90 characters each way). */
const SHORT_ENOUGH = 90;

function isShortEnough(pair) {
  return (pair?.en?.length || 0) <= SHORT_ENOUGH && (pair?.es?.length || 0) <= SHORT_ENOUGH;
}

/**
 * Pick 3 of a unit's authored talk prompts for the dinner table: prefer the shorter ones (more
 * answerable in two minutes), keep authored order among ties, never invent a 4th when fewer than
 * 3 exist.
 */
export function selectDinnerPrompts(talk) {
  if (!Array.isArray(talk)) return [];
  const pairs = talk.filter((p) => p?.en && p?.es);
  const ranked = [...pairs].sort((a, b) => {
    const shortA = isShortEnough(a) ? 0 : 1;
    const shortB = isShortEnough(b) ? 0 : 1;
    if (shortA !== shortB) return shortA - shortB;
    return pairs.indexOf(a) - pairs.indexOf(b);
  });
  return ranked.slice(0, 3);
}

/**
 * Enrich a family card's dinner_table_prompts from the unit's own authored talk prompts, without
 * ever overriding a real per-unit value once one exists (tracked by the `items` key, which only
 * this function ever sets — no other writer exists today). Returns `existing` unchanged when there
 * is nothing to add, rather than inventing content.
 */
export function deriveDinnerTablePrompts(existing, talk) {
  if (existing?.items) return existing;
  const items = selectDinnerPrompts(talk);
  if (!items.length) return existing;
  return {
    ...(existing || {}),
    en: items[0].en,
    es: items[0].es,
    items,
  };
}
