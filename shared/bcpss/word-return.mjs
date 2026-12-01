// Word Return (Part 1 Feature 6): vocabulary comes back later, spaced by Leitner interval,
// inside other activities, across units and grades for that student, on-device, with zero
// teacher setup. The actual spacing math is shared/learner/leitner.js (dayOf/newCard/review/
// selectDue) - a real, already-tested, previously unwired module. This file is only the
// persistence and cross-unit due-card selection layer on top of it; it invents no scheduling
// logic of its own.
import { dayOf, newCard, review, selectDue } from "../learner/leitner.js";

export const WORD_RETURN_KEY = "bcpss:word-return:v1";

export function loadDeck(store) {
  try {
    const raw = store?.getItem?.(WORD_RETURN_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed?.cards) ? parsed : { cards: [] };
  } catch {
    return { cards: [] };
  }
}

export function saveDeck(store, deck) {
  try {
    store?.setItem?.(WORD_RETURN_KEY, JSON.stringify(deck));
  } catch {
    /* storage unavailable: the deck simply doesn't persist this session */
  }
}

const sameCard = (c, term, unitId) => c.term === term && c.unitId === unitId;

/**
 * Record a review outcome for `term` in `unitId`. Creates the card on its first review (always
 * starts in box 1, same as any new Leitner card - a first exposure is not evidence of mastery).
 * `def` is stored once, at creation, so a later review surfaced in a DIFFERENT unit's activity
 * can show real context without a fresh fetch of a unit the student may not be in anymore.
 * Returns the updated deck; does not persist it (call saveDeck yourself).
 */
export function recordReview(deck, { term, unitId, def = "" }, outcome, today = dayOf(Date.now())) {
  const cards = deck.cards || [];
  const i = cards.findIndex((c) => sameCard(c, term, unitId));
  const existing = i >= 0 ? cards[i] : { ...newCard(term, unitId, today), def };
  const updated = { ...review(existing, outcome, today), def: existing.def || def };
  const next = cards.slice();
  if (i >= 0) next[i] = updated;
  else next.push(updated);
  return { ...deck, cards: next };
}

/** The single most-due card across every unit and grade, or null when nothing is due yet. */
export function dueCard(deck, today = dayOf(Date.now())) {
  const due = selectDue(deck.cards || [], today, { budget: 1 });
  return due[0] || null;
}
