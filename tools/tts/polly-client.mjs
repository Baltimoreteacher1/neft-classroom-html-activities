/**
 * polly-client.mjs: Amazon Polly SynthesizeSpeech over HTTPS with SigV4, no SDK and no per-call process.
 *
 * WHY: the AWS CLI starts a Python process per call (0.5-1 s, far more on a busy machine), which made a
 * 35,000-clip render take days. One signed fetch per clip is milliseconds. Credentials come from
 * `aws configure export-credentials --profile eduwonderlab` (the same login the CLI uses), are held in
 * memory only, re-read shortly before they expire, and are never logged or written.
 */
import { execFile } from "node:child_process";
import { createHash, createHmac } from "node:crypto";
import { promisify } from "node:util";

const run = promisify(execFile);
const REGION = "us-east-2";
const HOST = `polly.${REGION}.amazonaws.com`;
const PROFILE = "eduwonderlab";

export class AuthExpiredError extends Error {
  fatal = true;
}

let cached = null;
/** Current credentials; refreshed through the CLI when under 2 minutes remain. */
async function credentials() {
  if (cached && Date.parse(cached.Expiration) - Date.now() > 120_000) return cached;
  try {
    const { stdout } = await run("aws", [
      "configure",
      "export-credentials",
      "--profile",
      PROFILE,
      "--format",
      "process",
    ]);
    cached = JSON.parse(stdout);
  } catch {
    throw new AuthExpiredError(
      "AWS credentials unavailable: ask Joel to run `aws login --profile default`",
    );
  }
  return cached;
}

const sha = (s) => createHash("sha256").update(s).digest("hex");
const hmac = (key, s) => createHmac("sha256", key).update(s).digest();

/** SigV4 headers for a POST to /v1/speech. Exported so a test can pin the signature against a known vector. */
export function sign({ body, creds, now = new Date(), region = REGION, host = HOST }) {
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = amzDate.slice(0, 8);
  const headers = {
    "content-type": "application/json",
    host,
    "x-amz-date": amzDate,
    ...(creds.SessionToken ? { "x-amz-security-token": creds.SessionToken } : {}),
  };
  const names = Object.keys(headers).sort();
  const canonical = [
    "POST",
    "/v1/speech",
    "",
    names.map((n) => `${n}:${headers[n]}\n`).join(""),
    names.join(";"),
    sha(body),
  ].join("\n");
  const scope = `${day}/${region}/polly/aws4_request`;
  const toSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha(canonical)}`;
  const key = hmac(
    hmac(hmac(hmac(`AWS4${creds.SecretAccessKey}`, day), region), "polly"),
    "aws4_request",
  );
  const signature = createHmac("sha256", key).update(toSign).digest("hex");
  return {
    ...headers,
    authorization: `AWS4-HMAC-SHA256 Credential=${creds.AccessKeyId}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`,
  };
}

/** The SynthesizeSpeech request body for a clip. Exported so a test can pin the voice, engine and language sent. */
export function speechRequest(clip, marks = false) {
  return {
    Engine: clip.engine,
    VoiceId: clip.voice,
    LanguageCode: clip.lang,
    TextType: "text",
    Text: clip.text,
    ...(marks
      ? { OutputFormat: "json", SpeechMarkTypes: ["word"] }
      : { OutputFormat: "mp3", SampleRate: "24000" }),
  };
}

/**
 * One SynthesizeSpeech call. Returns { bytes, chars } (MP3 bytes, or the speech-mark JSON lines as bytes)
 * where chars is what Polly billed. Throws AuthExpiredError (fatal) when the login is gone; retries throttling.
 */
export async function synthesize(clip, { marks = false } = {}) {
  const body = JSON.stringify(speechRequest(clip, marks));
  for (let attempt = 0; ; attempt++) {
    const creds = await credentials();
    const res = await fetch(`https://${HOST}/v1/speech`, {
      method: "POST",
      headers: sign({ body, creds }),
      body,
    });
    if (res.ok) {
      return {
        bytes: Buffer.from(await res.arrayBuffer()),
        chars: Number(res.headers.get("x-amzn-requestcharacters")) || clip.text.length,
      };
    }
    const text = await res.text();
    if (res.status === 403 && /expired|security token/i.test(text)) {
      cached = null;
      if (attempt < 2) continue;
      throw new AuthExpiredError(
        "AWS credentials expired: ask Joel to run `aws login --profile default`",
      );
    }
    // Polly reports throttling as HTTP 400 {"message":"Rate exceeded"} as well as 429.
    const throttled = res.status === 429 || /rate exceeded|throttl/i.test(text);
    if ((throttled || res.status >= 500) && attempt < 8) {
      await new Promise((r) =>
        setTimeout(r, 500 * 2 ** Math.min(attempt, 5) + Math.random() * 500),
      );
      continue;
    }
    throw new Error(`${clip.key}: Polly ${res.status} ${text.slice(0, 160)}`);
  }
}
