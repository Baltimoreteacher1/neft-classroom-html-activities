// Saved investigation work: damaged storage, two tabs, start-over and data written by a later version.
import assert from "node:assert/strict";
import {
  createStore,
  KEY,
  parse,
  summarize,
  VERSION,
} from "../assets/math-investigations/store.mjs";

const memory = (start) => {
  const data = new Map(start === undefined ? [] : [[KEY, start]]);
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    raw: () => data.get(KEY),
  };
};
const clock = () => {
  let t = 1000;
  return () => ++t;
};
const done = { result: "independent", attempts: 1 };
let passed = 0;
const test = (name, fn) => {
  try {
    fn();
    passed++;
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
};

test("damaged data reads as a fresh start and can be saved over", () => {
  for (const raw of ["{oops", "[]", "7", '{"items":{}}'])
    assert.equal(parse(raw).status, "corrupt", raw);
  const storage = memory("{oops");
  const store = createStore(storage, clock());
  assert.equal(store.status, "corrupt");
  assert.equal(store.put("2-1-a", { find: done }), true);
  assert.equal(parse(storage.raw()).state.items["2-1-a"].find.result, "independent");
});

test("entries that are not records are dropped", () => {
  assert.deepEqual(
    Object.keys(parse(JSON.stringify({ v: VERSION, items: { a: 3, b: null, c: {} } })).state.items),
    ["c"],
  );
});

test("work written by a later version is never overwritten", () => {
  const raw = JSON.stringify({ v: VERSION + 1, items: { "2-1-a": { find: done } } });
  const storage = memory(raw);
  const store = createStore(storage, clock());
  assert.equal(store.status, "newer");
  assert.equal(store.put("2-1-a", { explain: "x" }), false);
  assert.equal(storage.raw(), raw);
});

test("two tabs keep each other’s work", () => {
  const storage = memory();
  const now = clock();
  const one = createStore(storage, now);
  const two = createStore(storage, now);
  one.put("2-1-a", { find: done });
  two.put("2-1-b", { find: done });
  one.put("2-2-a", { find: done });
  assert.deepEqual(Object.keys(parse(storage.raw()).state.items).sort(), [
    "2-1-a",
    "2-1-b",
    "2-2-a",
  ]);
});

test("starting one over stays erased even if another tab still holds the old copy", () => {
  const storage = memory();
  const now = clock();
  const one = createStore(storage, now);
  one.put("2-1-a", { find: done });
  const stale = createStore(storage, now);
  one.put("2-1-a", { find: null, repair: null, transfer: null, explain: "" });
  stale.put("2-1-b", { find: done });
  assert.equal(parse(storage.raw()).state.items["2-1-a"].find, null);
});

test("clearing everything also clears what another tab remembers", () => {
  const storage = memory();
  const now = clock();
  const one = createStore(storage, now);
  one.put("2-1-a", { find: done });
  const stale = createStore(storage, now);
  one.reset();
  stale.put("2-1-b", { find: done });
  assert.deepEqual(Object.keys(parse(storage.raw()).state.items), ["2-1-b"]);
});

test("blocked storage never throws", () => {
  const blocked = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  for (const storage of [blocked, null]) {
    const store = createStore(storage, clock());
    assert.equal(store.put("2-1-a", { find: done }), false);
    assert.equal(store.get("2-1-a").find.result, "independent");
  }
});

test("the summary counts only finished parts and a written sentence", () => {
  const s = summarize({
    updatedAt: 5,
    find: done,
    repair: { result: "supported" },
    explain: "too short",
  });
  assert.deepEqual(
    [s.found, s.repaired, s.transferred, s.explained, s.complete, s.supported],
    [true, true, false, false, false, 1],
  );
});

console.log(`✓ math-investigations store: ${passed} checks passed`);
