// Spanish extraction for the LP review registry. Pure and browser safe: data in, review items out.
// An item is { p, en, es }: `p` is a stable address inside the source (a JSON pointer, or the English key for
// the keyed Spanish maps), `en` the English the Spanish answers (may be "" where the source carries none).

const isStr = (v) => typeof v === "string";
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function leaves(value, path, out) {
  if (isStr(value)) out.set(path, value);
  else if (Array.isArray(value)) value.forEach((v, i) => leaves(v, `${path}/${i}`, out));
  else if (isObj(value)) for (const [k, v] of Object.entries(value)) leaves(v, `${path}/${k}`, out);
}

/**
 * Every Spanish string in a content tree. Two shapes carry Spanish in this repo: an object with an `es` key
 * (beside `en`, or alone for matching phrases), and a `<name>Es` string beside `<name>`. Nothing is skipped
 * silently: the generator and the gate both count `es` keys against the items found.
 */
export function collectPairs(root) {
  const items = [];
  const visit = (node, path) => {
    if (Array.isArray(node)) return node.forEach((v, i) => visit(v, `${path}/${i}`));
    if (!isObj(node)) return;
    if ("es" in node && node.es !== null) {
      const es = new Map();
      leaves(node.es, "", es);
      const en = new Map();
      if ("en" in node) leaves(node.en, "", en);
      for (const [sub, text] of es) {
        if (text.trim()) items.push({ p: `${path}${sub}`, en: en.get(sub) ?? "", es: text });
      }
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === "es" || key === "en") continue;
      const base = /^(.+)Es$/.exec(key)?.[1];
      if (base && isStr(value) && value.trim()) {
        items.push({ p: `${path}/${key}`, en: isStr(node[base]) ? node[base] : "", es: value });
      } else visit(value, `${path}/${key}`);
    }
  };
  visit(root, "");
  return items;
}

/** How many `es` keys / `<name>Es` strings a tree holds, counted independently of collectPairs. */
export function countSpanishSlots(root) {
  let n = 0;
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!isObj(node)) return;
    for (const [k, v] of Object.entries(node)) {
      if (k === "es") {
        const m = new Map();
        leaves(v, "", m);
        for (const t of m.values()) if (t.trim()) n += 1;
      } else if (/^.+Es$/.test(k) && isStr(v) && v.trim()) n += 1;
      else if (k !== "en") walk(v);
    }
  };
  walk(root);
  return n;
}

/** 32-bit FNV-1a over UTF-16 code units: a sync, deterministic hash that works in Node and the browser. */
export function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Stable bucket (0..n-1) for a key: a string added later joins one bucket and leaves the others valid. */
export const bucketOf = (key, n) => fnv1a(key) % n;
