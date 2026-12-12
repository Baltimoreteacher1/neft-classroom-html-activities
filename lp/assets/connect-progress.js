// Connected work stays out of the public activity's localStorage and service-worker cache.
const API = "/api/connect/progress";
const DB_NAME = "tlp-connect-work";
const STORE = "drafts";
const TAB = "tlp-connect-work-tab";
const SIGNOUT_PENDING = "lp-connect-signout-pending";
const MAX_QUEUE_AGE = 30 * 24 * 60 * 60 * 1000;
const MAX_RETRY = 30_000;

const delayFor = (attempt) => Math.min(1000 * 2 ** attempt, MAX_RETRY);
const encode = new TextEncoder();
const decode = new TextDecoder();
const bytes = (value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function openDrafts() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(STORE, { keyPath: "id" });
      store.createIndex("expiresAt", "expiresAt");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = request.onblocked = () => reject(request.error);
  });
}

async function transact(mode, fn) {
  const db = await openDrafts();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function forgetDeviceDrafts() {
  try {
    sessionStorage.removeItem(TAB);
  } catch {
    // Shared device storage can be disabled.
  }
  await transact("readwrite", (store) => store.clear()).catch(() => {});
}

function removeExpired() {
  return transact("readwrite", (store) => {
    const cursor = store.index("expiresAt").openCursor(IDBKeyRange.upperBound(Date.now()));
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      row.delete();
      row.continue();
    };
  }).catch(() => {});
}

function tabId() {
  const fresh = crypto.randomUUID();
  try {
    const existing = sessionStorage.getItem(TAB);
    if (existing) return existing;
    sessionStorage.setItem(TAB, fresh);
  } catch {
    // Storage can be restricted in school browsers and embedded webviews.
  }
  return fresh;
}

function signoutPending() {
  try {
    return Boolean(localStorage.getItem(SIGNOUT_PENDING));
  } catch {
    return false;
  }
}

export function watchConnectSession(clear) {
  const channels = [];
  if (typeof BroadcastChannel === "function") {
    for (const name of ["tlp-connect-session", "lp-connect-session"]) {
      const channel = new BroadcastChannel(name);
      channel.onmessage = ({ data }) => {
        if (data === "clear" || data?.type === "signed-out") clear();
      };
      channels.push(channel);
    }
  }
  function storage({ key, newValue }) {
    if ((key === "lp-connect-session-clear" || key === SIGNOUT_PENDING) && newValue) clear();
  }
  addEventListener("storage", storage);
  return () => {
    removeEventListener("storage", storage);
    for (const channel of channels) channel.close();
  };
}

async function fetchProgress(query, options = {}) {
  const response = await fetch(`${API}${query}`, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
  });
  return { response, data: await response.json().catch(() => ({})) };
}

/**
 * Open one authorized learner/activity scope. adapter implements activityId, schemaVersion,
 * serializeState(), restoreState(state), optional migrateState(state, oldVersion), and optional blank restore via null.
 * The adapter owns guest persistence. startConnectedProgress never reads public activity records.
 */
export async function startConnectedProgress(scope, adapter, { onStatus, onAccessLost, signal }) {
  if (signoutPending()) throw new Error("access");
  const query = new URLSearchParams({ activityId: adapter.activityId, classroomId: scope.classroomId });
  if (scope.learnerId) query.set("learnerId", scope.learnerId);
  const { response, data } = await fetchProgress(`?${query}`, { signal });
  if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? "access" : "unavailable");
  const identity = { activityId: data.activityId, classroomId: data.classroomId, learnerId: data.learnerId };
  const queueName = `${data.queueId}:${tabId()}`;
  let key = await crypto.subtle.importKey("raw", bytes(data.queueKey), "AES-GCM", false, ["encrypt", "decrypt"]);
  delete data.queueKey;
  const aad = encode.encode(queueName);
  let storageWorks = true;
  let revision = data.snapshot?.revision ?? 0;
  let pending;
  let lastState;
  let inflight;
  let conflict;
  let timer;
  let retries = 0;
  let sending = false;
  let stopped = false;
  let persistTail = Promise.resolve();

  const status = (name) => { if (!stopped) onStatus(name); };
  const localStatus = () => navigator.onLine ? "saving" : storageWorks ? "offline" : "memory";
  const schedule = (ms) => {
    clearTimeout(timer);
    if (!stopped && !conflict) timer = setTimeout(() => { void flush(); }, ms);
  };
  const restore = async (value) => {
    if (!value || value.schemaVersion === adapter.schemaVersion) return adapter.restoreState(value?.state ?? null);
    if (!adapter.migrateState) throw new Error("unsupported-version");
    const state = await adapter.migrateState(value.state, value.schemaVersion);
    if (!state) throw new Error("unsupported-version");
    return adapter.restoreState(state);
  };

  async function retrieve() {
    try {
      const row = await transact("readonly", (store) => store.get(queueName));
      if (!row || row.expiresAt <= Date.now()) return null;
      const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: row.iv, additionalData: aad }, key, row.cipher);
      return JSON.parse(decode.decode(clear));
    } catch {
      storageWorks = false;
      return null;
    }
  }

  function persist() {
    const encryptionKey = key;
    if (!encryptionKey) return Promise.resolve();
    const value = pending || inflight || conflict ? JSON.stringify({ pending, inflight, conflict, revision }) : null;
    persistTail = persistTail.then(async () => {
      if (!value) {
        await transact("readwrite", (store) => store.delete(queueName));
        return;
      }
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: aad }, encryptionKey, encode.encode(value),
      );
      await transact("readwrite", (store) =>
        store.put({ id: queueName, expiresAt: Date.now() + MAX_QUEUE_AGE, iv, cipher }));
      storageWorks = true;
    }).catch(() => { storageWorks = false; });
    return persistTail;
  }

  function stop({ discard = false } = {}) {
    stopped = true;
    key = null;
    pending = inflight = conflict = lastState = null;
    clearTimeout(timer);
    removeEventListener("online", wake);
    removeEventListener("offline", updateOffline);
    if (discard) persistTail = persistTail.then(() =>
      transact("readwrite", (store) => store.delete(queueName))).catch(() => {});
  }

  function wake() {
    retries = 0;
    schedule(0);
  }

  function updateOffline() {
    if (!conflict && (pending || inflight)) status(localStatus());
  }

  async function flush({ departing = false } = {}) {
    clearTimeout(timer);
    if (stopped || sending || conflict || (!pending && !inflight)) return;
    if (!navigator.onLine) {
      await persistTail;
      return status(localStatus());
    }
    sending = true;
    if (!inflight) {
      inflight = { ...pending, baseRevision: revision };
      pending = null;
    }
    status("saving");
    const durable = persist();
    if (!departing) await durable;
    try {
      if (stopped) return;
      const { response: saved, data: result } = await fetchProgress("", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...identity, ...inflight }),
        keepalive: true,
      });
      if (stopped) return;
      if (saved.status === 401 || saved.status === 403 || saved.status === 404) {
        stop({ discard: true });
        onAccessLost();
        return;
      }
      if (saved.status === 409 && result.error === "revision-conflict") {
        conflict = { latest: result.snapshot, local: pending || inflight };
        pending = inflight = null;
        await persist();
        status("conflict");
      } else if (saved.ok && Number.isSafeInteger(result.acknowledgedRevision)) {
        inflight = null;
        revision = result.acknowledgedRevision;
        if (result.snapshot?.revision > revision) {
          if (pending) {
            conflict = { latest: result.snapshot, local: pending };
            pending = null;
            status("conflict");
          } else {
            revision = result.snapshot.revision;
            await restore(result.snapshot);
          }
        }
        retries = 0;
        await persist();
        if (pending) schedule(0);
        else if (!conflict) status("saved");
      } else if (saved.status >= 500 || saved.status === 429) {
        throw new Error("temporary");
      } else {
        status("error");
      }
    } catch {
      if (stopped) return;
      status(navigator.onLine ? "error" : localStatus());
      schedule(delayFor(retries++));
    } finally {
      sending = false;
    }
  }

  function capture() {
    if (stopped) return;
    const state = adapter.serializeState();
    if (!state) return;
    const serial = JSON.stringify(state);
    if (serial === lastState) return;
    lastState = serial;
    const upload = { state, schemaVersion: adapter.schemaVersion, mutationId: crypto.randomUUID() };
    if (conflict) conflict = { latest: conflict.latest, local: upload };
    else pending = upload;
    void persist().then(() => {
      if (conflict) status("conflict");
      else if (!navigator.onLine) status(localStatus());
    });
    if (!conflict) {
      status(localStatus());
      schedule(450);
    }
  }

  async function resolveConflict(choice) {
    if (!conflict || stopped) return;
    const current = conflict;
    if (choice === "online") {
      await restore(current.latest);
      lastState = JSON.stringify(adapter.serializeState());
    } else if (choice === "device") {
      pending = { ...current.local, mutationId: crypto.randomUUID() };
    } else {
      return;
    }
    revision = current.latest?.revision ?? 0;
    conflict = null;
    await persist();
    if (pending) wake();
    else status("saved");
  }

  const queued = await retrieve();
  if (signal?.aborted || signoutPending()) {
    stop();
    throw new Error("access");
  }
  if (queued) {
    revision = queued.revision;
    pending = queued.pending;
    inflight = queued.inflight;
    conflict = queued.conflict;
    const local = conflict?.local || pending || inflight;
    if (local) await restore(local);
    else await restore(data.snapshot);
  } else {
    await restore(data.snapshot);
  }
  lastState = JSON.stringify(adapter.serializeState());
  addEventListener("online", wake);
  addEventListener("offline", updateOffline);
  void removeExpired();
  const recovered = Boolean(queued?.pending || queued?.inflight || queued?.conflict);
  if (conflict) status("conflict");
  else if (recovered) wake();
  else status(data.snapshot ? "saved" : "ready");

  return {
    capture, flush, resolveConflict, stop, identity,
    hasWork: Boolean(data.snapshot || recovered),
    teacherVoiceAvailable: data.teacherVoiceAvailable === true,
  };
}
