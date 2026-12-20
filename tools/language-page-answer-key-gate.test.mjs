#!/usr/bin/env node
/**
 * thelanguagepage.com serves the Teacher Hub with no password (LAB_HOST_OPEN, Joel 2026-11-17), but the Visual
 * Vocabulary printable answer keys (/access-teacher/packets/visual-vocab-*) keep the password there. This calls the
 * real middleware on the lab host: keys need the password (and open with it), every other teacher page stays open,
 * student pages stay open, and the other host is unchanged.
 */
import { strict as assert } from "node:assert";
import test from "node:test";
import { isAnswerKeyPage } from "../functions/_lib/teacher-surface.js";
import { onRequest, TEACHER_USERNAME } from "../functions/_middleware.js";

const PW = "test-password-not-a-real-secret";
const call = (path, { host = "thelanguagepage.com", headers = {} } = {}) =>
  onRequest({
    request: new Request(`https://${host}${path}`, { headers }),
    env: { SITE_PASSWORD: PW },
    next: async () => new Response("<html>page</html>", { status: 200 }),
    data: {},
  });
const basic = (pw) => ({
  Authorization: `Basic ${Buffer.from(`${TEACHER_USERNAME}:${pw}`).toString("base64")}`,
});

const KEYS = [
  "/access-teacher/packets/visual-vocab-weather-match-a-key",
  "/access-teacher/packets/visual-vocab-weather-match-a-key.html",
  "/access-teacher/packets/visual-vocab-keys",
  "/access-teacher/packets/visual-vocab-keys.html",
  "/Access-Teacher/Packets/Visual-Vocab-Town-Sort-C-Key",
  "/access-teacher/packets/%76isual-vocab-nature-read-b-key",
  "/access-teacher/x/../packets/visual-vocab-weather-match-a-key",
];

test("the predicate matches the key pages and nothing else", () => {
  for (const p of KEYS) assert.equal(isAnswerKeyPage(p), true, p);
  for (const p of [
    "/access-teacher/",
    "/access-teacher/packets/studio-speaking",
    "/access-teacher/visual-vocab-keys.js",
    "/access-practice-lab/wordlab/pictures",
    "/access-practice-lab/printables/visual-vocab-weather-match-a",
    "/access-teacher/packets/other/visual-vocab-x",
  ])
    assert.equal(isAnswerKeyPage(p), false, p);
});

test("on the lab host, answer-key pages ask for the password and open with it", async () => {
  for (const p of KEYS) {
    const res = await call(p);
    assert.equal(res.status, 401, `${p} without a password`);
    assert.match(res.headers.get("www-authenticate") || "", /Basic/);
    assert.equal((await call(p, { headers: basic("wrong") })).status, 401, `${p} wrong password`);
    assert.equal((await call(p, { headers: basic(PW) })).status, 200, `${p} right password`);
  }
});

test("on the lab host, every other teacher page and every student page stays open", async () => {
  for (const p of [
    "/access-teacher/",
    "/access-teacher/packets/studio-speaking",
    "/access-teacher/visual-vocab-keys.js",
    "/access-teacher/predictive/",
    "/access-practice-lab/wordlab/pictures",
    "/access-practice-lab/",
  ])
    assert.equal((await call(p)).status, 200, p);
});

test("the classroom host sends the Teacher Hub and the keys to the lab host, where the keys keep their password", async () => {
  // Decision lp-surfaces-live-on-thelanguagepage (Joel, 2026-12-17): /access-teacher/* on eduwonderlab.com is a 302 to the same
  // address on thelanguagepage.com. The redirect hands out no content; the key pages still ask for the password at the end of it.
  for (const p of [KEYS[0], "/access-teacher/"]) {
    const sent = await call(p, { host: "eduwonderlab.com" });
    assert.equal(sent.status, 302, p);
    assert.equal(sent.headers.get("location"), `https://thelanguagepage.com${p}`, p);
  }
  assert.equal((await call(KEYS[0])).status, 401);
});
