// What membership gives, and when. Plans map to named capabilities, never to ranks, so no plan is "above" another.
// Public pages, packs and practice never read this file: it answers only for signed-in workspace extras.
import { DAY } from "./core.js";

export const CAPABILITIES = Object.freeze(["adult_sync", "expanded_packs", "team_sharing"]);

/** `priceEnv` names the variable that holds a plan's price id. A plan without one cannot be bought. */
export const PLANS = Object.freeze({
  teacher: Object.freeze({
    priceEnv: "WORKSPACE_STRIPE_PRICE_TEACHER",
    capabilities: Object.freeze(["adult_sync", "expanded_packs"]),
  }),
  school: Object.freeze({ capabilities: Object.freeze([...CAPABILITIES]) }),
});
/** While entitlements are not enforced everyone has everything: the free beta. */
export const FREE_BETA = CAPABILITIES;

/**
 * capabilitiesFor({enforced, sources}): `sources` are the grants in force now, [{source, plan}] with source
 * "subscription", "staff" or "org". An unknown plan gives nothing.
 */
export function capabilitiesFor({ enforced, sources = [] }) {
  if (!enforced) return [...FREE_BETA];
  const held = new Set(sources.flatMap(({ plan }) => PLANS[plan]?.capabilities ?? []));
  return CAPABILITIES.filter((c) => held.has(c));
}

/** A renewal notice can be retried for up to three days, so a period that just ended is not cut off at once. */
export const CONFIRM_GRACE = 3 * DAY;
/** A failed renewal payment keeps access this long after the unpaid period began. */
export const PAST_DUE_GRACE = 7 * DAY;
/** Checkout may take the first payment moments before the period it pays for starts. */
const REFUND_SLACK = 5 * 60_000;

/**
 * The rule table. Returns {access, state, until}: `until` is the date to show the teacher, or null.
 * `sub` is a workspace_subscription row (or null); `refundedChargeAt` is the newest fully refunded charge.
 */
export function subscriptionAccess(sub, now, refundedChargeAt = null) {
  const is = (access, state, until = null) => ({ access, state, until });
  if (!sub) return is(false, "none");
  if (sub.status === "canceled") return is(false, "ended");
  if (sub.status === "incomplete_expired") return is(false, "incomplete-expired");
  if (sub.status === "incomplete") return is(false, "incomplete");
  if (sub.status === "unpaid") return is(false, "unpaid");
  if (sub.status === "paused") return is(false, "paused");
  if (!["trialing", "active", "past_due"].includes(sub.status) || !PLANS[sub.plan_id])
    return is(false, "unknown");
  // A full refund of this period's payment ends this period. The next paid period starts after it, so it counts again.
  if (refundedChargeAt && refundedChargeAt >= sub.period_start - REFUND_SLACK)
    return is(false, "refunded");
  if (sub.cancel_at) {
    if (now >= sub.cancel_at) return is(false, "ended");
    if (sub.status !== "past_due") return is(true, "ending", sub.cancel_at);
  }
  if (sub.status === "past_due") {
    const until = Math.min(sub.period_start + PAST_DUE_GRACE, sub.cancel_at || Infinity);
    return is(now < until, "past-due", until);
  }
  if (now >= sub.period_end + CONFIRM_GRACE) return is(false, "unconfirmed");
  return is(true, sub.status === "trialing" ? "trial" : "active", sub.period_end);
}
/** Statuses that still hold a subscription: a second checkout would bill twice. */
export const holdsSubscription = (sub, now) =>
  Boolean(sub) &&
  !["canceled", "incomplete_expired"].includes(sub.status) &&
  !(sub.cancel_at && now >= sub.cancel_at);
