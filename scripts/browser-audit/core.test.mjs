import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import test from "node:test";
import { changedSeeds } from "./changed.mjs";
import { routeForFile, seedsFor } from "./config.mjs";
import { lightpandaBinary, markdownReport, normalize, request, retry, summarize } from "./core.mjs";
import { crawl, references } from "./crawl.mjs";

const origin = "https://example.org";
test("normalization rejects private, external, encoded and query URLs", () => {
  assert.equal(normalize("/lessons/1-1/#section", origin, origin), origin + "/lessons/1-1/");
  for (const path of [
    "/api/results",
    "/%61uth/",
    "/dashboard/",
    "/x?token=x",
    "//other.org/",
    "/%2561pi/",
  ])
    assert.equal(normalize(path, origin, origin), null, path);
});
test("redirects stay on origin and loops fail", async () => {
  const redirect = (location) => new Response(null, { status: 302, headers: { location } });
  await assert.rejects(
    request(origin + "/", { origin, fetcher: async () => redirect("https://other.org/") }),
    /outside/,
  );
  await assert.rejects(
    request(origin + "/", { origin, fetcher: async () => redirect("/") }),
    /loop/,
  );
  const r = await request(origin + "/", {
    origin,
    fetcher: async (url) => (url.endsWith("/") ? redirect("/next") : new Response("ok")),
  });
  assert.deepEqual(r.chain, [origin + "/"]);
});
test("timeouts propagate and retries are bounded", async () => {
  await assert.rejects(
    request(origin, {
      origin,
      timeout: 10,
      fetcher: async (_, options) => {
        assert.ok(options.signal);
        throw new Error("timeout");
      },
    }),
    /timeout/,
  );
  let calls = 0;
  await assert.rejects(
    retry(async () => {
      calls++;
      throw Error("offline");
    }, 2),
    /offline/,
  );
  assert.equal(calls, 2);
});
test("manifest supplies lesson seeds and built files map to routes", () => {
  assert.ok(seedsFor("eduwonderlab", ".").some((r) => r.lesson && r.path));
  assert.equal(routeForFile("family/index.html"), "/family/");
  assert.equal(routeForFile("index.html"), "/");
  assert.equal(routeForFile("a/b.html"), "/a/b.html");
});

test("references ignore scripts, comments and non-file schemes", () => {
  const html = `<a href="/a">x</a><!-- <a href="/c"> --><script src="/s.js">"<a href='/no'>"</script>
    <img srcset="/1.png 1x, /2.png 2x"><a href="mailto:x@y.z">m</a><a data-href="/d">d</a>`;
  assert.deepEqual(references(html), ["/a", "/s.js", "/1.png", "/2.png"]);
});

test("changed pages narrow the audit; shared files widen it", () => {
  assert.deepEqual(changedSeeds(["math/x/index.html", "README.md"]), {
    full: false,
    seeds: [{ path: "/math/x/", type: "changed" }],
  });
  assert.equal(changedSeeds(["shared/ui.js"]).full, true);
});

test("the crawl reports missing pages, missing files and their source", async (t) => {
  const pages = {
    "/": '<title>h</title><a href="/ok">a</a><a href="/gone">b</a><img src="/masked.png">',
    "/ok": "<title>ok</title>",
    "/masked.png": "<title>fallback</title>",
  };
  const server = createServer((req, res) => {
    const body = pages[req.url];
    res.writeHead(body === undefined ? 404 : 200, { "Content-Type": "text/html" });
    res.end(body ?? "");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const { entries } = await crawl({ origin, seeds: [{ path: "/" }], engine: "http" });
  assert.deepEqual(
    entries.filter((e) => e.problem).map((e) => [new URL(e.url).pathname, e.from.length]),
    [
      ["/gone", 1],
      ["/masked.png", 1],
    ],
  );
});

test("reports escape table cells", () => {
  const report = {
    site: "x",
    origin,
    engine: "http",
    skipped: [],
    entries: [{ url: "/x", problem: "a|b", from: [] }],
  };
  report.summary = summarize(report, () => false);
  assert.match(
    markdownReport(report, () => false),
    /a\\\|b/,
  );
  assert.equal(report.summary.broken, 1);
});

test("invalid site and engine exit nonzero", () => {
  const run = (...args) =>
    spawnSync(process.execPath, ["scripts/browser-audit/cli.mjs", ...args], { encoding: "utf8" });
  assert.equal(run("--site=eduwonderlab", "--engine=unknown").status, 2);
  assert.equal(run("--site=bad").status, 2);
});

test("missing Lightpanda is reported explicitly", () => {
  assert.throws(() => lightpandaBinary("/nonexistent-neft-audit-binary"), /unavailable/);
});

test("sign-in pages, off-site redirects and unlinked files are not broken links", async (t) => {
  const server = createServer((req, res) => {
    const status = { "/": 200, "/teacher": 401, "/away": 302, "/in": 302 }[req.url] ?? 404;
    const location = req.url === "/away" ? "https://example.org/x" : "/login/";
    res.writeHead(status, { "Content-Type": "text/html", ...(status === 302 && { location }) });
    res.end(
      req.url === "/" ? '<a href="/teacher">t</a><a href="/away">a</a><a href="/in">i</a>' : "",
    );
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const seeds = [{ path: "/" }, { path: "/orphan.html", optional: true }, { path: "/required" }];
  const { entries } = await crawl({ origin, seeds, engine: "http" });
  const flags = Object.fromEntries(
    entries.map((e) => [
      new URL(e.url).pathname,
      ["problem", "protected", "external", "unlinked"].filter((k) => e[k]),
    ]),
  );
  assert.deepEqual(flags, {
    "/": [],
    "/orphan.html": ["unlinked"],
    "/required": ["problem"],
    "/teacher": ["protected"],
    "/away": ["external"],
    "/in": ["protected"],
  });
});

test("a missing built file linked from a page read later still counts as broken", async (t) => {
  const server = createServer((req, res) => {
    res.writeHead(req.url === "/" ? 200 : 404, { "Content-Type": "text/html" });
    res.end(req.url === "/" ? '<a href="/late.html">x</a>' : "");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const seeds = [{ path: "/late.html", optional: true }, { path: "/" }];
  const { entries } = await crawl({ origin, seeds, engine: "http", concurrency: 1 });
  const late = entries.find((e) => e.url.endsWith("/late.html"));
  assert.equal(late.problem, "HTTP 404");
  assert.equal(late.unlinked, undefined);
});

test("a redirect to a missing page with a query string is broken, not protected", async (t) => {
  const server = createServer((req, res) => {
    if (req.url === "/q") res.writeHead(302, { Location: "/gone?x=1" });
    else res.writeHead(404);
    res.end();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const { entries } = await crawl({
    origin,
    seeds: [{ path: "/q" }],
    engine: "http",
    concurrency: 1,
  });
  const hit = entries.find((e) => e.url.endsWith("/q"));
  assert.equal(hit.problem, "HTTP 404");
  assert.equal(hit.protected, undefined);
});
