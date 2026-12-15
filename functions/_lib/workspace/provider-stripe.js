// Stripe in test mode, over fetch. This is the only file that talks to a payment provider, and it can only be built
// from billingConfig(), which refuses anything but test keys outside production. What was checked against Stripe's
// documentation, and when, is recorded in docs/language-page/teacher-workspace/membership.md.
//
// A provider is {createCustomer, createCheckout, createPortal, currentSubscription, refundedCharge}. The local fake
// with the same shape is tools/lp/workspace/fake-provider.mjs.
export const STRIPE_VERSION = "2026-11-18.endive";
const API = "https://api.stripe.com/v1/";
const FINAL = ["canceled", "incomplete_expired"];
const HOSTED = { checkout: "https://checkout.stripe.com", portal: "https://billing.stripe.com" };

const ms = (seconds) => (Number.isFinite(seconds) ? seconds * 1000 : null);

/** One subscription in our terms. Billing periods live on the items since API version 2025-03-31.basil. */
export function normalizeSubscription(raw, prices) {
  const planOf = (item) => Object.keys(prices).find((plan) => prices[plan] === item?.price?.id);
  const items = raw.items?.data ?? [];
  const item = items.find(planOf) ?? items[0];
  const periodStart = ms(item?.current_period_start);
  const periodEnd = ms(item?.current_period_end);
  if (!raw.id || !raw.status || periodStart === null || periodEnd === null)
    throw new Error("provider-shape");
  return {
    id: raw.id,
    status: raw.status,
    planId: planOf(item) ?? null,
    periodStart,
    periodEnd,
    // The portal may set only cancel_at (flexible billing) or both fields (classic billing).
    cancelAt: ms(raw.cancel_at) ?? (raw.cancel_at_period_end ? periodEnd : null),
  };
}

export function stripeProvider({ config, fetcher }) {
  async function call(method, path, params, idempotencyKey) {
    const form = new URLSearchParams(params);
    const response = await fetcher(`${API}${path}${method === "GET" && params ? `?${form}` : ""}`, {
      method,
      headers: {
        Authorization: `Bearer ${config.secretKey}`,
        "Stripe-Version": STRIPE_VERSION,
        ...(method === "POST"
          ? {
              "Content-Type": "application/x-www-form-urlencoded",
              "Idempotency-Key": idempotencyKey,
            }
          : {}),
      },
      ...(method === "POST" ? { body: form.toString() } : {}),
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    // The provider's own message may name a person or a key, so only the fact of a failure leaves here.
    if (!response.ok) throw new Error("provider-refused");
    const data = await response.json();
    const rows = Array.isArray(data?.data) ? data.data : [data];
    if (rows.some((row) => row?.livemode !== false)) throw new Error("provider-live-object");
    return data;
  }
  const hosted = (url, kind) => {
    if (new URL(url).origin !== HOSTED[kind]) throw new Error("provider-url");
    return url;
  };
  return {
    async createCustomer({ idempotencyKey }) {
      // No name, email or teacher id: the provider asks the adult for what it needs on its own page.
      const { id } = await call(
        "POST",
        "customers",
        { description: "Teacher Workspace sandbox" },
        idempotencyKey,
      );
      return id;
    },
    async createCheckout({ customerId, planId, successUrl, cancelUrl, idempotencyKey }) {
      const session = await call(
        "POST",
        "checkout/sessions",
        {
          mode: "subscription",
          customer: customerId,
          "line_items[0][price]": config.prices[planId],
          "line_items[0][quantity]": "1",
          success_url: successUrl,
          cancel_url: cancelUrl,
        },
        idempotencyKey,
      );
      return hosted(session.url, "checkout");
    },
    async createPortal({ customerId, returnUrl, idempotencyKey }) {
      const session = await call(
        "POST",
        "billing_portal/sessions",
        { customer: customerId, return_url: returnUrl },
        idempotencyKey,
      );
      return hosted(session.url, "portal");
    },
    /** The customer's subscription that matters now: the newest one still open, else the newest of all. */
    async currentSubscription(customerId) {
      const { data } = await call("GET", "subscriptions", {
        customer: customerId,
        status: "all",
        limit: "100",
      });
      const newest = [...data].sort((a, b) => b.created - a.created);
      const raw = newest.find((s) => !FINAL.includes(s.status)) ?? newest[0];
      return raw ? normalizeSubscription(raw, config.prices) : null;
    },
    /** When a fully refunded charge was taken, and whose it was; null for a partial refund. */
    async refundedCharge(chargeId) {
      const charge = await call("GET", `charges/${encodeURIComponent(chargeId)}`);
      return charge.refunded === true
        ? { customerId: charge.customer, chargedAt: ms(charge.created) }
        : null;
    },
  };
}
