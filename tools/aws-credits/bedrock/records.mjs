/**
 * Batch record formats, job splitting and output parsing for Bedrock batch inference.
 *
 * A pack hands the runner provider-neutral requests:
 *   { id, system?, user: string | [{ text } | { image: { path, mediaType } }],
 *     maxTokens, temperature?, expectedOutputTokens?, meta? }
 * and this module turns them into the JSONL record each model family expects:
 *   anthropic    { recordId, modelInput: { anthropic_version: "bedrock-2023-05-31", max_tokens, system, messages } }
 *   nova         { recordId, modelInput: { schemaVersion: "messages-v1", system, messages, inferenceConfig } }
 *   titan-embed  { recordId, modelInput: { inputText } }
 * recordId is 11 alphanumeric characters (Bedrock's own generated shape); the runner keeps the
 * map from recordId back to the pack's request id.
 */
import { closeSync, openSync, readFileSync, readSync } from "node:fs";
import { MAX_BYTES_PER_FILE, MAX_RECORDS_PER_JOB, MIN_RECORDS_PER_JOB } from "./models.mjs";

export const recordIdFor = (n) => `R${n.toString(36).padStart(10, "0")}`;

const parts = (user) => (typeof user === "string" ? [{ text: user }] : user);
const IMAGE_FORMAT = { "image/png": "png", "image/jpeg": "jpeg", "image/webp": "webp" };

function imageBytes(img, readFile) {
  return (readFile || readFileSync)(img.path);
}

export function toModelInput(format, req, { readFile } = {}) {
  const p = parts(req.user);
  if (format === "titan-embed") {
    if (typeof req.user !== "string") throw new Error("titan-embed takes text only");
    return { inputText: req.user };
  }
  if (format === "anthropic") {
    const content = p.map((x) =>
      x.image
        ? {
            type: "image",
            source: {
              type: "base64",
              media_type: x.image.mediaType,
              data: imageBytes(x.image, readFile).toString("base64"),
            },
          }
        : { type: "text", text: x.text },
    );
    const out = {
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: req.maxTokens,
      messages: [{ role: "user", content }],
    };
    if (req.system) out.system = req.system;
    if (req.temperature !== undefined) out.temperature = req.temperature;
    return out;
  }
  if (format === "nova") {
    const content = p.map((x) =>
      x.image
        ? {
            image: {
              format: IMAGE_FORMAT[x.image.mediaType] || "png",
              source: { bytes: imageBytes(x.image, readFile).toString("base64") },
            },
          }
        : { text: x.text },
    );
    const out = {
      schemaVersion: "messages-v1",
      messages: [{ role: "user", content }],
      inferenceConfig: { maxTokens: req.maxTokens },
    };
    if (req.system) out.system = [{ text: req.system }];
    if (req.temperature !== undefined) out.inferenceConfig.temperature = req.temperature;
    return out;
  }
  throw new Error(`unknown record format "${format}"`);
}

/** Build the JSONL lines (and the recordId map) for a list of requests. */
export function buildLines(format, requests, opts = {}) {
  const idMap = {};
  const lines = requests.map((req, i) => {
    const recordId = recordIdFor(i + (opts.offset || 0));
    idMap[recordId] = req.id;
    return JSON.stringify({ recordId, modelInput: toModelInput(format, req, opts) });
  });
  return { lines, idMap };
}

/**
 * Split lines into jobs of at most maxRecords records and maxBytes bytes. A last job smaller than
 * Bedrock's minimum borrows records from the one before it, so a 100,050-record pack never
 * produces an unsubmittable 50-record tail.
 */
export function splitJobs(
  lines,
  {
    maxRecords = MAX_RECORDS_PER_JOB,
    maxBytes = MAX_BYTES_PER_FILE,
    minRecords = MIN_RECORDS_PER_JOB,
  } = {},
) {
  const jobs = [];
  let cur = [];
  let bytes = 0;
  for (const line of lines) {
    const b = Buffer.byteLength(line) + 1;
    if (cur.length && (cur.length >= maxRecords || bytes + b > maxBytes)) {
      jobs.push(cur);
      cur = [];
      bytes = 0;
    }
    cur.push(line);
    bytes += b;
  }
  if (cur.length) jobs.push(cur);
  // A tail under Bedrock's minimum borrows records from the job before it.
  const last = jobs.length - 1;
  if (last > 0 && jobs[last].length < minRecords) {
    const need = minRecords - jobs[last].length;
    if (jobs[last - 1].length - need >= minRecords)
      jobs[last] = jobs[last - 1].splice(jobs[last - 1].length - need).concat(jobs[last]);
  }
  const small = jobs.find((j) => j.length < minRecords);
  if (small && lines.length >= minRecords)
    throw new Error(
      `cannot split ${lines.length} records into jobs of at least ${minRecords} within the size limits`,
    );
  return jobs;
}

/** Rough token count: 3.5 characters per token (over-counts English, so estimates stay conservative). */
export const textTokens = (s) => Math.ceil(String(s || "").length / 3.5);

/** PNG width/height from the header; null for other formats. */
export function pngSize(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47)
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  return null;
}

/** Claude reads an image as about w*h/750 tokens, capped near 1,600 after its own downscale. */
export function imageTokens(buf) {
  const s = pngSize(buf);
  return s ? Math.min(1600, Math.ceil((s.w * s.h) / 750)) : 1600;
}

/** Header-only read: a dry run over thousands of screenshots must not load them all. */
function headerBytes(path) {
  const fd = openSync(path, "r");
  try {
    const b = Buffer.alloc(32);
    readSync(fd, b, 0, 32, 0);
    return b;
  } finally {
    closeSync(fd);
  }
}

export function estimateRequestTokens(req, { readFile } = {}) {
  let input = textTokens(req.system);
  for (const x of parts(req.user)) {
    input += x.image
      ? (x.image.tokens ??
        imageTokens(readFile ? readFile(x.image.path) : headerBytes(x.image.path)))
      : textTokens(x.text);
  }
  const output = req.expectedOutputTokens ?? Math.ceil(req.maxTokens * 0.6);
  return { input, output };
}

/** One output JSONL line -> { recordId, text, usage, error }. Never throws on a bad line. */
export function parseOutputLine(format, line) {
  let rec;
  try {
    rec = JSON.parse(line);
  } catch {
    return { recordId: null, error: "unparseable output line" };
  }
  const recordId = rec.recordId ?? null;
  if (rec.error) {
    const e = rec.error;
    return {
      recordId,
      error: typeof e === "string" ? e : `${e.errorCode || "error"}: ${e.errorMessage || ""}`,
    };
  }
  const o = rec.modelOutput;
  if (!o) return { recordId, error: "no modelOutput" };
  if (format === "anthropic") {
    const text = (o.content || [])
      .filter((c) => c.type === "text")
      .map((c) => c.text)
      .join("");
    return {
      recordId,
      text,
      usage: { input: o.usage?.input_tokens ?? 0, output: o.usage?.output_tokens ?? 0 },
    };
  }
  if (format === "nova") {
    const text = (o.output?.message?.content || []).map((c) => c.text || "").join("");
    return {
      recordId,
      text,
      usage: { input: o.usage?.inputTokens ?? 0, output: o.usage?.outputTokens ?? 0 },
    };
  }
  if (format === "titan-embed")
    return {
      recordId,
      embedding: o.embedding,
      usage: { input: o.inputTextTokenCount ?? 0, output: 0 },
    };
  return { recordId, error: `unknown format ${format}` };
}
