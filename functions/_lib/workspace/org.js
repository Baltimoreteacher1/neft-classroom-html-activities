// Teams: adult teachers who share plans. Free; the seat limit only keeps a team a team. Every query is
// scoped by the caller's own membership, so a school the caller is not in answers exactly like one that never existed.
// Limits and the last-owner rule sit inside single statements, where two requests at once cannot both pass.
import {
  all,
  DAY,
  ensureAccount,
  fail,
  get,
  id,
  isId,
  isToken,
  limited,
  ok,
  onlyKeys,
  privateHash,
  randomToken,
  run,
  stmt,
} from "./core.js";
import { LIBRARY_GET, LIBRARY_POST, libraryFor } from "./org-library.js";

export const SEAT_LIMIT = 40;
export const INVITE_AGE = 7 * DAY;
const MAX_OWNED = 3;
const MAX_OPEN_INVITES = 30;
const MAX_PACKS = 100;
const ROLES = ["owner", "teacher"];
// Letters, digits, spaces and simple punctuation: enough for a school's name, not for an email address or a link.
const isName = (v) => typeof v === "string" && /^[\p{L}\p{N}][\p{L}\p{N} .,'-]{0,59}$/u.test(v);
const isPackId = (v) => typeof v === "string" && /^[a-z0-9][a-z0-9._-]{0,79}$/.test(v);
const changed = (result) => result.meta.changes > 0;
const isFull = `(SELECT COUNT(*) FROM workspace_org_seat WHERE org_id=o.id) >= o.seat_limit`;

/**
 * Close a team's open invitations in the same batch as a lead losing that role, but only if `gone` (a condition on the
 * team's rows) holds afterwards. Otherwise a removed lead could come back with an invitation they made earlier.
 */
const closeInvites = (db, orgId, now, gone, ...args) =>
  stmt(
    db,
    `UPDATE workspace_org_invite SET revoked_at=?
     WHERE org_id=? AND used_at IS NULL AND revoked_at IS NULL AND ${gone}`,
    now,
    orgId,
    ...args,
  );
const roleOf = async (db, orgId, memberId) =>
  (
    await get(
      db,
      "SELECT role FROM workspace_org_member WHERE org_id=? AND member_id=?",
      orgId,
      memberId,
    )
  )?.role;

const codeHash = (env, code) => privateHash(env, "org-invite", code);

async function create({ db, body, teacherId, now }) {
  if (!onlyKeys(body, ["name"]) || !isName(body.name)) return fail("invalid");
  await ensureAccount(db, teacherId, now);
  const orgId = id();
  const [made] = await db.batch([
    stmt(
      db,
      `INSERT INTO workspace_org(id, name, seat_limit, created_at) SELECT ?,?,?,?
       WHERE (SELECT COUNT(*) FROM workspace_org_member WHERE teacher_id=? AND role='owner') < ?`,
      orgId,
      body.name,
      SEAT_LIMIT,
      now,
      teacherId,
      MAX_OWNED,
    ),
    stmt(
      db,
      `INSERT INTO workspace_org_member(org_id, teacher_id, member_id, role, joined_at)
       SELECT id, ?, ?, 'owner', ? FROM workspace_org WHERE id=?`,
      teacherId,
      id(),
      now,
      orgId,
    ),
    stmt(
      db,
      "INSERT INTO workspace_org_seat SELECT org_id, teacher_id, ? FROM workspace_org_member WHERE org_id=?",
      now,
      orgId,
    ),
  ]);
  return changed(made) ? ok({ id: orgId }) : fail("limit", 409);
}

async function accept(ctx) {
  const { db, env, body, teacherId, now } = ctx;
  // Counted per teacher, not per address: a whole school can join from one building. Codes are too long to guess.
  if (await limited(ctx, "org-accept", 20, undefined, teacherId)) return fail("try-later", 429);
  if (!onlyKeys(body, ["code"]) || !isToken(body.code)) return fail("invite");
  await ensureAccount(db, teacherId, now);
  const hash = await codeHash(env, body.code);
  const claim = id();
  const open = "i.used_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>?";
  const follow = (into, columns, values) =>
    `INSERT INTO ${into}(${columns}) SELECT ${values} FROM workspace_org_invite WHERE claim=?`;
  const [claimed] = await db.batch([
    stmt(
      db,
      `UPDATE workspace_org_invite AS i SET used_at=?, claim=? WHERE i.code_hash=? AND ${open}
       AND EXISTS (SELECT 1 FROM workspace_org o WHERE o.id=i.org_id AND NOT ${isFull})
       AND NOT EXISTS (SELECT 1 FROM workspace_org_member m WHERE m.org_id=i.org_id AND m.teacher_id=?)`,
      now,
      claim,
      hash,
      now,
      teacherId,
    ),
    stmt(
      db,
      follow(
        "workspace_org_member",
        "org_id, teacher_id, member_id, role, joined_at",
        "org_id, ?, ?, role, ?",
      ),
      teacherId,
      id(),
      now,
      claim,
    ),
    stmt(
      db,
      follow("workspace_org_seat", "org_id, teacher_id, assigned_at", "org_id, ?, ?"),
      teacherId,
      now,
      claim,
    ),
  ]);
  if (changed(claimed)) {
    const row = await get(db, "SELECT org_id FROM workspace_org_invite WHERE claim=?", claim);
    return ok({ id: row.org_id });
  }
  // Only someone holding a code that still works learns why it did not: anything else is just "invite".
  const why = await get(
    db,
    `SELECT EXISTS (SELECT 1 FROM workspace_org_member m WHERE m.org_id=i.org_id AND m.teacher_id=?) AS member
     FROM workspace_org_invite i WHERE i.code_hash=? AND ${open}`,
    teacherId,
    hash,
    now,
  );
  if (!why) return fail("invite");
  return fail(why.member ? "already-member" : "seats-full", 409);
}

async function detail({ db, now }, org) {
  const members = await all(
    db,
    `SELECT m.member_id AS id, m.role, m.joined_at AS joinedAt, s.teacher_id IS NOT NULL AS seat,
       m.teacher_id=? AS you
     FROM workspace_org_member m
     LEFT JOIN workspace_org_seat s ON s.org_id=m.org_id AND s.teacher_id=m.teacher_id
     WHERE m.org_id=? ORDER BY m.joined_at, m.rowid`,
    org.teacherId,
    org.id,
  );
  const body = { id: org.id, name: org.name, role: org.role, seat: Boolean(org.seat) };
  if (org.seat) {
    body.packs = await all(
      db,
      "SELECT pack_id AS packId, revision FROM workspace_org_pack WHERE org_id=? ORDER BY pack_id",
      org.id,
    );
    body.library = await libraryFor({ db }, org);
  }
  if (org.role !== "owner") return ok(body);
  return ok({
    ...body,
    seatLimit: org.seat_limit,
    members: members.map((m) => ({ ...m, seat: Boolean(m.seat), you: Boolean(m.you) })),
    invites: await all(
      db,
      `SELECT id, role, expires_at AS expiresAt FROM workspace_org_invite
       WHERE org_id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>? ORDER BY created_at, rowid`,
      org.id,
      now,
    ),
  });
}

/** Owner-only changes. Each takes the school from the caller's membership row, never from the body alone. */
const OWNER = {
  async invite({ db, env, body, now, teacherId }, org) {
    // Everyone joins as a teacher. Becoming a lead is a separate step, on a member who is already there.
    if (!onlyKeys(body, ["orgId", "role"]) || body.role !== "teacher") return fail("invalid");
    const code = randomToken();
    const inviteId = id();
    const made = await run(
      db,
      `INSERT INTO workspace_org_invite(id, code_hash, org_id, role, created_at, expires_at)
       SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM workspace_org_invite
         WHERE org_id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>?) < ?
       AND EXISTS (SELECT 1 FROM workspace_org_member WHERE org_id=? AND teacher_id=? AND role='owner')`,
      inviteId,
      await codeHash(env, code),
      org.id,
      body.role,
      now,
      now + INVITE_AGE,
      org.id,
      now,
      MAX_OPEN_INVITES,
      // Asked again here: a lead removed a moment ago must not get a fresh invitation out.
      org.id,
      teacherId,
    );
    // The code is shown this once; only its keyed hash is kept.
    return changed(made)
      ? ok({ id: inviteId, code, expiresAt: now + INVITE_AGE })
      : fail("limit", 409);
  },
  async "invite-revoke"({ db, body, now }, org) {
    if (!onlyKeys(body, ["orgId", "inviteId"]) || !isId(body.inviteId)) return fail("invalid");
    const done = await run(
      db,
      `UPDATE workspace_org_invite SET revoked_at=?
       WHERE id=? AND org_id=? AND used_at IS NULL AND revoked_at IS NULL`,
      now,
      body.inviteId,
      org.id,
    );
    return changed(done) ? ok() : fail("not-found", 404);
  },
  async seat({ db, body, now }, org) {
    if (!onlyKeys(body, ["orgId", "memberId", "assigned"]) || !isId(body.memberId))
      return fail("invalid");
    if (typeof body.assigned !== "boolean") return fail("invalid");
    const member = await get(
      db,
      `SELECT m.teacher_id, s.teacher_id IS NOT NULL AS seat FROM workspace_org_member m
       LEFT JOIN workspace_org_seat s ON s.org_id=m.org_id AND s.teacher_id=m.teacher_id
       WHERE m.org_id=? AND m.member_id=?`,
      org.id,
      body.memberId,
    );
    if (!member) return fail("not-found", 404);
    if (Boolean(member.seat) === body.assigned) return ok();
    if (!body.assigned) {
      await run(
        db,
        "DELETE FROM workspace_org_seat WHERE org_id=? AND teacher_id=?",
        org.id,
        member.teacher_id,
      );
      return ok();
    }
    const done = await run(
      db,
      `INSERT INTO workspace_org_seat(org_id, teacher_id, assigned_at)
       SELECT m.org_id, m.teacher_id, ? FROM workspace_org_member m JOIN workspace_org o ON o.id=m.org_id
       WHERE m.org_id=? AND m.teacher_id=? AND NOT ${isFull} ON CONFLICT DO NOTHING`,
      now,
      org.id,
      member.teacher_id,
    );
    return changed(done) ? ok() : fail("seats-full", 409);
  },
  async role({ db, body, now }, org) {
    if (!onlyKeys(body, ["orgId", "memberId", "role"]) || !isId(body.memberId))
      return fail("invalid");
    if (!ROLES.includes(body.role)) return fail("invalid");
    const was = await roleOf(db, org.id, body.memberId);
    const steps = [
      stmt(
        db,
        `UPDATE workspace_org_member AS m SET role=? WHERE m.org_id=? AND m.member_id=?
         AND (?='owner' OR m.role<>'owner' OR ${otherOwners})`,
        body.role,
        org.id,
        body.memberId,
        body.role,
      ),
    ];
    if (was === "owner" && body.role !== "owner")
      steps.push(
        closeInvites(
          db,
          org.id,
          now,
          "EXISTS (SELECT 1 FROM workspace_org_member WHERE org_id=? AND member_id=? AND role<>'owner')",
          org.id,
          body.memberId,
        ),
      );
    const [done] = await db.batch(steps);
    return changed(done) ? ok() : refusedOwner(db, org, body.memberId);
  },
  async pack({ db, body, now }, org) {
    if (!onlyKeys(body, ["orgId", "packId", "revision"]) || !isPackId(body.packId))
      return fail("invalid");
    if (!Number.isSafeInteger(body.revision) || body.revision < 1) return fail("invalid");
    if (!org.seat) return fail("no-seat", 403);
    const done = await run(
      db,
      `INSERT INTO workspace_org_pack(org_id, pack_id, revision, added_at) SELECT ?,?,?,?
       WHERE (SELECT COUNT(*) FROM workspace_org_pack WHERE org_id=? AND pack_id<>?) < ?
       ON CONFLICT(org_id, pack_id) DO UPDATE SET revision=excluded.revision, added_at=excluded.added_at`,
      org.id,
      body.packId,
      body.revision,
      now,
      org.id,
      body.packId,
      MAX_PACKS,
    );
    return changed(done) ? ok() : fail("limit", 409);
  },
  async "pack-remove"({ db, body }, org) {
    if (!onlyKeys(body, ["orgId", "packId"]) || !isPackId(body.packId)) return fail("invalid");
    await run(
      db,
      "DELETE FROM workspace_org_pack WHERE org_id=? AND pack_id=?",
      org.id,
      body.packId,
    );
    return ok();
  },
  async delete({ db, body }, org) {
    if (!onlyKeys(body, ["orgId", "confirm"]) || body.confirm !== true) return fail("confirm");
    await run(db, "DELETE FROM workspace_org WHERE id=?", org.id);
    return ok();
  },
};
const otherOwners = `EXISTS (SELECT 1 FROM workspace_org_member x
  WHERE x.org_id=m.org_id AND x.role='owner' AND x.teacher_id<>m.teacher_id)`;

async function refusedOwner(db, org, memberId) {
  const there = await get(
    db,
    "SELECT 1 AS there FROM workspace_org_member WHERE org_id=? AND member_id=?",
    org.id,
    memberId,
  );
  return there ? fail("last-owner", 409) : fail("not-found", 404);
}

/** An owner removes anyone; a teacher removes only themselves. The seat goes with the membership. */
async function remove({ db, body, teacherId, now }, org) {
  if (!onlyKeys(body, ["orgId", "memberId"])) return fail("invalid");
  const self = body.memberId === undefined || body.memberId === org.member_id;
  if (!self && !isId(body.memberId)) return fail("invalid");
  if (!self && org.role !== "owner") return fail("owner-only", 403);
  const memberId = self ? org.member_id : body.memberId;
  const was = await roleOf(db, org.id, memberId);
  const steps = [
    stmt(
      db,
      `DELETE FROM workspace_org_member AS m WHERE m.org_id=? AND m.member_id=?
       AND (m.role<>'owner' OR ${otherOwners})
       AND EXISTS (SELECT 1 FROM workspace_org_member c
         WHERE c.org_id=m.org_id AND c.teacher_id=? AND (c.role='owner' OR c.member_id=m.member_id))`,
      org.id,
      memberId,
      teacherId,
    ),
  ];
  if (was === "owner")
    steps.push(
      closeInvites(
        db,
        org.id,
        now,
        "NOT EXISTS (SELECT 1 FROM workspace_org_member WHERE org_id=? AND member_id=?)",
        org.id,
        memberId,
      ),
    );
  const [done] = await db.batch(steps);
  return changed(done) ? ok() : refusedOwner(db, org, memberId);
}

export async function handleOrg(ctx, action) {
  const { db, request, body, teacherId, url } = ctx;
  const read = request.method === "GET";
  if (!read && action === "create") return create(ctx);
  if (!read && action === "accept") return accept(ctx);
  const orgId = read ? url.searchParams.get("id") : body.orgId;
  const known = read
    ? action === "detail" || Object.hasOwn(LIBRARY_GET, action)
    : action === "remove" || Object.hasOwn(OWNER, action) || Object.hasOwn(LIBRARY_POST, action);
  if (!known) return fail("not-found", 404);
  const org =
    isId(orgId) &&
    (await get(
      db,
      `SELECT o.*, m.role, m.member_id, m.teacher_id AS teacherId, s.teacher_id IS NOT NULL AS seat
       FROM workspace_org_member m JOIN workspace_org o ON o.id=m.org_id
       LEFT JOIN workspace_org_seat s ON s.org_id=m.org_id AND s.teacher_id=m.teacher_id
       WHERE m.org_id=? AND m.teacher_id=?`,
      orgId,
      teacherId,
    ));
  if (!org) return fail("not-found", 404);
  if (read) {
    // A quote belongs with billing: where that does not exist, neither does this.
    if (action === "quote" && !ctx.features.billing) return fail("not-found", 404);
    return action === "detail" ? detail(ctx, org) : LIBRARY_GET[action](ctx, org);
  }
  if (action === "remove") return remove(ctx, org);
  if (Object.hasOwn(LIBRARY_POST, action)) return LIBRARY_POST[action](ctx, org);
  if (org.role !== "owner") return fail("owner-only", 403);
  return OWNER[action](ctx, org);
}
