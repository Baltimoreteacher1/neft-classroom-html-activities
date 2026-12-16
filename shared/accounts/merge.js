// Joins two copies of one saved item. Pure. The copy on the computer in use wins where both say something different;
// everything only the other copy has is added. The server keeps the copy that was replaced.
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function mergeValues(local, remote) {
  if (isObject(local) && isObject(remote)) {
    const out = { ...remote, ...local };
    for (const key of Object.keys(local))
      if (Object.hasOwn(remote, key)) out[key] = mergeValues(local[key], remote[key]);
    return out;
  }
  if (Array.isArray(local) && Array.isArray(remote)) {
    const seen = new Set(local.map((x) => JSON.stringify(x)));
    // Lists of finished ids or dated entries join. A list that only got longer stays in its own order.
    return [...local, ...remote.filter((x) => !seen.has(JSON.stringify(x)))];
  }
  return local;
}
export function mergeText(local, remote) {
  if (local === null || local === undefined) return remote;
  if (remote === null || remote === undefined || local === remote) return local;
  try {
    return JSON.stringify(mergeValues(JSON.parse(local), JSON.parse(remote)));
  } catch {
    return local;
  }
}
/** A short fingerprint, to see whether an item changed since it was last saved. Not for security. */
export function fingerprint(text) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}${text.length.toString(36)}`;
}
