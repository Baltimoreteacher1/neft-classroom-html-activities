#!/usr/bin/env node
/**
 * spend-guard.mjs: the one gate every AWS credits runner passes through.
 *
 * WHY: the AWS promotional credits are finite and do not authorize spending. Every
 * batch must prove, BEFORE it calls AWS, that it fits its workload's approved cap and the
 * overall hard cap, and must record what it was billed AFTER each call. A runner that
 * skips this module has no way to know it is about to overspend.
 *
 * State lives OUTSIDE the repo, in $AWS_CREDITS_STATE (default ~/neft-backups/aws-credits/),
 * so it is never committed and survives worktree cleanup. Holds no secrets.
 * A workload with no cap has cap 0, so nothing runs until Joel approves it at Gate A.
 *
 *   node tools/aws-credits/spend-guard.mjs status
 *   node tools/aws-credits/spend-guard.mjs set-cap W0 15      (only after Gate A approval)
 *   node tools/aws-credits/spend-guard.mjs reconcile 2026-11-27 [2026-12-31]
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

/** Joel's 2026-12-02 ceiling across every workload; the remaining credits must also stay above CREDIT_FLOOR_USD. */
export const HARD_CAP_USD = 180;
export const CREDIT_FLOOR_USD = 15;
export const RECONCILE_TOLERANCE = 0.1;
const HERE = dirname(fileURLToPath(import.meta.url));
export const STATE_DIR =
  process.env.AWS_CREDITS_STATE || join(homedir(), "neft-backups", "aws-credits");
export const DEFAULT_LEDGER = join(STATE_DIR, "ledger.json");
export const DEFAULT_PRICES = join(HERE, "prices.json");

export class SpendError extends Error {}

const round = (n) => Math.round(n * 1e6) / 1e6;

export function loadPrices(path = DEFAULT_PRICES) {
  const doc = JSON.parse(readFileSync(path, "utf8"));
  if (!doc?.prices || typeof doc.prices !== "object")
    throw new SpendError(`${path}: no prices map`);
  return doc.prices;
}

/** USD for `units` of a price entry. Refuses pending or malformed entries: a guess is not a price. */
export function costFor(prices, priceId, units, { requests = 1 } = {}) {
  const p = prices[priceId];
  if (!p) throw new SpendError(`unknown price id "${priceId}"`);
  if (p.status !== "verified" || typeof p.usdPerUnit !== "number" || !p.source || !p.date)
    throw new SpendError(
      `price "${priceId}" is not verified (status=${p.status}); fill it from live pricing first`,
    );
  if (!Number.isFinite(units) || units < 0)
    throw new SpendError(`bad unit count ${units} for ${priceId}`);
  const billable = p.minUnitsPerRequest ? Math.max(units, p.minUnitsPerRequest * requests) : units;
  return round(billable * p.usdPerUnit);
}

function emptyLedger() {
  return { hardCapUsd: HARD_CAP_USD, workloads: {}, totalUsd: 0, events: [] };
}

export function readLedger(path = DEFAULT_LEDGER) {
  if (!existsSync(path)) return emptyLedger();
  const l = JSON.parse(readFileSync(path, "utf8"));
  l.workloads ??= {};
  l.events ??= [];
  return l;
}

/** Atomic write: a crash mid-write must never leave a half ledger that reads as "nothing spent". */
export function writeLedger(ledger, path = DEFAULT_LEDGER) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(ledger, null, 2)}\n`);
  renameSync(tmp, path);
}

const workload = (ledger, id) =>
  (ledger.workloads[id] ??= { capUsd: 0, estimateUsd: 0, actualUsd: 0, units: {} });

export function setCap(ledger, id, capUsd) {
  if (!/^W\d+$/.test(id)) throw new SpendError(`workload id must look like W0, got "${id}"`);
  if (!(capUsd >= 0)) throw new SpendError(`cap must be a non-negative number`);
  const others = Object.entries(ledger.workloads)
    .filter(([k]) => k !== id)
    .reduce((s, [, w]) => s + (w.capUsd || 0), 0);
  if (others + capUsd > HARD_CAP_USD + 1e-9)
    throw new SpendError(
      `caps would total $${round(others + capUsd)}, over the $${HARD_CAP_USD} hard cap`,
    );
  workload(ledger, id).capUsd = capUsd;
  return ledger;
}

/**
 * The pre-batch check. Throws unless the batch fits both the workload cap and the hard cap.
 * Spent money counts against both, so a workload that overran cannot borrow from the next.
 */
export function approveBatch(ledger, id, estimateUsd) {
  const w = workload(ledger, id);
  if (!(estimateUsd >= 0)) throw new SpendError(`bad estimate ${estimateUsd}`);
  if (w.actualUsd + estimateUsd > w.capUsd + 1e-9)
    throw new SpendError(
      `${id}: $${round(w.actualUsd)} spent + $${round(estimateUsd)} batch exceeds the $${w.capUsd} cap`,
    );
  if (ledger.totalUsd + estimateUsd > HARD_CAP_USD + 1e-9)
    throw new SpendError(
      `total $${round(ledger.totalUsd)} + $${round(estimateUsd)} exceeds the $${HARD_CAP_USD} hard cap`,
    );
  w.estimateUsd = round(w.estimateUsd + estimateUsd);
  return true;
}

/** After each AWS call: record units billed and their cost. */
export function recordUsage(ledger, id, priceId, units, usd, at = new Date().toISOString()) {
  const w = workload(ledger, id);
  w.units[priceId] = (w.units[priceId] || 0) + units;
  w.actualUsd = round(w.actualUsd + usd);
  ledger.totalUsd = round(
    Object.values(ledger.workloads).reduce((s, x) => s + (x.actualUsd || 0), 0),
  );
  ledger.events.push({ at, workload: id, priceId, units, usd });
  return ledger;
}

/**
 * A runner's handle: guard.approve(estimate) before a batch, guard.charge(priceId, units)
 * after each call. Charging writes the ledger every time, so a killed run loses nothing.
 */
export function openGuard(id, { ledgerPath = DEFAULT_LEDGER, pricesPath = DEFAULT_PRICES } = {}) {
  const prices = loadPrices(pricesPath);
  return {
    prices,
    cost: (priceId, units, opts) => costFor(prices, priceId, units, opts),
    approve(estimateUsd) {
      const l = readLedger(ledgerPath);
      approveBatch(l, id, estimateUsd);
      writeLedger(l, ledgerPath);
    },
    charge(priceId, units, opts) {
      const usd = costFor(prices, priceId, units, opts);
      const l = readLedger(ledgerPath);
      recordUsage(l, id, priceId, units, usd);
      writeLedger(l, ledgerPath);
      return usd;
    },
    remaining() {
      const l = readLedger(ledgerPath);
      const w = workload(l, id);
      return round(Math.min(w.capUsd - w.actualUsd, HARD_CAP_USD - l.totalUsd));
    },
  };
}

/** accountPlanRemainingCredits in USD (the live balance; it lags real usage by up to a day). */
export async function creditsRemaining() {
  const run = promisify(execFile);
  const { stdout } = await run("aws", [
    "freetier",
    "get-account-plan-state",
    "--profile",
    "eduwonderlab",
    "--region",
    "us-east-1",
    "--output",
    "json",
  ]);
  const amount = Number(JSON.parse(stdout)?.accountPlanRemainingCredits?.amount);
  if (!Number.isFinite(amount)) throw new SpendError("could not read accountPlanRemainingCredits");
  return amount;
}

/** Abort unless the live balance minus this batch's estimate stays above the floor. */
export function assertCreditFloor(remainingUsd, estimateUsd, floor = CREDIT_FLOOR_USD) {
  if (remainingUsd - estimateUsd < floor)
    throw new SpendError(
      `credits $${round(remainingUsd)} minus batch $${round(estimateUsd)} would fall under the $${floor} reserve`,
    );
}

/** Compare Cost Explorer's gross cost (before credits) to the ledger. Over by >10% means stop. */
export function compareToLedger(ledgerUsd, ceGrossUsd) {
  const over = ledgerUsd > 0 ? (ceGrossUsd - ledgerUsd) / ledgerUsd : ceGrossUsd > 0 ? Infinity : 0;
  return {
    ledgerUsd,
    ceGrossUsd: round(ceGrossUsd),
    overBy: over,
    stop: over > RECONCILE_TOLERANCE,
  };
}

async function reconcile(start, end) {
  const run = promisify(execFile);
  const { stdout } = await run("aws", [
    "ce",
    "get-cost-and-usage",
    "--profile",
    "eduwonderlab",
    "--region",
    "us-east-1",
    "--time-period",
    `Start=${start},End=${end}`,
    "--granularity",
    "DAILY",
    "--metrics",
    "UnblendedCost",
    "--group-by",
    "Type=DIMENSION,Key=SERVICE",
    "Type=DIMENSION,Key=RECORD_TYPE",
    "--output",
    "json",
  ]);
  const rows = JSON.parse(stdout).ResultsByTime.flatMap((r) =>
    r.Groups.map((g) => ({
      day: r.TimePeriod.Start,
      service: g.Keys[0],
      type: g.Keys[1],
      usd: Number(g.Metrics.UnblendedCost.Amount),
    })),
  );
  const gross = rows.filter((r) => r.type === "Usage").reduce((s, r) => s + r.usd, 0);
  const credit = rows.filter((r) => r.type === "Credit").reduce((s, r) => s + r.usd, 0);
  const net = rows.reduce((s, r) => s + r.usd, 0);
  return { rows, gross, credit, net };
}

async function main([cmd, ...rest]) {
  const ledger = readLedger();
  if (cmd === "set-cap") {
    writeLedger(setCap(ledger, rest[0], Number(rest[1])));
    console.log(`${rest[0]} cap set to $${Number(rest[1])}`);
  } else if (cmd === "reconcile") {
    const today = new Date().toISOString().slice(0, 10);
    const r = await reconcile(rest[0], rest[1] || today);
    const cmp = compareToLedger(ledger.totalUsd, r.gross);
    console.log(
      JSON.stringify(
        {
          ...cmp,
          creditUsd: round(r.credit),
          netUsd: round(r.net),
          byService: r.rows.filter((x) => x.usd),
        },
        null,
        2,
      ),
    );
    console.log("Cost Explorer lags ~24h; a same-day gap is expected.");
    if (cmp.stop) process.exitCode = 2;
  } else {
    console.log(
      JSON.stringify(
        { hardCapUsd: HARD_CAP_USD, totalUsd: ledger.totalUsd, workloads: ledger.workloads },
        null,
        2,
      ),
    );
  }
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(`spend-guard: ${e.message}`);
    process.exit(1);
  });
}
