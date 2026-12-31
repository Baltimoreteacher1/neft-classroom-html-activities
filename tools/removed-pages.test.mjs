import assert from "node:assert/strict";
import test from "node:test";
import { isRemovedPage } from "../functions/_lib/removed-pages.js";
import { onRequest } from "../functions/_middleware.js";

test("removed addresses are recognised in the forms a browser may ask for", () => {
  for (const p of [
    "/ecology-noam",
    "/ecology-noam/",
    "/personal/aviad/english/",
    "/Personal/Aviad/",
    "/personal//aviad/",
    "/esol-reading-writing/noamhebrewreview/quiz-54/",
    "/dovy.html",
  ])
    assert.equal(isRemovedPage(p), true, p);
});

test("pages that stay are left alone", () => {
  for (const p of [
    "/",
    "/curriculum/",
    "/personal/",
    "/personal/leia/speech-screener/",
    "/practice/hebrew-reading/",
    "/dovydov/",
  ])
    assert.equal(isRemovedPage(p), false, p);
});

test("the middleware answers 404 without asking for the asset", async () => {
  const response = await onRequest({
    request: new Request("https://eduwonderlab.com/ecology-noam/"),
    env: {},
    next: () => assert.fail("asset was requested"),
  });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("cache-control"), "no-store");
});
