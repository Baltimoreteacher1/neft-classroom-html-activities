// Shared rules for moving lesson downloads from dist/ to the R2 bucket bound as DOWNLOADS.
// Used by tools/offload-dist-downloads.mjs (build), tools/upload-downloads-to-r2.mjs (upload) and the tests.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { isMedia, mediaType } from "../../functions/_lib/r2-media.js";

export const BUCKET = "eduwonderlab-downloads";
export const MANIFEST = "data/r2-offload-manifest.json";
// Exactly what functions/lessons/[[path]].js serves from R2; the two must agree.
// Covers lesson downloads plus the lesson-level binaries the build copies beside index.html
// (homework.docx, homework-answer-key.docx, homework-es.docx, slides.pptx) and the readiness
// worksheets (readiness/*.docx): 422 more files out of the 20,000-file Pages deployment.
// Teacher gating is unchanged: functions/_middleware.js answers before this fallback runs.
// Since 2026-12-09 it also covers the generated answer-key pages beside each lesson (worksheet, worksheet-2,
// worksheet-level-0, practice and mstar-worksheet answer keys: about 1,100 files). They are teacher-only, so the
// middleware's answer-key gate answers first exactly as it does for the static copy.
export const OFFLOAD_RE =
  /^lessons\/[^/]+\/(?:(?:downloads\/.+|readiness\/[^/]+|homework(?:-answer-key|-es)?|slides)\.(?:docx|pdf|pptx|xlsx|zip)|[a-z0-9-]+-answer-key\.html)$/i;

export const TYPES = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
  zip: "application/zip",
  html: "text/html; charset=utf-8",
};

export const isOffloadable = (rel) => (OFFLOAD_RE.test(rel) && !rel.includes("..")) || isMedia(rel);
/** A lesson download (dropped by every build) rather than site media (dropped by the deploy build only). */
export const isLessonDownload = (rel) => OFFLOAD_RE.test(rel) && !rel.includes("..");
// Local builds keep the media so the browser checks that serve dist/ still find it.
export const dropsMedia = (env = process.env) => Boolean(env.CF_PAGES || env.R2_MEDIA);
export const contentType = (rel) =>
  TYPES[rel.split(".").pop().toLowerCase()] || mediaType(rel) || "application/octet-stream";
export const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/**
 * Which dist files may be dropped: only those the manifest says are in R2 with the SAME bytes.
 * A file edited since its upload stays in dist (static assets win over R2), so a stale manifest
 * can never serve an old copy.
 * @param {{rel:string, hash:string}[]} files
 * @param {Record<string,{sha256:string}>} uploaded
 */
// Pages may keep serving a removed file's previous copy for a week in some data centers, before the fallback gets a
// turn. So an edited file stays static (which replaces that copy) until the hold has passed.
export const HOLD_DAYS = 14;
export const holdDate = (now = new Date()) =>
  new Date(now.getTime() + HOLD_DAYS * 864e5).toISOString().slice(0, 10);
export const isHeld = (entry, now = new Date()) =>
  Boolean(entry?.holdUntil) && now.toISOString().slice(0, 10) < entry.holdUntil;

export function planOffload(files, uploaded) {
  const drop = [];
  const stale = [];
  for (const f of files) {
    if (!isOffloadable(f.rel)) continue;
    const entry = uploaded[f.rel];
    if (!entry) continue;
    if (entry.sha256 !== f.hash) stale.push(f.rel);
    else if (!isHeld(entry)) drop.push(f.rel);
  }
  return { drop, stale };
}
