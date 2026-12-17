// Loopback server that answers like thelanguagepage.com, from the source tree, for validate:lp-core-design.
//
// What it reproduces, and why each piece matters to the core-design gate:
//   - "/" is the ACCESS Practice Lab shell (functions/_lib/language-page.js: "/" -> { kind: "serve" }).
//   - Every HTML response goes through the REAL brandLabHtml(), which is where the student/teacher login bar
//     (.tlp-bar) is added on this host. Without it the login-bar check would watch a page production never sends.
//   - Front-layer clean URLs (/connect/classroom/ ...) resolve through the real frontRoute() to lp/<path>.
//   - Lab deep links fall back to the lab shell, as Pages does (functions/access-practice-lab/[[path]].js).
//   - /api/bcpss/* answers from the real handlers on the fallback seed, so the BCPSS teacher path can be walked.
// Anything else under /api/ is a 404, which the pages already handle (no network, no D1).
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = fileURLToPath(new URL("../..", import.meta.url));
let ROOT = HERE;
let isFrontPath;
let frontRoute;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
  ".mp3": "audio/mpeg",
};
const LAB = "/access-practice-lab";
const CONNECT_ENV = (origin) => ({
  CONNECT_ENABLED: "1",
  CONNECT_ORIGIN: origin,
  CONNECT_DB: {},
  CONNECT_PRIVACY_KEY: "x".repeat(32),
  CONNECT_GOOGLE_CLIENT_ID: "local-gate.apps.googleusercontent.com",
  CONNECT_GOOGLE_CLIENT_SECRET: "placeholder-not-a-secret-000",
  CONNECT_TEACHER: "1",
  CONNECT_ACCOUNTS: "1",
  CONNECT_TEACHER_OPEN: "1",
});

async function isFile(p) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}

/** Map a URL path to a file in the source tree (or null). */
async function locate(pathname) {
  if (pathname === "/") return join(ROOT, "access-practice-lab/index.html");
  if (isFrontPath(pathname)) {
    const r = frontRoute(pathname);
    if (r.kind === "page") return join(ROOT, `${r.asset.slice(1)}index.html`);
  }
  const rel = normalize(decodeURIComponent(pathname)).replace(/^[/\\]+/, "");
  const abs = join(ROOT, rel);
  if (abs !== ROOT.replace(/[/\\]$/, "") && !abs.startsWith(ROOT)) return null;
  for (const c of [abs, join(abs, "index.html"), join(ROOT, "public", rel)])
    if (await isFile(c)) return c;
  if ((pathname === LAB || pathname.startsWith(`${LAB}/`)) && !/\.[a-z0-9]+$/i.test(pathname))
    return join(ROOT, "access-practice-lab/index.html");
  return null;
}

const UNIT_API = /^\/api\/bcpss\/units\/([a-zA-Z0-9_-]{2,80})$/;
const UNIT_LESSONS_API = /^\/api\/bcpss\/units\/([a-zA-Z0-9_-]{2,80})\/lessons$/;
const LESSON_API = /^\/api\/bcpss\/lessons\/([a-z0-9-]{6,40})$/;

/**
 * @param {{ root?: string }} [o] root: another checkout of this repository to serve (a branch under review). Its own host
 *   functions (brandLabHtml, frontRoute, the BCPSS and Connect handlers) are loaded from it, so its login bar and routing
 *   are judged, not this tree's. Nothing is written to it.
 */
export async function startLpCoreServer({ root } = {}) {
  ROOT = root ? join(root, "/") : HERE;
  const mod = (rel) => import(pathToFileURL(join(ROOT, rel)).href);
  const { BCPSS_UNITS } = await mod("data/bcpss-curriculum-seed.mjs");
  const { getUnitDetail } = await mod("functions/_lib/bcpss/db.js");
  const { brandLabHtml } = await mod("functions/_lib/language-page.js");
  ({ frontRoute, isFrontPath } = await mod("functions/_lib/lp-front.js"));
  const { connectFeatures } = await mod("functions/api/connect/[[path]].js");
  const { onRequest: lessonRoute } = await mod("functions/api/bcpss/lessons/[lessonId].js");
  const { onRequest: unitLessonsRoute } = await mod(
    "functions/api/bcpss/units/[unitId]/lessons.js",
  );
  const details = new Map();
  const send = (res, status, type, body) => {
    res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
    res.end(body);
  };
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      const { pathname } = url;
      const handler = async (route, params) => {
        const r = await route({
          request: new Request(`http://127.0.0.1${pathname}`),
          params,
          env: {},
        });
        return send(res, r.status, r.headers.get("content-type") || TYPES[".json"], await r.text());
      };
      let m = UNIT_LESSONS_API.exec(pathname);
      if (m) return handler(unitLessonsRoute, { unitId: m[1] });
      m = LESSON_API.exec(pathname);
      if (m) return handler(lessonRoute, { lessonId: m[1] });
      m = UNIT_API.exec(pathname);
      if (m) {
        if (!details.has(m[1])) details.set(m[1], (await getUnitDetail({}, m[1])).detail || null);
        const d = details.get(m[1]);
        return d
          ? send(res, 200, TYPES[".json"], JSON.stringify(d))
          : send(res, 404, "text/plain", "no unit");
      }
      if (pathname === "/api/bcpss/units") {
        const g = url.searchParams.get("grade") || "";
        const s = url.searchParams.get("subject") || "";
        const units = BCPSS_UNITS.filter(
          (u) => (!g || String(u.grade) === g) && (!s || u.subject === s),
        );
        return send(res, 200, TYPES[".json"], JSON.stringify({ units }));
      }
      // What production answers while teacher sign-in is configured: the real feature switch, fed a placeholder env
      // shaped like a configured one (no secret, no database is ever touched; /api/connect/config only reads the env).
      if (pathname === "/api/connect/config") {
        const origin = `http://127.0.0.1:${server.address().port}`;
        const features = connectFeatures(CONNECT_ENV(origin), new URL(pathname, origin));
        return send(
          res,
          200,
          TYPES[".json"],
          JSON.stringify({ features, google: features.teacher || features.family }),
        );
      }
      // The production build bundles the bare "web-vitals" specifier; from source it would be a module error.
      if (pathname === "/assets/nt-web-vitals.js") {
        const src = String(await readFile(join(ROOT, "assets/nt-web-vitals.js")));
        return send(
          res,
          200,
          TYPES[".js"],
          src.replace(/from "web-vitals"/, 'from "/__web-vitals.js"'),
        );
      }
      if (pathname === "/__web-vitals.js") {
        return send(
          res,
          200,
          TYPES[".js"],
          await readFile(join(HERE, "node_modules/web-vitals/dist/web-vitals.js")),
        );
      }
      if (pathname.startsWith("/api/")) return send(res, 404, "application/json", "{}");
      const file = await locate(pathname);
      if (!file || !(file.startsWith(ROOT) || file.startsWith(ROOT + sep)))
        return send(res, 404, "text/plain", "not found");
      const type = TYPES[extname(file)] || "application/octet-stream";
      let body = await readFile(file);
      if (type.startsWith("text/html")) body = brandLabHtml(String(body), pathname);
      return send(res, 200, type, body);
    } catch {
      return send(res, 500, "text/plain", "error");
    }
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((ok) => server.close(ok)),
  };
}
