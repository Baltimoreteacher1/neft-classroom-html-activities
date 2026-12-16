import { readCookie } from "../teacher-session.js";

const encoder = new TextEncoder();
const SESSION = "__Host-tlp-connect";
const SESSION_AGE = 60 * 60 * 24 * 30;
const SHARED_AGE = 60 * 60 * 10;
export const CODE_AGE = 1000 * 60 * 60 * 24 * 7;
export const OAUTH_COOKIE = "__Host-tlp-connect-oauth";

export const json = (value, status = 200, headers = {}) =>
  new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
export const error = (code, status = 400) => json({ ok: false, error: code }, status);

export function randomToken(bytes = 32) {
  const values = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...values))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}

export function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export async function hash(text) {
  return base64url(await sha256(text));
}

export async function privateHash(env, context, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.CONNECT_PRIVACY_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return base64url(
    new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(`${context}\0${value}`))),
  );
}

export const id = () => randomToken(18);
export const isId = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{24}$/.test(value);
export const isToken = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
export const stmt = (db, sql, ...args) => db.prepare(sql).bind(...args);
export const get = (db, sql, ...args) => stmt(db, sql, ...args).first();
export const run = (db, sql, ...args) => stmt(db, sql, ...args).run();
export async function all(db, sql, ...args) {
  return (await stmt(db, sql, ...args).all()).results;
}

/** `seconds` null: a cookie the browser drops when it closes. */
export function cookie(name, value, seconds) {
  const age = seconds === null ? "" : ` Max-Age=${seconds};`;
  return `${name}=${value}; Path=/;${age} Secure; HttpOnly; SameSite=Lax`;
}

export function requestCookie(request, name) {
  return readCookie(request.headers.get("Cookie"), name);
}

export async function readSession(db, request, now) {
  const token = requestCookie(request, SESSION);
  if (!isToken(token)) return null;
  const session = await get(
    db,
    "SELECT id AS sessionId, role, subject_id AS subjectId FROM connect_session WHERE id=? AND expires_at>?",
    await hash(token),
    now,
  );
  return session || null;
}

/** `shared`: a classroom computer. The session ends with the school day, or sooner when the browser closes. */
export async function sessionInsert(db, role, subjectId, now, { shared = false } = {}) {
  const token = randomToken();
  const sessionId = await hash(token);
  const expiresAt = now + (shared ? SHARED_AGE : SESSION_AGE) * 1000;
  return {
    sessionId,
    expiresAt,
    statement: stmt(
      db,
      "INSERT INTO connect_session VALUES (?,?,?,?)",
      sessionId,
      role,
      subjectId,
      expiresAt,
    ),
    cookie: cookie(SESSION, token, shared ? null : SESSION_AGE),
  };
}

export async function logout({ db, session }) {
  if (session) await run(db, "DELETE FROM connect_session WHERE id=?", session.sessionId);
  return json({ ok: true }, 200, { "Set-Cookie": cookie(SESSION, "", 0) });
}

export async function limited({ db, env, request, now }, route, limit, windowMs = 600_000) {
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const bucket = await privateHash(env, `connect-limit-${route}`, ip);
  const window = Math.floor(now / windowMs) * windowMs;
  const row = await get(
    db,
    `INSERT INTO connect_rate(bucket, window, hits) VALUES (?,?,1)
     ON CONFLICT(bucket, window) DO UPDATE SET hits=hits+1 RETURNING hits`,
    bucket,
    window,
  );
  return row.hits > limit;
}

export function grantExpired(db, now) {
  return db.batch([
    stmt(db, "DELETE FROM connect_rate WHERE window<?", now - 86_400_000),
    stmt(db, "DELETE FROM connect_oauth WHERE expires_at<=?", now),
    stmt(db, "DELETE FROM connect_session WHERE expires_at<=?", now),
    stmt(db, "DELETE FROM connect_invite WHERE expires_at<=?", now),
  ]);
}
