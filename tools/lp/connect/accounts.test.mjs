import assert from "node:assert/strict";
import test from "node:test";
import { ACTIVITY } from "../../../functions/_lib/connect/classroom.js";
import { dispatchConnect } from "../../../functions/api/connect/[[path]].js";
import { localConnectDatabase } from "./sqlite.mjs";

const origin = "https://thelanguagepage.test";
const initialTime = Date.UTC(2026, 11, 12);
function world() {
  const { sqlite, db } = localConnectDatabase({ accountsOnly: true });
  const env = {
    CONNECT_DB: db,
    CONNECT_ENABLED: "1",
    CONNECT_ORIGIN: origin,
    CONNECT_PRIVACY_KEY: "synthetic-test-key-32-bytes-long-only",
    CONNECT_GOOGLE_CLIENT_ID: "synthetic-client.apps.googleusercontent.com",
    CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-fixture-not-a-real-value",
    CONNECT_TEACHER: "1",
    CONNECT_TEACHER_EMAILS: "teacher1@gmail.com,teacher2@gmail.com",
    CONNECT_STUDENT: "1",
    CONNECT_FAMILY: "1",
    CONNECT_ASSIGNMENTS: "1",
  };
  let now = initialTime;
  let providerRequests = 0;
  let profile;
  let lastVerifier;
  let issuedNonce;
  const fetcher = async (url, options) => {
    providerRequests += 1;
    assert.equal(url, "https://oauth2.googleapis.com/token");
    assert.equal(options.redirect, "manual");
    assert.equal(options.body.get("redirect_uri"), `${origin}/api/connect/auth/callback`);
    assert.equal(options.body.get("client_id"), env.CONNECT_GOOGLE_CLIENT_ID);
    lastVerifier = options.body.get("code_verifier");
    const encoded = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const claims = {
      iss: "https://accounts.google.com",
      aud: env.CONNECT_GOOGLE_CLIENT_ID,
      nonce: issuedNonce,
      exp: now / 1000 + 3600,
      iat: now / 1000,
      ...profile,
    };
    return Response.json({ id_token: `${encoded({ alg: "RS256" })}.${encoded(claims)}.synthetic` });
  };
  async function call(path, { body, cookie, query = "", headers, requestOrigin = origin } = {}) {
    const response = await dispatchConnect(
      {
        env,
        request: new Request(`${requestOrigin}/api/connect/${path}${query}`, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            Origin: requestOrigin,
            "CF-Connecting-IP": "192.0.2.1",
            ...(body === undefined ? {} : { "Content-Type": "application/json" }),
            ...(cookie ? { Cookie: cookie } : {}),
            ...headers,
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        }),
        params: { path: path.split("/") },
      },
      { now, fetcher },
    );
    const cookies = response.headers.getSetCookie();
    return {
      status: response.status,
      location: response.headers.get("Location"),
      headers: response.headers,
      cookies,
      cookie: cookies.at(-1)?.split(";")[0],
      data: response.headers.has("Content-Type") ? await response.json() : null,
    };
  }
  async function adult(role, email, sub, extras = {}) {
    profile = { sub, email, email_verified: true, ...extras };
    const start = await call("auth/start", { query: `?role=${role}` });
    assert.equal(start.status, 303);
    const redirect = new URL(start.location);
    assert.equal(redirect.hostname, "accounts.google.com");
    assert.equal(redirect.searchParams.get("code_challenge_method"), "S256");
    issuedNonce = redirect.searchParams.get("nonce");
    assert.match(start.cookies[0], /Secure; HttpOnly; SameSite=Lax/);
    const query = `?state=${redirect.searchParams.get("state")}&code=synthetic-code`;
    const result = await call("auth/callback", { cookie: start.cookie, query });
    if (result.location === "/connect/") {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(lastVerifier));
      assert.equal(
        Buffer.from(bytes).toString("base64url"),
        redirect.searchParams.get("code_challenge"),
      );
      assert.match(
        result.cookies[1],
        /^__Host-tlp-connect=.+; Path=\/; Max-Age=.+; Secure; HttpOnly; SameSite=Lax$/,
      );
      assert.equal(
        (await call("auth/callback", { cookie: start.cookie, query })).location,
        "/connect/?auth=failed",
      );
    }
    return result;
  }
  return {
    sqlite,
    env,
    call,
    adult,
    advance: (ms) => {
      now += ms;
    },
    providerRequests: () => providerRequests,
  };
}

async function setup(w) {
  const teacher = (await w.adult("teacher", "teacher1@gmail.com", "1")).cookie;
  const other = (await w.adult("teacher", "teacher2@gmail.com", "2")).cookie;
  assert.equal((await w.call("me", { cookie: teacher })).data.role, "teacher");
  const created = await w.call("classrooms", {
    cookie: teacher,
    body: { name: "Period 1", gradeBand: "6-8" },
  });
  assert.equal(created.status, 200, JSON.stringify(created.data));
  const classroomId = created.data.classroom.id;
  const profile = await w.call("learners", {
    cookie: teacher,
    body: { classroomId, alias: "Comet" },
  });
  assert.equal(profile.status, 200, JSON.stringify(profile.data));
  const learnerId = profile.data.learner.id;
  return { teacher, other, classroomId, learnerId, code: profile.data.code };
}

test("flags are off by default, origin-bound, and responses cannot be cached", async () => {
  const w = world();
  for (const res of [
    await w.call("config", { requestOrigin: "https://other.test" }),
    await (async () => {
      delete w.env.CONNECT_ENABLED;
      return w.call("config");
    })(),
  ]) {
    assert.ok(Object.values(res.data.features).every((flag) => flag === false));
    assert.match(res.headers.get("Cache-Control"), /no-store/);
  }
  assert.equal((await w.call("auth/start", { query: "?role=teacher" })).status, 404);
  assert.equal(w.providerRequests(), 0);
});

test("OAuth rejects unapproved teachers, unverified profiles and an unbound callback", async () => {
  const w = world();
  assert.equal(
    (await w.call("auth/callback", { query: "?state=x&code=spoof" })).location,
    "/connect/?auth=failed",
  );
  assert.equal(w.providerRequests(), 0);
  assert.equal(
    (await w.adult("teacher", "other@gmail.com", "99")).location,
    "/connect/?auth=failed",
  );
  assert.equal(
    (await w.adult("family", "family@example.com", "100")).location,
    "/connect/?auth=failed",
  );
  assert.equal(
    (await w.adult("family", "family@gmail.com", "101", { email_verified: false })).location,
    "/connect/?auth=failed",
  );
  for (const extra of [
    { aud: "another-client" },
    { nonce: "another-session" },
    { iss: "https://other.test" },
    { exp: 1 },
  ]) {
    assert.equal(
      (await w.adult("teacher", "teacher1@gmail.com", "1", extra)).location,
      "/connect/?auth=failed",
    );
  }
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) n FROM connect_adult").get().n, 0);
});

test("sign-in stays unavailable until both Google values look like Google's", async () => {
  for (const wrong of [
    { CONNECT_GOOGLE_CLIENT_ID: "SomeWord" },
    { CONNECT_GOOGLE_CLIENT_ID: "https://1-a.apps.googleusercontent.com" },
    { CONNECT_GOOGLE_CLIENT_SECRET: "SomeWord" },
    { CONNECT_GOOGLE_CLIENT_SECRET: undefined },
  ]) {
    const w = world();
    Object.assign(w.env, wrong);
    assert.equal((await w.call("config")).data.features.teacher, false);
    assert.equal((await w.call("auth/start", { query: "?role=teacher" })).status, 404);
  }
});

test("open teacher sign-in: any verified Google account, and only where nothing about students is kept", async () => {
  const open = {
    CONNECT_TEACHER_OPEN: "1",
    CONNECT_TEACHER_EMAILS: "",
    CONNECT_TEACHER_DOMAINS: "",
  };
  const only = { CONNECT_STUDENT: "0", CONNECT_FAMILY: "0", CONNECT_ASSIGNMENTS: "0" };
  const w = world();
  Object.assign(w.env, open, only);
  const { features } = (await w.call("config")).data;
  assert.equal(features.teacher, true);
  for (const [email, sub] of [
    ["someone@gmail.com", "501"],
    ["someone@outlook.example", "502"], // a Google account with another provider's address
  ])
    assert.equal((await w.adult("teacher", email, sub)).location, "/strategies/account/", email);
  // Still refused: an unverified address, another app's token, and a family sign-in.
  for (const extra of [{ email_verified: false }, { aud: "another-client" }, { nonce: "x" }])
    assert.equal(
      (await w.adult("teacher", "a@gmail.com", "503", extra)).location,
      "/strategies/account/?auth=failed",
    );
  assert.equal((await w.call("auth/start", { query: "?role=family" })).status, 404);
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) n FROM connect_adult").get().n, 2);
  // No classroom can be read or made through a teacher-only sign-in.
  const teacher = await w.adult("teacher", "someone@gmail.com", "501");
  const made = await w.call("classrooms", {
    cookie: teacher.cookie,
    body: { name: "Room", gradeBand: "6-8" },
  });
  assert.equal(made.status, 404);
  // Turning on any student or family part closes open sign-in again.
  for (const part of [
    "CONNECT_STUDENT",
    "CONNECT_FAMILY",
    "CONNECT_PROGRESS",
    "CONNECT_ASSIGNMENTS",
    "CONNECT_VOICE",
  ]) {
    const guarded = world();
    Object.assign(guarded.env, open, only, { [part]: "1" });
    assert.equal((await guarded.call("config")).data.features.teacher, false, part);
  }
});

test("classrooms enforce teacher ownership, CSRF and role boundaries", async () => {
  const w = world();
  const { teacher, other, classroomId } = await setup(w);
  const query = `?id=${classroomId}`;
  assert.equal((await w.call("classroom", { query, cookie: other })).status, 404);
  assert.equal((await w.call("classroom", { query })).status, 401);
  assert.equal(
    (await w.call("classroom", { query, cookie: teacher })).data.learners[0].alias,
    "Comet",
  );
  assert.equal(
    (
      await w.call("archive", {
        body: { classroomId },
        cookie: teacher,
        headers: { Origin: "https://other.test" },
      })
    ).status,
    403,
  );
  assert.equal((await w.call("archive", { body: { classroomId }, cookie: teacher })).status, 200);
  assert.equal((await w.call("classroom", { query, cookie: teacher })).status, 404);
});

test("student exchanges are one-time, second devices work, recovery and logout revoke sessions", async () => {
  const w = world();
  const { teacher, classroomId, learnerId, code } = await setup(w);
  const attempts = await Promise.all([
    w.call("auth/student", { body: { code } }),
    w.call("auth/student", { body: { code } }),
  ]);
  assert.deepEqual(attempts.map((result) => result.status).sort(), [200, 401]);
  const first = attempts.find((result) => result.status === 200).cookie;
  const member = { classroomId, learnerId };
  const invite = await w.call("student-device-invitations", { cookie: teacher, body: member });
  const second = (await w.call("auth/student", { body: { code: invite.data.code } })).cookie;
  assert.equal((await w.call("me", { cookie: first })).data.role, "student");
  assert.equal((await w.call("me", { cookie: second })).data.learner.id, learnerId);
  assert.equal(
    (await w.call("classroom", { cookie: first, query: `?id=${classroomId}` })).status,
    401,
  );
  const recovery = await w.call("student-invitations", { cookie: teacher, body: member });
  assert.equal(recovery.status, 200);
  for (const cookie of [first, second])
    assert.equal((await w.call("me", { cookie })).data.role, null);
  const fresh = (await w.call("auth/student", { body: { code: recovery.data.code } })).cookie;
  assert.equal((await w.call("auth/logout", { cookie: fresh, body: {} })).status, 200);
  assert.equal((await w.call("me", { cookie: fresh })).data.role, null);
});

test("family invite requires the intended adult, allows two children, and grant revocation is scoped", async () => {
  const w = world();
  const { teacher, classroomId, learnerId } = await setup(w);
  const caregiver = (await w.adult("family", "family@gmail.com", "3")).cookie;
  const stranger = (await w.adult("family", "stranger@gmail.com", "4")).cookie;
  const inviteInfo = { classroomId, learnerId, email: "family@gmail.com" };
  const invite = await w.call("family-invitations", { cookie: teacher, body: inviteInfo });
  assert.equal(invite.status, 200);
  const body = { code: invite.data.code };
  assert.equal((await w.call("family/redeem", { body, cookie: stranger })).status, 401);
  assert.equal((await w.call("family/redeem", { body, cookie: caregiver })).status, 200);
  assert.equal((await w.call("family/redeem", { body, cookie: caregiver })).status, 401);
  const child = (
    await w.call("learners", { cookie: teacher, body: { classroomId, alias: "Falcon" } })
  ).data.learner;
  const childInvite = (
    await w.call("family-invitations", {
      cookie: teacher,
      body: { ...inviteInfo, learnerId: child.id },
    })
  ).data;
  assert.equal(
    (await w.call("family/redeem", { cookie: caregiver, body: { code: childInvite.code } })).status,
    200,
  );
  assert.equal((await w.call("me", { cookie: caregiver })).data.children.length, 2);
  assert.equal((await w.call("me", { cookie: stranger })).data.children.length, 0);
  const family = (await w.call("me", { cookie: caregiver })).data;
  assert.equal(
    (
      await w.call("family/revoke", {
        cookie: teacher,
        body: { classroomId, learnerId, familyId: family.subjectId },
      })
    ).status,
    200,
  );
  assert.deepEqual(
    (await w.call("me", { cookie: caregiver })).data.children.map(({ id }) => id),
    [child.id],
  );
});

test("class codes rotate, expire, cap enrollment, and cannot sign into student records", async () => {
  const w = world();
  const { teacher, other, classroomId, code } = await setup(w);
  const student = (await w.call("auth/student", { body: { code } })).cookie;
  const next = await w.call("classrooms", {
    cookie: other,
    body: { name: "Period 2", gradeBand: "6-8" },
  });
  const classroom2 = next.data.classroom.id;
  async function issue() {
    return (
      await w.call("classroom-invitations", {
        cookie: other,
        body: { classroomId: classroom2, limit: 1 },
      })
    ).data.code;
  }
  const rotated = await issue();
  const current = await issue();
  assert.equal((await w.call("enroll", { cookie: student, body: { code: rotated } })).status, 401);
  assert.equal((await w.call("auth/student", { body: { code: current } })).status, 401);
  assert.equal((await w.call("enroll", { cookie: student, body: { code: current } })).status, 200);
  assert.deepEqual(
    (await w.call("me", { cookie: student })).data.classrooms.map(({ id }) => id),
    [classroomId, classroom2],
  );
  const secondInvite = await w.call("learners", {
    cookie: teacher,
    body: { classroomId, alias: "Raven" },
  });
  const second = (await w.call("auth/student", { body: { code: secondInvite.data.code } })).cookie;
  assert.equal((await w.call("enroll", { cookie: second, body: { code: current } })).status, 401);
  const timed = await issue();
  w.advance(8 * 86400000);
  assert.equal((await w.call("enroll", { cookie: second, body: { code: timed } })).status, 401);
});

test("assigned activity is readable only inside authorized classroom context", async () => {
  const w = world();
  const { teacher, other, classroomId, code } = await setup(w);
  const student = (await w.call("auth/student", { body: { code } })).cookie;
  const body = { classroomId, activityId: ACTIVITY.id };
  assert.equal((await w.call("assignments", { body, cookie: other })).status, 404);
  const created = await w.call("assignments", { body, cookie: teacher });
  assert.equal(created.status, 200);
  const query = `?classroomId=${classroomId}`;
  assert.equal(
    (await w.call("assignments", { query, cookie: student })).data.assignments[0].href,
    ACTIVITY.href,
  );
  assert.equal((await w.call("assignments", { query })).status, 404);
});

test("credential attempts are durably rate-limited without retaining an IP", async () => {
  const w = world();
  for (let attempt = 0; attempt < 60; attempt++) {
    assert.equal((await w.call("auth/student", { body: { code: "bad" } })).status, 401);
  }
  assert.equal((await w.call("auth/student", { body: { code: "bad" } })).status, 429);
  assert.equal(w.sqlite.prepare("SELECT hits FROM connect_rate").get().hits, 61);
  assert.notEqual(w.sqlite.prepare("SELECT bucket FROM connect_rate").get().bucket, "192.0.2.1");
});

test("no server code uses a fetch option the Workers runtime refuses", async () => {
  // Node accepts redirect: "error", Workers throws on it, so only a source check catches this before production.
  const { readdirSync, readFileSync } = await import("node:fs");
  const root = new URL("../../../functions/", import.meta.url);
  const bad = readdirSync(root, { recursive: true })
    .filter((f) => /\.(js|ts)$/.test(f))
    .filter((f) => /redirect:\s*["']error["']/.test(readFileSync(new URL(f, root), "utf8")));
  assert.deepEqual(bad, []);
});
