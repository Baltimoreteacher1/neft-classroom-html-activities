import { learnerAccess, teacherClass } from "./classroom.js";
import { error, get, hash, id, json, limited, run, stmt } from "./core.js";
import { lookupVoiceSegment, PREVIEW } from "./voice-catalog.js";
import { elevenLabs, MODEL, providerBindings, VOICE_SETTINGS } from "./voice-provider.js";

const CONSENT_VERSION = 1;
const RESERVATION_MS = 60_000;
const PLAY_KEYS = [
  "activityId",
  "segmentId",
  "contentVersion",
  "locale",
  "classroomId",
  "learnerId",
];
const PROFILE = "SELECT * FROM connect_voice_profile";
const toLimit = (value) => (/^\d{1,8}$/.test(value ?? "") ? Number(value) : 0);
const isLocale = (locale) => typeof locale === "string" && Object.hasOwn(PREVIEW, locale);
const absent = () => error("standard-narrator", 404);

export function voiceAvailable(env) {
  const bucket = env.CONNECT_VOICE_BUCKET;
  return Boolean(
    env.CONNECT_VOICE === "1" &&
      env.ELEVENLABS_API_KEY &&
      toLimit(env.CONNECT_VOICE_MONTHLY_CHAR_LIMIT) &&
      toLimit(env.CONNECT_VOICE_TEACHER_CHAR_LIMIT) &&
      bucket?.get &&
      bucket?.put &&
      bucket?.list &&
      bucket?.delete &&
      providerBindings(env),
  );
}

export function audio(body) {
  return new Response(body, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Referrer-Policy": "no-referrer",
      "X-Instructional-Narrator": "synthetic-teacher",
    },
  });
}

function profileOf(ctx, teacherId) {
  return get(ctx.db, `${PROFILE} WHERE teacher_id=?`, teacherId);
}

export function providerId(env, teacherId) {
  const bindings = providerBindings(env);
  return bindings && Object.hasOwn(bindings, teacherId) ? bindings[teacherId] : null;
}

function audit(db, actor, event, now) {
  return stmt(
    db,
    `INSERT INTO connect_voice_event(id,teacher_id,consent_version,event,logged_at) VALUES (?,?,?,?,?)`,
    id(),
    actor,
    CONSENT_VERSION,
    event,
    now,
  );
}

async function consent(ctx, profile) {
  const { db, body, session, now } = ctx;
  if (body.consent !== true) return error("consent-required");
  if (profile && profile.state !== "deleted") return error("profile-exists", 409);
  const teacherId = session.subjectId;
  await db.batch([
    stmt(
      db,
      `INSERT INTO connect_voice_profile(teacher_id,profile_id,consent_at,consent_version,state,updated_at)
       VALUES (?,?,?,?,'pending',?) ON CONFLICT(teacher_id) DO UPDATE SET
       profile_id=excluded.profile_id, consent_at=excluded.consent_at, consent_version=excluded.consent_version,
       state='pending', updated_at=excluded.updated_at WHERE connect_voice_profile.state='deleted'`,
      teacherId,
      id(),
      now,
      CONSENT_VERSION,
      now,
    ),
    audit(db, teacherId, "consented", now),
  ]);
  return json({ ok: true, state: "pending" }, 201);
}

async function settings(ctx, profile) {
  const { db, body, now } = ctx;
  if (!profile || !["active", "pending", "paused"].includes(profile.state))
    return error("profile-unavailable", 409);
  if (typeof body.active !== "boolean") return error("invalid-settings");
  if (!body.active) {
    await run(
      db,
      `UPDATE connect_voice_profile SET state='paused',updated_at=?
       WHERE profile_id=? AND state IN ('active','pending','paused')`,
      now,
      profile.profile_id,
    );
    return json({ ok: true });
  }
  if (
    body.approved !== true ||
    !Array.isArray(body.classroomIds) ||
    body.classroomIds.length < 1 ||
    body.classroomIds.length > 30 ||
    !Array.isArray(body.languages) ||
    body.languages.length < 1 ||
    body.languages.length > 2 ||
    !body.languages.every(isLocale)
  )
    return error("invalid-settings");
  const classrooms = [...new Set(body.classroomIds)];
  const languages = [...new Set(body.languages)];
  const scopes = await Promise.all(classrooms.map((classroomId) => teacherClass(ctx, classroomId)));
  if (!scopes.every(Boolean)) return error("classroom-unavailable", 403);
  if (!profile.provider_id || profile.provider_id !== providerId(ctx.env, profile.teacher_id)) {
    return error("provider-review-required", 409);
  }
  const previews = await Promise.all(
    languages.map((locale) =>
      get(
        db,
        "SELECT locale FROM connect_voice_preview WHERE profile_id=? AND locale=?",
        profile.profile_id,
        locale,
      ),
    ),
  );
  if (!previews.every(Boolean)) return error("preview-required", 409);
  const result = await run(
    db,
    `UPDATE connect_voice_profile SET state='active', updated_at=?, languages=?, classrooms=?
     WHERE profile_id=? AND provider_id=? AND state IN ('active','pending','paused')`,
    now,
    JSON.stringify(languages),
    JSON.stringify(classrooms),
    profile.profile_id,
    profile.provider_id,
  );
  return result.meta.changes ? json({ ok: true }) : error("profile-unavailable", 409);
}

async function hasSession(ctx) {
  return Boolean(
    await get(
      ctx.db,
      "SELECT id FROM connect_session WHERE id=? AND role=? AND subject_id=? AND expires_at>?",
      ctx.session.sessionId,
      ctx.session.role,
      ctx.session.subjectId,
      ctx.now,
    ),
  );
}

async function authorizedProfile(ctx, classroomId, learnerId, locale) {
  if (!(await learnerAccess(ctx, classroomId, learnerId))) return null;
  return get(
    ctx.db,
    `SELECT p.* FROM connect_classroom c JOIN connect_voice_profile p ON p.teacher_id=c.teacher_id
     WHERE c.id=? AND c.archived_at IS NULL AND p.state='active'
     AND EXISTS(SELECT 1 FROM json_each(p.classrooms) WHERE value=c.id)
     AND EXISTS(SELECT 1 FROM json_each(p.languages) WHERE value=?)`,
    classroomId,
    locale,
  );
}

/** Also used by workspace narration, so one site-wide and per-teacher character budget covers every synthesis. */
export async function reserve(ctx, profile, key, text) {
  const month = new Date(ctx.now).toISOString().slice(0, 7);
  const characters = [...text].length;
  const result = await run(
    ctx.db,
    `INSERT INTO connect_voice_budget(reservation_id,object_key,teacher_id,month,characters,created_at)
     SELECT ?,?,?,?,?,? WHERE
       NOT EXISTS(SELECT 1 FROM connect_voice_budget WHERE object_key=? AND created_at>?)
       AND COALESCE((SELECT SUM(characters) FROM connect_voice_budget WHERE month=?),0)+?<=?
       AND COALESCE((SELECT SUM(characters) FROM connect_voice_budget WHERE month=? AND teacher_id=?),0)+?<=?`,
    id(),
    key,
    profile.teacher_id,
    month,
    characters,
    ctx.now,
    key,
    ctx.now - RESERVATION_MS,
    month,
    characters,
    toLimit(ctx.env.CONNECT_VOICE_MONTHLY_CHAR_LIMIT),
    month,
    profile.teacher_id,
    characters,
    toLimit(ctx.env.CONNECT_VOICE_TEACHER_CHAR_LIMIT),
  );
  return Boolean(result.meta.changes);
}

async function deliver(
  ctx,
  provider,
  profile,
  text,
  locale,
  version,
  reauthorize,
  refresh = false,
) {
  const bucket = ctx.env.CONNECT_VOICE_BUCKET;
  const voiceId = providerId(ctx.env, profile.teacher_id);
  if (!voiceId || (profile.provider_id && profile.provider_id !== voiceId)) return absent();
  const verified = await provider.verify(voiceId, ctx.now);
  if (!verified?.includes(locale)) return absent();
  const keyHash = await hash(
    JSON.stringify(["elevenlabs", voiceId, MODEL, version, locale, text, VOICE_SETTINGS]),
  );
  const key = `connect-voice/${profile.profile_id}/${keyHash}.mp3`;
  const cached = refresh ? null : await bucket.get(key);
  if (cached) {
    if (await reauthorize()) return audio(cached.body);
    await cached.body?.cancel?.();
    return absent();
  }
  if (
    !(await reauthorize()) ||
    !(await reserve(ctx, profile, key, text)) ||
    !(await reauthorize())
  ) {
    return absent();
  }
  const bytes = await provider.synthesize(voiceId, locale, text);
  if (!bytes || !(await reauthorize())) return absent();
  await bucket.put(key, bytes, { httpMetadata: { contentType: "audio/mpeg" } });
  if (!(await reauthorize())) {
    await bucket.delete(key);
    return absent();
  }
  return audio(bytes);
}

async function preview(ctx, provider, profile) {
  if (
    !profile ||
    !["pending", "active", "paused"].includes(profile.state) ||
    !isLocale(ctx.body.locale)
  ) {
    return absent();
  }
  const { db, body, now } = ctx;
  if (Object.keys(body).some((key) => key !== "locale" && key !== "regenerate")) return absent();
  const voiceId = providerId(ctx.env, profile.teacher_id);
  const reauthorize = async () => {
    const current = await profileOf(ctx, profile.teacher_id);
    return (
      current?.profile_id === profile.profile_id &&
      (!current.provider_id || current.provider_id === voiceId) &&
      ["pending", "active", "paused"].includes(current.state) &&
      (await hasSession(ctx))
    );
  };
  const response = await deliver(
    ctx,
    provider,
    profile,
    PREVIEW[body.locale],
    body.locale,
    `preview-${CONSENT_VERSION}`,
    reauthorize,
    body.regenerate === true,
  );
  if (!response.ok) return response;
  await db.batch([
    stmt(
      db,
      `UPDATE connect_voice_profile SET provider_id=?,updated_at=?
       WHERE profile_id=? AND state IN ('pending','active','paused') AND (provider_id IS NULL OR provider_id=?)`,
      voiceId,
      now,
      profile.profile_id,
      voiceId,
    ),
    stmt(
      db,
      `INSERT OR IGNORE INTO connect_voice_preview(profile_id, locale)
       SELECT profile_id,? FROM connect_voice_profile WHERE profile_id=? AND provider_id=?
       AND state IN ('pending','active','paused')`,
      body.locale,
      profile.profile_id,
      voiceId,
    ),
  ]);
  return (await reauthorize()) ? response : absent();
}

async function revoke(ctx, provider, profile, deleting) {
  if (!profile) return json({ ok: true });
  const { db, now } = ctx;
  if (profile.state === "deleted")
    return json({ ok: true, cacheDeleted: true, providerImportDeleted: true });
  if (profile.state !== "revoked") {
    await db.batch([
      stmt(
        db,
        `UPDATE connect_voice_profile SET state='revoked',languages='[]',classrooms='[]',updated_at=?
                 WHERE profile_id=? AND state IN ('active','pending','paused')`,
        now,
        profile.profile_id,
      ),
      stmt(db, "DELETE FROM connect_voice_preview WHERE profile_id=?", profile.profile_id),
      audit(db, profile.teacher_id, "withdrawn", now),
    ]);
  }
  if (!deleting) return json({ ok: true });
  const bucket = ctx.env.CONNECT_VOICE_BUCKET;
  let cacheDeleted = false;
  let providerImportDeleted = false;
  try {
    let cursor;
    do {
      const page = await bucket.list({ prefix: `connect-voice/${profile.profile_id}/`, cursor });
      if (page.objects.length) await bucket.delete(page.objects.map(({ key }) => key));
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    cacheDeleted = true;
  } catch {
    // The teacher can retry cleanup; the profile remains revoked.
  }
  try {
    const voiceId = profile.provider_id || providerId(ctx.env, profile.teacher_id);
    providerImportDeleted = !voiceId || (await provider.removeImport(voiceId, now));
  } catch {
    // A provider outage never restores access.
  }
  if (cacheDeleted && providerImportDeleted) {
    await db.batch([
      stmt(
        db,
        `UPDATE connect_voice_profile SET state='deleted',provider_id=NULL,updated_at=?
                 WHERE profile_id=? AND state='revoked'`,
        now,
        profile.profile_id,
      ),
      audit(db, profile.teacher_id, "deleted", now),
    ]);
  }
  return json(
    { ok: true, cacheDeleted, providerImportDeleted },
    cacheDeleted && providerImportDeleted ? 200 : 202,
  );
}

async function play(ctx, provider) {
  const { activityId, segmentId, contentVersion, locale, classroomId, learnerId } = ctx.body;
  if (!isLocale(locale) || Object.keys(ctx.body).some((key) => !PLAY_KEYS.includes(key)))
    return absent();
  const text = lookupVoiceSegment({ activityId, segmentId, contentVersion, locale });
  const profile = text && (await authorizedProfile(ctx, classroomId, learnerId, locale));
  if (!profile) return absent();
  const reauthorize = async () => {
    const current = await authorizedProfile(ctx, classroomId, learnerId, locale);
    return (
      current?.profile_id === profile.profile_id &&
      current.provider_id === profile.provider_id &&
      (await hasSession(ctx))
    );
  };
  return deliver(ctx, provider, profile, text, locale, contentVersion, reauthorize);
}

async function teacherAction(ctx, path, provider) {
  if (ctx.session.role !== "teacher") return error("unauthorized", 403);
  const profile = await profileOf(ctx, ctx.session.subjectId);
  if (path === "status" && ctx.request.method === "GET") {
    const rows = profile
      ? await ctx.db
          .prepare("SELECT locale FROM connect_voice_preview WHERE profile_id=?")
          .bind(profile.profile_id)
          .all()
      : { results: [] };
    return {
      available: true,
      profile: profile && {
        state: profile.state,
        consentAt: profile.consent_at,
        languages: JSON.parse(profile.languages),
        classroomIds: JSON.parse(profile.classrooms),
        previewReady: rows.results.map(({ locale }) => locale),
      },
    };
  }
  if (ctx.request.method !== "POST") return error("method", 405);
  if (path === "consent") return consent(ctx, profile);
  if (path === "settings") return settings(ctx, profile);
  if (path === "preview") return preview(ctx, provider, profile);
  if (path === "withdraw" || path === "delete")
    return revoke(ctx, provider, profile, path === "delete");
  return error("unavailable", 404);
}

export async function handleVoice(ctx, path, fetcher = fetch) {
  if (!voiceAvailable(ctx.env)) return absent();
  if (!ctx.session) return error("unauthorized", 401);
  if (path === "play" && ctx.request.method !== "POST") return error("method", 405);
  if ((path === "play" || path === "preview") && (await limited(ctx, "voice-play", 240)))
    return error("try-later", 429);
  const provider = elevenLabs(ctx.env, fetcher);
  try {
    return path === "play" ? await play(ctx, provider) : await teacherAction(ctx, path, provider);
  } catch {
    return path === "play" ? absent() : error("temporarily-unavailable", 503);
  }
}
