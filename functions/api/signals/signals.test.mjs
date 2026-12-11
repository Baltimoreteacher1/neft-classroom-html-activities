/* Tests for /api/signals/*. The REAL handlers run against a REAL SQL engine (node:sqlite, the real migrations):
 * validation (allow-list, vocabulary, size, malformed), GPC and Do Not Track, the k-threshold on every route that
 * reads, the teacher gate, the CSV, and the 90-day roll-up. */
import assert from "node:assert/strict";
import test from "node:test";
import { d1, freshDb } from "../../../tools/privacy-d1-fake.mjs";
import { runRetention, rollupSignals } from "../../_lib/privacy/retention.js";
import { ACTIVITY_IDS } from "../../_lib/signals/allowlist.generated.js";
import { onRequest as eventRoute } from "./event.js";
import { onRequest as csvRoute } from "./export.csv.js";
import { onRequest as summaryRoute } from "./summary.js";

const KEY = "owner-secret-for-tests";
const LP = "lp:grades-2-3-reading-1";
const LAB = [...ACTIVITY_IDS].find((id) => id.startsWith("lab:"));
let ip = 0;
const world = () => {
  const sqlite = freshDb();
  return { sqlite, env: { DB: d1(sqlite), TEACHER_KEY: KEY } };
};
const addr = () => ({ "CF-Connecting-IP": `10.9.${Math.floor(++ip / 250)}.${ip % 250}` });

async function post(w, body, { headers = {}, raw } = {}) {
  const text = raw ?? JSON.stringify(body);
  const request = new Request("https://thelanguagepage.com/api/signals/event", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...addr(), ...headers },
    body: text,
  });
  return eventRoute({ request, env: w.env, params: {} });
}
async function get(w, route, query = "", key = KEY) {
  const request = new Request(`https://thelanguagepage.com/api/signals/${route}${query}`, {
    headers: { ...addr(), ...(key ? { "x-teacher-key": key } : {}) },
  });
  const fn = route === "summary" ? summaryRoute : csvRoute;
  return fn({ request, env: w.env, params: {} });
}
const rows = (w) => w.sqlite.prepare("SELECT * FROM activity_signal ORDER BY activity_id, event, step").all();
const ev = (id, event, step = 0) => [id, event, step];
const seed = (w, id, event, step, day, n) =>
  w.sqlite
    .prepare("INSERT INTO activity_signal (activity_id, event, step, day, n) VALUES (?,?,?,?,?)")
    .run(id, event, step, day, n);

test("a valid batch raises counters, merging identical events", async () => {
  const w = world();
  const res = await post(w, { events: [ev(LP, "start"), ev(LP, "start"), ev(LP, "step", 4), ev(LP, "hint", 4), ev(LP, "complete", 9)] });
  assert.equal(res.status, 204);
  const got = Object.fromEntries(rows(w).map((r) => [`${r.event}:${r.step}`, r.n]));
  assert.deepEqual(got, { "start:0": 2, "step:4": 1, "hint:4": 1, "complete:9": 1 });
  await post(w, { events: [ev(LP, "start")] });
  assert.equal(rows(w).find((r) => r.event === "start").n, 3);
});

test("refused whole: unknown id, unknown event, bad step, wrong shape, extra field", async () => {
  const w = world();
  const bad = [
    { events: [ev("lp:not-a-real-set", "start")] },
    { events: [ev("teacher:anything", "start")] },
    { events: [ev(LP, "click")] },
    { events: [ev(LP, "step", 10)] },
    { events: [ev(LP, "step", 1.5)] },
    { events: [ev(LP, "step", -1)] },
    { events: [ev(LP, "start", 3)] },
    { events: [ev(LP, "complete", 5)] },
    { events: [ev(LP, "step", 0)] },
    { events: [[LP, "start"]] },
    { events: [[LP, "start", 0, "extra"]] },
    { events: [{ id: LP, event: "start", step: 0 }] },
    { events: [] },
    { events: "start" },
    { events: [ev(LP, "start"), ev("lp:nope", "start")] },
    { events: [ev(LP, "start")], sessionId: "abc" },
    { events: [ev(LP, "start")], note: "free text" },
    [ev(LP, "start")],
  ];
  for (const body of bad) {
    const res = await post(w, body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  assert.equal(rows(w).length, 0, "a refused request writes nothing, even the valid events beside a bad one");
});

test("malformed and oversized bodies are refused", async () => {
  const w = world();
  assert.equal((await post(w, null, { raw: "{not json" })).status, 400);
  assert.equal((await post(w, null, { raw: '"a string"' })).status, 400);
  assert.equal((await post(w, null, { raw: "null" })).status, 400);
  const many = { events: Array.from({ length: 21 }, () => ev(LP, "start")) };
  assert.equal((await post(w, many)).status, 400, "more than 20 events");
  const big = { events: [ev(LP, "start")], pad: "x".repeat(3000) };
  assert.equal((await post(w, big)).status, 413, "over 2048 bytes");
  assert.equal(rows(w).length, 0);
});

test("Global Privacy Control and Do Not Track: accepted with 204, nothing counted", async () => {
  const w = world();
  for (const headers of [{ "Sec-GPC": "1" }, { DNT: "1" }]) {
    const res = await post(w, { events: [ev(LP, "start")] }, { headers });
    assert.equal(res.status, 204);
  }
  assert.equal(rows(w).length, 0);
  assert.equal((await post(w, { events: [ev(LP, "start")] }, { headers: { "Sec-GPC": "0", DNT: "0" } })).status, 204);
  assert.equal(rows(w).length, 1);
});

test("a request from another origin is refused; a same-origin or no-origin one is accepted", async () => {
  const w = world();
  assert.equal((await post(w, { events: [ev(LP, "start")] }, { headers: { Origin: "https://evil.example" } })).status, 403);
  assert.equal((await post(w, { events: [ev(LP, "start")] }, { headers: { Origin: "https://thelanguagepage.com" } })).status, 204);
  assert.equal(rows(w).length, 1);
});

test("only POST is accepted and no database means no error", async () => {
  const w = world();
  const getReq = new Request("https://thelanguagepage.com/api/signals/event", { headers: addr() });
  assert.equal((await eventRoute({ request: getReq, env: w.env, params: {} })).status, 405);
  const none = { env: {} };
  const request = new Request("https://thelanguagepage.com/api/signals/event", {
    method: "POST",
    headers: addr(),
    body: JSON.stringify({ events: [ev(LP, "start")] }),
  });
  assert.equal((await eventRoute({ request, ...none, params: {} })).status, 204);
});

test("the first request of a UTC day also rolls up day rows older than 90 days", async () => {
  const w = world();
  seed(w, LP, "start", 0, "2020-01-01", 5);
  await post(w, { events: [ev(LP, "start")] });
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) c FROM activity_signal WHERE day < '2021-01-01'").get().c, 0);
  assert.equal(w.sqlite.prepare("SELECT n FROM activity_signal_week").get().n, 5);
});

// ---- the owner's report ----------------------------------------------------------------------

const today = new Date().toISOString().slice(0, 10);

function busyDay(w, id, day, { start, complete, hint, quit }) {
  seed(w, id, "start", 0, day, start);
  seed(w, id, "complete", 9, day, complete);
  seed(w, id, "hint", 3, day, hint);
  seed(w, id, "quit", quit.step, day, quit.n);
}

test("the report is gated by the teacher key header, never the URL", async () => {
  const w = world();
  assert.equal((await get(w, "summary", "", "")).status, 401);
  assert.equal((await get(w, "summary", "", "wrong")).status, 401);
  assert.equal((await get(w, "summary", `?key=${KEY}`, "")).status, 401);
  assert.equal((await get(w, "export.csv", "", "wrong")).status, 401);
  const unset = { ...w, env: { DB: w.env.DB } };
  assert.equal((await get(unset, "summary")).status, 503);
  assert.equal((await get(w, "summary")).status, 200);
});

test("report query parameters are validated", async () => {
  const w = world();
  for (const q of ["?days=5", "?days=abc", "?sort=nope", "?granularity=hour"])
    assert.equal((await get(w, "summary", q)).status, 400, q);
  for (const q of ["?days=7", "?days=28", "?days=90", "?granularity=week", "?sort=hints-desc"])
    assert.equal((await get(w, "summary", q)).status, 200, q);
});

test("k-threshold: small activities and small days never appear, by id or by figure", async () => {
  const w = world();
  busyDay(w, LP, today, { start: 40, complete: 30, hint: 20, quit: { step: 4, n: 10 } });
  // Nine events in a day: below k, so its counts are not used and the activity is only counted as hidden.
  seed(w, LAB, "start", 0, today, 6);
  seed(w, LAB, "quit", 2, today, 3);
  const res = await (await get(w, "summary")).json();
  assert.equal(res.ok, true);
  assert.deepEqual(res.rows.map((r) => r.activityId), [LP]);
  assert.equal(res.hidden, 1);
  assert.equal(JSON.stringify(res).includes(LAB), false, "a hidden activity's id is not in the response");
  const csv = await (await get(w, "export.csv")).text();
  assert.equal(csv.includes(LAB), false);
  assert.equal(csv.split("\n")[1].startsWith(LP), true);
});

test("dashboard math: completion, hints per start, quit rate, drop-off step", async () => {
  const w = world();
  const d1day = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  busyDay(w, LP, today, { start: 40, complete: 30, hint: 20, quit: { step: 4, n: 6 } });
  busyDay(w, LP, d1day, { start: 60, complete: 30, hint: 40, quit: { step: 7, n: 12 } });
  seed(w, LP, "quit", 4, d1day, 4);
  // A third day with 5 events does not count: below k.
  seed(w, LP, "start", 0, new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10), 5);
  const { rows: out } = await (await get(w, "summary")).json();
  assert.equal(out.length, 1);
  const r = out[0];
  assert.equal(r.starts, 100);
  assert.equal(r.completes, 60);
  assert.equal(r.hints, 60);
  assert.equal(r.quits, 22);
  assert.equal(r.completionRate, 0.6);
  assert.equal(r.hintsPerStart, 0.6);
  assert.equal(r.quitRate, 0.22);
  assert.equal(r.dropOffStep, 7, "step 4 has 6 + 4 quits, step 7 has 12: the most common is 7");
});

test("one address cannot flood the endpoint: the in-memory limiter answers 429", async () => {
  const w = world();
  const headers = { "CF-Connecting-IP": "10.250.0.1" };
  const request = () =>
    new Request("https://thelanguagepage.com/api/signals/event", {
      method: "POST",
      headers,
      body: JSON.stringify({ events: [ev(LP, "start")] }),
    });
  let limited = 0;
  for (let i = 0; i < 60; i++) if ((await eventRoute({ request: request(), env: w.env, params: {} })).status === 429) limited++;
  assert.ok(limited >= 15, `expected the limiter to engage, got ${limited}`);
});

test("roll-up: old days become Monday-of-week rows, new days stay, running twice changes nothing", async () => {
  const w = world();
  const now = Date.UTC(2026, 11, 2); // 2026-12-02
  seed(w, LP, "start", 0, "2026-06-03", 4); // a Wednesday: week of Monday 2026-06-01
  seed(w, LP, "start", 0, "2026-06-05", 6); // Friday, same week
  seed(w, LP, "start", 0, "2026-06-08", 2); // next Monday
  seed(w, LP, "start", 0, "2026-11-20", 9); // within 90 days: stays
  const first = await rollupSignals(w.env.DB, now);
  assert.equal(first.rolledUp, 3);
  const weeks = w.sqlite.prepare("SELECT week, n FROM activity_signal_week ORDER BY week").all();
  assert.deepEqual(weeks.map((r) => [r.week, r.n]), [["2026-06-01", 10], ["2026-06-08", 2]]);
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) c FROM activity_signal").get().c, 1);
  const second = await rollupSignals(w.env.DB, now);
  assert.equal(second.rolledUp, 0);
  seed(w, LP, "start", 0, "2026-06-04", 1); // a straggler for a week already archived is added, not replaced
  await rollupSignals(w.env.DB, now);
  assert.equal(w.sqlite.prepare("SELECT n FROM activity_signal_week WHERE week = '2026-06-01'").get().n, 11);
});

test("runRetention also rolls up signals and reports it; the weekly archive is readable with the same k rule", async () => {
  const w = world();
  const now = Date.UTC(2026, 11, 2);
  seed(w, LP, "start", 0, "2026-05-04", 30);
  seed(w, LP, "complete", 9, "2026-05-05", 20);
  seed(w, LAB, "start", 0, "2026-05-04", 4);
  const out = await runRetention(w.env, now);
  assert.equal(out.signals.rolledUp, 3);
  const res = await (await get(w, "summary", "?granularity=week")).json();
  assert.deepEqual(res.rows.map((r) => [r.activityId, r.starts, r.completes]), [[LP, 30, 20]]);
  assert.equal(res.hidden, 1, "4 starts in a week is below k");
});

test("a missing table (migration not applied) is reported, not thrown", async () => {
  const sqlite = freshDb();
  sqlite.exec("DROP TABLE activity_signal; DROP TABLE activity_signal_week;");
  const env = { DB: d1(sqlite), TEACHER_KEY: KEY };
  const res = await (await get({ env }, "summary")).json();
  assert.equal(res.available, false);
  const post503 = await post({ env }, { events: [ev(LP, "start")] });
  assert.equal(post503.status, 503);
  const out = await runRetention(env, Date.now());
  assert.equal(out.signals, null, "a missing signals table is not a retention failure");
});

test("the Home Echo opt-in id is accepted as complete events and counted like any activity", async () => {
  const w = world();
  const ECHO = "lp:home-echo";
  assert.ok(ACTIVITY_IDS.has(ECHO));
  const res = await post(w, { events: Array(3).fill(ev(ECHO, "complete", 9)) });
  assert.equal(res.status, 204);
  assert.deepEqual(
    rows(w).map((r) => [r.activity_id, r.event, r.step, r.n]),
    [[ECHO, "complete", 9, 3]],
  );
  // GPC still wins on the server side, even for an opt-in total.
  const w2 = world();
  await post(w2, { events: [ev(ECHO, "complete", 9)] }, { headers: { "Sec-GPC": "1" } });
  assert.deepEqual(rows(w2), []);
  // A look-alike id is still refused whole.
  const bad = await post(world(), { events: [ev("lp:home-echo-x", "complete", 9)] });
  assert.equal(bad.status, 400);
});
