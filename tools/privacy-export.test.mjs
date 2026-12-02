// Class and roster export, and roster deletion, through the REAL endpoint modules against the REAL migrations
// (node:sqlite). Export is read-only and needs the same credential as delete; a code alone gets nothing.
import assert from "node:assert/strict";
import test from "node:test";
import { hashSecret } from "../functions/_lib/class-platform/store.js";
import { checkReceipt } from "../functions/_lib/privacy/receipt.js";
import { ROSTER_PLAN } from "../functions/_lib/privacy/tables.js";
import { onRequest as deleteRosterEndpoint } from "../functions/api/privacy/delete-roster.js";
import { onRequest as exportClassEndpoint } from "../functions/api/privacy/export-class.js";
import { onRequest as exportRosterEndpoint } from "../functions/api/privacy/export-roster.js";
import { d1, freshDb, seedClass } from "./privacy-d1-fake.mjs";

const A = "AAAAAA";
const B = "BBBBBB";
const S1 = "s000000001a";
const S2 = "s000000002b";
const PASS = "ABCD2345";
const KEY = "site-key-for-tests";
const R = "ROSTRA";
const R2 = "ROSTRB";
const NOW = Date.UTC(2027, 0, 15);

async function world() {
  const sqlite = freshDb();
  seedClass(sqlite, { code: A, studentId: S1, alias: "Maria Lopez" });
  seedClass(sqlite, { code: A, studentId: S2, alias: "Omar Haddad" });
  seedClass(sqlite, { code: B, studentId: S1, alias: "Other Class" });
  for (const [code, slug] of [
    [R, "jane-d"],
    [R, "omar-h"],
    [R2, "jane-d"],
  ])
    seedClass(sqlite, { code, studentId: slug, plan: ROSTER_PLAN });
  sqlite
    .prepare(
      "UPDATE class_platform_class SET salt = ?, teacher_hash = ?, expires_at = ? WHERE code = ?",
    )
    .run("salty", await hashSecret("salty", PASS), NOW + 1e9, A);
  const env = { DB: d1(sqlite), TEACHER_KEY: KEY };
  let n = 0;
  const call = async (endpoint, { method = "GET", body, headers = {}, query = "" } = {}) => {
    const request = new Request(`https://example.test/api/privacy/x${query}`, {
      method,
      headers: {
        "content-type": "application/json",
        "CF-Connecting-IP": `10.1.0.${++n}`,
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const res = await endpoint({ request, env, params: {} });
    const text = await res.text();
    return { status: res.status, headers: res.headers, text, body: text ? JSON.parse(text) : null };
  };
  return { sqlite, env, call };
}

test("export-class needs the class passcode or the site key; the code alone gets 401", async () => {
  const w = await world();
  for (const headers of [{}, { "x-class-teacher": "WRONG234" }, { "x-teacher-key": "nope" }]) {
    const r = await w.call(exportClassEndpoint, { query: `?code=${A}`, headers });
    assert.equal(r.status, 401);
    assert.ok(!r.text.includes("Maria"));
  }
  assert.equal(
    (await w.call(exportClassEndpoint, { query: `?code=${A}&key=${KEY}` })).status,
    401,
    "never from the URL",
  );
  assert.equal((await w.call(exportClassEndpoint, { query: "?code=bad" })).status, 400);
  assert.equal(
    (
      await w.call(exportClassEndpoint, {
        query: "?code=ZZZZZZ",
        headers: { "x-teacher-key": KEY },
      })
    ).status,
    404,
  );
});

test("export-class returns the class's rows as a download, only that class, with no credentials or audio bytes", async () => {
  const w = await world();
  w.sqlite
    .prepare(
      "UPDATE class_platform_student SET alias = 'Maria Lopez' WHERE code = ? AND student_id = ?",
    )
    .run(A, S1);
  const r = await w.call(exportClassEndpoint, {
    query: `?code=${A}`,
    headers: { "x-class-teacher": PASS },
  });
  assert.equal(r.status, 200, r.text.slice(0, 200));
  assert.match(
    r.headers.get("content-disposition"),
    /attachment; filename="class-AAAAAA-export.json"/,
  );
  assert.equal(r.body.scope.code, A);
  const { tables } = r.body;
  assert.equal(tables.class_platform_student.rowCount, 2, "both students of class A");
  assert.ok(tables.class_platform_student.rows.some((x) => x.alias === "Maria Lopez"));
  assert.ok(tables.class_platform_student.omittedColumns.includes("key_hash"));
  assert.ok(tables.class_platform_class.omittedColumns.includes("salt"));
  assert.ok(tables.class_platform_class.omittedColumns.includes("teacher_hash"));
  assert.ok(tables.class_platform_audio.omittedColumns.includes("bytes"));
  assert.ok(
    "bytes_bytes" in tables.class_platform_audio.rows[0] ||
      tables.class_platform_audio.rowCount === 0,
  );
  for (const secret of ["salty", 'teacher_hash":"', PASS])
    assert.ok(!r.text.includes(secret), secret);
  assert.ok(!r.text.includes(B), "another class's rows are not exported");
  // The linked handler-created rows come with the class, and the export changed nothing.
  assert.ok(tables.lesson_telemetry.rowCount >= 1);
  assert.ok(tables.game_scores.rowCount >= 1);
  assert.ok(tables.family_signoff.rowCount >= 1);
  const after = await w.call(exportClassEndpoint, {
    query: `?code=${A}`,
    headers: { "x-teacher-key": KEY },
  });
  assert.equal(
    after.body.rowsExported,
    r.body.rowsExported,
    "read-only, and the site key works too",
  );
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM privacy_deletion_receipt").get().n, 0);
});

test("export-class by POST body works and matches the GET", async () => {
  const w = await world();
  const post = await w.call(exportClassEndpoint, {
    method: "POST",
    body: { code: A },
    headers: { "x-class-teacher": PASS },
  });
  const get = await w.call(exportClassEndpoint, {
    query: `?code=${A}`,
    headers: { "x-class-teacher": PASS },
  });
  assert.equal(post.status, 200);
  assert.equal(post.body.rowsExported, get.body.rowsExported);
});

test("export-class is capped per table and says so", async () => {
  const w = await world();
  w.sqlite.exec("BEGIN");
  const ins = w.sqlite.prepare(
    "INSERT INTO lesson_telemetry (student_name, section, created_at) VALUES (?, ?, 'x')",
  );
  for (let i = 0; i < 5100; i++) ins.run(`x-${A}-${S1}`, `x-${A}-${S1}`);
  w.sqlite.exec("COMMIT");
  const r = await w.call(exportClassEndpoint, {
    query: `?code=${A}`,
    headers: { "x-class-teacher": PASS },
  });
  assert.equal(r.body.tables.lesson_telemetry.rowCount, 5000);
  assert.equal(r.body.tables.lesson_telemetry.truncated, true);
});

test("export-roster and delete-roster need the site key, in a header, and a code that exists", async () => {
  const w = await world();
  for (const endpoint of [exportRosterEndpoint, deleteRosterEndpoint]) {
    const method = endpoint === deleteRosterEndpoint ? "POST" : "GET";
    const body = method === "POST" ? { code: R, confirm: R } : undefined;
    for (const headers of [{}, { "x-teacher-key": "nope" }, { "x-class-teacher": PASS }]) {
      const r = await w.call(endpoint, { method, body, query: `?code=${R}&key=${KEY}`, headers });
      assert.equal(r.status, 401);
    }
  }
  const missing = await w.call(exportRosterEndpoint, {
    query: "?code=NOPEXX",
    headers: { "x-teacher-key": KEY },
  });
  assert.equal(missing.status, 404);
  w.env.TEACHER_KEY = "";
  assert.equal(
    (await w.call(exportRosterEndpoint, { query: `?code=${R}`, headers: { "x-teacher-key": "" } }))
      .status,
    503,
  );
});

test("export-roster returns that roster's rows and nothing from another roster or a class platform class", async () => {
  const w = await world();
  const r = await w.call(exportRosterEndpoint, {
    query: `?code=${R}`,
    headers: { "x-teacher-key": KEY },
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.tables.class_roster.rowCount, 2);
  assert.equal(r.body.tables.student_progress.rowCount, 2);
  assert.ok(!r.text.includes(R2));
  assert.ok(!r.text.includes(A));
});

test("delete-roster removes the whole roster after the confirmation and records a receipt", async () => {
  const w = await world();
  const headers = { "x-teacher-key": KEY };
  const wrong = await w.call(deleteRosterEndpoint, {
    method: "POST",
    body: { code: R, confirm: R2 },
    headers,
  });
  assert.equal(wrong.body.error, "confirm-mismatch");
  assert.equal(
    w.sqlite.prepare("SELECT COUNT(*) AS n FROM class_roster WHERE code = ?").get(R).n,
    2,
  );
  const r = await w.call(deleteRosterEndpoint, {
    method: "POST",
    body: { code: R.toLowerCase(), confirm: R },
    headers,
  });
  assert.equal(r.status, 200, r.text);
  assert.equal(await checkReceipt(r.body.receipt), null);
  assert.equal(
    w.sqlite.prepare("SELECT COUNT(*) AS n FROM class_roster WHERE code = ?").get(R).n,
    0,
  );
  assert.equal(
    w.sqlite.prepare("SELECT COUNT(*) AS n FROM student_progress WHERE class_code = ?").get(R).n,
    0,
  );
  assert.equal(
    w.sqlite.prepare("SELECT COUNT(*) AS n FROM class_roster WHERE code = ?").get(R2).n,
    1,
  );
  assert.equal(
    w.sqlite.prepare("SELECT COUNT(*) AS n FROM class_platform_class WHERE code = ?").get(A).n,
    1,
  );
});

test("delete-roster for one student by slug keeps the slug out of the receipt", async () => {
  const w = await world();
  const headers = { "x-teacher-key": KEY };
  assert.equal(
    (
      await w.call(deleteRosterEndpoint, {
        method: "POST",
        body: { code: R, studentSlug: "Not A Slug" },
        headers,
      })
    ).status,
    400,
  );
  const r = await w.call(deleteRosterEndpoint, {
    method: "POST",
    body: { code: R, studentSlug: "jane-d" },
    headers,
  });
  assert.equal(r.status, 200, r.text);
  assert.equal(
    w.sqlite
      .prepare("SELECT COUNT(*) AS n FROM class_roster WHERE code = ? AND student_id = 'jane-d'")
      .get(R).n,
    0,
  );
  assert.equal(
    w.sqlite
      .prepare("SELECT COUNT(*) AS n FROM class_roster WHERE code = ? AND student_id = 'omar-h'")
      .get(R).n,
    1,
  );
  assert.ok(!JSON.stringify(r.body).includes("jane-d"));
});
