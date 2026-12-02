// simplify(text, targetLevel): adapt a text toward a lower language demand using AUTHORED rewrite rules only
// (content/level-rules.json `simplify`). No model, no guessing: a rule either matches or it does not. Numbers,
// operators, units and Grade 6 math terms are masked before any rule runs and restored after, so a rewrite can
// never alter them; the result is re-checked and discarded if the protected tokens differ in any way.
import { sentences } from "../lang/text.js";
import { protectedSpans } from "./analyze.js";
import { assertLevel, LEVEL_BOUNDS, levelFit } from "./fit.js";
import { RULES } from "./rules.generated.js";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const OPEN = "⟦";
const CLOSE = "⟧";
const SLOT = new RegExp(`${OPEN}(\\d+)${CLOSE}`, "g");
const PHRASES = [...RULES.simplify.phrases]
  .sort((a, b) => b.from.length - a.from.length)
  .map((r) => ({
    ...r,
    re: new RegExp(`(?<![\\p{L}\\p{N}'’-])${esc(r.from).replace(/ /g, "\\s+")}(?![\\p{L}\\p{N}'’-])(,)?`, "giu"),
  }));
const SPLITS = RULES.simplify.splits;
const MIN_WORDS = RULES.simplify.minSplitWords;

const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const matchCase = (found, to) => (/^\p{Lu}/u.test(found) ? to[0].toUpperCase() + to.slice(1) : to);
const upFirst = (s) => s.replace(/^(\s*)(\p{Ll})/u, (_, sp, c) => sp + c.toUpperCase());

function maskText(text) {
  const spans = protectedSpans(text, { terms: true });
  let out = "";
  let at = 0;
  spans.forEach((p, i) => {
    out += `${text.slice(at, p.start)}${OPEN}${i}${CLOSE}`;
    at = p.end;
  });
  return { masked: out + text.slice(at), spans };
}
const unmask = (s, spans) => s.replace(SLOT, (_, i) => spans[Number(i)].text);
const signature = (text) =>
  protectedSpans(text, { terms: true })
    .map((p) => p.text.toLowerCase().replace(/\s+/g, " "))
    .sort();

function applyPhrases(masked, level, changes) {
  let text = masked;
  for (const rule of PHRASES) {
    if (level > rule.maxLevel) continue;
    text = text.replace(rule.re, (found, comma, offset, whole) => {
      const opens = offset === 0 || /[.!?]\s*$/.test(whole.slice(0, offset));
      const to = matchCase(found, rule.to);
      const dropped = Boolean(comma) && rule.dropComma && opens;
      changes.push({ rule: rule.id, kind: "word", from: dropped ? found : found.replace(/,$/, ""), to, at: offset });
      return comma && !dropped ? `${to},` : to;
    });
  }
  return text;
}

/** Split one over-long sentence at authored break points until it fits or no safe break is left. */
function splitSentence(sentence, limit, level, changes) {
  if (words(sentence) <= limit || /\?\s*$/.test(sentence)) return sentence;
  for (const rule of SPLITS) {
    if (level > rule.maxLevel) continue;
    let from = 0;
    for (;;) {
      const i = sentence.indexOf(rule.pattern, from);
      if (i < 0) break;
      const left = sentence.slice(0, i).trim();
      const right = sentence.slice(i + rule.pattern.length).trim();
      const lastItem = left.split(",").pop();
      const listLike = rule.id !== "split-semicolon" && words(lastItem) < MIN_WORDS;
      if (words(left) < MIN_WORDS || words(right) < MIN_WORDS || listLike) {
        from = i + rule.pattern.length;
        continue;
      }
      const head = left.replace(/[,;:]$/, "");
      const tail = upFirst(rule.keep ? `${rule.keep}${right}` : right);
      changes.push({ rule: rule.id, kind: "split", from: rule.pattern.trim(), to: ".", at: i });
      const first = splitSentence(`${head}.`, limit, level, changes);
      return `${first} ${splitSentence(tail, limit, level, changes)}`;
    }
  }
  return sentence;
}

function applySplits(masked, level, changes) {
  const limit = LEVEL_BOUNDS[level].maxSentenceWords;
  const sents = sentences(masked);
  if (!sents.length) return masked;
  let out = masked.slice(0, sents[0].start);
  sents.forEach((s, i) => {
    out += splitSentence(s.text, limit, level, changes);
    out += i + 1 < sents.length ? masked.slice(s.end, sents[i + 1].start) : masked.slice(s.end);
  });
  return out;
}

/**
 * simplify(text, targetLevel, { math: false }) -> { text, changes, fit, blocked }
 * `changes`: [{ rule, kind: 'word'|'split', from, to, at }]. `fit` is levelFit() of the result, so a caller sees
 * what is still above the target (the engine does not replace subject words it has no authored rule for).
 */
export function simplify(text, targetLevel, { math = false } = {}) {
  assertLevel(targetLevel);
  const source = String(text ?? "");
  const { masked, spans } = maskText(source);
  const changes = [];
  let next = applyPhrases(masked, targetLevel, changes);
  next = applySplits(next, targetLevel, changes);
  const result = unmask(next, spans);
  // Safety net: a rewrite that changed any number, operator, unit or math term is thrown away whole.
  if (JSON.stringify(signature(result)) !== JSON.stringify(signature(source)))
    return { text: source, changes: [], fit: levelFit(source, targetLevel, { math }), blocked: true };
  return { text: result, changes, fit: levelFit(result, targetLevel, { math }), blocked: false };
}
