// B1: the capability and quota model. Pure: no database, no network.
import assert from "node:assert/strict";
import test from "node:test";
import {
  allowance,
  CAPABILITIES,
  monthOf,
  PLANS,
  QUOTAS,
  quotaFor,
  SIGNED_IN_BASE,
  SIGNED_OUT,
  subscriptionAccess,
} from "../../../functions/_lib/workspace/benefits.js";
import { DAY, START } from "./world.mjs";

const grant = (plan) => [{ source: "staff", plan }];

test("every quota belongs to a capability, and every plan states every quota", () => {
  for (const { capability } of Object.values(QUOTAS)) assert.ok(CAPABILITIES.includes(capability));
  for (const [id, plan] of Object.entries(PLANS)) {
    for (const quota of Object.keys(QUOTAS))
      assert.ok(Number.isSafeInteger(plan.quotas[quota]), `${id}.${quota}`);
    for (const c of plan.capabilities) assert.ok(CAPABILITIES.includes(c), `${id}: ${c}`);
  }
  for (const quota of Object.keys(QUOTAS))
    assert.ok(Number.isSafeInteger(SIGNED_IN_BASE.quotas[quota]));
  assert.deepEqual(SIGNED_OUT, { metered: false });
});

test("entitlements off: everything allowed and nothing metered, whatever was used", () => {
  for (const capability of CAPABILITIES)
    for (const used of [0, 1e9]) {
      const a = allowance({ enforced: false, capability, used });
      assert.equal(a.allowed, true);
      assert.equal(a.metered, false);
      assert.equal(a.limit, null);
    }
  for (const quota of Object.keys(QUOTAS)) assert.equal(quotaFor({ enforced: false }, quota), null);
  assert.deepEqual(
    allowance({
      enforced: false,
      capability: "narration",
      quota: "narration_chars",
      used: 9e9,
      amount: 5000,
    }),
    { allowed: true, metered: false, limit: null, used: 9e9, remaining: null },
  );
});

test("each plan's AI allowance, at and across the boundary", () => {
  const cases = [
    [[], SIGNED_IN_BASE.quotas.ai_drafts],
    [grant("teacher"), PLANS.teacher.quotas.ai_drafts],
    [grant("school"), PLANS.school.quotas.ai_drafts],
    [grant("platinum"), SIGNED_IN_BASE.quotas.ai_drafts],
  ];
  for (const [sources, limit] of cases) {
    const at = (used) =>
      allowance({ enforced: true, sources, capability: "ai_drafting", quota: "ai_drafts", used });
    assert.deepEqual(at(limit - 1), {
      allowed: true,
      metered: true,
      limit,
      used: limit - 1,
      remaining: 1,
    });
    assert.deepEqual(at(limit), {
      allowed: false,
      metered: true,
      reason: "quota",
      limit,
      used: limit,
      remaining: 0,
    });
    assert.equal(at(limit + 50).remaining, 0);
  }
});

test("narration: only plans that hold it, by characters, and an amount must fit whole", () => {
  const n = (sources, used, amount) =>
    allowance({
      enforced: true,
      sources,
      capability: "narration",
      quota: "narration_chars",
      used,
      amount,
    });
  assert.equal(n([], 0, 1).reason, "not-included");
  const limit = PLANS.teacher.quotas.narration_chars;
  assert.equal(n(grant("teacher"), limit - 100, 100).allowed, true);
  assert.equal(n(grant("teacher"), limit - 100, 101).allowed, false);
  assert.equal(n(grant("teacher"), limit - 100, 101).remaining, 100);
});

test("grants never add up: the largest allowance wins", () => {
  const both = [...grant("teacher"), { source: "org", plan: "school" }];
  assert.equal(
    quotaFor({ enforced: true, sources: both }, "ai_drafts"),
    PLANS.school.quotas.ai_drafts,
  );
});

test("capabilities without a quota: team library and bundles", () => {
  const can = (sources, capability) => allowance({ enforced: true, sources, capability }).allowed;
  assert.equal(can([], "bundle_exports"), false);
  assert.equal(can(grant("teacher"), "bundle_exports"), true);
  assert.equal(can(grant("teacher"), "team_library"), false);
  assert.equal(can(grant("school"), "team_library"), true);
  assert.equal(
    allowance({ enforced: true, sources: grant("school"), capability: "team_library" }).metered,
    false,
  );
});

test("every subscription state feeds the allowance only through subscriptionAccess", () => {
  const sub = (status, extra = {}) => ({
    status,
    plan_id: "teacher",
    period_start: START,
    period_end: START + 30 * DAY,
    cancel_at: null,
    ...extra,
  });
  const mid = START + 10 * DAY;
  const rows = [
    [sub("trialing"), true],
    [sub("active"), true],
    // Past due keeps access for seven days from the unpaid period's start; "mid" is day ten.
    [sub("past_due", { period_start: START + 5 * DAY }), true],
    [sub("past_due"), false],
    [sub("unpaid"), false],
    [sub("paused"), false],
    [sub("incomplete"), false],
    [sub("incomplete_expired"), false],
    [sub("canceled"), false],
    [sub("active", { cancel_at: START + 5 * DAY }), false],
    [sub("something_new"), false],
  ];
  for (const [row, paid] of rows) {
    const access = subscriptionAccess(row, mid);
    const sources = access.access ? [{ source: "subscription", plan: row.plan_id }] : [];
    const a = allowance({
      enforced: true,
      sources,
      capability: "narration",
      quota: "narration_chars",
      used: 0,
    });
    assert.equal(a.allowed, paid, row.status);
    const ai = allowance({
      enforced: true,
      sources,
      capability: "ai_drafting",
      quota: "ai_drafts",
      used: 0,
    });
    assert.equal(ai.limit, paid ? PLANS.teacher.quotas.ai_drafts : SIGNED_IN_BASE.quotas.ai_drafts);
  }
});

test("bad questions fail fast", () => {
  assert.throws(() => allowance({ enforced: true, capability: "flying" }));
  assert.throws(() => allowance({ enforced: true, capability: "narration", quota: "ai_drafts" }));
  assert.throws(() =>
    allowance({ enforced: true, capability: "ai_drafting", quota: "ai_drafts", used: -1 }),
  );
  assert.throws(() =>
    allowance({ enforced: true, capability: "ai_drafting", quota: "ai_drafts", amount: 0 }),
  );
  assert.throws(() => quotaFor({ enforced: true }, "nope"));
});

test("months roll over at UTC midnight on the first", () => {
  assert.equal(monthOf(Date.UTC(2026, 11, 31, 23, 59, 59, 999)), "2026-12");
  assert.equal(monthOf(Date.UTC(2027, 0, 1)), "2027-01");
});
