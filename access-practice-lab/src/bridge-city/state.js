// Bridge City on this device (key accessPracticeLab:v1:bridgeCity), moved between devices by the same Passport code as the
// rest of the lab. The learner's own sentences are kept here and nowhere else: nothing in this folder makes a request with them.
import { analyzeResponse } from "../lang/analyze.js";
import { appendEntry, dayNumber, loadLedger, reviewSchedule, saveLedger } from "../lang/ledger.js";
import { safeJson, storage, todayISO } from "../util.js";
import { CITY_KEY, clean, isObject } from "./merge.js";
import { BAND_MAP, epNumber, holds, plain } from "./model.js";

export const loadCity = () => clean(safeJson(storage.get(CITY_KEY), null));
export const saveCity = (city) => storage.set(CITY_KEY, JSON.stringify(city));

/** One band's record, created on the learner's first day. */
export function bandState(city, band, { start = false } = {}) {
  const b = isObject(city.bands[band]) ? city.bands[band] : { start: "", done: {} };
  b.done = isObject(b.done) ? b.done : {};
  if (start && !b.start) b.start = todayISO();
  city.bands[band] = b;
  return b;
}

/**
 * Records one finished episode: the branch it took, whether any help was open, and the learner's line. The first record of an
 * episode counts as the first try; a better line later is stored as a revision and never replaces how the first one was made.
 */
export function finishEpisode(ep, { path, supported, line = "", spoken = false, firstTry = true }) {
  const city = loadCity();
  const b = bandState(city, ep.band, { start: true });
  const before = b.done[ep.id];
  const now = new Date().toISOString();
  b.done[ep.id] = before ? { ...before, path: before.path === "strong" ? "strong" : path, line: line || before.line, again: now } : { t: now, path, stage: supported ? "supported" : "independent", line, ...(spoken ? { spoken: true } : {}) };
  for (const w of ep.words) {
    const k = plain(w.w);
    city.words[k] = isObject(city.words[k]) ? city.words[k] : { w: w.w, es: w.es, def: w.def, pic: w.pic || "", ex: w.ex, from: `${ep.band}/${ep.id}`, met: now, used: [], recall: [] };
  }
  growWords(city, line, { independent: !supported, now });
  saveCity(city);

  const ledger = loadLedger();
  const content = BAND_MAP[ep.band].content;
  const use = ep.klu[0].toUpperCase() + ep.klu.slice(1);
  appendEntry(ledger, {
    src: "mission",
    task: `path:${ep.band}:${ep.id}`,
    band: content.at(-1),
    domain: ep.domain,
    use,
    stage: supported ? "supported" : "independent",
    kind: before ? "revision" : "first",
    supports: supported ? { bank: true } : {},
    m: { ...(line && !spoken ? analyzeResponse(line, { keyUse: use }).ledger : {}), questions: [{ skill: ep.klu, ok: firstTry }] },
  });
  saveLedger(ledger);
  return b.done[ep.id];
}

// ── the living word collection ───────────────────────────────────────────────
/** A word grows only where the learner used it correctly, alone, in a sentence of at least four words. */
export function growWords(city, text, { independent, now = new Date().toISOString() }) {
  if (!independent || !text) return [];
  const a = analyzeResponse(text);
  const grown = [];
  for (const [k, card] of Object.entries(city.words)) {
    const s = a.sentenceList.find((x) => holds(x.text, k.length > 3 ? `${k}*` : k));
    if (!s || plain(s.text).split(" ").length < 4) continue;
    if (a.errors.some((e) => e.confidence === "high" && e.start < s.end && e.end > s.start)) continue;
    const day = now.slice(0, 10);
    card.used = Array.isArray(card.used) ? card.used : [];
    if (card.used.includes(day)) continue;
    card.used.push(day);
    grown.push(k);
  }
  return grown;
}
/** Free Explore writing grows cards too. Called by the writing pages after a check; does nothing without a collection. */
export function growFromWork(text, independent) {
  const city = loadCity();
  if (!Object.keys(city.words).length) return [];
  const grown = growWords(city, text, { independent });
  if (grown.length) saveCity(city);
  return grown;
}
/** { stage: "sketch" | "color" | "gold", due, next } from the 1-, 3- and 7-day recall steps of the word review. */
export function cardState(card, now = Date.now()) {
  const recall = Array.isArray(card.recall) ? card.recall : [];
  const plan = reviewSchedule([{ t: card.met, independent: false, ok: true }, ...recall], now);
  const used = (card.used || []).length > 0;
  const steps = plan?.step || 0;
  return { stage: used && steps >= 3 ? "gold" : used ? "color" : "sketch", due: Boolean(plan?.due), steps, inDays: plan && !plan.due && plan.interval ? plan.interval - plan.daysSince : 0, used };
}
export function recordRecall(word, ok, independent) {
  const city = loadCity();
  const card = city.words[plain(word)];
  if (!card) return null;
  card.recall = [...(Array.isArray(card.recall) ? card.recall : []), { t: new Date().toISOString(), ok, independent }].slice(-24);
  saveCity(city);
  return cardState(card);
}

// ── what the city holds because of the learner ───────────────────────────────
/** Things earned by independent work anywhere else on the site: one for every three independent first tries. */
const FROM_WORK = ["plant", "kite", "radio", "drum", "cat", "umbrella", "bird", "camera", "wheel", "flower", "boat", "tree", "clock", "paint", "star"];
export const workCount = (ledger = loadLedger()) => ledger.entries.filter((e) => e.stage === "independent" && e.kind === "first" && !String(e.task).startsWith("path:")).length;
/** Every item the learner has, oldest first: [{ id, prop, from }]. `itemOf` gives the item of an episode. */
export function itemsOf(city, itemOf, ledger = loadLedger()) {
  const out = [];
  for (const [band, b] of Object.entries(city.bands))
    for (const id of Object.keys(b.done || {}).sort()) {
      const prop = itemOf(band, id);
      if (prop) out.push({ id: `${band}/${id}`, prop, from: "path" });
    }
  const n = Math.min(FROM_WORK.length, Math.floor(workCount(ledger) / 3));
  for (let i = 0; i < n; i++) out.push({ id: `work/${i}`, prop: FROM_WORK[i], from: "work" });
  return out;
}
/** Independent lines of a band, newest last: [{ id, n, line, t, spoken }]. */
export const linesOf = (city, band, { independent = false } = {}) =>
  Object.entries(city.bands[band]?.done || {})
    .filter(([, d]) => d.line && (!independent || d.stage === "independent"))
    .map(([id, d]) => ({ id, n: epNumber(id), ...d }))
    .sort((a, b) => a.n - b.n);

/** Stones this learner put in the bridge: one for every finished episode, gold when made with no help. */
export function stonesOf(city, band, season) {
  const list = Object.entries(city.bands[band]?.done || {}).filter(([id]) => id.startsWith(`s${season}-`));
  return { laid: list.length, alone: list.filter(([, d]) => d.stage === "independent").length, of: 20 };
}

// ── Tilo's memory: true things only ──────────────────────────────────────────
/** What Tilo may say about this learner, best first. Every line is built from a stored record and carries it in `proof`. */
export function trueFacts(city, band, ledger = loadLedger(), now = Date.now()) {
  const out = [];
  const add = (kind, en, es, proof) => out.push({ kind, t: [en, es], proof });
  const lines = linesOf(city, band).filter((l) => !l.spoken);
  const last = lines.at(-1);
  if (last) {
    const alone = last.stage === "independent";
    add("line", `Last time you wrote${alone ? " on your own" : ""}: “${last.line}”`, `La última vez escribiste${alone ? " por tu cuenta" : ""}: “${last.line}”`, last.id);
  }
  const gold = Object.values(city.words).filter((c) => cardState(c, now).stage === "gold").at(-1);
  if (gold) add("gold", `Your word “${gold.w}” turned gold. You used it and you remembered it.`, `Tu palabra “${gold.w}” ya es dorada. La usaste y la recordaste.`, gold.w);
  const used = Object.values(city.words).filter((c) => c.used?.length).at(-1);
  if (used) add("word", `You used “${used.w}” in a sentence of your own.`, `Usaste “${used.w}” en una oración tuya.`, used.w);
  const alone = Object.values(city.bands[band]?.done || {}).filter((d) => d.stage === "independent").length;
  if (alone >= 2) add("alone", `You finished ${alone} episodes without opening any help.`, `Terminaste ${alone} episodios sin abrir ninguna ayuda.`, alone);
  const work = workCount(ledger);
  if (work >= 1) add("work", work === 1 ? "You did 1 piece of work on your own outside the Path." : `You did ${work} pieces of work on your own outside the Path.`, work === 1 ? "Hiciste 1 trabajo por tu cuenta fuera del Camino." : `Hiciste ${work} trabajos por tu cuenta fuera del Camino.`, work);
  const done = Object.keys(city.bands[band]?.done || {}).length;
  if (done >= 1) add("done", done === 1 ? "You have helped the city in 1 episode." : `You have helped the city in ${done} episodes.`, done === 1 ? "Ayudaste a la ciudad en 1 episodio." : `Ayudaste a la ciudad en ${done} episodios.`, done);
  return out;
}
/** One fact a day, so Tilo does not repeat the same memory every morning. */
export function factOfDay(facts, today = Date.now()) {
  return facts.length ? facts[(dayNumber(today) || 0) % Math.min(facts.length, 4)] : null;
}
