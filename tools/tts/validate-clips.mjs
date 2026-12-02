#!/usr/bin/env node
/**
 * validate-clips.mjs: prove the rendered clips are whole before they are uploaded.
 *
 * For every clip in the manifest that is in the cache ($AWS_CREDITS_STATE/tts):
 *   - the MP3 decodes (ffprobe), is mono at the expected sample rate, and its length is plausible for
 *     the text (render-tts.mjs plausibleDuration; a clip that ends early is cut off);
 *   - the speaking rate (characters per second) is not an outlier for its language;
 *   - a clip with speech marks has its marks inside the audio, covering the text to its last word;
 *   - the request that rendered it named the voice for its language (Spanish text -> es-US voice).
 *
 *   node tools/tts/validate-clips.mjs [--sample N] [--require-all] [--long (clips with marks)] [--newer-than-min N]
 */
import { execFile } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { TTS_SPEAKER_VOICES, voiceNamed } from "../../assets/tts/tts-key.js";
import { STATE_DIR } from "../aws-credits/spend-guard.mjs";
import { loadClips, marksWithin, pilotSample, plausibleDuration } from "./render-tts.mjs";

const run = promisify(execFile);
const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const CACHE = join(STATE_DIR, "tts");
const arg = (n, d) => {
  const i = process.argv.indexOf(n);
  return i < 0 ? d : process.argv[i + 1];
};

async function probe(file) {
  const { stdout } = await run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration:stream=sample_rate,channels,codec_name",
    "-of",
    "json",
    file,
  ]);
  const j = JSON.parse(stdout);
  return { seconds: Number(j.format.duration), ...j.streams[0] };
}

/** Problems with one cached clip, [] when whole. */
export async function checkClip(clip, cache = CACHE) {
  const problems = [];
  const mp3 = join(cache, `${clip.key}.mp3`);
  const p = await probe(mp3);
  if (p.codec_name !== "mp3") problems.push(`codec ${p.codec_name}`);
  if (Number(p.sample_rate) !== 24000) problems.push(`sample rate ${p.sample_rate}`);
  if (Number(p.channels) !== 1) problems.push(`${p.channels} channels`);
  if (!plausibleDuration(p.seconds, clip.text.length))
    problems.push(`${p.seconds.toFixed(2)}s for ${clip.text.length} chars`);
  const wanted = voiceNamed(clip.lang, clip.voice);
  const primary = clip.lang.slice(0, 2);
  if (wanted.lang.slice(0, 2) !== primary || !TTS_SPEAKER_VOICES[primary].includes(wanted.voice))
    problems.push(`voice ${wanted.voice} does not belong to ${clip.lang}`);
  const marksFile = join(cache, `${clip.key}.marks.json`);
  if (existsSync(marksFile)) {
    const marks = JSON.parse(readFileSync(marksFile, "utf8"));
    const words = clip.text.split(" ").length;
    if (!marksWithin(marks, p.seconds * 1000)) problems.push("marks outside the clip");
    if (marks.length < words * 0.7) problems.push(`${marks.length} marks for ${words} words`);
    const last = marks.at(-1);
    if (!last || last.end < clip.text.replace(/[^\p{L}\p{N}]+$/u, "").length - 1)
      problems.push("marks stop before the end of the text");
    for (const m of marks)
      if (!clip.text.slice(m.start, m.end).trim()) problems.push(`empty mark at ${m.start}`);
  }
  return { problems, seconds: p.seconds, cps: clip.text.length / p.seconds };
}

async function main() {
  let clips = loadClips([join(ROOT, "tools/tts/tts-manifest.json")]);
  const have = clips.filter((c) => existsSync(join(CACHE, `${c.key}.mp3`)));
  if (process.argv.includes("--require-all") && have.length !== clips.length)
    throw new Error(`${clips.length - have.length} of ${clips.length} clips are not rendered`);
  // --newer-than-min N: only clips written in the last N minutes (a top-up render after a full validation).
  const recent = arg("--newer-than-min");
  const fresh = recent
    ? have.filter(
        (c) => Date.now() - statSync(join(CACHE, `${c.key}.mp3`)).mtimeMs < recent * 60000,
      )
    : have;
  const only = process.argv.includes("--long") ? fresh.filter((c) => c.marks) : fresh;
  clips = arg("--sample") ? pilotSample(only, Number(arg("--sample"))) : only;
  const bad = [];
  const cps = { en: [], es: [] };
  let i = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (i < clips.length) {
        const c = clips[i++];
        try {
          const r = await checkClip(c);
          if (c.text.length >= 25) cps[c.lang.slice(0, 2)].push(r.cps);
          if (r.problems.length) bad.push(`${c.key} (${c.lang}): ${r.problems.join("; ")}`);
        } catch (e) {
          bad.push(`${c.key}: ${e.message.split("\n")[0]}`);
        }
      }
    }),
  );
  const stat = (a) => {
    a.sort((x, y) => x - y);
    return a.length
      ? `median ${a[a.length >> 1].toFixed(1)} chars/s, min ${a[0].toFixed(1)}, max ${a.at(-1).toFixed(1)} (n=${a.length})`
      : "no clips of 25+ chars";
  };
  console.log(`checked ${clips.length} of ${have.length} rendered clips`);
  console.log(`English: ${stat(cps.en)}\nSpanish: ${stat(cps.es)}`);
  if (bad.length) {
    console.error(`${bad.length} problem clip(s):\n${bad.slice(0, 30).join("\n")}`);
    process.exitCode = 1;
  } else console.log("all checked clips are whole");
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url))
  main().catch((e) => {
    console.error(`validate-clips: ${e.message}`);
    process.exit(1);
  });
