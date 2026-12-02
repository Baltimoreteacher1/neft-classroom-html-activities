/**
 * runPack: the one orchestration every Bedrock batch pack goes through.
 *
 *   estimate -> price check -> credits floor -> build JSONL -> per job: spend-guard approve,
 *   upload, create job, poll, download, charge actuals -> delete S3 objects -> parse -> write.
 *
 * Failure rules (the account's Bedrock inference is locked until a support case resolves):
 *  - an authorization/quota/credential error is FATAL: no retry, S3 inputs deleted, exit 3.
 *  - a throttle is retried at most 3 times with backoff; polling tolerates 5 transient errors in a row.
 *  - a failed/stopped/expired job is FATAL for the run (its spend is still reconciled from the ledger).
 * State is written to <runDir>/run.json after every step, so a killed run resumes without resubmitting.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SpendError } from "../spend-guard.mjs";
import { BedrockAccessError, BedrockTransientError } from "./aws-cli.mjs";
import { MIN_RECORDS_PER_JOB, modelFor, priceIds } from "./models.mjs";
import { buildLines, estimateRequestTokens, parseOutputLine, splitJobs } from "./records.mjs";

export const MARGIN = 1.3; // cost data lags up to a day: approve at 130% of the estimate
export const CREDITS_FLOOR_USD = 15; // never let the remaining plan credits fall below this
const TERMINAL_OK = new Set(["Completed", "PartiallyCompleted"]);
const TERMINAL_BAD = new Set(["Failed", "Stopped", "Expired"]);

export class RunBlockedError extends Error {
  constructor(message, code) {
    super(message);
    this.exitCode = code;
  }
}

/** Token and USD estimate for a list of neutral requests. Throws SpendError on an unverified price. */
export function estimatePack(requests, modelKey, guard, { readFile, margin = MARGIN } = {}) {
  const m = modelFor(modelKey);
  const pid = priceIds(modelKey);
  let input = 0;
  let output = 0;
  for (const r of requests) {
    const t = estimateRequestTokens(r, { readFile });
    input += t.input;
    output += t.output;
  }
  const inputUsd = guard.cost(pid.input, input);
  const outputUsd = pid.output ? guard.cost(pid.output, output) : 0;
  const usd = inputUsd + outputUsd;
  return {
    model: modelKey,
    modelLabel: m.label,
    records: requests.length,
    jobs: Math.max(1, Math.ceil(requests.length / m.maxRecords)),
    inputTokens: input,
    outputTokens: pid.output ? output : 0,
    usd: round(usd),
    usdWithMargin: round(usd * margin),
  };
}

const round = (n) => Math.round(n * 100) / 100;
const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withTransientRetry(fn, sleep, attempts = 3) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (!(e instanceof BedrockTransientError) || i >= attempts) throw e;
      await sleep(2000 * 2 ** (i - 1));
    }
  }
}

function saveState(runDir, state) {
  writeFileSync(join(runDir, "run.json"), `${JSON.stringify(state, null, 2)}\n`);
}

async function pollJob(aws, jobArn, { pollMs, timeoutMs, sleep, log }) {
  const start = Date.now();
  let transient = 0;
  for (;;) {
    try {
      const j = await aws.getJob(jobArn);
      transient = 0;
      if (TERMINAL_OK.has(j.status) || TERMINAL_BAD.has(j.status)) return j;
      log(`  job ${j.status}`);
    } catch (e) {
      if (!(e instanceof BedrockTransientError) || ++transient > 5) throw e;
    }
    if (Date.now() - start > timeoutMs)
      throw new RunBlockedError(
        `job ${jobArn} still running after ${Math.round(timeoutMs / 3.6e6)}h; resume later with --resume`,
        4,
      );
    await sleep(pollMs);
  }
}

/**
 * @param {object} p
 * @param {{name:string, workload:string}} p.meta  pack identity and spend-guard workload id
 * @param {Array} p.requests  neutral requests from the pack's buildRequests()
 * @param {string} p.modelKey
 * @param {string} [p.modelId]  overrides the registry id
 * @param {object} p.aws  adapter (createAwsAdapter() or a test fake)
 * @param {object} p.guard  spend-guard handle from openGuard(workload)
 * @param {string} p.runDir  scratch dir outside the repo for JSONL inputs/outputs and run.json
 * @param {(a:{results:Array, requests:Array, runInfo:object}) => Promise<object>} p.parseResults
 */
export async function runPack(p) {
  const { meta, requests, modelKey, aws, guard, runDir, parseResults } = p;
  const log = p.log || (() => {});
  const sleep = p.sleep || defaultSleep;
  const m = modelFor(modelKey);
  const modelId = p.modelId || m.modelId;
  const pollMs = p.pollMs ?? 60000;
  const timeoutMs = p.timeoutMs ?? 24 * 3.6e6;
  if (!requests.length) throw new RunBlockedError(`${meta.name}: no requests to run`, 1);

  if (requests.length < MIN_RECORDS_PER_JOB)
    throw new RunBlockedError(
      `${meta.name}: ${requests.length} records; Bedrock batch needs at least ${MIN_RECORDS_PER_JOB} per job (use --limit ${MIN_RECORDS_PER_JOB} or more for a pilot)`,
      1,
    );
  const est = estimatePack(requests, modelKey, guard, { readFile: p.readFile });
  mkdirSync(join(runDir, "in"), { recursive: true });
  mkdirSync(join(runDir, "out"), { recursive: true });

  // Per-job split first (needs the lines); resume reuses the saved plan.
  const { lines, idMap } = buildLines(m.format, requests, { readFile: p.readFile });
  const jobLines = splitJobs(lines, { maxRecords: m.maxRecords });
  const statePath = join(runDir, "run.json");
  const runId =
    p.runId || `${meta.name}-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}`;
  const state = existsSync(statePath)
    ? JSON.parse(readFileSync(statePath, "utf8"))
    : { runId, pack: meta.name, model: modelKey, modelId, idMap, jobs: [] };
  if (state.jobs.length && state.jobs.length !== jobLines.length)
    throw new RunBlockedError(
      `${statePath} was made for ${state.jobs.length} jobs, this build has ${jobLines.length}; start a new run`,
      1,
    );

  // Credits floor, before any money moves.
  const credits = await aws.credits();
  if (!Number.isFinite(credits))
    throw new RunBlockedError("could not read remaining credits; refusing to spend", 2);
  if (credits - est.usdWithMargin < CREDITS_FLOOR_USD)
    throw new RunBlockedError(
      `remaining credits $${round(credits)} minus the $${est.usdWithMargin} batch would drop under the $${CREDITS_FLOOR_USD} reserve`,
      2,
    );

  const { BucketOut: bucket, RoleArn: roleArn } = await aws.stackOutputs();
  const prefix = `runs/${state.runId}`;
  const pid = priceIds(modelKey);
  let cursor = 0;
  try {
    for (let n = 0; n < jobLines.length; n++) {
      const slice = requests.slice(cursor, cursor + jobLines[n].length);
      cursor += jobLines[n].length;
      const job = (state.jobs[n] ??= { n, records: jobLines[n].length, state: "pending" });
      const outFile = join(runDir, "out", `${String(n).padStart(2, "0")}.jsonl`);
      if (job.state === "done" && existsSync(outFile)) continue;

      const jobEst = estimatePack(slice, modelKey, guard, { readFile: p.readFile });
      log(
        `job ${n + 1}/${jobLines.length}: ${job.records} records, est $${jobEst.usd} (approve $${jobEst.usdWithMargin})`,
      );
      if (job.state === "pending") {
        guard.approve(jobEst.usdWithMargin); // before: fits the workload cap and the hard cap
        const inFile = join(runDir, "in", `${String(n).padStart(2, "0")}.jsonl`);
        writeFileSync(inFile, `${jobLines[n].join("\n")}\n`);
        const key = `${prefix}/in/${String(n).padStart(2, "0")}.jsonl`;
        await withTransientRetry(() => aws.upload(inFile, bucket, key), sleep);
        job.jobArn = await withTransientRetry(
          () =>
            aws.createJob({
              jobName: `${state.runId}-${String(n).padStart(2, "0")}`
                .replace(/[^A-Za-z0-9-]/g, "-")
                .slice(0, 63),
              modelId,
              roleArn,
              inputUri: `s3://${bucket}/${key}`,
              outputUri: `s3://${bucket}/${prefix}/out/${String(n).padStart(2, "0")}/`,
            }),
          sleep,
        );
        job.state = "submitted";
        saveState(runDir, state);
      }
      const done = await pollJob(aws, job.jobArn, { pollMs, timeoutMs, sleep, log });
      if (!TERMINAL_OK.has(done.status)) {
        job.state = "failed";
        throw new RunBlockedError(`job ${job.jobArn} ended ${done.status}: ${done.message}`, 4);
      }

      const keys = (await aws.list(bucket, `${prefix}/out/${String(n).padStart(2, "0")}/`)).filter(
        (k) => k.endsWith(".jsonl.out"),
      );
      if (!keys.length) throw new RunBlockedError(`job ${job.jobArn} wrote no output files`, 4);
      let text = "";
      for (const k of keys) {
        const tmp = `${outFile}.part`;
        await aws.download(bucket, k, tmp);
        text += readFileSync(tmp, "utf8");
      }
      writeFileSync(outFile, text);
      // after: charge the tokens the output says were billed, then retire the S3 objects.
      let inTok = 0;
      let outTok = 0;
      for (const line of text.split("\n").filter(Boolean)) {
        const r = parseOutputLine(m.format, line);
        inTok += r.usage?.input || 0;
        outTok += r.usage?.output || 0;
      }
      guard.charge(pid.input, inTok);
      if (pid.output) guard.charge(pid.output, outTok);
      job.state = "done";
      job.tokens = { input: inTok, output: outTok };
      saveState(runDir, state);
      if (!p.keepS3) await aws.deletePrefix(bucket, `${prefix}/`).catch(() => {});

      const left = await aws.credits();
      if (Number.isFinite(left) && left < CREDITS_FLOOR_USD)
        throw new RunBlockedError(
          `remaining credits $${round(left)} fell under the $${CREDITS_FLOOR_USD} reserve; stopping`,
          2,
        );
    }
  } catch (e) {
    // Never leave inputs behind on a failure, EXCEPT while a submitted job may still be reading them
    // (a poll timeout or a lost connection): deleting a running job's input would break it.
    const stillRunning = state.jobs.some((j) => j.state === "submitted");
    if (!p.keepS3 && !stillRunning) await aws.deletePrefix(bucket, `${prefix}/`).catch(() => {});
    saveState(runDir, state);
    if (e instanceof BedrockAccessError)
      throw new RunBlockedError(
        `Bedrock refused the request (not authorized / quota 0): ${e.message}\nNo retry was attempted and S3 inputs were deleted. Run again once the AWS support case is resolved.`,
        3,
      );
    throw e;
  }

  // Parse every local output file, map recordIds back to the pack's request ids.
  const byId = new Map();
  for (let n = 0; n < jobLines.length; n++) {
    const outFile = join(runDir, "out", `${String(n).padStart(2, "0")}.jsonl`);
    for (const line of readFileSync(outFile, "utf8").split("\n").filter(Boolean)) {
      const r = parseOutputLine(m.format, line);
      const id = state.idMap[r.recordId];
      if (id) byId.set(id, { id, ...r });
    }
  }
  const results = requests.map((r) => byId.get(r.id) || { id: r.id, error: "no output record" });
  const summary = await parseResults({
    results,
    requests,
    runInfo: { runId: state.runId, model: modelKey, estimate: est },
  });
  return { estimate: est, state, summary };
}

export { SpendError };
