// The site's own Unit 7 word problems, adapted to museum items. They are published at
// /math/word-problems/unit-7.json (source: data/word-problems/unit-7.json), so the wording, Spanish and
// feedback have one home and the museum never carries a second copy.
import { parseRational } from "../math/rational.mjs";

export const BANK_URL = "/math/word-problems/unit-7.json";
const raw = (en, es) => ({ raw: { en, es: es || en } });
let cache = null;

/** Word problems are an extra: if the file cannot load, the generators carry the gallery alone. */
export async function loadBank(fetcher = globalThis.fetch) {
  cache ??= (async () => {
    try {
      const res = await fetcher(BANK_URL);
      return res.ok ? adaptBank(await res.json()) : {};
    } catch {
      return {};
    }
  })();
  return cache;
}

export function adaptBank(data) {
  const out = {};
  for (const [lesson, { problems }] of Object.entries(data)) out[lesson] = problems.map((p, i) => adapt(lesson, p, i)).filter(Boolean);
  return out;
}

function adapt(lesson, p, i) {
  const base = { lesson, gen: "story", level: 2, story: i, title: raw(p.title, p.titleEs), prompt: raw(p.q, p.qEs), help: raw(p.h[0], p.hEs?.[0]), why: raw(p.x, p.xEs), fallback: "story", notes: { story: raw(p.h[1], p.hEs?.[1]) }, verify: [] };
  if (p.kind === "num") {
    const answer = parseRational(p.a);
    if (!answer) return null;
    const wrong = (p.fw ?? []).map((w, k) => ({ v: parseRational(w.v), code: `story${k}`, note: raw(w.f, w.fEs) })).filter((w) => w.v);
    for (const w of wrong) base.notes[w.code] = w.note;
    return { ...base, type: "number", answer, unit: p.unit ? raw(p.unit, p.unitEs) : null, traps: wrong.map(({ v, code }) => ({ v, code })), verify: p.calc ? [{ a: p.calc, op: "==", b: p.a, truth: true }] : [] };
  }
  if (p.kind === "mc") {
    const options = p.c.map((c, k) => {
      if (k !== p.ai) base.notes[`story${k}`] = raw(p.f[k], p.fEs?.[k]);
      return { id: "abcde"[k], text: raw(c, p.cEs?.[k]), code: k === p.ai ? null : `story${k}` };
    });
    return { ...base, type: "choice", options, answer: "abcde"[p.ai] };
  }
  return null;
}
