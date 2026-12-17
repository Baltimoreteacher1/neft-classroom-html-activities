// Bridge City memorable moments: the pure rules. No DOM, no storage, no network, so the tests and the gate run the code the
// page runs. Three flags switch them on (shared/flags/registry.js): memorable_first_visit, memorable_living_city,
// memorable_hidden_words. Content: content/city/hidden-words.json and the districts block of content/city/calendar.json.
import { safeJson, storage } from "../util.js";
import { PATH_BANDS, mix, standing, weekOf } from "./model.js";

export const MOMENT_FLAGS = Object.freeze([
  "memorable_first_visit",
  "memorable_living_city",
  "memorable_hidden_words",
  "memorable_time_capsule",
  "memorable_my_year",
  "memorable_class_film",
  "memorable_printables",
]);
/** On this device only. It is not part of the city record, so a Passport code never carries it to another device. */
export const MOMENTS_KEY = "accessPracticeLab:v1:bcMoments";

// ── the living city: this device's clock plus a pattern seeded from the local date ───────────────
const pad = (n) => String(n).padStart(2, "0");
/** The local calendar day of a Date as "2026-12-17". The clock is the device's own, never a server's. */
export const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** A small, fixed hash (FNV-1a) so the same text always gives the same number on every device. */
export function seedOf(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h >>> 0;
}
/** "night" before 6 and from 20, "morning" 6–9, "day" 9–17, "evening" 17–20. */
export const dayPart = (hour) =>
  hour < 6 || hour >= 20 ? "night" : hour < 9 ? "morning" : hour >= 17 ? "evening" : "day";
export const WEATHERS = Object.freeze(["clear", "rain", "snow", "mist"]);

/**
 * The weather of one local day: { kind, from, to }. The weather is "kind" from hour `from` up to hour `to` and clear the rest
 * of the day. Same date, same answer, on every device. Snow only in December, January and February.
 */
export function dayWeather(date) {
  const seed = seedOf(`bridge-city-weather:${localDay(date)}`);
  const winter = date.getMonth() === 11 || date.getMonth() < 2;
  const roll = seed % 100;
  const kind = winter
    ? roll < 24
      ? "snow"
      : roll < 36
        ? "mist"
        : roll < 48
          ? "rain"
          : "clear"
    : roll < 20
      ? "rain"
      : roll < 32
        ? "mist"
        : "clear";
  const from = 6 + ((seed >>> 8) % 8);
  return { kind, from, to: from + 3 + ((seed >>> 16) % 5) };
}

const PART_TEXT = {
  night: ["Night", "Noche"],
  morning: ["Morning", "Mañana"],
  day: ["Daytime", "Día"],
  evening: ["Evening", "Tarde"],
};
const WEATHER_TEXT = {
  clear: ["Clear sky.", "Cielo despejado."],
  rain: ["Rain.", "Lluvia."],
  snow: ["Snow.", "Nieve."],
  mist: ["Mist over the river.", "Neblina sobre el río."],
};
const LIT_TEXT = ["The lanterns are lit.", "Las linternas están encendidas."];

/**
 * What the city looks like at `now`: { part, weather, time, key, lit, text }.
 * `time` is the picture's light (art-places.js knows day, morning, evening, night, rain, snow); `weather` is the overlay the
 * picture draws on top. `text` is the same facts in words, so the light is never only a color.
 */
export function skyAt(now = new Date()) {
  const part = dayPart(now.getHours());
  const w = dayWeather(now);
  const weather =
    w.kind !== "clear" && now.getHours() >= w.from && now.getHours() < w.to ? w.kind : "clear";
  const time = part !== "night" && (weather === "rain" || weather === "snow") ? weather : part;
  const lit = part === "night" || part === "evening";
  const words = (i) =>
    `${PART_TEXT[part][i]}. ${WEATHER_TEXT[weather][i]}${lit ? ` ${LIT_TEXT[i]}` : ""}`;
  return { part, weather, time, key: `${part}-${weather}`, lit, text: [words(0), words(1)] };
}

/** The decoration each district wears in a season: { Listening: "umbrella", … }, from calendar.json. */
export const districtProps = (calendar, seasonN) =>
  calendar?.seasons?.find((s) => s.n === seasonN)?.districts || {};

// ── what this device remembers ───────────────────────────────────────────────
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
/** { v, seen: { "city:4-5": true, teacher: true, family: true }, found: { "4-5/3": ["boat"] }, side: { "4-5/3": true } }. */
export function cleanMoments(raw) {
  const m = isObject(raw) ? raw : {};
  const list = (o) =>
    Object.fromEntries(Object.entries(isObject(o) ? o : {}).filter(([, v]) => v === true));
  const found = {};
  for (const [k, v] of Object.entries(isObject(m.found) ? m.found : {}))
    if (Array.isArray(v)) found[k] = [...new Set(v.filter((x) => typeof x === "string"))];
  return { v: 1, seen: list(m.seen), found, side: list(m.side) };
}
export const loadMoments = () => cleanMoments(safeJson(storage.get(MOMENTS_KEY), null));
export const saveMoments = (m) => storage.set(MOMENTS_KEY, JSON.stringify(m));
export const wasSeen = (m, key) => m.seen[key] === true;
export const markSeen = (m, key) => ((m.seen[key] = true), m);
export const huntKey = (band, week) => `${band}/${week}`;
export const foundIn = (m, band, week) => m.found[huntKey(band, week)] || [];
export function markFound(m, band, week, prop) {
  const k = huntKey(band, week);
  m.found[k] = [...new Set([...(m.found[k] || []), prop])];
  return m;
}

// ── hidden words ─────────────────────────────────────────────────────────────
// data = content/city/hidden-words.json: { weeks: [{ n, words: [{ prop, w, clue }], side }], hosts: { band: { week: { prop: activityId } } } }
export const weekData = (data, week) => data.weeks.find((x) => x.n === week);
export const hostOf = (data, band, week, prop) => data.hosts?.[band]?.[week]?.[prop] || "";

/** A week's hunt: { words, found, left, done }. */
export function huntOf(data, band, week, m) {
  const words = weekData(data, week)?.words || [];
  const found = words.filter((x) => foundIn(m, band, week).includes(x.prop)).map((x) => x.prop);
  return {
    words,
    found,
    left: words.length - found.length,
    done: words.length > 0 && found.length === words.length,
  };
}

/**
 * The hunts that sit beside one activity: for every band the learner has started, the words of the learner's own week that are
 * hidden here and not found yet. [{ band, week, words: [word] }]. Nothing is returned for a band that was never opened.
 */
export function huntsFor(data, activityId, city, m, today, off = []) {
  const out = [];
  for (const band of PATH_BANDS) {
    const b = city.bands?.[band];
    if (!b?.start) continue;
    const week = weekOf(Math.min(standing(b, today, off).next, 60));
    const words = huntOf(data, band, week, m).words.filter(
      (x) =>
        hostOf(data, band, week, x.prop) === activityId && !foundIn(m, band, week).includes(x.prop),
    );
    if (words.length) out.push({ band, week, words });
  }
  return out;
}

/** Four pictures to choose from: the word and three others from the week, always in the same order for the same word. */
export function choicesFor(word, week, PROPS) {
  const near = week.words.map((x) => x.prop).filter((p) => p !== word.prop);
  const far = PROPS.filter((p) => p !== word.prop && !near.includes(p));
  const others = [...near, ...mix(far, `${word.prop}:${week.n}`)].slice(0, 3);
  return mix([word.prop, ...others], `${week.n}:${word.prop}`);
}
