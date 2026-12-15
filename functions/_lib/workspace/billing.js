// The billing sandbox. A browser can only name a plan; prices, addresses and customers are the server's. Nothing here
// grants access because a browser came back from a checkout page: access follows from the subscription as the provider
// reports it when asked, and webhooks only say when to ask.
import { subscriptionOf } from "./account.js";
import { holdsSubscription, PLANS } from "./benefits.js";
import {
  ensureAccount,
  fail,
  get,
  limited,
  ok,
  onlyKeys,
  privateHash,
  readBytes,
  run,
} from "./core.js";
import { billingConfig } from "./features.js";
import { verifySignature } from "./webhook-signature.js";

export const MAX_WEBHOOK_BYTES = 262_144;
const ACCOUNT_PAGE = "/strategies/account/";
const CHECKOUT_WINDOW = 600_000;
/** Events that mean "ask the provider again". Anything else is acknowledged and not recorded. */
export const EVENT_TYPES = Object.freeze([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "invoice.paid",
  "invoice.payment_failed",
  "charge.refunded",
]);

/** Ask the provider for the customer's subscription and store the answer, unless a later question was answered first. */
export async function reconcile({ db, provider, now }, teacherId, customerId) {
  const sub = await provider.currentSubscription(customerId);
  if (!sub) return null;
  await run(
    db,
    `INSERT INTO workspace_subscription
       (teacher_id, subscription_id, plan_id, status, period_start, period_end, cancel_at, synced_at)
     VALUES (?,?,?,?,?,?,?,?)
     ON CONFLICT(teacher_id) DO UPDATE SET subscription_id=excluded.subscription_id,
       plan_id=excluded.plan_id, status=excluded.status, period_start=excluded.period_start,
       period_end=excluded.period_end, cancel_at=excluded.cancel_at, synced_at=excluded.synced_at
     WHERE excluded.synced_at >= workspace_subscription.synced_at`,
    teacherId,
    sub.id,
    sub.planId,
    sub.status,
    sub.periodStart,
    sub.periodEnd,
    sub.cancelAt,
    now,
  );
  return subscriptionOf(db, teacherId);
}

const customerOf = async (db, teacherId) =>
  (await get(db, "SELECT customer_id FROM workspace_account WHERE teacher_id=?", teacherId))
    ?.customer_id ?? null;

async function ensureCustomer({ db, env, provider, now, teacherId }) {
  await ensureAccount(db, teacherId, now);
  const known = await customerOf(db, teacherId);
  if (known) return known;
  // Two clicks at once share this key, so the provider makes one customer.
  const created = await provider.createCustomer({
    idempotencyKey: `customer-${await privateHash(env, "billing-customer", teacherId)}`,
  });
  // Stored before any checkout exists, so every later event finds its owner.
  await run(
    db,
    "UPDATE workspace_account SET customer_id=? WHERE teacher_id=? AND customer_id IS NULL",
    created,
    teacherId,
  );
  return customerOf(db, teacherId);
}

export async function handleBilling(ctx, action) {
  const { request, body, env, db, provider, now, teacherId, url } = ctx;
  if (request.method !== "POST") return fail("method", 405);
  const back = (result) => `${url.origin}${ACCOUNT_PAGE}?checkout=${result}`;
  if (action === "checkout") {
    if (!onlyKeys(body, ["plan"]) || !Object.hasOwn(PLANS, body.plan) || !PLANS[body.plan].priceEnv)
      return fail("invalid");
    if (await limited(ctx, "checkout", 20)) return fail("try-later", 429);
    const customerId = await ensureCustomer(ctx);
    // A webhook may still be on its way, so ask before offering a second subscription.
    const sub = await reconcile(ctx, teacherId, customerId);
    if (holdsSubscription(sub, now)) return fail("already-subscribed", 409);
    const attempt = [
      teacherId,
      body.plan,
      sub?.subscription_id ?? "first",
      Math.floor(now / CHECKOUT_WINDOW),
    ].join(":");
    return ok({
      testMode: true,
      url: await provider.createCheckout({
        customerId,
        planId: body.plan,
        successUrl: back("return"),
        cancelUrl: back("cancel"),
        idempotencyKey: `checkout-${await privateHash(env, "billing-checkout", attempt)}`,
      }),
    });
  }
  if (action === "portal") {
    if (!onlyKeys(body, [])) return fail("invalid");
    if (await limited(ctx, "portal", 20)) return fail("try-later", 429);
    const customerId = await customerOf(db, teacherId);
    if (!customerId) return fail("no-subscription", 409);
    return ok({
      testMode: true,
      url: await provider.createPortal({
        customerId,
        returnUrl: back("portal"),
        idempotencyKey: `portal-${crypto.randomUUID()}`,
      }),
    });
  }
  return fail("not-found", 404);
}

const idOf = (value) => (typeof value === "string" ? value : value?.id);

function readEvent(bytes) {
  try {
    const event = JSON.parse(new TextDecoder().decode(bytes));
    return /^evt_[A-Za-z0-9_]{1,200}$/.test(event?.id) &&
      typeof event.type === "string" &&
      Number.isSafeInteger(event.created) &&
      event.livemode === false
      ? event
      : null;
  } catch {
    return null;
  }
}

/** Applies one event. Safe to repeat from any point, so a retry after a crash finishes the same work. */
async function applyEvent(ctx, event) {
  const { db, provider } = ctx;
  const object = event.data?.object;
  const refund =
    event.type === "charge.refunded" ? await provider.refundedCharge(object?.id) : null;
  const customerId = idOf(refund ? refund.customerId : object?.customer);
  const account =
    customerId &&
    (await get(db, "SELECT teacher_id FROM workspace_account WHERE customer_id=?", customerId));
  if (!account) return "unmatched";
  if (refund)
    await run(
      db,
      `INSERT INTO workspace_refund(teacher_id, charged_at) VALUES (?,?)
       ON CONFLICT(teacher_id) DO UPDATE SET charged_at=MAX(charged_at, excluded.charged_at)`,
      account.teacher_id,
      refund.chargedAt,
    );
  await reconcile(ctx, account.teacher_id, customerId);
  return "applied";
}

/**
 * POST billing/webhook. The signature stands in for the session and the Origin check. The event is written to the
 * ledger first; only a finished outcome counts as a duplicate, so a failure after that write is retried in full.
 */
export async function handleWebhook(ctx) {
  const { request, env, db, now } = ctx;
  if (request.method !== "POST") return fail("method", 405);
  if (Number(request.headers.get("Content-Length")) > MAX_WEBHOOK_BYTES) return fail("size", 413);
  const bytes = await readBytes(request, MAX_WEBHOOK_BYTES);
  if (!bytes) return fail("invalid-body");
  const valid = await verifySignature({
    header: request.headers.get("Stripe-Signature"),
    bytes,
    secret: billingConfig(env).webhookSecret,
    now,
  });
  if (!valid) return fail("signature");
  const event = readEvent(bytes);
  if (!event) return fail("invalid-event");
  if (!EVENT_TYPES.includes(event.type)) return ok({ outcome: "ignored" });
  await run(
    db,
    `INSERT INTO workspace_billing_event(event_id, type, created_at, received_at, outcome)
     VALUES (?,?,?,?,'received') ON CONFLICT DO NOTHING`,
    event.id,
    event.type,
    event.created * 1000,
    now,
  );
  const known = await get(
    db,
    "SELECT outcome FROM workspace_billing_event WHERE event_id=?",
    event.id,
  );
  if (known.outcome !== "received") return ok({ outcome: "duplicate" });
  const outcome = await applyEvent(ctx, event);
  await run(
    db,
    "UPDATE workspace_billing_event SET outcome=?, processed_at=? WHERE event_id=?",
    outcome,
    now,
    event.id,
  );
  return ok({ outcome });
}
