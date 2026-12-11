// Four-domain path for every Art Museum task: Listen → Read → Say → Write. Pure logic, no DOM, no storage.
//  - Listen: the docent describes one artwork aloud (its plain-language description); the learner picks the artwork.
//  - Read: the museum card with one art word blanked out; the learner picks the missing word (a cloze).
//  - Say / Write: the task's existing recorder and writing box.
// Every item is built from the authored content (titles, descriptions, cards, vocabulary), never invented text, and
// is deterministic per task so a learner who comes back sees the same item. Spanish strings are drafts.
import { BAND_DEMAND, allTasks, bandContent, cleanWarm, countWords, isDone, supportsFor } from "./model.js";

export { cleanWarm };
import { wordPattern } from "./studio-model.js";

export const PATH_IDS = Object.freeze(["listen", "read", "speak", "write"]);

/** WIDA 2020 Key Language Uses for each task kind (describe/compare → Inform, infer → Explain, opinion → Argue). */
export const KEY_USES = Object.freeze({
  describe: { id: "inform", en: "Inform", es: "Informar" },
  notice: { id: "explain", en: "Explain", es: "Explicar" },
  compare: { id: "inform", en: "Inform", es: "Informar" },
  opinion: { id: "argue", en: "Argue", es: "Argumentar" },
  story: { id: "narrate", en: "Narrate", es: "Narrar" },
});
export const keyUseOf = (task) => KEY_USES[task?.kind] || KEY_USES.describe;

/** A small stable hash so each task gets its own (but repeatable) choice order. */
export function seedOf(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}
/** Deterministic shuffle (a seeded Fisher–Yates). */
export function seededShuffle(list, seed) {
  const out = [...list];
  let x = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    const j = x % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const roomOfTask = (band, task) => bandContent(band).rooms.find((r) => r.tasks.includes(task));
const earlyBand = (band) => Boolean(BAND_DEMAND[band]?.audioFirst);

/**
 * The listening item for a task. The docent describes the task's artwork (for a comparison, the second one, so both
 * artworks get heard across a room). K and Grade 1 choose between the room's two artworks; older bands choose among
 * every artwork in the museum. Returns { targetId, script: {en, es}, choices: [{ id, title }] }.
 */
export function listenItem(band, task) {
  const room = roomOfTask(band, task);
  if (!room) return null;
  const targetId = task.kind === "compare" && task.art[1] ? task.art[1] : task.art[0];
  const pool = earlyBand(band) ? room.artworks : bandContent(band).rooms.flatMap((r) => r.artworks);
  const target = pool.find((a) => a.id === targetId);
  if (!target) return null;
  const choices = seededShuffle(pool, seedOf(`listen:${task.id}`)).map((a) => ({ id: a.id, title: a.title }));
  return { targetId, script: target.alt, choices };
}

/** Does `text` contain `word` as a whole word or phrase (any letter case)? Returns the match or null. */
function findWord(text, word) {
  const parts = word.split(/\s+/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const m = new RegExp(`(^|[^A-Za-z])(${parts.join("\\s+")})(?![A-Za-z])`, "i").exec(text);
  return m ? { index: m.index + m[1].length, length: m[2].length, text: m[2] } : null;
}

/**
 * The reading item for a task: the museum card (or, if no art word appears there, the artwork's description) with
 * the first art word that appears in it blanked out. Two distractors are art words from the museum's other
 * artworks that do not appear in the passage. Returns
 * { artId, before, after, answer, choices: [string], source: "card"|"label" } or a "which artwork" item when no art
 * word appears in either text ({ kind: "which", artId, passage, choices }).
 */
export function readItem(band, task) {
  const room = roomOfTask(band, task);
  if (!room) return null;
  const artId = task.art[0];
  const art = room.artworks.find((a) => a.id === artId);
  if (!art) return null;
  const everyArt = bandContent(band).rooms.flatMap((r) => r.artworks);
  // Every (passage, art word) pair that can make a fair item; each task in the room takes a different one.
  const pairs = [];
  for (const [source, text] of [["card", art.card.en], ["label", art.alt.en]]) {
    for (const v of art.vocab) {
      const hit = findWord(text, v.en);
      if (!hit) continue;
      const others = everyArt
        .filter((a) => a.id !== artId)
        .flatMap((a) => a.vocab.map((x) => x.en))
        .filter((word, i, list) => list.indexOf(word) === i && word.toLowerCase() !== v.en.toLowerCase() && !findWord(text, word));
      // Prefer distractors with the same number of words as the answer, so the shape gives nothing away.
      const span = v.en.split(/\s+/).length;
      const same = others.filter((o) => o.split(/\s+/).length === span);
      const pick = seededShuffle(same.length >= 2 ? same : others, seedOf(`read:${task.id}`)).slice(0, 2);
      if (pick.length === 2) pairs.push({ source, text, hit, pick });
    }
  }
  if (pairs.length) {
    const { source, text, hit, pick } = pairs[Math.max(0, room.tasks.indexOf(task)) % pairs.length];
    return {
      kind: "cloze",
      artId,
      source,
      before: text.slice(0, hit.index),
      after: text.slice(hit.index + hit.length),
      answer: hit.text,
      choices: seededShuffle([hit.text, ...pick], seedOf(`read-order:${task.id}`)),
      full: text,
    };
  }
  return {
    kind: "which",
    artId,
    source: "card",
    full: art.card.en,
    choices: seededShuffle(room.artworks, seedOf(`which:${task.id}`)).map((a) => ({ id: a.id, title: a.title })),
  };
}

/** Is a choice right? Case-insensitive for words, exact for artwork ids. */
export const isRight = (answer, choice) => String(answer).toLowerCase() === String(choice).toLowerCase();

/** Add a domain to a task's warm-up record. Returns the new warm map (unchanged object if it was already there). */
export function addWarm(warm, taskId, domain) {
  const list = warm?.[taskId] || [];
  if (list.includes(domain) || !["listen", "read"].includes(domain)) return warm || {};
  return { ...(warm || {}), [taskId]: ["listen", "read"].filter((d) => d === domain || list.includes(d)) };
}

/** Which of the four path steps a task has finished: { listen, read, speak, write } booleans. */
export function pathState(progress, taskId) {
  const warm = progress?.lab?.warm?.[taskId] || [];
  const entry = progress?.tasks?.[taskId];
  return {
    listen: warm.includes("listen"),
    read: warm.includes("read"),
    speak: Boolean(entry?.spoke),
    write: Boolean(entry?.wrote),
  };
}

/**
 * The lobby's four-domain passport: for each domain, how many of the band's tasks used it, and the first task that
 * still needs it ({ roomId, index }). `next` is the domain with the fewest, in path order on a tie.
 */
export function domainTotals(band, progress) {
  const rooms = bandContent(band).rooms;
  const total = allTasks(band).length;
  const out = {};
  for (const d of PATH_IDS) {
    let count = 0;
    let first = null;
    for (const room of rooms) {
      room.tasks.forEach((t, index) => {
        if (pathState(progress, t.id)[d]) count++;
        else if (!first) first = { roomId: room.id, index };
      });
    }
    out[d] = { count, total, first };
  }
  const open = PATH_IDS.filter((d) => out[d].first);
  const next = open.length ? open.reduce((a, b) => (out[b].count < out[a].count ? b : a)) : null;
  const tasksDone = allTasks(band).filter((t) => isDone(progress?.tasks?.[t.id])).length;
  const full = allTasks(band).filter((t) => Object.values(pathState(progress, t.id)).every(Boolean)).length;
  return { ...out, next, tasksDone, full, total };
}

/**
 * The live writing meter: words so far against the band's target, and which of the task's art words are used.
 * Returns { words, minWords, targetWords, pct, used: [word], vocab: [word] }.
 */
export function writingMeter(band, task, tier, text) {
  const d = BAND_DEMAND[band] || BAND_DEMAND["6-8"];
  const words = countWords(text);
  const vocab = supportsFor(band, task, 3).pictureWords.map((w) => w.en);
  const src = String(text || "");
  const used = src.trim() ? vocab.filter((v) => wordPattern(v).test(src)) : [];
  return { words, minWords: d.minWords, targetWords: d.targetWords, pct: Math.min(100, Math.round((words / d.targetWords) * 100)), used, vocab };
}
