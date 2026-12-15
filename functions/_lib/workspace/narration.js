// Narrate my text: a signed-in adult teacher pastes a passage and gets it read in their own consented, approved
// Connect voice. The most expensive extra, so it is narrow and fails closed:
// - preview only, entitlements on, WORKSPACE_NARRATION=1, and Connect's voice path configured (features.js);
// - the only voice is the teacher's own Connect voice profile: active, with a provider binding and the language
//   approved. No other provider, voice or voice id is accepted;
// - text: up to MAX_CHARS characters, refused if it looks like it names or identifies a student;
// - a cache miss is metered by character (narration_chars) and also counted against Connect's site and teacher
//   character caps; a cache hit makes no provider call and counts nothing;
// - audio lives in Connect's private voice bucket under the voice profile's prefix, so withdrawing voice permission
//   deletes it with everything else; playback is for the account that made it and members of its school team;
// - logs a verdict and a character count, never the text.
import { scanIdentifiers } from "../../../lp/assets/strategies/curriculum/identifiers.js";
import { looksLikeFullName } from "../../../lp/assets/strategies/engine.js";
import { redactPersonal } from "../ai-guard.js";
import { audio, providerId, reserve } from "../connect/voice.js";
import { elevenLabs, MODEL, VOICE_SETTINGS } from "../connect/voice-provider.js";
import { accessFor } from "./account.js";
import { ensureAccount, fail, get, limited, ok, onlyKeys, privateHash, run } from "./core.js";
import { meter } from "./meter.js";

/**
 * Characters per request. Connect's provider adapter refuses audio over 512 KB (voice-provider.js AUDIO_LIMIT), which
 * at its 128 kbps MP3 is about 32 seconds of speech, roughly 450 characters at an ordinary reading pace. 400 keeps a
 * clip inside that, so a long passage is refused up front instead of being charged and then failing.
 */
export const MAX_CHARS = 400;
export const LOCALES = Object.freeze(["en", "es"]);
const ROUTE = "workspace/narrate";
const HASH = /^[A-Za-z0-9_-]{43}$/;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export const NARRATION_ANSWERS = Object.freeze({
  personal: {
    message:
      "This looks like it names or identifies a student. Remove names, emails, phone numbers and ids, then try again.",
  },
  noVoice: {
    message: "Narration uses your approved Teacher Voice. Set it up in Connect first.",
    action: { label: "Open Connect", href: "/connect/" },
  },
  down: {
    message:
      "Narration is not available right now. Try again in a few minutes, or use your browser's voice instead.",
  },
});

const log = (verdict, chars = 0) => console.log(JSON.stringify({ narration: verdict, chars }));
const count = (text) => [...text].length;

/** Does this passage look like it names or identifies a student? The lesson builder's checks, line by line. */
export function looksPersonal(text) {
  if (scanIdentifiers({ parts: [{ n: 1, text: text.split("\n") }] }).length) return true;
  if (redactPersonal(text).found.length) return true;
  // A line that is only a name ("Ana Lopez") reads like a class list. Longer lines are sentences in a story.
  return text
    .split("\n")
    .some((line) => line.trim().split(/\s+/).length <= 4 && looksLikeFullName(line));
}

/** {text, locale}, validated, or null. Anything else in the body refuses the whole request. */
export function narrationRequest(body) {
  if (!onlyKeys(body, ["text", "locale"])) return null;
  if (typeof body.text !== "string" || !LOCALES.includes(body.locale)) return null;
  const text = body.text.normalize("NFC").replace(/\r\n?/g, "\n").trim();
  if (!text || count(text) > MAX_CHARS || CONTROL.test(text)) return null;
  return { text, locale: body.locale };
}

/** The teacher's Connect voice profile, if it may narrate in `locale` now. No provider call. */
async function approvedVoice(env, teacherId, locale) {
  const profile = await get(
    env.CONNECT_DB,
    "SELECT * FROM connect_voice_profile WHERE teacher_id=? AND state='active'",
    teacherId,
  );
  const voiceId = providerId(env, teacherId);
  if (!profile || !voiceId || profile.provider_id !== voiceId) return null;
  if (!JSON.parse(profile.languages || "[]").includes(locale)) return null;
  return { profile, voiceId };
}

const objectKey = (profile, hash) => `connect-voice/${profile.profile_id}/narration-${hash}.mp3`;

async function make(ctx, fetcher) {
  const { env, db, teacherId, now, request } = ctx;
  const asked = narrationRequest(ctx.body);
  if (!asked) return fail("invalid-body");
  const { text, locale } = asked;
  const chars = count(text);
  if (looksPersonal(text)) {
    log("refused-personal", chars);
    return fail("looks-personal", 422, NARRATION_ANSWERS.personal);
  }
  const { capabilities } = await accessFor(ctx, teacherId);
  if (!capabilities.includes("narration")) return fail("not-included", 403);
  const voice = await approvedVoice(env, teacherId, locale);
  if (!voice) return fail("no-approved-voice", 409, NARRATION_ANSWERS.noVoice);
  const hash = await privateHash(
    env,
    "narration",
    JSON.stringify(["elevenlabs", voice.voiceId, MODEL, locale, text, VOICE_SETTINGS]),
  );
  const key = objectKey(voice.profile, hash);
  const bucket = env.CONNECT_VOICE_BUCKET;
  const remember = async () => {
    await ensureAccount(db, teacherId, now);
    await run(
      db,
      `INSERT INTO workspace_narration(teacher_id, hash, locale, chars, created_at) VALUES (?,?,?,?,?)
       ON CONFLICT DO NOTHING`,
      teacherId,
      hash,
      locale,
      chars,
      now,
    );
  };
  const cached = await bucket.get(key);
  if (cached) {
    await cached.body?.cancel?.();
    await remember();
    log("cache-hit", 0);
    return ok({ hash, cached: true });
  }
  // The provider must confirm the voice before anything is counted, so an outage charges nothing.
  const provider = elevenLabs(env, fetcher);
  const verified = await provider.verify(voice.voiceId, now).catch(() => null);
  if (!verified?.includes(locale)) {
    log("provider-unverified", chars);
    return fail("narration-unavailable", 503, NARRATION_ANSWERS.down);
  }
  // A miss costs money: the monthly allowance first (also the per-account rate limit), then the site's own caps.
  const metered = await meter({
    env,
    request,
    route: ROUTE,
    quota: "narration_chars",
    amount: chars,
    now,
  });
  if (!metered.proceed) {
    log("refused-meter", chars);
    return metered.response;
  }
  // Every miss must be counted against this account: never synthesize on an unmetered answer.
  if (!metered.metered || metered.teacherId !== teacherId) {
    log("unmetered", chars);
    return fail("narration-unavailable", 503, NARRATION_ANSWERS.down);
  }
  const connect = { db: env.CONNECT_DB, env, now };
  if (!(await reserve(connect, voice.profile, key, text))) {
    // Nothing was spent with the provider (site cap, or the same passage already being made): give it back.
    await metered.refund();
    log("refused-site-cap", chars);
    return fail("narration-unavailable", 503, NARRATION_ANSWERS.down);
  }
  const bytes = await provider.synthesize(voice.voiceId, locale, text).catch(() => null);
  if (!bytes) {
    log("provider-failed", chars);
    return fail("narration-unavailable", 503, NARRATION_ANSWERS.down);
  }
  // Permission could have been withdrawn while the provider worked: then the audio is dropped.
  if (!(await approvedVoice(env, teacherId, locale))) {
    log("withdrawn", chars);
    return fail("no-approved-voice", 409, NARRATION_ANSWERS.noVoice);
  }
  await bucket.put(key, bytes, { httpMetadata: { contentType: "audio/mpeg" } });
  // Checked again after the write, as Connect's own delivery does: a withdrawal during the write deletes it.
  if (!(await approvedVoice(env, teacherId, locale))) {
    await bucket.delete(key);
    log("withdrawn", chars);
    return fail("no-approved-voice", 409, NARRATION_ANSWERS.noVoice);
  }
  await remember();
  log("made", chars);
  return ok({ hash, cached: false, remaining: metered.remaining ?? null });
}

/** The recording, for the account that made it or a member of a school team it is in. Otherwise 404. */
async function play(ctx, hash) {
  const { env, db, teacherId, features } = ctx;
  if (!HASH.test(hash)) return fail("not-found", 404);
  const row = await get(
    db,
    `SELECT n.teacher_id, n.locale FROM workspace_narration n WHERE n.hash=? AND (n.teacher_id=?
       OR (? AND EXISTS(SELECT 1 FROM workspace_org_member a JOIN workspace_org_member b ON a.org_id=b.org_id
                        WHERE a.teacher_id=n.teacher_id AND b.teacher_id=?)))
     ORDER BY n.teacher_id=? DESC LIMIT 1`,
    hash,
    teacherId,
    features.org ? 1 : 0,
    teacherId,
    teacherId,
  );
  if (!row) return fail("not-found", 404);
  // Only while the voice's owner still permits it.
  const voice = await approvedVoice(env, row.teacher_id, row.locale);
  if (!voice) return fail("not-found", 404);
  const object = await env.CONNECT_VOICE_BUCKET.get(objectKey(voice.profile, hash));
  return object ? audio(object.body) : fail("not-found", 404);
}

/** POST narrate {text, locale} -> {hash}; GET narrate/<hash> -> audio/mpeg. */
export async function handleNarration(ctx, action) {
  const read = ctx.request.method === "GET";
  if (read !== Boolean(action)) return fail(read ? "not-found" : "method", read ? 404 : 405);
  try {
    if (await limited(ctx, "narrate", 60)) return fail("slow-down", 429);
    return read ? await play(ctx, action) : await make(ctx, ctx.fetcher);
  } catch (error) {
    log(`unavailable:${error?.name || "Error"}`);
    return fail("narration-unavailable", 503, NARRATION_ANSWERS.down);
  }
}
