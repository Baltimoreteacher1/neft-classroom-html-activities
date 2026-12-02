#!/usr/bin/env node
/**
 * run-rekognition.mjs: send each UNIQUE raster in the inventory to Rekognition (us-east-2)
 * and cache the raw answers, one file per content hash, outside the repo.
 *
 *   DetectText              every image   (images of text, WCAG 1.4.5)
 *   DetectModerationLabels  every image   (child-safety check)
 *   DetectLabels            every image   (alt-text KEYWORD hints only; also surfaces people)
 *
 * Every call is priced through tools/aws-credits/spend-guard.mjs (workload W9). Resumable:
 * an image/API pair already in the cache is never billed twice. Aborts when the account's
 * remaining credits fall under the reserve. Sends only inventory entries with status "audit"
 * (privacy-excluded, possible-photo, too-small and unreadable images never leave the machine).
 *
 *   node tools/image-audit/run-rekognition.mjs --pilot            25 images, all 3 APIs
 *   node tools/image-audit/run-rekognition.mjs                    everything not yet cached
 *   flags: --limit N  --api text,moderation,labels  --dry-run  --concurrency 6
 */
import { execFile } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import {
  openGuard,
  readLedger,
  recordUsage,
  setCap,
  writeLedger,
} from "../aws-credits/spend-guard.mjs";
import { STATE_DIR } from "./inventory.mjs";

const run = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const WORKLOAD = "W9";
const PROFILE = "eduwonderlab";
const REGION = "us-east-2";
const RESERVE_USD = 15;
const SAFETY = 1.3;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 4096;

export const APIS = {
  text: { cli: "detect-text", price: "rekognition.detect-text", extra: [] },
  moderation: {
    cli: "detect-moderation-labels",
    price: "rekognition.detect-moderation-labels",
    extra: ["--min-confidence", "50"],
  },
  labels: {
    cli: "detect-labels",
    price: "rekognition.detect-labels",
    extra: ["--max-labels", "15", "--min-confidence", "75"],
  },
};

const FINDINGS = join(STATE_DIR, "findings");
const PREP = join(STATE_DIR, "prepared");

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : null;
};
const flag = (name) => process.argv.includes(`--${name}`);

export function readFinding(hash) {
  const p = join(FINDINGS, `${hash}.json`);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : {};
}
function writeFinding(hash, doc) {
  mkdirSync(FINDINGS, { recursive: true });
  const p = join(FINDINGS, `${hash}.json`);
  writeFileSync(`${p}.tmp`, JSON.stringify(doc));
  renameSync(`${p}.tmp`, p);
}

/** Rekognition takes JPEG/PNG up to 5 MB. Anything else (webp, gif, avif, oversized) becomes a PNG copy in the cache. */
async function prepare(rec) {
  const src = join(ROOT, rec.paths[0]);
  const direct =
    /\.(png|jpe?g)$/i.test(src) &&
    rec.bytes <= MAX_BYTES &&
    Math.max(rec.width, rec.height) <= MAX_SIDE;
  if (direct && ["png", "jpeg"].includes(rec.format)) return src;
  mkdirSync(PREP, { recursive: true });
  const base = join(PREP, rec.hash);
  for (const ext of ["jpg", "png"])
    if (existsSync(`${base}.${ext}`) && statSync(`${base}.${ext}`).size <= MAX_BYTES)
      return `${base}.${ext}`;
  // webp/gif/avif and oversized files become a JPEG copy (q90 keeps text legible). A PNG copy of
  // a painting runs 6 MB and made every call slow; JPEG is a tenth of that.
  for (const side of [3000, 2400, 1800]) {
    const jpg = await sharp(src, { animated: false })
      .flatten({ background: "#ffffff" })
      .resize(side, side, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();
    if (jpg.length <= MAX_BYTES) {
      writeFileSync(`${base}.jpg`, jpg);
      return `${base}.jpg`;
    }
  }
  throw new Error("could not fit image under 5 MB");
}

/**
 * The eduwonderlab profile is a credential_process that takes ~11 s per CLI call. Resolve it once,
 * hand the short-lived keys to child processes through their environment only (never argv, logs
 * or disk), and refresh before they expire.
 */
let cred = null;
let refreshing = null;
async function refreshCred() {
  const { stdout } = await run("aws", [
    "configure",
    "export-credentials",
    "--profile",
    PROFILE,
    "--format",
    "process",
  ]);
  const c = JSON.parse(stdout);
  cred = {
    exp: Date.parse(c.Expiration),
    env: {
      AWS_ACCESS_KEY_ID: c.AccessKeyId,
      AWS_SECRET_ACCESS_KEY: c.SecretAccessKey,
      AWS_SESSION_TOKEN: c.SessionToken,
    },
  };
}
async function childEnv() {
  if (!cred || cred.exp - Date.now() < 3 * 60 * 1000) {
    refreshing ||= refreshCred().finally(() => {
      refreshing = null;
    });
    await refreshing; // one refresh at a time; every worker waits on the same one
  }
  const { AWS_PROFILE: _p, ...rest } = process.env;
  return { ...rest, ...cred.env };
}

async function creditsRemaining() {
  const { stdout } = await run(
    "aws",
    ["freetier", "get-account-plan-state", "--region", "us-east-1", "--output", "json"],
    {
      env: await childEnv(),
    },
  );
  return Number(JSON.parse(stdout).accountPlanRemainingCredits.amount);
}

async function callApi(api, file) {
  const { cli, extra } = APIS[api];
  const { stdout } = await run(
    "aws",
    [
      "rekognition",
      cli,
      "--image-bytes",
      `fileb://${file}`,
      ...extra,
      "--region",
      REGION,
      "--cli-read-timeout",
      "40",
      "--output",
      "json",
    ],
    { maxBuffer: 32 * 1024 * 1024, env: await childEnv() },
  );
  return JSON.parse(stdout);
}

function shape(api, r) {
  if (api === "text")
    return (r.TextDetections || []).map((d) => ({
      t: d.DetectedText,
      c: Math.round(d.Confidence * 100) / 100,
      k: d.Type,
      id: d.Id,
      p: d.ParentId ?? null,
      y: d.Geometry?.BoundingBox ? Math.round(d.Geometry.BoundingBox.Top * 1000) / 1000 : null,
      x: d.Geometry?.BoundingBox ? Math.round(d.Geometry.BoundingBox.Left * 1000) / 1000 : null,
    }));
  if (api === "moderation")
    return (r.ModerationLabels || []).map((l) => ({
      n: l.Name,
      parent: l.ParentName || "",
      c: Math.round(l.Confidence * 100) / 100,
    }));
  return (r.Labels || []).map((l) => ({
    n: l.Name,
    c: Math.round(l.Confidence * 100) / 100,
    parents: (l.Parents || []).map((p) => p.Name),
  }));
}

/**
 * This workload keeps its OWN ledger. The shared ledger.json is rewritten by several concurrent
 * credits sessions (a race corrupted it once), and a lost update there means under-counted spend.
 * Billed calls are exactly the answers in the cache (a failed call is not billed), so the first
 * run seeds the actuals from it and the number can always be re-derived.
 */
export const LEDGER_PATH = join(STATE_DIR, "ledger.json");
function seedLedger() {
  if (existsSync(LEDGER_PATH)) return LEDGER_PATH;
  const l = setCap(readLedger(LEDGER_PATH), WORKLOAD, 20);
  const n = Object.fromEntries(Object.keys(APIS).map((a) => [a, 0]));
  for (const f of readdirSync(FINDINGS)) {
    const doc = JSON.parse(readFileSync(join(FINDINGS, f), "utf8"));
    for (const a of Object.keys(APIS)) if (doc[a]) n[a]++;
  }
  const g = openGuard(WORKLOAD, { ledgerPath: LEDGER_PATH });
  for (const [a, c] of Object.entries(n))
    if (c) recordUsage(l, WORKLOAD, APIS[a].price, c, g.cost(APIS[a].price, c));
  writeLedger(l, LEDGER_PATH);
  return LEDGER_PATH;
}

async function pool(items, n, worker) {
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) await worker(items[i++]);
    }),
  );
}

async function main() {
  const inv = JSON.parse(readFileSync(join(STATE_DIR, "inventory.json"), "utf8"));
  const apis = (arg("api") || "text,moderation,labels").split(",");
  for (const a of apis) if (!APIS[a]) throw new Error(`unknown api ${a}`);
  let recs = inv.images.filter((r) => r.status === "audit");
  if (flag("pilot")) {
    // spread across the repo order so the pilot sees art, icons, lesson images and alt="" cases
    const step = Math.max(1, Math.floor(recs.length / 25));
    recs = recs.filter((_, i) => i % step === 0).slice(0, 25);
  }
  if (arg("limit")) recs = recs.slice(0, Number(arg("limit")));
  const todo = [];
  for (const r of recs) {
    const f = readFinding(r.hash);
    for (const a of apis) if (!f[a]) todo.push({ r, api: a });
  }
  const guard = openGuard(WORKLOAD, { ledgerPath: seedLedger() });
  const perCall = guard.cost(APIS.text.price, 1);
  const estimate = todo.length * perCall * SAFETY;
  console.log(
    JSON.stringify({
      images: recs.length,
      calls: todo.length,
      estimateUsd: Math.round(estimate * 1000) / 1000,
      perCall,
      workloadRemaining: guard.remaining(),
    }),
  );
  if (flag("dry-run") || !todo.length) return;
  let credits = await creditsRemaining();
  if (credits < RESERVE_USD)
    throw new Error(`credits $${credits} under the $${RESERVE_USD} reserve; stopping`);
  console.log(`credits remaining before: $${credits}`);

  const conc = Number(arg("concurrency") || 6);
  let done = 0;
  let spent = 0;
  const errors = [];
  let stop = false;
  for (let start = 0; start < todo.length && !stop; start += 200) {
    const chunk = todo.slice(start, start + 200);
    guard.approve(chunk.length * perCall * SAFETY); // throws before any AWS call when over cap
    credits = await creditsRemaining();
    if (credits < RESERVE_USD)
      throw new Error(`credits $${credits} under the $${RESERVE_USD} reserve; stopping`);
    await pool(chunk, conc, async ({ r, api }) => {
      if (stop) return;
      try {
        const file = await prepare(r);
        const raw = await callApi(api, file);
        spent += guard.charge(APIS[api].price, 1);
        const f = readFinding(r.hash);
        f[api] = { at: new Date().toISOString(), items: shape(api, raw) };
        writeFinding(r.hash, f);
      } catch (e) {
        const msg = String(e.stderr || e.message)
          .split("\n")
          .filter(Boolean)
          .pop();
        errors.push({ hash: r.hash, api, msg });
        if (/ExpiredToken|credentials|AccessDenied|Throttl|ProvisionedThroughput/i.test(msg))
          stop = true;
        else {
          const f = readFinding(r.hash);
          (f.errors ||= []).push({ api, msg, at: new Date().toISOString() });
          writeFinding(r.hash, f);
        }
      }
      if (++done % 50 === 0)
        console.log(`${done}/${todo.length} calls, ledger +$${spent.toFixed(3)}`);
    });
  }
  writeFileSync(join(STATE_DIR, "run-errors.json"), JSON.stringify(errors, null, 2));
  console.log(
    JSON.stringify({
      done,
      ledgerSpentUsd: Math.round(spent * 1e4) / 1e4,
      errors: errors.length,
      stopped: stop,
    }),
  );
  if (errors.length) console.log(errors.slice(0, 5));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
