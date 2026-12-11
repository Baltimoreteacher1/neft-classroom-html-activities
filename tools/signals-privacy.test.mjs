/* The privacy design of the activity signals, asserted rather than promised (docs/language-page/privacy.md,
 * "Activity counts"): the schema cannot hold an identifier, the client sends nothing when it must not, the code
 * never reaches for an identifier, and the allow-list is current and leaves writing out. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import test from "node:test";
import { ACTIVITY_IDS } from "../functions/_lib/signals/allowlist.generated.js";
import { ACTIVITY_ID_RE, EVENTS, OPT_OUT_KEY } from "../shared/signals/vocab.js";
import { build } from "./generate-signal-allowlist.mjs";
import { freshDb, ROOT } from "./privacy-d1-fake.mjs";

const read = (f) => readFileSync(join(ROOT, f), "utf8");

// ---- schema ----------------------------------------------------------------------------------

test("schema: exactly the counter columns, nothing that could name a person, device, class or moment", () => {
  const sqlite = freshDb();
  const cols = (table) =>
    sqlite
      .prepare(`PRAGMA table_info(${table})`)
      .all()
      .map((c) => c.name);
  assert.deepEqual(cols("activity_signal"), ["activity_id", "event", "step", "day", "n"]);
  assert.deepEqual(cols("activity_signal_week"), ["activity_id", "event", "step", "week", "n"]);
  const forbidden =
    /(^|_)(ip|ua|agent|cookie|token|session|user|student|class|code|name|alias|text|note|comment|email|time|ts|created|updated|device|fingerprint|referrer|path|url|header)(_|$)/;
  for (const t of ["activity_signal", "activity_signal_week"])
    for (const c of cols(t))
      assert.equal(forbidden.test(c), false, `${t}.${c} looks like an identifier`);
});

test("schema: the primary key is the whole counter key, so no row can be tied to a visit", () => {
  const sqlite = freshDb();
  const pk = (t) =>
    sqlite
      .prepare(`PRAGMA table_info(${t})`)
      .all()
      .filter((c) => c.pk)
      .map((c) => c.name);
  assert.deepEqual(pk("activity_signal"), ["activity_id", "event", "step", "day"]);
  assert.deepEqual(pk("activity_signal_week"), ["activity_id", "event", "step", "week"]);
});

test("schema: events and buckets are constrained in the database too", () => {
  const sqlite = freshDb();
  const ins = (event, step) =>
    sqlite
      .prepare("INSERT INTO activity_signal VALUES ('lp:x', ?, ?, '2026-12-01', 1)")
      .run(event, step);
  assert.throws(() => ins("click", 0));
  assert.throws(() => ins("start", 10));
  assert.throws(() => ins("start", -1));
  ins("start", 0);
});

test("migration 0024 is additive and idempotent: IF NOT EXISTS everywhere, no drops, alters or deletes", () => {
  const sql = read("migrations/0024_activity_signal.sql").replace(/--.*$/gm, "");
  assert.equal(/\b(DROP|ALTER|DELETE|UPDATE|INSERT)\b/i.test(sql), false);
  const creates = sql.match(/CREATE\s+(?:UNIQUE\s+)?(?:TABLE|INDEX)\b[^;]*/gi) || [];
  assert.ok(creates.length >= 3);
  for (const c of creates) assert.match(c, /IF NOT EXISTS/i, c.slice(0, 60));
  const db = freshDb();
  db.exec(read("migrations/0024_activity_signal.sql")); // applying it a second time must not fail
});

// ---- allow-list ------------------------------------------------------------------------------

test("allow-list: current, well formed, and without writing activities", async () => {
  assert.equal(
    read("functions/_lib/signals/allowlist.generated.js"),
    await build(),
    "run node tools/generate-signal-allowlist.mjs",
  );
  for (const id of ACTIVITY_IDS) assert.match(id, ACTIVITY_ID_RE, id);
  const labIndex = JSON.parse(read("access-practice-lab/content/index.json"));
  const writing = [];
  const walk = (node, domain) => {
    if (Array.isArray(node)) {
      if (typeof node[0] === "string" && typeof node[1] === "string" && node.length >= 3) {
        if (domain === "Writing") writing.push(node[0]);
      } else for (const x of node) walk(x, domain);
    } else if (node && typeof node === "object")
      for (const [k, v] of Object.entries(node))
        walk(v, ["Listening", "Reading", "Speaking", "Writing"].includes(k) ? k : domain);
  };
  walk(labIndex.bands, "");
  assert.ok(writing.length > 50, "the fixture check found the writing activities");
  for (const id of writing)
    assert.equal(
      ACTIVITY_IDS.has(`lab:${id}`),
      false,
      `writing activity ${id} must not be counted`,
    );
  assert.ok(
    [...ACTIVITY_IDS].some((id) => id.startsWith("lp:")) &&
      [...ACTIVITY_IDS].some((id) => id.startsWith("lab:")) &&
      [...ACTIVITY_IDS].some((id) => id.startsWith("cycle:")),
  );
  assert.equal(
    [...ACTIVITY_IDS].some((id) => /^lp:.*-writing-/.test(id)),
    false,
  );
});

// ---- code never reaches for an identifier ----------------------------------------------------

const SOURCES = [
  "shared/signals/client.js",
  "shared/signals/vocab.js",
  ...["functions/api/signals", "functions/_lib/signals"].flatMap((d) =>
    readdirSync(join(ROOT, d))
      .filter((f) => f.endsWith(".js") && !f.endsWith(".generated.js"))
      .map((f) => `${d}/${f}`),
  ),
];
const stripComments = (s) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

test("signals code never reads or stores an address, user agent, cookie or generated id", () => {
  const banned =
    /document\.cookie|set-cookie|user-agent|userAgent|CF-Connecting-IP|X-Forwarded-For|clientIp|x-real-ip|randomUUID|getRandomValues|Math\.random|sessionStorage|indexedDB|fingerprint|\bnavigator\.(?:userAgent|language|platform)\b/i;
  for (const f of SOURCES)
    assert.equal(
      banned.test(stripComments(read(f))),
      false,
      `${relative(ROOT, join(ROOT, f))} touches an identifier`,
    );
});

test("the only thing the client writes to storage is the opt-out switch", () => {
  const code = stripComments(read("shared/signals/client.js"));
  const writes = [...code.matchAll(/localStorage\.(setItem|removeItem)\(\s*([A-Za-z_"'.]+)/g)].map(
    (m) => m[2],
  );
  assert.ok(writes.length >= 1);
  for (const key of writes) assert.equal(key, "OPT_OUT_KEY");
  assert.equal(OPT_OUT_KEY, "ewl.signals.off");
});

// ---- client behaviour with fake browser globals ----------------------------------------------

function browser({
  path = "/practice/grades-2-3/reading/how-seeds-travel/",
  host = "thelanguagepage.com",
  gpc,
  dnt,
  stored = {},
} = {}) {
  const sent = [];
  const writes = [];
  const store = { ...stored };
  const set = (name, value) =>
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  set("navigator", {
    globalPrivacyControl: gpc,
    doNotTrack: dnt,
    sendBeacon: (url, blob) => {
      sent.push({ url, blob });
      return true;
    },
  });
  set("location", { pathname: path, hostname: host });
  set("localStorage", {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => {
      writes.push(["set", k, v]);
      store[k] = String(v);
    },
    removeItem: (k) => {
      writes.push(["remove", k]);
      delete store[k];
    },
  });
  set("fetch", async () => {
    throw new Error("fetch is only the beacon fallback");
  });
  return { sent, writes };
}
const LP = "lp:grades-2-3-reading-1";
const client = await import("../shared/signals/client.js");
const bodyOf = async (m) => JSON.parse(await m.blob.text());

test("client: a visit is sent as one small batch of [id, event, step] triples and nothing else", async () => {
  const b = browser();
  client.setOptOut(false);
  b.writes.length = 0;
  const v = client.trackActivity(LP);
  v.step(client.bucketOf(2, 5));
  v.hint();
  v.complete();
  client.flush();
  assert.equal(b.sent.length, 1);
  assert.equal(b.sent[0].url, "/api/signals/event");
  const body = await bodyOf(b.sent[0]);
  assert.deepEqual(Object.keys(body), ["events"]);
  assert.deepEqual(body.events, [
    [LP, "start", 0],
    [LP, "step", 4],
    [LP, "hint", 4],
    [LP, "complete", 9],
  ]);
  assert.deepEqual(b.writes, [], "a normal visit writes nothing to storage");
});

test("client: leaving without finishing sends a quit at the bucket reached; finishing sends none", async () => {
  const b = browser();
  client.setOptOut(false);
  const v = client.trackActivity(LP);
  v.step(3);
  client.endAll();
  const events = (await bodyOf(b.sent.at(-1))).events;
  assert.deepEqual(events.at(-1), [LP, "quit", 3]);
  const b2 = browser();
  const w = client.trackActivity(LP);
  w.complete();
  client.endAll();
  assert.equal(
    (await bodyOf(b2.sent.at(-1))).events.some((e) => e[1] === "quit"),
    false,
  );
});

test("client: opt-out, Global Privacy Control, Do Not Track and private pages send nothing at all", () => {
  const cases = {
    "opted out on this device": { stored: { [OPT_OUT_KEY]: "1" } },
    "Global Privacy Control": { gpc: true },
    "Do Not Track": { dnt: "1" },
    "teacher hub": { path: "/access-teacher/predictive/" },
    "bcpss teachers": { path: "/bcpss-teachers/studio/" },
    "family page": { path: "/family/bcpss" },
    "lab family": { path: "/access-practice-lab/family-start" },
    "lab writing": { path: "/access-practice-lab/write" },
    "class page": { path: "/access-practice-lab/class" },
    "writing lab": { path: "/bcpss-teachers/writing-lab/" },
    "eduwonderlab.com": { host: "eduwonderlab.com" },
  };
  for (const [name, opts] of Object.entries(cases)) {
    client.setOptOut(false);
    const b = browser(opts);
    const v = client.trackActivity(LP);
    v.step(4);
    v.hint();
    v.complete();
    client.endAll();
    client.flush();
    assert.equal(b.sent.length, 0, `${name}: a request was sent`);
  }
});

test("client: pressing off stops what is queued and is the only storage write; pressing on removes it", () => {
  const b = browser();
  client.setOptOut(false);
  b.writes.length = 0;
  const v = client.trackActivity(LP);
  v.step(4);
  client.setOptOut(true);
  client.flush();
  assert.equal(b.sent.length, 0, "events queued before opting out are discarded, not sent");
  assert.deepEqual(b.writes, [["set", OPT_OUT_KEY, "1"]]);
  assert.equal(client.trackActivity(LP).complete(), undefined);
  client.flush();
  assert.equal(b.sent.length, 0);
  client.setOptOut(false);
  assert.deepEqual(b.writes.at(-1), ["remove", OPT_OUT_KEY]);
});

test("client: ids outside the vocabulary are never queued, and a request never exceeds 20 events", async () => {
  const b = browser();
  client.setOptOut(false);
  client.trackActivity("teacher:secret").complete();
  client.trackActivity("lp:has space").complete();
  client.flush();
  assert.equal(b.sent.length, 0);
  const ids = [...ACTIVITY_IDS].slice(0, 30);
  for (const id of ids) client.trackActivity(id).step(2);
  client.endAll();
  for (const m of b.sent) assert.ok((await bodyOf(m)).events.length <= 20);
  assert.ok(b.sent.length >= 3);
  assert.deepEqual([...EVENTS], ["start", "step", "hint", "complete", "quit"]);
});

// ---- explicit opt-in totals (reportOptIn, OPT_IN_IDS) -----------------------------------------

const ECHO_ID = "lp:home-echo";
const ECHO_PAGE = "/bcpss-teachers/home-echo/";
const click = { isTrusted: true };

test("opt-in: the only opt-in id is lp:home-echo, on the Home Echo panel, and it is on the allow-list", async () => {
  const { OPT_IN_IDS } = await import("../shared/signals/vocab.js");
  assert.deepEqual(OPT_IN_IDS, { [ECHO_ID]: ECHO_PAGE });
  assert.ok(ACTIVITY_IDS.has(ECHO_ID));
});

test("opt-in: a trusted press on the panel sends n complete events and nothing else, capped at 20", async () => {
  for (const path of [ECHO_PAGE, "/bcpss-teachers/home-echo", `${ECHO_PAGE}index.html`]) {
    client.setOptOut(false);
    const b = browser({ path });
    b.writes.length = 0;
    assert.deepEqual(client.reportOptIn(ECHO_ID, 3, click), { sent: 3, reason: "" }, path);
    assert.equal(b.sent.length, 1);
    const body = await bodyOf(b.sent[0]);
    assert.deepEqual(Object.keys(body), ["events"]);
    assert.deepEqual(body.events, Array(3).fill([ECHO_ID, "complete", 9]));
    assert.deepEqual(b.writes, [], "reporting writes nothing to storage");
  }
  const b = browser({ path: ECHO_PAGE });
  assert.deepEqual(client.reportOptIn(ECHO_ID, 500, click), { sent: 20, reason: "" });
  assert.equal((await bodyOf(b.sent[0])).events.length, 20);
  assert.deepEqual(client.reportOptIn(ECHO_ID, 0, click), { sent: 0, reason: "none" });
  assert.deepEqual(client.reportOptIn(ECHO_ID, -4, click), { sent: 0, reason: "none" });
  assert.equal(b.sent.length, 1);
});

test("opt-in: refused without a trusted gesture, for another id, off its page, and under every opt-out", () => {
  const refusals = [
    ["no gesture", { path: ECHO_PAGE }, ECHO_ID, undefined, "gesture"],
    ["synthetic event", { path: ECHO_PAGE }, ECHO_ID, { isTrusted: false }, "gesture"],
    ["plain object", { path: ECHO_PAGE }, ECHO_ID, {}, "gesture"],
    ["another id", { path: ECHO_PAGE }, LP, click, "id"],
    ["prototype key", { path: ECHO_PAGE }, "constructor", click, "id"],
    ["another bcpss page", { path: "/bcpss-teachers/studio/" }, ECHO_ID, click, "page"],
    ["a public page", {}, ECHO_ID, click, "page"],
    ["a look-alike path", { path: "/bcpss-teachers/home-echo/x/" }, ECHO_ID, click, "page"],
    ["Global Privacy Control", { path: ECHO_PAGE, gpc: true }, ECHO_ID, click, "browser"],
    ["Do Not Track", { path: ECHO_PAGE, dnt: "1" }, ECHO_ID, click, "browser"],
    [
      "device opt-out",
      { path: ECHO_PAGE, stored: { [OPT_OUT_KEY]: "1" } },
      ECHO_ID,
      click,
      "device",
    ],
    ["eduwonderlab.com", { path: ECHO_PAGE, host: "eduwonderlab.com" }, ECHO_ID, click, "host"],
  ];
  for (const [name, opts, id, gesture, reason] of refusals) {
    client.setOptOut(false);
    const b = browser(opts);
    assert.deepEqual(client.reportOptIn(id, 3, gesture), { sent: 0, reason }, name);
    client.flush();
    assert.equal(b.sent.length, 0, `${name}: a request was sent`);
  }
  // A stale activation (the press was long ago) is refused where the browser reports one.
  client.setOptOut(false);
  const b = browser({ path: ECHO_PAGE });
  globalThis.navigator.userActivation = { isActive: false };
  assert.deepEqual(client.reportOptIn(ECHO_ID, 1, click), { sent: 0, reason: "gesture" });
  globalThis.navigator.userActivation = { isActive: true };
  assert.equal(client.reportOptIn(ECHO_ID, 1, click).sent, 1);
  assert.equal(b.sent.length, 1);
});

test("opt-in: the Home Echo page is still a private page for everything else", () => {
  client.setOptOut(false);
  const b = browser({ path: ECHO_PAGE });
  assert.equal(client.offReason(), "private-page");
  for (const id of [ECHO_ID, LP]) {
    const v = client.trackActivity(id);
    v.step(4);
    v.hint();
    v.complete();
  }
  client.endAll();
  client.flush();
  assert.equal(b.sent.length, 0);
});
