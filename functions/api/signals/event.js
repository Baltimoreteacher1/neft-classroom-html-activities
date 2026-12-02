/* POST /api/signals/event  { events: [[activityId, event, step], ...] }
 *
 * Anonymous activity counts (docs/language-page/privacy.md, "Activity counts"). The request is checked against an
 * allow-list of activity ids and a fixed event vocabulary and refused whole if anything is off; accepted events
 * only raise a counter under (activity, event, step bucket, UTC day). This route reads no cookie, no user agent
 * and no address, and stores and logs none of them. The shared handler keeps a per-address request counter in
 * memory only, to stop a loop; it is never written anywhere and is gone when the isolate restarts.
 *
 * A browser that sends Global Privacy Control or Do Not Track gets a 204 and nothing is counted, even if a
 * client sent the request anyway.
 */
import { MAX_BODY_BYTES } from "../../../shared/signals/vocab.js";
import { handler, json } from "../../_lib/http.js";
import { rollupSignals } from "../../_lib/privacy/retention.js";
import { isMissingTable, recordEvents, utcDay } from "../../_lib/signals/store.js";
import { SignalError, validateEvents } from "../../_lib/signals/validate.js";

const noContent = () =>
  new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

// Retention without a scheduler: the first accepted request of a UTC day on each isolate also rolls day rows older
// than 90 days into weekly rows (functions/_lib/privacy/retention.js). It is idempotent, so isolates may overlap.
const rolledOn = new WeakMap();

export const onRequest = handler({
  methods: ["POST"],
  maxBodyBytes: MAX_BODY_BYTES,
  requireObjectBody: true,
  rateLimit: { max: 40, ipMax: 160, windowMs: 60_000 },
  async handle({ request, env, body, waitUntil }) {
    const { headers } = request;
    if (headers.get("Sec-GPC") === "1" || headers.get("DNT") === "1") return noContent();
    // Same-origin pages only: a counter must not be raised from another site's script.
    const origin = headers.get("Origin");
    if (origin && origin !== new URL(request.url).origin)
      return json({ ok: false, error: "forbidden" }, 403);
    let events;
    try {
      events = validateEvents(body);
    } catch (error) {
      if (error instanceof SignalError) return json({ ok: false, error: error.code }, 400);
      throw error;
    }
    // No database bound (local preview): the page never depends on this, so say nothing went wrong.
    if (!env.DB) return noContent();
    try {
      await recordEvents(env.DB, events);
    } catch (error) {
      if (isMissingTable(error))
        return json({ ok: false, error: "signals-migration-missing" }, 503);
      throw error;
    }
    const today = utcDay();
    if (rolledOn.get(env.DB) !== today) {
      rolledOn.set(env.DB, today);
      const job = rollupSignals(env.DB).catch(() => {});
      if (typeof waitUntil === "function") waitUntil(job);
    }
    return noContent();
  },
});
