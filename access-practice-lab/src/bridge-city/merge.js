// The saved shape of Bridge City and how two copies of it join. Small on purpose: src/store.js loads it on every page.
export const CITY_KEY = "accessPracticeLab:v1:bridgeCity";
export const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const clean = (raw) => ({
  v: 1,
  bands: isObject(raw?.bands) ? raw.bands : {},
  words: isObject(raw?.words) ? raw.words : {},
  shown: Array.isArray(raw?.shown) ? raw.shown : [],
  home: typeof raw?.home === "string" ? raw.home : "",
  sound: raw?.sound === true,
  pin: isObject(raw?.pin) ? raw.pin : {},
  extra: isObject(raw?.extra) ? raw.extra : {},
});

/** Joins a backup with this device: finished episodes and words from both, this device first. Same backup twice changes nothing. */
export function mergeCity(local, incoming) {
  const a = clean(local);
  const b = clean(incoming);
  const out = { ...a, bands: { ...a.bands }, words: { ...b.words, ...a.words }, shown: [...new Set([...a.shown, ...b.shown])], home: a.home || b.home, pin: { ...b.pin, ...a.pin }, extra: { ...b.extra, ...a.extra } };
  for (const [band, theirs] of Object.entries(b.bands)) {
    const mine = a.bands[band];
    if (!isObject(theirs)) continue;
    const starts = [mine?.start, theirs.start].filter(Boolean).sort();
    out.bands[band] = { ...theirs, ...mine, start: starts[0] || "", done: { ...(isObject(theirs.done) ? theirs.done : {}), ...(mine?.done || {}) } };
  }
  for (const k of Object.keys(out.words)) {
    const x = a.words[k] || b.words[k];
    const y = b.words[k] || x;
    if (!isObject(x) || !isObject(y)) {
      delete out.words[k];
      continue;
    }
    const recall = [...new Map([...(y.recall || []), ...(x.recall || [])].map((r) => [r.t, r])).values()].sort((p, q) => String(p.t).localeCompare(String(q.t)));
    out.words[k] = { ...x, used: [...new Set([...(x.used || []), ...(y.used || [])])].sort(), recall };
  }
  return out;
}
export const validCity = (v) => isObject(v) && v.v === 1 && isObject(v.bands) && isObject(v.words);
