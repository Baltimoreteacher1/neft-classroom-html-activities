#!/usr/bin/env node
/* =============================================================================
 * tools/audio-pipeline.mjs — Offline Listening Audio Pipeline CLI
 *
 * Inspects listening scripts and cached audio assets across The Language Page,
 * computes deterministic SHA-256 content hashes, reports coverage (cached vs.
 * pending), validates license metadata, and scaffolds local batch generation
 * (e.g. Kokoro-82M / Piper local offline TTS) so student Chromebooks never run
 * heavy ML inference on page load.
 *
 * Usage:
 *   node tools/audio-pipeline.mjs --check     # Verify integrity & licenses (exit 0 if healthy)
 *   node tools/audio-pipeline.mjs --report    # Print full coverage, hashes & local TTS recipe
 *   node tools/audio-pipeline.mjs --report --json
 * ========================================================================== */

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = fileURLToPath(new URL("../", import.meta.url));
const CONTENT_BANDS = ["gK", "g1", "g2-3", "g3-5", "g6-8"];

export function sha256Text(text) {
  return createHash("sha256")
    .update(
      String(text || "")
        .normalize("NFC")
        .trim(),
    )
    .digest("hex");
}

export function sha256File(absPath) {
  return createHash("sha256").update(readFileSync(absPath)).digest("hex");
}

function loadClipsRegistry(repoRoot = REPO_ROOT) {
  const candidates = [
    join(repoRoot, "access-practice-lab/audio-practice"),
    join(repoRoot, "audio-practice"),
  ];
  const baseDir = candidates.find((d) => existsSync(join(d, "clips.json")));
  if (!baseDir) return { baseDir: null, clips: [], audioFiles: [], audioDir: null };

  const clips = JSON.parse(readFileSync(join(baseDir, "clips.json"), "utf8"));
  const audioFilesPath = join(baseDir, "audio-files.json");
  const audioFiles = existsSync(audioFilesPath)
    ? JSON.parse(readFileSync(audioFilesPath, "utf8"))
    : [];
  const audioDir = join(baseDir, "audio");
  return { baseDir, clips: Array.isArray(clips) ? clips : [], audioFiles, audioDir };
}

function loadListeningScripts(repoRoot = REPO_ROOT) {
  const contentRoot = join(repoRoot, "access-practice-lab/content");
  const items = [];
  for (const band of CONTENT_BANDS) {
    const file = join(contentRoot, band, "Listening.json");
    if (!existsSync(file)) continue;
    const walk = (node) => {
      if (Array.isArray(node)) {
        node.forEach(walk);
      } else if (node && typeof node === "object") {
        if (node.id && typeof node.script === "string" && node.script.trim()) {
          items.push({
            id: node.id,
            band,
            source: relative(repoRoot, file),
            script: node.script.trim(),
            scriptSha256: sha256Text(node.script),
          });
        } else {
          Object.values(node).forEach(walk);
        }
      }
    };
    walk(JSON.parse(readFileSync(file, "utf8")));
  }
  return items;
}

function validateLicenseMetadata(repoRoot = REPO_ROOT) {
  const issues = [];
  const checked = [];

  // 1. Validate recorded audio registry license fields if present.
  const recPath = join(repoRoot, "data/language-page-audio-recordings.json");
  if (existsSync(recPath)) {
    try {
      const parsed = JSON.parse(readFileSync(recPath, "utf8"));
      const recordings = parsed.recordings || {};
      checked.push({
        path: "data/language-page-audio-recordings.json",
        entries: Object.keys(recordings).length,
      });
      for (const [id, rec] of Object.entries(recordings)) {
        const lic = rec.licence || rec.license;
        if (typeof lic !== "string" || !lic.trim()) {
          issues.push(`Recording '${id}' is missing required license/licence metadata.`);
        }
        if (typeof rec.scriptSha256 !== "string" || rec.scriptSha256.length !== 64) {
          issues.push(`Recording '${id}' has invalid or missing SHA-256 script hash.`);
        }
        if (rec.file && !existsSync(join(repoRoot, rec.file))) {
          issues.push(`Recording '${id}' references missing audio file: ${rec.file}`);
        }
      }
    } catch (err) {
      issues.push(`Could not parse data/language-page-audio-recordings.json: ${err.message}`);
    }
  }

  // 2. Validate vendored OSS runtime license files used by reading/audio/game features.
  const vendorLicenses = ["assets/vendor/inkjs-2.4.0/LICENSE", "games/vendor/phaser/LICENSE.md"];
  for (const rel of vendorLicenses) {
    const abs = join(repoRoot, rel);
    if (existsSync(abs)) {
      const size = statSync(abs).size;
      checked.push({ path: rel, bytes: size });
      if (size === 0) issues.push(`License file is empty: ${rel}`);
    } else {
      issues.push(`Missing vendor license file: ${rel}`);
    }
  }

  return { valid: issues.length === 0, checked, issues };
}

export function buildLocalTtsBatchPlan(pendingItems) {
  return {
    architecture: "Offline pre-generation (zero heavy ML inference on student Chromebooks)",
    recommendedEngines: [
      {
        name: "Kokoro-82M (Apache-2.0)",
        command:
          "python3 -m kokoro_tts --voice af_heart --speed 0.95 --input <script.txt> --output access-practice-lab/audio-practice/audio/<id>.wav && ffmpeg -y -i <id>.wav -codec:a libmp3lame -b:a 96k <id>.mp3",
      },
      {
        name: "Piper TTS (MIT)",
        command:
          "piper --model en_US-lessac-medium.onnx --output_file <id>.wav < <script.txt> && ffmpeg -y -i <id>.wav -codec:a libmp3lame -b:a 96k <id>.mp3",
      },
    ],
    sampleQueue: pendingItems.slice(0, 5).map((item) => ({
      id: item.id,
      band: item.band,
      scriptSha256: item.scriptSha256,
      targetFile: `access-practice-lab/audio-practice/audio/${item.id}.mp3`,
    })),
  };
}

export function inspectAudioPipeline(repoRoot = REPO_ROOT) {
  const { baseDir, clips, audioFiles, audioDir } = loadClipsRegistry(repoRoot);
  const listeningScripts = loadListeningScripts(repoRoot);
  const issues = [];

  const cachedFilesOnDisk = new Map();
  if (audioDir && existsSync(audioDir)) {
    for (const file of readdirSync(audioDir)) {
      if (!/\.(mp3|m4a|ogg|wav)$/i.test(file)) continue;
      const abs = join(audioDir, file);
      const st = statSync(abs);
      if (st.size <= 0) {
        issues.push(`Cached audio file is empty: ${relative(repoRoot, abs)}`);
      }
      const id = file.replace(/\.(mp3|m4a|ogg|wav)$/i, "");
      cachedFilesOnDisk.set(id, {
        file: relative(repoRoot, abs),
        bytes: st.size,
        fileSha256: sha256File(abs),
      });
    }
  }

  for (const id of audioFiles) {
    if (!cachedFilesOnDisk.has(id)) {
      issues.push(`Listed in audio-files.json but missing on disk: ${id}`);
    }
  }

  const clipRows = clips.map((clip) => {
    const cached = cachedFilesOnDisk.get(clip.id) || null;
    return {
      id: clip.id,
      band: clip.band || "all",
      kind: clip.kind || "Listening",
      source: baseDir
        ? relative(repoRoot, join(baseDir, "clips.json"))
        : "audio-practice/clips.json",
      scriptSha256: sha256Text(clip.transcript || ""),
      status: cached ? "cached" : "pending",
      audioFile: cached?.file || null,
      bytes: cached?.bytes || 0,
      fileSha256: cached?.fileSha256 || null,
    };
  });

  const scriptRows = listeningScripts.map((item) => {
    const cached = cachedFilesOnDisk.get(item.id) || null;
    return {
      id: item.id,
      band: item.band,
      kind: "ListeningScript",
      source: item.source,
      scriptSha256: item.scriptSha256,
      status: cached ? "cached" : "pending",
      audioFile: cached?.file || null,
      bytes: cached?.bytes || 0,
      fileSha256: cached?.fileSha256 || null,
    };
  });

  const allItems = [...clipRows, ...scriptRows];
  const cachedItems = allItems.filter((r) => r.status === "cached");
  const pendingItems = allItems.filter((r) => r.status === "pending");
  const license = validateLicenseMetadata(repoRoot);
  issues.push(...license.issues);

  return {
    ok: issues.length === 0,
    summary: {
      totalItems: allItems.length,
      audioPracticeClips: clipRows.length,
      listeningScripts: scriptRows.length,
      cachedOnDiskFiles: cachedFilesOnDisk.size,
      cachedItems: cachedItems.length,
      pendingItems: pendingItems.length,
      coveragePercent: allItems.length
        ? Math.round((cachedItems.length / allItems.length) * 1000) / 10
        : 100,
    },
    license,
    issues,
    batchPlan: buildLocalTtsBatchPlan(pendingItems),
    items: allItems,
  };
}

function formatTextReport(result, verbose) {
  const { summary, license, issues, batchPlan, items } = result;
  const lines = [
    "=== The Language Page — Offline Listening Audio Pipeline ===",
    `Total audio/listening items: ${summary.totalItems} (${summary.audioPracticeClips} audio-practice clips, ${summary.listeningScripts} listening scripts)`,
    `Cached audio assets on disk: ${summary.cachedOnDiskFiles}`,
    `Coverage: ${summary.cachedItems} cached / ${summary.pendingItems} pending (${summary.coveragePercent}%)`,
    `License & integrity check: ${result.ok ? "PASS" : "FAIL"} (${license.checked.length} metadata/license files verified)`,
  ];

  if (issues.length) {
    lines.push("", "Issues:");
    for (const iss of issues) lines.push(`  - ${iss}`);
  }

  if (verbose) {
    lines.push("", "Sample deterministic SHA-256 content hashes (first 10 items):");
    for (const row of items.slice(0, 10)) {
      lines.push(
        `  [${row.status.toUpperCase()}] ${row.id} (${row.band}) sha256=${row.scriptSha256.slice(0, 16)}...`,
      );
    }
    lines.push(
      "",
      `Offline batch generation (${batchPlan.architecture}):`,
      ...batchPlan.recommendedEngines.map((e) => `  - ${e.name}: ${e.command}`),
    );
  }
  return lines.join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = new Set(process.argv.slice(2));
  const wantJson = args.has("--json");
  const wantReport = args.has("--report");
  const wantCheck = args.has("--check") || !wantReport;

  const result = inspectAudioPipeline(REPO_ROOT);
  if (wantJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatTextReport(result, wantReport));
  }

  if (wantCheck && !result.ok) {
    process.exit(1);
  }
}
