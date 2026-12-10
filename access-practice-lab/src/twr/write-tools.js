// TWR write-step helpers: the word bank, the writing mirror and the first-try streak. Pure functions, no DOM, so the
// player and tools/twr-write-tools.test.mjs use the same code. Words come only from the set's own checklist rules.
import { itemKey } from "./items.js";

const MAX_WORDS = 8;

/** Single words and short phrases from the checklist's `any` rules, unique, in rule order (at most 3 per rule). */
export function wordBank(write) {
  if (!write || write.say) return [];
  const out = [];
  const seen = new Set();
  for (const rule of write.checks || []) {
    for (const w of (rule.any || []).slice(0, 3)) {
      const word = String(w || "").trim();
      const key = word.toLowerCase();
      if (!word || seen.has(key) || word.split(/\s+/).length > 3) continue;
      seen.add(key);
      out.push(word);
    }
  }
  return out.slice(0, MAX_WORDS);
}

/** The learner's text split into parts, with checklist words (single tokens or phrases) marked `hit`. */
export function mirrorParts(write, text) {
  const t = String(text || "");
  if (!t.trim()) return [];
  const targets = (write?.checks || [])
    .flatMap((r) => r.any || [])
    .map((w) => String(w).trim().toLowerCase())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  if (!targets.length) return [{ text: t, hit: false }];
  const low = t.toLowerCase();
  const isWordChar = (c) => /[a-z0-9']/i.test(c || "");
  const parts = [];
  let plain = "";
  let i = 0;
  while (i < t.length) {
    const hit = targets.find(
      (w) => low.startsWith(w, i) && !isWordChar(t[i - 1]) && !isWordChar(t[i + w.length]),
    );
    if (hit) {
      if (plain) parts.push({ text: plain, hit: false });
      plain = "";
      parts.push({ text: t.slice(i, i + hit.length), hit: true });
      i += hit.length;
    } else {
      plain += t[i];
      i += 1;
    }
  }
  if (plain) parts.push({ text: plain, hit: false });
  return parts;
}

/** How many questions in a row, ending at question `n`, were right on the first try. */
export function firstTryStreak(st, n) {
  let k = 0;
  for (let i = n; i >= 0; i--) {
    const key = itemKey(i);
    if (st?.checked?.[key]?.ok && !st?.tries?.[key]) k += 1;
    else break;
  }
  return k;
}
