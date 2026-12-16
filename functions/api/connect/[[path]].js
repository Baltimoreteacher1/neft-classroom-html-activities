import { handleClassroom, me, studentSignin } from "../../_lib/connect/classroom.js";
import { error, grantExpired, json, logout, readSession } from "../../_lib/connect/core.js";
import { googleReady, handleOauth, teacherSignupReady } from "../../_lib/connect/oauth.js";
import { handleProgress } from "../../_lib/connect/progress.js";
import { handleVoice, voiceAvailable } from "../../_lib/connect/voice.js";
import { handler } from "../../_lib/http.js";

const MAX_REQUEST_BYTES = 65536;

async function bodyFrom(request) {
  if (request.headers.get("Content-Type")?.split(";")[0]?.toLowerCase() !== "application/json")
    return null;
  if (!request.body || Number(request.headers.get("Content-Length")) > MAX_REQUEST_BYTES)
    return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(MAX_REQUEST_BYTES);
  let offset = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (offset + value.length > MAX_REQUEST_BYTES) {
      await reader.cancel();
      return null;
    }
    buffer.set(value, offset);
    offset += value.length;
  }
  try {
    const body = JSON.parse(new TextDecoder().decode(buffer.subarray(0, offset)));
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export function connectFeatures(env, url) {
  const enabled =
    env.CONNECT_ENABLED === "1" &&
    env.CONNECT_ORIGIN === url.origin &&
    env.CONNECT_DB &&
    env.CONNECT_PRIVACY_KEY?.length >= 32;
  const google = Boolean(enabled && googleReady(env));
  return {
    teacher: google && env.CONNECT_TEACHER === "1" && teacherSignupReady(env),
    student: Boolean(enabled && env.CONNECT_STUDENT === "1"),
    family: google && env.CONNECT_FAMILY === "1",
    progress: Boolean(enabled && env.CONNECT_PROGRESS === "1"),
    assignments: Boolean(enabled && env.CONNECT_ASSIGNMENTS === "1"),
    recommendations: Boolean(
      enabled && env.CONNECT_PROGRESS === "1" && env.CONNECT_RECOMMENDATIONS === "1",
    ),
    voice: Boolean(enabled && voiceAvailable(env)),
  };
}

export async function dispatchConnect(
  { request, env, params, waitUntil },
  { now = Date.now(), fetcher = fetch } = {},
) {
  const url = new URL(request.url);
  const path = [].concat(params.path || []).join("/");
  const features = connectFeatures(env, url);
  if (request.method === "GET" && path === "config") {
    return json({ features, google: features.teacher || features.family });
  }
  if (!Object.values(features).some(Boolean)) return error("unavailable", 404);
  if (!["GET", "POST"].includes(request.method)) return error("method", 405);
  if (request.method === "POST" && request.headers.get("Origin") !== url.origin) {
    return error("forbidden", 403);
  }
  try {
    // Default binding access targets the primary. No read-replica session may serve revoked grants.
    const db = env.CONNECT_DB;
    const current = await readSession(db, request, now);
    const session = current && features[current.role] ? current : null;
    const ctx = { env, db, request, url, session, now, features };
    if (path === "me" && request.method === "GET") return json(await me(ctx));
    if (path === "auth/start" || path === "auth/callback") {
      if (path === "auth/start" && waitUntil) waitUntil(grantExpired(db, now).catch(() => {}));
      return await handleOauth({ ...ctx, session: current }, path.slice(5), fetcher);
    }
    if (request.method === "POST") {
      const body = await bodyFrom(request);
      if (!body) return error("invalid-body");
      ctx.body = body;
      if (path === "auth/logout") return await logout({ ...ctx, session: current });
      if (path === "auth/student" && features.student) {
        return await studentSignin({ ...ctx, session: current });
      }
    }
    if (path === "progress" || path.startsWith("progress/")) {
      return features.progress ? await handleProgress(ctx, path) : error("unavailable", 404);
    }
    let result;
    if (path.startsWith("voice/")) {
      if (!features.voice) return error("unavailable", 404);
      result = await handleVoice(ctx, path.slice(6), fetcher);
    } else if (!(features.student || features.family || features.assignments)) {
      // Teacher sign-in alone is for the workspace account: there are no classrooms to read or make.
      return error("unavailable", 404);
    } else {
      result = await handleClassroom(ctx, path);
    }
    return result instanceof Response ? result : json(result);
  } catch {
    // Suppress credential, profile and request data from Pages error logs.
    return error("temporarily-unavailable", 503);
  }
}

// Session-cookie route: no CORS, and bodyFrom() above keeps its own 64 KB cap.
export const onRequest = handler({
  methods: ["GET", "POST"],
  cors: false,
  parseBody: false,
  handle: (context) => dispatchConnect(context),
});
