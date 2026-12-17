// Bridge City G3: the time capsule rules and the My Year book rules. Runs the same modules as the page.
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

const C = await import("../access-practice-lab/src/bridge-city/capsule.js");
const B = await import("../access-practice-lab/src/bridge-city/book.js");

const off = [];
const START = "2026-09-08";
const write = () => "write";

test("time capsule: one sentence is sealed once and never replaced", () => {
  const cap = C.cleanCapsule(null);
  assert.equal(C.checkSeal("").why, "empty");
  assert.equal(C.checkSeal("Hi").why, "short");
  assert.equal(C.checkSeal("I am Sam. I like dogs.").why, "many");
  assert.equal(C.checkSeal(Array(45).fill("word").join(" ")).why, "long");
  const first = C.seal(cap, "4-5", "I am Sam and I like dog", new Date("2026-09-08T14:00:00Z"));
  assert.equal(first.text, "I am Sam and I like dog");
  assert.equal(C.seal(cap, "4-5", "Something else entirely", new Date()), null);
  assert.equal(C.capsuleOf(cap, "4-5").text, "I am Sam and I like dog");
  const round = C.cleanCapsule(JSON.parse(JSON.stringify(cap)));
  assert.deepEqual(round, cap);
});

test("time capsule: a faked season, sealing then opening beside the newest sentence written alone", () => {
  const cap = C.cleanCapsule(null);
  C.seal(cap, "4-5", "I like dog", new Date("2026-09-08T14:00:00Z"));
  const progress = {
    start: START,
    done: {
      "s1-02": {
        t: "2026-09-10T14:00:00Z",
        stage: "independent",
        line: "First, the storm came. Then the bridge broke.",
      },
      "s1-05": {
        t: "2026-09-15T14:00:00Z",
        stage: "supported",
        line: "A helped sentence that must not be used.",
      },
      "s1-08": {
        t: "2026-09-20T14:00:00Z",
        stage: "independent",
        spoken: true,
        line: "spoken line",
      },
      "s1-09": {
        t: "2026-09-21T14:00:00Z",
        stage: "independent",
        line: "I like my dog because he is funny, and we play after school.",
      },
      "s1-11": {
        t: "2026-09-25T14:00:00Z",
        stage: "independent",
        line: "A chosen option, not written.",
      },
      "s2-01": { t: "2026-10-10T14:00:00Z", stage: "independent", line: "A season 2 sentence." },
    },
  };
  const modeOf = (id) => (id === "s1-11" ? "choose" : "write");
  // Mid-season: nothing opens.
  assert.equal(C.seasonView(cap, "4-5", 1, progress, "2026-09-30", { modeOf }).state, "later");
  // After 20 school days the season has ended, even with no finale done.
  assert.ok(C.seasonEnded(1, progress, "2026-10-07", off));
  assert.ok(!C.seasonEnded(1, progress, "2026-10-05", off));
  const v = C.seasonView(cap, "4-5", 1, progress, "2026-10-07", { modeOf });
  assert.equal(v.state, "open");
  assert.equal(v.pair.id, "s1-09", "newest independent written sentence of the season, by time");
  assert.equal(v.pair.first, "I like dog");
  // Opening keeps the pair: later work cannot change what the season showed.
  assert.ok(C.keepOpening(cap, "4-5", 1, v, new Date("2026-10-07T14:00:00Z")));
  progress.done["s1-12"] = {
    t: "2026-10-01T14:00:00Z",
    stage: "independent",
    line: "Another sentence written later.",
  };
  const again = C.seasonView(cap, "4-5", 1, progress, "2026-10-08", { modeOf });
  assert.equal(again.pair.id, "s1-09");
  assert.equal(C.keepOpening(cap, "4-5", 1, again), false);
  // True differences only: "because" and a longer sentence are real; "dog" is not a link.
  const kinds = v.diff.items.map((i) => i.kind);
  assert.ok(kinds.includes("link") && kinds.includes("longer"));
  assert.deepEqual(
    v.diff.items.find((i) => i.kind === "link").words.filter((w) => w === "because"),
    ["because"],
  );
});

test("time capsule: a finished finale ends the season; a season with no sentence written alone stays sealed", () => {
  const cap = C.cleanCapsule(null);
  C.seal(cap, "2-3", "I am nine", new Date("2026-09-08T14:00:00Z"));
  const progress = {
    start: START,
    done: { "s1-20": { t: "2026-09-12T14:00:00Z", stage: "supported", line: "helped" } },
  };
  assert.ok(C.seasonEnded(1, progress, "2026-09-12", off));
  const v = C.seasonView(cap, "2-3", 1, progress, "2026-09-12", { modeOf: write });
  assert.equal(v.state, "waiting");
  assert.equal(C.capsuleOf(cap, "2-3").text, "I am nine", "the capsule is still sealed");
  assert.equal(
    C.seasonView(cap, "2-3", 1, progress, "2027-06-01", { modeOf: write }).state,
    "waiting",
    "it does not run out",
  );
  assert.equal(
    C.seasonView(cap, "4-5", 1, progress, "2027-06-01", {}).state,
    "sealed",
    "no capsule for another band",
  );
  // A sentence written before the sealing never counts.
  const early = {
    start: START,
    done: {
      "s1-01": { t: "2026-09-07T10:00:00Z", stage: "independent", line: "Before the seal." },
    },
  };
  assert.equal(C.newestAlone(early, 1, "2026-09-08T14:00:00Z", write), null);
});

test("diff finder: only true differences, no ordinary words as links, no difference said plainly", () => {
  const like = C.diffSentences("I like dog", "My brother and I walk the dog every day.");
  assert.ok(
    !JSON.stringify(like.items).includes("like"),
    "'like' is an ordinary word here, never a new link word",
  );
  const same = C.diffSentences("I like my dog.", "I like my cat.");
  assert.equal(same.none, true);
  assert.deepEqual(same.items, []);
  const link = C.diffSentences("I have a dog.", "I have a dog because he is kind.");
  assert.deepEqual(link.items.find((i) => i.kind === "link").words, ["because"]);
  const small = C.diffSentences("I have a dog today.", "I have a big dog today.");
  assert.ok(
    !small.items.some((i) => i.kind === "longer"),
    "one extra word is not a longer sentence",
  );
  const longer = C.diffSentences("I have a dog.", "I have a dog that runs fast at the park today.");
  const l = longer.items.find((i) => i.kind === "longer");
  assert.ok(l && l.to - l.from >= 3);
  // A worse second sentence reports nothing negative.
  const worse = C.diffSentences("I have a dog because he is kind.", "I have a dog.");
  assert.equal(worse.none, true);
});

test("diff finder: an error pattern is named only as found and not found; 'again' needs another earlier text", () => {
  const a = C.diffSentences("She go to school.", "She goes to school.");
  const e = a.items.find((i) => i.kind === "error");
  assert.ok(e, "the checker found sv-agree in the first sentence and not in the second");
  assert.equal(e.again, false);
  assert.equal(e.in, "before");
  const b = C.diffSentences("She go to school.", "She goes to school.", ["He go home."]);
  assert.equal(b.items.find((i) => i.kind === "error").again, true);
  const kept = C.diffSentences("She go to school.", "She go to school with me.");
  assert.ok(
    !kept.items.some((i) => i.kind === "error"),
    "an error still present is not reported as fixed",
  );
});

test("segments: text is cut at spans and a script in a sentence stays text", () => {
  const evil = "<img src=x onerror=alert(1)> I like dog";
  const cuts = C.segments(evil, [
    { start: 0, end: 5 },
    { start: 3, end: 9 },
    { start: 400, end: 500 },
  ]);
  assert.equal(cuts.map((c) => c.text).join(""), evil);
  assert.deepEqual(
    cuts.map((c) => c.mark),
    [true, false],
  );
  assert.deepEqual(C.segments("abc", []), [{ text: "abc", mark: false }]);
});

test("capsule record: only text is kept, bad shapes are dropped", () => {
  const dirty = {
    bands: {
      "4-5": {
        text: "ok",
        t: "2026-09-08T00:00:00Z",
        opened: {
          1: { id: "s1-02", line: "x", t: "t", at: "a", audio: "blob" },
          9: { line: "bad", t: "t" },
        },
        audio: "x",
      },
      "6-8": { text: "", t: "" },
      "2-3": 5,
    },
  };
  const clean = C.cleanCapsule(dirty);
  assert.deepEqual(Object.keys(clean.bands), ["4-5"]);
  assert.deepEqual(Object.keys(clean.bands["4-5"].opened), ["1"]);
  assert.ok(!JSON.stringify(clean).includes("blob"));
});

test("My Year: the learner's own picks come first, else sentences written alone on the strong path; no ranking", () => {
  const done = {
    "s1-01": { t: "2026-09-08T10:00:00Z", stage: "independent", path: "strong", line: "One." },
    "s1-02": { t: "2026-09-09T10:00:00Z", stage: "supported", path: "strong", line: "Helped." },
    "s1-03": { t: "2026-09-10T10:00:00Z", stage: "independent", path: "weak", line: "Weak." },
    "s1-04": {
      t: "2026-09-11T10:00:00Z",
      stage: "independent",
      path: "strong",
      spoken: true,
      line: "Spoken.",
    },
    "s1-05": { t: "2026-09-12T10:00:00Z", stage: "independent", path: "strong", line: "Five." },
  };
  assert.deepEqual(
    B.sentencePicks(done, [], "4-5").map((x) => x.id),
    ["s1-01", "s1-05"],
  );
  assert.deepEqual(
    B.sentencePicks(done, ["4-5/s1-02", "4-5/s1-03", "6-8/s1-01"], "4-5").map((x) => x.id),
    ["s1-02", "s1-03"],
  );
  const many = Object.fromEntries(
    Array.from({ length: 20 }, (_, i) => [
      `s1-${String(i + 1).padStart(2, "0")}`,
      {
        t: `2026-09-${String(i + 1).padStart(2, "0")}T10:00:00Z`,
        stage: "independent",
        path: "strong",
        line: `Line ${i}`,
      },
    ]),
  );
  assert.equal(B.sentencePicks(many, [], "4-5").length, B.FALLBACK_PICKS);
});

test("My Year: pages are counted from the content, the cover and the closing page always exist, and a source can add pages", () => {
  const picks = Array.from({ length: 9 }, (_, i) => ({
    id: `s1-${String(i + 1).padStart(2, "0")}`,
    line: "x",
    alone: true,
  }));
  const gold = Array.from({ length: 7 }, (_, i) => ({ w: `w${i}` }));
  const pages = B.bookPages({
    name: "Sam",
    band: "4-5",
    picks,
    gold,
    postcards: [{ season: 1 }],
    capsules: [{ season: 1 }],
    extras: [{ title: ["A", "B"], html: "" }],
    facts: { done: 9, alone: 9, gold: 7 },
  });
  const kinds = pages.map((p) => p.kind);
  assert.equal(kinds[0], "cover");
  assert.equal(kinds.at(-1), "end");
  assert.equal(kinds.filter((k) => k === "sentences").length, 3);
  assert.equal(kinds.filter((k) => k === "words").length, 2);
  assert.equal(pages.length, 1 + 3 + 2 + 1 + 1 + 1 + 1);
  const empty = B.bookPages({
    name: "Sam",
    band: "4-5",
    picks: [],
    gold: [],
    facts: { done: 0, alone: 0, gold: 0 },
  });
  assert.deepEqual(
    empty.map((p) => p.kind),
    ["cover", "end"],
  );
  B.addBookSource(async () => []);
  assert.equal(B.bookSources.size, 1);
});

test("My Year: long sentences get fewer to a sheet and every sentence still appears once", () => {
  const long = (i) => ({ id: `s1-${String(i + 1).padStart(2, "0")}`, line: "w".repeat(600) });
  const items = Array.from({ length: 12 }, (_, i) => long(i));
  const pages = B.packLines(items);
  assert.ok(
    pages.every((p) => p.reduce((n, x) => n + x.line.length, 0) <= B.PAGE_CHARS || p.length === 1),
  );
  assert.equal(pages.flat().length, 12);
  assert.deepEqual(B.packLines([]), []);
  const fit = B.fitPicks(items.slice(0, 5));
  assert.ok(fit.length >= 1 && fit.length <= B.CLASS_MAX_LINES);
  assert.deepEqual(
    fit.map((x) => x.id),
    items
      .slice(0, 5)
      .slice(-fit.length)
      .map((x) => x.id),
    "the newest ones, in story order",
  );
});

test("class book: one page per student after the cover, and the demo class is labelled as an example", () => {
  const eps = Array.from({ length: 12 }, (_, i) => ({
    id: `s1-${String(i + 1).padStart(2, "0")}`,
    line: { mode: "write", samples: { strong: `Strong ${i}.` } },
    words: [{ w: `w${i}`, es: "x", def: ["d", "d"], ex: "e", pic: "book" }],
  }));
  const students = B.demoStudents(eps);
  assert.equal(students.length, 4);
  assert.ok(students.every((s) => s.demo && s.name.startsWith("Example: ")));
  const pages = B.classPages({ students, band: "4-5", stones: 0, sessions: 0, demo: true });
  assert.equal(pages.length, 1 + students.length);
  assert.equal(pages[0].kind, "classcover");
});

test("the time capsule keeps text only and sends nothing: no network or audio calls in its modules", async () => {
  const { readFileSync } = await import("node:fs");
  for (const f of ["capsule.js", "capsule-ui.js", "book.js"]) {
    const src = readFileSync(
      new URL(`../access-practice-lab/src/bridge-city/${f}`, import.meta.url),
      "utf8",
    );
    assert.ok(
      !/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|MediaRecorder/.test(
        src.replace(/loadSeason|loadEpisode/g, ""),
      ),
      `${f} makes no request`,
    );
  }
});
