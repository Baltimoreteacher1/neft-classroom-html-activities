#!/usr/bin/env node
/**
 * build-dialogue-maps.mjs: the small timing map that ties a multi-voice dialogue's clips together.
 *
 * Each dialogue in tts-manifest.json is a list of turns, each its own keyed clip (the speaker's voice is
 * part of the key). The player plays the turns in order and lights the active line; it needs only the
 * clip keys and how long each lasts, so a map is  /audio/<dialogueKey>.dialogue.json:
 *   { "v": 1, "lang": "en-US", "turns": [{ "speaker": "Sofia", "voice": "Joanna", "key": "...", "ms": 3120 }] }
 * No AWS call: it reads the rendered MP3s in $AWS_CREDITS_STATE/tts and probes their length.
 *
 *   node tools/tts/build-dialogue-maps.mjs
 */
import { execFile } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { STATE_DIR } from "../aws-credits/spend-guard.mjs";

const run = promisify(execFile);
const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const CACHE = join(STATE_DIR, "tts");

/** Length in ms of one MP3, from ffprobe. */
async function probeMs(file) {
  const { stdout } = await run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]);
  return Math.round(Number(stdout.trim()) * 1000);
}

/** The map for one dialogue; throws when a turn's clip has not been rendered. */
export async function buildMap(dialogue, cache = CACHE) {
  const turns = [];
  for (const t of dialogue.turns) {
    const mp3 = join(cache, `${t.key}.mp3`);
    if (!existsSync(mp3)) throw new Error(`dialogue ${dialogue.key}: clip ${t.key} not rendered`);
    const ms = await probeMs(mp3);
    if (!(ms > 0)) throw new Error(`dialogue ${dialogue.key}: clip ${t.key} has no audio`);
    turns.push({ speaker: t.speaker, voice: t.voice, key: t.key, ms });
  }
  return { v: 1, lang: dialogue.lang, turns };
}

async function main() {
  const doc = JSON.parse(readFileSync(join(ROOT, "tools/tts/tts-manifest.json"), "utf8"));
  let n = 0;
  for (const d of doc.dialogues || []) {
    const map = await buildMap(d);
    writeFileSync(join(CACHE, `${d.key}.dialogue.json`), `${JSON.stringify(map)}\n`);
    n++;
  }
  console.log(`wrote ${n} dialogue maps to ${CACHE}`);
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url))
  main().catch((e) => {
    console.error(`build-dialogue-maps: ${e.message}`);
    process.exit(1);
  });
