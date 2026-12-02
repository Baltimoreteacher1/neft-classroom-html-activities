/**
 * clip-index.js: which clips exist, answered without asking the server.
 *
 * A Bloom filter over the key of every rendered clip (tools/tts/build-clip-index.mjs writes
 * assets/tts/clip-index.json from tts-manifest.json). The player checks it before it touches the network, so
 * text that has no clip goes straight to the device voice and never produces a 404 in the console. A key is
 * already a uniform hash, so its own hex digits are the filter's hash functions. The filter can say "yes" for
 * a key with no clip (about 0.3%); that one costs a single 404, remembered for the page. It never says "no"
 * for a key that exists. Loaded only when a learner has chosen Recorded voice.
 */
export const INDEX_URL = "/assets/tts/clip-index.json";
export const INDEX_HASHES = 8;
export const INDEX_BITS_PER_KEY = 12;

const KEY = /^[0-9a-f]{32}$/;

function* positions(key, bits) {
  const a = Number.parseInt(key.slice(0, 8), 16);
  const b = (Number.parseInt(key.slice(8, 16), 16) | 1) >>> 0;
  for (let i = 0; i < INDEX_HASHES; i++) yield (a + i * b) % bits;
}

/** The filter bits for a list of keys. Used by the build tool; the browser only reads. */
export function buildBits(keys) {
  const list = [...new Set(keys)];
  const bits = Math.max(64, Math.ceil((list.length * INDEX_BITS_PER_KEY) / 8) * 8);
  const bytes = new Uint8Array(bits / 8);
  for (const key of list) {
    if (!KEY.test(key)) throw new Error(`clip-index: not a clip key: ${key}`);
    for (const p of positions(key, bits)) bytes[p >> 3] |= 1 << (p & 7);
  }
  return { bits, count: list.length, bytes };
}

/** A lookup function from the published document { v, k, bits, count, b64 }; null when it is not usable. */
export function indexFrom(doc) {
  if (!doc || doc.v !== 1 || doc.k !== INDEX_HASHES || typeof doc.b64 !== "string") return null;
  const raw = atob(doc.b64);
  if (!(doc.bits > 0) || raw.length * 8 !== doc.bits) return null;
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  return (key) => {
    if (!KEY.test(key)) return false;
    for (const p of positions(key, doc.bits)) if (!(bytes[p >> 3] & (1 << (p & 7)))) return false;
    return true;
  };
}

let loading = null;

/**
 * The lookup, loaded once per page. Resolves null when the index cannot be read (offline, blocked): the
 * player then treats every clip as missing and the device voice speaks, as it always did.
 */
export function loadIndex() {
  loading ??= fetch(INDEX_URL)
    .then((r) => (r.ok ? r.json() : null))
    .then(indexFrom)
    .catch(() => null)
    .then((has) => {
      if (!has) loading = null; // try again on the next request
      return has;
    });
  return loading;
}

/** Forget the loaded index (tests). */
export function resetIndex() {
  loading = null;
}
