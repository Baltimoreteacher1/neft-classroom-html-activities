/**
 * The AWS side of the batch runner, through the `aws` CLI (the repo has no AWS SDK and the other
 * credits tools use the CLI too). Everything the runner needs from AWS is one method here, so tests
 * hand the runner a fake with the same shape and never reach the network.
 *
 * Error classes matter more than messages: an authorization or quota failure is FATAL (Bedrock
 * inference is locked on this account until a support case is resolved, and retrying a "not
 * authorized" answer only spams the API), a throttle is TRANSIENT and may be retried a few times.
 */
import { execFile } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
export const PROFILE = process.env.AWS_CREDITS_PROFILE || "eduwonderlab";
export const REGION = "us-east-2";
export const STACK = "ewl-credits-batch";
const COMMON = ["--profile", PROFILE];

export class BedrockAccessError extends Error {}
export class BedrockTransientError extends Error {}

const ACCESS =
  /not authorized|AccessDenied|support case|ServiceQuotaExceeded|explicit deny|UnauthorizedOperation|ExpiredToken|credentials/i;
const TRANSIENT =
  /Throttling|TooManyRequests|ServiceUnavailable|InternalServer|Timeout|timed out|Connection (reset|closed)|RequestLimitExceeded/i;

/** Classify an AWS CLI failure's text. */
export function classifyAwsError(text) {
  const t = String(text || "");
  if (ACCESS.test(t)) return new BedrockAccessError(t.trim().slice(0, 600));
  if (TRANSIENT.test(t)) return new BedrockTransientError(t.trim().slice(0, 600));
  return new Error(t.trim().slice(0, 600));
}

async function aws(args, { region = REGION } = {}) {
  try {
    const { stdout } = await run("aws", [...args, ...COMMON, "--region", region], {
      maxBuffer: 256 * 1024 * 1024,
    });
    return stdout;
  } catch (e) {
    throw classifyAwsError(`${e.stderr || ""}\n${e.message || ""}`);
  }
}

/** The real adapter. `stackOutputs()` is read once: bucket name and batch role ARN from the stack. */
export function createAwsAdapter() {
  let outputs = null;
  const j = async (args, opts) =>
    JSON.parse((await aws([...args, "--output", "json"], opts)) || "{}");
  return {
    async stackOutputs() {
      if (outputs) return outputs;
      const r = await j([
        "cloudformation",
        "describe-stacks",
        "--stack-name",
        STACK,
        "--query",
        "Stacks[0].Outputs",
      ]);
      outputs = Object.fromEntries(r.map((o) => [o.OutputKey, o.OutputValue]));
      if (!outputs.BucketOut || !outputs.RoleArn)
        throw new Error(`stack ${STACK} lacks BucketOut/RoleArn outputs`);
      return outputs;
    },
    async credits() {
      const r = await j(["freetier", "get-account-plan-state"], { region: "us-east-1" });
      return Number(r.accountPlanRemainingCredits?.amount);
    },
    async upload(localPath, bucket, key) {
      await aws(["s3", "cp", localPath, `s3://${bucket}/${key}`, "--only-show-errors"]);
    },
    async download(bucket, key, localPath) {
      mkdirSync(dirname(localPath), { recursive: true });
      await aws(["s3", "cp", `s3://${bucket}/${key}`, localPath, "--only-show-errors"]);
    },
    async list(bucket, prefix) {
      const r = await j(["s3api", "list-objects-v2", "--bucket", bucket, "--prefix", prefix]);
      return (r.Contents || []).map((o) => o.Key);
    },
    async deletePrefix(bucket, prefix) {
      await aws(["s3", "rm", `s3://${bucket}/${prefix}`, "--recursive", "--only-show-errors"]);
    },
    async createJob({ jobName, modelId, roleArn, inputUri, outputUri }) {
      const r = await j([
        "bedrock",
        "create-model-invocation-job",
        "--job-name",
        jobName,
        "--model-id",
        modelId,
        "--role-arn",
        roleArn,
        "--input-data-config",
        JSON.stringify({ s3InputDataConfig: { s3Uri: inputUri } }),
        "--output-data-config",
        JSON.stringify({ s3OutputDataConfig: { s3Uri: outputUri } }),
      ]);
      return r.jobArn;
    },
    async getJob(jobArn) {
      const r = await j(["bedrock", "get-model-invocation-job", "--job-identifier", jobArn]);
      return { status: r.status, message: r.message || "" };
    },
  };
}
