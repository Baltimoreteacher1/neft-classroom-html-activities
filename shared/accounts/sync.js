// Keeps this browser's saved work and the account the same. It watches what the activities already save, so a new
// activity needs no account code: it saves under an allowed key (work-keys.js) and it is synced.
//
// status: "saving" | "saved" (the server confirmed) | "device" (kept here, not sent yet) | "reconnecting" | "full"
import { api, patchMark, readMark } from "./device.js";
import { fingerprint, mergeText } from "./merge.js";
import { isWorkKey } from "./work-keys.js";

const SCAN_MS = 2500;
const MAX_ITEMS = 20;
const MAX_BYTES = 900_000;
// The server's own limits (functions/_lib/connect/work.js). A larger item stays in this browser, and the page says so.
const tooBig = (value) =>
  value.length > 300_000 || (value.length > 170_000 && new Blob([value]).size > 700_000);

export function createSync({
  learnerId,
  onStatus = () => {},
  onEnded = () => {},
  onRestored = () => {},
  storage = localStorage,
  request = api,
  timers = globalThis,
}) {
  const mark = readMark() ?? {};
  // base: for each item, the revision last agreed with the server and the fingerprint it had then.
  let base = mark.base ?? {};
  let cursor = mark.cursor ?? { since: 0, after: "" };
  const seen = new Map();
  const held = new Map();
  let oversized = 0;
  let timer = null;
  let busy = null;
  let wait = 0;
  let stopped = false;
  let state = "";
  const say = (next) => {
    if (next !== state && !stopped) onStatus((state = next));
  };
  const keep = () => patchMark({ base, cursor });
  const who = learnerId ? { learnerId } : {};

  function changed() {
    const list = [];
    oversized = 0;
    const present = new Set();
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!isWorkKey(key)) continue;
      present.add(key);
      const value = storage.getItem(key);
      const known = seen.get(key);
      const print = known?.value === value ? known.print : fingerprint(value);
      seen.set(key, { value, print });
      if (base[key]?.[1] === print) continue;
      if (tooBig(value)) oversized++;
      else list.push({ key, value });
    }
    for (const key of Object.keys(base))
      if (!present.has(key) && base[key][1] !== "") list.push({ key, value: null });
    return list;
  }

  function take(key, revision, value) {
    const local = storage.getItem(key);
    const clean =
      local === null ? !base[key] || base[key][1] === "" : base[key]?.[1] === fingerprint(local);
    const next = clean ? value : mergeText(local, value);
    base[key] = [revision, value === null ? "" : fingerprint(value)];
    if (next === local) return false;
    if (next === null) storage.removeItem(key);
    else {
      try {
        storage.setItem(key, next);
      } catch {
        // Browser storage is full. Forget this item here so the empty slot is never sent up as a deletion.
        delete base[key];
        say("full");
        return false;
      }
    }
    if (!clean) held.set(key, true);
    return true;
  }

  function failed(result) {
    if (
      result.status === 401 ||
      (result.status === 404 && result.error === "learner-unavailable")
    ) {
      stop();
      onEnded();
      return;
    }
    say(
      result.error === "storage-full"
        ? "full"
        : result.error === "offline"
          ? "device"
          : "reconnecting",
    );
    wait = Math.min(wait ? wait * 2 : 3000, 15_000);
  }

  async function pull() {
    const restored = [];
    for (;;) {
      const query = new URLSearchParams({ since: cursor.since, after: cursor.after, ...who });
      const result = await request(`sync?${query}`);
      if (stopped) return null;
      if (!result.ok) {
        failed(result);
        return null;
      }
      // A row this browser itself just sent comes back with the revision it already knows.
      for (const { key, revision, value } of result.items)
        if (isWorkKey(key) && !(base[key]?.[0] >= revision) && take(key, revision, value))
          restored.push(key);
      cursor = result.cursor;
      keep();
      if (!result.more) {
        wait = 0;
        if (restored.length) onRestored(restored);
        return { learner: result.learner, restored };
      }
    }
  }

  async function push(options) {
    let list = changed();
    while (list.length && !stopped) {
      say("saving");
      const items = [];
      let bytes = 0;
      for (const { key, value } of list) {
        if (items.length >= MAX_ITEMS || (items.length && bytes + (value?.length ?? 0) > MAX_BYTES))
          break;
        bytes += value?.length ?? 0;
        items.push({
          key,
          value,
          base: base[key]?.[0] ?? 0,
          mutationId: crypto.randomUUID(),
          ...(held.has(key) ? { merged: true } : {}),
        });
      }
      const result = await request("sync", { ...who, items }, options);
      if (stopped) return false;
      if (!result.ok) {
        failed(result);
        return false;
      }
      for (const { key, revision } of result.saved) {
        const sent = items.find((item) => item.key === key).value;
        base[key] = [revision, sent === null ? "" : fingerprint(sent)];
        held.delete(key);
      }
      for (const { key, revision, value } of result.conflicts) {
        // Revision 0: the account has no such item any more, so the next try starts it again.
        if (revision === 0) delete base[key];
        else if (take(key, revision, value)) onRestored([key]);
      }
      keep();
      list = changed();
      wait = 0;
    }
    return true;
  }

  /** Send whatever changed. True only when the server has everything. */
  function flush(options) {
    busy ??= push(options)
      .then((done) => {
        if (done) say(oversized ? "full" : "saved");
        return Boolean(done);
      })
      .finally(() => {
        busy = null;
      });
    return busy;
  }
  function tick() {
    timers.clearTimeout(timer);
    if (stopped) return;
    const due = changed().length > 0;
    // While the server is unreachable the work is already safe in this browser; say so.
    if (due && navigator.onLine === false) say("device");
    const next = due && navigator.onLine !== false ? flush() : Promise.resolve();
    next.finally(() => {
      if (!stopped) timer = timers.setTimeout(tick, wait || SCAN_MS);
    });
  }
  /**
   * Call after the student does something. "Saved" comes down at once when they type, because newer work may exist; it
   * goes back up only when nothing is waiting or the server has confirmed.
   */
  let nudged = null;
  function nudge(typing) {
    if (stopped) return;
    if (typing && state === "saved") say("saving");
    timers.clearTimeout(nudged);
    nudged = timers.setTimeout(() => {
      if (stopped || busy || wait) return;
      if (changed().length) tick();
      else if (state === "saving") say("saved");
    }, 500);
  }
  const online = () => {
    wait = 0;
    say("reconnecting");
    void pull().then(tick);
  };
  const leaving = () => {
    if (document.visibilityState !== "hidden") return;
    const list = changed();
    const bytes = list.reduce((sum, item) => sum + (item.value?.length ?? 0), 0);
    // A browser lets a closing page send 64 KB. Anything larger is still saved here and goes up on the next page.
    if (list.length && bytes < 50_000) void flush({ keepalive: true });
  };
  function stop() {
    stopped = true;
    timers.clearTimeout(timer);
    removeEventListener("online", online);
    document.removeEventListener("visibilitychange", leaving);
  }
  async function start() {
    addEventListener("online", online);
    document.addEventListener("visibilitychange", leaving);
    const first = await pull();
    if (stopped) return null;
    if (first && !changed().length) say(oversized ? "full" : "saved");
    tick();
    return first;
  }
  return {
    start,
    stop,
    pull,
    flush,
    nudge,
    pending: () => changed().length + oversized,
    status: () => state,
  };
}
