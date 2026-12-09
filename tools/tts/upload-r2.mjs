#!/usr/bin/env node
/**
 * upload-r2.mjs: put the rendered clips into the R2 bucket eduwonderlab-downloads under audio/.
 *
 * Additive only: every key is a content hash of voice + text (or a dialogue's lines and voices), so a key
 * can only ever hold one thing, and nothing here deletes or lists-and-replaces. It refuses any key that is
 * not audio/<32 hex>.(mp3|marks.json|dialogue.json), and a file with no matching manifest entry. Public
 * curriculum audio only (the manifest's own privacy exclusion applies upstream).
 *
 * Uses `wrangler r2 bulk put` (one process, concurrent uploads) in chunks, so a failure loses one chunk;
 * uploaded keys are recorded in $AWS_CREDITS_STATE/tts-uploaded.txt and skipped on a re-run.
 *
 *   node tools/tts/upload-r2.mjs --dry-run
 *   node tools/tts/upload-r2.mjs [--limit N] [--chunk 300] [--concurrency 3]   (paced for the API's rate limit)
 */
import { execFile } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { STATE_DIR } from "../aws-credits/spend-guard.mjs";

const run = promisify(execFile);
const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const BUCKET = "eduwonderlab-downloads";
const CACHE = join(STATE_DIR, "tts");
const DONE = join(STATE_DIR, "tts-uploaded.txt");
const KEY = /^audio\/[0-9a-f]{32}\.(mp3|marks\.json|dialogue\.json)$/;
const CACHE_CONTROL = "public, max-age=31536000, immutable";
const TYPES = {
  mp3: "audio/mpeg",
  "marks.json": "application/json; charset=utf-8",
  "dialogue.json": "application/json; charset=utf-8",
};
const arg = (n, d) => {
  const i = process.argv.indexOf(n);
  return i < 0 ? d : process.argv[i + 1];
};

/** [{ key, file, type }] for everything the manifest says should exist and the cache has. */
export function uploadList(manifest, cache = CACHE, have = existsSync) {
  const names = [];
  for (const c of manifest.clips) {
    names.push(`${c.key}.mp3`);
    if (c.marks) names.push(`${c.key}.marks.json`);
  }
  for (const d of manifest.dialogues || []) names.push(`${d.key}.dialogue.json`);
  const out = [];
  for (const name of names) {
    const file = join(cache, name);
    if (!have(file)) continue;
    const key = `audio/${name}`;
    if (!KEY.test(key)) throw new Error(`refusing key ${key}`);
    out.push({ key, file, type: TYPES[name.slice(33)] });
  }
  return out;
}

async function putChunk(entries, type, concurrency) {
  const list = join(STATE_DIR, `tts-upload-${process.pid}.json`);
  writeFileSync(list, JSON.stringify(entries.map(({ key, file }) => ({ key, file }))));
  await run(
    "npx",
    [
      "wrangler",
      "r2",
      "bulk",
      "put",
      BUCKET,
      "--remote",
      "--filename",
      list,
      "--content-type",
      type,
      "--cache-control",
      CACHE_CONTROL,
      "--concurrency",
      String(concurrency),
    ],
    { cwd: ROOT, maxBuffer: 64e6, timeout: 30 * 60 * 1000 },
  );
}

async function main() {
  // The site manifest plus the WIDA Practice Tests manifest (tools/tts/wida-tts-manifest.mjs).
  const manifest = { clips: [], dialogues: [] };
  for (const rel of ["tools/tts/tts-manifest.json", "tools/tts/wida-tts-manifest.json"]) {
    const path = join(ROOT, rel);
    if (!existsSync(path)) continue;
    const m = JSON.parse(readFileSync(path, "utf8"));
    manifest.clips.push(...(m.clips || []));
    manifest.dialogues.push(...(m.dialogues || []));
  }
  const done = new Set(
    existsSync(DONE) ? readFileSync(DONE, "utf8").split("\n").filter(Boolean) : [],
  );
  let todo = uploadList(manifest).filter((e) => !done.has(e.key));
  if (arg("--limit")) todo = todo.slice(0, Number(arg("--limit")));
  const bytes = todo.reduce((s, e) => s + readFileSync(e.file).length, 0);
  console.log(
    `${todo.length} objects to upload (${(bytes / 1e6).toFixed(1)} MB); ${done.size} already uploaded`,
  );
  if (process.argv.includes("--dry-run")) return;
  const size = Number(arg("--chunk", 300));
  const conc = Number(arg("--concurrency", 3));
  for (const type of Object.values(TYPES).filter((t, i, a) => a.indexOf(t) === i)) {
    const group = todo.filter((e) => e.type === type);
    for (let i = 0; i < group.length; i += size) {
      const chunk = group.slice(i, i + size);
      // The Cloudflare API allows about 1,200 requests per 5 minutes per account (shared with every other
      // wrangler job), and each object is one request: pace to ~3.3/s and wait out a 429 instead of failing.
      const started = Date.now();
      for (let attempt = 0; ; attempt++) {
        try {
          await putChunk(chunk, type, conc);
          break;
        } catch (e) {
          if (!/429|Too Many Requests/.test(String(e.stderr || e.message)) || attempt >= 30)
            throw e;
          console.log(`429 from the Cloudflare API: waiting 90 s (attempt ${attempt + 1})`);
          await new Promise((r) => setTimeout(r, 90_000));
        }
      }
      const pace = (chunk.length / 3.3) * 1000 - (Date.now() - started);
      if (pace > 0) await new Promise((r) => setTimeout(r, pace));
      appendFileSync(DONE, `${chunk.map((e) => e.key).join("\n")}\n`);
      console.log(`uploaded ${i + chunk.length}/${group.length} of ${type}`);
    }
  }
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url))
  main().catch((e) => {
    console.error(`upload-r2: ${String(e.stderr || e.message).slice(-1500)}`);
    process.exit(1);
  });
