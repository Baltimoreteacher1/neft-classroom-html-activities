/**
 * Content-Security-Policy for the /bcpss-teachers/ pages.
 *
 * Served from the Pages middleware (not `_headers`): a per-response nonce cannot be written in a
 * static header file, and `_headers` rules combine across matching paths instead of overriding.
 *
 * Mode (default REPORT-ONLY): `env.BCPSS_CSP_MODE` = "off" | "report-only" | "enforce". When the
 * flag registry lands, its `csp_enforce` flag maps onto "enforce"; until then this env var or the
 * constant below is the single switch. Path to enforcement: docs/security/csp.md.
 *
 * Policy summary: everything same-origin (connect-src 'self' means no third-party calls from these
 * pages), scripts only from this origin or carrying the response nonce, no plugins, no foreign
 * <base> or form targets. style-src keeps 'unsafe-inline' because the pages style through inline
 * style attributes; that is documented debt, not an oversight.
 */

export const CSP_MODES = Object.freeze(["off", "report-only", "enforce"]);
export const DEFAULT_CSP_MODE = "report-only";
export const CSP_REPORT_PATH = "/api/csp-report";
const SCOPE_PREFIX = "/bcpss-teachers";

export function cspModeFor(env) {
  const mode = env?.BCPSS_CSP_MODE;
  return CSP_MODES.includes(mode) ? mode : DEFAULT_CSP_MODE;
}

export function newNonce() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export function buildCsp(nonce) {
  return [
    "default-src 'self'",
    // 'wasm-unsafe-eval' lets the self-hosted Rive runtime compile rive.wasm (the language studio coach and
    // other Rive hosts; docs/rive/README.md). It allows WebAssembly compilation only, not JS eval.
    `script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `report-uri ${CSP_REPORT_PATH}`,
  ].join("; ");
}

export function isBcpssPage(url) {
  const p = url.pathname;
  return p === SCOPE_PREFIX || p.startsWith(`${SCOPE_PREFIX}/`);
}

/** The one /bcpss-teachers/ page that may ask for the camera: the Home Echo panel's "Scan a code". */
const CAMERA_PAGE_RE = /^\/bcpss-teachers\/home-echo(?:\/(?:index\.html)?)?$/;
/** The site-wide policy from `_headers`, used when the static response did not carry one. */
const SITE_PERMISSIONS = "camera=(), microphone=(self), geolocation=(), payment=(), usb=()";

export const isCameraPage = (url) => CAMERA_PAGE_RE.test(url.pathname);

/**
 * The same Permissions-Policy with camera=(self) in place of the camera directive. Only the camera changes; the
 * browser still asks the teacher before the camera turns on. Same pattern as functions/lessons/_middleware.js.
 */
export function withCameraSelf(policy) {
  const rest = String(policy || SITE_PERMISSIONS)
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && !/^camera\s*=/i.test(part));
  return ["camera=(self)", ...rest].join(", ");
}

/**
 * Attach the CSP to a /bcpss-teachers/ HTML response. Anything else is returned untouched.
 * Inline <script> tags get the nonce when the Workers HTMLRewriter is available (it is not in Node tests).
 * In enforce mode a nonce is only valid for the response that carries it, so validators are dropped
 * and the page is not cached; report-only leaves caching alone.
 * The Home Echo panel (isCameraPage) also gets camera=(self) in its Permissions-Policy, in every mode.
 */
export function applyBcpssCsp(response, url, env) {
  const mode = cspModeFor(env);
  const camera = isCameraPage(url);
  if ((mode === "off" && !camera) || !isBcpssPage(url)) return response;
  if (response.status !== 200) return response;
  if (!(response.headers.get("content-type") || "").includes("text/html")) return response;

  const headers = new Headers(response.headers);
  if (camera) headers.set("Permissions-Policy", withCameraSelf(headers.get("Permissions-Policy")));
  if (mode === "off")
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  const nonce = newNonce();
  headers.set(
    mode === "enforce" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only",
    buildCsp(nonce),
  );
  let out = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  if (mode === "enforce") {
    out.headers.delete("etag");
    out.headers.delete("last-modified");
    out.headers.set("Cache-Control", "no-store");
  }
  const Rewriter = globalThis.HTMLRewriter;
  if (Rewriter) {
    out = new Rewriter()
      .on("script", { element: (el) => el.setAttribute("nonce", nonce) })
      .transform(out);
  }
  return out;
}
