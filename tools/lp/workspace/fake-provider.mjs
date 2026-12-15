// A payment provider that exists only in this process: no network, no money, the same answers every run. It has the
// shape of functions/_lib/workspace/provider-stripe.js plus controls that tests and the local preview use to move a
// subscription along. Nothing under functions/ imports it, so it cannot be deployed.
import { createHmac } from "node:crypto";

const DAY = 86_400_000;
export const PERIOD = 30 * DAY;

/** The header the provider would send for `payload` at `now`, in Stripe's scheme. */
export function signature(secret, payload, now) {
  const t = Math.floor(now / 1000);
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.`).update(payload).digest("hex")}`;
}

export function fakeProvider({ checkoutPage = "/__workspace-fake/checkout" } = {}) {
  const customers = new Set();
  const answered = new Map(); // idempotency key -> first answer
  const sessions = new Map();
  const subscriptions = new Map(); // customer id -> subscriptions, oldest first
  const charges = new Map();
  const calls = [];
  let n = 0;
  let broken = false;
  const call = (name) => {
    calls.push(name);
    if (broken) throw new Error("fake provider is down");
  };
  const once = (key, make) => {
    if (!answered.has(key)) answered.set(key, make());
    return answered.get(key);
  };
  const last = (customerId) => subscriptions.get(customerId)?.at(-1) ?? null;
  return {
    calls,
    async createCustomer({ idempotencyKey }) {
      call("createCustomer");
      return once(idempotencyKey, () => {
        const id = `cus_fake${++n}`;
        customers.add(id);
        return id;
      });
    },
    async createCheckout({ customerId, planId, successUrl, cancelUrl, idempotencyKey }) {
      call("createCheckout");
      return once(idempotencyKey, () => {
        const id = `cs_fake${++n}`;
        sessions.set(id, { customerId, planId, successUrl, cancelUrl });
        return `${new URL(successUrl).origin}${checkoutPage}?session=${id}`;
      });
    },
    async createPortal({ returnUrl }) {
      call("createPortal");
      return returnUrl;
    },
    async currentSubscription(customerId) {
      call("currentSubscription");
      const sub = last(customerId);
      return sub ? { ...sub } : null;
    },
    async refundedCharge(id) {
      call("refundedCharge");
      const charge = charges.get(id);
      return charge?.refunded
        ? { customerId: charge.customerId, chargedAt: charge.chargedAt }
        : null;
    },

    /* ---------- controls ---------- */
    session: (id) => sessions.get(id),
    setBroken(value) {
      broken = value;
    },
    /** Start a subscription as if the adult finished the checkout page. */
    subscribe(customerId, { planId = "teacher", status = "active", now }) {
      const sub = {
        id: `sub_fake${++n}`,
        status,
        planId,
        periodStart: now,
        periodEnd: now + PERIOD,
        cancelAt: null,
      };
      subscriptions.set(customerId, [...(subscriptions.get(customerId) ?? []), sub]);
      return sub;
    },
    change(customerId, patch) {
      return Object.assign(last(customerId), patch);
    },
    charge(customerId, { chargedAt, refunded = true }) {
      const id = `ch_fake${++n}`;
      charges.set(id, { customerId, chargedAt, refunded });
      return id;
    },
  };
}
