// A Quick Set as Live Class items. The same set always gives the same items in the same order.
import { BASE } from "../util.js";
import { blank, wordIn } from "./set.js";

/** Three other words from the same set, taken in a fixed walk so no choice repeats and no order is random. */
const others = (words, i, n = 3) => Array.from({ length: Math.min(n, words.length - 1) }, (_, k) => words[(i + k + 1) % words.length]);

export function liveItemsFromSet(set) {
  const es = set.lang === "es";
  const say = (en, sp) => (es ? sp : en);
  const base = { domain: "Reading", level: "A", band: set.band, skill: "Vocabulary", href: `${BASE}/quick-set/${set.id}` };
  return set.words.flatMap((row, i) => {
    const pool = [row, ...others(set.words, i)].sort((a, b) => a.w.localeCompare(b.w));
    const options = pool.map((r) => ({ id: `w${set.words.indexOf(r) + 1}`, text: r.w }));
    const why = say(`“${row.w}” means: ${row.d}`, `«${row.w}» significa: ${row.d}`);
    const out = [
      { ...base, id: `${set.id}-m${i + 1}`, kind: "choice", prompt: say(`Which word means: ${blank(row.d, row.w)}`, `¿Qué palabra significa: ${blank(row.d, row.w)}`) + (es ? "?" : ""), options, answer: `w${i + 1}`, why },
    ];
    if (row.x && wordIn(row.x, row.w))
      out.push({ ...base, id: `${set.id}-s${i + 1}`, kind: "text", prompt: say(`Type the missing word: ${blank(row.x, row.w)}`, `Escribe la palabra que falta: ${blank(row.x, row.w)}`), options: [], answer: wordIn(row.x, row.w)[0], why });
    return out;
  });
}
