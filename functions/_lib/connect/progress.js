import * as mission from "../../../lp/assets/mission-model.js";
import garden from "../../../tools/lp/data/missions/grades-6-8/community-garden.json" with {
  type: "json",
};
import { ACTIVITY } from "./classroom.js";
import { all, error, get, hash, isId, json, privateHash, stmt } from "./core.js";

const MAX_STATE_BYTES = 36_000;
const ACTIVITY_MODELS = new Map([[ACTIVITY.id, { model: mission, content: garden }]]);
const COLUMNS =
  "p.classroom_id,p.learner_id,p.activity_id,p.revision,p.schema_version,p.milestone,p.step,p.updated_at,p.completed_at";
const MATCH = "p.classroom_id=? AND p.learner_id=? AND p.activity_id=?";
const ACTIVE_SESSION =
  "EXISTS (SELECT 1 FROM connect_session WHERE id=? AND role=? AND subject_id=? AND expires_at>?)";
const ACTIVE_MEMBER = `EXISTS (SELECT 1 FROM connect_membership m
  JOIN connect_classroom c ON c.id=m.classroom_id AND c.archived_at IS NULL
  WHERE m.classroom_id=? AND m.learner_id=?)`;
const ADULT_GRANT = `EXISTS (SELECT 1 FROM connect_family_link f
  WHERE f.classroom_id=? AND f.learner_id=? AND f.family_id=?)`;

function permission({ session, now }, classroomId, learnerId) {
  if (!session || !isId(classroomId) || !isId(learnerId)) return null;
  if (session.role === "student" && session.subjectId !== learnerId) return null;
  if (!["student", "family"].includes(session.role)) return null;
  const args = [session.sessionId, session.role, session.subjectId, now, classroomId, learnerId];
  if (session.role === "family") args.push(classroomId, learnerId, session.subjectId);
  return {
    sql: `${ACTIVE_SESSION} AND ${ACTIVE_MEMBER}${session.role === "family" ? ` AND ${ADULT_GRANT}` : ""}`,
    args,
  };
}

function summary(row) {
  return {
    classroomId: row.classroom_id,
    learnerId: row.learner_id,
    activityId: row.activity_id,
    revision: row.revision,
    schemaVersion: row.schema_version,
    updatedAt: row.updated_at,
    summary: {
      started: true,
      completed: row.completed_at !== null,
      milestone: row.milestone,
      step: row.step,
      stepCount: ACTIVITY_MODELS.get(row.activity_id).model.STEPS.length,
    },
  };
}

function snapshot(row) {
  return row && { ...summary(row), state: JSON.parse(row.state) };
}

function cleanState(activity, body, now) {
  const { model, content } = activity;
  if (body?.schemaVersion !== model.VERSION || body.state?.v !== model.VERSION) return null;
  if (new TextEncoder().encode(JSON.stringify(body.state)).byteLength > MAX_STATE_BYTES)
    return null;
  const record = model.clean(body.state, content);
  const date = (value, fallback) =>
    Number.isSafeInteger(value) && value > 0 && value <= now ? value : fallback;
  record.startedAt = date(record.startedAt, now);
  record.updatedAt = now;
  record.doneAt =
    record.doneAt && model.furthestAllowed(record, content) === model.STEPS.length - 1
      ? date(record.doneAt, now)
      : 0;
  record.transfer.done = Boolean(
    record.doneAt &&
      record.transfer.done &&
      model.transferStrong(record, content) &&
      model.transferEvidenceOk(record, content) &&
      model.transferTextReady(record),
  );
  record.history = record.history.map((run) => ({
    ...run,
    at: date(run.at, record.startedAt),
    decision: content.teammates[run.teammate].decisions.some(({ id }) => id === run.decision)
      ? run.decision
      : "",
  }));
  return record;
}

async function findSnapshot(db, scope, grant) {
  return snapshot(
    await get(
      db,
      `SELECT ${COLUMNS}, p.state FROM connect_progress p
    WHERE ${MATCH} AND (${grant.sql})`,
      ...scope,
      ...grant.args,
    ),
  );
}

async function write(ctx, scope, activity, grant) {
  const { body, db, now } = ctx;
  const { baseRevision, mutationId } = body;
  if (
    !Number.isSafeInteger(baseRevision) ||
    baseRevision < 0 ||
    baseRevision >= Number.MAX_SAFE_INTEGER ||
    typeof mutationId !== "string" ||
    !/^[a-z0-9-]{36}$/.test(mutationId)
  )
    return error("invalid-mutation");
  const state = cleanState(activity, body, now);
  if (!state) return error("invalid-state");
  const { model } = activity;
  // Hash the original upload so retrying it after a timeout cannot change the timestamp-based normalization.
  const requestHash = await hash(JSON.stringify([baseRevision, body.schemaVersion, body.state]));
  await db.batch([
    stmt(
      db,
      `INSERT INTO connect_progress(classroom_id,learner_id,activity_id,revision,schema_version,
        state,milestone,step,updated_at,completed_at,last_mutation)
      SELECT ?,?,?,?, ?,?,?,?,?,?,? WHERE (${grant.sql})
        AND NOT EXISTS (
          SELECT 1 FROM connect_progress_receipt
          WHERE classroom_id=? AND learner_id=? AND activity_id=? AND mutation_id=?
        )
        AND (?=0 OR EXISTS (SELECT 1 FROM connect_progress p WHERE ${MATCH}))
      ON CONFLICT(classroom_id,learner_id,activity_id) DO UPDATE SET
        revision=excluded.revision,schema_version=excluded.schema_version,state=excluded.state,
        milestone=excluded.milestone,step=excluded.step,updated_at=excluded.updated_at,
        completed_at=COALESCE(connect_progress.completed_at,excluded.completed_at),
        last_mutation=excluded.last_mutation
      WHERE connect_progress.revision=?`,
      ...scope,
      baseRevision + 1,
      model.VERSION,
      JSON.stringify(state),
      model.STEPS[state.step],
      state.step,
      now,
      state.doneAt ? now : null,
      mutationId,
      ...grant.args,
      ...scope,
      mutationId,
      baseRevision,
      ...scope,
      baseRevision,
    ),
    stmt(
      db,
      `INSERT INTO connect_progress_receipt(classroom_id,learner_id,activity_id,mutation_id,request_hash,revision)
      SELECT classroom_id,learner_id,activity_id,?, ?,revision FROM connect_progress p
      WHERE ${MATCH} AND p.last_mutation=? AND p.revision=? AND (${grant.sql})
      ON CONFLICT DO NOTHING`,
      mutationId,
      requestHash,
      ...scope,
      mutationId,
      baseRevision + 1,
      ...grant.args,
    ),
  ]);
  const receipt = await get(
    db,
    `SELECT r.request_hash,r.revision AS acknowledged_revision,${COLUMNS},p.state FROM connect_progress_receipt r
    JOIN connect_progress p USING(classroom_id,learner_id,activity_id)
    WHERE ${MATCH} AND r.mutation_id=? AND (${grant.sql})`,
    ...scope,
    mutationId,
    ...grant.args,
  );
  if (receipt) {
    if (receipt.request_hash !== requestHash) return error("mutation-reused", 409);
    return json({
      snapshot: snapshot(receipt),
      acknowledgedRevision: receipt.acknowledged_revision,
    });
  }
  const current = await findSnapshot(db, scope, grant);
  if (!(await get(db, `SELECT 1 WHERE ${grant.sql}`, ...grant.args)))
    return error("unauthorized", 403);
  return json({ error: "revision-conflict", snapshot: current }, 409);
}

export async function handleProgress(ctx, path) {
  const { db, env, session, url, request, body, now } = ctx;
  if (!session) return error("unauthorized", 401);
  const route = Array.isArray(path) ? path.join("/") : path;
  const posting = request.method === "POST";
  if ((!posting && request.method !== "GET") || (posting && route !== "progress")) {
    return error("method", 405);
  }
  const classroomId = posting ? body?.classroomId : url.searchParams.get("classroomId");
  if (!isId(classroomId)) return error("invalid-classroom");
  if (route === "progress/report") {
    if (session.role !== "teacher") return error("unauthorized", 403);
    const teacher = await get(
      db,
      `SELECT id FROM connect_classroom
      WHERE id=? AND teacher_id=? AND archived_at IS NULL AND (${ACTIVE_SESSION})`,
      classroomId,
      session.subjectId,
      session.sessionId,
      session.role,
      session.subjectId,
      now,
    );
    if (!teacher) return error("unauthorized", 403);
    const rows = await all(
      db,
      `SELECT ${COLUMNS} FROM connect_progress p
      JOIN connect_classroom c ON c.id=p.classroom_id
      WHERE c.id=? AND c.teacher_id=? AND c.archived_at IS NULL AND (${ACTIVE_SESSION})
      ORDER BY p.updated_at DESC,p.learner_id LIMIT 500`,
      classroomId,
      session.subjectId,
      session.sessionId,
      session.role,
      session.subjectId,
      now,
    );
    return json({ activities: rows.map(summary) });
  }
  const requestedLearner = posting ? body?.learnerId : url.searchParams.get("learnerId");
  const learnerId = requestedLearner ?? (session.role === "student" ? session.subjectId : null);
  const grant = permission(ctx, classroomId, learnerId);
  if (!grant || !(await get(db, `SELECT 1 WHERE ${grant.sql}`, ...grant.args))) {
    return error("unauthorized", 403);
  }
  if (route === "progress/list") {
    const rows = await all(
      db,
      `SELECT ${COLUMNS} FROM connect_progress p
      WHERE p.classroom_id=? AND p.learner_id=? AND (${grant.sql}) ORDER BY p.updated_at DESC`,
      classroomId,
      learnerId,
      ...grant.args,
    );
    return json({ activities: rows.map(summary) });
  }
  if (route !== "progress") return error("unknown-action", 404);
  const activityId = posting ? body?.activityId : url.searchParams.get("activityId");
  const activity = ACTIVITY_MODELS.get(activityId);
  if (!activity) return error("unknown-activity", 404);
  const scope = [classroomId, learnerId, activityId];
  if (posting) return write(ctx, scope, activity, grant);
  const queueScope = JSON.stringify([session.sessionId, ...scope]);
  const [current, queueId, queueKey] = await Promise.all([
    findSnapshot(db, scope, grant),
    privateHash(env, "connect-progress-queue-id-v1", queueScope),
    privateHash(env, "connect-progress-queue-key-v1", queueScope),
  ]);
  if (!(await get(db, `SELECT 1 WHERE ${grant.sql}`, ...grant.args)))
    return error("unauthorized", 403);
  return json({
    snapshot: current,
    classroomId,
    learnerId,
    activityId,
    queueId,
    queueKey,
    teacherVoiceAvailable: Boolean(ctx.features?.voice),
  });
}
