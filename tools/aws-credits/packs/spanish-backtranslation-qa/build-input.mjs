/**
 * Pack: spanish-backtranslation-qa. Two stages, one command.
 *
 *   stage 1  BLIND back-translation: the model sees only the Spanish and writes it back in English,
 *            translating what it says (not what it was meant to say). Spanish-only prompts, so it
 *            cannot copy the English.
 *   stage 2  JUDGE: sees the English, the Spanish and the blind back-translation, scores meaning drift
 *            0-5, and flags register, terminology and untranslated English.
 *
 * Pairs come from collect-pairs.mjs (public JSON only). Both stages batch 10 pairs per record.
 * Stage 2 can use another model: --opt judge=sonnet-4-6.
 */
import { extractJson } from "../lib/json-reply.mjs";
import { collectPairs } from "./collect-pairs.mjs";
import { loadGlossaryTerms, localFlags, requiredTerms } from "./local-flags.mjs";

export const PACK = {
  name: "spanish-backtranslation-qa",
  workload: "W9",
  model: "haiku-4-5",
  summary:
    "Blind back-translate every EN/ES pair, score meaning drift, flag register/terminology/English; ranked worklist",
};

export const BATCH = 10;
const AUDIENCE_TEXT = {
  adult: "adult family member (Spanish must use ustedes, never usted/tu/vos)",
  student: "student (Spanish must use tu, informal; never usted/ustedes)",
  any: "any reader",
};

export const SYSTEM_BT = `You translate Spanish into English for a quality check. You have not seen the original English. Translate each Spanish string literally and faithfully, exactly as written: if it is wrong, awkward or unclear, translate that, do not fix it. Keep numbers, symbols and math terms as written. Reply with ONLY a JSON array: [{"n":1,"en":"..."},...] with one item per input line, same order.`;

export const SYSTEM_JUDGE = `You check Spanish translations of US grade 3-8 math and language-learning text for families and students. For each item you get the original English (EN), the Spanish (ES), and a blind back-translation of the Spanish into English (BT) made without seeing EN.
Compare BT with EN. drift: 0 same meaning, 1 minor nuance, 2 noticeable shift, 3 a number, operation, fact or math term changed, 4 contradicts the English, 5 unrelated or garbled.
Also report: reg = "ok" or the problem ("usted", "vos", "vosotros", "mixed", "wrong_audience") judged against the audience given; term = Spanish math terms that are not the required term (list required terms given); eng = English words left untranslated in the Spanish (quoted target words in language-practice text are allowed).
Reply with ONLY a JSON array, one item per input item: [{"n":1,"drift":0,"why":"<=15 words naming what changed, or empty","reg":"ok","term":[],"eng":[]}]`;

const lines = (arr) => arr.map((x, i) => `${i + 1}\t${x}`).join("\n");

export async function buildRequests({ root, limit, options = {}, log = () => {} }) {
  const all = collectPairs(root);
  const { stats } = all;
  // --opt kinds=family-sidecar,family-data,lab-strings runs the families' pages first (about a fifth of the cost).
  const kinds = options.kinds ? new Set(options.kinds.split(",")) : null;
  const pairs = kinds ? all.pairs.filter((p) => kinds.has(p.kind)) : all.pairs;
  log(
    `spanish-backtranslation-qa: ${pairs.length} distinct EN/ES pairs from ${stats.files} files (${stats.tooShort} short labels skipped)`,
  );
  const picked = limit ? pairs.slice(0, limit * BATCH) : pairs;
  const requests = [];
  for (let i = 0; i < picked.length; i += BATCH) {
    const chunk = picked.slice(i, i + BATCH);
    const chars = chunk.reduce((s, p) => s + p.es.length, 0);
    requests.push({
      id: `bt-${String(i / BATCH).padStart(6, "0")}`,
      system: SYSTEM_BT,
      user: lines(chunk.map((p) => p.es)),
      maxTokens: Math.min(4000, Math.ceil((chars / 3) * 1.6) + 200),
      expectedOutputTokens: Math.ceil(chars / 3.2) + chunk.length * 12,
      temperature: 0,
      meta: { pairs: chunk },
    });
  }
  return requests;
}

const asArray = (t) => {
  const j = extractJson(t);
  return Array.isArray(j) ? j : [];
};

/** Item k (0-based) of a stage-1 reply, or null. */
function backTranslations(res) {
  const m = new Map();
  for (const x of res?.text ? asArray(res.text) : [])
    if (x && Number.isInteger(x.n) && typeof x.en === "string") m.set(x.n, x.en);
  return (k) => m.get(k + 1) ?? null;
}

/** Stage 2 requests. results === null builds estimate-only requests with the English as a stand-in BT. */
export async function buildStage2({ root, requests, results, options = {} }) {
  const glossary = loadGlossaryTerms(root);
  const byId = new Map((results || []).map((r) => [r.id, r]));
  const out = [];
  for (const req of requests) {
    const getBt = results ? backTranslations(byId.get(req.id)) : null;
    const items = req.meta.pairs.map((p, k) => ({
      p,
      bt: getBt ? getBt(k) : p.en,
      terms: requiredTerms(p.en, glossary),
    }));
    const body = items
      .map(({ p, bt: b, terms }, k) =>
        [
          `#${k + 1} audience: ${AUDIENCE_TEXT[p.audience] || AUDIENCE_TEXT.any}`,
          `EN: ${p.en}`,
          `ES: ${p.es}`,
          `BT: ${b ?? "(back-translation unavailable)"}`,
          terms.length ? `REQUIRED TERMS: ${terms.map((t) => `${t.en} = ${t.es}`).join("; ")}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      )
      .join("\n\n");
    out.push({
      id: req.id.replace(/^bt-/, "judge-"),
      system: SYSTEM_JUDGE,
      user: body,
      maxTokens: Math.min(4000, items.length * 90 + 200),
      expectedOutputTokens: items.length * 42,
      temperature: 0,
      meta: { pairs: items.map(({ p, bt: b }) => ({ ...p, bt: results ? b : null })) },
    });
  }
  return { requests: out, model: options.judge || PACK.model };
}
