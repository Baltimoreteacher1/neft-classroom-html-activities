// Reliable change radar and claim check: pure logic. Expected values come from scipy (t, normal, Wilson, Welch).
import assert from "node:assert/strict";
import test from "node:test";
import { demoClass } from "../access-teacher/predictive/demo.js";
import { radar, wilson, zFor } from "../access-teacher/predictive/flagship-change.js";
import {
  checkClaim,
  groupChoices,
  meanInterval,
  parseClaim,
  welch,
} from "../access-teacher/predictive/flagship-claims.js";

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
const students = demoClass();

test("critical values and Wilson match scipy", () => {
  near(zFor(false), 1.959963984540054, 1e-6);
  near(zFor(true, 4), 2.497705474412374, 1e-6);
  const w = wilson(7, 12);
  near(w.lo, 0.31951131254954973, 1e-6);
  near(w.hi, 0.8067396863412435, 1e-6);
  assert.equal(wilson(0, 0), null);
});

test("mean interval and Welch match scipy", () => {
  const a = [30, 55, 12, 80, 41, 66];
  const b = [10, 25, -5, 40, 18];
  const m = meanInterval(a);
  near(m.mean, 47.333333333333336);
  near(m.lo, 21.357592931451954, 1e-5);
  near(m.hi, 73.30907373521472, 1e-5);
  near(m.p, 0.005413410640718652, 1e-6);
  const adj = meanInterval(a, 0.05 / 4);
  near(adj.lo, 8.833219607673925, 1e-4);
  const w = welch(a, b);
  near(w.df, 8.719016791069455, 1e-6);
  near(w.p, 0.04327374666940379, 1e-6);
  near(w.lo, 1.1246195074360443, 1e-4);
  near(w.hi, 58.342047159230624, 1e-4);
});

test("radar: classification follows change / sqrt(sem1^2 + sem2^2); SEM is 15 in the sample", () => {
  const r = radar(students, { span: "span" });
  const w = r.rows.find((x) => x.name === "Bao").cells.Writing;
  assert.equal(w.status, "up");
  near(w.seDiff, Math.hypot(15, 15), 1e-9);
  near(w.rci, w.change / Math.hypot(15, 15), 1e-9);
  const amara = r.rows.find((x) => x.name === "Amara").cells.Writing;
  assert.equal(amara.status, "noise");
  assert.ok(Math.abs(amara.rci) < 1.96);
  const kalani = r.rows.find((x) => x.name === "Kalani").cells.Writing;
  assert.equal(kalani.status, "down");
  assert.ok(
    r.summary.checks.some((c) => c.name === "Kalani" && c.domain === "Writing"),
    "fall against rising domains is flagged",
  );
});

test("radar: a newer score on another scale is left out and said so; counts add up", () => {
  const r = radar(students, { span: "span" });
  const camila = r.rows.find((x) => x.name === "Camila").cells.Writing;
  assert.match(camila.note, /different scale/);
  for (const d of r.domains) {
    const x = r.summary.byDomain[d];
    assert.equal(x.up + x.noise + x.down + x.untested + x.unavailable, students.length);
  }
});

test("strict mode widens every band and never adds a flag", () => {
  const a = radar(students, { strict: false });
  const b = radar(students, { strict: true });
  assert.ok(b.z > a.z);
  for (const [i, row] of a.rows.entries())
    for (const d of a.domains) {
      const x = row.cells[d];
      const y = b.rows[i].cells[d];
      if (x.band) assert.ok(y.band[1] - y.band[0] > x.band[1] - x.band[0]);
      if (y.status === "up" || y.status === "down") assert.equal(y.status, x.status);
    }
  assert.ok(b.summary.chanceFlags < a.summary.chanceFlags);
});

test("radar refuses without scale scores: levels only gives no change", () => {
  const lv = [
    {
      id: "L1",
      name: "Levels only",
      official: [
        {
          id: "a",
          year: "2021-22",
          assessment: "ACCESS",
          grade: 3,
          levels: { Writing: 2 },
          overall: 2,
        },
        {
          id: "b",
          year: "2022-23",
          assessment: "ACCESS",
          grade: 4,
          levels: { Writing: 4 },
          overall: 4,
        },
      ],
    },
  ];
  const c = radar(lv).rows[0].cells.Writing;
  assert.equal(c.status, "unavailable");
  assert.equal(c.change, undefined);
});

test("claim wording is parsed, causal words are caught", () => {
  assert.deepEqual(parseClaim("Writing grew because of our program"), {
    kind: "grew",
    domain: "Writing",
    causal: true,
    thisYear: false,
  });
  assert.equal(parseClaim("Every student improved in Speaking").kind, "everyone");
  assert.equal(parseClaim("Most kids grew in Reading this year").kind, "most");
  assert.equal(parseClaim("Group A outgrew Group B").kind, "outgrew");
});

test("claim check: sample Writing growth is careful (one off-scale score), causal wording stops", () => {
  const ok = checkClaim(students, { kind: "grew", domain: "Writing", span: "span" });
  assert.equal(ok.verdict, "careful");
  assert.ok(ok.interval.lo > 0);
  assert.match(ok.sentence, /does not show what caused/);
  const causal = checkClaim(students, {
    kind: "grew",
    domain: "Writing",
    span: "span",
    causal: true,
  });
  assert.equal(causal.verdict, "stop");
  assert.ok(causal.causalFixed);
  assert.doesNotMatch(causal.sentence, /because|program/i);
});

test("claim check: 'every student' and 'most' fail when 8 of 12 beat noise; multiple looks widen", () => {
  assert.equal(
    checkClaim(students, { kind: "everyone", domain: "Writing", span: "span" }).verdict,
    "stop",
  );
  const most = checkClaim(students, { kind: "most", domain: "Writing", span: "span" });
  assert.equal(most.verdict, "stop");
  assert.match(most.sentence, /8 of 12/);
  const one = checkClaim(students, { kind: "grew", domain: "Writing", span: "span" });
  const four = checkClaim(students, { kind: "grew", domain: "Writing", span: "span", looked: 4 });
  assert.ok(four.interval.hi - four.interval.lo > one.interval.hi - one.interval.lo);
});

test("claim check: tiny class stops, group claims need two groups and flag starting-score splits", () => {
  const tiny = checkClaim(students.slice(0, 3), { kind: "grew", domain: "Writing", span: "span" });
  assert.equal(tiny.gates.find((g) => g.id === "n").status, "stop");
  assert.equal(tiny.verdict, "stop");
  const g = groupChoices(students, {}, "Writing");
  assert.equal(g.length, 2);
  assert.equal(g[0].ids.length + g[1].ids.length, 12);
  const r = checkClaim(students, {
    kind: "outgrew",
    domain: "Writing",
    span: "last",
    groupA: g[0],
    groupB: g[1],
    groupSplit: "baseline",
  });
  assert.ok(r.gates.some((x) => x.id === "rtm"));
  assert.notEqual(r.verdict, "strong");
});
