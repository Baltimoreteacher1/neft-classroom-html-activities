/**
 * The Bedrock models the packs may use. One place for the model id, the record format, and
 * the prices.json ids that spend-guard bills against. A pack names a model key, never a raw id.
 *
 * Model ids were read from `aws bedrock list-inference-profiles --region us-east-2` on 2026-12-02.
 * The Claude and Nova 2 models are inference-profile-only, so the `us.` profile is used (it matches
 * the regional batch price in prices.json, which is the conservative one). Override per run with
 * `--model-id`. Batch limits are AWS defaults; check the Bedrock quotas page if a job is rejected.
 */

export const MIN_RECORDS_PER_JOB = 100; // Bedrock rejects batch jobs smaller than this
export const MAX_RECORDS_PER_JOB = 100000; // the brief's ceiling; models may set a lower one
export const MAX_BYTES_PER_FILE = 400 * 1024 * 1024; // AWS allows 1 GB; stay well under

export const MODELS = Object.freeze({
  "haiku-4-5": {
    label: "Claude Haiku 4.5",
    format: "anthropic",
    modelId: "us.anthropic.claude-haiku-4-5-20251001-v1:0",
    vision: true,
    maxRecords: 50000,
  },
  "sonnet-4-6": {
    label: "Claude Sonnet 4.6",
    format: "anthropic",
    modelId: "us.anthropic.claude-sonnet-4-6",
    vision: true,
    maxRecords: 50000,
  },
  "opus-5": {
    label: "Claude Opus 5",
    format: "anthropic",
    modelId: "us.anthropic.claude-opus-5",
    vision: true,
    maxRecords: 50000,
  },
  "nova-2-lite": {
    label: "Amazon Nova 2 Lite",
    format: "nova",
    modelId: "us.amazon.nova-2-lite-v1:0",
    vision: true,
    maxRecords: 50000,
  },
  "titan-embed-v2": {
    label: "Amazon Titan Text Embeddings V2",
    format: "titan-embed",
    modelId: "amazon.titan-embed-text-v2:0",
    vision: false,
    maxRecords: 50000,
    noOutputTokens: true,
  },
});

export function modelFor(key) {
  const m = MODELS[key];
  if (!m) throw new Error(`unknown model "${key}"; known: ${Object.keys(MODELS).join(", ")}`);
  return { key, ...m };
}

/** prices.json ids for a model key. Embeddings have no output price. */
export const priceIds = (key) => ({
  input: `bedrock.${key}.batch.input`,
  output: MODELS[key]?.noOutputTokens ? null : `bedrock.${key}.batch.output`,
});
