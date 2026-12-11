// Pure logic for Art Museum "play" activities: Word Match, Treasure Hunt, Curate an Exhibit and Curator Chat, plus the
// XP, levels, streak and daily quest that tie everything together. No DOM, no storage, no timers. All progress is derived
// from what the learner did, so nothing here awards a score for a test. Spanish is a draft for native-speaker review.
import { HOTSPOTS } from "./hotspots.js";
import { HOLO_XP, holoCards } from "./holo-model.js";
import { badgesFor } from "./lab-model.js";
import { artworkOf, bandContent, BAND_DEMAND, countWords, reviewWriting } from "./model.js";

export const PLAY_IDS = Object.freeze(["match", "hunt", "exhibit", "chat"]);
export const MATCH_ROUNDS = Object.freeze(["r1", "r2", "r3"]);

// ── seeded shuffle (the same seed always gives the same order, so tests can prove things about it) ─────────────────
const hash = (s) => [...String(s)].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);
function rng(seed) {
  let a = hash(seed) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled(list, seed) {
  const r = rng(seed);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ── Word Match ───────────────────────────────────────────────────────────────────────────────────────────────────
const PAIRS = { K: 4, 1: 5, "2-3": 6, "3-5": 6, "6-8": 6 };
const vocabPool = (band) => {
  const seen = new Set();
  return bandContent(band).rooms.flatMap((r) => r.artworks.flatMap((a) => a.vocab)).filter((v) => !seen.has(v.en) && seen.add(v.en));
};
/** The words of one round: a fixed slice of the band's shuffled vocabulary, so rounds never repeat a word. */
export function matchWords(band, round) {
  const n = PAIRS[band] || 6;
  const i = Math.max(0, MATCH_ROUNDS.indexOf(round));
  return shuffled(vocabPool(band), `${band}-match`).slice(i * n, i * n + n);
}
/** Face-down cards for one round: a picture card and a word card per word, in a seeded order. */
export function matchCards(band, round, replay = 0) {
  const cards = matchWords(band, round).flatMap((v, pair) => [
    { id: `${pair}p`, pair, kind: "pic", pic: v.pic, en: v.en, es: v.es },
    { id: `${pair}w`, pair, kind: "word", pic: v.pic, en: v.en, es: v.es },
  ]);
  return shuffled(cards, `${band}-${round}-${replay}`);
}
export const isMatch = (a, b) => Boolean(a && b && a.id !== b.id && a.pair === b.pair);

// ── Treasure Hunt ────────────────────────────────────────────────────────────────────────────────────────────────
/** The five words to find in one artwork, in a seeded order: [{index, word, x, y}]. */
export function huntTargets(artId) {
  const spots = (HOTSPOTS[artId] || []).map(([x, y, word], index) => ({ index, word, x, y }));
  return shuffled(spots, `hunt-${artId}`);
}
/** A gentle location hint after a miss; never names the answer. */
export function locationHint(x, y) {
  const col = x < 133 ? ["left", "izquierda"] : x > 267 ? ["right", "derecha"] : null;
  const row = y < 100 ? ["top", "arriba"] : y > 200 ? ["bottom", "abajo"] : null;
  if (!col && !row) return { en: "Look near the middle of the picture.", es: "Mira cerca del centro de la imagen." };
  return {
    en: `Look at the ${[row?.[0], col?.[0]].filter(Boolean).join(" ")} part of the picture.`,
    es: `Mira la parte ${[row?.[1], col?.[1]].filter(Boolean).join(" a la ")} de la imagen.`,
  };
}

// ── Curate an Exhibit ────────────────────────────────────────────────────────────────────────────────────────────
const th = (id, en, es, ask) => ({ id, en, es, ask });
export const THEMES = Object.freeze([
  th("calm", "Art that feels calm", "Arte que se siente tranquilo", ["Which three artworks feel calm or peaceful?", "¿Cuáles tres obras se sienten tranquilas?"]),
  th("bright", "Art with bright colors", "Arte con colores brillantes", ["Which three artworks have the brightest colors?", "¿Cuáles tres obras tienen los colores más brillantes?"]),
  th("story", "Art that tells a story", "Arte que cuenta una historia", ["Which three artworks tell the best story?", "¿Cuáles tres obras cuentan la mejor historia?"]),
]);
const words = (t) => String(t || "").toLowerCase().replace(/[^a-z' ]+/g, " ").split(/\s+/).filter(Boolean);
/** Three picks, a reason, and the writing must name at least two of the picked artworks (by a title or vocabulary word). */
export function reviewExhibit(band, picks, text) {
  const demand = BAND_DEMAND[band] || BAND_DEMAND["6-8"];
  const w = words(text);
  const named = (id) => {
    const a = artworkOf(band, id);
    if (!a) return false;
    const keys = new Set([...words(a.title.en), ...a.vocab.flatMap((v) => words(v.en))].filter((k) => k.length > 3));
    return w.some((x) => keys.has(x));
  };
  const missing = [];
  if (new Set(picks).size !== 3) missing.push("picks");
  if (countWords(text) < demand.minWords) missing.push("words");
  if (!/\b(because|so|since)\b/.test(` ${w.join(" ")} `)) missing.push("reason");
  if (picks.filter(named).length < 2) missing.push("names");
  return { ok: missing.length === 0, missing };
}
/** A model answer built from the picks, so tests can prove the check accepts it. */
export function modelExhibit(band, picks) {
  const names = picks.map((id) => artworkOf(band, id)?.title.en || id);
  return `I chose ${names[0]}, ${names[1]} and ${names[2]} because they go together and each one shows the idea in its own way, which makes a strong exhibit.`;
}

// ── Curator Chat ─────────────────────────────────────────────────────────────────────────────────────────────────
export const CHAT_STEPS = Object.freeze([
  { kind: "describe", ask: ["What do you see in this artwork? Tell me about it.", "¿Qué ves en esta obra? Cuéntame."] },
  { kind: "opinion", ask: ["Do you like it? Tell me why.", "¿Te gusta? Dime por qué."] },
  { kind: "story", ask: ["Imagine a story. What happens here first, then next?", "Imagina una historia. ¿Qué pasa primero y luego?"] },
]);
const PRAISE = [
  ["Thank you. That helps me see it too.", "Gracias. Eso me ayuda a verla también."],
  ["Interesting! I had not thought of that.", "¡Interesante! No lo había pensado."],
  ["Wonderful. You are talking like a curator.", "Maravilloso. Hablas como una curadora."],
];
/** The curator's reply to one answer: either a gentle ask to add the missing move, or praise and the next question. */
export function curatorReply(band, step, text, turn = 0) {
  const r = reviewWriting(band, { kind: CHAT_STEPS[step].kind }, text);
  if (r.ok) {
    const p = PRAISE[turn % PRAISE.length];
    return { ok: true, reply: { en: p[0], es: p[1] } };
  }
  const tip = r.missing.includes("words") ? { en: "Can you tell me a little more?", es: "¿Me cuentas un poco más?" } : { en: r.move.en, es: r.move.es };
  return { ok: false, reply: tip };
}
export const modelChat = (band, step) => {
  const a = { describe: "I see a big red circle and a small blue star in the picture.", opinion: "I like it because the colors are bright and happy.", story: "First the boy walks to the river, then he sees a boat and waves." };
  const text = a[CHAT_STEPS[step].kind];
  const grown = band === "6-8" || band === "3-5" ? `${text} It also shows detail, light and a feeling of movement that I notice more each time I look.` : text;
  return grown;
};

// ── XP, levels, streak, daily quest (all derived; the only stored bits are dates and the quest mark) ────────────────
export const LEVELS = Object.freeze([
  ["Visitor", "Visitante"],
  ["Sketcher", "Dibujante"],
  ["Describer", "Descriptor"],
  ["Critic", "Crítico"],
  ["Curator", "Curador"],
  ["Master Curator", "Curador maestro"],
]);
export function xpOf(band, progress) {
  const lab = progress.lab;
  const tasks = Object.values(progress.tasks);
  let xp = 0;
  for (const t of tasks) if (t.spoke || t.wrote) xp += 20 + (t.spoke && t.wrote ? 10 : 0);
  xp += lab.mystery.solved.length * 15 + lab.mystery.points;
  xp += lab.barrier.done.length * 25;
  xp += Object.values(lab.remix).filter((r) => r.wrote).length * 15;
  xp += lab.looked.length * 10;
  xp += lab.match.done.length * 15;
  xp += lab.hunt.done.length * 15;
  xp += Object.keys(lab.exhibit.done).length * 20;
  xp += lab.chat.done.length * 20;
  xp += Object.values(lab.interview || {}).filter((k) => k.length >= 3).length * 15;
  xp += Object.keys(lab.drawn || {}).length * 15;
  xp += badgesFor(band, progress).filter((b) => b.earned).length * 10;
  xp += lab.questDone.length * 20;
  xp += holoCards(lab.holo) * HOLO_XP;
  // Listen and Read warm-ups on a task: 5 XP each.
  xp += Object.values(lab.warm || {}).reduce((n, list) => n + list.length * 5, 0);
  return xp;
}
export function levelOf(xp) {
  const level = Math.min(LEVELS.length, 1 + Math.floor(Math.sqrt(xp / 30)));
  const at = (l) => (l - 1) ** 2 * 30;
  const next = level >= LEVELS.length ? null : at(level + 1);
  return { level, title: { en: LEVELS[level - 1][0], es: LEVELS[level - 1][1] }, xp, from: at(level), next, pct: next ? Math.round(((xp - at(level)) / (next - at(level))) * 100) : 100 };
}
const DAY = 86400000;
const dayNum = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY);
/** Consecutive days ending today (or yesterday, so one missed morning does not erase a streak). */
export function streakOf(days, today) {
  const set = new Set(days.map(dayNum));
  let d = dayNum(today);
  if (!set.has(d)) d -= 1;
  let n = 0;
  while (set.has(d)) { n++; d--; }
  return n;
}
export const addDay = (days, today) => (days.includes(today) ? days : [...days, today].slice(-60));
export const QUEST_ACTIVITIES = Object.freeze(["mystery", "barrier", "remix", "match", "hunt", "exhibit", "chat"]);
/** One featured activity per day, the same for everyone on that date. */
export const dailyQuest = (band, today) => QUEST_ACTIVITIES[hash(`${band}-${today}`) % QUEST_ACTIVITIES.length];
export const questDoneToday = (progress, band, today) => progress.lab.questDone.includes(`${today}:${dailyQuest(band, today)}`);
/** Mark the quest done when the activity just finished is today's featured one. */
export function completeQuest(progress, band, activity, today) {
  if (dailyQuest(band, today) !== activity) return progress;
  const mark = `${today}:${activity}`;
  if (progress.lab.questDone.includes(mark)) return progress;
  return { ...progress, lab: { ...progress.lab, questDone: [...progress.lab.questDone, mark].slice(-60) } };
}
