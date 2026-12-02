const API_BASE = "/api";
// Score events go to the dedicated /api/scores Pages Function
// (functions/api/scores/[[path]].js) which persists each step + its
// misconceptionTag. Returns 503 until the D1 binding is enabled; the queue
// below handles that transparently. The endpoint answers 403 (foreign origin),
// 400 (bad shape), 413 (too large) and 429 (rate limited): the first three are
// dropped, 429 is retried a few times (see retryable below).
const SCORES_URL = `${API_BASE}/scores`;
// Lightweight per-game progress mirror. localStorage (below) is the source of
// truth for resume; the network write is best-effort and degrades gracefully.
const PROGRESS_URL = `${API_BASE}/scores/progress`;
const QUEUE_KEY = "e3d:syncQueue";
const PROGRESS_PREFIX = "e3d:progress:";

function readQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
  } catch {
    return [];
  }
}
function writeQueue(q) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  } catch {
    /* storage full / unavailable */
  }
}
const MAX_QUEUE = 200;
const MAX_TRIES = 6;
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Whether a failed POST is worth keeping. A 4xx other than 408/429 means the server refused this
 * payload (403 origin, 400 shape, 413 size), so sending it again can never succeed: drop it.
 * 408, 429, 5xx and network errors are transient and stay queued, bounded by MAX_TRIES and MAX_AGE_MS.
 */
function retryable(status) {
  return !(status >= 400 && status < 500 && status !== 408 && status !== 429);
}

function enqueue(entry) {
  const q = readQueue();
  q.push({ tries: 0, ...entry, queuedAt: entry.queuedAt || Date.now() });
  writeQueue(q.slice(-MAX_QUEUE));
}

function statusError(label, res) {
  const err = new Error(`${label} POST ${res.status}`);
  err.status = res.status;
  return err;
}

function post(url, payload) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  });
}

/** Fire-and-forget score report. Never throws, never blocks gameplay. */
export function reportScore(payload) {
  const body = { ...payload, ts: payload.ts || Date.now() };
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    enqueue({ url: SCORES_URL, payload: body });
    return Promise.resolve({ queued: true });
  }
  return post(SCORES_URL, body)
    .then((res) => {
      if (!res.ok) throw statusError("score", res);
      return { sent: true };
    })
    .catch((err) => {
      if (err.status && !retryable(err.status)) return { dropped: true, status: err.status };
      enqueue({ url: SCORES_URL, payload: body });
      return { queued: true };
    });
}

/** Save progress for a game/student. Mirrors to localStorage immediately. */
export function saveProgress(payload) {
  const body = { ...payload, ts: payload.ts || Date.now() };
  const key = PROGRESS_PREFIX + (body.gameId || "default");
  try {
    localStorage.setItem(key, JSON.stringify(body));
  } catch {
    /* ignore */
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    enqueue({ url: PROGRESS_URL, payload: body });
    return Promise.resolve({ queued: true });
  }
  return post(PROGRESS_URL, body)
    .then((res) => {
      if (!res.ok) throw statusError("progress", res);
      return { sent: true };
    })
    .catch((err) => {
      if (err.status && !retryable(err.status)) return { dropped: true, status: err.status };
      enqueue({ url: PROGRESS_URL, payload: body });
      return { queued: true };
    });
}

/** Load progress: tries network, falls back to localStorage. Always resolves. */
export function loadProgress(gameId = "default") {
  const key = PROGRESS_PREFIX + gameId;
  const local = (() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  })();

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return Promise.resolve(local);
  }
  return fetch(`${PROGRESS_URL}?gameId=${encodeURIComponent(gameId)}`)
    .then((res) => (res.ok ? res.json() : Promise.reject()))
    .then((remote) => remote || local)
    .catch(() => local);
}

/** Flush queued offline writes. Safe to call repeatedly. Permanent refusals and exhausted entries are dropped. */
export function flushQueue() {
  const q = readQueue();
  if (!q.length) return Promise.resolve({ flushed: 0 });
  const remaining = [];
  const keep = (entry) => {
    const tries = (entry.tries || 0) + 1;
    if (tries < MAX_TRIES && Date.now() - (entry.queuedAt || 0) < MAX_AGE_MS)
      remaining.push({ ...entry, tries });
  };
  return Promise.all(
    q.map((entry) =>
      post(entry.url, entry.payload)
        .then((res) => {
          if (!res.ok && retryable(res.status)) keep(entry);
        })
        .catch(() => keep(entry)),
    ),
  ).then(() => {
    writeQueue(remaining);
    return { flushed: q.length - remaining.length };
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    flushQueue();
  });
}
