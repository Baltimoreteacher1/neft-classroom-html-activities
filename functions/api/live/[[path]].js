// Live Class Mode, the front door (docs/language-page/live-class.md). This function decides who may open a room and
// passes the rest to the tlp-live-room Worker through the LIVE_ROOM service binding. It stores nothing and logs nothing.
//
//   GET  status?demo=<pilot code>   may a room open here, and is this browser a signed-in teacher?
//   POST rooms                      open a room. Needs the flag, the same site and a proven teacher
//   GET  rooms/<code>/socket        the room's WebSocket, for the host and the students
import { cleanLiveItems } from "../../../access-practice-lab/src/live-class/items.js";
import { isClassCode, normalizeCode } from "../../../shared/class-platform/contract.js";
import { liveClass, teacherRole } from "../../_lib/class-platform/store.js";
import { readSession } from "../../_lib/connect/core.js";
import { flagsForRequest } from "../../_lib/flags.js";
import {
  clientIp,
  createRateLimiter,
  json,
  readBodyCapped,
  tooManyRequests,
} from "../../_lib/http.js";
import { connectFeatures } from "../connect/[[path]].js";

const MAX_BODY = 400 * 1024;
const DEMO = /^pilot-[a-z]{2,20}$/;
const fail = (error, status) => json({ ok: false, error }, status);
// A class passcode is a secret someone could guess at, so tries per address are limited before the database is asked.
const tries = createRateLimiter({ max: 30, windowMs: 10 * 60_000 });

/** "" when a room may open, else why not. Both switches are read here, on the server: the page's own copy is a preview. */
export async function liveBlocked(request, env, demo) {
  const flags = await flagsForRequest(request, env, {
    demo: DEMO.test(demo || "") ? demo : undefined,
  });
  if (!flags.student_content_egress) return "egress-off";
  if (!flags.live_class) return "flag-off";
  return env.LIVE_ROOM ? "" : "no-room-service";
}

async function connectTeacher(request, env, url, now) {
  if (!connectFeatures(env, url).teacher) return false;
  return (await readSession(env.CONNECT_DB, request, now).catch(() => null))?.role === "teacher";
}

async function classTeacher(request, env, rawCode, now) {
  const code = normalizeCode(rawCode);
  if (!env.DB || !isClassCode(code)) return false;
  const cls = await liveClass(env.DB, code, now).catch(() => null);
  return Boolean(cls && (await teacherRole(request, env, cls)));
}

export async function dispatchLive({ request, env, params }, { now = Date.now() } = {}) {
  const url = new URL(request.url);
  const path = [].concat(params.path || []).join("/");

  if (path === "status") {
    if (request.method !== "GET") return fail("method", 405);
    const blocked = await liveBlocked(request, env, url.searchParams.get("demo"));
    return json({
      ok: true,
      open: !blocked,
      reason: blocked,
      teacher: await connectTeacher(request, env, url, now),
    });
  }

  if (path === "rooms") {
    if (request.method !== "POST") return fail("method", 405);
    if (request.headers.get("Origin") !== url.origin) return fail("forbidden", 403);
    const read = await readBodyCapped(request, MAX_BODY);
    if (read.response) return read.response;
    let body = null;
    try {
      body = JSON.parse(read.raw);
    } catch {
      /* refused below */
    }
    if (!body || typeof body !== "object") return fail("invalid-body", 400);
    const blocked = await liveBlocked(request, env, body.demo);
    if (blocked) return fail(blocked, blocked === "no-room-service" ? 503 : 403);
    let teacher = await connectTeacher(request, env, url, now);
    if (!teacher && body.classCode) {
      if (tries(clientIp(request), now)) return tooManyRequests();
      teacher = await classTeacher(request, env, body.classCode, now);
    }
    if (!teacher) return fail("teacher-only", 401);
    const items = cleanLiveItems(body.items);
    if (!items.length) return fail("no-items", 400);
    const room = {
      title: String(body.title || "").slice(0, 80),
      items,
      names: body.names === "choice" ? "choice" : "assigned",
      teams: Number(body.teams) || 0,
    };
    return env.LIVE_ROOM.fetch("https://live-room/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": clientIp(request) },
      body: JSON.stringify(room),
    });
  }

  const code = /^rooms\/([A-Za-z0-9]{6})\/socket$/.exec(path)?.[1]?.toUpperCase();
  if (!code) return fail("not-found", 404);
  if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
    return fail("websocket-only", 426);
  // A browser sends the page's address with every socket: another site cannot open one with this visitor's connection.
  if (request.headers.get("Origin") !== url.origin) return fail("forbidden", 403);
  if (!env.LIVE_ROOM) return fail("no-room-service", 503);
  return env.LIVE_ROOM.fetch(`https://live-room/rooms/${code}`, {
    headers: { Upgrade: "websocket", "CF-Connecting-IP": clientIp(request) },
  });
}

export const onRequest = (context) =>
  dispatchLive(context).catch((problem) => {
    console.error(JSON.stringify({ live: "failed", kind: problem?.name || "Error" }));
    return fail("temporarily-unavailable", 503);
  });
