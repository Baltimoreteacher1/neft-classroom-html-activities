// GET /api/worldquest/status — tells the WorldQuest client whether a live AI guide is configured.
// The guide handles student text, so Gemini is not one of its providers and does not count here.
// Never returns a key, a key fragment, or a provider error: only booleans and the request cap.
import { handler } from "../../_lib/http.js";

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;

export const onRequest = handler({
  methods: ["GET"],
  rateLimit: { max: 60, windowMs: WINDOW_MS },
  async handle({ env }) {
    const aiAvailable = Boolean(env?.ANTHROPIC_API_KEY || env?.AI);
    return {
      aiAvailable,
      provider: env?.ANTHROPIC_API_KEY
        ? "claude"
        : env?.AI
          ? "workers-ai"
          : null,
      rateLimitPerWindow: MAX_PER_WINDOW,
      windowMs: WINDOW_MS,
      maps: { configuredBy: "browser key (VITE_GOOGLE_MAPS_API_KEY) at build time" },
      offlineScaffolds: true,
    };
  },
});
