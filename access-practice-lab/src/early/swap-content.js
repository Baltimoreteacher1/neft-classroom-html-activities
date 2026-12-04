// Sound Swap word chains: every step changes exactly one sound, so a child hears the one sound that moved.
// Words are [spelling, [units], picture]. Units are the blocks (sh and oa count as one sound each).
const c = (word, units, pic) => ({ word, units, pic });

export const SWAP_CHAINS = [
  {
    id: "hat-mop",
    bands: ["K", "1", "2-3"],
    title: ["Hat to mop", "De hat a mop"], // ES-REVIEW
    focus: ["Short a and short o", "a corta y o corta"],
    words: [
      c("hat", ["h", "a", "t"], "🎩"),
      c("cat", ["c", "a", "t"], "🐱"),
      c("cap", ["c", "a", "p"], "🧢"),
      c("map", ["m", "a", "p"], "🗺️"),
      c("mop", ["m", "o", "p"], "🧹"),
    ],
  },
  {
    id: "hen-pig",
    bands: ["K", "1", "2-3"],
    title: ["Hen to pig", "De hen a pig"], // ES-REVIEW
    focus: ["Short e and short i", "e corta e i corta"],
    words: [
      c("hen", ["h", "e", "n"], "🐔"),
      c("pen", ["p", "e", "n"], "🖊️"),
      c("pin", ["p", "i", "n"], "📌"),
      c("pig", ["p", "i", "g"], "🐷"),
    ],
  },
  {
    id: "nut-bus",
    bands: ["1", "2-3"],
    title: ["Nut to bus", "De nut a bus"], // ES-REVIEW
    focus: ["Short u", "u corta"],
    words: [
      c("nut", ["n", "u", "t"], "🥜"),
      c("hut", ["h", "u", "t"], "🛖"),
      c("hug", ["h", "u", "g"], "🤗"),
      c("bug", ["b", "u", "g"], "🐛"),
      c("bus", ["b", "u", "s"], "🚌"),
    ],
  },
  {
    id: "dog-box",
    bands: ["1", "2-3"],
    title: ["Dog to box", "De dog a box"], // ES-REVIEW
    focus: ["Short o and the sounds g, x", "o corta y los sonidos g, x"],
    words: [
      c("dog", ["d", "o", "g"], "🐶"),
      c("log", ["l", "o", "g"], "🪵"),
      c("fog", ["f", "o", "g"], "🌫️"),
      c("fox", ["f", "o", "x"], "🦊"),
      c("box", ["b", "o", "x"], "📦"),
    ],
  },
  {
    id: "ship-chip",
    bands: ["2-3"],
    title: ["Ship to chip", "De ship a chip"], // ES-REVIEW
    focus: ["Letter teams sh and ch", "Grupos de letras sh y ch"],
    words: [
      c("ship", ["sh", "i", "p"], "🚢"),
      c("shop", ["sh", "o", "p"], "🏪"),
      c("chop", ["ch", "o", "p"], "🪓"),
      c("chip", ["ch", "i", "p"], "🍟"),
    ],
  },
  {
    id: "boat-goat",
    bands: ["2-3"],
    title: ["Boat to goat", "De boat a goat"], // ES-REVIEW
    focus: ["The vowel team oa", "El par de vocales oa"],
    words: [
      c("boat", ["b", "oa", "t"], "⛵"),
      c("coat", ["c", "oa", "t"], "🧥"),
      c("goat", ["g", "oa", "t"], "🐐"),
    ],
  },
];

/** Index of the one unit that differs between two words of the same length, or -1. */
export function changedIndex(from, to) {
  if (from.units.length !== to.units.length) return -1;
  const diff = from.units.flatMap((u, i) => (u === to.units[i] ? [] : [i]));
  return diff.length === 1 ? diff[0] : -1;
}

const POOLS = {
  vowel: ["a", "e", "i", "o", "u"],
  team: ["sh", "ch", "th", "wh"],
  cons: ["b", "c", "d", "f", "g", "h", "l", "m", "n", "p", "r", "s", "t"],
};
const kindOfUnit = (g) => (/^[aeiou]+$/.test(g) ? "vowel" : g.length > 1 ? "team" : "cons");

/** The blocks offered for a swap: the right one plus two of the same kind, in a fixed order that does not point at it. */
export function swapChoices(word, at, next) {
  const right = next.units[at];
  const pool = POOLS[kindOfUnit(right)].filter((g) => g !== right && g !== word.units[at]);
  const start = [...next.word].reduce((h, ch) => h + ch.charCodeAt(0), 0) % Math.max(1, pool.length);
  const wrong = [pool[start % pool.length], pool[(start + 3) % pool.length]].filter(
    (g, i, all) => g && all.indexOf(g) === i,
  );
  const list = [right, ...wrong];
  const turn = (next.word.length + at) % list.length;
  return [...list.slice(turn), ...list.slice(0, turn)].map((g, i) => ({ id: `s${i}`, g }));
}
