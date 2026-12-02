#!/usr/bin/env node
/**
 * bedrock-batch.mjs: runs one AI-assist pack through Bedrock batch inference.
 *
 *   node tools/aws-credits/bedrock-batch.mjs list
 *   node tools/aws-credits/bedrock-batch.mjs plan [--limit N]        dry-run every pack, total vs the $180 plan
 *   node tools/aws-credits/bedrock-batch.mjs <pack> --dry-run        records, tokens and USD, no AWS call
 *   node tools/aws-credits/bedrock-batch.mjs <pack> [--limit N]      run it (needs Bedrock access + a spend cap)
 *     --model KEY          override the pack's model (haiku-4-5 | sonnet-4-6 | opus-5 | nova-2-lite)
 *     --model-id ID        override the Bedrock model / inference profile id
 *     --out DIR            where parsed results go (default reports/aws-bedrock/<pack>/)
 *     --resume RUNDIR      continue a run whose process was killed (does not resubmit finished jobs)
 *     --poll-seconds N     job poll interval (default 60)
 *     --keep-s3            leave S3 objects in place (default: deleted after success or failure)
 *     --opt key=value      pack option (repeatable), e.g. --opt samples=1
 *
 * Packs live in tools/aws-credits/packs/<name>/ (build-input.mjs, parse-results.mjs, README.md).
 * Everything a pack reads is public curriculum text or public site assets; the runner adds no data.
 * Exit codes: 0 ok, 1 error, 2 blocked by spend/price/credits, 3 Bedrock not authorized, 4 job failed.
 * Spend: every job passes spend-guard before and after; set a cap first with
 *   node tools/aws-credits/spend-guard.mjs set-cap <workload> <usd>
 */
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createAwsAdapter } from "./bedrock/aws-cli.mjs";
import { MODELS } from "./bedrock/models.mjs";
import { estimatePack, RunBlockedError, runPack } from "./bedrock/run.mjs";
import { HARD_CAP_USD, openGuard, readLedger, SpendError, STATE_DIR } from "./spend-guard.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(HERE, "../..");
export const PACKS_DIR = join(HERE, "packs");

export const listPacks = () =>
  readdirSync(PACKS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(PACKS_DIR, d.name, "build-input.mjs")))
    .map((d) => d.name)
    .sort();

export async function loadPack(name, packsDir = PACKS_DIR) {
  if (!/^[a-z0-9-]+$/.test(name) || !existsSync(join(packsDir, name, "build-input.mjs")))
    throw new RunBlockedError(`unknown pack "${name}"; known: ${listPacks().join(", ")}`, 1);
  const b = await import(pathToFileURL(join(packsDir, name, "build-input.mjs")).href);
  const r = await import(pathToFileURL(join(packsDir, name, "parse-results.mjs")).href);
  return {
    meta: b.PACK,
    buildRequests: b.buildRequests,
    buildStage2: b.buildStage2,
    parseResults: r.parseResults,
  };
}

export function parseArgs(argv) {
  const a = { _: [], opt: {} };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (!t.startsWith("--")) a._.push(t);
    else if (["--dry-run", "--keep-s3"].includes(t))
      a[t.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = true;
    else {
      const v = argv[++i];
      if (v === undefined) throw new RunBlockedError(`${t} needs a value`, 1);
      if (t === "--opt") {
        const [k, ...rest] = v.split("=");
        a.opt[k] = rest.join("=");
      } else a[t.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = v;
    }
  }
  return a;
}

const fmt = (n) => n.toLocaleString("en-US");

/**
 * Estimate a pack end to end. A pack with a second stage (exports buildStage2, e.g. a blind
 * back-translation followed by a judge that reads it) is estimated with stage 2 built from
 * placeholder stage-1 results (results: null), so the dry run covers the whole one-command cost.
 */
export async function estimateAll(pack, requests, modelKey, guard, ctx) {
  const e1 = estimatePack(requests, modelKey, guard);
  if (!pack.buildStage2) return { ...e1, stages: [e1] };
  const s2 = await pack.buildStage2({ ...ctx, requests, results: null });
  const e2 = estimatePack(s2.requests, s2.model || modelKey, guard);
  const sum = (k) => e1[k] + e2[k];
  return {
    stages: [e1, e2],
    model: `${e1.model}+${e2.model}`,
    modelLabel: `${e1.modelLabel} then ${e2.modelLabel}`,
    records: sum("records"),
    jobs: sum("jobs"),
    inputTokens: sum("inputTokens"),
    outputTokens: sum("outputTokens"),
    usd: Math.round((e1.usd + e2.usd) * 100) / 100,
    usdWithMargin: Math.round((e1.usdWithMargin + e2.usdWithMargin) * 100) / 100,
  };
}

function printEstimate(name, e, log) {
  log(
    `${name}: ${fmt(e.records)} records, ${e.jobs} job(s), ~${fmt(e.inputTokens)} input + ~${fmt(e.outputTokens)} output tokens on ${e.modelLabel}\n` +
      `  estimate $${e.usd.toFixed(2)} (approved at $${e.usdWithMargin.toFixed(2)} with the 1.3x lag margin)` +
      (e.stages?.length > 1
        ? e.stages
            .map(
              (s, i) =>
                `\n    stage ${i + 1}: ${fmt(s.records)} records on ${s.modelLabel}, $${s.usd.toFixed(2)}`,
            )
            .join("")
        : ""),
  );
}

export async function main(argv, deps = {}) {
  const log = deps.log || console.log;
  const args = parseArgs(argv);
  const [cmd] = args._;
  const packsDir = deps.packsDir || PACKS_DIR;
  const guardFor = deps.guardFor || ((workload) => openGuard(workload));
  if (!cmd || cmd === "list") {
    for (const p of listPacks()) {
      const { meta } = await loadPack(p, packsDir);
      log(`${p.padEnd(28)} ${meta.workload.padEnd(4)} ${meta.model.padEnd(11)} ${meta.summary}`);
    }
    return 0;
  }
  const limit = args.limit ? Number(args.limit) : undefined;
  if (cmd === "plan") {
    let total = 0;
    for (const p of listPacks()) {
      const pack = await loadPack(p, packsDir);
      const requests = await pack.buildRequests({
        root: ROOT,
        limit,
        options: args.opt,
        dryRun: true,
        log: () => {},
      });
      const e = await estimateAll(pack, requests, pack.meta.model, guardFor(pack.meta.workload), {
        root: ROOT,
        limit,
        options: args.opt,
        dryRun: true,
      });
      printEstimate(p, e, log);
      total += e.usdWithMargin;
    }
    log(
      `TOTAL approved-at estimate $${total.toFixed(2)} of the $${HARD_CAP_USD} plan (ledger already holds $${readLedger().totalUsd}).`,
    );
    return 0;
  }

  const pack = await loadPack(cmd, packsDir);
  const modelKey = args.model || pack.meta.model;
  if (!MODELS[modelKey]) throw new RunBlockedError(`unknown model "${modelKey}"`, 1);
  const requests = await pack.buildRequests({
    root: ROOT,
    limit,
    options: args.opt,
    dryRun: Boolean(args.dryRun),
    log,
  });
  const guard = guardFor(pack.meta.workload);
  if (args.dryRun) {
    printEstimate(
      cmd,
      await estimateAll(pack, requests, modelKey, guard, {
        root: ROOT,
        limit,
        options: args.opt,
        dryRun: true,
      }),
      log,
    );
    return 0;
  }
  const outDir = resolve(args.out || join(ROOT, "reports", "aws-bedrock", cmd));
  const runDir = resolve(args.resume || join(STATE_DIR, "runs", `${cmd}-${Date.now()}`));
  const aws = deps.aws || createAwsAdapter();
  const common = {
    aws,
    guard,
    log,
    sleep: deps.sleep,
    pollMs: args.pollSeconds ? Number(args.pollSeconds) * 1000 : deps.pollMs,
    keepS3: Boolean(args.keepS3),
  };
  const ctx = { root: ROOT, limit, options: args.opt, log };
  let out;
  if (!pack.buildStage2) {
    out = await runPack({
      ...common,
      meta: pack.meta,
      requests,
      modelKey,
      modelId: args.modelId,
      runDir,
      parseResults: (a) => pack.parseResults({ ...a, outDir, options: args.opt }),
    });
  } else {
    // Two stages: stage 2 is built from stage 1's outputs. Each has its own run dir, so --resume works per stage.
    let stage1;
    await runPack({
      ...common,
      meta: pack.meta,
      requests,
      modelKey,
      modelId: args.modelId,
      runDir: join(runDir, "stage1"),
      parseResults: async (a) => {
        stage1 = { requests: a.requests, results: a.results };
        return { stage1Records: a.results.length };
      },
    });
    const s2 = await pack.buildStage2({ ...ctx, requests, results: stage1.results });
    out = await runPack({
      ...common,
      meta: { ...pack.meta, name: `${pack.meta.name}-s2` },
      requests: s2.requests,
      modelKey: s2.model || modelKey,
      runDir: join(runDir, "stage2"),
      parseResults: (a) => pack.parseResults({ ...a, outDir, options: args.opt, stage1 }),
    });
  }
  log(`done: ${JSON.stringify(out.summary)}`);
  return 0;
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (e) => {
      console.error(`bedrock-batch: ${e.message}`);
      process.exit(e instanceof RunBlockedError ? e.exitCode : e instanceof SpendError ? 2 : 1);
    },
  );
}
