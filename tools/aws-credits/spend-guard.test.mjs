import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  approveBatch,
  assertCreditFloor,
  compareToLedger,
  costFor,
  HARD_CAP_USD,
  openGuard,
  readLedger,
  recordUsage,
  SpendError,
  setCap,
} from "./spend-guard.mjs";

const prices = {
  "polly.neural": {
    unit: "character",
    usdPerUnit: 0.000016,
    status: "verified",
    source: "x",
    date: "2026-11-27",
  },
  "comprehend.pii": {
    unit: "u",
    usdPerUnit: 0.0001,
    minUnitsPerRequest: 3,
    status: "verified",
    source: "x",
    date: "d",
  },
  pending: { unit: "page", usdPerUnit: 0.015, status: "pending", source: "x", date: "d" },
};

test("costFor prices verified entries and applies per-request minimums", () => {
  assert.equal(costFor(prices, "polly.neural", 1_000_000), 16);
  assert.equal(costFor(prices, "comprehend.pii", 1, { requests: 2 }), 0.0006);
});

test("costFor refuses pending, unknown and negative inputs", () => {
  assert.throws(() => costFor(prices, "pending", 10), SpendError);
  assert.throws(() => costFor(prices, "nope", 10), SpendError);
  assert.throws(() => costFor(prices, "polly.neural", -1), SpendError);
});

test("an unapproved workload has cap 0 and cannot spend", () => {
  const l = readLedger("/nonexistent/ledger.json");
  assert.throws(() => approveBatch(l, "W0", 0.01), /exceeds the \$0 cap/);
});

test("caps cannot sum past the hard cap", () => {
  const l = readLedger("/nonexistent/ledger.json");
  setCap(l, "W0", 60);
  assert.throws(() => setCap(l, "W6", HARD_CAP_USD - 59), /hard cap/);
  setCap(l, "W6", HARD_CAP_USD - 60);
});

test("spent money counts against the workload cap", () => {
  const l = readLedger("/nonexistent/ledger.json");
  setCap(l, "W0", 10);
  recordUsage(l, "W0", "polly.neural", 500_000, 8);
  assert.equal(l.totalUsd, 8);
  assert.throws(() => approveBatch(l, "W0", 2.5), SpendError);
  assert.ok(approveBatch(l, "W0", 2));
});

test("openGuard persists every charge", () => {
  const dir = mkdtempSync(join(tmpdir(), "spend-guard-"));
  const pricesPath = join(dir, "prices.json");
  writeFileSync(pricesPath, JSON.stringify({ prices }));
  const ledgerPath = join(dir, "ledger.json");
  const l = readLedger(ledgerPath);
  setCap(l, "W0", 1);
  writeFileSync(ledgerPath, JSON.stringify(l));
  const g = openGuard("W0", { ledgerPath, pricesPath });
  g.approve(0.5);
  assert.equal(g.charge("polly.neural", 10_000), 0.16);
  assert.equal(readLedger(ledgerPath).workloads.W0.units["polly.neural"], 10_000);
  assert.equal(g.remaining(), 0.84);
});

test("reconcile flags a Cost Explorer total more than 10% over the ledger", () => {
  assert.equal(compareToLedger(10, 10.9).stop, false);
  assert.equal(compareToLedger(10, 11.5).stop, true);
  assert.equal(compareToLedger(0, 0.01).stop, true);
});

test("the credit floor refuses a batch that would leave under $15", () => {
  assertCreditFloor(199.64, 100);
  assert.throws(() => assertCreditFloor(110, 100), /reserve/);
  assert.throws(() => assertCreditFloor(14.9, 0), /reserve/);
});
