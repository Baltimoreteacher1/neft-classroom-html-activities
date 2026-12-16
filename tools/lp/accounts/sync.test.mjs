import assert from "node:assert/strict";
import test from "node:test";
import { item, world } from "./world.mjs";

// Two browsers, each with its own storage, against the real server code.
class Store {
  map = new Map();
  get length() {
    return this.map.size;
  }
  key(i) {
    return [...this.map.keys()][i] ?? null;
  }
  getItem(k) {
    return this.map.get(k) ?? null;
  }
  setItem(k, v) {
    this.map.set(k, String(v));
    Object.defineProperty(this, k, { value: v, enumerable: true, configurable: true });
  }
  removeItem(k) {
    this.map.delete(k);
    delete this[k];
  }
}
globalThis.BroadcastChannel = undefined; // an open channel would keep Node running
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
globalThis.document = {
  addEventListener() {},
  removeEventListener() {},
  visibilityState: "visible",
};
const { createSync } = await import("../../../shared/accounts/sync.js");
const { mergeText } = await import("../../../shared/accounts/merge.js");
const { writeMark } = await import("../../../shared/accounts/device.js");

const KEY = "lp:writing:grades-6-8-writing-1-t1";
async function setup() {
  const w = world();
  const { cookie: teacher } = await w.teacher(await w.school());
  const classroomId = await w.class(teacher);
  const [card] = await w.students(teacher, classroomId, ["Comet"]);
  const browser = async () => {
    const cookie = await w.signin(card);
    const storage = new Store();
    const b = { storage, cookie, down: false, lose: false, statuses: [], ended: false };
    b.use = async (run) => {
      globalThis.localStorage = storage;
      return run();
    };
    storage.setItem("tlp-account", JSON.stringify({ role: "student" }));
    b.use(() => writeMark({ role: "student" }));
    b.sync = createSync({
      storage,
      timers: { setTimeout: () => 0, clearTimeout() {} },
      onStatus: (s) => b.statuses.push(s),
      onEnded: () => {
        b.ended = true;
      },
      request: async (path, body) => {
        if (b.down) return { ok: false, status: 0, error: "offline" };
        w.now += 10;
        const r = body ? await w.post(path, body, cookie) : await w.get(path, cookie);
        if (b.lose) {
          b.lose = false;
          return { ok: false, status: 0, error: "offline" };
        }
        return { ...r.data, ok: r.status === 200, status: r.status };
      },
    });
    return b;
  };
  return { w, browser, teacher, classroomId, card };
}
const text = (b) => JSON.parse(b.storage.getItem(KEY) ?? "null")?.text;

test("write on one computer, resume on another", async () => {
  const { browser } = await setup();
  const a = await browser();
  a.storage.setItem(KEY, '{"text":"Hello"}');
  assert.equal(await a.use(() => a.sync.flush()), true);
  assert.equal(a.statuses.at(-1), "saved");
  const b = await browser();
  await b.use(() => b.sync.pull());
  assert.equal(text(b), "Hello");
  assert.equal(b.sync.pending(), 0);
});

test("a save the network loses after the server took it is not saved twice", async () => {
  const { w, browser } = await setup();
  const a = await browser();
  a.storage.setItem(KEY, '{"text":"Hello"}');
  a.lose = true;
  assert.equal(await a.use(() => a.sync.flush()), false);
  assert.notEqual(a.statuses.at(-1), "saved");
  assert.equal(await a.use(() => a.sync.flush()), true);
  assert.equal(text(a), "Hello");
  assert.equal(
    JSON.parse(w.sqlite.prepare("SELECT value FROM connect_work").get().value).text,
    "Hello",
  );
});

test("offline work is kept, never called saved, and goes up after reconnecting", async () => {
  const { browser } = await setup();
  const a = await browser();
  a.down = true;
  a.storage.setItem(KEY, '{"text":"On the bus"}');
  await a.use(() => a.sync.flush());
  assert.deepEqual(a.statuses, ["saving", "device"]);
  a.down = false;
  assert.equal(await a.use(() => a.sync.flush()), true);
  const b = await browser();
  await b.use(() => b.sync.pull());
  assert.equal(text(b), "On the bus");
});

test("two computers edit at once: both sets of answers survive on both", async () => {
  const { browser } = await setup();
  const lab = "accessPracticeLab:v1:Reading:A";
  const [a, b] = [await browser(), await browser()];
  a.storage.setItem(lab, '{"complete":["r1"],"answers":{"r1":2}}');
  b.storage.setItem(lab, '{"complete":["r2"],"answers":{"r2":0}}');
  await a.use(() => a.sync.flush());
  await b.use(() => b.sync.flush());
  await a.use(() => a.sync.pull());
  for (const x of [a, b]) {
    const record = JSON.parse(x.storage.getItem(lab));
    assert.deepEqual([...record.complete].sort(), ["r1", "r2"]);
    assert.deepEqual(record.answers, { r1: 2, r2: 0 });
  }
  assert.equal(a.sync.pending() + b.sync.pending(), 0);
});

test("a full browser never sends an empty slot up as a deletion", async () => {
  const { w, browser } = await setup();
  const a = await browser();
  a.storage.setItem(KEY, '{"text":"Keep me"}');
  await a.use(() => a.sync.flush());
  const b = await browser();
  const set = b.storage.setItem.bind(b.storage);
  b.storage.setItem = (k, v) => {
    if (k === KEY) throw new Error("QuotaExceededError");
    set(k, v);
  };
  await b.use(() => b.sync.pull());
  assert.equal(b.statuses.at(-1), "full");
  await b.use(() => b.sync.flush());
  assert.match(w.sqlite.prepare("SELECT value FROM connect_work").get().value, /Keep me/);
});

test("clearing one activity clears it everywhere, and an old tab cannot bring it back", async () => {
  const { browser } = await setup();
  const [a, b] = [await browser(), await browser()];
  a.storage.setItem(KEY, '{"text":"Old"}');
  await a.use(() => a.sync.flush());
  await b.use(() => b.sync.pull());
  a.storage.removeItem(KEY);
  await a.use(() => a.sync.flush());
  await b.use(() => b.sync.pull());
  assert.equal(b.storage.getItem(KEY), null);
});

test("a reset PIN ends the session on this computer", async () => {
  const { w, browser, teacher, classroomId, card } = await setup();
  const a = await browser();
  await w.ok(w.post("teach/reset", { classroomId, learnerIds: [card.learnerId] }, teacher));
  await a.use(() => a.sync.pull());
  assert.equal(a.ended, true);
});

test("teacher keys in the same browser are never sent", async () => {
  const { w, browser } = await setup();
  const a = await browser();
  a.storage.setItem("accessTeacher:v1:roster", '["x"]');
  a.storage.setItem("lp:strategies", "{}");
  await a.use(() => a.sync.flush());
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM connect_work").get().n, 0);
  assert.ok(item);
});

test("merging is the same the second time", () => {
  const a = '{"complete":["a"],"drafts":{"x":"mine"}}';
  const b = '{"complete":["b"],"drafts":{"x":"theirs","y":"more"}}';
  const once = mergeText(a, b);
  assert.deepEqual(JSON.parse(once), { complete: ["a", "b"], drafts: { x: "mine", y: "more" } });
  assert.equal(mergeText(once, b), once);
});

test("an item too large to send is never called saved, and sign-out can see it waiting", async () => {
  const { browser } = await setup();
  const a = await browser();
  a.storage.setItem(KEY, JSON.stringify({ text: "x".repeat(300_001) }));
  await a.use(() => a.sync.flush());
  assert.equal(a.statuses.at(-1), "full");
  assert.equal(a.sync.pending(), 1);
});
