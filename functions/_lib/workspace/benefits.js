// What membership gives, and when. Plans map to named capabilities, never to ranks, so no plan is "above" another.
// Public pages, packs and practice never read this file: it answers only for signed-in workspace extras.
import { DAY } from "./core.js";

export const CAPABILITIES = Object.freeze([
  "adult_sync",
  "expanded_packs",
  "team_sharing",
  "ai_drafting",
  "team_library",
  "bundle_exports",
  "narration",
]);

/**
 * Monthly allowances, counted per adult per calendar month (UTC). Each quota belongs to one capability: holding
 * the capability is what makes the allowance apply. Numbers are product defaults, not promises; see membership.md.
 */
export const QUOTAS = Object.freeze({
  ai_drafts: Object.freeze({ capability: "ai_drafting", unit: "accepted teacher draft request" }),
  narration_chars: Object.freeze({
    capability: "narration",
    unit: "character narrated (cache misses only)",
  }),
});

/** `priceEnv` names the variable that holds a plan's price id. A plan without one cannot be bought. */
export const PLANS = Object.freeze({
  teacher: Object.freeze({
    priceEnv: "WORKSPACE_STRIPE_PRICE_TEACHER",
    capabilities: Object.freeze([
      "adult_sync",
      "expanded_packs",
      "ai_drafting",
      "bundle_exports",
      "narration",
    ]),
    quotas: Object.freeze({ ai_drafts: 300, narration_chars: 60_000 }),
  }),
  school: Object.freeze({
    capabilities: Object.freeze([...CAPABILITIES]),
    quotas: Object.freeze({ ai_drafts: 600, narration_chars: 120_000 }),
  }),
});

/**
 * What every signed-in adult keeps when entitlements are enforced and no grant is in force. AI drafting works for
 * everyone today, so it stays, with a small monthly allowance. Nothing else that is free today depends on this file.
 */
export const SIGNED_IN_BASE = Object.freeze({
  capabilities: Object.freeze(["ai_drafting"]),
  quotas: Object.freeze({ ai_drafts: 25, narration_chars: 0 }),
});
/**
 * Signed out there is no adult id to count against, so nothing here meters the request: the route's own per-IP
 * caps (language-guide/guard.js) are the whole limit, exactly as before this file knew about quotas.
 */
export const SIGNED_OUT = Object.freeze({ metered: false });

/** While entitlements are not enforced everyone has everything, unmetered: the free beta. */
export const FREE_BETA = CAPABILITIES;

const grantsOf = (sources) => sources.map(({ plan }) => PLANS[plan]).filter(Boolean);

/**
 * capabilitiesFor({enforced, sources}): `sources` are the grants in force now, [{source, plan}] with source
 * "subscription", "staff" or "org". An unknown plan gives nothing beyond the signed-in base.
 */
export function capabilitiesFor({ enforced, sources = [] }) {
  if (!enforced) return [...FREE_BETA];
  const held = new Set([
    ...SIGNED_IN_BASE.capabilities,
    ...grantsOf(sources).flatMap((p) => p.capabilities),
  ]);
  return CAPABILITIES.filter((c) => held.has(c));
}

/** The monthly limit for one quota: the largest any grant in force gives (grants never add up). Null = unmetered. */
export function quotaFor({ enforced, sources = [] }, quota) {
  if (!QUOTAS[quota]) throw new Error(`unknown quota ${quota}`);
  if (!enforced) return null;
  return Math.max(
    SIGNED_IN_BASE.quotas[quota] ?? 0,
    ...grantsOf(sources).map((p) => p.quotas?.[quota] ?? 0),
  );
}

/**
 * The one answer to "may this account do X, and how much is left". Pure: the caller supplies what was used.
 * {enforced, sources} as for capabilitiesFor; `capability` is required; `quota`, `used` and `amount` are given when
 * the capability is metered. Returns {allowed, metered, reason?, limit, used, remaining}.
 */
export function allowance({
  enforced,
  sources = [],
  capability,
  quota = null,
  used = 0,
  amount = 1,
}) {
  if (!CAPABILITIES.includes(capability)) throw new Error(`unknown capability ${capability}`);
  if (quota && QUOTAS[quota]?.capability !== capability)
    throw new Error(`${quota} does not belong to ${capability}`);
  if (!Number.isSafeInteger(used) || used < 0 || !Number.isSafeInteger(amount) || amount < 1)
    throw new Error("used and amount must be whole numbers");
  const unmetered = { allowed: true, metered: false, limit: null, used, remaining: null };
  if (!enforced) return unmetered;
  if (!capabilitiesFor({ enforced, sources }).includes(capability))
    return {
      allowed: false,
      metered: Boolean(quota),
      reason: "not-included",
      limit: 0,
      used,
      remaining: 0,
    };
  if (!quota) return unmetered;
  const limit = quotaFor({ enforced, sources }, quota);
  const remaining = Math.max(0, limit - used);
  return remaining >= amount
    ? { allowed: true, metered: true, limit, used, remaining }
    : { allowed: false, metered: true, reason: "quota", limit, used, remaining };
}

/** The counting period: one calendar month in UTC, "YYYY-MM". */
export const monthOf = (now) => new Date(now).toISOString().slice(0, 7);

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
