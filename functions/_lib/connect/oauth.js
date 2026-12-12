import {
  base64url,
  cookie,
  error,
  get,
  hash,
  id,
  isToken,
  limited,
  OAUTH_COOKIE,
  privateHash,
  randomToken,
  requestCookie,
  run,
  sessionInsert,
  sha256,
  stmt,
} from "./core.js";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const CALLBACK = "/api/connect/auth/callback";

export function googleReady(env) {
  return Boolean(env.CONNECT_GOOGLE_CLIENT_ID && env.CONNECT_GOOGLE_CLIENT_SECRET);
}

export function teacherSignupReady(env) {
  return Boolean(env.CONNECT_TEACHER_EMAILS?.trim() || env.CONNECT_TEACHER_DOMAINS?.trim());
}

const list = (value) =>
  (value || "")
    .toLowerCase()
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
export function profileFromGoogle(profile) {
  if (typeof profile?.sub !== "string" || !/^[0-9]{1,64}$/.test(profile.sub)) return null;
  if (profile.email_verified !== true || typeof profile.email !== "string") return null;
  const email = profile.email.toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return null;
  const domain = email.split("@")[1];
  const hosted = typeof profile.hd === "string" ? profile.hd.toLowerCase() : "";
  if (domain !== "gmail.com" && hosted !== domain) return null;
  return { sub: profile.sub, email, hosted };
}

function permittedTeacher(env, profile) {
  return (
    list(env.CONNECT_TEACHER_EMAILS).includes(profile.email) ||
    Boolean(profile.hosted && list(env.CONNECT_TEACHER_DOMAINS).includes(profile.hosted))
  );
}

function redirect(location, cookies = []) {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
  });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(null, { status: 303, headers });
}

const callbackUrl = (url) => new URL(CALLBACK, url.origin).href;
const clearState = () => cookie(OAUTH_COOKIE, "", 0);
const failedCallback = () => redirect("/connect/?auth=failed", [clearState()]);

function decodeSegment(segment) {
  return JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(segment.replaceAll("-", "+").replaceAll("_", "/")), (letter) =>
        letter.charCodeAt(0),
      ),
    ),
  );
}

function validateIdToken(token, clientId, nonce, now) {
  if (
    typeof token !== "string" ||
    token.length > 10000 ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)
  )
    return null;
  const [header, payload] = token.split(".");
  if (decodeSegment(header)?.alg !== "RS256") return null;
  const claims = decodeSegment(payload);
  const seconds = Math.floor(now / 1000);
  if (
    !["https://accounts.google.com", "accounts.google.com"].includes(claims?.iss) ||
    claims.aud !== clientId ||
    (claims.azp && claims.azp !== clientId) ||
    claims.nonce !== nonce ||
    !Number.isSafeInteger(claims.exp) ||
    claims.exp <= seconds ||
    !Number.isSafeInteger(claims.iat) ||
    claims.iat > seconds + 60 ||
    claims.iat < seconds - 600
  )
    return null;
  return profileFromGoogle(claims);
}

const exchangeNonce = (verifier) => hash(`connect-oidc-nonce:${verifier}`);

async function providerProfile(ctx, code, verifier, fetcher) {
  const tokenResponse = await fetcher(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      client_id: ctx.env.CONNECT_GOOGLE_CLIENT_ID,
      client_secret: ctx.env.CONNECT_GOOGLE_CLIENT_SECRET,
      redirect_uri: callbackUrl(ctx.url),
    }),
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!tokenResponse.ok) return null;
  // OIDC Core §3.1.3.7 permits TLS validation for the token received directly
  // from this fixed, HTTPS token endpoint. Tokens supplied by clients are never accepted.
  return validateIdToken(
    (await tokenResponse.json()).id_token,
    ctx.env.CONNECT_GOOGLE_CLIENT_ID,
    await exchangeNonce(verifier),
    ctx.now,
  );
}

export async function handleOauth(ctx, action, fetcher = fetch) {
  const { request, url, db, env, now, features, session } = ctx;
  if (request.method !== "GET" || !googleReady(env)) return error("unavailable", 404);
  if (await limited(ctx, "oauth", 80)) return error("try-later", 429);
  if (action === "start") {
    const role = url.searchParams.get("role");
    if (!(role === "teacher" || role === "family") || !features[role]) {
      return error("unavailable", 404);
    }
    const state = randomToken();
    const browser = randomToken();
    const verifier = randomToken();
    await run(
      db,
      "INSERT INTO connect_oauth VALUES (?,?,?,?,?)",
      await hash(state),
      await hash(browser),
      role,
      verifier,
      now + 600_000,
    );
    const auth = new URL(AUTH_URL);
    auth.search = new URLSearchParams({
      client_id: env.CONNECT_GOOGLE_CLIENT_ID,
      redirect_uri: callbackUrl(url),
      response_type: "code",
      scope: "openid email",
      prompt: "select_account",
      state,
      nonce: await exchangeNonce(verifier),
      code_challenge: base64url(await sha256(verifier)),
      code_challenge_method: "S256",
    });
    return redirect(auth.href, [cookie(OAUTH_COOKIE, browser, 600)]);
  }
  if (action !== "callback") return error("unavailable", 404);
  const state = url.searchParams.get("state");
  const browser = requestCookie(request, OAUTH_COOKIE);
  const code = url.searchParams.get("code");
  if (!isToken(state) || !isToken(browser) || !code || code.length > 2048) return failedCallback();
  const flow = await get(
    db,
    "DELETE FROM connect_oauth WHERE state_hash=? AND browser_hash=? AND expires_at>? RETURNING role, verifier",
    await hash(state),
    await hash(browser),
    now,
  );
  if (!flow || !features[flow.role]) return failedCallback();
  let profile;
  try {
    profile = await providerProfile(ctx, code, flow.verifier, fetcher);
  } catch {
    return failedCallback();
  }
  if (!profile || (flow.role === "teacher" && !permittedTeacher(env, profile)))
    return failedCallback();
  const emailHash = await privateHash(env, "connect-email", profile.email);
  const adult = await get(
    db,
    `INSERT INTO connect_adult(id,role,google_sub,email_hash,created_at) VALUES (?,?,?,?,?)
     ON CONFLICT(role,google_sub) DO UPDATE SET email_hash=excluded.email_hash RETURNING id`,
    id(),
    flow.role,
    profile.sub,
    emailHash,
    now,
  );
  const next = await sessionInsert(db, flow.role, adult.id, now);
  await db.batch(
    session
      ? [stmt(db, "DELETE FROM connect_session WHERE id=?", session.sessionId), next.statement]
      : [next.statement],
  );
  return redirect("/connect/", [clearState(), next.cookie]);
}
