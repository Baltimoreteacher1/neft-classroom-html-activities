// B6: narrate my text. Synthetic provider, in-memory bucket, the real migrations. No network.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PLANS } from "../../../functions/_lib/workspace/benefits.js";
import { workspaceFeatures } from "../../../functions/_lib/workspace/features.js";
import {
  looksPersonal,
  MAX_CHARS,
  narrationRequest,
} from "../../../functions/_lib/workspace/narration.js";
import { dispatchWorkspace } from "../../../functions/api/workspace/[[path]].js";
import { ORIGIN, STAFF_SECRET, world } from "./world.mjs";

const VOICE_ID = "v0000000000000000001";
const PASSAGE =
  "When the garden opened, volunteers planted six rows of beans. By June the vines had climbed the fence.";

/** A world with narration configured, a teacher with an approved voice in English, and a plan that includes it. */
async function narrating({ plan = "teacher", languages = ["en"], ...overrides } = {}) {
  const records = new Map();
  const calls = { verify: 0, synthesize: 0, texts: [] };
  const provider = { up: true };
  const w = await world({
    WORKSPACE_NARRATION: "1",
    CONNECT_VOICE: "1",
    ELEVENLABS_API_KEY: "synthetic-provider-test-key",
    CONNECT_VOICE_MONTHLY_CHAR_LIMIT: "1000000",
    CONNECT_VOICE_TEACHER_CHAR_LIMIT: "1000000",
    CONNECT_VOICE_BUCKET: {
      get: async (key) => (records.has(key) ? { body: records.get(key) } : null),
      put: async (key, value) => records.set(key, value),
      list: async ({ prefix }) => ({
        objects: [...records.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })),
        truncated: false,
      }),
      delete: async (keys) => [].concat(keys).forEach((k) => records.delete(k)),
    },
    ...overrides,
  });
  const teacher = await w.person("teacher");
  w.env.CONNECT_VOICE_PROVIDER_BINDINGS = JSON.stringify({ [teacher.id]: VOICE_ID });
  await w.env.CONNECT_DB.prepare(
    `INSERT INTO connect_voice_profile(teacher_id, profile_id, provider_id, consent_at, consent_version, state,
     languages, updated_at) VALUES (?,?,?,?,1,'active',?,?)`,
  )
    .bind(
      teacher.id,
      "profile000000000000000001",
      VOICE_ID,
      w.now,
      JSON.stringify(languages),
      w.now,
    )
    .run();
  if (plan)
    await w.call("staff/grant", {
      headers: { "X-Workspace-Staff": STAFF_SECRET },
      body: { teacherId: teacher.id, plan, days: 30, reason: "pilot" },
    });
  const fetcher = async (url, init = {}) => {
    if (!provider.up) throw new Error("provider down");
    const { pathname } = new URL(url);
    if (pathname === `/v1/voices/${VOICE_ID}`) {
      calls.verify += 1;
      return Response.json({
        voice_id: VOICE_ID,
        category: "professional",
        is_owner: false,
        is_mixed: false,
        sharing: {
          status: "enabled",
          is_verified: true,
          enabled_in_library: false,
          original_voice_id: "v0000000000000000002",
          whitelisted_emails: ["workspace@example.test"],
        },
        verified_languages: [{ model_id: "eleven_multilingual_v2", language: "en" }],
      });
    }
    assert.equal(pathname, `/v1/text-to-speech/${VOICE_ID}`);
    calls.synthesize += 1;
    calls.texts.push(JSON.parse(init.body).text);
    return new Response("synthetic audio", { headers: { "Content-Type": "audio/mpeg" } });
  };
  const narrate = (body, who = teacher) => w.call("narrate", { who, body, fetcher });
  const used = () =>
    w.sqlite
      .prepare(
        "SELECT COALESCE(SUM(amount),0) AS n FROM workspace_usage WHERE quota='narration_chars'",
      )
      .get().n;
  async function listen(hash, who = teacher) {
    const response = await dispatchWorkspace(
      {
        env: w.env,
        params: { path: ["narrate", hash] },
        request: new Request(`${ORIGIN}/api/workspace/narrate/${hash}`, {
          headers: who ? { Cookie: who.cookie } : {},
        }),
      },
      { now: w.now, fetcher },
    );
    return { status: response.status, type: response.headers.get("Content-Type") };
  }
  return { w, teacher, calls, provider, records, narrate, listen, used };
}

test("config: narration is false with nothing set, in production, and without entitlements", async () => {
  const empty = await world();
  for (const name of Object.keys(empty.env)) delete empty.env[name];
  const { data } = await empty.call("config");
  assert.equal(data.narration, false);
  assert.ok(Object.values(data).every((v) => v === false));
  const { w } = await narrating();
  const url = new URL(ORIGIN);
  assert.equal(workspaceFeatures(w.env, url).narration, true);
  for (const off of [
    { WORKSPACE_ENV: "production" },
    { WORKSPACE_ENV: undefined },
    { WORKSPACE_ENTITLEMENTS: undefined },
    { WORKSPACE_NARRATION: "true" },
    { CONNECT_VOICE: undefined },
    { ELEVENLABS_API_KEY: undefined },
    { CONNECT_VOICE_BUCKET: undefined },
  ])
    assert.equal(
      workspaceFeatures({ ...w.env, ...off }, url).narration,
      false,
      JSON.stringify(off),
    );
});

test("make, then a cache hit that calls no provider and counts nothing", async () => {
  const { narrate, listen, calls, used } = await narrating();
  const first = await narrate({ text: PASSAGE, locale: "en" });
  assert.equal(first.status, 200);
  assert.equal(first.data.cached, false);
  assert.equal(first.data.remaining, PLANS.teacher.quotas.narration_chars - PASSAGE.length);
  assert.deepEqual([calls.verify, calls.synthesize], [1, 1]);
  assert.equal(used(), PASSAGE.length);
  const again = await narrate({ text: PASSAGE, locale: "en" });
  assert.equal(again.data.hash, first.data.hash);
  assert.equal(again.data.cached, true);
  assert.deepEqual([calls.verify, calls.synthesize], [1, 1]);
  assert.equal(used(), PASSAGE.length);
  assert.deepEqual(await listen(first.data.hash), { status: 200, type: "audio/mpeg" });
});

test("quota boundary: exactly the allowance, then one sentence and one button", async () => {
  const { w, teacher, narrate, calls } = await narrating();
  const limit = PLANS.teacher.quotas.narration_chars;
  w.sqlite
    .prepare(
      "INSERT INTO workspace_account(teacher_id, created_at) VALUES (?,?) ON CONFLICT DO NOTHING",
    )
    .run(teacher.id, w.now);
  w.sqlite
    .prepare(
      "INSERT INTO workspace_usage(teacher_id, quota, month, route, amount) VALUES (?,?,?,?,?)",
    )
    .run(teacher.id, "narration_chars", "2026-12", "earlier", limit - 10);
  const fits = await narrate({ text: "Ten chars.", locale: "en" });
  assert.equal(fits.status, 200);
  assert.equal(fits.data.remaining, 0);
  const over = await narrate({ text: "One more.", locale: "en" });
  assert.equal(over.status, 429);
  assert.equal(over.data.error, "quota");
  assert.deepEqual(Object.keys(over.data.action), ["label", "href"]);
  assert.equal(calls.synthesize, 1);
});

test("no plan with narration: refused before anything is counted", async () => {
  const { narrate, calls, used } = await narrating({ plan: null });
  const r = await narrate({ text: PASSAGE, locale: "en" });
  assert.equal(r.status, 403);
  assert.equal(r.data.error, "not-included");
  assert.deepEqual([calls.verify, calls.synthesize, used()], [0, 0, 0]);
});

test("student-looking text is refused, and the text is never logged", async () => {
  const { narrate, calls } = await narrating();
  const lines = [];
  const log = console.log;
  console.log = (line) => lines.push(String(line));
  try {
    for (const text of [
      "Ana Lopez",
      "Student: Maria Gomez read the story.",
      "Email ana.lopez@example.test about the story.",
      "Call 410-555-0123 after school.",
      "My name is Ana Lopez and I like beans.",
      "Student ID 12345678 finished.",
    ]) {
      const r = await narrate({ text, locale: "en" });
      assert.equal(r.status, 422, text);
      assert.equal(r.data.error, "looks-personal");
    }
  } finally {
    console.log = log;
  }
  assert.equal(calls.synthesize, 0);
  assert.ok(lines.length > 0);
  for (const line of lines) assert.deepEqual(Object.keys(JSON.parse(line)), ["narration", "chars"]);
  // An ordinary passage with names in sentences is fine.
  assert.equal(looksPersonal(PASSAGE), false);
  assert.equal(looksPersonal("Maria and Diego planted beans in the Community Garden."), false);
});

test("the body is an allowlist with a hard character cap", async () => {
  const { narrate, calls } = await narrating();
  for (const body of [
    { text: PASSAGE, locale: "en", voice: "someone-else" },
    { text: PASSAGE, locale: "fr" },
    { text: PASSAGE },
    { text: "", locale: "en" },
    { text: "a".repeat(MAX_CHARS + 1), locale: "en" },
    { text: "bell\u0007", locale: "en" },
  ])
    assert.equal((await narrate(body)).status, 400, JSON.stringify(body).slice(0, 60));
  assert.ok(narrationRequest({ text: "a".repeat(MAX_CHARS), locale: "en" }));
  const page = readFileSync(new URL("./client/pages/acct-narrate.js", import.meta.url), "utf8");
  assert.match(page, new RegExp(`export const MAX_CHARS = ${MAX_CHARS};`));
  assert.equal(calls.verify + calls.synthesize, 0);
});

test("only the teacher's own approved voice, in an approved language", async () => {
  const { narrate } = await narrating({ languages: ["en"] });
  const es = await narrate({ text: PASSAGE, locale: "es" });
  assert.equal(es.status, 409);
  assert.equal(es.data.error, "no-approved-voice");
  const other = await narrating();
  const second = await other.w.person("teacher", 2);
  await other.w.call("staff/grant", {
    headers: { "X-Workspace-Staff": STAFF_SECRET },
    body: { teacherId: second.id, plan: "teacher", days: 30, reason: "pilot" },
  });
  assert.equal((await other.narrate({ text: PASSAGE, locale: "en" }, second)).status, 409);
});

test("provider down: fails closed with an honest message and charges nothing", async () => {
  const { narrate, provider, used } = await narrating();
  provider.up = false;
  const r = await narrate({ text: PASSAGE, locale: "en" });
  assert.equal(r.status, 503);
  assert.equal(r.data.error, "narration-unavailable");
  assert.match(r.data.message, /browser's voice/);
  assert.equal(used(), 0);
});

test("usage store down: fails closed", async () => {
  const { w, narrate } = await narrating();
  w.env.WORKSPACE_DB = {
    prepare: () => {
      throw new Error("down");
    },
  };
  assert.equal((await narrate({ text: PASSAGE, locale: "en" })).status, 503);
});

test("signed out, students and other teachers get no audio", async () => {
  const { w, narrate, listen } = await narrating();
  const { data } = await narrate({ text: PASSAGE, locale: "en" });
  assert.equal((await w.call("narrate", { body: { text: PASSAGE, locale: "en" } })).status, 401);
  assert.equal((await listen(data.hash, null)).status, 401);
  assert.equal((await listen(data.hash, await w.person("student", 3))).status, 403);
  assert.equal((await listen(data.hash, await w.person("teacher", 4))).status, 404);
});

test("a school teammate may listen; withdrawing voice permission stops playback", async () => {
  const { w, teacher, narrate, listen } = await narrating();
  const { data } = await narrate({ text: PASSAGE, locale: "en" });
  const mate = await w.person("teacher", 5);
  const org = await w.call("org/create", { who: teacher, body: { name: "Lakeside" } });
  const invite = await w.call("org/invite", {
    who: teacher,
    body: { orgId: org.data.id, role: "teacher" },
  });
  assert.equal(
    (await w.call("org/accept", { who: mate, body: { code: invite.data.code } })).status,
    200,
  );
  assert.equal((await listen(data.hash, mate)).status, 200);
  await w.env.CONNECT_DB.prepare("UPDATE connect_voice_profile SET state='revoked'").run();
  assert.equal((await listen(data.hash)).status, 404);
  assert.equal((await listen(data.hash, mate)).status, 404);
});
