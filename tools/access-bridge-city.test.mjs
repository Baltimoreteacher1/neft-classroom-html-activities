// Bridge City: the rules of the Path, the saved record and what Tilo may say. Runs the same modules as the page.
import assert from "node:assert/strict";
import test from "node:test";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  key: (i) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size;
  },
};

const { goodEpisode } = await import("./city/fixture.mjs");
const M = await import("../access-practice-lab/src/bridge-city/model.js");
const S = await import("../access-practice-lab/src/bridge-city/state.js");
const { mergeCity, validCity, CITY_KEY } = await import(
  "../access-practice-lab/src/bridge-city/merge.js"
);
const { loadLedger } = await import("../access-practice-lab/src/lang/ledger.js");
const { importProgressData } = await import("../access-practice-lab/src/store.js");

const off = [["2026-11-25", "2026-11-27"]];
const make = () => structuredClone(typeof goodEpisode === "function" ? goodEpisode() : goodEpisode);

test("come back: one episode opens each school day and a missed one waits", () => {
  const p = { start: "2026-11-23", done: {} };
  assert.equal(M.standing(p, "2026-11-23", off).open, 1);
  p.done["s1-01"] = {};
  assert.equal(M.standing(p, "2026-11-23", off).state, "tomorrow");
  assert.equal(M.standing(p, "2026-11-24", off).state, "ready");
  // Absent on the 24th, then a holiday and a weekend: on Monday two wait and nothing is lost.
  const back = M.standing(p, "2026-11-30", off);
  assert.deepEqual([back.next, back.open, back.waiting, back.done], [2, 3, 2, 1]);
  assert.equal(M.standing(p, "2026-11-28", off).open, 2, "a weekend opens nothing");
  assert.equal(M.standing({ start: "2026-01-01", done: {} }, "2027-06-01").open, 60);
});

test("finishing an episode writes the city and the ledger, and no sentence reaches the ledger", () => {
  mem.clear();
  const ep = make();
  const line = ep.line.samples.strong;
  const r = S.finishEpisode(ep, { path: "strong", supported: false, line });
  assert.equal(r.stage, "independent");
  const entry = loadLedger().entries.at(-1);
  assert.equal(entry.task, `path:${ep.band}:${ep.id}`);
  assert.ok(
    !JSON.stringify(entry).includes(line),
    "the ledger must not hold the learner's sentence",
  );
  S.finishEpisode(ep, { path: "weak", supported: true, line: "x" });
  const again = S.loadCity().bands[ep.band].done[ep.id];
  assert.equal(
    again.stage,
    "independent",
    "a later visit does not rewrite how the first one was made",
  );
  assert.equal(again.path, "strong");
});

test("a word grows only from correct, independent use in a real sentence", () => {
  mem.clear();
  const ep = make();
  S.finishEpisode(ep, { path: "weak", supported: true, line: ep.line.samples.weak });
  const w = ep.words[0].w;
  const card = () => S.cardState(S.loadCity().words[M.plain(w)]);
  assert.equal(card().stage, "sketch");
  S.growFromWork(`My family kept the ${w} for many years.`, false);
  assert.equal(card().stage, "sketch", "work with help does not color a card");
  S.growFromWork(w, true);
  assert.equal(card().stage, "sketch", "one word alone is not a sentence");
  S.growFromWork(`My family kept the ${w} for many years.`, true);
  assert.equal(card().stage, "color");
  assert.equal(
    Object.keys(S.loadCity().bands[ep.band].done).length,
    1,
    "Free Explore never moves the Path",
  );
});

test("gold needs use and three spaced, independent recalls", () => {
  const day = 864e5;
  const now = Date.UTC(2026, 11, 16, 15);
  const t = (d) => new Date(now - d * day).toISOString();
  const card = {
    w: "stone",
    met: t(12),
    used: ["2026-12-05"],
    recall: [
      { t: t(11), ok: true, independent: true },
      { t: t(8), ok: true, independent: true },
      { t: t(1), ok: true, independent: true },
    ],
  };
  assert.equal(S.cardState(card, now).stage, "gold");
  assert.equal(S.cardState({ ...card, used: [] }, now).stage, "sketch");
  assert.notEqual(S.cardState({ ...card, recall: card.recall.slice(0, 1) }, now).stage, "gold");
  assert.equal(S.cardState({ w: "x", met: t(2), used: [], recall: [] }, now).due, true);
});

test("Tilo says only what a record proves", () => {
  mem.clear();
  assert.deepEqual(S.trueFacts(S.loadCity(), "4-5", { entries: [] }), []);
  const ep = make();
  S.finishEpisode(ep, { path: "strong", supported: true, line: ep.line.samples.strong });
  const facts = S.trueFacts(S.loadCity(), ep.band);
  assert.ok(facts.length);
  for (const f of facts) assert.ok(f.proof !== undefined && f.proof !== "" && f.t.length === 2);
  assert.ok(facts.find((f) => f.kind === "line").t[0].includes(ep.line.samples.strong));
  assert.ok(
    !facts.find((f) => f.kind === "line").t[0].includes("on your own"),
    "help was open, so it is not called independent",
  );
});

test("a backup joins two devices, keeps this one first and changes nothing the second time", () => {
  const a = {
    v: 1,
    bands: { "4-5": { start: "2026-12-02", done: { "s1-01": { line: "mine" } } } },
    words: { stone: { w: "stone", used: ["2026-12-02"], recall: [] } },
  };
  const b = {
    v: 1,
    bands: {
      "4-5": { start: "2026-12-01", done: { "s1-01": { line: "theirs" }, "s1-02": { line: "b" } } },
    },
    words: { stone: { w: "stone", used: ["2026-12-03"], recall: [] }, bell: { w: "bell" } },
  };
  const m = mergeCity(a, b);
  assert.equal(m.bands["4-5"].done["s1-01"].line, "mine");
  assert.equal(m.bands["4-5"].start, "2026-12-01");
  assert.deepEqual(m.words.stone.used, ["2026-12-02", "2026-12-03"]);
  assert.deepEqual(mergeCity(m, b), m);
  assert.ok(!validCity({ v: 1, bands: [] }));
  mem.clear();
  importProgressData({ [CITY_KEY]: JSON.stringify(b) });
  assert.equal(S.loadCity().bands["4-5"].done["s1-02"].line, "b");
  assert.throws(() => importProgressData({ [CITY_KEY]: '{"v":2}' }));
});

test("a vote offers both answers and the stronger one changes sides", () => {
  const ep = make();
  const one = M.voteOptions({ ...ep, id: "s1-01" }).map((o) => o.q);
  const two = M.voteOptions({ ...ep, id: "s1-02" }).map((o) => o.q);
  assert.deepEqual([...one].sort(), ["strong", "weak"]);
  assert.deepEqual(one, [...two].reverse());
});

test("nothing in Bridge City can send a learner's work anywhere", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const dir = new URL("../access-practice-lab/src/bridge-city/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".js"));
  assert.ok(files.length > 10);
  const bad =
    /method:\s*["'`](?:POST|PUT|PATCH)|sendBeacon|XMLHttpRequest|WebSocket|SpeechRecognition|body:\s/;
  assert.ok(bad.test('fetch(x, { method: "POST" })'), "the detector still works");
  for (const f of files)
    assert.ok(!bad.test(readFileSync(new URL(f, dir), "utf8")), `${f} must not send data`);
});
