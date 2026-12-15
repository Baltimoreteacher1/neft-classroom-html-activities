// Shared pieces of /api/workspace/*: responses, bounded bodies, constant-time comparison and rate limits.
// Database helpers come from Connect so there is one implementation of them.
import { base64url, json as connectJson, get, run } from "../connect/core.js";

export { all, get, hash, id, isId, isToken, randomToken, run, stmt } from "../connect/core.js";

const encoder = new TextEncoder();
export const MAX_BODY_BYTES = 65_536;
export const DAY = 86_400_000;

export const json = (value, status = 200) =>
  connectJson(value, status, { "X-Robots-Tag": "noindex" });
export const ok = (body = {}, status = 200) => ({ status, body: { ok: true, ...body } });
export const fail = (error, status = 400, extra = {}) => ({
  status,
  body: { ok: false, error, ...extra },
});

/** The request body as bytes, or null when it is missing or larger than `max` (whatever Content-Length says). */
export async function readBytes(request, max) {
  if (!request.body || Number(request.headers.get("Content-Length")) > max) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export const isObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
/** True when `value` is an object that has no key outside `keys`. */
export const onlyKeys = (value, keys) =>
  isObject(value) && Object.keys(value).every((k) => keys.includes(k));

export async function jsonBody(request) {
  const type = request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") return null;
  const bytes = await readBytes(request, MAX_BODY_BYTES);
  if (!bytes) return null;
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes));
    return isObject(body) ? body : null;
  } catch {
    return null;
  }
}

export async function hmac(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = typeof data === "string" ? encoder.encode(data) : data;
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes));
}
export const privateHash = async (env, context, value) =>
  base64url(await hmac(env.WORKSPACE_PRIVACY_KEY, `${context}\0${value}`));

/** Compare every byte whatever the first difference is. Lengths are not secret: both sides are digests. */
export function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
/** Compare two secrets through keyed digests, so neither content nor length shows in the time taken. */
export async function equalSecret(env, a, b) {
  const [x, y] = await Promise.all([a, b].map((v) => hmac(env.WORKSPACE_PRIVACY_KEY, String(v))));
  return equalBytes(x, y);
}

/** Count one hit for `key` (the caller's IP unless given) on `route`; true when over `limit` in the window. */
export async function limited({ db, env, request, now }, route, limit, windowMs = 600_000, key) {
  const who = key ?? (request.headers.get("CF-Connecting-IP") || "local");
  const bucket = await privateHash(env, `limit-${route}`, who);
  const window = Math.floor(now / windowMs) * windowMs;
  const row = await get(
    db,
    `INSERT INTO workspace_rate(bucket, window, hits) VALUES (?,?,1)
     ON CONFLICT(bucket, window) DO UPDATE SET hits=hits+1 RETURNING hits`,
    bucket,
    window,
  );
  if (row.hits === 1) await run(db, "DELETE FROM workspace_rate WHERE window<?", now - DAY);
  return row.hits > limit;
}

/** The row every other teacher-owned row hangs from. Made on the first write, never on a read. */
export const ensureAccount = (db, teacherId, now) =>
  run(
    db,
    "INSERT INTO workspace_account(teacher_id, created_at) VALUES (?,?) ON CONFLICT DO NOTHING",
    teacherId,
    now,
  );
