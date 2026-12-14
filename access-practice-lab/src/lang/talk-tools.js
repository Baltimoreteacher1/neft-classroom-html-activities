// Talk Table learning tools: pure rules, no DOM (tools/talk-table-tools.test.mjs imports it).
//   Sentence builder: a card's starter ("We need sleep because ___. As a result, ___.") has blanks; the child taps
//   a useful word to fill the next empty blank, taps a filled blank to clear it, then hears the whole sentence.
//   Talk path: four plain steps a family follows with any card. Week strip: the last seven days, marked when talked.
// Nothing here is scored, timed or sent anywhere.

export const BLANK = "___";

/** The starter split around its blanks: "A ___ B ___ C" gives ["A ", " B ", " C"]. */
export function starterParts(starter) {
  return String(starter ?? "").split(BLANK);
}

/** How many blanks a starter has. */
export const blankCount = (starter) => Math.max(0, starterParts(starter).length - 1);

/** Keep only fills that are real words on the card; blanks the child has not filled stay "". */
export function cleanFill(fill, starter, words) {
  const allowed = new Set((words ?? []).map((w) => w.en));
  return Array.from({ length: blankCount(starter) }, (_, i) => {
    const v = Array.isArray(fill) ? fill[i] : "";
    return typeof v === "string" && allowed.has(v) ? v : "";
  });
}

/** Put a tapped word into the first empty blank. A word already used, or a full sentence, is left alone. */
export function addWord(fill, word) {
  const next = [...fill];
  const at = next.findIndex((v) => !v);
  if (at === -1 || next.includes(word)) return next;
  next[at] = word;
  return next;
}

/** Clear one blank. */
export function clearBlank(fill, index) {
  const next = [...fill];
  if (index >= 0 && index < next.length) next[index] = "";
  return next;
}

/** The finished sentence for the speaker, or null until every blank is filled. */
export function spokenSentence(starter, fill) {
  const parts = starterParts(starter);
  if (fill.length !== parts.length - 1 || fill.some((v) => !v)) return null;
  return parts.map((p, i) => p + (fill[i] ?? "")).join("");
}

/** The four steps of a family talk, in order. Icon names come from the shared sprite. */
export const TALK_PATH = Object.freeze([
  { id: "read", icon: "volume", en: "Read it aloud", es: "Léanla en voz alta" },
  {
    id: "answer",
    icon: "conversation",
    en: "Child answers first",
    es: "Primero responde su hijo o hija",
  },
  { id: "ask", icon: "bulb", en: "Ask the follow-up", es: "Hagan la pregunta de seguimiento" },
  {
    id: "share",
    icon: "families",
    en: "Share your own answer",
    es: "Comparta su propia respuesta",
  },
]);

const DAY = 864e5;
const dayNumber = (iso) => Math.floor(Date.parse(`${iso}T12:00:00Z`) / DAY) || 0;
const isoOf = (n) => new Date(n * DAY).toISOString().slice(0, 10);

/** Seven days ending today, oldest first: { iso, weekday (Sunday 0), talked, today }. */
export function weekStrip(talked = {}, today = "2026-01-01") {
  const end = dayNumber(today);
  const days = new Set(Object.values(talked));
  return Array.from({ length: 7 }, (_, i) => {
    const iso = isoOf(end - 6 + i);
    return {
      iso,
      weekday: new Date(`${iso}T12:00:00Z`).getUTCDay(),
      talked: days.has(iso),
      today: i === 6,
    };
  });
}

export const WEEKDAYS = Object.freeze({
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  es: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"],
});
