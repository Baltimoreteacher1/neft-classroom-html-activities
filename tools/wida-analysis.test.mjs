// Tests for WIDA Practice Tests analysis (src/wida/analysis.js) and attempt history (src/wida/history.js).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PREFIX } from "../access-practice-lab/src/store.js";
import {
  analyzeWriting,
  KEY_USE_LABELS,
  KEY_USES,
  keyUseBreakdown,
  levelBreakdown,
  nextPracticeMoves,
} from "../access-practice-lab/src/wida/analysis.js";
import {
  levelsFor,
  quickRouteFor,
  routeFor,
  standardBreakdown,
} from "../access-practice-lab/src/wida/engine.js";
import {
  archiveAttempt,
  clearHistory,
  growthSummary,
  loadHistory,
  MAX_HISTORY,
} from "../access-practice-lab/src/wida/history.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(readFileSync(join(ROOT, rel), "utf8"));

const form68 = {
  listening: readJson("access-practice-lab/content/wida/6-8/listening.json"),
  reading: readJson("access-practice-lab/content/wida/6-8/reading.json"),
  speaking: readJson("access-practice-lab/content/wida/6-8/speaking.json"),
  writing: readJson("access-practice-lab/content/wida/6-8/writing.json"),
};

/** Answer every item on a routed domain's path; `right(item, folder)` picks right vs wrong. */
function runRouted(form, domain, right) {
  const answers = {};
  for (let guard = 0; guard < 20; guard += 1) {
    const r = routeFor(form, domain, answers);
    let added = false;
    for (const f of r.folders) {
      for (const it of f.items) {
        if (answers[it.id] == null) {
          if (right(it, f)) {
            answers[it.id] = it.answer;
          } else if (it.type === "multi") {
            const wrongIds = it.options.map((o) => o.id).filter((id) => !it.answer.includes(id));
            answers[it.id] =
              wrongIds.length >= 2 ? wrongIds.slice(0, 2) : [wrongIds[0], it.answer[0]];
          } else {
            answers[it.id] = it.options.find((o) => o.id !== it.answer).id;
          }
          added = true;
        }
      }
    }
    if (!added) return answers;
  }
  throw new Error("route never settled");
}

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

// ── 1. KEY_USE_LABELS ────────────────────────────────────────────────────────
for (const ku of KEY_USES) {
  assert.ok(Array.isArray(KEY_USE_LABELS[ku]), `missing tuple for ${ku}`);
  assert.equal(KEY_USE_LABELS[ku].length, 2, `bilingual tuple for ${ku}`);
  assert.ok(KEY_USE_LABELS[ku][0] && KEY_USE_LABELS[ku][1], `non-empty EN/ES for ${ku}`);
}

// ── 2. keyUseBreakdown & levelBreakdown ──────────────────────────────────────
assert.deepEqual(keyUseBreakdown(form68, {}), []);
assert.deepEqual(levelBreakdown(form68, {}), []);

const lAnswers = runRouted(
  form68,
  "listening",
  (it) => it.keyUse === "inform" || it.targetLevel <= 2,
);
const rAnswers = runRouted(
  form68,
  "reading",
  (it) => it.keyUse !== "explain" && it.targetLevel <= 3,
);
const sampleRec = {
  cluster: "6-8",
  domains: {
    listening: { answers: lAnswers, done: true },
    reading: { answers: rAnswers, done: true },
  },
};

const kuRows = keyUseBreakdown(form68, sampleRec);
assert.ok(kuRows.length > 0, "should produce keyUse breakdown rows");
assert.ok(
  kuRows.every((row) => row.total > 0 && row.pct === Math.round((row.right / row.total) * 100)),
);
// Canonical order check
const kuIndices = kuRows.map((row) => KEY_USES.indexOf(row.keyUse));
assert.deepEqual(
  kuIndices,
  [...kuIndices].sort((a, b) => a - b),
  "keyUseBreakdown must follow canonical order",
);

const lvRows = levelBreakdown(form68, sampleRec);
assert.ok(lvRows.length >= 3, "should span multiple target levels");
assert.deepEqual(
  lvRows.map((r) => r.level),
  [...lvRows.map((r) => r.level)].sort((a, b) => a - b),
  "levelBreakdown must be sorted ascending",
);
assert.ok(lvRows.every((r) => r.level >= 1 && r.level <= 5 && r.total > 0));

// Off-route answers must be ignored in both breakdowns.
const offRouteItem = form68.listening.folders.find((f) => f.stage === 3 && f.level === "C")
  .items[0];
const weakRec = {
  cluster: "6-8",
  domains: {
    listening: {
      answers: {
        ...runRouted(form68, "listening", () => false),
        [offRouteItem.id]: offRouteItem.answer,
      },
      done: true,
    },
  },
};
const weakKu = keyUseBreakdown(form68, weakRec);
assert.ok(
  weakKu.every((r) => r.right === 0),
  "off-route right answer must not count in keyUseBreakdown",
);
const weakLv = levelBreakdown(form68, weakRec);
assert.ok(
  weakLv.every((r) => r.right === 0),
  "off-route right answer must not count in levelBreakdown",
);

/** Answer every item on a Quick Check route (3 folders). */
function runQuick(form, domain, right) {
  const answers = {};
  for (let guard = 0; guard < 10; guard += 1) {
    const r = quickRouteFor(form, domain, answers);
    let added = false;
    for (const f of r.folders)
      for (const it of f.items)
        if (answers[it.id] == null) {
          answers[it.id] = right(it) ? it.answer : it.options.find((o) => o.id !== it.answer).id;
          added = true;
        }
    if (!added) return { answers, route: quickRouteFor(form, domain, answers) };
  }
  throw new Error("quick route never settled");
}

// ── 2b. A Quick Check record is read back on its own short route ─────────────
// Quick Check is 3 folders / 9 items. The report's levels and breakdowns must read that route, not the
// full 8–10 folder route, or a short check reports the wrong folders and a wrong level.
const quick = runQuick(form68, "listening", () => true);
assert.equal(quick.route.complete, true);
assert.equal(quick.route.folders.length, 3);
assert.equal(Object.keys(quick.answers).length, 9);

const quickRec = {
  cluster: "6-8",
  domains: { listening: { answers: quick.answers, mode: "quick", done: true } },
};
const quickLevel = levelsFor(form68, quickRec).listening;
assert.equal(typeof quickLevel, "number");
assert.ok(
  quickLevel > 4,
  `all-correct Quick Check should estimate a high level, got ${quickLevel}`,
);

const quickByLevel = levelBreakdown(form68, quickRec);
assert.equal(
  quickByLevel.reduce((n, r) => n + r.total, 0),
  9,
  "a Quick Check record must count its 9 items, not the full route's",
);
assert.ok(quickByLevel.every((r) => r.right === r.total));

const quickByStd = standardBreakdown(form68, quickRec);
assert.equal(
  quickByStd.reduce((n, r) => n + r.total, 0),
  9,
);

// The same answers read as a full-test record would drop most items: the modes are not interchangeable.
const fullRec = { cluster: "6-8", domains: { listening: { answers: quick.answers, done: true } } };
assert.ok(
  levelBreakdown(form68, fullRec).reduce((n, r) => n + r.total, 0) < 9,
  "the full route must not be used to read a Quick Check record",
);

// ── 3. analyzeWriting against real Grade 6–8 tasks & anchors ─────────────────
const seedTaskA = form68.writing.tierA.find((t) => t.id === "68-w-a3");
const iceTaskA = form68.writing.tierA.find((t) => t.id === "68-w-a4");
const waterTaskA = form68.writing.tierA.find((t) => t.id === "68-w-a5");

// Short / empty text (< 3 words) -> suggestedLevel === null.
const emptyAnalysis = analyzeWriting("  ", iceTaskA);
assert.equal(emptyAnalysis.words, 0);
assert.equal(emptyAnalysis.sentences, 0);
assert.equal(emptyAnalysis.suggestedLevel, null);
assert.ok(emptyAnalysis.tips.length === 1 && emptyAnalysis.tips[0].length === 2);

const tinyAnalysis = analyzeWriting("Ice melted.", iceTaskA);
assert.equal(tinyAnalysis.words, 2);
assert.equal(tinyAnalysis.suggestedLevel, null);

// HTML stripping without DOM dependency.
const htmlInput =
  "<p>With the shade <strong>open</strong>, the ice melted &amp; the thermometer went from 0 to 9 degrees.</p><br/><p>With the shade closed, it went to 3 degrees&nbsp;because less sunlight came in.</p>";
const htmlAnalysis = analyzeWriting(htmlInput, iceTaskA);
assert.ok(
  htmlAnalysis.words >= 28,
  `expected >= 28 words after HTML strip, got ${htmlAnalysis.words}`,
);
assert.equal(htmlAnalysis.sentences, 2);
assert.ok(htmlAnalysis.wordBankUsed.includes("open"));
assert.ok(htmlAnalysis.wordBankUsed.includes("melted"));
assert.ok(htmlAnalysis.wordBankUsed.includes("thermometer"));
assert.ok(htmlAnalysis.connectorsUsed.includes("because"));
assert.deepEqual(htmlAnalysis.numbersCited, ["0", "9", "3"]);

// Specific tips when missing connectors & numbers.
const noConnOrNums = analyzeWriting(
  "The ice by the open window melted into water. The ice by the closed window stayed cold and did not melt much today.",
  iceTaskA,
);
assert.equal(noConnOrNums.connectorsUsed.length, 0);
assert.equal(noConnOrNums.numbersCited.length, 0);
assert.equal(noConnOrNums.tips.length, 2);
assert.ok(
  noConnOrNums.tips.some(([en]) => /because|so/i.test(en)),
  "should suggest cause-and-effect connector for explain task",
);
assert.ok(
  noConnOrNums.tips.some(([en]) => /numbers/i.test(en)),
  "should suggest citing numbers when task has stimulus/picture numbers",
);

// Verify ALL Tier A tasks: Level 3 >= Level 2 >= Level 1 (and bounded to anchor keys).
for (const task of form68.writing.tierA) {
  const r1 = analyzeWriting(task.anchors["1"], task);
  const r2 = analyzeWriting(task.anchors["2"], task);
  const r3 = analyzeWriting(task.anchors["3"], task);
  assert.ok(
    r1.suggestedLevel >= 1 && r1.suggestedLevel <= 3,
    `${task.id} L1 out of bounds: ${r1.suggestedLevel}`,
  );
  assert.ok(
    r2.suggestedLevel >= 1 && r2.suggestedLevel <= 3,
    `${task.id} L2 out of bounds: ${r2.suggestedLevel}`,
  );
  assert.ok(
    r3.suggestedLevel >= 1 && r3.suggestedLevel <= 3,
    `${task.id} L3 out of bounds: ${r3.suggestedLevel}`,
  );
  assert.ok(
    r3.suggestedLevel >= r2.suggestedLevel && r2.suggestedLevel >= r1.suggestedLevel,
    `${task.id} expected L3 >= L2 >= L1, got ${r3.suggestedLevel}, ${r2.suggestedLevel}, ${r1.suggestedLevel}`,
  );
  assert.ok(
    r3.suggestedLevel > r1.suggestedLevel,
    `${task.id} expected L3 > L1, got ${r3.suggestedLevel} vs ${r1.suggestedLevel}`,
  );
  assert.ok(r1.wordBankTotal > 0, `${task.id} should extract word bank`);
  assert.ok(r3.tips.length >= 1 && r3.tips.length <= 2, `${task.id} should return 1-2 tips`);
}

// Verify ALL Tier B/C tasks: Level 5 >= Level 4 >= Level 3 (and bounded to anchor keys 3..5).
for (const task of form68.writing.tierBC) {
  const r3 = analyzeWriting(task.anchors["3"], task);
  const r4 = analyzeWriting(task.anchors["4"], task);
  const r5 = analyzeWriting(task.anchors["5"], task);
  assert.ok(
    r3.suggestedLevel >= 3 && r3.suggestedLevel <= 5,
    `${task.id} L3 out of bounds: ${r3.suggestedLevel}`,
  );
  assert.ok(
    r4.suggestedLevel >= 3 && r4.suggestedLevel <= 5,
    `${task.id} L4 out of bounds: ${r4.suggestedLevel}`,
  );
  assert.ok(
    r5.suggestedLevel >= 3 && r5.suggestedLevel <= 5,
    `${task.id} L5 out of bounds: ${r5.suggestedLevel}`,
  );
  assert.ok(
    r5.suggestedLevel >= r4.suggestedLevel && r4.suggestedLevel >= r3.suggestedLevel,
    `${task.id} expected L5 >= L4 >= L3, got ${r5.suggestedLevel}, ${r4.suggestedLevel}, ${r3.suggestedLevel}`,
  );
  assert.ok(
    r5.suggestedLevel > r3.suggestedLevel,
    `${task.id} expected L5 > L3, got ${r5.suggestedLevel} vs ${r3.suggestedLevel}`,
  );
}

// Check specific evidence numbers on Water and the Window Shade anchor 3.
const waterL3 = analyzeWriting(waterTaskA.anchors["3"], waterTaskA);
assert.ok(
  waterL3.numbersCited.includes("15") &&
    waterL3.numbersCited.includes("24") &&
    waterL3.numbersCited.includes("17"),
);
// Check sequence connectors on From Seed to Tree anchor 3.
const seedL3 = analyzeWriting(seedTaskA.anchors["3"], seedTaskA);
assert.ok(seedL3.connectorsUsed.includes("first") && seedL3.connectorsUsed.includes("finally"));
assert.ok(seedL3.connectorsUsed.includes("because"));

// Numbered pictures ("1 a seed… 2 a root…", "Picture 1:") are not data: a story or life-cycle task must not
// tell the student to cite numbers, while a task with measurements still does.
const asksForNumbers = (r) => r.tips.some(([en]) => /numbers/.test(en));
const plainStory =
  "First there is a seed in the soil. Next a root and a sprout grow. Then the leaves get bigger and bigger.";
assert.equal(analyzeWriting(plainStory, seedTaskA).numbersCited.length, 0);
assert.ok(
  !asksForNumbers(analyzeWriting(plainStory, seedTaskA)),
  "seed story must not ask for numbers",
);
const kiteTask = readJson("access-practice-lab/content/wida/2-3/writing.json").tierA.find(
  (t) => t.id === "23-w-a1",
);
assert.ok(
  !asksForNumbers(analyzeWriting(plainStory, kiteTask)),
  "'Picture 1:' labels are not data",
);
assert.ok(
  asksForNumbers(analyzeWriting(plainStory, iceTaskA)),
  "the ice task has real measurements to cite",
);
assert.ok(
  analyzeWriting("After 30 minutes it read 9 degrees.", iceTaskA).numbersCited.includes("9"),
);

// ── 4. nextPracticeMoves ─────────────────────────────────────────────────────
const VALID_ROUTES = [
  "/access-practice-lab/voice",
  "/access-practice-lab/write",
  "/access-practice-lab/reading",
  "/access-practice-lab/listen-for-clue",
  "/access-practice-lab/access-prep",
  "/access-practice-lab/language-labs",
  "/access-practice-lab/quest",
  "/access-practice-lab/wida-test/",
];

const moves = nextPracticeMoves(form68, sampleRec, "6-8");
assert.ok(moves.length >= 1 && moves.length <= 3, `expected 1-3 moves, got ${moves.length}`);
for (const m of moves) {
  assert.ok(m.id && m.domain && m.titleEn && m.titleEs && m.reasonEn && m.reasonEs && m.href);
  assert.ok(
    VALID_ROUTES.some((prefix) => m.href.startsWith(prefix)),
    `unexpected route href: ${m.href}`,
  );
}
// Uniqueness check
assert.equal(new Set(moves.map((m) => m.id)).size, moves.length);
assert.equal(new Set(moves.map((m) => m.href)).size, moves.length);

// Empty record still yields at least 1 helpful move.
const freshMoves = nextPracticeMoves(form68, {}, "6-8");
assert.ok(freshMoves.length >= 1 && freshMoves.length <= 3);

// ── 5. history.js: archiving, deduping, trimming, and growthSummary ──────────
// Safe in Node when storage is null/absent.
assert.deepEqual(loadHistory("6-8", null), []);
assert.equal(archiveAttempt("6-8", { cluster: "6-8", domains: {} }, form68, null), null);
clearHistory("6-8", null);

const mem = makeMemoryStorage();
const histKey = `${PREFIX}:wida:6-8:history`;

// Empty record is not archived.
assert.equal(archiveAttempt("6-8", { cluster: "6-8", domains: {} }, form68, mem), null);
assert.deepEqual(loadHistory("6-8", mem), []);

// First attempt archived with compact zero-PII shape.
const snap1 = archiveAttempt("6-8", weakRec, form68, mem);
assert.ok(snap1 && snap1.id && snap1.savedAt);
assert.equal(snap1.cluster, "6-8");
assert.ok(mem._map.has(histKey), `should store under ${histKey}`);
assert.equal(loadHistory("6-8", mem).length, 1);
assert.deepEqual(Object.keys(snap1).sort(), [
  "cluster",
  "composites",
  "domainsDone",
  "id",
  "levels",
  "savedAt",
  "tier",
]);

// Identical consecutive snapshot is deduplicated.
const snap1Dup = archiveAttempt("6-8", weakRec, form68, mem);
assert.equal(snap1Dup.id, snap1.id);
assert.equal(loadHistory("6-8", mem).length, 1);

// Second distinct attempt prepends newest first.
const strongRec = {
  cluster: "6-8",
  domains: {
    listening: { answers: runRouted(form68, "listening", () => true), done: true },
    reading: { answers: runRouted(form68, "reading", () => true), done: true },
    speaking: { tier: "BC", ratings: { "68-s-1-3": 4, "68-s-1-5": 5 }, done: true },
    writing: { tier: "BC", ratings: { "68-w-b3": 4, "68-w-b4": 5 }, done: true },
  },
};
const snap2 = archiveAttempt("6-8", strongRec, form68, mem);
const hist2 = loadHistory("6-8", mem);
assert.equal(hist2.length, 2);
assert.equal(hist2[0].id, snap2.id);
assert.equal(hist2[1].id, snap1.id);

// Growth summary comparing oldest vs newest archived attempt.
const gArchive = growthSummary(hist2);
assert.equal(gArchive.count, 2);
assert.ok(
  gArchive.deltas.listening > 2,
  `expected positive listening delta, got ${gArchive.deltas.listening}`,
);

// Growth summary comparing oldest archived attempt vs live currentLevels.
const syntheticHistory = [
  {
    id: "h2",
    savedAt: "2026-12-10T12:00:00Z",
    cluster: "6-8",
    levels: { listening: 3.4, reading: 3.6, speaking: 3.5, writing: 3.2 },
    composites: { overall: 3.4 },
    tier: "BC",
    domainsDone: ["listening", "reading", "speaking", "writing"],
  },
  {
    id: "h1",
    savedAt: "2026-12-01T12:00:00Z",
    cluster: "6-8",
    levels: { listening: 2.8, reading: 3.0, speaking: 3.0, writing: 2.6 },
    composites: { overall: 2.8 },
    tier: "A",
    domainsDone: ["listening", "reading", "speaking", "writing"],
  },
];
const gCurrent = growthSummary(syntheticHistory, {
  listening: 3.8,
  reading: 3.6,
  speaking: 3.5,
  writing: 3.4,
});
assert.equal(gCurrent.count, 2);
assert.equal(gCurrent.deltas.listening, 1);
assert.equal(gCurrent.deltas.reading, 0.6);
assert.equal(gCurrent.deltas.speaking, 0.5);
assert.equal(gCurrent.deltas.writing, 0.8);
assert.equal(gCurrent.deltas.overall, 0.7);

// Insufficient history returns empty deltas.
assert.deepEqual(growthSummary([]), { count: 0, deltas: {} });
assert.deepEqual(growthSummary([syntheticHistory[0]]), { count: 1, deltas: {} });

// Trimming to MAX_HISTORY (10).
clearHistory("6-8", mem);
assert.deepEqual(loadHistory("6-8", mem), []);
for (let i = 1; i <= MAX_HISTORY + 4; i += 1) {
  const recI = {
    cluster: "6-8",
    domains: {
      writing: {
        tier: "BC",
        ratings: {
          "68-w-b3": ((i - 1) % 5) + 1,
          "68-w-b4": (i % 5) + 1,
        },
        done: true,
      },
      speaking: {
        tier: "BC",
        ratings: { "68-s-1-3": i % 2 === 0 ? 4 : 3 },
        done: i % 3 === 0,
      },
    },
  };
  archiveAttempt("6-8", recI, form68, mem);
}
assert.equal(loadHistory("6-8", mem).length, MAX_HISTORY);

console.log("wida-analysis & history: ok (all assertions passed)");
