/* =============================================================================
 * Live captions, browser side: the calls to /api/class/captions/* and the pure helpers both views share.
 * Pure ES, no DOM. Every call takes `fetchImpl` so tests drive it without a server, and never throws.
 *
 * What is sent: English caption text a teacher typed or that the teacher's own device recognized, and a student's
 * short "please check this" reply. What is never sent: audio, a level, a translation. See ./contract.js.
 * ========================================================================== */
import { request, studentHeaders } from "../class-platform/client.js";
import { CAPTION_LIMITS, isSegId } from "./contract.js";

/** A fresh, valid segment id (`c` + time + random, lower-case letters and digits). */
export function newSegId(now = Date.now(), rand = Math.random) {
  const tail = Math.floor(rand() * 36 ** 6)
    .toString(36)
    .padStart(6, "0");
  const id = `c${now.toString(36)}${tail}`.slice(0, 32);
  return isSegId(id) ? id : `c${tail}${tail}`;
}

const CONTROL = /[\u0000-\u001f\u007f]/g;

/**
 * Turn whatever the teacher typed or the recognizer returned into caption lines no longer than `max`.
 * Breaks at sentence ends first, then at spaces, then (for one giant unbroken token) at the limit.
 * Control characters go; markup stays as plain characters because every viewer escapes text.
 */
export function splitCaptionText(raw, max = CAPTION_LIMITS.maxTextChars) {
  const text = String(raw ?? "")
    .replace(CONTROL, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return [];
  const out = [];
  let rest = text;
  while (rest.length > max) {
    const window = rest.slice(0, max + 1);
    let cut = Math.max(
      window.lastIndexOf(". "),
      window.lastIndexOf("? "),
      window.lastIndexOf("! "),
    );
    if (cut < max * 0.4) cut = window.lastIndexOf(" ");
    cut = cut > 0 ? cut + 1 : max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out.filter(Boolean);
}

/** Merge a poll's segments into the lines on screen: no duplicates, oldest dropped past `ttlMs`, newest `maxLines` kept. */
export function mergeLines(
  lines,
  incoming,
  { now = Date.now(), ttlMs = CAPTION_LIMITS.ttlMs, maxLines = 6 } = {},
) {
  const seen = new Set(lines.map((l) => l.seq));
  const next = [...lines];
  for (const seg of Array.isArray(incoming) ? incoming : []) {
    if (
      !seg ||
      seg.kind !== "caption" ||
      !Number.isInteger(seg.seq) ||
      typeof seg.text !== "string"
    )
      continue;
    if (seen.has(seg.seq)) continue;
    seen.add(seg.seq);
    next.push({
      seq: seg.seq,
      id: seg.segId,
      text: seg.text,
      lowConfidence: Array.isArray(seg.flags) && seg.flags.includes("low-confidence"),
      at: now,
    });
  }
  return next.filter((l) => now - l.at < ttlMs).slice(-maxLines);
}

/** The teacher's side. `siteKey()` is the optional site teacher key; `passcode` is the class's own. */
export function captionTeacherClient({
  fetchImpl = (...a) => fetch(...a),
  code,
  passcode = "",
  siteKey = () => "",
}) {
  const headers = () => ({
    ...(siteKey() ? { "x-teacher-key": siteKey() } : {}),
    ...(passcode ? { "x-class-teacher": passcode } : {}),
  });
  const post = (action, body) =>
    request(fetchImpl, `captions/${action}`, {
      method: "POST",
      headers: headers(),
      body: { code, ...body },
    });
  return {
    open: (glossary) => post("open", glossary ? { glossary } : {}),
    control: (change) => post("control", change),
    segment: (seg) => post("segment", seg),
    // The server reads the teacher's header to decide this is the teacher's poll (replies included).
    poll: (since = 0, v = 0) =>
      request(fetchImpl, `captions/poll?code=${encodeURIComponent(code)}&since=${since}&v=${v}`, {
        headers: headers(),
      }),
  };
}

/** A joined student's side (`link` is the saved class link). */
export function captionStudentClient(link, fetchImpl = (...a) => fetch(...a)) {
  return {
    poll: (since = 0, v = 0) =>
      request(fetchImpl, `captions/poll?code=${link.code}&since=${since}&v=${v}`, {
        headers: studentHeaders(link),
      }),
    reply: (body) =>
      request(fetchImpl, "captions/reply", {
        method: "POST",
        headers: studentHeaders(link),
        body: { code: link.code, ...body },
      }),
  };
}
