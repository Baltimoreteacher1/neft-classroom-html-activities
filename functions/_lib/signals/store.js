// D1 writes and reads for activity signals (migrations/0024_activity_signal.sql).
// The only thing written is a count under (activity id, event, step bucket, UTC day). The request's address,
// browser and headers are not passed to this module, so they cannot be stored by it.

/** UTC date only, "YYYY-MM-DD". */
export const utcDay = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);

export const isMissingTable = (error) => /no such table/i.test(String(error?.message || error));

const UPSERT = `INSERT INTO activity_signal (activity_id, event, step, day, n) VALUES (?1, ?2, ?3, ?4, ?5)
  ON CONFLICT (activity_id, event, step, day) DO UPDATE SET n = n + excluded.n`;

/** Add the events (from validateEvents) to today's counters in one batch. */
export async function recordEvents(db, events, day = utcDay()) {
  await db.batch(
    events.map((e) => db.prepare(UPSERT).bind(e.activityId, e.event, e.step, day, e.n)),
  );
  return events.reduce((sum, e) => sum + e.n, 0);
}

const MAX_ROWS = 200_000;

/** Counter rows from `since` (a UTC date) on, from the day table or the weekly archive. */
export async function readCounters(db, { since, granularity = "day" }) {
  const sql =
    granularity === "week"
      ? "SELECT activity_id, event, step, week AS day, n FROM activity_signal_week WHERE week >= ?1 LIMIT ?2"
      : "SELECT activity_id, event, step, day, n FROM activity_signal WHERE day >= ?1 LIMIT ?2";
  const { results } = await db.prepare(sql).bind(since, MAX_ROWS).all();
  return results;
}
