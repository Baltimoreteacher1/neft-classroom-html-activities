#!/usr/bin/env node
// The accounts API on the real Workers runtime and D1 engine (wrangler pages dev), not Node's SQLite. Local only: the
// database is a throwaway folder and everyone in it is made up.  Needs a build first (npm run build).
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const PORT = 4878;
const origin = `http://localhost:${PORT}`;
const state = fs.mkdtempSync(path.join(os.tmpdir(), "tlp-accounts-"));
// Not a dependency of this repository: the one on PATH, or WRANGLER=<path>.
const wrangler = process.env.WRANGLER || "wrangler";
const env = { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" };
// A folder of its own: wrangler looks for a wrangler.jsonc in every folder above the repository before it reads
// wrangler.toml, so a stray one in a home folder would win.
const site = path.join(state, "site");
fs.mkdirSync(site);
for (const name of [
  "functions",
  "shared",
  "lp",
  "dist",
  "node_modules",
  "data",
  "engine",
  "assets",
  "access-practice-lab",
  "package.json",
])
  if (fs.existsSync(path.join(ROOT, name)))
    fs.symlinkSync(path.join(ROOT, name), path.join(site, name));
const toml = fs.readFileSync(path.join(ROOT, "wrangler.toml"), "utf8");
const date = /compatibility_date = "([^"]+)"/.exec(toml)[1];
fs.writeFileSync(
  path.join(site, "wrangler.toml"),
  `name = "accounts-check"\npages_build_output_dir = "dist"\ncompatibility_date = "${date}"\n[[d1_databases]]\nbinding = "CONNECT_DB"\ndatabase_name = "tlp-connect"\ndatabase_id = "00000000-0000-0000-0000-000000000001"\n`,
);
const d1 = (...args) =>
  execFileSync(
    wrangler,
    ["d1", "execute", "tlp-connect", "--local", "--persist-to", state, "--yes", ...args],
    { cwd: site, env, stdio: "pipe" },
  );
for (const file of fs.readdirSync(path.join(ROOT, "migrations-connect")).sort())
  d1("--file", path.join(ROOT, "migrations-connect", file));

const token = randomBytes(32).toString("base64url");
const sessionId = createHash("sha256").update(token).digest("base64url");
const id = (letter) => letter.repeat(24);
const later = Date.now() + 86_400_000;
const seed = [
  `INSERT INTO connect_adult VALUES ('${id("t")}','teacher','1','synthetic',1)`,
  `INSERT INTO connect_session VALUES ('${sessionId}','teacher','${id("t")}',${later})`,
  `INSERT INTO connect_owner_session VALUES ('${sessionId}',${Date.now()})`,
  `INSERT INTO connect_org(id,name,created_at) VALUES ('${id("o")}','Synthetic',1)`,
  `INSERT INTO connect_teacher_access VALUES ('${id("t")}','${id("o")}','approved','Synthetic teacher','T-SYNTHETIC1',1)`,
];
d1("--command", `${seed.join(";")};`);

const bindings = {
  CONNECT_ORIGIN: origin,
  CONNECT_ENABLED: "1",
  CONNECT_ACCOUNTS: "1",
  CONNECT_TEACHER: "1",
  CONNECT_TEACHER_OPEN: "1",
  CONNECT_PRIVACY_KEY: "local-check-key-with-no-production-value",
  CONNECT_GOOGLE_CLIENT_ID: "synthetic.apps.googleusercontent.com",
  CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-fixture-not-a-real-value",
};
const server = spawn(
  wrangler,
  [
    "pages",
    "dev",
    "dist",
    "--port",
    String(PORT),
    "--persist-to",
    state,
    ...Object.entries(bindings).flatMap(([k, v]) => ["--binding", `${k}=${v}`]),
  ],
  { cwd: site, env, stdio: ["ignore", "pipe", "pipe"] },
);
let log = "";
for (const stream of [server.stdout, server.stderr]) stream.on("data", (chunk) => (log += chunk));
const call = async (route, { body, cookie } = {}) => {
  const response = await fetch(`${origin}/api/connect/${route}`, {
    method: body ? "POST" : "GET",
    headers: {
      Origin: origin,
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: `__Host-tlp-connect=${cookie}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return {
    status: response.status,
    data: await response.json(),
    cookie: /__Host-tlp-connect=([^;]+)/.exec(response.headers.get("set-cookie") ?? "")?.[1],
  };
};
const ok = async (...args) => {
  const result = await call(...args);
  assert.equal(result.status, 200, `${args[0]}: ${JSON.stringify(result.data)}`);
  return result.data;
};
let code = 1;
try {
  for (let i = 0; ; i++) {
    const up = await fetch(`${origin}/api/connect/config`)
      .then((r) => r.json())
      .catch(() => null);
    if (up) {
      assert.equal(up.features.accounts, true);
      assert.equal(up.features.realStudents, false);
      assert.equal(up.features.family, false);
      break;
    }
    if (i > 90) throw new Error("wrangler did not start");
    await new Promise((r) => setTimeout(r, 1000));
  }
  const { classroom } = await ok("teach/classes", {
    body: { name: "Room", gradeBand: "6-8" },
    cookie: token,
  });
  const classroomId = classroom.id;
  const started = Date.now();
  const { cards } = await ok("teach/students", { body: { classroomId, count: 30 }, cookie: token });
  console.log(`30 students added in ${Date.now() - started} ms`);
  const card = cards[0];
  assert.equal(
    (
      await call("pin/signin", {
        body: { loginId: card.loginId, pin: card.pin === "8305" ? "8306" : "8305" },
      })
    ).status,
    401,
  );
  const student = (await call("pin/signin", { body: { loginId: card.loginId, pin: card.pin } }))
    .cookie;
  assert.ok(student);
  const set = "grades-6-8-writing-1";
  const item = (key, value, base = 0) => ({
    key,
    base,
    mutationId: crypto.randomUUID(),
    value: JSON.stringify(value),
  });
  const work = item(`lp:writing:${set}-t1`, { text: "Synthetic words." });
  for (let i = 0; i < 2; i++)
    assert.equal(
      (
        await ok("sync", {
          body: { items: [work, item(`lp:done:${set}`, { at: Date.now() }, i ? 1 : 0)] },
          cookie: student,
        })
      ).saved[0].revision,
      1,
    );
  assert.equal(
    (
      await ok("sync", {
        body: { items: [item(`lp:writing:${set}-t1`, { text: "Other" })] },
        cookie: student,
      })
    ).conflicts.length,
    1,
  );
  assert.equal((await ok("sync?since=0", { cookie: student })).items.length, 2);
  await ok("teach/assign", {
    body: { classroomIds: [classroomId], activityId: set, learnerIds: [card.learnerId] },
    cookie: token,
  });
  const home = await ok("learn/home", { cookie: student });
  assert.equal(home.assignments.length, 1);
  await ok("learn/submit", {
    body: { assignmentId: home.assignments[0].id, response: "", mutationId: crypto.randomUUID() },
    cookie: student,
  });
  const { submissions } = await ok(`teach/review?id=${classroomId}`, { cookie: token });
  const detail = await ok(
    `teach/submission?classroomId=${classroomId}&submissionId=${submissions[0].id}`,
    { cookie: token },
  );
  assert.equal(detail.versions[0].work.items[0].text, "Synthetic words.");
  await ok("teach/feedback", {
    body: { classroomId, submissionId: submissions[0].id, body: "Good.", decision: "reviewed" },
    cookie: token,
  });
  for (const route of [
    `teach/class?id=${classroomId}`,
    `teach/assignments?id=${classroomId}`,
    `teach/report?id=${classroomId}`,
    `teach/student?classroomId=${classroomId}&learnerId=${card.learnerId}`,
    `teach/export?classroomId=${classroomId}&learnerId=${card.learnerId}`,
    "teach/home",
    "admin/overview",
    "admin/audit",
  ])
    await ok(route, { cookie: token });
  await ok("teach/reset", {
    body: { classroomId, learnerIds: cards.map((c) => c.learnerId) },
    cookie: token,
  });
  assert.equal((await call("learn/home", { cookie: student })).status, 401);
  await ok("admin/sweep", { body: {}, cookie: token });
  await ok("teach/class", { body: { classroomId, remove: true, confirm: "Room" }, cookie: token });
  assert.equal((await ok("admin/overview", { cookie: token })).totals.students, 0);
  console.log("PASS accounts on the Workers runtime");
  code = 0;
} catch (error) {
  console.error(`FAIL ${error.message}\n${log.split("\n").slice(-25).join("\n")}`);
} finally {
  server.kill("SIGTERM");
  fs.rmSync(state, { recursive: true, force: true });
}
process.exit(code);
