import assert from "node:assert/strict";
import { test } from "node:test";
import { movedPage } from "./_lib/moved-pages.js";
import { onRequest } from "./_middleware.js";

const HOME = "https://family.eduwonderlab.com";
const go = (path, host = "https://eduwonderlab.com") =>
  onRequest({
    request: new Request(`${host}${path}`),
    env: { SITE_PASSWORD: "test-only" },
    data: {},
    next: async () => new Response("old copy", { status: 200 }),
  });

test("a moved page redirects before a leftover copy can be served", async () => {
  for (const [path, to] of [
    ["/dovy/", "/dovy/"],
    ["/dovy", "/dovy/"],
    ["/personal/aviad/english/index.html", "/personal/aviad/english/"],
    ["/personal/first-grade", "/personal/first-grade/"],
    ["/noam-bar-mitzvah/parsha.html", "/noam-bar-mitzvah/parsha"],
    ["/ECOLOGY-NOAM/", "/ecology-noam/"],
  ]) {
    const res = await go(path);
    assert.equal(res.status, 302, path);
    assert.equal(res.headers.get("Location"), `${HOME}${to}`);
    assert.equal(res.headers.get("Cache-Control"), "no-store");
  }
});

test("other files in those folders are gone, never redirected (the new site would send them back)", async () => {
  for (const path of ["/dovy/js/app.js", "/personal/aviad/english/english.js", "/personal/aviad/nope/"]) {
    const res = await go(path);
    assert.equal(res.status, 404, path);
    assert.notEqual(await res.text(), "old copy");
  }
});

test("pages that stayed still answer here", async () => {
  for (const path of ["/personal/", "/personal/carry.js", "/personal/leia/speech-screener/", "/personal/CW/", "/curriculum/", "/practice/", "/practice/hebrew-reading/", "/esol-reading-writing/", "/fractions-soccer/"]) {
    assert.equal(movedPage(new URL(`https://eduwonderlab.com${path}`)), null, path);
    assert.equal((await go(path)).status, 200, path);
  }
});
