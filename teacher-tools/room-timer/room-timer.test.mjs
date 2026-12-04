import assert from "node:assert/strict";
import {
  adjust, adjustStep, agendaPosition, agendaToText, agendaTotalMs, cleanStationConfig, createClock, elapsedMs,
  formatClock, isDone, parseAgenda, pause, remainingMs, reset, rotationTable, setDuration, start, stationFor,
  stationSteps, stepStartMs,
} from "./timer-logic.js";

// Formatting.
assert.equal(formatClock(0), "0:00");
assert.equal(formatClock(1), "0:01", "rounds up while time remains");
assert.equal(formatClock(5 * 60000), "5:00");
assert.equal(formatClock(61999, "down"), "1:01");
assert.equal(formatClock(3600000 + 65000), "1:01:05");
assert.equal(formatClock(-50), "0:00");

// Clock from timestamps, so it is correct after a throttled background tab.
let c = createClock(5 * 60000);
c = start(c, 1000);
assert.equal(remainingMs(c, 1000 + 60000), 4 * 60000);
c = pause(c, 1000 + 60000);
assert.equal(remainingMs(c, 999999999), 4 * 60000, "paused time does not move");
c = start(c, 500000);
assert.equal(elapsedMs(c, 500000 + 30000), 90000);
assert.equal(isDone(c, 500000 + 4 * 60000), true);
assert.equal(isDone(c, 500000 + 30000), false);
assert.equal(remainingMs(c, 500000 + 10 * 60000), 0, "never negative");
assert.equal(start(c, 123), c, "starting a running clock does nothing");
assert.deepEqual(reset(c), { durationMs: 300000, accumulatedMs: 0, startedAt: null });
assert.equal(setDuration(c, 2 * 60000).durationMs, 120000);

// Adjust: add a minute, remove a minute, never below what has already passed.
let r = start(createClock(120000), 0);
r = adjust(r, 60000, 30000);
assert.equal(r.durationMs, 180000);
r = adjust(r, -600000, 90000);
assert.equal(r.durationMs, 90000);
assert.equal(isDone(r, 90000), true);
assert.equal(adjust(createClock(0), 99999999999, 0).durationMs, 6 * 3600000);

// Agenda parsing.
const p = parseAgenda("5 Do Now\n2:30 Write\nShare, 3\n10m Practice\nPartner talk - 4 min\n\nbad line\n0 Nothing");
assert.deepEqual(p.steps.map((s) => [s.label, s.sec]), [["Do Now", 300], ["Write", 150], ["Share", 180], ["Practice", 600], ["Partner talk", 240]]);
assert.deepEqual(p.errors, ["bad line", "0 Nothing"]);
assert.equal(parseAgenda("0.5 Quick").steps[0].sec, 30);
assert.equal(parseAgenda("1 x").steps[0].label, "x");
assert.equal(parseAgenda("9999 Long").steps[0].sec, 3 * 3600, "capped");
assert.equal(agendaToText([{ label: "A", sec: 300 }, { label: "B", sec: 150 }]), "5 A\n2:30 B");
assert.deepEqual(parseAgenda(agendaToText(p.steps)).steps, p.steps, "round trip");

// Agenda position advances by itself.
const steps = [{ label: "A", sec: 60 }, { label: "B", sec: 120 }, { label: "C", sec: 30 }];
assert.equal(agendaTotalMs(steps), 210000);
assert.deepEqual(agendaPosition(steps, 0), { index: 0, stepRemainingMs: 60000, stepElapsedMs: 0, done: false });
assert.equal(agendaPosition(steps, 59999).index, 0);
assert.equal(agendaPosition(steps, 60000).index, 1);
assert.equal(agendaPosition(steps, 60000 + 119000).stepRemainingMs, 1000);
assert.equal(agendaPosition(steps, 180000).index, 2);
assert.equal(agendaPosition(steps, 210000).done, true);
assert.equal(agendaPosition(steps, 9e9).index, 2);
assert.equal(agendaPosition([], 100).done, false);
assert.equal(stepStartMs(steps, 2), 180000);
assert.equal(adjustStep(steps, 1, 60)[1].sec, 180);
assert.equal(adjustStep(steps, 2, -600)[2].sec, 5);

// Stations: (group + round) % N, every group visits every station exactly once.
for (const n of [2, 3, 4, 6, 10]) {
  for (let g = 0; g < n; g++) {
    const visited = new Set(Array.from({ length: n }, (_, round) => stationFor(g, round, n)));
    assert.equal(visited.size, n);
  }
  for (let round = 0; round < n; round++) {
    const used = new Set(Array.from({ length: n }, (_, g) => stationFor(g, round, n)));
    assert.equal(used.size, n, "no two groups share a station in a round");
  }
}
assert.equal(stationFor(1, 3, 4), 0);
const cfg = cleanStationConfig({ n: 4, minutes: 8, switchSec: 30, names: "Read, Write" });
assert.deepEqual(cfg.names, ["Read", "Write", "Station 3", "Station 4"]);
const ss = stationSteps(cfg);
assert.equal(ss.length, 7, "4 rounds plus 3 switches");
assert.deepEqual(ss.filter((s) => s.round !== null).map((s) => s.round), [0, 1, 2, 3]);
assert.equal(agendaTotalMs(ss), (4 * 480 + 3 * 30) * 1000);
assert.equal(stationSteps({ ...cfg, switchSec: 0 }).length, 4);
const table = rotationTable(cfg);
assert.deepEqual(table[0].stations, ["Read", "Write", "Station 3", "Station 4"]);
assert.deepEqual(table[1].stations, ["Write", "Station 3", "Station 4", "Read"]);
assert.equal(table[3].group, "D");
assert.equal(cleanStationConfig({ n: 99 }).n, 10);
assert.equal(cleanStationConfig({ n: 1 }).n, 2);
assert.equal(cleanStationConfig({ n: "x", minutes: "x" }).minutes, 8);
console.log("room-timer tests passed");
