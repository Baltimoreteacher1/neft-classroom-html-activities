/**
 * Offline stand-ins for Bedrock and AWS, shared by every pack test. Nothing here touches the network.
 *
 * createMockAws({ respond }) behaves like createAwsAdapter(): upload() keeps the JSONL in memory,
 * createJob() "runs" it by calling respond(userText, record) for every record and storing Bedrock-shaped
 * output lines, download() writes them out. respond returns the model's reply text (or throws to make
 * a per-record error). `format` picks the Anthropic or Nova output shape.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { BedrockAccessError } from "../../bedrock/aws-cli.mjs";
import { openGuard, readLedger, setCap, writeLedger } from "../../spend-guard.mjs";

const DEFAULT_PRICES = join(dirname(new URL(import.meta.url).pathname), "../../prices.json");

/** The user-visible text of one batch record's modelInput, whichever family it is. */
export function userTextOf(modelInput) {
  const content = modelInput.messages[0].content;
  return content.map((c) => c.text ?? "").join("\n");
}

export function createMockAws({
  respond,
  credits = 199,
  failCreate = null,
  format = "anthropic",
  jobStatus = "Completed",
  tokensPerRecord = { input: 300, output: 100 },
} = {}) {
  const store = new Map();
  let status = jobStatus;
  const calls = {
    upload: 0,
    createJob: 0,
    getJob: 0,
    deletePrefix: 0,
    list: 0,
    download: 0,
    jobs: [],
  };
  let n = 0;
  return {
    calls,
    store,
    setStatus(v) {
      status = v;
    },
    async stackOutputs() {
      return { BucketOut: "mock-bucket", RoleArn: "arn:aws:iam::000000000000:role/mock" };
    },
    async credits() {
      return credits;
    },
    async upload(localPath, bucket, key) {
      calls.upload += 1;
      store.set(`${bucket}/${key}`, readFileSync(localPath, "utf8"));
    },
    async createJob({ inputUri, outputUri, modelId }) {
      calls.createJob += 1;
      if (failCreate) throw failCreate;
      const input = store.get(inputUri.replace("s3://", ""));
      const outKey = `${outputUri.replace("s3://", "")}${n}/in.jsonl.out`;
      const lines = input
        .split("\n")
        .filter(Boolean)
        .map((l) => {
          const rec = JSON.parse(l);
          let text;
          try {
            text = respond(userTextOf(rec.modelInput), rec);
          } catch (e) {
            return JSON.stringify({
              recordId: rec.recordId,
              modelInput: rec.modelInput,
              error: { errorCode: 400, errorMessage: e.message },
            });
          }
          const modelOutput =
            format === "nova"
              ? {
                  output: { message: { content: [{ text }] } },
                  usage: {
                    inputTokens: tokensPerRecord.input,
                    outputTokens: tokensPerRecord.output,
                  },
                }
              : {
                  content: [{ type: "text", text }],
                  usage: {
                    input_tokens: tokensPerRecord.input,
                    output_tokens: tokensPerRecord.output,
                  },
                };
          return JSON.stringify({
            recordId: rec.recordId,
            modelInput: rec.modelInput,
            modelOutput,
          });
        });
      store.set(outKey, `${lines.join("\n")}\n`);
      calls.jobs.push({ modelId, records: lines.length });
      n += 1;
      return `arn:aws:bedrock:us-east-2:000000000000:model-invocation-job/mock${n}`;
    },
    async getJob() {
      calls.getJob += 1;
      return { status, message: status === "Completed" ? "" : "mock failure" };
    },
    async list(bucket, prefix) {
      calls.list += 1;
      return [...store.keys()]
        .filter((k) => k.startsWith(`${bucket}/${prefix}`))
        .map((k) => k.slice(bucket.length + 1));
    },
    async download(bucket, key, localPath) {
      calls.download += 1;
      mkdirSync(dirname(localPath), { recursive: true });
      writeFileSync(localPath, store.get(`${bucket}/${key}`));
    },
    async deletePrefix(bucket, prefix) {
      calls.deletePrefix += 1;
      for (const k of [...store.keys()]) if (k.startsWith(`${bucket}/${prefix}`)) store.delete(k);
    },
  };
}

/** An aws mock whose Bedrock calls are refused the way the locked account refuses them. */
export const lockedAws = (opts = {}) =>
  createMockAws({
    ...opts,
    failCreate: new BedrockAccessError(
      "ValidationException: Your account is not authorized to invoke this API. Please create a support case.",
    ),
  });

/** A spend-guard handle on a throwaway ledger with a cap already set. */
export function testGuard(workload, capUsd, { dir = mkdtempSync(join(tmpdir(), "ledger-")) } = {}) {
  const ledgerPath = join(dir, "ledger.json");
  const l = readLedger(ledgerPath);
  setCap(l, workload, capUsd);
  writeLedger(l, ledgerPath);
  return {
    guard: openGuard(workload, { ledgerPath, pricesPath: DEFAULT_PRICES }),
    ledgerPath,
    dir,
  };
}
