import assert from "node:assert/strict";
import test from "node:test";
import { MAX_WEBHOOK_BYTES } from "../../../functions/_lib/workspace/billing.js";
import { STRIPE_VERSION } from "../../../functions/_lib/workspace/provider-stripe.js";
import { verifySignature } from "../../../functions/_lib/workspace/webhook-signature.js";
import { PERIOD, signature } from "./fake-provider.mjs";
import { DAY, key, ORIGIN, START, subscribed, WEBHOOK_SECRET, world } from "./world.mjs";

const state = async (w, teacher) => {
  const { billing, capabilities } = await w.access(teacher);
  // A paid grant is what adds adult_sync; the signed-in base (AI drafting) is not one.
  return [billing.state, capabilities.includes("adult_sync")];
};
const ledger = (w) =>
  w.sqlite.prepare("SELECT event_id, outcome FROM workspace_billing_event ORDER BY rowid").all();

test("a browser can only name a plan, and coming back from checkout grants nothing", async () => {
  const w = await world();
  const who = await w.person("teacher");
  for (const body of [
    {},
    { plan: "school" },
    { plan: "constructor" },
    { plan: "teacher", price: "price_other" },
    { plan: "teacher", successUrl: "https://evil.test" },
  ])
    assert.equal((await w.call("billing/checkout", { who, body })).status, 400);
  assert.deepEqual(w.provider.calls, []);
  assert.equal((await w.call("billing/portal", { who, body: {} })).data.error, "no-subscription");

  const r = await w.call("billing/checkout", { who, body: { plan: "teacher" } });
  const session = w.provider.session(new URL(r.data.url).searchParams.get("session"));
  assert.equal(session.successUrl, `${ORIGIN}/strategies/account/?checkout=return`);
  assert.equal(session.cancelUrl, `${ORIGIN}/strategies/account/?checkout=cancel`);
  assert.deepEqual(await state(w, who), ["none", false]);
  // A second click inside the window is the same checkout, not a second one.
  const again = await w.call("billing/checkout", { who, body: { plan: "teacher" } });
  assert.equal(again.data.url, r.data.url);
  assert.equal(w.provider.calls.filter((c) => c === "createCustomer").length, 1);
});

test("two first clicks at once make one customer", async () => {
  const w = await world();
  const who = await w.person("teacher");
  const clicks = [1, 2].map(() => w.call("billing/checkout", { who, body: { plan: "teacher" } }));
  const [a, b] = await Promise.all(clicks);
  assert.equal(a.data.url, b.data.url);
});

test("a subscription that exists blocks a second checkout even before its webhook arrives", async () => {
  const w = await world();
  const who = await w.person("teacher");
  await w.call("billing/checkout", { who, body: { plan: "teacher" } });
  w.provider.subscribe(w.customer(who), { now: w.now });
  const r = await w.call("billing/checkout", { who, body: { plan: "teacher" } });
  assert.deepEqual([r.status, r.data.error], [409, "already-subscribed"]);
  assert.match((await w.call("billing/portal", { who, body: {} })).data.url, /checkout=portal$/);
});

test("the life of a subscription, through webhooks", async () => {
  const w = await world();
  const { teacher, customer } = await subscribed(w, 1, { status: "trialing" });
  const step = async (patch, type) => {
    w.provider.change(customer, patch);
    await w.deliver(w.event(type, { customer }));
    return state(w, teacher);
  };
  const updated = "customer.subscription.updated";
  assert.deepEqual(await state(w, teacher), ["trial", true]);
  assert.deepEqual(await step({ status: "active" }, "invoice.paid"), ["active", true]);
  w.advance(PERIOD);
  const renewal = { status: "past_due", periodStart: w.now, periodEnd: w.now + PERIOD };
  assert.deepEqual(await step(renewal, "invoice.payment_failed"), ["past-due", true]);
  w.advance(8 * DAY);
  assert.deepEqual(await state(w, teacher), ["past-due", false]);
  assert.deepEqual(await step({ status: "unpaid" }, updated), ["unpaid", false]);
  assert.deepEqual(await step({ status: "active" }, "invoice.paid"), ["active", true]);
  const cancelAt = renewal.periodEnd;
  assert.deepEqual(await step({ cancelAt }, updated), ["ending", true]);
  assert.equal((await w.access(teacher)).billing.until, cancelAt);
  assert.deepEqual(await step({ cancelAt: null }, updated), ["active", true]);
  assert.deepEqual(await step({ cancelAt }, updated), ["ending", true]);
  w.advance(PERIOD);
  // The date alone ends it: a late "deleted" event does not extend access.
  assert.deepEqual(await state(w, teacher), ["ended", false]);
  const deleted = "customer.subscription.deleted";
  assert.deepEqual(await step({ status: "canceled" }, deleted), ["ended", false]);

  // Reinstatement: a new subscription for the same customer.
  const again = await w.call("billing/checkout", { who: teacher, body: { plan: "teacher" } });
  assert.equal(again.status, 200);
  w.provider.subscribe(customer, { now: w.now });
  await w.deliver(w.event("customer.subscription.created", { customer }));
  assert.deepEqual(await state(w, teacher), ["active", true]);
});

test("a full refund ends the period it paid for; the next paid period counts again", async () => {
  const w = await world();
  const { teacher, customer } = await subscribed(w);
  const partial = w.provider.charge(customer, { chargedAt: w.now, refunded: false });
  await w.deliver(w.event("charge.refunded", { id: partial, customer }));
  assert.deepEqual(await state(w, teacher), ["active", true]);
  const full = w.provider.charge(customer, { chargedAt: w.now });
  await w.deliver(w.event("charge.refunded", { id: full, customer }));
  assert.deepEqual(await state(w, teacher), ["refunded", false]);
  w.advance(PERIOD);
  w.provider.change(customer, { periodStart: w.now, periodEnd: w.now + PERIOD });
  await w.deliver(w.event("invoice.paid", { customer }));
  assert.deepEqual(await state(w, teacher), ["active", true]);
  // A refund of the earlier period arriving again, late, takes nothing from this one.
  await w.deliver(w.event("charge.refunded", { id: full, customer }));
  assert.deepEqual(await state(w, teacher), ["active", true]);
});

test("a refund that arrives before any subscription event still counts", async () => {
  const w = await world();
  const who = await w.person("teacher");
  await w.call("billing/checkout", { who, body: { plan: "teacher" } });
  const customer = w.customer(who);
  w.provider.subscribe(customer, { now: w.now });
  const id = w.provider.charge(customer, { chargedAt: w.now });
  await w.deliver(w.event("charge.refunded", { id, customer }));
  await w.deliver(w.event("customer.subscription.created", { customer }));
  assert.deepEqual(await state(w, who), ["refunded", false]);
});

test("duplicates are applied once; events out of order end in the provider's real state", async () => {
  const w = await world();
  const { teacher, customer } = await subscribed(w);
  const early = w.event("customer.subscription.updated", { customer, status: "active" });
  w.advance(1000);
  w.provider.change(customer, { status: "canceled" });
  const deleted = w.event("customer.subscription.deleted", { customer, status: "canceled" });
  assert.equal((await w.deliver(deleted)).data.outcome, "applied");
  const calls = w.provider.calls.length;
  assert.equal((await w.deliver(deleted)).data.outcome, "duplicate");
  assert.equal(w.provider.calls.length, calls);
  // The older event's payload says "active". The provider is asked instead, and says canceled.
  assert.equal((await w.deliver(early)).data.outcome, "applied");
  assert.deepEqual(await state(w, teacher), ["ended", false]);
});

test("an answer to an older question never replaces a newer one", async () => {
  const w = await world();
  const { teacher, customer } = await subscribed(w);
  let release;
  const stale = await w.provider.currentSubscription(customer);
  const slow = {
    ...w.provider,
    currentSubscription: () =>
      new Promise((resolve) => {
        release = () => resolve(stale);
      }),
  };
  const first = w.deliver(w.event("invoice.paid", { customer }), { injected: slow });
  while (!release) await new Promise((r) => setImmediate(r));
  w.advance(1000);
  w.provider.change(customer, { status: "canceled" });
  await w.deliver(w.event("customer.subscription.deleted", { customer }));
  release();
  assert.equal((await first).status, 200);
  assert.deepEqual(await state(w, teacher), ["ended", false]);
});

test("a failure after the ledger row is written is finished by the retry", async () => {
  const w = await world();
  const { teacher, customer } = await subscribed(w);
  w.provider.change(customer, { status: "canceled" });
  const event = w.event("customer.subscription.deleted", { customer });
  w.provider.setBroken(true);
  assert.equal((await w.deliver(event)).status, 503);
  assert.equal(ledger(w).at(-1).outcome, "received");
  assert.deepEqual(await state(w, teacher), ["active", true]);
  w.provider.setBroken(false);
  assert.equal((await w.deliver(event)).data.outcome, "applied");
  assert.deepEqual(await state(w, teacher), ["ended", false]);
  assert.equal(ledger(w).filter((r) => r.event_id === event.id).length, 1);
});

test("unsupported events are acknowledged and not recorded; strangers are recorded as unmatched", async () => {
  const w = await world();
  const ignored = await w.deliver(w.event("customer.created", { id: "cus_x" }));
  assert.deepEqual([ignored.status, ignored.data.outcome], [200, "ignored"]);
  assert.deepEqual(ledger(w), []);
  const r = await w.deliver(w.event("invoice.paid", { customer: "cus_stranger" }));
  assert.equal(r.data.outcome, "unmatched");
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM workspace_subscription").get().n, 0);
});

test("bad, old, future, live-mode and oversized deliveries are refused before anything is stored", async () => {
  const w = await world();
  const event = w.event("invoice.paid", { customer: "cus_x" });
  const raw = JSON.stringify(event);
  const good = signature(WEBHOOK_SECRET, raw, w.now);
  const [t, v1] = good.split(",");
  for (const header of [
    "",
    "garbage",
    t,
    v1,
    `${t},v1=${"0".repeat(64)}`,
    `${t},v0=${v1.slice(3)}`,
    `${t},${t},${v1}`,
    `t=1,${v1}`,
    signature(key("whsec", "another000000000000000"), raw, w.now),
    signature(WEBHOOK_SECRET, `${raw} `, w.now),
    signature(WEBHOOK_SECRET, raw, w.now - 301_000),
    signature(WEBHOOK_SECRET, raw, w.now + 301_000),
  ]) {
    const r = await w.deliver(event, { header });
    assert.deepEqual([r.status, r.data.error], [400, "signature"], header);
  }
  const live = { ...event, livemode: true };
  assert.equal((await w.deliver(live)).data.error, "invalid-event");
  const big = w.event("invoice.paid", { customer: "c", pad: "x".repeat(MAX_WEBHOOK_BYTES) });
  assert.notEqual((await w.deliver(big)).status, 200);
  assert.deepEqual(ledger(w), []);
  assert.deepEqual(w.provider.calls, []);
  // While a secret is being replaced the header carries one signature per secret.
  const two = `${t},v1=${"0".repeat(64)},${v1},v0=abc,payload=zz`;
  assert.equal((await w.deliver(event, { header: two })).status, 200);
});

test("the signature check matches a value worked out by hand", async () => {
  // echo -n '1700000000.{"a":1}' | openssl dgst -sha256 -hmac whsec_fixture
  const { createHmac } = await import("node:crypto");
  const secret = key("whsec", "fixture");
  const hex = createHmac("sha256", secret).update('1700000000.{"a":1}').digest("hex");
  const check = (now) =>
    verifySignature({
      header: `t=1700000000,v1=${hex}`,
      bytes: new TextEncoder().encode('{"a":1}'),
      secret,
      now,
    });
  assert.equal(await check(1_700_000_300_000), true);
  assert.equal(await check(1_700_000_301_000), false);
});

test("the Stripe adapter: pinned version, test key, form fields, item-level periods, safe failures", async () => {
  const w = await world();
  const who = await w.person("teacher");
  const seen = [];
  const s = START / 1000;
  const sub = (id, created, extra = {}) => ({
    id,
    created,
    livemode: false,
    status: "active",
    cancel_at: null,
    cancel_at_period_end: false,
    items: {
      data: [
        {
          price: { id: "price_synthetic" },
          current_period_start: s,
          current_period_end: s + 2_592_000,
        },
      ],
    },
    ...extra,
  });
  let subs = [];
  let checkoutUrl = "https://checkout.stripe.com/c/pay/x";
  let livemode = false;
  const fetcher = async (url, options) => {
    const { pathname, searchParams, origin } = new URL(url);
    assert.equal(origin, "https://api.stripe.com");
    assert.equal(options.headers["Stripe-Version"], STRIPE_VERSION);
    assert.equal(options.headers.Authorization, `Bearer ${key("sk", "test", "synthetic")}`);
    const form = Object.fromEntries(new URLSearchParams(options.body));
    seen.push({ method: options.method, pathname, form, query: Object.fromEntries(searchParams) });
    if (options.method === "POST") assert.ok(options.headers["Idempotency-Key"].length <= 255);
    if (pathname === "/v1/customers") return Response.json({ id: "cus_1", livemode });
    if (pathname === "/v1/subscriptions") return Response.json({ object: "list", data: subs });
    if (pathname === "/v1/checkout/sessions") return Response.json({ url: checkoutUrl, livemode });
    if (pathname === "/v1/billing_portal/sessions")
      return Response.json({ url: "https://billing.stripe.com/p/session/x", livemode });
    if (pathname === "/v1/charges/ch_1")
      return Response.json({ refunded: true, customer: "cus_1", created: s, livemode });
    return Response.json({ error: { message: "person@example.test" } }, { status: 400 });
  };
  const real = { injected: null, fetcher };
  const r = await w.call("billing/checkout", { who, body: { plan: "teacher" }, ...real });
  assert.equal(r.data.url, checkoutUrl);
  assert.deepEqual(seen.find((c) => c.pathname === "/v1/checkout/sessions").form, {
    mode: "subscription",
    customer: "cus_1",
    "line_items[0][price]": "price_synthetic",
    "line_items[0][quantity]": "1",
    success_url: `${ORIGIN}/strategies/account/?checkout=return`,
    cancel_url: `${ORIGIN}/strategies/account/?checkout=cancel`,
  });
  assert.ok(!JSON.stringify(seen).includes(who.id), "no teacher id leaves for the provider");

  // The open subscription wins over a newer dead one; a portal cancellation may set only cancel_at.
  const until = s + 900_000;
  subs = [
    sub("sub_old", s + 5, { status: "incomplete_expired" }),
    sub("sub_now", s, { cancel_at: until }),
  ];
  const told = (type, object) => w.deliver(w.event(type, object), real);
  assert.equal((await told("invoice.paid", { customer: "cus_1" })).data.outcome, "applied");
  const me = await w.access(who);
  assert.deepEqual([me.billing.state, me.billing.until], ["ending", until * 1000]);
  subs = [sub("sub_now", s, { cancel_at_period_end: true })];
  w.advance(1);
  await told("customer.subscription.updated", { customer: "cus_1" });
  assert.equal((await w.access(who)).billing.until, (s + 2_592_000) * 1000);
  w.advance(1);
  await told("charge.refunded", { id: "ch_1", customer: "cus_1" });
  assert.equal((await w.access(who)).billing.state, "refunded");
  assert.equal((await w.call("billing/portal", { who, body: {}, ...real })).status, 200);

  // A price that is not on the server's list is not a plan.
  subs = [
    sub("sub_now", s, {
      items: { data: [{ ...sub("x", 0).items.data[0], price: { id: "price_x" } }] },
    }),
  ];
  w.advance(1);
  await told("invoice.paid", { customer: "cus_1" });
  assert.equal((await w.access(who)).billing.state, "unknown");

  // Wrong host, a live-mode object and a provider error are all just "unavailable".
  subs = [];
  const other = await w.person("teacher", 2);
  const attempt = () =>
    w.call("billing/checkout", { who: other, body: { plan: "teacher" }, ...real });
  checkoutUrl = "https://checkout.stripe.com.evil.test/x";
  assert.equal((await attempt()).status, 503);
  checkoutUrl = "https://checkout.stripe.com/x";
  livemode = true;
  assert.equal((await attempt()).status, 503);
  const failed = await told("charge.refunded", { id: "ch_missing" });
  assert.deepEqual(failed.data, { ok: false, error: "temporarily-unavailable" });
});

test("no personal detail from an event reaches the database or the log", async () => {
  const w = await world();
  const logged = [];
  const original = { ...console };
  for (const m of ["log", "info", "warn", "error", "debug"]) console[m] = (...a) => logged.push(a);
  try {
    const { customer } = await subscribed(w);
    const object = {
      customer,
      customer_email: "person@example.test",
      customer_details: { name: "Synthetic Person", phone: "555-0100" },
      amount_paid: 987654,
    };
    await w.deliver(w.event("invoice.paid", object));
    w.provider.setBroken(true);
    await w.deliver(w.event("invoice.payment_failed", object));
  } finally {
    Object.assign(console, original);
  }
  assert.deepEqual(logged, []);
  const tables = w.sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  const dump = JSON.stringify(
    tables.map(({ name }) => w.sqlite.prepare(`SELECT * FROM ${name}`).all()),
  );
  for (const detail of ["person@example.test", "Synthetic Person", "555-0100", "987654"])
    assert.ok(!dump.includes(detail), detail);
});
