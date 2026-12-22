// Device-local progress for the misconception investigations. Nothing is sent anywhere. Pure apart from the storage
// object it is handed, so tools/math-investigations-store.test.mjs runs every rule in Node.
export const KEY = 'ewl:math-investigations:v1';
export const VERSION = 1;

export const emptyState = () => ({ v: VERSION, resetAt: 0, items: {} });
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** status: 'ok' | 'empty' | 'corrupt' (unreadable, start fresh) | 'newer' (written by a later version, never overwrite). */
export function parse(raw) {
  if (raw === null || raw === undefined || raw === '') return { state: emptyState(), status: 'empty' };
  try {
    const data = JSON.parse(raw);
    if (!plain(data) || !Number.isInteger(data.v)) return { state: emptyState(), status: 'corrupt' };
    if (data.v > VERSION) return { state: emptyState(), status: 'newer' };
    const items = {};
    for (const [id, rec] of Object.entries(plain(data.items) ? data.items : {})) if (plain(rec)) items[id] = rec;
    return { state: { v: VERSION, resetAt: Number(data.resetAt) || 0, items }, status: 'ok' };
  } catch {
    return { state: emptyState(), status: 'corrupt' };
  }
}

/** Two tabs: the newer copy of each investigation wins, and anything older than a reset stays erased. */
export function merge(a, b) {
  const resetAt = Math.max(a.resetAt || 0, b.resetAt || 0);
  const items = {};
  for (const source of [a.items, b.items])
    for (const [id, rec] of Object.entries(source)) {
      if ((rec.updatedAt || 0) <= resetAt) continue;
      if (!items[id] || (rec.updatedAt || 0) >= (items[id].updatedAt || 0)) items[id] = rec;
    }
  return { v: VERSION, resetAt, items };
}

export function createStore(storage, now = () => Date.now()) {
  const read = () => {
    try {
      return parse(storage?.getItem(KEY));
    } catch {
      return { state: emptyState(), status: 'blocked' };
    }
  };
  const first = read();
  let state = first.state;
  let status = storage ? first.status : 'blocked';
  const write = () => {
    if (status === 'newer' || status === 'blocked') return false;
    try {
      storage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  };
  return {
    get status() {
      return status;
    },
    refresh() {
      const next = read();
      if (next.status === 'ok') state = merge(state, next.state);
      return state;
    },
    get: (id) => state.items[id] || {},
    all: () => state.items,
    put(id, patch) {
      this.refresh();
      state.items[id] = { ...state.items[id], ...patch, updatedAt: Math.max(now(), state.resetAt + 1) };
      return write();
    },
    reset() {
      state = { ...emptyState(), resetAt: now() };
      if (status === 'corrupt' || status === 'empty') status = 'ok';
      return write();
    },
  };
}

/** What one saved record says the student has done. */
export function summarize(rec = {}) {
  const done = (r) => Boolean(r?.result);
  const own = (r) => r?.result === 'independent';
  return {
    started: Boolean(rec.updatedAt),
    found: done(rec.find),
    repaired: done(rec.repair),
    explained: String(rec.explain || '').trim().length >= 15,
    transferred: done(rec.transfer),
    transferIndependent: own(rec.transfer),
    complete: done(rec.find) && done(rec.repair) && done(rec.transfer),
    supported: [rec.find, rec.repair, rec.transfer].filter((r) => r?.result === 'supported' || r?.result === 'revealed').length,
    updatedAt: rec.updatedAt || 0,
  };
}
