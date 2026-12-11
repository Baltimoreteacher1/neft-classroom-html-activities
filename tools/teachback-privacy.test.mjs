// Teach-Back Postcard + Home Echo privacy invariants (docs/teach-back-echo-contracts.md section 6):
//   (a) the payload schemas and the catalog shape hold no PII-like field;
//   (b) the feature's own scripts make no network call except fetching the same-origin catalog, never with the
//       fragment, and the family script stores nothing;
//   (c) in a real browser, no request made during the whole flow carries the fragment, the Echo code, its key, nonce or
//       a postcard word, the family device keeps none of them, and the only signals request is the explicit opt-in.
// A step whose feature is still its contract stub is SKIPPED with the reason; anything else that cannot run FAILS.
//   node --test tools/teachback-privacy.test.mjs          (npm run privacy:teachback runs only the browser part)
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  activityKey,
  decodeEcho,
  decodePostcard,
  ECHO_FIELDS,
  encodeEcho,
  encodePostcard,
  POSTCARD_FIELDS,
} from "../lp/assets/teachback/codec.js";
import { detectPII } from "../shared/privacy/pii.mjs";
import { startServer } from "./lp/server.mjs";
import {
  act,
  familyEcho,
  featureStatus,
  HOOKS,
  localize,
  makePostcard,
  PANEL,
  panelPaste,
  pick,
  pickEntry,
  ROOT,
  synthEcho,
  synthPostcard,
} from "./lp/teachback-e2e.mjs";

/* ---------- (a) schema ---------- */
// Field-name tokens that would mean a person, free text, a device or a precise time travels in a payload.
const PII_TOKENS = new Set(
  "name first last full email mail phone tel mobile student pupil address addr street zip postal device ip birth birthday dob age gender text comment comments note notes free freetext message msg id uuid guid user username account session cookie token fingerprint ua agent location lat lng gps time timestamp date school teacher".split(
    " ",
  ),
);
const tokens = (field) =>
  field
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
const piiLike = (field) => tokens(field).some((t) => PII_TOKENS.has(t));

test("(a) the scanner itself flags PII-like names (negative control)", () => {
  for (const f of [
    "studentName",
    "email",
    "deviceId",
    "ip",
    "birthDate",
    "freeText",
    "note",
    "comment",
    "id",
    "user_id",
  ])
    assert.ok(piiLike(f), f);
  for (const f of [
    "key",
    "nonce",
    "week",
    "lang",
    "reflection",
    "grade",
    "completed",
    "words",
    "level",
    "v",
  ])
    assert.ok(!piiLike(f), f);
});

test("(a) ECHO_FIELDS and POSTCARD_FIELDS are exactly the contract's and hold no PII-like field", () => {
  assert.deepEqual(
    [...ECHO_FIELDS],
    ["v", "key", "week", "completed", "lang", "reflection", "grade", "nonce"],
  );
  assert.deepEqual([...POSTCARD_FIELDS], ["v", "key", "words", "level", "week", "lang"]);
  for (const f of [...ECHO_FIELDS, ...POSTCARD_FIELDS])
    assert.ok(!piiLike(f), `PII-like field ${f}`);
  // The decoded values are closed-set codes, never text a person typed.
  const key = activityKey("lp:grades-6-8-reading-1");
  const e = decodeEcho(
    encodeEcho({ key, week: "2650", completed: true, lang: "other", reflection: "home-language" }),
  );
  const p = decodePostcard(
    encodePostcard({ key, words: [1, 2, 3], level: 1, week: "2650", lang: "en" }),
  );
  for (const v of [...Object.values(e.echo), ...Object.values(p.postcard).flat()])
    assert.ok(
      v === null || typeof v === "boolean" || typeof v === "number" || /^[a-z0-9-]{1,13}$/i.test(v),
      String(v),
    );
  assert.equal(detectPII(JSON.stringify([e.echo, p.postcard])).found, false);
});

const ENTRY_FIELDS = new Set([
  "id",
  "kind",
  "title",
  "href",
  "band",
  "klu",
  "topic",
  "words",
  "frames",
  "question",
]);
test("(a) catalog shape: only contract fields, no PII-like field, no PII in any value", () => {
  const cat = JSON.parse(
    fs.readFileSync(path.join(ROOT, "lp/assets/teachback/catalog.json"), "utf8"),
  );
  assert.deepEqual(Object.keys(cat).sort(), ["$comment", "entries", "v"]);
  const entries = Object.entries(cat.entries);
  const st = featureStatus();
  if (!entries.length)
    assert.ok(st.catalog, "catalog.json is empty but postcards.mjs is not the stub: rebuild");
  const strings = [];
  const walk = (o, where) => {
    if (typeof o === "string") return strings.push(o);
    if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) {
      // `id` is the activity id (contract field), frames keys are proficiency bands: neither names a person.
      if (!(where === "entry" && k === "id") && where !== "frames" && piiLike(k))
        assert.fail(`PII-like field "${k}"`);
      walk(v, k === "frames" ? "frames" : "value");
    }
  };
  for (const [key, e] of entries) {
    assert.equal(activityKey(e.id), key, `entry key ${key} is activityKey(${e.id})`);
    for (const k of Object.keys(e))
      assert.ok(ENTRY_FIELDS.has(k), `${key}: field "${k}" is not in the contract`);
    for (const w of e.words)
      assert.deepEqual(
        Object.keys(w).filter((k) => !["en", "es", "cognate"].includes(k)),
        [],
      );
    walk(e, "entry");
  }
  for (const s of strings)
    assert.equal(detectPII(s).found, false, `PII-like value: ${s.slice(0, 60)}`);
});

/* ---------- (b) static scan ---------- */
/** Source with comments removed (strings, templates and regex literals kept), so a word in a comment never counts. */
export function stripComments(src) {
  let out = "";
  let i = 0;
  let prev = "";
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === "/" && n === "/") {
      while (i < src.length && src[i] !== "\n") i++;
    } else if (c === "/" && n === "*") {
      i = src.indexOf("*/", i + 2);
      i = i < 0 ? src.length : i + 2;
    } else if (
      c === '"' ||
      c === "'" ||
      c === "`" ||
      (c === "/" && /[(,=:[!&|?{};+\-*%<>~^]|^$/.test(prev))
    ) {
      let j = i + 1;
      let cls = false;
      while (j < src.length && (src[j] !== c || cls)) {
        if (src[j] === "\\") j++;
        else if (c === "/" && src[j] === "[") cls = true;
        else if (c === "/" && src[j] === "]") cls = false;
        else if (c === "/" && src[j] === "\n") break;
        j++;
      }
      out += src.slice(i, j + 1);
      i = j + 1;
      prev = c;
      continue;
    } else {
      out += c;
      if (!/\s/.test(c)) prev = c;
      i++;
    }
  }
  return out;
}

const CATALOG_PATH = "/lp/assets/teachback/catalog.json";
const NETWORK = /\b(XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts)\b/;
const STORAGE = /\b(localStorage|sessionStorage|indexedDB|cookie|caches)\b/;

/** Problems in one script: every network primitive, and every fetch that is not the literal same-origin catalog. */
export function scanScript(src, { family = false } = {}) {
  const code = stripComments(src);
  const out = [];
  const net = code.match(NETWORK);
  if (net) out.push(`uses ${net[1]}`);
  if (family && STORAGE.test(code))
    out.push(`family script touches storage (${code.match(STORAGE)[1]})`);
  const consts = new Map(
    [...code.matchAll(/\bconst\s+(\w+)\s*=\s*(["'`])([^"'`]*)\2\s*[;,\n]/g)].map((m) => [
      m[1],
      m[3],
    ]),
  );
  const okUrl = (u) => u === CATALOG_PATH || /^\.\/catalog\.json$/.test(u);
  for (const m of code.matchAll(/\bfetch\s*\(\s*([^,)]+)/g)) {
    const arg = m[1].trim();
    const lit = arg.match(/^(["'`])([^"'`$]*)\1$/)?.[2];
    const url =
      lit ??
      consts.get(arg) ??
      arg.match(/^new URL\(\s*(["'])([^"']*)\1\s*,\s*import\.meta\.url\s*$/)?.[2];
    if (/hash|location|href/.test(arg))
      out.push(`fetch(${arg}) builds its URL from the page location`);
    else if (!url || !okUrl(url)) out.push(`fetch(${arg}) is not the same-origin catalog`);
  }
  return out;
}

test("(b) the static scanner catches what it must (negative controls)", () => {
  assert.deepEqual(scanScript(`fetch("${CATALOG_PATH}").then(r=>r.json())`), []);
  assert.deepEqual(scanScript(`const CAT = "${CATALOG_PATH}"; fetch(CAT)`), []);
  assert.deepEqual(
    scanScript(
      `// fetch("https://x.example/"+location.hash)\nconst re=/"/; fetch('${CATALOG_PATH}')`,
    ),
    [],
  );
  assert.equal(scanScript(`fetch("/api/x?c=" + code)`).length, 1);
  assert.equal(scanScript(`fetch(\`/api/\${location.hash}\`)`).length, 1);
  assert.equal(scanScript(`fetch(location.href)`).length, 1);
  assert.equal(scanScript(`navigator.sendBeacon("/a", b)`).length, 1);
  assert.equal(scanScript(`new WebSocket("wss://x")`).length, 1);
  assert.equal(scanScript(`const x = new XMLHttpRequest()`).length, 1);
  assert.equal(scanScript(`new EventSource("/e")`).length, 1);
  assert.equal(scanScript(`localStorage.setItem("a","b")`, { family: true }).length, 1);
  assert.equal(scanScript(`localStorage.setItem("a","b")`).length, 0);
});

const listJs = (dir, recursive) => {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs, { recursive })
    .filter((f) => /\.(m?js|html)$/.test(f))
    .map((f) => path.join(dir, f));
};

test("(b) teach-back and Home Echo scripts: no network except the catalog, never the fragment; family.js stores nothing", (t) => {
  const files = [
    ...listJs("lp/assets/teachback", false),
    ...listJs("bcpss-teachers/home-echo", true),
  ];
  const panel = featureStatus().panel;
  if (panel) t.diagnostic(`home echo ${panel}: only lp/assets/teachback scanned`);
  assert.ok(files.includes("lp/assets/teachback/codec.js"), "codec.js scanned");
  const problems = [];
  for (const f of files) {
    let src = fs.readFileSync(path.join(ROOT, f), "utf8");
    if (f.endsWith(".html"))
      src = [...src.matchAll(/<script(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g)]
        .map((m) => m[1])
        .join("\n");
    for (const p of scanScript(src, { family: f.endsWith("teachback/family.js") }))
      problems.push(`${f}: ${p}`);
  }
  assert.deepEqual(problems, []);
});

/* ---------- (c) browser: every request of the whole flow ---------- */
test("(c) browser: no request carries the fragment, Echo code, key, nonce or a word; signals only on opt-in", async (t) => {
  const st = featureStatus();
  if (st.catalog) return t.skip(st.catalog);
  if (st.family) return t.skip(st.family);
  const { chromium } = await import("playwright");
  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    // The repo's skip protocol (tools/lib/skip-exit.mjs): no browser means nothing was verified, said out loud.
    return t.skip(`no browser: ${e.message.split("\n")[0]}`);
  }
  const { server, base } = await startServer({ port: 4832 });
  t.after(async () => {
    await browser.close();
    server.close();
  });
  const requests = [];
  let optInAt = Number.POSITIVE_INFINITY;
  const record = (ctx, who) =>
    ctx.on("request", (r) =>
      requests.push({
        who,
        r,
        at: requests.length,
        url: r.url(),
        body: r.postDataBuffer()?.toString("utf8") || r.postData() || "",
      }),
    );
  const notes = [];
  const log = (name, ok, info = "") => {
    if (!ok) notes.push(`${name}${info ? ` [${info}]` : ""}`);
  };
  const entry = pickEntry();
  assert.ok(entry, "catalog has a practice entry");
  const vp = { viewport: { width: 390, height: 844 } };

  let share;
  if (st.builder) {
    t.diagnostic(`builder ${st.builder}; postcard made with the codec instead`);
    share = synthPostcard(base, entry);
  } else {
    const student = await browser.newContext(vp);
    record(student, "student");
    share = await makePostcard(await student.newPage(), base, entry, { log });
    await student.close();
    assert.ok(share, `builder made no share link: ${notes.join("; ")}`);
  }
  const fragment = new URL(share).hash.slice(1);

  const family = await browser.newContext(vp);
  record(family, "family");
  const fp = await family.newPage();
  share = localize(share, base);
  const got = await familyEcho(fp, share, entry, { log });
  assert.ok(got, `family view made no Echo: ${notes.join("; ")}`);
  const stored = await fp.evaluate(async () => ({
    local: JSON.stringify({ ...localStorage }),
    session: JSON.stringify({ ...sessionStorage }),
    cookie: document.cookie,
    idb: (await indexedDB.databases?.())?.map((d) => d.name) || [],
    caches: await (async () => {
      const out = [];
      for (const k of await caches.keys())
        for (const r of await (await caches.open(k)).keys()) out.push(r.url);
      return out;
    })(),
  }));
  await family.close();

  let echoCode = got.code;
  const nonce = got.echo.nonce;
  if (st.panel) t.diagnostic(`panel ${st.panel}; panel requests not recorded`);
  else {
    const teacher = await browser.newContext(vp);
    record(teacher, "teacher");
    // sendBeacon bodies are not exposed on the "request" event; intercept the signals endpoint (absent locally) to read them.
    await teacher.route("**/api/signals/**", async (route) => {
      const req = route.request();
      const q = requests.findLast((x) => x.url === req.url() && !x.body);
      if (q) q.body = req.postDataBuffer()?.toString("utf8") || req.postData() || "";
      await route.fulfill({ status: 204, body: "" });
    });
    const tp = await teacher.newPage();
    tp.on("dialog", (d) => d.accept());
    await tp.goto(base + PANEL, { waitUntil: "networkidle" });
    await panelPaste(tp, echoCode, { log });
    const second = synthEcho(got.echo.key, "more-help");
    await tp.goto(`${base}${PANEL}#${second}`, { waitUntil: "networkidle" });
    echoCode = [echoCode, second];
    const opt = await pick(tp.locator("main").first(), [
      ...HOOKS.optIn,
      (s) => s.getByRole("button", { name: /send|share|beta|usage|total|enviar|compartir/i }),
    ]);
    assert.ok(opt, "panel has no explicit opt-in control for the Beta Usage total");
    optInAt = requests.length;
    await act(tp, opt, {});
    await tp.waitForTimeout(5000); // the signals client batches for 4 s
    await teacher.close();
  }

  const codes = [echoCode].flat();
  const high = [
    fragment,
    fragment.slice(4),
    ...codes,
    ...codes.map((c) => c.replace(/-/g, "")),
    got.echo.key,
    nonce,
    fragment.slice(-4),
  ];
  for (const c of codes.slice(1)) high.push(decodeEcho(c).echo.nonce);
  const words = got.words.flatMap((w) => [w.en, w.es]).filter((w) => w.length >= 3);
  const wordRe = new RegExp(
    `(^|[^\\p{L}])(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})($|[^\\p{L}])`,
    "iu",
  );
  // A token counts only as a whole token, so a 4-character nonce never "matches" inside the user agent string.
  const bounded = (h) => new RegExp(`(^|[^0-9A-Z])${h.replace(/[-]/g, "-?")}($|[^0-9A-Z])`, "i");
  const leaks = [];
  for (const q of requests) {
    let headers = {};
    try {
      headers = await q.r.allHeaders();
    } catch {
      headers = q.r.headers();
    }
    const u = new URL(q.url);
    const decodedUrl = decodeURIComponent(q.url);
    const hay = [decodedUrl, q.body, ...Object.values(headers)].join("\n");
    for (const h of high) if (bounded(h).test(hay)) leaks.push(`${q.who} ${q.url}: carries "${h}"`);
    // Words are checked where data travels (query, body, non-referrer headers), not in fixed page paths.
    const dataHay = [
      decodeURIComponent(u.search),
      q.body,
      ...Object.entries(headers)
        .filter(([k]) => k !== "referer")
        .map(([, v]) => v),
    ].join("\n");
    if (wordRe.test(dataHay)) leaks.push(`${q.who} ${q.url}: carries a postcard word`);
  }
  assert.deepEqual(leaks, [], "requests carrying payload data");
  for (const [k, v] of Object.entries(stored))
    for (const h of [...high.slice(0, 3), got.echo.key, nonce])
      assert.ok(!bounded(h).test(JSON.stringify(v)), `family device stores "${h}" in ${k}`);

  const signals = requests.filter((q) => new URL(q.url).pathname.startsWith("/api/signals"));
  assert.deepEqual(
    signals.filter((q) => q.at < optInAt).map((q) => q.url),
    [],
    "signals sent before the opt-in press",
  );
  if (!st.panel) {
    assert.ok(signals.length >= 1, "pressing the opt-in control sent no signals request");
    for (const q of signals) {
      assert.match(q.body, /lp:home-echo/);
      assert.match(q.body, /complete/);
      assert.doesNotMatch(
        q.body,
        /taught|cognate|home-language|more-help|"week"|"nonce"|"key"/,
        "signals body carries an Echo field",
      );
    }
  }
  t.diagnostic(
    `${requests.length} requests recorded; ${signals.length} signals; notes: ${notes.join("; ") || "none"}`,
  );
});
