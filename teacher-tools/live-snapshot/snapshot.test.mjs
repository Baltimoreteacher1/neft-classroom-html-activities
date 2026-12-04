import assert from "node:assert/strict";
import {
  applyMoves,
  applyScores,
  autoGroups,
  averagePct,
  blankDraft,
  buildGroups,
  compareSnapshots,
  groupNames,
  normalizeCuts,
  normalizeDraft,
  normalizeStore,
  parseScoreLines,
  pctOf,
  previousSnapshot,
  rostersText,
  rowsFromRoster,
  scoreLabel,
  snapshotCsvRows,
  tierOf,
  toCsv,
} from "./snapshot-model.js";

const row = (id, name, extra = {}) => ({ id, name, wida: 0, lang: "", score: null, level: null, ...extra });

// percent + tiers (the original page: below 50 Support, 50 to 75 On-level, above 75 Extension)
assert.equal(pctOf(row("a", "A", { score: 3 }), "score", 4), 75);
assert.equal(pctOf(row("a", "A", { score: 1 }), "score", 4), 25);
assert.equal(pctOf(row("a", "A"), "score", 4), null, "no score yet is not zero");
assert.equal(pctOf(row("a", "A", { score: 0 }), "score", 4), 0, "a real zero is zero");
assert.deepEqual([1, 2, 3].map((level) => pctOf(row("a", "A", { level }), "level", 4)), [0, 50, 100]);
assert.deepEqual([25, 50, 75, 76, 100].map((p) => tierOf(p)), [0, 1, 1, 2, 2]);
assert.deepEqual(normalizeCuts([80, 40]), [40, 80]);
assert.deepEqual(normalizeCuts(["x"]), [50, 75]);
assert.deepEqual(normalizeCuts([-5, 300]), [0, 100]);

// level groups
const rows = [
  row("1", "Amina", { score: 1, wida: 2 }),
  row("2", "Bruno", { score: 3, wida: 4 }),
  row("3", "Chen", { score: 4, wida: 3 }),
  row("4", "Dalia", { score: 2, wida: 1 }),
  row("5", "Emre"),
];
const lvl = autoGroups({ rows, mode: "score", max: 4, groupMode: "level", cuts: [50, 75], size: 4 });
assert.deepEqual(lvl.assign, { 1: 0, 2: 1, 3: 2, 4: 1 }, "Dalia at exactly 50% is On-level; Emre has no score so is not grouped");
assert.equal(lvl.count, 3);
const groups = buildGroups({ rows, assign: lvl.assign, count: 3, mode: "score", max: 4 });
assert.deepEqual(groups.map((g) => g.map((r) => r.name)), [["Amina"], ["Dalia", "Bruno"], ["Chen"]], "sorted lowest first inside a group");
assert.deepEqual(applyMoves(lvl.assign, { 1: 2, 9: 1, 3: 7, 2: "x" }, 3), { 1: 2, 2: 1, 3: 2, 4: 1 }, "moves apply only to real students and real groups");

// mixed groups: every group gets a spread of WIDA levels
const class12 = Array.from({ length: 12 }, (_, i) => row(`s${i}`, `S${String(i).padStart(2, "0")}`, { wida: (i % 6) + 1, score: i % 5 }));
const mixed = autoGroups({ rows: class12, mode: "score", max: 4, groupMode: "mixed", cuts: [50, 75], size: 4 });
assert.equal(mixed.count, 3);
const mg = buildGroups({ rows: class12, assign: mixed.assign, count: 3, mode: "score", max: 4 });
assert.deepEqual(mg.map((g) => g.length), [4, 4, 4]);
const widaSum = mg.map((g) => g.reduce((a, r) => a + r.wida, 0));
assert.ok(Math.max(...widaSum) - Math.min(...widaSum) <= 3, `WIDA is balanced: ${widaSum}`);
for (const g of mg) {
  const w = g.map((r) => r.wida);
  assert.ok(Math.min(...w) <= 2 && Math.max(...w) >= 4, `each group mixes lower and higher WIDA levels: ${w}`);
}
const mixed7 = autoGroups({ rows: class12.slice(0, 7), mode: "score", max: 4, groupMode: "mixed", cuts: [50, 75], size: 4 });
assert.equal(mixed7.count, 2);
assert.equal(autoGroups({ rows: [], mode: "score", max: 4, groupMode: "mixed", cuts: [50, 75], size: 4 }).count, 1);

// averages and labels
assert.equal(averagePct(rows, "score", 4), 63);
assert.equal(averagePct([row("a", "A")], "score", 4), null);
assert.equal(scoreLabel(rows[1], "score", 4), "3/4 (75%)");
assert.equal(scoreLabel(row("a", "A", { level: 2 }), "level", 4), "Getting there");

// pasted scores
const parsed = parseScoreLines("Amina, 3\nBruno\t4\n\n2\nChen Li; 1\nGarcia, Ana, 4\nDalia, 9\nnope", 4);
assert.deepEqual(parsed.entries.map((e) => [e.name, e.score]), [["Amina", 3], ["Bruno", 4], [undefined, 2], ["Chen Li", 1], ["Garcia, Ana", 4]]);
assert.deepEqual(parsed.bad, ["Dalia, 9", "nope"], "above the maximum and non-numbers are reported, not guessed");
const applied = applyScores([row("1", "Amina"), row("2", "Bruno"), row("3", "Chen")], parsed.entries);
assert.equal(applied.rows[0].score, 3);
assert.equal(applied.rows[1].score, 4);
assert.equal(applied.rows[2].score, 2, "a bare number fills the next student with no score yet");
assert.equal(applied.added, 2, "unknown names are added: pasting works on an empty class too");
assert.equal(applied.rows.some((r) => "scoreSet" in r), false);
assert.equal(applyScores([], parseScoreLines("Ana, 2\nBo, 3", 4).entries).rows.length, 2);
assert.equal(parseScoreLines("80%", 100).entries[0].score, 80);

// roster rows keep results for the same name
const fromKit = rowsFromRoster([{ id: "k1", name: "amina", wida: 3, lang: "Arabic" }, { id: "k2", name: "Zed" }], [row("old", "Amina", { score: 4 })]);
assert.equal(fromKit[0].id, "old");
assert.equal(fromKit[0].score, 4);
assert.equal(fromKit[0].wida, 3);
assert.equal(fromKit[1].id, "k2");

// comparison
const snapA = { id: "a", date: "2026-12-01", savedAt: 1, title: "Exit ticket", mode: "score", max: 4, cuts: [50, 75], rows: [row("1", "Amina", { score: 1 }), row("2", "Bruno", { score: 4 }), row("3", "Chen", { score: 2 })] };
const snapB = { id: "b", date: "2026-12-03", savedAt: 2, title: "Exit ticket", mode: "score", max: 4, cuts: [50, 75], rows: [row("1", "amina", { score: 3 }), row("2", "Bruno", { score: 2 }), row("3", "Chen", { score: 2 }), row("4", "Dalia", { score: 4 })] };
const cmp = compareSnapshots(snapA, snapB);
assert.deepEqual(cmp.up.map((m) => [m.name, m.from, m.to]), [["amina", 0, 1]]);
assert.deepEqual(cmp.down.map((m) => [m.name, m.from, m.to]), [["Bruno", 2, 1]]);
assert.deepEqual(cmp.added, ["Dalia"]);
assert.equal(cmp.same.length, 1);
assert.equal(cmp.avgPrev, 58);
assert.equal(cmp.avgCur, 69);
assert.equal(cmp.delta, 11);
const other = { ...snapA, id: "c", title: "Vocabulary check", date: "2026-12-02", savedAt: 3 };
assert.equal(previousSnapshot([snapA, other, snapB], snapB).id, "a", "same title wins over a nearer date");
assert.equal(previousSnapshot([other, snapB], snapB).id, "c", "falls back to the latest earlier check");
assert.equal(previousSnapshot([snapB], snapB), null);

// text and csv
const names = groupNames("level", 3);
const text = rostersText({ title: "Exit ticket", date: "2026-12-03", names, groups, notes: ["Reteach the frame.", "", ""] });
assert.match(text, /^Exit ticket \(2026-12-03\)/);
assert.match(text, /SUPPORT \(1\):\nAmina\nPlan: Reteach the frame\./);
assert.match(text, /EXTENSION \(1\):\nChen/);
assert.deepEqual(groupNames("mixed", 2), ["Group 1", "Group 2"]);
const csv = snapshotCsvRows({ title: "Exit ticket", date: "d", mode: "score", max: 4, rows }, lvl.assign, names);
assert.equal(csv.length, 5, "header plus the four scored students");
assert.deepEqual(csv[1], ["Exit ticket", "d", "Amina", 2, "", "1/4 (25%)", 25, "Support"]);
assert.equal(toCsv([["=SUM(1)", 'a,"b"']]), `'=SUM(1),"a,""b"""\r\n`);

// stored data
assert.deepEqual(normalizeDraft(null), blankDraft());
const d = normalizeDraft({ title: "  Reading   check ", date: "bad", mode: "score", max: "5", rows: [{ id: "1", name: "A", wida: 9, level: 7, score: "3" }, { id: "1", name: "dup" }, { name: "" }], cuts: [90, 10], size: 99 });
assert.equal(d.title, "Reading check");
assert.equal(d.max, 5);
assert.equal(d.size, 12);
assert.deepEqual(d.cuts, [10, 90]);
assert.equal(d.rows.length, 1);
assert.deepEqual([d.rows[0].wida, d.rows[0].level, d.rows[0].score], [0, null, 3]);
const st = normalizeStore({ draft: d, snaps: [{ ...d, id: "s1", savedAt: 5 }, { nope: 1 }] });
assert.equal(st.snaps.length, 1);
assert.equal(st.snaps[0].savedAt, 5);
assert.equal(normalizeStore("junk").snaps.length, 0);

console.log("live snapshot model: all checks passed");
