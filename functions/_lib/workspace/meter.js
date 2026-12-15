// Metering for adult-only features that cost money per use: teacher AI drafts and narration.
// One helper, check-then-record in a single statement, so requests sent together can never spend past the allowance.
// It reads and writes counts only: never a prompt, a passage, a reply or a name. Student, family and
// answer-from-authored routes never call it (tools/lp/workspace/meter.test.mjs checks the callers).
import { ROUTE_POLICY } from "../ai-guard.js";
import { accessFor, whoIs } from "./account.js";
import { allowance, monthOf, QUOTAS, quotaFor } from "./benefits.js";
import { ensureAccount, get, json, limited, run } from "./core.js";
import { workspaceFeatures } from "./features.js";

/** Requests per account per window across every metered route, apart from the monthly allowance. */
export const ACCOUNT_RATE = Object.freeze({ max: 20, windowMs: 10 * 60_000 });

/**
 * The routes that draft for a teacher and nobody else: task kind teacher-draft, audience teacher, and no recorded
 * exception. Taken from the AI guard so there is one list. Routes that read student work (grading, screener) carry
 * an exception and are left out on purpose: nothing about a student is ever keyed to an account here.
 */
export const DRAFT_ROUTES = Object.freeze(
  Object.keys(ROUTE_POLICY).filter((r) => {
    const p = ROUTE_POLICY[r];
    return p.kind === "teacher-draft" && p.audience === "teacher" && !p.exception;
  }),
);

const ACCOUNT_PAGE = "/strategies/account/";
/** The bodies a page turns into one sentence and one button. */
export const METER_ANSWERS = Object.freeze({
  quota: {
    error: "quota",
    message: "You have used this month's drafting allowance.",
    action: { label: "See your plan", href: ACCOUNT_PAGE },
  },
  narrationQuota: {
    error: "quota",
    message: "You have used this month's narration allowance.",
    action: { label: "See your plan", href: ACCOUNT_PAGE },
  },
  notIncluded: {
    error: "not-included",
    message: "Your plan does not include this.",
    action: { label: "See your plan", href: ACCOUNT_PAGE },
  },
  rate: {
    error: "slow-down",
    message: "That was a lot of requests in a few minutes. Try again shortly.",
    action: { label: "Try again", href: "" },
  },
  down: {
    error: "usage-unavailable",
    message:
      "We can't check your monthly allowance right now, so this is paused. Your work is safe; try again in a few minutes.",
    action: { label: "Try again", href: "" },
  },
});

/** Monthly total for one quota across routes. */
export async function usedThisMonth(db, teacherId, quota, now) {
  const row = await get(
    db,
    "SELECT COALESCE(SUM(amount), 0) AS used FROM workspace_usage WHERE teacher_id=? AND quota=? AND month=?",
    teacherId,
    quota,
    monthOf(now),
  );
  return row.used;
}

/**
 * Add `amount` to this month's count only if the total stays within `limit`. One statement: D1 runs it alone, so two
 * requests sent together cannot both pass on the last unit. Returns true when recorded.
 */
/** Undo one `consume` of `amount` this month on `route`. Never below zero. */
export const giveBack = (db, { teacherId, quota, route, now, amount }) =>
  run(
    db,
    `UPDATE workspace_usage SET amount=MAX(0, amount-?) WHERE teacher_id=? AND quota=? AND month=? AND route=?`,
    amount,
    teacherId,
    quota,
    monthOf(now),
    route,
  );

export async function consume(db, { teacherId, quota, route, now, amount, limit }) {
  const month = monthOf(now);
  const fits = `(SELECT COALESCE(SUM(amount), 0) FROM workspace_usage WHERE teacher_id=? AND quota=? AND month=?) + ? <= ?`;
  const row = await get(
    db,
    `INSERT INTO workspace_usage(teacher_id, quota, month, route, amount)
     SELECT ?,?,?,?,? WHERE ${fits}
     ON CONFLICT(teacher_id, quota, month, route) DO UPDATE SET amount=amount+excluded.amount WHERE ${fits}
     RETURNING amount`,
    teacherId,
    quota,
    month,
    route,
    amount,
    teacherId,
    quota,
    month,
    amount,
    limit,
    teacherId,
    quota,
    month,
    amount,
    limit,
  );
  return Boolean(row);
}

/**
 * The check. Returns {proceed: true, metered, teacherId?, remaining?} or {proceed: false, response}.
 * - Entitlements off (always, in production): proceed, unmetered, and the usage store is never touched.
 * - Signed out, or a session that is not a teacher's: proceed unmetered; the route's own sign-in and caps apply.
 * - The usage store fails: refuse with an honest message. Only adult routes call this, so no student is stopped.
 */
export async function meter({
  env,
  request,
  route,
  quota = "ai_drafts",
  amount = 1,
  now = Date.now(),
}) {
  if (quota === "ai_drafts" && !DRAFT_ROUTES.includes(route))
    throw new Error(`${route} is not a teacher-draft route`);
  if (!QUOTAS[quota]) throw new Error(`unknown quota ${quota}`);
  const features = workspaceFeatures(env, new URL(request.url));
  if (!features.entitlements) return { proceed: true, metered: false };
  const refuse = (answer, status) => ({
    proceed: false,
    response: json({ ok: false, ...answer }, status),
  });
  try {
    const who = await whoIs({ env, request, now });
    if (!who.teacherId) return { proceed: true, metered: false };
    const { teacherId } = who;
    const db = env.WORKSPACE_DB;
    const ctx = { db, env, features, now, request };
    const rated = limited(ctx, "account-meter", ACCOUNT_RATE.max, ACCOUNT_RATE.windowMs, teacherId);
    if (await rated) return refuse(METER_ANSWERS.rate, 429);
    const { sources } = await accessFor(ctx, teacherId);
    const capability = QUOTAS[quota].capability;
    const used = await usedThisMonth(db, teacherId, quota, now);
    const answer = allowance({ enforced: true, sources, capability, quota, used, amount });
    const overAnswer =
      quota === "narration_chars" ? METER_ANSWERS.narrationQuota : METER_ANSWERS.quota;
    if (!answer.allowed)
      return answer.reason === "not-included"
        ? refuse(METER_ANSWERS.notIncluded, 403)
        : refuse(overAnswer, 429);
    await ensureAccount(db, teacherId, now);
    const limit = quotaFor({ enforced: true, sources }, quota);
    if (!(await consume(db, { teacherId, quota, route, now, amount, limit })))
      return refuse(overAnswer, 429);
    // Only for a refusal made before any provider spend (narration's site cap). Never after a provider answered:
    // a blocked or unusable reply was still billed, and refunding it would make the allowance free to bypass.
    const refund = () => giveBack(db, { teacherId, quota, route, now, amount }).catch(() => {});
    // What is left after this request, read after the write so it is right under concurrency too.
    const remaining = Math.max(0, limit - (await usedThisMonth(db, teacherId, quota, now)));
    return { proceed: true, metered: true, teacherId, remaining, refund };
  } catch (error) {
    // The error's name and the route only: never a body, id or message that could carry text.
    console.warn(
      JSON.stringify({ meter: "usage-unavailable", route, error: error?.name || "Error" }),
    );
    return refuse(METER_ANSWERS.down, 503);
  }
}
