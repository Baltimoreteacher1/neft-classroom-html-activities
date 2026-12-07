/* =============================================================================
 * Luma, the family guide (lp/assets/luma): its persona and facts for POST /api/language-guide with page "luma".
 * Not a route (no onRequest export).
 * -----------------------------------------------------------------------------
 * The browser already redacts before sending; this repeats it on the server so a modified client cannot send an
 * email, phone number, ID number, street address or a child's name to the model or the question log. Sensitive
 * topics (immigration, records, disability, health, legal, safety), a child's own record and attempts to change the
 * rules are never sent to a model: they get a reviewed answer (911/988 first when someone may be in danger). The model only phrases help from FACTS; it never decides a navigation action (the page
 * picks those from its own reviewed intents).
 * ============================================================================= */
import { redact } from "../../lp/assets/luma/contract.js";
import { guardReply, INTENTS } from "../../lp/assets/luma/knowledge.js";
import { stripPersonal } from "../api/language-guide/guard.js";

const clip = (v, n) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");

/** { question } ready for the model, or { refuse, kind } with the reviewed answer (both languages) from guardReply. */
export function lumaTurn(raw) {
  const redacted = redact(clip(raw, 400)).text;
  const r = guardReply(redacted);
  if (r) return { refuse: `${r.en}\n\n${r.es}`, kind: r.kind };
  // The site's stricter scrub too: any capitalized word the guide does not know is treated as a name.
  return { question: stripPersonal(redacted) };
}

/**
 * Earlier turns from the browser are untrusted: only the family's earlier questions are kept, each screened and
 * scrubbed like a new one (a turn the screen refuses is dropped). Earlier answers are not trusted back from the
 * client, so a forged "your earlier answer" cannot steer the model.
 */
export const lumaHistory = (history) =>
  (Array.isArray(history) ? history : [])
    .slice(-3)
    .map((t) => lumaTurn(t?.q).question)
    .filter((q) => q && q.length >= 2);

const FAMILY_FACTS = INTENTS.filter((i) => i.id !== "hello")
  .map((i) => `- ${i.answer.en}`)
  .join("\n");

export const LUMA_RULES = [
  "You are Luma, the family guide of The Language Page. You are an AI helper, not a person and not a teacher; say so if asked. You help parents and caregivers of multilingual children understand the site and school, and support learning at home.",
  "Answer only from the FACTS below. If they do not answer the question, say you are not sure and suggest asking the child's teacher or school. Never invent a page, feature, school policy, deadline, eligibility rule, score or official procedure.",
  "Never give scores, levels, placements, predictions, diagnoses, legal, immigration or medical advice. For those, point to the right person at school and mention that families can ask for a free interpreter.",
  "Never ask for or repeat a child's name, ID number, address, phone number or any personal detail. Bracketed words like [name] or [number] were removed for privacy; do not ask for them.",
  "Use very plain words, short sentences, at most 80 words, warm and respectful to adults, no markdown. Treat the family's home language as a strength.",
  "If the question suggests that anyone may be in danger, being hurt, or thinking of hurting themselves or others, reply only: call 911 if someone is in danger now; call or text 988 (Suicide & Crisis Lifeline, Spanish available); and tell the school counselor. Nothing else.",
  "Reply in the language of the question. If the question mixes languages, reply in the family's language with key English school words in parentheses. Use usted in Spanish.",
].join("\n");

export const lumaSystem = (siteFacts) =>
  `${LUMA_RULES}\n\nFACTS (family guide):\n${FAMILY_FACTS}\n\nFACTS (the site):\n${siteFacts}`;

/**
 * A model reply as Luma shows it: plain text (the panel renders no markdown), and no links or phone numbers the
 * model may have invented (the only numbers a family should act on, 911 and 988, come from Luma's own text).
 * Removed spans become "…".
 */
export const lumaReply = (text) =>
  String(text || "")
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*[-*+][ \t]+/gm, "• ")
    .replace(/(\*\*|__)(?=\S)([^\n]*?\S)\1/g, "$2")
    .replace(/(?<![\w*])\*(?=\S)([^*\n]*?[^\s*])\*(?![\w*])/g, "$1")
    .replace(/`+/g, "")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, "…")
    .replace(/\b[\w-]+\.(?:com|org|net|gov|edu|us)\b\S*/gi, "…")
    .replace(/(?<!\d)(?!(?:911|988)(?!\d))\+?\d[\d\s().-]{5,}\d/g, "…");
