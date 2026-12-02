// engine3d progress queue: a refused write (4xx other than 408/429) is dropped, a transient failure is
// retried a bounded number of times, and the queue cannot grow without limit.
import assert from "node:assert/strict";
import test from "node:test";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
let status = 200;
let calls = 0;
globalThis.fetch = async () => {
  calls++;
  return { ok: status >= 200 && status < 300, status, json: async () => ({}) };
};

const { reportScore, saveProgress, flushQueue } = await import("./progress.js");
const queue = () => JSON.parse(store.get("e3d:syncQueue") || "[]");
const reset = () => {
  store.clear();
  calls = 0;
};

test("403, 400 and 413 are dropped, never queued", async () => {
  for (const s of [400, 403, 413]) {
    reset();
    status = s;
    assert.deepEqual(await reportScore({ gameId: "g" }), { dropped: true, status: s });
    assert.deepEqual(await saveProgress({ gameId: "g" }), { dropped: true, status: s });
    assert.equal(queue().length, 0, `status ${s}`);
  }
});

test("429, 500 and a network error are queued", async () => {
  for (const s of [429, 500]) {
    reset();
    status = s;
    assert.deepEqual(await reportScore({ gameId: "g" }), { queued: true });
    assert.equal(queue().length, 1, `status ${s}`);
  }
  reset();
  const real = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError("offline");
  };
  assert.deepEqual(await reportScore({ gameId: "g" }), { queued: true });
  globalThis.fetch = real;
});

test("a queued entry that keeps getting 429 is dropped after a few flushes", async () => {
  reset();
  status = 429;
  await reportScore({ gameId: "g" });
  for (let i = 0; i < 10 && queue().length; i++) await flushQueue();
  assert.equal(queue().length, 0);
  assert.ok(calls <= 8, `calls ${calls}`);
});

test("a queued entry that the server now refuses is dropped on the first flush", async () => {
  reset();
  status = 500;
  await reportScore({ gameId: "g" });
  status = 403;
  await flushQueue();
  assert.equal(queue().length, 0);
});

test("a recovered server drains the queue", async () => {
  reset();
  status = 503;
  await reportScore({ gameId: "a" });
  await reportScore({ gameId: "b" });
  status = 200;
  assert.deepEqual(await flushQueue(), { flushed: 2 });
  assert.equal(queue().length, 0);
});

test("the queue is capped", async () => {
  reset();
  status = 500;
  for (let i = 0; i < 230; i++) await reportScore({ gameId: `g${i}` });
  assert.equal(queue().length, 200);
});
