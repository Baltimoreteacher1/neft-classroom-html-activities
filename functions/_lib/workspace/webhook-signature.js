// Stripe's webhook signing scheme: header `t=<seconds>,v1=<hex>[,v1=<hex>...]`, where each v1 is HMAC-SHA256 of
// `<t>.<raw body>` under the endpoint secret. Other entries (v0, debug metadata) are unsigned and ignored.
import { equalBytes, hmac } from "./core.js";

export const TOLERANCE_SECONDS = 300;
const MAX_HEADER = 4096;
const MAX_SIGNATURES = 10;

const fromHex = (hex) => Uint8Array.from(hex.match(/../g), (pair) => Number.parseInt(pair, 16));

async function digest(secret, timestamp, bytes) {
  const prefix = new TextEncoder().encode(`${timestamp}.`);
  const signed = new Uint8Array(prefix.length + bytes.length);
  signed.set(prefix);
  signed.set(bytes, prefix.length);
  return hmac(secret, signed);
}

/** True when one v1 entry matches and the timestamp is within the tolerance on either side of now. */
export async function verifySignature({ header, bytes, secret, now }) {
  if (typeof header !== "string" || header.length > MAX_HEADER) return false;
  const entries = header.split(",").map((part) => {
    const at = part.indexOf("=");
    return [part.slice(0, at).trim(), part.slice(at + 1).trim()];
  });
  const times = entries.filter(([k]) => k === "t").map(([, v]) => v);
  const candidates = entries
    .filter(([k, v]) => k === "v1" && /^[0-9a-f]{64}$/.test(v))
    .map(([, v]) => fromHex(v));
  if (times.length !== 1 || !/^\d{1,12}$/.test(times[0])) return false;
  if (!candidates.length || candidates.length > MAX_SIGNATURES) return false;
  const expected = await digest(secret, times[0], bytes);
  // Every candidate is compared, so the time taken does not say which one matched.
  let matched = false;
  for (const candidate of candidates) matched = equalBytes(candidate, expected) || matched;
  return matched && Math.abs(Math.floor(now / 1000) - Number(times[0])) <= TOLERANCE_SECONDS;
}
