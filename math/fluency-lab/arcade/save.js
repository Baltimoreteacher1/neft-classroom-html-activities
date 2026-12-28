// What the arcade keeps, all on this device and per learner: stars and coins in the shared rewards record, practice
// evidence in the shared tutor record, and its own small list of favourites, recent games and practice choices.
import { profileKey } from "../family/fm2/profile-key.js";
import { coinBalance, loadRewards, recordGame, recordStrategy, saveRewards } from "../rewards.js";
import { activeProfile, recordPractice } from "../shell/store.js";
import { ARCADE_GAME_IDS, rewardId } from "./game-ids.js";

const KEY = "ewl-fluency-arcade-v1";
const key = () => profileKey(KEY, activeProfile().active);
const names = (list, max) => (Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === "string" && /^[\w:-]{1,40}$/.test(id)))].slice(0, max) : []);

export function cleanShelf(saved) {
  const focus = {};
  for (const [grade, id] of Object.entries(saved?.focus || {})) if (/^[0-8]$/.test(grade) && /^[\w-]{1,40}$/.test(id)) focus[grade] = id;
  return { favorites: names(saved?.favorites, 60), recent: names(saved?.recent, 4), focus };
}
export function loadShelf() {
  try {
    return cleanShelf(JSON.parse(localStorage.getItem(key()) || "{}"));
  } catch {
    return cleanShelf({});
  }
}
export function saveShelf(change) {
  const next = cleanShelf({ ...loadShelf(), ...change });
  try {
    localStorage.setItem(key(), JSON.stringify(next));
  } catch {
    /* private mode: the choice lasts until the page closes */
  }
  return next;
}
export const notePlayed = (id) => saveShelf({ recent: [id, ...loadShelf().recent.filter((x) => x !== id)] });

export function saveGame(id, stars) {
  const data = loadRewards();
  recordGame(data, rewardId(id), stars);
  saveRewards(data);
  return { coins: coinBalance(data) };
}
export function saveThinking(way) {
  const data = loadRewards();
  recordStrategy(data, way);
  saveRewards(data);
}
export function saveQuestion(q, { correct, firstTry, raw }) {
  // Game answers are supported work, but no worked example was opened.
  recordPractice(q.skill, q.item, { correct, independent: false, firstTry, raw, viewedExample: false });
}
// Stars for the hub: best per 3D world, and every game star ever earned (what grows the Sky Island).
export function starShelf() {
  const data = loadRewards();
  return {
    best: data.best,
    worlds: Object.fromEntries(ARCADE_GAME_IDS.map((id) => [id.slice(2), data.best[id] || 0])),
    earned: data.coins.earned,
    coins: coinBalance(data),
  };
}
