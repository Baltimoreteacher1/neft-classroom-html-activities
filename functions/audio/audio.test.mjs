// Pre-rendered read-aloud clips (functions/audio/[name].js): only content-hash names are served,
// from R2 under audio/, as immutable; anything else is a 404 so the player falls back.
import assert from "node:assert/strict";
import { test } from "node:test";
import { audioKey, onRequest } from "./[name].js";

const KEY = "055a91732cf9c3f594f9303af62ff51f";

test("audioKey accepts only 32-hex clip and marks names", () => {
  assert.deepEqual(audioKey(`${KEY}.mp3`), { key: `audio/${KEY}.mp3`, type: "audio/mpeg" });
  assert.equal(audioKey(`${KEY}.marks.json`).key, `audio/${KEY}.marks.json`);
  assert.deepEqual(audioKey(`${KEY}.dialogue.json`), {
    key: `audio/${KEY}.dialogue.json`,
    type: "application/json; charset=utf-8",
  });
  for (const bad of ["", "x.mp3", `${KEY}.wav`, `../${KEY}.mp3`, `${KEY.toUpperCase()}.mp3`, `${KEY}0.mp3`]) assert.equal(audioKey(bad), null, bad);
});

function bucket(objects) {
  return {
    async get(key) {
      const body = objects[key];
      if (body === undefined) return null;
      return { body, size: body.length, httpEtag: '"e1"', range: undefined };
    },
  };
}
const req = (method = "GET") => new Request(`https://eduwonderlab.com/audio/${KEY}.mp3`, { method });

test("serves a clip from R2 with immutable caching", async () => {
  const res = await onRequest({ request: req(), env: { DOWNLOADS: bucket({ [`audio/${KEY}.mp3`]: "ID3" }) }, params: { name: `${KEY}.mp3` } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "audio/mpeg");
  assert.match(res.headers.get("cache-control"), /immutable/);
  assert.equal(await res.text(), "ID3");
});

test("missing clip, missing binding, bad name and POST are not served", async () => {
  const env = { DOWNLOADS: bucket({}) };
  assert.equal((await onRequest({ request: req(), env, params: { name: `${KEY}.mp3` } })).status, 404);
  assert.equal((await onRequest({ request: req(), env: {}, params: { name: `${KEY}.mp3` } })).status, 404);
  assert.equal((await onRequest({ request: req(), env, params: { name: "a.mp3" } })).status, 404);
  assert.equal((await onRequest({ request: req("POST"), env, params: { name: `${KEY}.mp3` } })).status, 405);
});

test("HEAD answers without a body", async () => {
  const res = await onRequest({ request: req("HEAD"), env: { DOWNLOADS: bucket({ [`audio/${KEY}.mp3`]: "ID3" }) }, params: { name: `${KEY}.mp3` } });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "");
});

test("a dialogue map and speech marks are JSON, immutable, and a Range request gets a 206", async () => {
  const objects = { [`audio/${KEY}.dialogue.json`]: '{"v":1}', [`audio/${KEY}.marks.json`]: "[]" };
  for (const name of [`${KEY}.dialogue.json`, `${KEY}.marks.json`]) {
    const res = await onRequest({
      request: new Request(`https://thelanguagepage.com/audio/${name}`),
      env: { DOWNLOADS: bucket(objects) },
      params: { name },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "application/json; charset=utf-8");
    assert.match(res.headers.get("cache-control"), /max-age=31536000, immutable/);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  }
  const ranged = await onRequest({
    request: new Request(`https://eduwonderlab.com/audio/${KEY}.mp3`, { headers: { range: "bytes=0-1" } }),
    env: {
      DOWNLOADS: {
        async get() {
          return { body: "ID", size: 3, httpEtag: '"e1"', range: { offset: 0, length: 2 } };
        },
      },
    },
    params: { name: `${KEY}.mp3` },
  });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.headers.get("content-range"), "bytes 0-1/3");
});
