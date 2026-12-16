// The school team library and the printable quote. Called from org.js after the caller's own membership row has been
// found, so every query here is already scoped to a school the caller belongs to; another school's items answer
// exactly like ones that never existed.
import { all, fail, get, ok, onlyKeys, run } from "./core.js";
import { cleanLessonOutline } from "./sync-lesson.js";

export const GRADES = Object.freeze([
  "K",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
]);
export const MAX_LIBRARY = 200;
export const MAX_SCOPE_ITEMS = 60;
/** The table's own limit on one shared item (migration 0004). */
const MAX_ITEM_CHARS = 8192;
/**
 * Quote figures. Taken from the School Quote that was live until 2026-11-23 (tag paid-plans-last-live) so the sheet
 * matches what schools were shown then. Preview figures, not an offer: a quote is printed only outside production.
 */
export const SCHOOL_QUOTE = Object.freeze({
  currency: "USD",
  seatPrice: 120,
  volumePrice: 96,
  volumeFrom: 20,
  validDays: 30,
  maxSeats: 500,
});

const isId = (v) => typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9:._-]{0,79}$/.test(v);
const isRef = (v) => typeof v === "string" && /^[a-z0-9][a-z0-9:._-]{0,79}$/.test(v);
const isInt = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;

/** A curriculum scope: which activities, strategies and packs a grade team uses in which week. Pointers only. */
export function cleanScope(scope) {
  if (!onlyKeys(scope, ["id", "items"]) || !isId(scope.id)) return null;
  if (!Array.isArray(scope.items) || scope.items.length > MAX_SCOPE_ITEMS) return null;
  const items = scope.items.map((item) => {
    if (!onlyKeys(item, ["kind", "ref", "week", "order", "day"])) return null;
    const { kind, ref, week, order, day } = item;
    if (!["activity", "strategy", "pack"].includes(kind) || !isRef(ref)) return null;
    if (day !== undefined && !isInt(day, 0, 4)) return null;
    return isInt(week, 1, 40) && isInt(order, 0, MAX_SCOPE_ITEMS - 1)
      ? { kind, ref, week, order, ...(day === undefined ? {} : { day }) }
      : null;
  });
  return items.every(Boolean) ? { id: scope.id, items } : null;
}
const CLEAN = { lesson: cleanLessonOutline, scope: cleanScope };

async function list({ db }, org) {
  const rows = await all(
    db,
    `SELECT kind, item_id, grade, data, added_by, added_at, approved_by, approved_at FROM workspace_org_item
     WHERE org_id=? ORDER BY grade, kind, item_id`,
    org.id,
  );
  return rows.map((r) => ({
    kind: r.kind,
    id: r.item_id,
    grade: r.grade,
    [r.kind]: JSON.parse(r.data),
    addedAt: r.added_at,
    addedByYou: r.added_by === org.member_id,
    approved: r.approved_at
      ? { at: r.approved_at, byYou: r.approved_by === org.member_id, by: r.approved_by }
      : null,
  }));
}

/**
 * Seated members share; changing an item clears its approval, because the lead approved the earlier version. Only the
 * person who added an item, or an owner, may change it, and the original adder is kept. The cap counts new items only,
 * so a full library can still be edited.
 */
async function add({ db, body, now }, org) {
  if (!org.seat) return fail("no-seat", 403);
  const kind = body.kind;
  if (!Object.hasOwn(CLEAN, kind) || !onlyKeys(body, ["orgId", "kind", "grade", kind]))
    return fail("invalid");
  if (!GRADES.includes(body.grade)) return fail("invalid");
  const value = CLEAN[kind](body[kind]);
  if (!value) return fail("invalid");
  const data = JSON.stringify(value);
  if (data.length > MAX_ITEM_CHARS) return fail("limit", 409);
  const done = await run(
    db,
    `INSERT INTO workspace_org_item(org_id, kind, item_id, grade, data, added_by, added_at)
     SELECT ?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM workspace_org_item WHERE org_id=? AND kind=? AND item_id=?)
       OR (SELECT COUNT(*) FROM workspace_org_item WHERE org_id=?) < ?
     ON CONFLICT(org_id, kind, item_id) DO UPDATE SET grade=excluded.grade, data=excluded.data,
       added_at=excluded.added_at,
       approved_by=CASE WHEN data=excluded.data AND grade=excluded.grade THEN approved_by END,
       approved_at=CASE WHEN data=excluded.data AND grade=excluded.grade THEN approved_at END
     WHERE workspace_org_item.added_by=excluded.added_by OR ?='owner'`,
    org.id,
    kind,
    value.id,
    body.grade,
    data,
    org.member_id,
    now,
    org.id,
    kind,
    value.id,
    org.id,
    MAX_LIBRARY,
    org.role,
  );
  if (done.meta.changes > 0) return ok({ id: value.id });
  const there = await get(
    db,
    "SELECT 1 AS there FROM workspace_org_item WHERE org_id=? AND kind=? AND item_id=?",
    org.id,
    kind,
    value.id,
  );
  return there ? fail("not-yours", 403) : fail("limit", 409);
}

/** The owner, or whoever added it, may take an item out. */
async function remove({ db, body }, org) {
  if (
    !onlyKeys(body, ["orgId", "kind", "id"]) ||
    !Object.hasOwn(CLEAN, body.kind) ||
    !isId(body.id)
  )
    return fail("invalid");
  const done = await run(
    db,
    `DELETE FROM workspace_org_item WHERE org_id=? AND kind=? AND item_id=? AND (?='owner' OR added_by=?)`,
    org.id,
    body.kind,
    body.id,
    org.role,
    org.member_id,
  );
  return done.meta.changes > 0 ? ok() : fail("not-found", 404);
}

/** "Approved for our team": a lead (owner) marks or clears it. Who and when are recorded. */
async function approve({ db, body, now }, org) {
  if (org.role !== "owner") return fail("owner-only", 403);
  if (!onlyKeys(body, ["orgId", "kind", "id", "approved"]) || !Object.hasOwn(CLEAN, body.kind))
    return fail("invalid");
  if (!isId(body.id) || typeof body.approved !== "boolean") return fail("invalid");
  const done = await run(
    db,
    `UPDATE workspace_org_item SET approved_by=?, approved_at=? WHERE org_id=? AND kind=? AND item_id=?`,
    body.approved ? org.member_id : null,
    body.approved ? now : null,
    org.id,
    body.kind,
    body.id,
  );
  return done.meta.changes > 0 ? ok() : fail("not-found", 404);
}

/** The quote sheet's values, all from the server. Owner only; the browser chooses only how many seats to price. */
async function quote({ db, url, now }, org) {
  if (org.role !== "owner") return fail("owner-only", 403);
  const asked = url.searchParams.get("seats");
  // Plain digits only: "1e1", "0x10" and "2.5" are refused rather than read as numbers.
  if (asked !== null && !/^[1-9]\d{0,2}$/.test(asked)) return fail("invalid");
  const seats = asked === null ? org.seat_limit : Number(asked);
  if (!isInt(seats, 1, SCHOOL_QUOTE.maxSeats)) return fail("invalid");
  const used = await get(db, "SELECT COUNT(*) AS n FROM workspace_org_seat WHERE org_id=?", org.id);
  const q = SCHOOL_QUOTE;
  const unitPrice = seats >= q.volumeFrom ? q.volumePrice : q.seatPrice;
  const issued = new Date(now);
  return ok({
    preview: true,
    reference: `TLP-${issued.toISOString().slice(0, 10).replaceAll("-", "")}-${org.id.slice(0, 6).toUpperCase()}`,
    school: org.name,
    issuedAt: now,
    validUntil: now + q.validDays * 86_400_000,
    plan: "school",
    seats,
    seatsInUse: used.n,
    currency: q.currency,
    unitPrice,
    volume: seats >= q.volumeFrom,
    volumeFrom: q.volumeFrom,
    total: seats * unitPrice,
    term: "12 months",
  });
}

export const LIBRARY_POST = Object.freeze({
  "library-add": add,
  "library-remove": remove,
  "library-approve": approve,
});
export const LIBRARY_GET = Object.freeze({
  // Like the detail view: a member without a seat reads nothing.
  library: async (ctx, org) =>
    org.seat ? ok({ items: await list(ctx, org) }) : fail("no-seat", 403),
  quote,
});
/** Library items for the team detail view: seated members only, like packs. */
export const libraryFor = (ctx, org) => (org.seat ? list(ctx, org) : Promise.resolve(undefined));
