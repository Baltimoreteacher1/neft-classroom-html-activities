// Pure rules for Tell it back (lp/assets/retell.js). No DOM, so node can test them (tools/lp/retell.test.mjs):
// counting words, finding the set's own words in a retell, cleaning a saved record, and deciding how much support
// to open with. Supports fade only after a completed, independent retell, and every level stays reachable.

export const SUPPORTS = ["full", "light", "none"];

export function wordCount(text = "") {
  const t = String(text).trim();
  return t ? t.split(/\s+/).filter(Boolean).length : 0;
}

const norm = (s) =>
  ` ${String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9'áéíóúñü ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

/** The set's own terms the student used, in the word list's order. A plural or -ed/-ing form counts. */
export function usedTerms(text = "", terms = []) {
  const hay = norm(text);
  const out = [];
  for (const term of terms) {
    const t = norm(term).trim();
    if (!t) continue;
    if (hay.includes(` ${t} `)) {
      out.push(term);
      continue;
    }
    const stem = t.replace(/(ing|ed|es|s|e)$/, "");
    if (stem.length < 4) continue;
    const safe = stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(` ${safe}[a-z]{0,4} `).test(hay)) out.push(term);
  }
  return out;
}

/** How much support the next retell opens with. A completed retell that used 2+ words in 25+ words earns light
 *  frames. Nothing else changes the level, and the student can always pick another level. */
export function supportFor(record) {
  if (!record?.doneAt) return "full";
  if (Number(record.words) >= 25 && Array.isArray(record.used) && record.used.length >= 2) return "light";
  return "full";
}

const clip = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");

/** A saved record, made safe. A wrong version, a tampered field or an unknown word becomes a safe default. */
export function cleanRecord(raw, terms = []) {
  if (!raw || typeof raw !== "object" || raw.v !== 1) return null;
  const known = new Set(terms);
  const draft = clip(raw.draft, 4000);
  const words = Math.min(4000, Math.max(0, Number(raw.words) || wordCount(draft)));
  const used = (Array.isArray(raw.used) ? raw.used : []).filter((t) => known.has(t));
  const list = Array.isArray(raw.checklist) ? raw.checklist : [];
  const checklist = [0, 1, 2].map((i) => Boolean(list[i]));
  const support = SUPPORTS.includes(raw.support) ? raw.support : "full";
  const supportChosen = Boolean(raw.supportChosen);
  const doneAt = Number.isFinite(raw.doneAt) && raw.doneAt > 0 ? raw.doneAt : null;
  return { v: 1, draft, words, used, checklist, support, supportChosen, doneAt };
}
