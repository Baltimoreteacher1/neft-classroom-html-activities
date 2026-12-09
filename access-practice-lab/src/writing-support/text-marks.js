// Checks on the learner's own text that need no judgment of meaning: the connecting words they used, and a short
// checklist (capital, end mark, a connecting word, one detail). Pure functions: Node tests import this.
import { splitSentences } from "../scaffold/ask.js";
import { CONNECTORS } from "./word-art.js";

const CONNECTOR_RE = new RegExp(`\\b(${Object.keys(CONNECTORS).sort((x, y) => y.length - x.length).join("|")})\\b`, "gi");

/** The text as segments: { text } or { text, word } where the segment is a connecting word. */
export function markConnectors(text) {
  const out = [];
  let last = 0;
  for (const m of String(text || "").matchAll(CONNECTOR_RE)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], word: m[0].toLowerCase() });
    last = m.index + m[0].length;
  }
  if (last < String(text || "").length) out.push({ text: text.slice(last) });
  return out;
}

/** Each connecting word used, with how many times. */
export function connectorCounts(text) {
  const counts = new Map();
  for (const seg of markConnectors(text)) if (seg.word) counts.set(seg.word, (counts.get(seg.word) || 0) + 1);
  return [...counts].map(([word, n]) => ({ word, n }));
}

export const CHECKS = [
  { id: "capital", en: "Every sentence starts with a capital letter.", es: "Cada oración empieza con mayúscula." },
  { id: "endmark", en: "Every sentence ends with . ? or !", es: "Cada oración termina con . ? o !" },
  { id: "connect", en: "I used a connecting word (because, and, but).", es: "Usé una palabra de conexión (because, and, but)." },
  { id: "detail", en: "I added one detail (a color, number, place or example).", es: "Agregué un detalle (un color, número, lugar o ejemplo)." },
];

const DETAIL_RE = /\d|\b(red|blue|green|yellow|big|small|little|tall|warm|cold|soft|loud|quiet|bright|dark|for example|such as)\b|\b(in|on|at|near|under|beside)\s+the\b/i;

/** { id: boolean } for the four checks. Empty text meets none. */
export function checklist(text) {
  const t = String(text || "").trim();
  if (!t) return Object.fromEntries(CHECKS.map((c) => [c.id, false]));
  const sents = splitSentences(t);
  return {
    capital: sents.every((s) => /^["“]?\p{Lu}/u.test(s)),
    endmark: sents.every((s) => /[.!?]["”]?$/.test(s)),
    connect: /\b(because|and|but|so|then)\b/i.test(t),
    detail: DETAIL_RE.test(t) || sents.some((s) => s.split(/\s+/).length >= 8),
  };
}
