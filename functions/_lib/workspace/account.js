// Who is asking and what they have. Identity is Connect's adult teacher session; there is no other sign-in here.
import { readSession } from "../connect/core.js";
import {
  capabilitiesFor,
  holdsSubscription,
  monthOf,
  PLANS,
  QUOTAS,
  quotaFor,
  subscriptionAccess,
} from "./benefits.js";
import { all, fail, get, ok, onlyKeys, stmt } from "./core.js";
import { runtimeOf } from "./features.js";

/** {teacherId} for a teacher, {forbidden: true} for a student or family session, {} when nobody is signed in. */
export async function whoIs({ env, request, now }) {
  const session = await readSession(env.CONNECT_DB, request, now);
  if (!session) return {};
  return session.role === "teacher" ? { teacherId: session.subjectId } : { forbidden: true };
}

export const subscriptionOf = (db, teacherId) =>
  get(
    db,
    `SELECT s.*, r.charged_at AS refunded_at FROM workspace_subscription s
     LEFT JOIN workspace_refund r ON r.teacher_id=s.teacher_id WHERE s.teacher_id=?`,
    teacherId,
  );

/** Every grant in force now. A source counts only where that feature may exist at all. */
export async function accessFor({ db, env, features, now }, teacherId) {
  const preview = runtimeOf(env) !== "production";
  const sub = preview ? await subscriptionOf(db, teacherId) : null;
  const subscription = subscriptionAccess(sub, now, sub?.refunded_at);
  const sources = subscription.access
    ? [{ source: "subscription", plan: sub.plan_id, until: subscription.until }]
    : [];
  if (features.staff)
    for (const g of await all(
      db,
      `SELECT plan_id, expires_at FROM workspace_grant
       WHERE teacher_id=? AND revoked_at IS NULL AND expires_at>? ORDER BY expires_at DESC`,
      teacherId,
      now,
    ))
      sources.push({ source: "staff", plan: g.plan_id, until: g.expires_at });
  if (
    features.org &&
    (await get(
      db,
      "SELECT 1 AS held FROM workspace_org_seat WHERE teacher_id=? LIMIT 1",
      teacherId,
    ))
  )
    sources.push({ source: "org", plan: "school", until: null });
  return {
    sub,
    subscription,
    sources,
    capabilities: capabilitiesFor({ enforced: features.entitlements, sources }),
  };
}

export async function me(ctx) {
  const { db, features, teacherId, now } = ctx;
  if (!teacherId) return ok({ signedIn: false });
  const access = await accessFor(ctx, teacherId);
  const account = await get(
    db,
    "SELECT customer_id FROM workspace_account WHERE teacher_id=?",
    teacherId,
  );
  const body = {
    signedIn: true,
    // The reference a teacher can read out to support. Random, and useless without the databases.
    reference: teacherId,
    enforced: features.entitlements,
    capabilities: access.capabilities,
    sources: access.sources,
  };
  // This month's metered use, only where an allowance applies at all.
  if (features.entitlements) {
    const rows = await all(
      db,
      "SELECT quota, SUM(amount) AS used FROM workspace_usage WHERE teacher_id=? AND month=? GROUP BY quota",
      teacherId,
      monthOf(now),
    );
    body.usage = Object.fromEntries(
      Object.keys(QUOTAS).map((q) => [
        q,
        {
          used: rows.find((r) => r.quota === q)?.used ?? 0,
          limit: quotaFor({ enforced: true, sources: access.sources }, q),
        },
      ]),
    );
  }
  if (features.billing)
    body.billing = {
      testMode: true,
      state: access.subscription.state,
      until: access.subscription.until,
      plans: Object.keys(PLANS).filter((p) => PLANS[p].priceEnv),
      canCheckout: !holdsSubscription(access.sub, now),
      canManage: Boolean(account?.customer_id),
    };
  if (features.sync) {
    const row = await get(
      db,
      `SELECT SUM(kind='plan') AS plans, SUM(kind='lesson') AS lessons FROM workspace_sync
       WHERE teacher_id=?`,
      teacherId,
    );
    body.sync = {
      plans: row.plans ?? 0,
      lessons: row.lessons ?? 0,
      canSave: access.capabilities.includes("adult_sync"),
    };
  }
  if (features.org)
    body.orgs = await all(
      db,
      `SELECT o.id, o.name, m.role, s.teacher_id IS NOT NULL AS seat FROM workspace_org_member m
       JOIN workspace_org o ON o.id=m.org_id
       LEFT JOIN workspace_org_seat s ON s.org_id=m.org_id AND s.teacher_id=m.teacher_id
       WHERE m.teacher_id=? ORDER BY o.name, o.id`,
      teacherId,
    );
  return ok(body);
}

/** Teams this teacher leads alone while other people are still in them. */
const LEADS_OTHERS = `EXISTS (SELECT 1 FROM workspace_org_member m WHERE m.teacher_id=? AND m.role='owner'
  AND EXISTS (SELECT 1 FROM workspace_org_member o WHERE o.org_id=m.org_id AND o.teacher_id<>m.teacher_id)
  AND NOT EXISTS (SELECT 1 FROM workspace_org_member o
    WHERE o.org_id=m.org_id AND o.teacher_id<>m.teacher_id AND o.role='owner'))`;

/**
 * POST account/delete {confirm: true, reference}: everything kept about this teacher, in both databases. Refused while they are the
 * only lead of a team with other members, so a team is never left without one. Plans they shared stay with that team,
 * under a random id that no longer leads anywhere.
 */
export async function handleAccount(ctx, action) {
  const { db, env, teacherId, body, request, now } = ctx;
  if (action !== "delete") return fail("not-found", 404);
  if (request.method !== "POST") return fail("method", 405);
  if (!onlyKeys(body, ["confirm", "reference"]) || body.confirm !== true) return fail("confirm");
  // The page names the account it showed, so a tab left open by one teacher cannot delete the next one's.
  if (body.reference !== teacherId) return fail("other-account", 409);
  // The rule sits inside every statement, so a teacher who joins at this moment cannot slip between them.
  const erase = () =>
    db.batch([
      stmt(
        db,
        `DELETE FROM workspace_org WHERE NOT ${LEADS_OTHERS} AND id IN
           (SELECT org_id FROM workspace_org_member WHERE teacher_id=?)
         AND NOT EXISTS (SELECT 1 FROM workspace_org_member o WHERE o.org_id=workspace_org.id AND o.teacher_id<>?)`,
        teacherId,
        teacherId,
        teacherId,
      ),
      // A lead who goes takes their open invitations along, as when they are removed (org.js closeInvites).
      stmt(
        db,
        `UPDATE workspace_org_invite SET revoked_at=? WHERE used_at IS NULL AND revoked_at IS NULL AND NOT ${LEADS_OTHERS}
         AND org_id IN (SELECT org_id FROM workspace_org_member WHERE teacher_id=? AND role='owner')`,
        now,
        teacherId,
        teacherId,
      ),
      stmt(
        db,
        `DELETE FROM workspace_account WHERE teacher_id=? AND NOT ${LEADS_OTHERS}`,
        teacherId,
        teacherId,
      ),
    ]);
  // A class holds students' accounts and work. It is closed on purpose, by name, on the class page, never as a side effect.
  if (await get(env.CONNECT_DB, "SELECT 1 FROM connect_classroom WHERE teacher_id=?", teacherId))
    return fail("has-classes", 409);
  await erase();
  if (await get(db, "SELECT 1 AS kept FROM workspace_account WHERE teacher_id=?", teacherId))
    return fail("last-owner", 409);
  await env.CONNECT_DB.batch([
    stmt(
      env.CONNECT_DB,
      "DELETE FROM connect_session WHERE role='teacher' AND subject_id=?",
      teacherId,
    ),
    stmt(env.CONNECT_DB, "DELETE FROM connect_adult WHERE role='teacher' AND id=?", teacherId),
  ]);
  // Again, for a request that was already under way. One that is slower still can leave a row under a random id that
  // leads to nobody; the runbook has the clean-up for those.
  await erase();
  return ok();
}
