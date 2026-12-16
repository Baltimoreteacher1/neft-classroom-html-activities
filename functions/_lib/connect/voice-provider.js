const API = "https://api.elevenlabs.io/v1";
export const MODEL = "eleven_multilingual_v2";
export const VOICE_SETTINGS = Object.freeze({ stability: 0.65, similarity_boost: 0.75, style: 0 });
const AUDIO_LIMIT = 512 * 1024;
const PROVIDER_ID = /^[A-Za-z0-9]{12,40}$/;

export function providerBindings(env) {
  try {
    const parsed = JSON.parse(env.CONNECT_VOICE_PROVIDER_BINDINGS || "{}");
    if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") return null;
    const ids = Object.values(parsed);
    if (ids.some((id) => typeof id !== "string" || !PROVIDER_ID.test(id))) return null;
    return new Set(ids).size === ids.length ? parsed : null;
  } catch {
    return null;
  }
}

export function isVerifiedShare(voice, expected, now) {
  const share = voice?.sharing;
  return (
    voice?.voice_id === expected &&
    voice.category === "professional" &&
    voice.is_owner === false &&
    voice.is_mixed === false &&
    share?.status === "enabled" &&
    share.is_verified === true &&
    share.enabled_in_library === false &&
    typeof share.original_voice_id === "string" &&
    PROVIDER_ID.test(share.original_voice_id) &&
    share.original_voice_id !== expected &&
    Array.isArray(share.whitelisted_emails) &&
    share.whitelisted_emails.length > 0 &&
    (share.disable_at_unix == null || share.disable_at_unix * 1000 > now)
  );
}

export function verifiedLocales(voice) {
  return (voice.verified_languages || [])
    .filter((item) => item.model_id === MODEL && (item.language === "en" || item.language === "es"))
    .map((item) => item.language);
}

export function elevenLabs(env, fetcher = fetch) {
  function providerRequest(path, init = {}) {
    const headers = new Headers(init.headers);
    headers.set("xi-api-key", env.ELEVENLABS_API_KEY);
    return fetcher(API + path, {
      ...init,
      headers,
      // Workers refuse "error". "manual" never follows one either: a 3xx is not ok, so it is turned down below.
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
  }

  return {
    async verify(voiceId, now) {
      const response = await providerRequest(`/voices/${voiceId}`);
      if (!response.ok) return null;
      const voice = await response.json();
      return isVerifiedShare(voice, voiceId, now) ? verifiedLocales(voice) : null;
    },
    async synthesize(voiceId, locale, text) {
      const query = new URLSearchParams({ output_format: "mp3_44100_128" });
      if (env.CONNECT_VOICE_ZERO_RETENTION === "1") query.set("enable_logging", "false");
      const response = await providerRequest(`/text-to-speech/${voiceId}?${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({
          text,
          model_id: MODEL,
          language_code: locale,
          voice_settings: VOICE_SETTINGS,
        }),
      });
      if (!response.ok || response.headers.get("Content-Type")?.split(";")[0] !== "audio/mpeg") {
        await response.body?.cancel();
        return null;
      }
      if (Number(response.headers.get("Content-Length")) > AUDIO_LIMIT) {
        await response.body?.cancel();
        return null;
      }
      const reader = response.body?.getReader();
      if (!reader) return null;
      const parts = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > AUDIO_LIMIT) {
          await reader.cancel();
          return null;
        }
        parts.push(value);
      }
      return size > 0 ? new Blob(parts, { type: "audio/mpeg" }) : null;
    },
    async removeImport(voiceId, now) {
      const metadata = await providerRequest(`/voices/${voiceId}`);
      if (metadata.status === 404) return true;
      if (!metadata.ok || !isVerifiedShare(await metadata.json(), voiceId, now)) return false;
      const response = await providerRequest(`/voices/${voiceId}`, { method: "DELETE" });
      return response.ok || response.status === 404;
    },
  };
}
