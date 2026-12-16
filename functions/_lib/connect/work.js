// Saved work, synced one item at a time. A browser sends the revision it last saw; if another computer saved since, the
// server keeps its copy and says so, and the browser joins the two. Sending the same save twice changes nothing.
import { flag, requireLearner, touch } from "./access.js";
import { all, error, get, json, limited, stmt } from "./core.js";
import { evidenceFrom, isWorkKey } from "./evidence.js";
import { domainOfSet } from "./registry.js";

export const MAX_ITEM = 300_000;
// D1 refuses a row over 2 MB, and a joined item also keeps the copy it replaced.
const MAX_BYTES = 700_000;
const bytes = (value) => (value === null ? 0 : new TextEncoder().encode(value).byteLength);
const MAX_TOTAL = 6_000_000;
const MAX_ITEMS = 25;
const PAGE = 60;
const MUTATION = /^[a-z0-9-]{16,64}$/;

/** GET sync?since=&learnerId=: everything saved after `since`, oldest first, a page at a time. */
export async function pullWork(ctx) {
  const { db, url } = ctx;
  const learner = await requireLearner(ctx, url.searchParams.get("learnerId"), { work: true });
  const since = Number(url.searchParams.get("since") ?? 0);
  const after = url.searchParams.get("after") ?? "";
  if (!Number.isSafeInteger(since) || since < 0 || after.length > 160)
    return error("invalid-cursor");
  const rows = await all(
    db,
    `SELECT item_key AS key,revision,value,updated_at AS updatedAt FROM connect_work
     WHERE learner_id=? AND (updated_at>? OR (updated_at=? AND item_key>?)) ORDER BY updated_at,item_key LIMIT ?`,
    learner.id,
    since,
    since,
    after,
    PAGE + 1,
  );
  // Values can be large: stop at about 4 MB and let the browser ask for the rest.
  const items = [];
  let sent = 0;
  for (const row of rows.slice(0, PAGE)) {
    if (items.length && sent + (row.value?.length ?? 0) > 4_000_000) break;
    sent += row.value?.length ?? 0;
    items.push(row);
  }
  const last = items.at(-1);
  return json({
    learner: { id: learner.id, alias: learner.alias },
    items,
    more: items.length < rows.length,
    cursor: last ? { since: last.updatedAt, after: last.key } : { since, after },
  });
}

function readItems(body) {
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > MAX_ITEMS)
    return null;
  const keys = new Set();
  for (const item of body.items) {
    const { key, base, mutationId, value } = item ?? {};
    if (!isWorkKey(key) || keys.has(key)) return null;
    if (!Number.isSafeInteger(base) || base < 0 || !MUTATION.test(mutationId ?? "")) return null;
    if (
      value !== null &&
      (typeof value !== "string" || value.length > MAX_ITEM || bytes(value) > MAX_BYTES)
    )
      return null;
    keys.add(key);
  }
  return body.items;
}

/** POST sync {learnerId?, items:[{key, base, mutationId, value, merged?}]} */
export async function pushWork(ctx) {
  const { db, body, now } = ctx;
  const learner = await requireLearner(ctx, body.learnerId, { work: true });
  if (!(await flag(ctx, "student_sync"))) return error("sync-off", 503);
  if (await limited(ctx, `sync-${learner.id}`, 400)) return error("try-later", 429);
  const items = readItems(body);
  if (!items) return error("invalid-work");
  const { used } = await get(
    db,
    "SELECT COALESCE(SUM(size),0) AS used FROM connect_work WHERE learner_id=?",
    learner.id,
  );
  const incoming = items.reduce((sum, item) => sum + bytes(item.value), 0);
  if (used + incoming > MAX_TOTAL) return error("storage-full", 413);
  // Ties in updated_at are safe: the pull cursor also carries the key.
  await db.batch(
    items.map((item) =>
      stmt(
        db,
        // "WHERE ?=0 OR EXISTS": a browser that still holds an old revision cannot bring back an item that was deleted.
        `INSERT INTO connect_work(learner_id,item_key,revision,value,size,mutation_id,updated_at)
         SELECT ?1,?2,?3+1,?4,?5,?6,?7 WHERE ?3=0 OR EXISTS(SELECT 1 FROM connect_work WHERE learner_id=?1 AND item_key=?2)
         ON CONFLICT(learner_id,item_key) DO UPDATE SET revision=excluded.revision,
           previous=CASE WHEN ?4 IS NULL THEN NULL WHEN ?8=1 THEN connect_work.value ELSE connect_work.previous END,
           value=excluded.value,size=excluded.size,mutation_id=excluded.mutation_id,updated_at=excluded.updated_at
         WHERE connect_work.revision=?3 AND connect_work.mutation_id<>excluded.mutation_id`,
        learner.id,
        item.key,
        item.base,
        item.value,
        bytes(item.value),
        item.mutationId,
        now,
        item.merged === true ? 1 : 0,
      ),
    ),
  );
  const stored = await all(
    db,
    `SELECT item_key AS key,revision,mutation_id AS mutationId,updated_at AS updatedAt FROM connect_work
     WHERE learner_id=? AND item_key IN (SELECT value FROM json_each(?))`,
    learner.id,
    JSON.stringify(items.map((item) => item.key)),
  );
  const byKey = new Map(stored.map((row) => [row.key, row]));
  const saved = [];
  const conflicts = [];
  for (const item of items) {
    const row = byKey.get(item.key);
    if (row?.mutationId === item.mutationId) saved.push({ key: item.key, revision: row.revision });
    else conflicts.push(item.key);
  }
  const current = conflicts.length
    ? await all(
        db,
        "SELECT item_key AS key,revision,value FROM connect_work WHERE learner_id=? AND item_key IN (SELECT value FROM json_each(?))",
        learner.id,
        JSON.stringify(conflicts),
      )
    : [];
  const kept = new Set(saved.map((row) => row.key));
  await recordEvidence(
    ctx,
    learner.id,
    items.filter((item) => kept.has(item.key) && item.value),
  );
  await touch(ctx, learner.id);
  return json({
    saved,
    conflicts: conflicts.map(
      (key) => current.find((row) => row.key === key) ?? { key, revision: 0, value: null },
    ),
  });
}

async function recordEvidence({ db, now }, learnerId, items) {
  const rows = items.flatMap((item) =>
    evidenceFrom(item.key, item.value, { setDomain: domainOfSet, now }),
  );
  if (!rows.length) return;
  if (rows.length > 2000) rows.length = 2000; // one bound value must stay under D1's limit
  // A finished set that is done again has a new finish time: that is one more attempt. The first finish is kept.
  await stmt(
    db,
    `INSERT INTO connect_evidence(learner_id,activity_id,domain,attempts,correct,total,completed_at,updated_at)
     SELECT ?1,j.value->>'activityId',j.value->>'domain',j.value->>'attempts',j.value->>'correct',j.value->>'total',j.value->>'completedAt',?2
     FROM json_each(?3) j WHERE true
     ON CONFLICT(learner_id,activity_id) DO UPDATE SET
       attempts=CASE WHEN excluded.activity_id NOT LIKE 'lab:%' AND excluded.completed_at>connect_evidence.updated_at
         THEN connect_evidence.attempts+1 ELSE MAX(connect_evidence.attempts,excluded.attempts) END,
       correct=excluded.correct,total=excluded.total,
       completed_at=COALESCE(connect_evidence.completed_at,excluded.completed_at),
       -- The time moves only when this activity changed. One saved record holds many activities, and teachers see only
       -- what happened after a student joined, so work on one must not make an old one look new.
       updated_at=CASE WHEN connect_evidence.correct IS excluded.correct AND connect_evidence.total IS excluded.total
         AND connect_evidence.attempts>=excluded.attempts
         AND (excluded.completed_at IS NULL OR connect_evidence.completed_at IS NOT NULL)
         AND (excluded.activity_id LIKE 'lab:%' OR COALESCE(excluded.completed_at,0)<=connect_evidence.updated_at)
         THEN connect_evidence.updated_at ELSE excluded.updated_at END`,
    learnerId,
    now,
    JSON.stringify(rows),
  ).run();
}
