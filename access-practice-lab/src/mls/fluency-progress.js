import { openStorage } from "../acc/storage/access-db.js";
import { storage } from "../util.js";

const SLOT_KEY = "accessPracticeLab:v1:mls:fluency:slot";
export const SLOTS = [1, 2, 3, 4];
const version = 1;
const writes = new Map();

export function activeSlot() {
  const slot = Number(storage.get(SLOT_KEY));
  return SLOTS.includes(slot) ? slot : 1;
}

export function selectSlot(slot) {
  if (SLOTS.includes(slot)) storage.set(SLOT_KEY, String(slot));
}

export function emptyProgress() {
  return { version, index: 0, tries: 0, correct: false, helped: false, finished: false, recent: [] };
}

export function cleanProgress(value, count) {
  if (value?.version !== version) return emptyProgress();
  const bounded = (n, cap) => Number.isInteger(n) && n >= 0 ? Math.min(n, cap) : 0;
  const recent = Array.isArray(value.recent)
    ? value.recent.slice(-12).filter((e) => typeof e?.ok === "boolean").map(({ ok, supported }) => ({ kind: "try", ok, supported: supported === true }))
    : [];
  const index = bounded(value.index, count - 1);
  const correct = value.correct === true;
  return {
    version,
    index,
    tries: bounded(value.tries, 99),
    correct,
    helped: value.helped === true,
    finished: value.finished === true && index === count - 1 && correct,
    recent,
  };
}

// A separate settings key tallies one set, so the version 1 progress record above never changes shape.
// clean: indexes answered correctly on the first try with no hint; hard: indexes the learner chose to raise to the challenge level.
export const emptyTally = () => ({ version, clean: [], hard: [] });

export function cleanTally(value, count) {
  if (value?.version !== version) return null;
  const ids = (list) => [...new Set(Array.isArray(list) ? list.filter((n) => Number.isInteger(n) && n >= 0 && n < count) : [])].sort((a, b) => a - b);
  return { version, clean: ids(value.clean), hard: ids(value.hard) };
}

// Stars are for effort and accuracy, never a score. Finishing a set always earns one star.
// Three stars: first try with no hint on at least 7 of 8 problems (7/8 of any set size).
// Two stars: at least 5 of 8 (5/8 of any set size).
export function starsEarned(firstTry, count) {
  const share = firstTry / Math.max(1, count);
  return share >= 0.875 ? 3 : share >= 0.625 ? 2 : 1;
}

export function cleanStreak(tally, index) {
  let run = 0;
  while (run <= index && tally.clean.includes(index - run)) run += 1;
  return run;
}

// Offer a harder next problem after every third first-try answer in a row, only where a challenge range exists.
export function harderOffer(tally, index, { level, count, stretch }) {
  const run = cleanStreak(tally, index);
  return Boolean(stretch) && level !== 3 && index + 1 < count && run > 0 && run % 3 === 0 && !tally.hard.includes(index + 1);
}

export const cleanStars = (value) => Number.isInteger(value) && value >= 1 && value <= 3 ? value : 0;
const starsKeyOf = (learner, grade, sourceId) => `mls:fluency-stars:v1:${learner}:${grade}:${sourceId}`;
const learnerOf = async (db, learnerId, slot) => learnerId || `${await db.learnerId()}:${slot}`;

// Best stars (0 to 3) kept for one learner slot on this device and one skill.
export async function starsFor(grade, sourceId, slot = activeSlot(), learnerId = "") {
  const db = await openStorage();
  const chosen = SLOTS.includes(slot) ? slot : activeSlot();
  return cleanStars(await db.settings.get(starsKeyOf(await learnerOf(db, learnerId, chosen), grade, sourceId), 0));
}

function enqueue(key, write) {
  const pending = (writes.get(key) || Promise.resolve()).catch(() => {}).then(write);
  writes.set(key, pending);
  pending.finally(() => { if (writes.get(key) === pending) writes.delete(key); }).catch(() => {});
  return pending;
}

export async function progressFor({ grade, sourceId, seed, level, count, learnerId }, slot) {
  const db = await openStorage();
  // An explicit opaque learner id is an in-app value. Copied activity URLs never select a learner.
  const learner = await learnerOf(db, learnerId, slot);
  const key = `mls:fluency:v1:${learner}:${grade}:${sourceId}:${seed}:${level}:${count}`;
  const journalKey = `mls:fluency-journal:v1:${learner}:${grade}:${sourceId}`;
  const tallyKey = `mls:fluency-tally:v1:${learner}:${grade}:${sourceId}:${seed}:${level}:${count}`;
  const starsKey = starsKeyOf(learner, grade, sourceId);
  await Promise.all([key, tallyKey].map((pending) => writes.get(pending)?.catch(() => {})));
  const state = cleanProgress(await db.settings.get(key), count);
  const fresh = state.index === 0 && !state.tries && !state.correct && !state.helped && !state.finished;
  return {
    persistent: db.persistent,
    state,
    // null means this set began before first-try tallies existed, so it shows no tally-based praise or stars.
    tally: cleanTally(await db.settings.get(tallyKey, null), count) || (fresh ? emptyTally() : null),
    saveTally(tally) {
      const snapshot = cleanTally(tally, count);
      return enqueue(tallyKey, () => db.settings.set(tallyKey, snapshot));
    },
    // Keeps the best result and resolves with it.
    saveStars(stars) {
      return enqueue(starsKey, async () => {
        const best = Math.max(cleanStars(await db.settings.get(starsKey, 0)), cleanStars(stars));
        if (best) await db.settings.set(starsKey, best);
        return best;
      });
    },
    save(state) {
      const snapshot = cleanProgress(state, count);
      return enqueue(key, () => db.settings.set(key, snapshot));
    },
    journal() {
      return db.settings.get(journalKey, "");
    },
    saveExplanation(text) {
      return enqueue(journalKey, () => db.settings.set(journalKey, text.trim().slice(0, 500)));
    },
  };
}
