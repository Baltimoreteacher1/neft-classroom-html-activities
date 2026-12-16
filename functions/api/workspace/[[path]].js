// /api/workspace/*: optional extras for signed-in adult teachers, plus two sign-in-free helpers (teacher notes for a
// pack, reading a public page). Every account part is off until its own variable is set; see _lib/workspace/features.js.
import { handler } from "../../_lib/http.js";
import { handleAccount, me, whoIs } from "../../_lib/workspace/account.js";
import { handleBilling, handleWebhook } from "../../_lib/workspace/billing.js";
import { fail, json, jsonBody, limited } from "../../_lib/workspace/core.js";
import { billingConfig, workspaceFeatures } from "../../_lib/workspace/features.js";
import { handleNarration } from "../../_lib/workspace/narration.js";
import { handleOrg } from "../../_lib/workspace/org.js";
import { handlePackNotes } from "../../_lib/workspace/pack-notes.js";
import { stripeProvider } from "../../_lib/workspace/provider-stripe.js";
import { handleSourceImport } from "../../_lib/workspace/source-import.js";
import { handleStaff } from "../../_lib/workspace/staff.js";
import { handleSync } from "../../_lib/workspace/sync.js";

// First path segment, which is also the name of the feature that must be on, and the code that answers.
const ROUTES = {
  account: handleAccount,
  sync: handleSync,
  billing: handleBilling,
  org: handleOrg,
  staff: handleStaff,
  narrate: handleNarration,
};
/** A route whose feature has another name. */
const FEATURE = { narrate: "narration" };
const OPEN = { "pack-notes": handlePackNotes, source: handleSourceImport };

/** Enough for a full sync (60 weeks) several times over. */
const WRITES = 300;

async function route(context, { now, fetcher, provider }) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const path = [].concat(params.path || []);
  const [area, action = ""] = path;
  const features = workspaceFeatures(env, url);
  const read = request.method === "GET";
  if (path.length === 1 && area === "config" && read) return { status: 200, body: features };
  if (path.length > 2) return fail("not-found", 404);
  if (!["GET", "POST"].includes(request.method)) return fail("method", 405);

  const isOpen = path.length === 1 && Object.hasOwn(OPEN, area);
  const isMe = path.length === 1 && area === "me";
  if (!isOpen && !isMe && !Object.hasOwn(ROUTES, area)) return fail("not-found", 404);
  if (!isOpen && !features[isMe ? "account" : (FEATURE[area] ?? area)])
    return fail("unavailable", 404);

  const ctx = { env, db: env.WORKSPACE_DB, request, url, now, features, fetcher };
  if (features.billing) {
    ctx.provider = provider ?? stripeProvider({ config: billingConfig(env), fetcher });
    // The provider has no session and sends no Origin header: its signature over the raw body is checked instead.
    if (area === "billing" && action === "webhook") return handleWebhook(ctx);
  }
  if (!read && request.headers.get("Origin") !== url.origin) return fail("forbidden", 403);

  if (isOpen) {
    if (read) return fail("method", 405);
    if (area === "pack-notes" && !features.packNotes) return fail("unavailable", 404);
    const body = await jsonBody(request);
    return body ? OPEN[area]({ request, env, url, body, fetcher }) : fail("invalid-body");
  }
  const who = await whoIs(ctx);
  if (who.forbidden) return fail("adults-only", 403);
  ctx.teacherId = who.teacherId;
  if (isMe) return read ? me(ctx) : fail("method", 405);
  if (area !== "staff" && !ctx.teacherId) return fail("sign-in", 401);
  if (!read) {
    ctx.body = await jsonBody(request);
    if (!ctx.body) return fail("invalid-body");
    // Anyone can make an account, so what one account may write in ten minutes is bounded.
    if (ctx.teacherId && (await limited(ctx, "account-write", WRITES, undefined, ctx.teacherId)))
      return fail("slow-down", 429);
  }
  return ROUTES[area](ctx, action);
}

/** `provider` is injected by tests and the local preview only; a deployed request always builds the real adapter. */
export async function dispatchWorkspace(
  context,
  { now = Date.now(), fetcher = fetch, provider } = {},
) {
  try {
    const out = await route(context, { now, fetcher, provider });
    // Audio, and the meter's own refusals, are finished responses already.
    return out instanceof Response ? out : json(out.body, out.status);
  } catch {
    // Storage or provider trouble. Nothing about the request, the person or the provider's answer is logged.
    return json({ ok: false, error: "temporarily-unavailable" }, 503);
  }
}

// Session-cookie route: no CORS. The body stays unread here because the billing webhook verifies a signature over the
// raw bytes; every other area reads it through jsonBody(), which has its own cap.
export const onRequest = handler({
  methods: ["GET", "POST"],
  cors: false,
  parseBody: false,
  handle: (context) => dispatchWorkspace(context),
});
