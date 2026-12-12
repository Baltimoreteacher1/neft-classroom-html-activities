import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { BedrockAccessError, BedrockTransientError, classifyAwsError } from "./bedrock/aws-cli.mjs";
import { MODELS, priceIds } from "./bedrock/models.mjs";
import {
  buildLines,
  parseOutputLine,
  recordIdFor,
  splitJobs,
  toModelInput,
} from "./bedrock/records.mjs";
import { CREDITS_FLOOR_USD, estimatePack, RunBlockedError, runPack } from "./bedrock/run.mjs";
import { createMockAws, lockedAws, testGuard, userTextOf } from "./packs/lib/mock-bedrock.mjs";
import { costFor, loadPrices, SpendError } from "./spend-guard.mjs";

const req = (i, extra = {}) => ({
  id: `item${i}`,
  system: "You are a checker.",
  user: `Question ${i}: what is ${i} + 1?`,
  maxTokens: 200,
  expectedOutputTokens: 80,
  ...extra,
});
const reqs = (n) => Array.from({ length: n }, (_, i) => req(i));
const reply = (text) => JSON.stringify({ answer: text });
const meta = { name: "unit-test-pack", workload: "W7" };
const tmp = () => mkdtempSync(join(tmpdir(), "bb-"));

test("anthropic record format", () => {
  const m = toModelInput("anthropic", req(1, { temperature: 0.5 }));
  assert.equal(m.anthropic_version, "bedrock-2023-05-31");
  assert.equal(m.max_tokens, 200);
  assert.equal(m.system, "You are a checker.");
  assert.deepEqual(m.messages, [
    { role: "user", content: [{ type: "text", text: "Question 1: what is 1 + 1?" }] },
  ]);
  assert.equal(m.temperature, 0.5);
});

test("nova record format", () => {
  const m = toModelInput("nova", req(1));
  assert.equal(m.schemaVersion, "messages-v1");
  assert.deepEqual(m.system, [{ text: "You are a checker." }]);
  assert.deepEqual(m.messages[0].content, [{ text: "Question 1: what is 1 + 1?" }]);
  assert.equal(m.inferenceConfig.maxTokens, 200);
});

test("image parts become base64 blocks in each family", () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452000001000000010008", "hex");
  const r = req(1, {
    user: [{ text: "look" }, { image: { path: "x.png", mediaType: "image/png" } }],
  });
  const a = toModelInput("anthropic", r, { readFile: () => png });
  assert.equal(a.messages[0].content[1].source.type, "base64");
  assert.equal(a.messages[0].content[1].source.media_type, "image/png");
  const n = toModelInput("nova", r, { readFile: () => png });
  assert.equal(n.messages[0].content[1].image.format, "png");
  assert.equal(n.messages[0].content[1].image.source.bytes, png.toString("base64"));
});

test("titan embeddings take text only", () => {
  assert.deepEqual(toModelInput("titan-embed", { ...req(1) }), {
    inputText: "Question 1: what is 1 + 1?",
  });
});

test("record ids are 11 alphanumeric characters and unique", () => {
  const ids = new Set(Array.from({ length: 5000 }, (_, i) => recordIdFor(i)));
  assert.equal(ids.size, 5000);
  for (const id of ids) assert.match(id, /^[A-Za-z0-9]{11}$/);
});

test("splitJobs honours max records and never leaves a job under the minimum", () => {
  const mk = (n) => Array.from({ length: n }, (_, i) => `{"n":${i}}`);
  const jobs = splitJobs(mk(250), { maxRecords: 150, minRecords: 100 });
  assert.deepEqual(
    jobs.map((j) => j.length),
    [150, 100],
  );
  const tail = splitJobs(mk(260), { maxRecords: 150, minRecords: 100 });
  assert.deepEqual(
    tail.map((j) => j.length),
    [150, 110],
    "no tiny tail",
  );
  const big = splitJobs(mk(100050), { maxRecords: 100000, minRecords: 100 });
  assert.deepEqual(
    big.map((j) => j.length),
    [99950, 100],
  );
  assert.ok(big.every((j) => j.length <= 100000 && j.length >= 100));
  assert.equal(
    big.reduce((s, j) => s + j.length, 0),
    100050,
  );
  assert.throws(() => splitJobs(mk(250), { maxRecords: 100, minRecords: 100 }), /cannot split/);
  assert.equal(
    splitJobs(mk(40), { maxRecords: 100, minRecords: 100 }).length,
    1,
    "a short pilot is one job",
  );
});

test("splitJobs splits by bytes", () => {
  const lines = Array.from({ length: 10 }, () => "x".repeat(1000));
  const jobs = splitJobs(lines, { maxRecords: 1000, maxBytes: 3500, minRecords: 1 });
  assert.ok(jobs.every((j) => j.length <= 3));
});

test("output lines parse for each family, errors included", () => {
  const a = parseOutputLine(
    "anthropic",
    JSON.stringify({
      recordId: "R1",
      modelOutput: {
        content: [{ type: "text", text: "hi" }],
        usage: { input_tokens: 5, output_tokens: 2 },
      },
    }),
  );
  assert.deepEqual([a.recordId, a.text, a.usage], ["R1", "hi", { input: 5, output: 2 }]);
  const n = parseOutputLine(
    "nova",
    JSON.stringify({
      recordId: "R2",
      modelOutput: {
        output: { message: { content: [{ text: "yo" }] } },
        usage: { inputTokens: 7, outputTokens: 3 },
      },
    }),
  );
  assert.deepEqual([n.text, n.usage], ["yo", { input: 7, output: 3 }]);
  const e = parseOutputLine(
    "anthropic",
    JSON.stringify({ recordId: "R3", error: { errorCode: 429, errorMessage: "throttled" } }),
  );
  assert.match(e.error, /429.*throttled/);
  assert.match(parseOutputLine("anthropic", "not json").error, /unparseable/);
});

test("AWS errors classify: authorization is fatal, throttling is transient", () => {
  assert.ok(
    classifyAwsError("Your account is not authorized ... create a support case") instanceof
      BedrockAccessError,
  );
  assert.ok(
    classifyAwsError("ExpiredToken: the security token expired") instanceof BedrockAccessError,
  );
  assert.ok(classifyAwsError("ThrottlingException: slow down") instanceof BedrockTransientError);
  const other = classifyAwsError("something else");
  assert.ok(!(other instanceof BedrockAccessError) && !(other instanceof BedrockTransientError));
});

test("every model key has verified batch prices with a source and date", () => {
  const prices = loadPrices();
  for (const key of Object.keys(MODELS)) {
    const pid = priceIds(key);
    for (const id of [pid.input, pid.output].filter(Boolean)) {
      const p = prices[id];
      assert.ok(p, `${id} missing`);
      assert.equal(p.status, "verified");
      assert.ok(p.source && p.date && p.usdPerUnit > 0, `${id} lacks source/date/price`);
    }
  }
  // Spot-check against the AWS Price List (us-east-2 regional batch, 2026-12-02).
  assert.equal(costFor(prices, "bedrock.haiku-4-5.batch.input", 1e6), 0.55);
  assert.equal(costFor(prices, "bedrock.sonnet-4-6.batch.output", 1e6), 8.25);
  assert.equal(costFor(prices, "bedrock.opus-5.batch.input", 1e6), 2.75);
});

test("dry-run estimate is blocked by an unverified price", () => {
  const { guard } = testGuard("W7", 50);
  const pending = {
    ...guard,
    cost: () => {
      throw new SpendError("price is not verified");
    },
  };
  assert.throws(() => estimatePack(reqs(3), "haiku-4-5", pending), SpendError);
});

test("estimate scales with tokens and adds the 1.3x margin", () => {
  const { guard } = testGuard("W7", 50);
  const e = estimatePack(reqs(1000), "sonnet-4-6", guard);
  assert.equal(e.records, 1000);
  assert.ok(e.inputTokens > 5000 && e.outputTokens === 80000);
  assert.ok(Math.abs(e.usdWithMargin / e.usd - 1.3) < 0.02);
});

async function run(over = {}) {
  const { guard, ledgerPath } = over.guardInfo ?? testGuard("W7", over.cap ?? 50);
  const aws = over.aws ?? createMockAws({ respond: (t) => reply(`ok:${t.length}`) });
  const runDir = over.runDir ?? tmp();
  let parsed = null;
  const out = await runPack({
    meta,
    requests: over.requests ?? reqs(120),
    modelKey: over.model ?? "haiku-4-5",
    aws,
    guard,
    runDir,
    sleep: async () => {},
    pollMs: 1,
    timeoutMs: over.timeoutMs,
    parseResults: async (a) => ((parsed = a), { ok: a.results.filter((r) => r.text).length }),
  });
  return { out, aws, guard, ledgerPath, runDir, parsed };
}

test("happy path: job runs, outputs map back to request ids, S3 is emptied, actuals are charged", async () => {
  const { out, aws, ledgerPath, parsed } = await run();
  assert.equal(out.summary.ok, 120);
  assert.equal(parsed.results.length, 120);
  assert.deepEqual(
    parsed.results.map((r) => r.id),
    parsed.requests.map((r) => r.id),
  );
  assert.match(parsed.results[3].text, /ok:/);
  assert.equal(aws.calls.createJob, 1);
  assert.equal(aws.store.size, 0, "every S3 object deleted after success");
  const ledger = JSON.parse(readFileSync(ledgerPath, "utf8"));
  const w = ledger.workloads.W7;
  assert.ok(w.estimateUsd > 0 && w.actualUsd > 0 && ledger.totalUsd === w.actualUsd);
  assert.equal(w.units["bedrock.haiku-4-5.batch.input"], 120 * 300);
  assert.equal(w.units["bedrock.haiku-4-5.batch.output"], 120 * 100);
});

test("a locked account fails once, loudly, without retry or leftovers or charges", async () => {
  const aws = lockedAws({ respond: () => "" });
  await assert.rejects(
    () => run({ aws }),
    (e) =>
      e instanceof RunBlockedError &&
      e.exitCode === 3 &&
      /not authorized/.test(e.message) &&
      /support case/.test(e.message),
  );
  assert.equal(aws.calls.createJob, 1, "no retry storm");
  assert.equal(aws.calls.getJob, 0);
  assert.equal(aws.store.size, 0, "uploaded input removed");
});

test("a failed job stops the run with exit 4", async () => {
  const aws = createMockAws({ respond: () => "x", jobStatus: "Failed" });
  await assert.rejects(
    () => run({ aws }),
    (e) => e.exitCode === 4 && /Failed/.test(e.message),
  );
  assert.equal(aws.store.size, 0);
});

test("spend cap of zero blocks before any upload", async () => {
  const aws = createMockAws({ respond: () => "x" });
  await assert.rejects(() => run({ aws, cap: 0 }), SpendError);
  assert.equal(aws.calls.upload, 0);
  assert.equal(aws.calls.createJob, 0);
});

test("remaining credits under the reserve block the run before AWS is touched", async () => {
  const aws = createMockAws({ respond: () => "x", credits: CREDITS_FLOOR_USD + 0.001 });
  await assert.rejects(
    () => run({ aws, requests: reqs(2000) }),
    (e) => e.exitCode === 2 && /reserve/.test(e.message),
  );
  assert.equal(aws.calls.upload, 0);
});

test("a killed run resumes without creating a second job", async () => {
  const aws = createMockAws({ respond: () => "ok", jobStatus: "InProgress" });
  const guardInfo = testGuard("W7", 50);
  const runDir = tmp();
  await assert.rejects(
    () => run({ aws, guardInfo, runDir, timeoutMs: -1 }),
    (e) => e.exitCode === 4 && /still running/.test(e.message),
  );
  assert.equal(aws.calls.createJob, 1);
  assert.ok(existsSync(join(runDir, "run.json")));
  aws.setStatus("Completed");
  const { out } = await run({ aws, guardInfo, runDir });
  assert.equal(out.summary.ok, 120);
  assert.equal(aws.calls.createJob, 1, "resumed the submitted job, did not resubmit");
});

test("batch input records carry no key material the pack did not put there", () => {
  const { lines } = buildLines("anthropic", reqs(3));
  assert.equal(lines.length, 3);
  for (const l of lines) assert.equal(JSON.parse(l).modelInput.messages[0].role, "user");
  assert.match(userTextOf(JSON.parse(lines[0]).modelInput), /Question 0/);
});

test("fewer than 100 records is refused before AWS is touched", async () => {
  const aws = createMockAws({ respond: () => "x" });
  await assert.rejects(
    () => run({ aws, requests: reqs(40) }),
    (e) => /at least 100/.test(e.message),
  );
  assert.equal(aws.calls.upload, 0);
});

test("CLI path: a locked account makes `main` throw exit code 3 after one create attempt, with the pack's real requests", async () => {
  const { main } = await import("./bedrock-batch.mjs");
  const aws = lockedAws({ respond: () => "" });
  const dir = tmp();
  await assert.rejects(
    () =>
      main(
        [
          "answer-key-blind-solve",
          "--limit",
          "150",
          "--out",
          join(dir, "out"),
          "--resume",
          join(dir, "run"),
        ],
        {
          aws,
          guardFor: (w) => testGuard(w, 60).guard,
          log: () => {},
          sleep: async () => {},
          pollMs: 1,
        },
      ),
    (e) => e instanceof RunBlockedError && e.exitCode === 3 && /support case/.test(e.message),
  );
  assert.equal(aws.calls.createJob, 1);
  assert.equal(aws.calls.upload, 1);
  assert.equal(aws.store.size, 0);
  assert.ok(!existsSync(join(dir, "out")), "no results are written when nothing ran");
});

test("CLI path: --dry-run prints the estimate and never touches AWS", async () => {
  const { main } = await import("./bedrock-batch.mjs");
  const lines = [];
  const code = await main(["caregiver-confusion-sim", "--dry-run"], {
    aws: new Proxy({}, { get: () => () => assert.fail("dry run must not call AWS") }),
    guardFor: (w) => testGuard(w, 60).guard,
    log: (l) => lines.push(l),
  });
  assert.equal(code, 0);
  const out = lines.join("\n");
  // The page count grows with every family homework page, so the record count is derived, not pinned.
  const pages = Number(out.match(/(\d+) pages, \d+ persona runs/)?.[1]);
  assert.ok(pages > 0, out);
  assert.match(out, new RegExp(`${pages * 2} records.*\\n.*estimate \\$\\d+\\.\\d\\d`));
});

test("an unverified price blocks the dry run with a spend error", async () => {
  const { main } = await import("./bedrock-batch.mjs");
  const { guard } = testGuard("W10", 60);
  const blocked = {
    ...guard,
    cost: () => {
      throw new SpendError("price is not verified");
    },
  };
  await assert.rejects(
    () =>
      main(["caregiver-confusion-sim", "--dry-run"], { guardFor: () => blocked, log: () => {} }),
    SpendError,
  );
});
