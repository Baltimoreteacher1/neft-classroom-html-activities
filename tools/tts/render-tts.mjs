#!/usr/bin/env node
/**
 * render-tts.mjs: render tts-manifest clips with Amazon Polly (W0), optionally with word
 * speech marks (W2). Spends AWS credits, so every batch passes spend-guard first.
 *
 * Resumable and idempotent: a clip whose validated MP3 is already in the cache is skipped, so a
 * killed run is re-run with the same command. Calls Polly through polly-client.mjs (signed HTTPS in
 * us-east-2; credentials come from `aws login`, held in memory only).
 * Text is sent as plain text (TextType text), so no wording can change and nothing needs escaping.
 *
 *   node tools/tts/render-tts.mjs --dry-run                   clips and cost still to render
 *   node tools/tts/render-tts.mjs --pilot 20                   20 clips spread across the manifests
 *   node tools/tts/render-tts.mjs                              everything not yet rendered
 *   --manifest <path> (repeatable; default: this repo's + the studio's)  --marks  --concurrency N
 *   --workload W0|W2   --budget-chars N  (abort before exceeding)
 *   --lang es|en  --source <path part>  --long (only clips that get speech marks)
 *
 * Output: $AWS_CREDITS_STATE/tts/<key>.mp3 (+ <key>.marks.json), and tts-spend-log.json there.
 */
import { execFile } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { byteToCharIndexer, TTS_MAX_CHARS, voiceNamed } from "../../assets/tts/tts-key.js";
import {
  assertCreditFloor,
  creditsRemaining,
  openGuard,
  STATE_DIR,
} from "../aws-credits/spend-guard.mjs";
import { synthesize } from "./polly-client.mjs";

const run = promisify(execFile);
const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
export const CACHE = join(STATE_DIR, "tts");
/** This repo's manifest, plus the Language Studio's (neft-language-studio, tts-manifest.json) via $STUDIO_TTS_MANIFEST. */
export const DEFAULT_MANIFESTS = [
  join(ROOT, "tools/tts/tts-manifest.json"),
  ...(process.env.STUDIO_TTS_MANIFEST ? [process.env.STUDIO_TTS_MANIFEST] : []),
];

const arg = (name, d) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? d : process.argv[i + 1];
};
const flag = (name) => process.argv.includes(name);

/** Clips from every manifest, deduped by key (the studio and the classroom share many words). */
export function loadClips(paths) {
  const byKey = new Map();
  for (const p of paths) {
    if (!existsSync(p)) throw new Error(`manifest not found: ${p}`);
    for (const c of JSON.parse(readFileSync(p, "utf8")).clips) {
      if (!c.key || !c.text || c.text.length > TTS_MAX_CHARS)
        throw new Error(`bad clip ${c.key} in ${p}`);
      if (!byKey.has(c.key)) byKey.set(c.key, { ...c, ...voiceNamed(c.lang, c.voice) });
    }
  }
  return [...byKey.values()];
}

/** Every Nth clip, so a pilot samples both sites, both languages and short and long text. */
export function pilotSample(clips, n) {
  if (n >= clips.length) return clips;
  const step = clips.length / n;
  return Array.from({ length: n }, (_, i) => clips[Math.floor(i * step)]);
}

/** Speech at ~15 chars/second; a clip far outside 0.25x-4x of that did not read the text. */
export function plausibleDuration(seconds, chars) {
  const expected = Math.max(0.4, chars / 15);
  return seconds >= Math.min(0.25, expected * 0.25) && seconds <= expected * 4 + 1.5;
}

export function marksWithin(marks, durationMs) {
  return (
    marks.length > 0 &&
    marks.every((m) => Number.isFinite(m.time) && m.time >= 0 && m.time <= durationMs + 50)
  );
}

/**
 * Polly's start/end are UTF-8 byte offsets into the request text. The player highlights by string index,
 * so convert once here; a mark that does not land on a character boundary fails the clip.
 */
export function marksToCharOffsets(marks, text) {
  const at = byteToCharIndexer(text);
  return marks
    .filter((m) => m.type === "word")
    .map((m) => {
      const start = at(m.start);
      const end = at(m.end);
      if (start < 0 || end < start)
        throw new Error(
          `speech mark ${m.value} at bytes ${m.start}-${m.end} is not on a character`,
        );
      return { time: m.time, type: "word", start, end };
    });
}

/**
 * Ledger writes are batched: spend-guard rewrites the whole ledger (and its growing event list) on every
 * charge, which at 35,000 clips costs more than the synthesis. The per-clip tts-spend-log.json stays the
 * durable record; the ledger is flushed every 40 clips, every 5 s, and on exit or a signal.
 */
function chargeBatcher(guard) {
  const pending = new Map();
  let count = 0;
  let last = Date.now();
  const flush = () => {
    for (const [engine, units] of pending) guard.charge(`polly.${engine}`, units);
    pending.clear();
    count = 0;
    last = Date.now();
  };
  return {
    add(engine, units) {
      pending.set(engine, (pending.get(engine) || 0) + units);
      if (++count >= 40 || Date.now() - last > 5000) flush();
    },
    flush,
  };
}

/** Synthesize one clip to a file; returns the characters Polly billed. */
async function polly(clip, outFile, marks) {
  const { bytes, chars } = await synthesize(clip, { marks });
  writeFileSync(outFile, bytes);
  return { RequestCharacters: chars };
}

/**
 * Length of a constant-bitrate MP3 from its first frame header (Polly's MP3 is CBR), read in-process:
 * spawning ffprobe for each of 35,000 clips was the slowest step on a busy machine. Falls back to
 * ffprobe for anything that is not a plain CBR file; validate-clips.mjs re-checks every file with ffprobe.
 */
export function mp3Seconds(buf) {
  let off = 0;
  if (buf.length > 10 && buf.toString("latin1", 0, 3) === "ID3")
    off = 10 + ((buf[6] << 21) | (buf[7] << 14) | (buf[8] << 7) | buf[9]);
  const b1 = buf[off + 1];
  const b2 = buf[off + 2];
  if (buf[off] !== 0xff || (b1 & 0xe0) !== 0xe0 || ((b1 >> 1) & 3) !== 1) return null;
  const mpeg1 = ((b1 >> 3) & 3) === 3;
  const table = mpeg1
    ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
    : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  const kbps = table[b2 >> 4];
  return kbps ? ((buf.length - off) * 8) / (kbps * 1000) : null;
}

async function probeSeconds(file) {
  const buf = readFileSync(file);
  const quick = mp3Seconds(buf);
  if (quick) return quick;
  const { stdout } = await run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]);
  return Number(stdout.trim());
}

/** Render, decode-check and duration-check one clip; returns characters billed. */
async function renderOne(clip, { marks, charges, log }) {
  const mp3 = join(CACHE, `${clip.key}.mp3`);
  const marksFile = join(CACHE, `${clip.key}.marks.json`);
  let billed = 0;
  if (!existsSync(mp3)) {
    const tmp = `${mp3}.part`;
    const res = await polly(clip, tmp, false);
    billed += Number(res.RequestCharacters) || clip.text.length;
    charges.add(clip.engine, Number(res.RequestCharacters) || clip.text.length);
    if (!statSync(tmp).size) throw new Error(`${clip.key}: empty MP3`);
    const secs = await probeSeconds(tmp);
    if (!plausibleDuration(secs, clip.text.length))
      throw new Error(`${clip.key}: ${secs}s is implausible for ${clip.text.length} chars`);
    renameSync(tmp, mp3);
  }
  if (marks && clip.marks && !existsSync(marksFile)) {
    const tmp = `${marksFile}.part`;
    const res = await polly(clip, tmp, true);
    billed += Number(res.RequestCharacters) || clip.text.length;
    charges.add(clip.engine, Number(res.RequestCharacters) || clip.text.length);
    const raw = readFileSync(tmp, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l));
    const secs = await probeSeconds(mp3);
    if (!marksWithin(raw, secs * 1000))
      throw new Error(`${clip.key}: speech marks fall outside the clip`);
    const list = marksToCharOffsets(raw, clip.text);
    writeFileSync(marksFile, `${JSON.stringify(list)}\n`);
    rmSync(tmp);
  }
  log({ key: clip.key, chars: billed });
  return billed;
}

async function main() {
  const manifests = process.argv.flatMap((a, i, all) =>
    all[i - 1] === "--manifest" ? [resolve(a)] : [],
  );
  const marks = flag("--marks");
  const workload = arg("--workload", marks ? "W2" : "W0");
  let clips = loadClips(manifests.length ? manifests : DEFAULT_MANIFESTS);
  mkdirSync(CACHE, { recursive: true });
  const done = (c) =>
    existsSync(join(CACHE, `${c.key}.mp3`)) &&
    (!marks || !c.marks || existsSync(join(CACHE, `${c.key}.marks.json`)));
  // Narrowing filters (pilots and resumed slices): --lang es|en, --source <substring of a source file>, --long (marks clips only).
  if (arg("--lang")) clips = clips.filter((c) => c.lang.startsWith(arg("--lang")));
  if (arg("--source"))
    clips = clips.filter((c) => c.sources.some((x) => x.includes(arg("--source"))));
  if (flag("--long")) clips = clips.filter((c) => c.marks);
  let todo = clips.filter((c) => !done(c));
  if (arg("--pilot")) todo = pilotSample(todo, Number(arg("--pilot")));
  const needsMarks = (c) => marks && c.marks && !existsSync(join(CACHE, `${c.key}.marks.json`));
  const unitsFor = (c) =>
    c.text.length * ((existsSync(join(CACHE, `${c.key}.mp3`)) ? 0 : 1) + (needsMarks(c) ? 1 : 0));
  const chars = todo.reduce((s, c) => s + unitsFor(c), 0);
  const guard = openGuard(workload);
  const estimate = todo.reduce((s, c) => s + guard.cost(`polly.${c.engine}`, unitsFor(c)), 0);
  console.log(
    `${clips.length} clips in manifests; ${todo.length} to render; ~${chars} chars; ~$${estimate.toFixed(2)} (${workload})`,
  );
  if (flag("--dry-run")) return;
  const budget = Number(arg("--budget-chars", Infinity));
  if (chars > budget) throw new Error(`batch needs ${chars} chars, over --budget-chars ${budget}`);
  // x1.3: the live balance lags usage by up to a day, so the reserve check is deliberately conservative.
  assertCreditFloor(await creditsRemaining(), estimate * 1.3);
  guard.approve(estimate * 1.05);
  const logPath = join(STATE_DIR, "tts-spend-log.json");
  const log = (e) =>
    appendFileSync(
      logPath,
      `${JSON.stringify({ at: new Date().toISOString(), workload, ...e })}\n`,
    );
  const charges = chargeBatcher(guard);
  for (const sig of ["SIGINT", "SIGTERM"])
    process.on(sig, () => {
      charges.flush();
      process.exit(130);
    });
  const conc = Number(arg("--concurrency", 6));
  const failures = [];
  let i = 0;
  let billed = 0;
  await Promise.all(
    Array.from({ length: conc }, async () => {
      while (i < todo.length) {
        const clip = todo[i++];
        try {
          const used = await renderOne(clip, { marks, charges, log });
          billed += used; // not `billed += await ...`: that reads billed before the await and loses concurrent updates
          if (billed > budget)
            throw Object.assign(new Error("character budget reached"), { fatal: true });
        } catch (e) {
          if (e.fatal) {
            i = todo.length;
            failures.push(e.message);
            break;
          }
          failures.push(e.message);
        }
      }
    }),
  );
  charges.flush();
  console.log(
    `rendered ${todo.length - failures.length}/${todo.length}; billed ${billed} chars; remaining ${workload} budget $${guard.remaining()}`,
  );
  if (failures.length) {
    console.error(
      `${failures.length} failure(s):\n${[...new Set(failures)].slice(0, 20).join("\n")}`,
    );
    process.exitCode = 1;
  }
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url))
  main().catch((e) => {
    console.error(`render-tts: ${e.message}`);
    process.exit(1);
  });
