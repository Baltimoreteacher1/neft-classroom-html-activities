/* =============================================================================
 * Live captions for the class platform: a short-lived, poll-based caption room on D1 (the rooms.js pattern).
 * -----------------------------------------------------------------------------
 * The teacher's device recognizes speech (or the teacher types) and POSTs ENGLISH segments. Students poll with
 * `since=<seq>` and render the line at their own support level and home language on their own device. The server
 * never sees audio, a student's level or a translation (decisions D-04, D-06; docs/adr/0002-live-caption-transport.md).
 *
 * EPHEMERAL: a row lives CAPTION_LIMITS.ttlMs, is never returned after that, is purged on every write and every
 * read, is never logged (the request logger redacts free text and drops query strings), and is never copied.
 * A teacher's optional transcript is kept on the teacher's own device only; nothing here keeps one.
 *
 * Routes (/api/class/captions/*), all JSON:
 *   POST open     { code, glossary? }                        teacher -> { room }       (re)open and clear
 *   POST control  { code, status?, glossary?, clear? }       teacher -> { room }       pause, resume, end, pin terms
 *   POST segment  { code, segId, text, source?, conf?, flags? } teacher -> { seq, dup }
 *   POST reply    { code, segId, text, original?, originalLang?, machine? } student -> { seq, dup }
 *   GET  poll?code=&since=&v=                                teacher|student -> { room, segments, now }
 *
 * Student polls see captions only. Teacher polls also see replies, labelled with the student's alias.
 * Without the D1 binding the router answers 503 before this module runs: the apps show paused / typed captions.
 * ========================================================================== */

import {
  CAPTION_LIMITS,
  isSegId,
  validateGlossary,
  validateReply,
  validateSegment,
} from "../../../shared/live-captions/contract.js";
import { parseJson } from "./store.js";

const KINDS = { caption: "caption", reply: "reply" };
const MAX_LIVE_REPLIES = 60;

const publicRoom = (row, includeGlossary) => ({
  status: row.status,
  seq: Number(row.seq),
  version: Number(row.version),
  ...(includeGlossary ? { glossary: parseJson(row.glossary_json, []) } : {}),
});

async function loadRoom(db, code, now) {
  const row = await db
    .prepare(`SELECT * FROM class_platform_caption_room WHERE code = ?`)
    .bind(code)
    .first();
  return row && Number(row.expires_at) > now ? row : null;
}

/** Remove every expired row. Called on every write and every read, so nothing outlives its TTL by more than a request. */
export const purgeExpired = (db, now) =>
  db.prepare(`DELETE FROM class_platform_caption WHERE expires_at <= ?`).bind(now).run();

async function openRoom(ctx) {
  const { db, body, now, fail } = ctx;
  const found = await ctx.requireTeacher(ctx, body?.code);
  if (found.error) return found.error;
  const parsed = validateGlossary(body?.glossary);
  if (!parsed.ok) return fail(parsed.error);
  const code = found.cls.code;
  const glossary = JSON.stringify(parsed.glossary);
  await db.batch([
    db.prepare(`DELETE FROM class_platform_caption WHERE code = ?`).bind(code),
    db
      .prepare(
        `INSERT INTO class_platform_caption_room (code, status, seq, glossary_json, version, opened_at, expires_at)
         VALUES (?, 'live', 0, ?, 1, ?, ?)
         ON CONFLICT(code) DO UPDATE SET status = 'live', glossary_json = excluded.glossary_json,
           version = version + 1, opened_at = excluded.opened_at, expires_at = excluded.expires_at`,
      )
      .bind(code, glossary, now, now + CAPTION_LIMITS.roomLifeMs),
  ]);
  await purgeExpired(db, now);
  const room = await loadRoom(db, code, now);
  return { ok: true, room: publicRoom(room, true), limits: clientLimits() };
}

async function control(ctx) {
  const { db, body, now, fail } = ctx;
  const found = await ctx.requireTeacher(ctx, body?.code);
  if (found.error) return found.error;
  const code = found.cls.code;
  const room = await loadRoom(db, code, now);
  if (!room) return fail("room-not-open", 409);
  const status = body.status ?? room.status;
  if (!["live", "paused", "ended"].includes(status)) return fail("invalid-status");
  let glossaryJson = room.glossary_json;
  if (body.glossary !== undefined) {
    const parsed = validateGlossary(body.glossary);
    if (!parsed.ok) return fail(parsed.error);
    glossaryJson = JSON.stringify(parsed.glossary);
  }
  const statements = [
    db
      .prepare(
        `UPDATE class_platform_caption_room SET status = ?, glossary_json = ?, version = version + 1 WHERE code = ?`,
      )
      .bind(status, glossaryJson, code),
  ];
  // Ending the room, or an explicit clear, drops whatever is still readable.
  if (status === "ended" || body.clear === true)
    statements.push(db.prepare(`DELETE FROM class_platform_caption WHERE code = ?`).bind(code));
  await db.batch(statements);
  await purgeExpired(db, now);
  return { ok: true, room: publicRoom(await loadRoom(db, code, now), true) };
}

/**
 * Write one row. The sequence number is claimed inside the same batch as the insert (counter bump, then insert
 * reads the bumped value), so concurrent writers never share a seq. A retry with the same (kind, segId) returns
 * the first row's seq and writes nothing: that is what makes a reconnecting client duplicate-free.
 */
async function writeRow(ctx, { code, kind, segId, studentId, text, original, lang, meta }) {
  const { db, now } = ctx;
  const existing = await db
    .prepare(`SELECT seq FROM class_platform_caption WHERE code = ? AND kind = ? AND seg_id = ?`)
    .bind(code, kind, segId)
    .first();
  if (existing) return { ok: true, seq: Number(existing.seq), dup: true };
  await db.batch([
    db.prepare(`UPDATE class_platform_caption_room SET seq = seq + 1 WHERE code = ?`).bind(code),
    db
      .prepare(
        `INSERT OR IGNORE INTO class_platform_caption
           (code, seq, kind, seg_id, student_id, text, original, lang, meta_json, created_at, expires_at)
         VALUES (?, (SELECT seq FROM class_platform_caption_room WHERE code = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        code,
        code,
        kind,
        segId,
        studentId,
        text,
        original,
        lang,
        JSON.stringify(meta),
        now,
        now + CAPTION_LIMITS.ttlMs,
      ),
  ]);
  await purgeExpired(db, now);
  const row = await db
    .prepare(`SELECT seq FROM class_platform_caption WHERE code = ? AND kind = ? AND seg_id = ?`)
    .bind(code, kind, segId)
    .first();
  return { ok: true, seq: Number(row?.seq ?? 0), dup: false };
}

async function segment(ctx) {
  const { db, body, now, fail } = ctx;
  const found = await ctx.requireTeacher(ctx, body?.code);
  if (found.error) return found.error;
  const code = found.cls.code;
  const checked = validateSegment(body);
  if (!checked.ok) return fail(checked.error);
  const room = await loadRoom(db, code, now);
  if (!room) return fail("room-not-open", 409);
  if (room.status !== "live") return fail("room-not-live", 409);
  const recent = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM class_platform_caption WHERE code = ? AND kind = 'caption' AND created_at > ?`,
    )
    .bind(code, now - 60_000)
    .first();
  if (Number(recent?.n || 0) >= CAPTION_LIMITS.maxSegmentsPerMinute)
    return fail("too-many-segments", 429);
  const { segId, text, source, conf, flags } = checked.segment;
  const res = await writeRow(ctx, {
    code,
    kind: KINDS.caption,
    segId,
    studentId: "",
    text,
    original: "",
    lang: "en",
    meta: { source, conf, flags },
  });
  return res;
}

async function reply(ctx) {
  const { db, body, now, fail } = ctx;
  const found = await ctx.requireStudent(ctx, body?.code);
  if (found.error) return found.error;
  const code = found.cls.code;
  const studentId = found.student.student_id;
  if (!isSegId(body?.segId)) return fail("invalid-seg-id");
  const checked = validateReply(body);
  if (!checked.ok) return fail(checked.error);
  const room = await loadRoom(db, code, now);
  if (!room) return fail("room-not-open", 409);
  if (room.status !== "live") return fail("room-not-live", 409);
  const last = await db
    .prepare(
      `SELECT created_at FROM class_platform_caption WHERE code = ? AND kind = 'reply' AND student_id = ? ORDER BY seq DESC LIMIT 1`,
    )
    .bind(code, studentId)
    .first();
  if (last && now - Number(last.created_at) < CAPTION_LIMITS.replyGapMs)
    return fail("reply-too-soon", 429);
  const live = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM class_platform_caption WHERE code = ? AND kind = 'reply' AND expires_at > ?`,
    )
    .bind(code, now)
    .first();
  if (Number(live?.n || 0) >= MAX_LIVE_REPLIES) return fail("room-busy", 429);
  const { text, original, originalLang, machine } = checked.reply;
  return writeRow(ctx, {
    code,
    kind: KINDS.reply,
    segId: body.segId,
    studentId,
    text,
    original,
    lang: originalLang,
    meta: { machine },
  });
}

const sinceOf = (raw) => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n < 2 ** 31 ? n : 0;
};

async function poll(ctx) {
  const { db, url, now, request } = ctx;
  const asTeacher = request.headers.has("x-class-teacher") || request.headers.has("x-teacher-key");
  const found = asTeacher
    ? await ctx.requireTeacher(ctx, url.searchParams.get("code"))
    : await ctx.requireStudent(ctx, url.searchParams.get("code"));
  if (found.error) return found.error;
  const code = found.cls.code;
  const since = sinceOf(url.searchParams.get("since"));
  const knownVersion = sinceOf(url.searchParams.get("v"));
  await db
    .prepare(`DELETE FROM class_platform_caption WHERE code = ? AND expires_at <= ?`)
    .bind(code, now)
    .run();
  const room = await loadRoom(db, code, now);
  if (!room) return { ok: true, open: false, now, segments: [] };
  const rows =
    (
      await db
        .prepare(
          `SELECT seq, kind, seg_id, student_id, text, original, lang, meta_json, created_at
           FROM class_platform_caption
           WHERE code = ? AND seq > ? AND expires_at > ? ${asTeacher ? "" : "AND kind = 'caption'"}
           ORDER BY seq LIMIT ${CAPTION_LIMITS.maxPerPoll}`,
        )
        .bind(code, since, now)
        .all()
    ).results || [];
  let aliases = new Map();
  if (asTeacher && rows.some((r) => r.kind === "reply")) {
    const people =
      (
        await db
          .prepare(`SELECT student_id, alias FROM class_platform_student WHERE code = ?`)
          .bind(code)
          .all()
      ).results || [];
    aliases = new Map(people.map((p) => [p.student_id, p.alias]));
  }
  const segments = rows.map((r) => {
    const meta = parseJson(r.meta_json, {});
    const base = { seq: Number(r.seq), segId: r.seg_id, text: r.text, t: Number(r.created_at) };
    if (r.kind === "caption")
      return {
        ...base,
        kind: "caption",
        source: meta.source,
        conf: meta.conf ?? null,
        flags: meta.flags || [],
      };
    return {
      ...base,
      kind: "reply",
      alias: aliases.get(r.student_id) || "",
      original: r.original,
      originalLang: r.lang,
      machine: meta.machine === true,
    };
  });
  // The glossary rides along only when this client has not seen this version, so an idle poll stays tiny.
  const includeGlossary = Number(room.version) !== knownVersion;
  return { ok: true, open: true, now, room: publicRoom(room, includeGlossary), segments };
}

/** What a client needs to schedule itself; the same numbers the server enforces. */
export const clientLimits = () => ({
  ttlMs: CAPTION_LIMITS.ttlMs,
  pollMs: CAPTION_LIMITS.pollMs,
  maxTextChars: CAPTION_LIMITS.maxTextChars,
  maxReplyChars: CAPTION_LIMITS.maxReplyChars,
  replyGapMs: CAPTION_LIMITS.replyGapMs,
});

const ROUTES = {
  "POST open": openRoom,
  "POST control": control,
  "POST segment": segment,
  "POST reply": reply,
  "GET poll": poll,
};

export async function handleCaptions(ctx, action) {
  const route = ROUTES[`${ctx.method} ${action}`];
  return route ? route(ctx) : ctx.fail("not-found", 404);
}
