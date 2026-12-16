import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { id } from "../../../functions/_lib/connect/core.js";
import { handleVoice, voiceAvailable } from "../../../functions/_lib/connect/voice.js";
import { lookupVoiceSegment, PREVIEW } from "../../../functions/_lib/connect/voice-catalog.js";
import { isVerifiedShare } from "../../../functions/_lib/connect/voice-provider.js";
import { localConnectDatabase } from "./sqlite.mjs";

const NOW = Date.UTC(2026, 11, 12, 12);
const VOICE_ID = "v0000000000000000001";
const sourceVoice = {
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
};
const activityFields = {
  activityId: "grades-6-8-mission-community-garden",
  segmentId: "listening-directions",
  contentVersion: "1",
  locale: "en",
};

function fixture() {
  const { sqlite, db } = localConnectDatabase();
  const owner = id();
  const otherTeacher = id();
  const family = id();
  const learner = id();
  const classroomId = id();
  const secondClassroom = id();
  const sessions = {};
  const records = new Map();
  const syntheses = [];
  let metadata = structuredClone(sourceVoice);
  let onSynthesis = () => {};
  for (const [role, subjectId] of [
    ["teacher", owner],
    ["teacher", otherTeacher],
    ["family", family],
    ["student", learner],
  ]) {
    if (role !== "student")
      sqlite
        .prepare("INSERT INTO connect_adult VALUES (?,?,?,?,?)")
        .run(subjectId, role, id(), id(), NOW);
    sessions[subjectId] = { sessionId: id(), subjectId, role };
    sqlite
      .prepare("INSERT INTO connect_session VALUES (?,?,?,?)")
      .run(sessions[subjectId].sessionId, role, subjectId, NOW + 86400_000);
  }
  for (const [classId, teacherId] of [
    [classroomId, owner],
    [secondClassroom, otherTeacher],
  ]) {
    sqlite
      .prepare(
        "INSERT INTO connect_classroom(id,teacher_id,name,grade_band,created_at,archived_at) VALUES (?,?,?,?,?,NULL)",
      )
      .run(classId, teacherId, "Demo", "6-8", NOW);
  }
  sqlite
    .prepare("INSERT INTO connect_learner(id,alias,home_classroom_id,created_at) VALUES (?,?,?,?)")
    .run(learner, "Demo learner", classroomId, NOW);
  for (const classId of [classroomId, secondClassroom]) {
    sqlite
      .prepare("INSERT INTO connect_membership(classroom_id,learner_id) VALUES (?,?)")
      .run(classId, learner);
  }
  sqlite
    .prepare("INSERT INTO connect_family_link VALUES (?,?,?)")
    .run(classroomId, family, learner);

  const env = {
    CONNECT_VOICE: "1",
    CONNECT_VOICE_PROVIDER_BINDINGS: JSON.stringify({ [owner]: VOICE_ID }),
    CONNECT_VOICE_MONTHLY_CHAR_LIMIT: "1000",
    CONNECT_VOICE_TEACHER_CHAR_LIMIT: "1000",
    CONNECT_PRIVACY_KEY: "connect-test-only-key-is-not-for-production",
    ELEVENLABS_API_KEY: "synthetic-provider-test-key",
    CONNECT_VOICE_BUCKET: {
      get: (key) => (records.has(key) ? { body: records.get(key) } : null),
      put: (key, value) => records.set(key, value),
      list: ({ prefix }) => ({
        objects: [...records.keys()]
          .filter((key) => key.startsWith(prefix))
          .map((key) => ({ key })),
        truncated: false,
      }),
      delete: (keys) => [...[].concat(keys)].forEach((key) => records.delete(key)),
    },
  };
  async function fetcher(url, init) {
    assert.equal(init.headers.get("xi-api-key"), env.ELEVENLABS_API_KEY);
    const { pathname } = new URL(url);
    if (pathname === `/v1/voices/${VOICE_ID}`) {
      if (init.method === "DELETE") {
        metadata = null;
        return Response.json({ status: "ok" });
      }
      return metadata ? Response.json(metadata) : new Response(null, { status: 404 });
    }
    assert.equal(pathname, `/v1/text-to-speech/${VOICE_ID}`);
    const body = JSON.parse(init.body);
    syntheses.push(body);
    await onSynthesis();
    return new Response("synthetic audio placeholder for local tests", {
      headers: { "Content-Type": "audio/mpeg" },
    });
  }
  function call(path, subject, body, now = NOW) {
    const request = new Request(`https://test.example/api/connect/voice/${path}`, {
      method: body === undefined ? "GET" : "POST",
    });
    return handleVoice({ request, now, env, db, body, session: sessions[subject] }, path, fetcher);
  }
  const settings = { active: true, approved: true, classroomIds: [classroomId], languages: ["en"] };
  const playFields = { ...activityFields, learnerId: learner, classroomId };
  return {
    env,
    call,
    owner,
    otherTeacher,
    learner,
    family,
    classroomId,
    secondClassroom,
    settings,
    playFields,
    records,
    syntheses,
    sqlite,
    sessions,
    updateMetadata: (next) => {
      metadata = next;
    },
    onSynthesis: (action) => {
      onSynthesis = action;
    },
    async activate() {
      assert.equal((await call("consent", owner, { consent: true })).status, 201);
      assert.equal((await call("preview", owner, { locale: "en" })).status, 200);
      assert.equal((await call("settings", owner, settings)).status, 200);
    },
  };
}

test("dormant feature, role boundaries and provider-owned verified private share", async () => {
  const f = fixture();
  assert.equal(voiceAvailable(f.env), true);
  assert.equal(voiceAvailable({ ...f.env, CONNECT_VOICE_BUCKET: undefined }), false);
  assert.equal(voiceAvailable({ ...f.env, CONNECT_VOICE_MONTHLY_CHAR_LIMIT: "0" }), false);
  assert.equal(
    voiceAvailable({ ...f.env, CONNECT_VOICE_PROVIDER_BINDINGS: '{"a":"../../"}' }),
    false,
  );
  assert.equal(isVerifiedShare(sourceVoice, VOICE_ID, NOW), true);
  assert.equal(isVerifiedShare({ ...sourceVoice, is_owner: true }, VOICE_ID, NOW), false);
  assert.equal(
    isVerifiedShare(
      {
        ...sourceVoice,
        sharing: { ...sourceVoice.sharing, enabled_in_library: true },
      },
      VOICE_ID,
      NOW,
    ),
    false,
  );
  assert.equal(
    isVerifiedShare(
      { ...sourceVoice, sharing: { ...sourceVoice.sharing, whitelisted_emails: [] } },
      VOICE_ID,
      NOW,
    ),
    false,
  );
  assert.equal(
    isVerifiedShare(
      { ...sourceVoice, sharing: { ...sourceVoice.sharing, disable_at_unix: NOW / 1000 } },
      VOICE_ID,
      NOW,
    ),
    false,
  );
  assert.equal((await f.call("status", null)).status, 401);
  assert.equal((await f.call("consent", f.learner, { consent: true })).status, 403);
  assert.equal((await f.call("consent", f.owner, { consent: false })).status, 400);
  assert.equal((await f.call("consent", f.owner, { consent: true })).status, 201);
  assert.equal((await f.call("settings", f.owner, f.settings)).status, 409);
  assert.equal((await f.call("preview", f.owner, { locale: "es" })).status, 404);
  assert.equal(
    (await f.call("preview", f.owner, { locale: "en", text: "Arbitrary text" })).status,
    404,
  );
  assert.equal((await f.call("preview", f.owner, { locale: "en" })).status, 200);
  assert.deepEqual((await f.call("status", f.owner)).profile.previewReady, ["en"]);
  assert.equal(
    (await f.call("settings", f.owner, { ...f.settings, classroomIds: [f.secondClassroom] }))
      .status,
    403,
  );
  assert.equal((await f.call("settings", f.owner, f.settings)).status, 200);
  assert.equal((await f.call("status", f.owner)).profile.state, "active");
  assert.equal(f.syntheses.length, 1);
  assert.equal(f.syntheses[0].text, PREVIEW.en);
});

test("catalog matches the published transcript; playback is scoped, cached and private", async () => {
  const f = fixture();
  const content = JSON.parse(
    readFileSync(
      new URL("../data/missions/grades-6-8/community-garden.json", import.meta.url),
      "utf8",
    ),
  );
  for (const locale of ["en", "es"])
    assert.equal(lookupVoiceSegment({ ...activityFields, locale }), content.ui.listenDo[locale]);
  await f.activate();
  assert.equal(
    (await f.call("play", f.learner, { ...f.playFields, text: "Arbitrary text" })).status,
    404,
  );
  assert.equal(
    (await f.call("play", f.learner, { ...f.playFields, contentVersion: "2" })).status,
    404,
  );
  assert.equal(
    (await f.call("play", f.family, { ...f.playFields, classroomId: f.secondClassroom })).status,
    404,
  );
  assert.equal((await f.call("play", f.otherTeacher, f.playFields)).status, 404);
  const initial = await f.call("play", f.learner, f.playFields);
  assert.equal(initial.status, 200);
  assert.equal(initial.headers.get("Cache-Control"), "private, no-store");
  assert.equal(initial.headers.get("Content-Type"), "audio/mpeg");
  assert.equal(initial.headers.get("X-Instructional-Narrator"), "synthetic-teacher");
  assert.equal((await f.call("play", f.family, f.playFields)).status, 200);
  assert.equal(f.syntheses.length, 2);
  assert.equal(f.syntheses[1].text, content.ui.listenDo.en);
  f.sqlite.prepare("DELETE FROM connect_family_link WHERE family_id=?").run(f.family);
  assert.equal((await f.call("play", f.family, f.playFields)).status, 404);
  f.updateMetadata({ ...sourceVoice, sharing: { ...sourceVoice.sharing, status: "disabled" } });
  assert.equal((await f.call("play", f.learner, f.playFields)).status, 404);
});

test("request deduplication and durable budgets limit synthesis", async () => {
  const f = fixture();
  await f.activate();
  const calls = await Promise.all(
    Array.from({ length: 8 }, () => f.call("play", f.learner, f.playFields)),
  );
  assert.equal(
    calls.some((result) => result.ok),
    true,
  );
  assert.equal(f.syntheses.length, 2);
  f.env.CONNECT_VOICE_TEACHER_CHAR_LIMIT = "1";
  f.env.CONNECT_VOICE_MONTHLY_CHAR_LIMIT = "1";
  f.records.clear();
  assert.equal((await f.call("play", f.family, f.playFields, NOW + 61_000)).status, 404);
  assert.equal(f.syntheses.length, 2);
});

test("withdrawal invalidates cached playback and audio generated in flight; delete removes the app import", async () => {
  const f = fixture();
  await f.activate();
  f.onSynthesis(async () => {
    assert.equal((await f.call("withdraw", f.owner, {})).status, 200);
  });
  assert.equal((await f.call("play", f.learner, f.playFields)).status, 404);
  assert.equal(f.records.size, 1);
  assert.equal((await f.call("play", f.learner, f.playFields)).status, 404);
  assert.deepEqual(await (await f.call("delete", f.owner, {})).json(), {
    ok: true,
    cacheDeleted: true,
    providerImportDeleted: true,
  });
  assert.equal(f.records.size, 0);
  assert.equal((await f.call("status", f.owner)).profile.state, "deleted");
  assert.deepEqual(
    f.sqlite
      .prepare("SELECT event FROM connect_voice_event ORDER BY rowid")
      .all()
      .map(({ event }) => event),
    ["consented", "withdrawn", "deleted"],
  );
});

test("failed provider synthesis returns standard fallback and cannot charge twice during a reservation", async () => {
  const f = fixture();
  await f.activate();
  f.onSynthesis(() => {
    throw Error("synthetic provider outage");
  });
  assert.equal((await f.call("play", f.learner, f.playFields)).status, 404);
  assert.equal((await f.call("play", f.learner, f.playFields)).status, 404);
  assert.equal(f.syntheses.length, 2);
});
