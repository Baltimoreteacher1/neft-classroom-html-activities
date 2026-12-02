/* =============================================================================
 * 3D game score events — Cloudflare Pages Function
 * -----------------------------------------------------------------------------
 * The engine3d runtime (games/engine3d/progress.js -> reportScore) and the
 * arcades POST a score event to /api/scores on every answer. This persists each
 * event so the results pipeline can report not just the score but WHICH
 * sub-skill failed (via the misconceptionTag carried on the payload).
 *
 * Routes (catch-all under /api/scores):
 *   POST /api/scores            { gameId, standard, level, points, correct,
 *                                 total, steps, misconceptionTag, ts, ... }
 *   POST /api/scores/report     same as POST /api/scores
 *   POST /api/scores/progress   per-game progress mirror (whitelisted fields)
 *   GET  /api/scores/health     -> { ok, backend, d1 }
 *   GET  /api/scores?gameId=ID  -> { ok, events: [...] }   (recent events, one game)
 *   GET  /api/scores            -> events across ALL games: needs x-teacher-key
 *   GET  /api/scores/progress?gameId=ID[&saveCode=CODE]
 *
 * Storage: Cloudflare D1, bound as `env.DB`. If the binding is absent, data
 * routes return HTTP 503 and the client engine keeps queuing/using
 * localStorage; nothing breaks.
 *
 * What protects it (there is still no per-student credential, so none of this is
 * authentication):
 *   - Browser origin allowlist (functions/_lib/security/origin.js): no wildcard
 *     CORS. A POST that names an Origin outside this site's own gets 403.
 *     Non-browser clients can still send any Origin or none.
 *   - Body capped at 8 KB while streaming (413). Every field is typed, length
 *     limited and character limited; unknown fields are dropped, so free text is
 *     never stored. Bad shape: 400.
 *   - Per-IP rate limit in memory, per isolate (429). Best effort only: it stops
 *     a runaway loop, not a determined caller.
 *   - Listing events across all games needs the site teacher key
 *     (x-teacher-key, constant-time compare, header only). Row counts are capped.
 * Unauthenticated callers can still insert rows and can still read or overwrite a
 * progress row if they know its gameId and saveCode. Keep stored data free of
 * anything sensitive.
 * ========================================================================== */

import { teacherRole } from "../../_lib/class-platform/store.js";
import { clientIp, createRateLimiter, readBodyCapped } from "../../_lib/http.js";
import { corsHeaders, foreignOrigin } from "../../_lib/security/origin.js";

const MAX_BODY_BYTES = 8192;
const MAX_STATE_CHARS = 2000;
const LIST_DEFAULT = 200;
const LIST_MAX = 500;

// One IP is a whole classroom behind a school NAT, and every answer is an event,
// so the write limit is high. It bounds floods, not normal use.
const writeLimited = createRateLimiter({ max: 600, windowMs: 60_000 });
const readLimited = createRateLimiter({ max: 120, windowMs: 60_000 });

const GAME_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,119}$/;
const SAVE_CODE_RE = /^[A-Za-z0-9_-]{1,40}$/;
const TAG_STRIP_RE = /[^A-Za-z0-9._:/ -]/g;
// Fields the progress mirror keeps. Everything else in the body is dropped.
const PROGRESS_FIELDS = [
  "gameId",
  "standard",
  "level",
  "points",
  "correct",
  "total",
  "steps",
  "misconceptionTag",
  "saveCode",
  "lesson",
  "ts",
];

function respond(request, obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...corsHeaders(request),
      ...extra,
    },
  });
}

class BadPayload extends Error {}

/** A short id/tag: strings only, trimmed, characters outside the safe set removed, length capped. */
function shortText(v, max) {
  if (v === undefined || v === null || v === "") return "";
  if (typeof v !== "string") throw new BadPayload("text field must be a string");
  return v.replace(TAG_STRIP_RE, "").replace(/ {2,}/g, " ").trim().slice(0, max);
}

function num(v, { min, max, fallback = 0 }) {
  if (v === undefined || v === null || v === "") return fallback;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "object") throw new BadPayload("number field must be a number");
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function timestamp(v) {
  if (typeof v === "object" && v !== null) throw new BadPayload("ts must be a date");
  const d = v ? new Date(typeof v === "string" ? v.slice(0, 40) : v) : null;
  return d && Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString();
}

/**
 * Validate a score or progress body into the only fields that are ever stored.
 * Throws BadPayload for a body that is not an object, a gameId that is missing or outside
 * [A-Za-z0-9._:/-] (120 max), or a scalar field that arrives as an object or array.
 */
export function cleanBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new BadPayload("object");
  if (typeof body.gameId !== "string" || !GAME_ID_RE.test(body.gameId))
    throw new BadPayload("gameId");
  const saveCode = typeof body.saveCode === "string" ? body.saveCode.trim() : "";
  return {
    gameId: body.gameId,
    standard: shortText(body.standard, 120),
    level: num(body.level, { min: 0, max: 99, fallback: 1 }),
    points: num(body.points, { min: -1_000_000, max: 1_000_000 }),
    correct: num(body.correct, { min: 0, max: 100_000 }),
    // Progress rows keep the running score here, which a game may take below zero.
    total: num(body.total, { min: -1_000_000, max: 1_000_000 }),
    steps: num(body.steps, { min: 0, max: 1_000_000 }),
    misconceptionTag: shortText(body.misconceptionTag, 120),
    saveCode: SAVE_CODE_RE.test(saveCode) ? saveCode : "",
    lesson: shortText(body.lesson, 120),
    ts: timestamp(body.ts),
  };
}

async function ensureSchema(db) {
  // Idempotent: safe to call on every request.
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS game_scores (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id         TEXT NOT NULL,
        standard        TEXT,
        level           INTEGER,
        points          INTEGER DEFAULT 0,
        correct         INTEGER DEFAULT 0,
        total           INTEGER DEFAULT 0,
        steps           INTEGER DEFAULT 0,
        misconception_tag TEXT,
        save_code       TEXT,
        created_at      TEXT NOT NULL
      )`,
    )
    .run();
  // Latest per-game progress mirror (one row per game/saveCode).
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS game_progress (
        game_id     TEXT NOT NULL,
        save_code   TEXT NOT NULL DEFAULT '',
        level       INTEGER,
        total       INTEGER DEFAULT 0,
        steps       INTEGER DEFAULT 0,
        state_json  TEXT,
        updated_at  TEXT NOT NULL,
        PRIMARY KEY (game_id, save_code)
      )`,
    )
    .run();
}

async function upsertProgress(db, clean) {
  const nowIso = new Date().toISOString();
  const state = {};
  for (const key of PROGRESS_FIELDS) state[key] = clean[key];
  const stateJson = JSON.stringify(state);
  if (stateJson.length > MAX_STATE_CHARS) throw new BadPayload("state too large");
  await db
    .prepare(
      `INSERT INTO game_progress
         (game_id, save_code, level, total, steps, state_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(game_id, save_code) DO UPDATE SET
         level = excluded.level,
         total = excluded.total,
         steps = excluded.steps,
         state_json = excluded.state_json,
         updated_at = excluded.updated_at`,
    )
    .bind(clean.gameId, clean.saveCode, clean.level, clean.total, clean.steps, stateJson, nowIso)
    .run();
  return nowIso;
}

/**
 * `total` on a game_scores row is the number of ATTEMPTS the row represents —
 * the denominator of an accuracy ratio — and `correct` is how many of them were
 * right. A client that posts a running score here (engine3d did until 2026-07-28)
 * silently destroys every accuracy figure downstream: SUM(total) became a sum of
 * scores, so the usage report showed "18 correct / 1455 attempted", and negative
 * scores wrote total = -4. Storage is the last place that can refuse nonsense,
 * so the invariant is enforced here rather than trusted from the client:
 *   total >= 1  and  0 <= correct <= total
 * Clamping (not rejecting) keeps this fail-open — a miscounting game still
 * records that play happened instead of vanishing from telemetry entirely.
 */
function normalizeAttempts(clean) {
  const total = Math.max(1, clean.total);
  return { total, correct: Math.min(clean.correct, total) };
}

async function insertEvent(db, clean) {
  const { total, correct } = normalizeAttempts(clean);
  await db
    .prepare(
      `INSERT INTO game_scores
         (game_id, standard, level, points, correct, total, steps,
          misconception_tag, save_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      clean.gameId,
      clean.standard,
      clean.level,
      clean.points,
      correct,
      total,
      clean.steps,
      clean.misconceptionTag || null,
      clean.saveCode || null,
      clean.ts,
    )
    .run();
  return clean.ts;
}

function rowToEvent(row) {
  return {
    gameId: row.game_id,
    standard: row.standard,
    level: row.level,
    points: row.points,
    correct: !!row.correct,
    total: row.total,
    steps: row.steps,
    misconceptionTag: row.misconception_tag,
    createdAt: row.created_at,
  };
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const method = request.method.toUpperCase();
  const reply = (obj, status, extra) => respond(request, obj, status, extra);

  if (method === "OPTIONS") {
    // A preflight from a foreign origin gets no CORS headers, so the browser refuses the real request.
    return foreignOrigin(request)
      ? reply({ ok: false, error: "origin-not-allowed" }, 403)
      : new Response(null, { status: 204, headers: corsHeaders(request) });
  }

  const seg = (params.path && params.path[0]) || "";

  // Health works even without D1 so the client can probe availability.
  if (seg === "health") {
    return reply({ ok: true, backend: "cloudflare", d1: !!env.DB });
  }

  if (method === "POST" && foreignOrigin(request)) {
    return reply({ ok: false, error: "origin-not-allowed" }, 403);
  }

  const ip = clientIp(request);
  if ((method === "POST" ? writeLimited(ip) : readLimited(ip)) === true) {
    return reply({ ok: false, error: "rate-limited" }, 429, { "Retry-After": "60" });
  }

  // All data routes require the D1 binding. Absent -> graceful 503.
  if (!env.DB) {
    return reply(
      {
        ok: false,
        error: "backend-not-configured",
        message:
          "D1 binding 'DB' is not set. Falling back to local storage. See SAVE_RESUME_SYSTEM.md.",
      },
      503,
    );
  }

  try {
    await ensureSchema(env.DB);

    // POST /api/scores[/report] and /api/scores/progress share parsing and validation.
    if (method === "POST" && (seg === "" || seg === "report" || seg === "progress")) {
      const read = await readBodyCapped(request, MAX_BODY_BYTES);
      if (read.response) {
        return reply(
          { ok: false, error: read.response.status === 413 ? "payload-too-large" : "bad-payload" },
          read.response.status,
        );
      }
      let clean;
      try {
        clean = cleanBody(JSON.parse(read.raw));
      } catch (err) {
        if (err instanceof BadPayload || err instanceof SyntaxError)
          return reply({ ok: false, error: "bad-payload" }, 400);
        throw err;
      }
      try {
        const ts =
          seg === "progress"
            ? await upsertProgress(env.DB, clean)
            : await insertEvent(env.DB, clean);
        return reply({ ok: true, ts });
      } catch (err) {
        if (err instanceof BadPayload) return reply({ ok: false, error: "bad-payload" }, 400);
        throw err;
      }
    }

    // GET /api/scores?gameId=ID -> recent events for one game.
    // GET /api/scores           -> recent events across every game: teacher key only.
    if (method === "GET" && seg === "") {
      const url = new URL(request.url);
      const gameId = (url.searchParams.get("gameId") || "").slice(0, 120);
      if (gameId && !GAME_ID_RE.test(gameId)) return reply({ ok: false, error: "bad-gameId" }, 400);
      if (!gameId) {
        if (!env.TEACHER_KEY) return reply({ ok: false, error: "teacher-key-not-configured" }, 503);
        if ((await teacherRole(request, env, null)) !== "site")
          return reply({ ok: false, error: "unauthorized" }, 401);
      }
      const asked = Number.parseInt(url.searchParams.get("limit") || "", 10);
      const limit = Number.isFinite(asked) ? Math.min(LIST_MAX, Math.max(1, asked)) : LIST_DEFAULT;
      const stmt = gameId
        ? env.DB.prepare(
            "SELECT * FROM game_scores WHERE game_id = ? ORDER BY id DESC LIMIT ?",
          ).bind(gameId, limit)
        : env.DB.prepare("SELECT * FROM game_scores ORDER BY id DESC LIMIT ?").bind(limit);
      const { results } = await stmt.all();
      return reply({ ok: true, events: (results || []).map(rowToEvent) });
    }

    // GET /api/scores/progress?gameId=ID[&saveCode=CODE] -> latest progress.
    if (method === "GET" && seg === "progress") {
      const url = new URL(request.url);
      const gameId = (url.searchParams.get("gameId") || "").slice(0, 120);
      const saveCode = (url.searchParams.get("saveCode") || "").slice(0, 40);
      if (!GAME_ID_RE.test(gameId)) return reply({ ok: false, error: "bad-gameId" }, 400);
      if (saveCode && !SAVE_CODE_RE.test(saveCode))
        return reply({ ok: false, error: "bad-saveCode" }, 400);
      const row = await env.DB.prepare(
        "SELECT * FROM game_progress WHERE game_id = ? AND save_code = ?",
      )
        .bind(gameId, saveCode)
        .first();
      if (!row) return reply({ ok: false, error: "not-found" }, 404);
      let state = {};
      try {
        state = JSON.parse(row.state_json || "{}");
      } catch {
        state = {};
      }
      return reply({ ok: true, ...state });
    }

    return reply({ ok: false, error: "not-found", route: seg.slice(0, 40) }, 404);
  } catch (err) {
    console.error("scores failed", err?.stack || err);
    return reply({ ok: false, error: "server-error" }, 500);
  }
}
