// This device's share of a Class Quest: how much the learner did in the quest's week. Counts only, and only while the
// class has a quest; no quest, nothing is added to the summary.
import { isQuest, QUEST_CAP, QUEST_KINDS } from "../../../shared/class-platform/contract.js";
import { GAMES_KEY, loadGames } from "../games/state.js";
import { loadLedger } from "../lang/ledger.js";
import { PLAY_KEY } from "../quick-builder/names.js";
import { allRecords } from "../store.js";
import { safeJson, storage } from "../util.js";
import { weekStart } from "../word-goal.js";

/** Outside accessPracticeLab:v1:* so it stays on this device. { week, activities, spoken, texts, words } */
const KEY = "accessPracticeLabLocal:v1:quest";
const WORDS_KEY = "accessPracticeLab:v1:vocabulary-morphology";
const WORD_GAMES = new Set(["word-jeopardy", "mystery-word", "word-search-adventure", "word-tiles"]);

let goal = null;
/** Takes the class goal from /info. True when a new quest (kind or week) started, so its counts should be sent. */
export function setQuest(next) {
  const was = goal ? `${goal.metric}@${goal.week}` : "";
  goal = isQuest(next) ? { metric: next.metric, week: next.week } : null;
  return Boolean(goal) && was !== `${goal.metric}@${goal.week}`;
}

/** Pure: the four counts for the local week that starts on `week`. */
export function countWeek(week, { records = [], ledger = [], games = [], weekly = [] }) {
  const within = (at) => {
    const t = new Date(at);
    return Number.isFinite(t.getTime()) && weekStart(t) === week;
  };
  const made = { activities: 0, spoken: 0, texts: 0, words: 0 };
  for (const { domain, record } of records)
    for (const r of Object.values(record.results || {})) {
      if (!r?.date || r.meaningful === false || r.practiced === false || !within(r.date)) continue;
      made.activities += 1;
      if (domain === "Speaking") made.spoken += 1;
      if (domain === "Reading") made.texts += 1;
    }
  // A saved recording writes a ledger entry and often a result too: the larger count is used, never the sum.
  const talks = ledger.filter((e) => (e.src === "speaking" || String(e.domain).toLowerCase() === "speaking") && within(e.t)).length;
  made.spoken = Math.max(made.spoken, talks);
  for (const h of games) {
    if (!within(h.at)) continue;
    made.activities += 1;
    if (WORD_GAMES.has(h.game)) made.words += Number(h.rounds) || 0;
  }
  for (const w of weekly) if (w?.week === week) made.words += Number(w.correct) || 0;
  return Object.fromEntries(QUEST_KINDS.map((k) => [k, Math.min(QUEST_CAP, made[k])]));
}

/** { quest: { week, … } } for the class summary, or {} without a quest. A count never goes back down within its week. */
export function questCounts() {
  if (!goal) return {};
  const { week } = goal;
  const vocabulary = safeJson(storage.get(WORDS_KEY), {});
  const now = countWeek(week, {
    records: allRecords(),
    ledger: loadLedger().entries,
    games: [...loadGames(() => storage.get(GAMES_KEY)).history, ...loadGames(() => storage.get(PLAY_KEY)).history],
    weekly: Object.values(vocabulary || {}).map((s) => s?.weekly),
  });
  const kept = safeJson(storage.get(KEY), null);
  const quest = { week };
  for (const k of QUEST_KINDS) quest[k] = Math.max(now[k], kept?.week === week && Number.isInteger(kept[k]) ? Math.min(QUEST_CAP, kept[k]) : 0);
  storage.set(KEY, JSON.stringify(quest));
  return { quest };
}
