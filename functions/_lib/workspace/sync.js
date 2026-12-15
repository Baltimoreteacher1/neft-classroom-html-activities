// Optional copy of a teacher's own week-plan outline. The allowlist below is the whole of what may be stored: ids,
// dates, days, support level and order. Titles, notes, drafts, curricula, rosters, student writing, scores and voice
// have no field here, and a request that carries any unlisted key is refused whole, never trimmed.
import { accessFor } from "./account.js";
import { all, ensureAccount, fail, get, isObject, ok, onlyKeys, run } from "./core.js";
import { cleanLessonOutline, MAX_LESSONS } from "./sync-lesson.js";

export const MAX_PLANS = 60;
export const MAX_ITEMS = 60;
const PREFS_ID = "prefs";
/** How many of each kind one teacher may keep. */
const LIMITS = { plan: MAX_PLANS, lesson: MAX_LESSONS, prefs: 1 };
/** What each save action accepts. Lessons are outlines only: see sync-lesson.js. */
const CLEAN = {
  plan: (v) => cleanSyncPlan(v),
  lesson: (v) => cleanLessonOutline(v),
  prefs: (v) => cleanPrefs(v),
};
const isPlanId = (v) => typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9:._-]{0,79}$/.test(v);
const isRef = (v) => typeof v === "string" && /^[a-z0-9][a-z0-9:._-]{0,79}$/.test(v);
const isInt = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
const isRevision = (v) => isInt(v, 0, Number.MAX_SAFE_INTEGER - 1);

/** A date that exists, as YYYY-MM-DD. */
function isDate(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const ITEM_KEYS = ["kind", "ref", "rev", "day", "support", "order"];
function cleanItem(item) {
  if (!onlyKeys(item, ITEM_KEYS)) return null;
  const { kind, ref, rev, day, support, order } = item;
  if (!["activity", "strategy", "pack"].includes(kind) || !isRef(ref)) return null;
  // A pack is always saved with the revision the teacher planned from; nothing else has one.
  if (kind === "pack" ? !isInt(rev, 1, 1e6) : rev !== undefined) return null;
  if (!isInt(day, 0, 4) || !["pictures", "frames", "independent"].includes(support)) return null;
  if (!isInt(order, 0, MAX_ITEMS - 1)) return null;
  return { kind, ref, ...(kind === "pack" ? { rev } : {}), day, support, order };
}
/** The plan with its keys in a fixed order, or null when anything in it is not on the list. */
export function cleanSyncPlan(plan) {
  if (!onlyKeys(plan, ["id", "weekOf", "items"]) || !isPlanId(plan.id)) return null;
  if (!isDate(plan.weekOf) || !Array.isArray(plan.items) || plan.items.length > MAX_ITEMS)
    return null;
  const items = plan.items.map(cleanItem);
  return items.every(Boolean) ? { id: plan.id, weekOf: plan.weekOf, items } : null;
}
export function cleanPrefs(prefs) {
  if (!onlyKeys(prefs, ["language", "support", "density"])) return null;
  const allowed = {
    language: ["en", "es"],
    support: ["pictures", "frames", "independent"],
    density: ["comfortable", "compact"],
  };
  const out = {};
  for (const [key, values] of Object.entries(allowed)) {
    if (prefs[key] === undefined) continue;
    if (!values.includes(prefs[key])) return null;
    out[key] = prefs[key];
  }
  return out;
}

const READ =
  "SELECT revision, data FROM workspace_sync WHERE teacher_id=? AND kind=? AND item_id=?";

/**
 * Save only over the revision the teacher last saw (0 for a new item). Revisions start at the clock and only rise,
 * so one from before a delete can never match an item made again later with the same id.
 */
async function save({ db, teacherId, now }, kind, itemId, value, baseRevision) {
  const data = JSON.stringify(value);
  await ensureAccount(db, teacherId, now);
  const row =
    baseRevision === 0
      ? await get(
          db,
          `INSERT INTO workspace_sync(teacher_id, kind, item_id, revision, data, updated_at)
           SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM workspace_sync WHERE teacher_id=? AND kind=?) < ?
           ON CONFLICT DO NOTHING RETURNING revision`,
          teacherId,
          kind,
          itemId,
          now,
          data,
          now,
          teacherId,
          kind,
          LIMITS[kind],
        )
      : await get(
          db,
          `UPDATE workspace_sync SET revision=MAX(revision+1, ?), data=?, updated_at=?
           WHERE teacher_id=? AND kind=? AND item_id=? AND revision=? RETURNING revision`,
          now,
          data,
          now,
          teacherId,
          kind,
          itemId,
          baseRevision,
        );
  if (row) return ok({ revision: row.revision });
  const current = await get(db, READ, teacherId, kind, itemId);
  // The same content is already there: a retry after a lost answer, not a conflict.
  if (current?.data === data) return ok({ revision: current.revision });
  if (!current && baseRevision === 0) return fail("limit", 409);
  return fail("conflict", 409, {
    revision: current?.revision ?? 0,
    current: current ? JSON.parse(current.data) : null,
  });
}

async function readAll({ db, teacherId }) {
  const rows = await all(
    db,
    "SELECT kind, revision, data, updated_at FROM workspace_sync WHERE teacher_id=? ORDER BY kind, item_id",
    teacherId,
  );
  const of = (kind) =>
    rows
      .filter((r) => r.kind === kind)
      .map((r) => ({ revision: r.revision, updatedAt: r.updated_at, [kind]: JSON.parse(r.data) }));
  return { plans: of("plan"), lessons: of("lesson"), prefs: of("prefs")[0] ?? null };
}

/** Reading, exporting and deleting one's own copy never depend on membership. Only saving does. */
export async function handleSync(ctx, action) {
  const { db, request, body, teacherId, now } = ctx;
  if (request.method === "GET") {
    if (action === "") return ok(await readAll(ctx));
    if (action === "export")
      return ok({
        format: "thelanguagepage-workspace-sync",
        version: 1,
        exported: new Date(now).toISOString(),
        ...(await readAll(ctx)),
      });
    return fail("not-found", 404);
  }
  if (action === "clear") {
    if (!onlyKeys(body, ["confirm"]) || body.confirm !== true) return fail("confirm");
    await run(db, "DELETE FROM workspace_sync WHERE teacher_id=?", teacherId);
    return ok();
  }
  if (action === "remove") {
    if (!onlyKeys(body, ["id", "baseRevision", "kind"]) || !isPlanId(body.id))
      return fail("invalid");
    const kind = body.kind ?? "plan";
    if (!["plan", "lesson"].includes(kind) || !isRevision(body.baseRevision))
      return fail("invalid");
    const gone = await get(
      db,
      `DELETE FROM workspace_sync WHERE teacher_id=? AND kind=? AND item_id=? AND revision=?
       RETURNING revision`,
      teacherId,
      kind,
      body.id,
      body.baseRevision,
    );
    if (gone) return ok();
    const current = await get(db, READ, teacherId, kind, body.id);
    return current
      ? fail("conflict", 409, { revision: current.revision, current: JSON.parse(current.data) })
      : ok();
  }
  if (!Object.hasOwn(CLEAN, action)) return fail("not-found", 404);
  if (!onlyKeys(body, [action, "baseRevision"]) || !isObject(body[action])) return fail("invalid");
  const value = CLEAN[action](body[action]);
  if (!value || !isRevision(body.baseRevision)) return fail("invalid");
  if (!(await accessFor(ctx, teacherId)).capabilities.includes("adult_sync"))
    return fail("not-included", 403);
  return save(ctx, action, action === "prefs" ? PREFS_ID : value.id, value, body.baseRevision);
}
