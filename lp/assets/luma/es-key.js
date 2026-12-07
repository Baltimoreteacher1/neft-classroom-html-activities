// The identity of one piece of reviewed wording: a short hash of the English and the Spanish together, so editing
// either one drops the approval. FNV-1a, because the browser needs it synchronously and nothing here is a secret.
export function esTextKey(en, es) {
  let h = 0x811c9dc5;
  for (const ch of `${en || ""}\u0000${es || ""}`) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
