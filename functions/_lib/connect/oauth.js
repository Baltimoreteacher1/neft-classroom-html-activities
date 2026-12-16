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
  // Both values come from Google and have a known form. Anything else would send teachers to a Google error page, so
  // sign-in stays unavailable until they are right.
  return (
    /^[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(env.CONNECT_GOOGLE_CLIENT_ID ?? "") &&
    (env.CONNECT_GOOGLE_CLIENT_SECRET?.length ?? 0) >= 20
  );
}

export function teacherSignupReady(env) {
  return Boolean(
    openSignup(env) || env.CONNECT_TEACHER_EMAILS?.trim() || env.CONNECT_TEACHER_DOMAINS?.trim(),
  );
}
/** Any Google account may sign in as a teacher. Only for a site where a teacher account opens nothing about students. */
export const openSignup = (env) => env.CONNECT_TEACHER_OPEN === "1" && !holdsStudents(env);
/** Connect's classroom parts: the ones that keep anything about a student or a family. */
const holdsStudents = (env) =>
  [
    "CONNECT_STUDENT",
    "CONNECT_FAMILY",
    "CONNECT_PROGRESS",
    "CONNECT_ASSIGNMENTS",
    "CONNECT_VOICE",
  ].some((name) => env[name] === "1");

const list = (value) =>
  (value || "")
    .toLowerCase()
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
/** `anyDomain`: the address is not used to decide anything, so one Google does not host is fine (identity is `sub`). */
export function profileFromGoogle(profile, { anyDomain = false } = {}) {
  if (typeof profile?.sub !== "string" || !/^[0-9]{1,64}$/.test(profile.sub)) return null;
  if (profile.email_verified !== true || typeof profile.email !== "string") return null;
  const email = profile.email.toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return null;
  const domain = email.split("@")[1];
  const hosted = typeof profile.hd === "string" ? profile.hd.toLowerCase() : "";
  if (!anyDomain && domain !== "gmail.com" && hosted !== domain) return null;
  // Google runs this mailbox, so the address itself can be trusted to say who this is.
  return {
    sub: profile.sub,
    email,
    hosted,
    googleMailbox: domain === "gmail.com" || hosted === domain,
  };
}

function permittedTeacher(env, profile) {
  return (
    openSignup(env) ||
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
/** Where a sign-in may return to. A fixed list: the address bar can never choose another place. */
const RETURN = {
  account: "/strategies/account/",
  classroom: "/connect/classroom/",
  family: "/connect/family/",
  admin: "/connect/admin/",
};
const RETURN_COOKIE = "__Host-tlp-connect-return";
/** Without a return place: the workspace account page, unless this site also runs the older classrooms. */
function home(env, request) {
  const name = request && env.CONNECT_ACCOUNTS === "1" ? requestCookie(request, RETURN_COOKIE) : "";
  if (Object.hasOwn(RETURN, name ?? "")) return RETURN[name];
  return holdsStudents(env) ? "/connect/" : RETURN.account;
}
const clearReturn = (request) =>
  requestCookie(request, RETURN_COOKIE) ? [cookie(RETURN_COOKIE, "", 0)] : [];
const failedCallback = (env, request) =>
  redirect(`${home(env, request)}?auth=failed`, [clearState(), ...clearReturn(request)]);

function decodeSegment(segment) {
  return JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(segment.replaceAll("-", "+").replaceAll("_", "/")), (letter) =>
        letter.charCodeAt(0),
      ),
    ),
  );
}

function validateIdToken(token, clientId, nonce, now, options) {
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
  return profileFromGoogle(claims, options);
}

const exchangeNonce = (verifier) => hash(`connect-oidc-nonce:${verifier}`);

async function providerProfile(ctx, code, { verifier, role }, fetcher) {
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
    // Workers refuse "error". "manual" never follows one either: a 3xx is not ok, so it is turned down below.
    redirect: "manual",
    signal: AbortSignal.timeout(8000),
  });
  if (!tokenResponse.ok) {
    // The status only: 401 means the client secret is wrong, 400 a code or address problem.
    console.warn(JSON.stringify({ connect: "google-token", status: tokenResponse.status }));
    return null;
  }
  // OIDC Core §3.1.3.7 permits TLS validation for the token received directly
  // from this fixed, HTTPS token endpoint. Tokens supplied by clients are never accepted.
  return validateIdToken(
    (await tokenResponse.json()).id_token,
    ctx.env.CONNECT_GOOGLE_CLIENT_ID,
    await exchangeNonce(verifier),
    ctx.now,
    { anyDomain: role === "teacher" && openSignup(ctx.env) },
  );
}

export async function handleOauth(ctx, action, fetcher = fetch) {
  const { request, url, db, env, now, features, session } = ctx;
  if (request.method !== "GET" || !googleReady(env)) return error("unavailable", 404);
  // High enough for a whole school signing in from one address. A browser came here by a link, so it gets a page back.
  if (await limited(ctx, `oauth-${action === "start" ? "start" : "callback"}`, 400))
    return failedCallback(env, request);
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
    const place = url.searchParams.get("return");
    return redirect(auth.href, [
      cookie(OAUTH_COOKIE, browser, 600),
      ...(Object.hasOwn(RETURN, place ?? "") ? [cookie(RETURN_COOKIE, place, 600)] : []),
    ]);
  }
  if (action !== "callback") return error("unavailable", 404);
  const state = url.searchParams.get("state");
  const browser = requestCookie(request, OAUTH_COOKIE);
  const code = url.searchParams.get("code");
  if (!isToken(state) || !isToken(browser) || !code || code.length > 2048)
    return failedCallback(env, request);
  const flow = await get(
    db,
    "DELETE FROM connect_oauth WHERE state_hash=? AND browser_hash=? AND expires_at>? RETURNING role, verifier",
    await hash(state),
    await hash(browser),
    now,
  );
  if (!flow || !features[flow.role]) return failedCallback(env, request);
  let profile;
  try {
    profile = await providerProfile(ctx, code, flow, fetcher);
  } catch (problem) {
    console.warn(JSON.stringify({ connect: "google-token", error: problem?.name || "Error" }));
    return failedCallback(env, request);
  }
  if (!profile || (flow.role === "teacher" && !permittedTeacher(env, profile)))
    return failedCallback(env, request);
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
  // The owner's workspace opens only for a session that proved an owner address just now (access.js requireOwner).
  const owner =
    env.CONNECT_ACCOUNTS === "1" &&
    flow.role === "teacher" &&
    profile.googleMailbox &&
    list(env.CONNECT_OWNER_EMAILS).includes(profile.email);
  await db.batch([
    ...(session ? [stmt(db, "DELETE FROM connect_session WHERE id=?", session.sessionId)] : []),
    next.statement,
    ...(owner
      ? [stmt(db, "INSERT INTO connect_owner_session VALUES (?,?)", next.sessionId, now)]
      : []),
  ]);
  return redirect(home(env, request), [clearState(), ...clearReturn(request), next.cookie]);
}
