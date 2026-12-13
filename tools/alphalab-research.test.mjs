// AlphaLab research sandbox backend: auth boundary, synthetic-only data, honest campaign behaviour, no AI/paid path.
import assert from "node:assert/strict";
import { test } from "node:test";
import { onRequest } from "../functions/api/alphalab/[[path]].js";

const KEY = "test-teacher-key-123";
const env = { TEACHER_KEY: KEY };
async function call(method, path, body, headers = {}, e = env) {
  const request = new Request(`https://x.test/api/alphalab/${path}`, {
    method,
    body: body ? JSON.stringify(body) : undefined,
    headers,
  });
  const r = await onRequest({ request, env: e, params: { path: path.split("/") } });
  return { status: r.status, json: await r.json() };
}

test("reads are synthetic and open; ids are validated", async () => {
  const p = await call("GET", "teacher/profiles");
  assert.equal(p.status, 200);
  assert.equal(p.json.isSyntheticDemonstration, true);
  assert.match(p.json.profiles[0].id, /^SYN-\d{4}$/);
  assert.equal((await call("GET", "teacher/forecast/abc")).status, 400);
  const b = await call("POST", `teacher/ai-brief/${p.json.profiles[0].id}`, {});
  assert.match(b.json.modelUsed, /no AI model/);
});

test("admin routes: 503 unconfigured, 403 anonymous or forged, no public claim route", async () => {
  assert.equal(
    (await call("POST", "research/campaigns", { title: "t", hypothesis: "h" }, {}, {})).status,
    503,
  );
  assert.equal(
    (await call("POST", "research/campaigns", { title: "t", hypothesis: "h" })).status,
    403,
  );
  const forged = await call("GET", "auth/status", null, {
    authorization: "Bearer researcher.9999999999999.abc",
  });
  assert.equal(forged.json.role, "teacher");
  assert.equal((await call("POST", "auth/claim-admin", { passcode: "12345678" })).status, 404);
  assert.equal((await call("POST", "auth/login", { passcode: "wrong" })).status, 401);
});

test("researcher campaigns are scripted demonstrations: no candidate model, PII blocked, paid mode refused", async () => {
  const l = await call("POST", "auth/login", { passcode: KEY });
  const A = { authorization: `Bearer ${l.json.token}` };
  const c = await call(
    "POST",
    "research/campaigns",
    { title: "Frames", hypothesis: "Frames help writing" },
    A,
  );
  assert.equal(c.status, 201);
  assert.equal(c.json.campaign.candidateModelId, null);
  assert.ok(c.json.campaign.stages.slice(1).every((s) => s.status === "skipped"));
  assert.match(c.json.campaign.datasetNotice, /not tested/);
  assert.equal(
    (await call("POST", "research/campaigns", { title: "x", hypothesis: "email a@b.com" }, A))
      .status,
    400,
  );
  const paid = await call(
    "POST",
    "research/campaigns",
    { title: "y", hypothesis: "z", executionMode: "routed_hybrid" },
    A,
  );
  assert.equal(paid.status, 201); // forced to local mode, never routed
  assert.equal(paid.json.campaign.executionMode, "local_cpu");
});

test("intervention output never presents invented p-values", async () => {
  const r = await call("GET", "research/interventions");
  for (const f of r.json.interventions) assert.match(f.pValueDisplay, /Not computed/);
});
