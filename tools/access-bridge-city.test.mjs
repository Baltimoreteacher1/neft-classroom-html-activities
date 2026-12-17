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

// ── memorable moments: the living city, what a device remembers, the word hunt ───────────────────
const Mo = await import("../access-practice-lab/src/bridge-city/moments.js");
const { readFileSync } = await import("node:fs");
const hiddenData = JSON.parse(
  readFileSync(
    new URL("../access-practice-lab/content/city/hidden-words.json", import.meta.url),
    "utf8",
  ),
);
const calendar = JSON.parse(
  readFileSync(
    new URL("../access-practice-lab/content/city/calendar.json", import.meta.url),
    "utf8",
  ),
);
// Local components, never ISO-Z strings: the hour is the device's own, so the test cannot depend on the machine's zone.
const at = (y, mo, d, h = 12) => new Date(y, mo - 1, d, h, 0, 0);

test("living city: the part of the day follows the device clock at every edge", () => {
  const parts = [
    [0, "night"],
    [5, "night"],
    [6, "morning"],
    [8, "morning"],
    [9, "day"],
    [16, "day"],
    [17, "evening"],
    [19, "evening"],
    [20, "night"],
    [23, "night"],
  ];
  for (const [h, want] of parts) assert.equal(Mo.dayPart(h), want, `hour ${h}`);
  assert.equal(Mo.skyAt(at(2026, 5, 4, 21)).lit, true, "night is lit");
  assert.equal(Mo.skyAt(at(2026, 5, 4, 12)).lit, false);
});

test("living city: the same day gives the same weather every time, and days differ", () => {
  const a = Mo.dayWeather(at(2026, 3, 9, 7));
  assert.deepEqual(
    Mo.dayWeather(at(2026, 3, 9, 22)),
    a,
    "the hour of the day does not change the day's pattern",
  );
  assert.deepEqual(Mo.skyAt(at(2026, 3, 9, 15)), Mo.skyAt(at(2026, 3, 9, 15)));
  const kinds = new Set();
  for (let d = 0; d < 365; d++) kinds.add(Mo.dayWeather(new Date(2026, 0, 1 + d, 9)).kind);
  assert.deepEqual(
    [...kinds].sort(),
    ["clear", "mist", "rain", "snow"],
    "all four kinds happen over a year",
  );
});

test("living city: snow only in winter, weather lasts a few hours, then clears", () => {
  for (let d = 0; d < 365; d++) {
    const day = new Date(2026, 0, 1 + d, 9);
    const w = Mo.dayWeather(day);
    if (w.kind === "snow")
      assert.ok(day.getMonth() === 11 || day.getMonth() < 2, `snow on ${Mo.localDay(day)}`);
    assert.ok(w.from >= 6 && w.to - w.from >= 3 && w.to - w.from <= 7 && w.to <= 20);
  }
  let found = null;
  for (let d = 0; d < 60 && !found; d++) {
    const day = new Date(2026, 3, 1 + d, 9);
    if (Mo.dayWeather(day).kind !== "clear") found = Mo.dayWeather(day);
  }
  assert.ok(found, "some day has weather");
  const base = new Date(2026, 3, 1);
  for (let d = 0; d < 60; d++) {
    const day = new Date(2026, 3, 1 + d);
    const w = Mo.dayWeather(day);
    if (w.kind === "clear") continue;
    assert.equal(Mo.skyAt(new Date(2026, 3, 1 + d, w.from)).weather, w.kind);
    assert.equal(Mo.skyAt(new Date(2026, 3, 1 + d, w.to)).weather, "clear");
    break;
  }
  assert.ok(base);
});

test("living city: rain and snow change the picture's light by day and only add an overlay at night; words carry the same facts", () => {
  for (let d = 0; d < 120; d++) {
    for (const h of [4, 7, 12, 18, 22]) {
      const s = Mo.skyAt(new Date(2026, 0, 1 + d, h));
      const bright = s.part !== "night" && (s.weather === "rain" || s.weather === "snow");
      assert.equal(s.time, bright ? s.weather : s.part);
      assert.equal(s.text.length, 2);
      assert.ok(
        s.text[0].toLowerCase().includes(s.part === "day" ? "daytime" : s.part),
        `the part of the day is in words: ${s.text[0]}`,
      );
    }
  }
});

test("living city: every season names a decoration for every district, and each decoration is a real picture", async () => {
  const { PROPS } = await import("../access-practice-lab/src/bridge-city/names.js");
  for (const s of calendar.seasons) {
    assert.deepEqual(
      Object.keys(Mo.districtProps(calendar, s.n)).sort(),
      Object.keys(M.DISTRICTS).sort(),
    );
    for (const p of Object.values(Mo.districtProps(calendar, s.n))) assert.ok(PROPS.includes(p), p);
  }
  assert.notDeepEqual(
    Mo.districtProps(calendar, 1),
    Mo.districtProps(calendar, 2),
    "districts change with the season",
  );
});

test("what a device remembers: seen once, found words kept, junk dropped, and it is not part of the city record", () => {
  const m = Mo.cleanMoments({
    seen: { a: true, b: "yes" },
    found: { "4-5/1": ["boat", "boat", 4], x: "no" },
    side: { "4-5/1": true },
    extra: 1,
  });
  assert.deepEqual(m, {
    v: 1,
    seen: { a: true },
    found: { "4-5/1": ["boat"] },
    side: { "4-5/1": true },
  });
  assert.equal(Mo.wasSeen(m, "city:4-5"), false);
  Mo.markSeen(m, "city:4-5");
  assert.equal(Mo.wasSeen(m, "city:4-5"), true);
  assert.equal(Mo.MOMENTS_KEY === CITY_KEY, false);
  Mo.saveMoments(m);
  assert.deepEqual(Mo.loadMoments().seen, { a: true, "city:4-5": true });
  assert.equal(
    Object.keys(validCity({ v: 1, bands: {}, words: {} }) ? S.loadCity() : {}).includes("seen"),
    false,
  );
});

test("hidden words: three to five a week, hosted beside a real episode activity, found one at a time, side story at the end", () => {
  assert.equal(hiddenData.weeks.length, 12);
  for (const w of hiddenData.weeks) {
    assert.ok(w.words.length >= 3 && w.words.length <= 5, `week ${w.n}`);
    assert.ok(w.side.panels.length >= 3);
    for (const band of M.PATH_BANDS) {
      assert.deepEqual(
        Object.keys(hiddenData.hosts[band][w.n]).sort(),
        w.words.map((x) => x.prop).sort(),
      );
    }
  }
  const city = { bands: { "4-5": { start: "2026-11-23", done: {} } } };
  const m = Mo.cleanMoments(null);
  const host = hiddenData.hosts["4-5"][1].umbrella;
  const hunts = Mo.huntsFor(hiddenData, host, city, m, "2026-11-23", off);
  assert.equal(hunts[0].band, "4-5");
  assert.ok(hunts[0].words.some((x) => x.prop === "umbrella"));
  assert.deepEqual(
    Mo.huntsFor(hiddenData, host, { bands: {} }, m, "2026-11-23", off),
    [],
    "nothing for a band that was never opened",
  );
  assert.equal(Mo.huntOf(hiddenData, "4-5", 1, m).done, false);
  for (const x of hiddenData.weeks[0].words) Mo.markFound(m, "4-5", 1, x.prop);
  assert.equal(Mo.huntOf(hiddenData, "4-5", 1, m).done, true);
  assert.deepEqual(
    Mo.huntsFor(hiddenData, host, city, m, "2026-11-23", off),
    [],
    "a found word is not offered again",
  );
});

test("hidden words: four pictures, the word among them, the same order every time", async () => {
  const { PROPS } = await import("../access-practice-lab/src/bridge-city/names.js");
  for (const w of hiddenData.weeks)
    for (const word of w.words) {
      const c = Mo.choicesFor(word, w, PROPS);
      assert.equal(c.length, 4);
      assert.equal(new Set(c).size, 4);
      assert.ok(c.includes(word.prop));
      assert.deepEqual(Mo.choicesFor(word, w, PROPS), c);
    }
});
