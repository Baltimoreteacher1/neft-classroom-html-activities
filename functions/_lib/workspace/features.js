// Which parts of /api/workspace/* exist for this request. Every switch is off unless its variable is exactly "1".
// Billing, plan limits and staff grants also refuse to exist in production, whatever the variables say. Accounts, saved weeks
// and teams are free for every teacher there (decided 2026-12-16), so entitlements stay off and nothing is metered. See docs/language-page/teacher-workspace/membership.md.
import { connectFeatures } from "../../api/connect/[[path]].js";
import { voiceAvailable } from "../connect/voice.js";
import { PLANS } from "./benefits.js";

/** "local" or "staging"; anything else, and nothing at all, is production. */
export const runtimeOf = (env) =>
  ["local", "staging"].includes(env.WORKSPACE_ENV) ? env.WORKSPACE_ENV : "production";

/** The server's own plan list: plan id -> price id. Null unless every value is a test-mode one. */
export function billingConfig(env) {
  if (runtimeOf(env) === "production") return null;
  const secretKey = env.WORKSPACE_STRIPE_SECRET_KEY;
  const webhookSecret = env.WORKSPACE_STRIPE_WEBHOOK_SECRET;
  if (!/^(sk|rk)_test_[A-Za-z0-9_]+$/.test(secretKey || "")) return null;
  if (!/^whsec_[A-Za-z0-9+/=_-]{16,}$/.test(webhookSecret || "")) return null;
  const prices = {};
  for (const [plan, { priceEnv }] of Object.entries(PLANS)) {
    if (!priceEnv) continue;
    if (!/^price_[A-Za-z0-9_]+$/.test(env[priceEnv] || "")) return null;
    prices[plan] = env[priceEnv];
  }
  return { secretKey, webhookSecret, prices };
}

export function workspaceFeatures(env, url) {
  const enabled = Boolean(
    env.WORKSPACE_ENABLED === "1" &&
      env.WORKSPACE_ORIGIN === url.origin &&
      env.WORKSPACE_DB &&
      env.WORKSPACE_PRIVACY_KEY?.length >= 32,
  );
  // Connect's adult teacher session is the only sign-in. Without it there is no account to speak of.
  const account = enabled && Boolean(connectFeatures(env, url).teacher);
  const preview = enabled && runtimeOf(env) !== "production";
  return {
    account,
    sync: account && env.WORKSPACE_SYNC === "1",
    entitlements: account && preview && env.WORKSPACE_ENTITLEMENTS === "1",
    billing:
      account && preview && env.WORKSPACE_BILLING_SANDBOX === "1" && Boolean(billingConfig(env)),
    org: account && env.WORKSPACE_TEAMS === "1",
    staff:
      account &&
      preview &&
      env.WORKSPACE_STAFF_GRANTS === "1" &&
      env.WORKSPACE_STAFF_SECRET?.length >= 32,
    // Narrate my text: a paid provider call per character. Preview only, and only where allowances are enforced, so a
    // production deploy can never reach the provider from here whatever is set. Needs Connect's voice path configured.
    narration:
      account &&
      preview &&
      env.WORKSPACE_ENTITLEMENTS === "1" &&
      env.WORKSPACE_NARRATION === "1" &&
      voiceAvailable(env),
    // Sample answers for approved packs. A student could call this route, so it waits for its own decision.
    packNotes: env.WORKSPACE_PACK_NOTES === "1",
    sourceImport: env.WORKSPACE_SOURCE_IMPORT === "1",
  };
}
