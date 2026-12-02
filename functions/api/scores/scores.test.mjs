/* /api/scores: origin allowlist, body cap, validation, rate limit, teacher-gated listing, preflight.
 * The REAL handler runs against a REAL SQL engine (node:sqlite). */
import assert from "node:assert/strict";
import test from "node:test";
import { d1, freshDb } from "../../../tools/privacy-d1-fake.mjs";
import { corsHeaders, foreignOrigin, originAllowed } from "../../_lib/security/origin.js";
import { onRequest } from "./[[path]].js";

const KEY = "teacher-secret-for-tests";
let n = 0;
const ip = () => `10.20.${Math.floor(++n / 250)}.${n % 250}`;
const world = () => {
  const sqlite = freshDb();
  return { sqlite, env: { DB: d1(sqlite), TEACHER_KEY: KEY } };
};

async function call(w, path, { method = "GET", body, headers = {}, raw, address = ip() } = {}) {
  const init = { method, headers: { "CF-Connecting-IP": address, ...headers } };
  if (raw !== undefined) init.body = raw;
  else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers["Content-Type"] = "application/json";
  }
  const request = new Request(`https://eduwonderlab.com/api/scores${path}`, init);
  const params = { path: path.replace(/^\//, "").split("?")[0].split("/").filter(Boolean) };
  const res = await onRequest({ request, env: w.env, params });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {}
  return { status: res.status, headers: res.headers, body: parsed };
}

const EVENT = { gameId: "unit-3-smoothie", standard: "6.RP.A.3", level: 1, points: 10, correct: 1, total: 1 };
const rows = (w, table = "game_scores") => {
  try {
    return w.sqlite.prepare(`SELECT * FROM ${table}`).all();
  } catch {
    return []; // the handler creates its tables on first use
  }
};

test("an event from the site's own origin is stored", async () => {
  const w = world();
  const r = await call(w, "", {
    method: "POST",
    body: EVENT,
    headers: { Origin: "https://eduwonderlab.com" },
  });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.headers.get("access-control-allow-origin"), "https://eduwonderlab.com");
  assert.equal(r.headers.get("vary"), "Origin");
  assert.equal(rows(w).length, 1);
  assert.equal(rows(w)[0].game_id, "unit-3-smoothie");
});

test("a request with no Origin (same-origin fetch, beacon, server) is accepted", async () => {
  const w = world();
  assert.equal((await call(w, "", { method: "POST", body: EVENT })).status, 200);
});

test("allowed origins: site hosts, this project's previews, localhost; nothing else", () => {
  for (const ok of [
    "https://eduwonderlab.com",
    "https://www.eduwonderlab.com",
    "https://thelanguagepage.com",
    "https://www.thelanguagepage.com",
    "https://neft-classroom-html-activities.pages.dev",
    "https://abc123.neft-classroom-html-activities.pages.dev",
    "http://localhost:8788",
    "http://127.0.0.1:5173",
  ])
    assert.ok(originAllowed(ok), ok);
  for (const bad of [
    "https://evil.example",
    "https://eduwonderlab.com.evil.example",
    "https://evil-eduwonderlab.com",
    "http://eduwonderlab.com",
    "https://eduwonderlab.com:8443",
    "https://other-project.pages.dev",
    "https://neft-classroom-html-activities.pages.dev.evil.example",
    "https://sub.eduwonderlab.com",
    "null",
    "",
    "https://eduwonderlab.com/path",
  ])
    assert.ok(!originAllowed(bad), bad);
});

test("a foreign Origin on POST is refused with 403, stores nothing, and gets no CORS header", async () => {
  const w = world();
  for (const origin of ["https://evil.example", "null", "https://eduwonderlab.com.evil.example"]) {
    const r = await call(w, "", { method: "POST", body: EVENT, headers: { Origin: origin } });
    assert.equal(r.status, 403, origin);
    assert.equal(r.headers.get("access-control-allow-origin"), null);
  }
  const p = await call(w, "/progress", {
    method: "POST",
    body: EVENT,
    headers: { Origin: "https://evil.example" },
  });
  assert.equal(p.status, 403);
  assert.equal(rows(w).length, 0);
  assert.equal(rows(w, "game_progress").length, 0);
});

test("no response carries a wildcard Access-Control-Allow-Origin", async () => {
  const w = world();
  const responses = [
    await call(w, "/health"),
    await call(w, "", { method: "POST", body: EVENT }),
    await call(w, "", { method: "POST", body: EVENT, headers: { Origin: "https://evil.example" } }),
    await call(w, "", { method: "OPTIONS", headers: { Origin: "https://evil.example" } }),
    await call(w, "", { method: "OPTIONS", headers: { Origin: "https://eduwonderlab.com" } }),
    await call(w, "?gameId=unit-3-smoothie"),
    await call(w, "/nope"),
    await call(w, "", { method: "POST", raw: "{" }),
  ];
  for (const r of responses) assert.notEqual(r.headers.get("access-control-allow-origin"), "*");
  assert.equal(corsHeaders(new Request("https://x.test/"))["Access-Control-Allow-Origin"], undefined);
  assert.equal(foreignOrigin(new Request("https://x.test/")), false);
});

test("preflight: allowed origin gets the method and header lists, a foreign one gets 403 and none", async () => {
  const w = world();
  const ok = await call(w, "", { method: "OPTIONS", headers: { Origin: "http://localhost:8788" } });
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:8788");
  assert.match(ok.headers.get("access-control-allow-methods"), /POST/);
  assert.match(ok.headers.get("access-control-allow-headers"), /Content-Type/i);
  const bad = await call(w, "", { method: "OPTIONS", headers: { Origin: "https://evil.example" } });
  assert.equal(bad.status, 403);
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
  assert.equal(bad.headers.get("access-control-allow-methods"), null);
});

test("an oversize body is refused with 413, by header and while streaming", async () => {
  const w = world();
  const big = JSON.stringify({ ...EVENT, standard: "x".repeat(20_000) });
  const declared = await call(w, "", { method: "POST", raw: big, headers: { "Content-Length": String(big.length) } });
  assert.equal(declared.status, 413);
  assert.equal(declared.body.error, "payload-too-large");
  // A body that lies about its length: the reader stops at the cap.
  const lying = await call(w, "/progress", { method: "POST", raw: big, headers: { "Content-Length": "10" } });
  assert.ok([400, 413].includes(lying.status), String(lying.status));
  assert.equal(rows(w).length, 0);
  assert.equal(rows(w, "game_progress").length, 0);
});

test("bad payloads are 400: not JSON, not an object, missing or malformed gameId, object-valued fields", async () => {
  const w = world();
  const bad = [
    { raw: "{not json" },
    { raw: "[]" },
    { raw: "null" },
    { raw: '"text"' },
    { body: { standard: "6.RP.A.3" } },
    { body: { gameId: "" } },
    { body: { gameId: "<script>alert(1)</script>" } },
    { body: { gameId: "a".repeat(121) } },
    { body: { gameId: ["unit-3"] } },
    { body: { ...EVENT, standard: { nested: "object" } } },
    { body: { ...EVENT, misconceptionTag: ["a", "b"] } },
    { body: { ...EVENT, points: { n: 1 } } },
    { body: { ...EVENT, ts: { when: "now" } } },
  ];
  for (const b of bad) {
    const r = await call(w, "", { method: "POST", ...b });
    assert.equal(r.status, 400, JSON.stringify(b));
    assert.equal(r.body.error, "bad-payload");
  }
  assert.equal(rows(w).length, 0);
});

test("fields are clamped and cleaned; unknown fields and free text are not stored", async () => {
  const w = world();
  const r = await call(w, "", {
    method: "POST",
    body: {
      ...EVENT,
      standard: `6.RP ${"y".repeat(500)}`,
      misconceptionTag: "adds <b>denominators</b> & more",
      saveCode: "bad code with spaces!",
      points: 9e12,
      level: -4,
      steps: "12",
      ts: "not a date",
      note: "my teacher is Ms Smith and I live at 12 Main St",
      student_name: "Maria Lopez",
    },
  });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const row = rows(w)[0];
  assert.equal(row.standard.length, 120);
  assert.equal(row.misconception_tag, "adds bdenominators/b more");
  assert.match(row.misconception_tag, /^[A-Za-z0-9._:/ -]+$/);
  assert.ok(!row.misconception_tag.includes("<"));
  assert.equal(row.save_code, null);
  assert.equal(row.points, 1_000_000);
  assert.equal(row.level, 0);
  assert.equal(row.steps, 12);
  assert.ok(Number.isFinite(Date.parse(row.created_at)));
  assert.ok(!JSON.stringify(row).includes("Maria"));
  assert.ok(!JSON.stringify(rows(w)).includes("Main St"));
});

test("the accuracy invariant still holds: total >= 1 and 0 <= correct <= total", async () => {
  const w = world();
  await call(w, "", { method: "POST", body: { gameId: "g", total: -4, correct: 7 } });
  await call(w, "", { method: "POST", body: { gameId: "g", total: 3, correct: true } });
  const [a, b] = rows(w);
  assert.deepEqual([a.total, a.correct], [1, 1]);
  assert.deepEqual([b.total, b.correct], [3, 1]);
});

test("progress mirror stores a whitelist, stays under the state cap, and resumes", async () => {
  const w = world();
  const post = await call(w, "/progress", {
    method: "POST",
    body: { gameId: "g1", saveCode: "ABC-123", level: 2, total: 40, steps: 5, secret: "x".repeat(1500), blob: { a: 1 } },
  });
  assert.equal(post.status, 200, JSON.stringify(post.body));
  const state = JSON.parse(rows(w, "game_progress")[0].state_json);
  assert.ok(!("secret" in state) && !("blob" in state));
  assert.ok(rows(w, "game_progress")[0].state_json.length <= 2000);
  const get = await call(w, "/progress?gameId=g1&saveCode=ABC-123");
  assert.equal(get.status, 200);
  assert.equal(get.body.level, 2);
  assert.equal(get.body.total, 40);
  assert.equal((await call(w, "/progress?gameId=g1&saveCode=nope")).status, 404);
  assert.equal((await call(w, "/progress?gameId=bad id")).status, 400);
});

test("listing without gameId needs the teacher key; with a gameId it stays open and capped", async () => {
  const w = world();
  for (let i = 0; i < 3; i++)
    await call(w, "", { method: "POST", body: { ...EVENT, gameId: i === 2 ? "other-game" : "unit-3-smoothie" } });
  assert.equal((await call(w, "")).status, 401);
  assert.equal((await call(w, "", { headers: { "x-teacher-key": "wrong" } })).status, 401);
  assert.equal((await call(w, `?key=${KEY}`)).status, 401, "the key is never read from the URL");
  const all = await call(w, "", { headers: { "x-teacher-key": KEY } });
  assert.equal(all.status, 200);
  assert.equal(all.body.events.length, 3);
  const one = await call(w, "?gameId=unit-3-smoothie");
  assert.equal(one.status, 200);
  assert.equal(one.body.events.length, 2);
  assert.ok(one.body.events.every((e) => e.gameId === "unit-3-smoothie"));
  const capped = await call(w, "?limit=1", { headers: { "x-teacher-key": KEY } });
  assert.equal(capped.body.events.length, 1);
  w.env.TEACHER_KEY = "";
  assert.equal((await call(w, "", { headers: { "x-teacher-key": "" } })).status, 503);
});

test("rate limit: a flood from one address gets 429 with Retry-After; another address is unaffected", async () => {
  const w = world();
  const flooder = "203.0.113.77";
  let first429 = -1;
  for (let i = 0; i < 700; i++) {
    const r = await call(w, "", { method: "POST", body: EVENT, address: flooder });
    if (r.status === 429) {
      first429 = i;
      assert.equal(r.headers.get("retry-after"), "60");
      break;
    }
  }
  assert.ok(first429 > 0 && first429 <= 601, `first 429 at request ${first429}`);
  assert.equal((await call(w, "", { method: "POST", body: EVENT, address: "203.0.113.78" })).status, 200);
});

test("errors never echo internal messages", async () => {
  const w = world();
  w.env.DB = { prepare: () => { throw new Error("SECRET internal detail"); } };
  const r = await call(w, "", { method: "POST", body: EVENT });
  assert.equal(r.status, 500);
  assert.ok(!JSON.stringify(r.body).includes("SECRET"));
});

test("no D1 binding answers 503 and health still works", async () => {
  const w = world();
  w.env.DB = undefined;
  assert.equal((await call(w, "", { method: "POST", body: EVENT })).status, 503);
  assert.equal((await call(w, "/health")).body.d1, false);
});
