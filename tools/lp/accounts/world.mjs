// A whole Connect service in memory, driven through its real router. Every person and name here is made up.
import assert from "node:assert/strict";
import { dispatchConnect } from "../../../functions/api/connect/[[path]].js";
import { localConnectDatabase } from "../connect/sqlite.mjs";

export const origin = "https://thelanguagepage.test";
export function world(overrides = {}) {
  const { sqlite, db } = localConnectDatabase();
  const env = {
    CONNECT_DB: db,
    CONNECT_ENABLED: "1",
    CONNECT_ORIGIN: origin,
    CONNECT_PRIVACY_KEY: "synthetic-test-key-32-bytes-long-only",
    CONNECT_GOOGLE_CLIENT_ID: "synthetic-client.apps.googleusercontent.com",
    CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-fixture-not-a-real-value",
    CONNECT_TEACHER: "1",
    CONNECT_TEACHER_OPEN: "1",
    CONNECT_ACCOUNTS: "1",
    CONNECT_REAL_STUDENTS: "1",
    CONNECT_OWNER_EMAILS: "owner@gmail.com",
    ...overrides,
  };
  const w = { sqlite, env, now: Date.UTC(2026, 11, 16, 14), ip: "192.0.2.1" };
  let profile;
  let nonce;
  const fetcher = async () => {
    const encoded = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const claims = {
      iss: "https://accounts.google.com",
      aud: env.CONNECT_GOOGLE_CLIENT_ID,
      nonce,
      exp: w.now / 1000 + 3600,
      iat: w.now / 1000,
      email_verified: true,
      ...profile,
    };
    return Response.json({ id_token: `${encoded({ alg: "RS256" })}.${encoded(claims)}.synthetic` });
  };
  w.raw = async (method, path, { body, cookie, headers } = {}) => {
    const [route, query = ""] = path.split("?");
    const response = await dispatchConnect(
      {
        env,
        request: new Request(`${origin}/api/connect/${route}${query && `?${query}`}`, {
          method,
          headers: {
            Origin: origin,
            "CF-Connecting-IP": w.ip,
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(cookie ? { Cookie: cookie } : {}),
            ...headers,
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        }),
        params: { path: route.split("/") },
      },
      { now: w.now, fetcher },
    );
    const cookies = response.headers.getSetCookie();
    return {
      status: response.status,
      cookies,
      location: response.headers.get("Location"),
      cookie: cookies.find((c) => /^__Host-tlp-connect=/.test(c))?.split(";")[0],
      data: response.headers.has("Content-Type") ? await response.json() : null,
    };
  };
  w.get = (path, cookie) => w.raw("GET", path, { cookie });
  w.post = (path, body, cookie, headers) => w.raw("POST", path, { body, cookie, headers });
  w.ok = async (promise) => {
    const result = await promise;
    assert.equal(result.status, 200, JSON.stringify(result.data));
    return result.data;
  };
  let sub = 0;
  const people = new Map();
  w.google = async (role, email, place = "") => {
    if (!people.has(email)) people.set(email, String(++sub));
    profile = { sub: people.get(email), email };
    const start = await w.raw("GET", `auth/start?role=${role}${place && `&return=${place}`}`);
    const target = new URL(start.location);
    nonce = target.searchParams.get("nonce");
    const jar = start.cookies.map((c) => c.split(";")[0]).join("; ");
    return w.raw("GET", `auth/callback?state=${target.searchParams.get("state")}&code=synthetic`, {
      cookie: jar,
    });
  };
  /** An owner, an authorized organization, and an approved teacher with a class. */
  w.school = async ({ authorized = true } = {}) => {
    const owner = (await w.google("teacher", "owner@gmail.com")).cookie;
    const { orgId } = await w.ok(w.post("admin/org", { name: "Harbor Test School" }, owner));
    if (authorized)
      await w.ok(
        w.post(
          "admin/authorize",
          {
            orgId,
            authorized: true,
            note: "Fictional agreement for automated tests.",
            confirm: "school agreement on file",
          },
          owner,
        ),
      );
    return { owner, orgId };
  };
  w.teacher = async ({ owner, orgId }, email = "teacher@gmail.com", label = "Teacher One") => {
    const cookie = (await w.google("teacher", email)).cookie;
    await w.ok(w.post("teach/request", { label }, cookie));
    const { teachers } = await w.ok(w.get("admin/overview", owner));
    const teacherId = teachers.find((t) => t.label === label).id;
    await w.ok(w.post("admin/teacher", { teacherId, status: "approved", orgId }, owner));
    return { cookie, teacherId };
  };
  w.class = async (cookie, name = "Room", section = "601") =>
    (await w.ok(w.post("teach/classes", { name, section, gradeBand: "6-8" }, cookie))).classroom.id;
  w.students = async (cookie, classroomId, names) =>
    (await w.ok(w.post("teach/students", { classroomId, names }, cookie))).cards;
  w.signin = async (card, extra = {}) => {
    const result = await w.post("pin/signin", { loginId: card.loginId, pin: card.pin, ...extra });
    assert.equal(result.status, 200, JSON.stringify(result.data));
    return result.cookie;
  };
  return w;
}
export const uuid = () => crypto.randomUUID();
export const item = (key, value, base = 0) => ({
  key,
  base,
  mutationId: uuid(),
  value: typeof value === "string" ? value : JSON.stringify(value),
});
