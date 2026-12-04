import assert from "node:assert/strict";
import {
  balanceLabel,
  buildStudents,
  classDiffers,
  csvRows,
  equity,
  filterStudents,
  heard,
  history,
  matchStudents,
  mergeClass,
  normalizePrefs,
  normalizeStore,
  pickStudent,
  recordTally,
  shiftWeek,
  toCsv,
  undoTally,
  weekCsvRows,
  weekKey,
  weekRange,
} from "./participation-model.js";

const seq = (...vals) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};
const roster = buildStudents([
  { name: "Amina", wida: 2, lang: "Arabic" },
  { name: "Bruno", wida: 4, lang: "Portuguese" },
  { name: "Chen Li", wida: 3, lang: "Mandarin" },
  { name: "Dalia", wida: 1, lang: "Spanish" },
]);

// weeks
assert.equal(weekKey("2026-07-30T10:00:00"), weekKey("2026-07-27T08:00:00"));
assert.notEqual(weekKey("2026-07-30T10:00:00"), weekKey("2026-07-24T08:00:00"));
assert.equal(weekKey("2026-07-30T10:00:00"), "2026-07-27");
assert.equal(shiftWeek("2026-07-27", -1), "2026-07-20");
assert.equal(shiftWeek("2026-12-28", 1), "2027-01-04");
assert.deepEqual(weekRange("2026-07-27", 3), ["2026-07-13", "2026-07-20", "2026-07-27"]);

// stored data: old shape still reads, junk is dropped
const old = normalizeStore({ "2026-07-27": { a: { spoke: 3, wrote: 1, last: 5 } }, junk: 1, "2026-07-20": 4 });
assert.deepEqual(Object.keys(old), ["2026-07-27"]);
assert.equal(heard(old, "2026-07-27", "a"), 4);
assert.equal(heard(old, "2026-07-27", "zzz"), 0);
assert.equal(heard({}, "2026-07-27", "a"), 0);

// tally + undo
const store = {};
const r1 = recordTally(store, "w", "a", "spoke", { domain: "speaking", now: 10 });
recordTally(store, "w", "a", "wrote", { domain: "writing", now: 20 });
const r3 = recordTally(store, "w", "a", "pass", { now: 30 });
assert.deepEqual(store.w.a, { spoke: 1, wrote: 1, last: 20, pass: 1, dom: { speaking: 1, writing: 1 } });
assert.equal(heard(store, "w", "a"), 2, "a pass is not being heard from");
undoTally(store, r3);
assert.equal(store.w.a.pass, undefined, "undo takes back the last tally");
assert.equal(store.w.a.wrote, 1);
undoTally(store, r1);
assert.equal(store.w.a, undefined, "stack order: undoing the first tally of a student removes the entry");
const fresh = {};
const rec = recordTally(fresh, "w", "b", "spoke");
undoTally(fresh, rec);
assert.equal(fresh.w.b, undefined);

// picker
const counts = { [roster[0].id]: 4, [roster[1].id]: 0, [roster[2].id]: 1, [roster[3].id]: 0 };
const heardOf = (id) => counts[id];
const least = (rng, excluded) => pickStudent({ mode: "least", students: roster, heardOf, excluded, rng });
assert.equal(least(() => 0).name, "Bruno");
assert.equal(least(() => 0.99).name, "Dalia", "least: only the two silent students are in the pool");
assert.equal(least(() => 0, new Set([roster[1].id, roster[3].id])).name, "Chen Li", "next tier once the silent are out");
assert.equal(pickStudent({ mode: "least", students: roster, heardOf, excluded: new Set(roster.map((s) => s.id)) }), null);
const weighted = (r) => pickStudent({ mode: "weighted", students: roster, heardOf, rng: () => r }).name;
assert.equal(weighted(0.2), "Bruno");
assert.equal(weighted(0.9999), "Dalia");
let seen = 0;
for (let i = 0; i < 400; i++) if (weighted(i / 400) === "Amina") seen++;
assert.ok(seen > 0 && seen < 30, `weighted: the most-heard student can come up, rarely (${seen}/400)`);
const round = new Set();
for (let i = 0; i < 4; i++) {
  const s = pickStudent({ mode: "round", students: roster, heardOf, excluded: round, rng: seq(0.1, 0.9, 0.5) });
  assert.ok(!round.has(s.id), "round: no repeats");
  round.add(s.id);
}
assert.equal(round.size, 4);

// equity
assert.equal(equity([]).reach, 0);
assert.equal(equity([0, 0, 0]).balance, null);
assert.equal(equity([0, 0, 0]).notReached, 3);
assert.equal(equity([2, 2, 2, 2]).balance, 100);
assert.equal(equity([2, 2, 2, 2]).reach, 100);
const skew = equity([9, 0, 0, 0]);
assert.ok(skew.balance < 30, `one voice carries the room: ${skew.balance}`);
assert.equal(skew.topShare, 100);
assert.equal(skew.reach, 25);
assert.ok(equity([3, 2, 2, 3]).balance >= 90);
assert.equal(balanceLabel(null), "No tallies yet");
assert.equal(balanceLabel(80), "Spread well");
assert.match(balanceLabel(20), /few voices/);
const hist = history({ "2026-07-27": { [roster[0].id]: { spoke: 2 } } }, roster, "2026-07-27", 2);
assert.deepEqual(hist.map((h) => [h.week, h.total, h.reach]), [["2026-07-20", 0, 0], ["2026-07-27", 2, 25]]);

// roster
assert.deepEqual(buildStudents([{ name: " Amina " }, { name: "amina" }, { name: "" }]).map((s) => s.name), ["Amina"]);
const arabic = buildStudents([{ name: "سارة" }, { name: "علي" }]);
assert.equal(new Set(arabic.map((s) => s.id)).size, 2, "non-Latin names get distinct ids");
const again = buildStudents([{ name: "Bruno" }, { name: "Eve" }], roster);
assert.equal(again[0].id, roster[1].id, "a name already on the list keeps its id, so its tally survives");
assert.equal(again[0].wida, 4, "and its WIDA level");
const kit = [
  { id: "k1", name: "Amina", wida: 3, lang: "Arabic" },
  { id: "k2", name: "Farah", wida: 2, lang: "Arabic" },
];
const merged = mergeClass(roster, kit);
assert.equal(merged.added, 1);
assert.equal(merged.students.find((s) => s.name === "Amina").id, roster[0].id);
assert.equal(merged.students.find((s) => s.name === "Amina").wida, 3, "WIDA level refreshed from the class list");
assert.equal(merged.students.length, 5, "merge never removes");
assert.equal(classDiffers(roster, kit), true);
assert.equal(classDiffers(merged.students, kit), false);

// quick tally matching
assert.deepEqual(matchStudents(roster, "2").map((s) => s.name), ["Bruno"]);
assert.deepEqual(matchStudents(roster, "9"), []);
assert.deepEqual(matchStudents(roster, "a").map((s) => s.name), ["Amina"]);
assert.deepEqual(matchStudents(roster, "li").map((s) => s.name), ["Chen Li"], "matches the start of any word in the name");
assert.deepEqual(matchStudents(buildStudents([{ name: "José" }]), "jos").map((s) => s.name), ["José"], "accents fold");
assert.deepEqual(matchStudents(roster, " "), []);

// filters
assert.deepEqual(filterStudents(roster, { wida: new Set([1, 2]) }).map((s) => s.name), ["Amina", "Dalia"]);
assert.deepEqual(filterStudents(roster, { lang: "spanish" }).map((s) => s.name), ["Dalia"]);
assert.equal(filterStudents(roster, {}).length, 4);

// prefs
assert.deepEqual(normalizePrefs(null, "d"), { pick: "least", domain: "", away: { d: [] } });
assert.equal(normalizePrefs({ pick: "bogus", domain: "reading", away: { d: ["a", 3] } }, "d").away.d.length, 1);
assert.equal(normalizePrefs({ pick: "weighted", away: { other: ["a"] } }, "d").away.d.length, 0, "away is for today only");

// csv
const s2 = { w: { [roster[0].id]: { spoke: 2, wrote: 1, last: 0, dom: { reading: 1 }, pass: 1 } } };
const rows = csvRows(s2, ["w"], roster);
assert.equal(rows.length, 2, "only students with a tally in long format");
assert.equal(rows[1][4], 2);
assert.equal(rows[1][8], 1);
assert.equal(weekCsvRows(s2, "w", roster).length, 5, "a one-week export lists every student, silent ones as zeros");
assert.equal(weekCsvRows(s2, "w", roster)[2][4], 0);
assert.equal(toCsv([["a,b", 'say "hi"', "=SUM(A1)", "x\ny"]]), `"a,b","say ""hi""",'=SUM(A1),"x\ny"\r\n`);

console.log("participation model: all checks passed");
