// Source scanner and checker behind data/data-map.json (the one source of truth for what the site collects, sends and
// keeps). Pure functions over `{ path: text }` maps so the negative-control tests drive the same code the gate runs.
//
//   scanServer(files)  server-side storage writes, AI calls and cross-origin hosts in functions/, workers/,
//                      results-worker/, lti-worker/ and the other apps' functions/ folders
//   scanClient(files)  cross-origin request hosts and /api/<route> calls in shipped client JS, HTML and CSS
//   checkDataMap(map, scans, ctx)  every finding must sit in a flow that declares it; every flow must be complete
//
// Findings carry a `kind`: d1-write, kv-write, r2-write, ai-call, host (cross-origin request) or api-route.
// A flow covers a finding when the file is in the flow's `sources` and the flow `covers` the kind (or, for hosts,
// lists the host in `hosts`; for api-route, lists the route in `routes`).

export const SERVER_DIRS = ["functions", "workers", "results-worker/src", "lti-worker/src"];
// Other apps that carry their own Pages Functions folder or their own Worker (live rooms, planner sync).
export const SERVER_APP_RE =
  /^(?:[a-z0-9-]+\/functions\/|(?:focus|shai)-school\/sync-worker\/src\/|games-live\/|workbench-live\/)/;
export const MIGRATION_DIRS = [
  "migrations",
  "results-worker/migrations",
  "lti-worker/migrations",
  "migrations-connect",
  "tools/lp/workspace/migrations",
];

export const GENERATED_PAGE = "about/data-map/index.html";
const isTest = (f) => /\.test\.(m?js|cjs)$/.test(f);

export const isServerFile = (f) =>
  /\.(m?js|cjs)$/.test(f) &&
  !isTest(f) &&
  (SERVER_DIRS.some((d) => f.startsWith(`${d}/`)) || SERVER_APP_RE.test(f));

const D1_WRITE =
  /\b(?:INSERT\s+(?:OR\s+\w+\s+)?INTO|UPDATE\s+[A-Za-z_]\w*\s+SET|DELETE\s+FROM|CREATE\s+TABLE|DROP\s+TABLE|ALTER\s+TABLE|REPLACE\s+INTO)\b/;
const KV_WRITE =
  /\b[A-Za-z_.]*(?:KV|PLAN_DOCS|DOWNLOADS|BUCKET|kv)\w*\.(?:put|delete)\(|\bstorage\.(?:put|delete)\(/;
const R2_WRITE = /\b[A-Za-z_.]*(?:DOWNLOADS|BUCKET|R2|bucket)\w*\.(?:put|delete)\(/;
const AI_CALL =
  /\benv\.AI\b|\.AI\.run\b|api\.anthropic\.com|generativelanguage\.googleapis\.com|api\.openai\.com|\bcallModel\b/;
const HOST = /(?:https?|wss?):\/\/([a-z0-9][a-z0-9.-]*\.[a-z]{2,})(?=[/:"'`\s)?#]|$)/gi;

/** Hosts that name a standard, a namespace, a documentation page or one of this site's own origins: never a request. */
export const NEUTRAL_HOSTS = Object.freeze(
  new Set([
    "www.w3.org",
    "schema.org",
    "schemas.openxmlformats.org",
    "schemas.microsoft.com",
    "purl.org",
    "purl.imsglobal.org",
    "www.imsglobal.org",
    "www.imsproject.org",
    "www.adlnet.org",
    "www.idpf.org",
    "www.sitemaps.org",
    "example.com",
    "lab.invalid",
    "x.invalid",
    "eduwonderlab.com",
    "www.eduwonderlab.com",
    "noam.eduwonderlab.com",
    "thelanguagepage.com",
    "localhost",
    "127.0.0.1",
  ]),
);

const INTERNAL_HOST_RE = /\.internal$/;

function lineOf(text, index) {
  let n = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

function addFinding(out, kind, file, line, detail) {
  out.push({ kind, file, line, detail });
}

export function scanServer(files) {
  const out = [];
  for (const [file, text] of Object.entries(files)) {
    if (!isServerFile(file)) continue;
    const m = D1_WRITE.exec(text);
    if (m && /\.(?:prepare|exec|batch)\(|prepare\s*\(|\bdb\b|\bDB\b/.test(text))
      addFinding(out, "d1-write", file, lineOf(text, m.index), m[0].replace(/\s+/g, " "));
    const r2 = R2_WRITE.exec(text);
    if (r2 && /DOWNLOADS|BUCKET|R2\b|bucket/.test(r2[0]) && !/\bbuckets\b/.test(r2[0]))
      addFinding(out, "r2-write", file, lineOf(text, r2.index), r2[0]);
    const kv = KV_WRITE.exec(text);
    if (kv && !/DOWNLOADS|BUCKET/.test(kv[0]))
      addFinding(out, "kv-write", file, lineOf(text, kv.index), kv[0]);
    const ai = AI_CALL.exec(text);
    if (ai) addFinding(out, "ai-call", file, lineOf(text, ai.index), ai[0]);
    const seen = new Set();
    for (const h of text.matchAll(HOST)) {
      const host = h[1].toLowerCase();
      if (NEUTRAL_HOSTS.has(host) || INTERNAL_HOST_RE.test(host) || seen.has(host)) continue;
      seen.add(host);
      addFinding(out, "host", file, lineOf(text, h.index), host);
    }
  }
  return out;
}

// ---- client side -----------------------------------------------------------------------------------------------
const CLIENT_SKIP_DIR =
  /^(tools|scripts|docs|functions|tests|node_modules|dist|workers|results-worker|lti-worker|migrations|reports|data|schemas|db|\.github|\.githooks|canvas-packages|android|ios|mobile)\//;
export const isClientFile = (f) =>
  /\.(html?|m?js|css)$/.test(f) &&
  !CLIENT_SKIP_DIR.test(f) &&
  f !== GENERATED_PAGE && // the page is rendered from the map, so scanning it would only read the map back
  !SERVER_APP_RE.test(f) &&
  !/\.test\.|(^|\/)vendor\/|\.min\.|\.map$|_next\/static|\/node_modules\//.test(f);

const TAG = /<(script|link|iframe|img|video|audio|source|embed|object|form|track)\b[^>]*>/gi;
const TAG_ATTR =
  /\b(?:src|href|action|data|srcset|poster)\s*=\s*["']\s*(?:https?:)?\/\/([a-z0-9][a-z0-9.-]*\.[a-z]{2,})/gi;
// A host literal on a line like this is a request, a loaded resource or an embed. A line that is only a link the user
// clicks (anchor, href, window.open) is not.
const REQUEST_CONTEXT =
  /fetch\w*\(|sendBeacon|XMLHttpRequest|importScripts|import\(|\bimport\b|\.src\s*=|\bsrc:|\bsrc=|new Image|url\(|@import|WebSocket|EventSource|loadScript|createElement\(|new Audio|\bposter\b|iframe|\bendpoint|\bAPI_(?:BASE|URL)|BASE_URL|apiBase|_SRC\b|_URL\b|_HOST\b|\.workers\.dev|\.pages\.dev|remoteHost|requestUrl|configUrl|\bimg\b/i;
const NAVIGATION = /<a\s|\bhref\b|window\.open|target\s*=/i;
const API_ROUTE = /["'`](\/api\/[a-z0-9_-]+)/g;

export function scanClient(files) {
  const out = [];
  for (const [file, text] of Object.entries(files)) {
    if (!isClientFile(file)) continue;
    const html = /\.html?$/.test(file);
    const body = html ? text.replace(/<!--[\s\S]*?-->/g, "") : text;
    const seen = new Set();
    const push = (host, detail) => {
      if (NEUTRAL_HOSTS.has(host) || seen.has(host)) return;
      seen.add(host);
      addFinding(out, "host", file, 0, `${host} (${detail})`);
    };
    if (html) {
      for (const tag of body.matchAll(TAG))
        for (const a of tag[0].matchAll(TAG_ATTR))
          push(a[1].toLowerCase(), `<${tag[1].toLowerCase()}>`);
    }
    for (const line of body.split("\n")) {
      if (line.length > 40000 || !REQUEST_CONTEXT.test(line)) continue;
      if (NAVIGATION.test(line) && !/fetch\w*\(|sendBeacon|XMLHttpRequest/.test(line)) continue;
      for (const h of line.matchAll(HOST)) push(h[1].toLowerCase(), "request");
    }
    const routes = new Set();
    for (const r of text.matchAll(API_ROUTE)) routes.add(r[1]);
    for (const route of routes) addFinding(out, "api-route", file, 0, route);
  }
  return out;
}

// ---- the checker ------------------------------------------------------------------------------------------------
export const CHANNELS = Object.freeze(["device", "server", "ai", "third-party"]);
export const AUDIENCES = Object.freeze(["student", "teacher", "family", "anonymous"]);
const REQUIRED = [
  "id",
  "title",
  "channel",
  "summary",
  "audience",
  "dataClasses",
  "leavesDevice",
  "processor",
  "destination",
  "retention",
  "deletion",
  "consent",
  "sources",
];

const cleanHost = (detail) => detail.split(" ")[0];
const routeMatches = (declared, route) => route === declared || route.startsWith(`${declared}/`);

/**
 * @param map      parsed data/data-map.json
 * @param scans    { server: Finding[], client: Finding[] }
 * @param ctx      { exists(path): boolean, knownTables: Set<string>, deviceFields: Set<string> }
 * @returns string[] problems (empty when the map is complete and truthful about the scan)
 */
export function checkDataMap(map, scans, ctx) {
  const errors = [];
  const flows = map.flows || [];
  const ignored = new Set(Object.keys(map.ignoredHosts || {}));
  if (!flows.length) errors.push("data map has no flows");

  const ids = new Set();
  for (const f of flows) {
    const at = `flow ${f.id || "(no id)"}`;
    if (ids.has(f.id)) errors.push(`${at}: duplicate id`);
    ids.add(f.id);
    for (const k of REQUIRED) {
      const v = f[k];
      const empty =
        v == null || v === "" || (Array.isArray(v) && v.length === 0 && k !== "dataClasses");
      if (empty && typeof v !== "boolean") errors.push(`${at}: missing ${k}`);
    }
    if (f.channel && !CHANNELS.includes(f.channel))
      errors.push(`${at}: unknown channel ${f.channel}`);
    for (const a of f.audience || [])
      if (!AUDIENCES.includes(a)) errors.push(`${at}: unknown audience ${a}`);
    for (const k of ["retention", "deletion"]) {
      const v = f[k];
      if (v && (typeof v.summary !== "string" || v.summary.length < 12))
        errors.push(`${at}: ${k}.summary must say what the code does today`);
    }
    for (const s of f.sources || [])
      if (!ctx.exists(s)) errors.push(`${at}: source file does not exist: ${s}`);
    for (const t of f.tables || [])
      if (!ctx.knownTables.has(t)) errors.push(`${at}: unknown D1 table ${t}`);
    for (const d of f.inventoryFields || [])
      if (!ctx.deviceFields.has(d))
        errors.push(`${at}: ${d} is not an annotated device key in the inventory`);
    if (f.channel === "device" && f.leavesDevice === true && !f.caveat)
      errors.push(`${at}: a device flow that leaves the device needs a caveat saying when`);
  }

  const covered = (finding, flow) => {
    if (!(flow.sources || []).includes(finding.file)) return false;
    if (finding.kind === "host") return (flow.hosts || []).includes(cleanHost(finding.detail));
    if (finding.kind === "api-route") return false;
    return (flow.covers || []).includes(finding.kind);
  };
  for (const finding of [...scans.server, ...scans.client]) {
    if (finding.kind === "api-route") {
      if (!flows.some((f) => (f.routes || []).some((r) => routeMatches(r, finding.detail))))
        errors.push(`UNDECLARED route ${finding.detail} called from ${finding.file}`);
      continue;
    }
    if (finding.kind === "host" && ignored.has(cleanHost(finding.detail))) continue;
    if (!flows.some((f) => covered(finding, f)))
      errors.push(
        `UNDECLARED ${finding.kind} ${finding.detail} in ${finding.file}${finding.line ? `:${finding.line}` : ""}: add the file to a flow's sources (covers: ["${finding.kind}"]${finding.kind === "host" ? `, hosts: ["${cleanHost(finding.detail)}"]` : ""}) in data/data-map.json`,
      );
  }

  const declaredTables = new Set(flows.flatMap((f) => f.tables || []));
  for (const t of ctx.knownTables)
    if (!declaredTables.has(t)) errors.push(`UNDECLARED D1 table ${t}: no flow lists it in tables`);
  for (const [h, reason] of Object.entries(map.ignoredHosts || {}))
    if (!reason || reason.length < 20)
      errors.push(`ignoredHosts.${h}: needs a reason of 20+ characters`);
  return errors;
}
