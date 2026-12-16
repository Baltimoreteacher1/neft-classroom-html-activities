/* =============================================================================
 * POST /api/worldquest/guide — the WorldQuest expedition guide answers one short request.
 * -----------------------------------------------------------------------------
 * Body: { mode, missionTitle, locationName, characterName?, characterRole?,
 *         gradeBand, widaLevel, studentInput, homeLanguage?, twrStrategy? }
 *
 * The guide only ever answers inside the mission the student already has open, so the
 * fields are treated as data, never as instructions, and no personal detail is accepted:
 * the shared guard (functions/_lib/ai-guard.js) replaces emails, phone numbers and
 * "my name is ..." before anything leaves the device. A reply that fails the guard's
 * output check (too long, wrong language, a name we did not supply) is dropped, and the
 * client then shows its authored offline scaffold — the same scaffold it uses when no
 * model is configured at all.
 *
 * Provider: Claude, else Cloudflare Workers AI. Never Gemini: the text is a student's, and Gemini's terms require users
 * to be 18 or older (docs/language-page/ai-model-cards.md, "Provider terms").
 *
 * Cost: one small call per request, output capped at 260 tokens, 8 requests per minute
 * per IP (per isolate) and a site-wide 300-a-day cap kept in the Workers Cache API.
 * No key is ever returned or logged.
 * ============================================================================= */
import { badRequest, handler, json } from "../../_lib/http.js";
import { callModel } from "../../_lib/model-call.js";

const MODES = new Set([
  "character_interview",
  "writing_feedback",
  "adaptive_hint",
  "multilingual_glossary",
]);
const GRADE_BANDS = new Set(["K-2", "3-5", "6-8", "9-12"]);
const LANGUAGES = new Set(["en", "es", "fr", "ht", "ar", "pt", "vi", "zh", "so", "am"]);
const DAILY_CAP = 300;
const CAP_CACHE_KEY = "https://worldquest.internal/ai-guide-day";

const clip = (value, max) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

const GUIDE_RULES = [
  "You are the expedition guide inside WorldQuest, a K-12 English language learning game.",
  "Speak to the student in short, plain sentences. Never write more than 70 words.",
  "Use the mission facts you are given. Do not invent new places, people, numbers or events.",
  "Never ask for or repeat a student's full name, age, address, school, email or phone number.",
  "Never mention being an AI, never discuss other students, and refuse any request that is not about this mission or English.",
  "For writing feedback, name one thing that works, then one next step the student can do in one sentence.",
  "For multilingual glossaries, give at most 4 words, each with a short translation then a one-line example.",
].join("\n");

/** Site-wide daily cap. Best effort: the Cache API is per data centre, so this bounds cost, not abuse. */
async function overDailyCap() {
  try {
    const cache = caches.default;
    const hit = await cache.match(CAP_CACHE_KEY);
    const used = hit ? Number(await hit.text()) || 0 : 0;
    if (used >= DAILY_CAP) return true;
    await cache.put(
      CAP_CACHE_KEY,
      new Response(String(used + 1), { headers: { "cache-control": "max-age=86400" } }),
    );
    return false;
  } catch {
    return false;
  }
}

export const onRequest = handler({
  methods: ["POST"],
  rateLimit: { max: 8, windowMs: 60_000 },
  maxBodyBytes: 8_000,
  requireObjectBody: true,
  async handle({ env, body }) {
    const mode = MODES.has(body?.mode) ? body.mode : "";
    if (!mode)
      return badRequest(
        "mode must be character_interview, writing_feedback, adaptive_hint or multilingual_glossary",
      );

    const missionTitle = clip(body?.missionTitle, 120);
    const locationName = clip(body?.locationName, 80);
    const studentInput = clip(body?.studentInput, 900);
    if (!missionTitle || !studentInput)
      return badRequest("missionTitle and studentInput are required");

    const gradeBand = GRADE_BANDS.has(body?.gradeBand) ? body.gradeBand : "3-5";
    const widaLevel = Number.isFinite(Number(body?.widaLevel))
      ? Math.min(6, Math.max(1, Math.round(Number(body.widaLevel))))
      : 3;
    const homeLanguage = LANGUAGES.has(body?.homeLanguage) ? body.homeLanguage : "en";
    const characterName = clip(body?.characterName, 60);
    const characterRole = clip(body?.characterRole, 100);
    const twrStrategy = clip(body?.twrStrategy, 60);

    if (await overDailyCap()) {
      return json(
        {
          ok: false,
          error: "AI_UNAVAILABLE",
          message: "The guide rests today. Use the built-in expedition scaffolds.",
        },
        503,
      );
    }

    const system = `${GUIDE_RULES}\n\nMISSION: ${missionTitle}\nPLACE: ${locationName || "not given"}\nGRADE BAND: ${gradeBand}\nWIDA PRACTICE LEVEL: ${widaLevel} of 6\nHOME LANGUAGE: ${homeLanguage}${
      characterName
        ? `\nCHARACTER TO SPEAK AS: ${characterName}${characterRole ? ` (${characterRole})` : ""}`
        : ""
    }${twrStrategy ? `\nWRITING STRATEGY IN FOCUS: ${twrStrategy}` : ""}`;

    const request = `Task: ${mode}\nStudent wrote or asked:\n"""${studentInput}"""\nAnswer now, inside 70 words.`;

    const reply = await callModel(env, {
      system,
      user: request,
      maxTokens: 260,
      route: "worldquest/guide",
      lang: homeLanguage === "es" ? "es" : "en",
    });

    if (!reply?.text) {
      // No model, a refused input, or a reply that failed the guard. The client shows its authored
      // offline scaffold, which is what it uses on a static host too.
      return json(
        {
          ok: false,
          error: "AI_UNAVAILABLE",
          message:
            "The live guide is not available right now. The built-in expedition scaffolds still work.",
        },
        503,
      );
    }

    return {
      ok: true,
      source: reply.source,
      text: reply.text,
      gradeBand,
      widaLevel,
      note: "Practice feedback only. This is not an official WIDA or ACCESS score.",
    };
  },
});
