/* Home Word Hunt is the one lab page allowed to use the camera. The global _headers policy is camera=(), so the shell
 * for /access-practice-lab/word-hunt (and only it) must be served with camera=(self), every other directive kept, and a
 * connect-src 'self' boundary so nothing on that page can reach another host. Every other route keeps the shell's
 * own policy untouched. The .tflite model must reach the asset store, never the shell.
 * Run: node functions/access-practice-lab-word-hunt-camera.test.mjs */
import assert from "node:assert/strict";
import { onRequest } from "./access-practice-lab/[[path]].js";

const BASE_POLICY = "camera=(), microphone=(self), geolocation=()";
const env = {
  ASSETS: {
    fetch: async (req) =>
      new Response(`ASSET:${new URL(req.url).pathname}`, {
        headers: { "Content-Type": "text/html", "Permissions-Policy": BASE_POLICY },
      }),
  },
};
const get = (path) => onRequest({ request: new Request(`https://example.test${path}`), env });

let checks = 0;
for (const path of ["/access-practice-lab/word-hunt", "/access-practice-lab/word-hunt/", "/access-practice-lab/Word-Hunt"]) {
  const res = await get(path);
  assert.equal(await res.text(), "ASSET:/access-practice-lab/app-shell", `${path} serves the shell`);
  const policy = res.headers.get("Permissions-Policy") || "";
  assert.match(policy, /camera=\(self\)/, `${path} allows the camera for this origin`);
  assert.doesNotMatch(policy, /camera=\(\)/, `${path} drops the blanket camera block`);
  assert.match(policy, /microphone=\(self\)/, `${path} keeps the other directives`);
  assert.match(policy, /geolocation=\(\)/, `${path} keeps geolocation blocked`);
  assert.equal(res.headers.get("Content-Security-Policy"), "connect-src 'self'", `${path} bounds connections`);
  checks += 6;
}

for (const path of ["/access-practice-lab/", "/access-practice-lab/talk-worlds", "/access-practice-lab/word-hunter", "/access-practice-lab/x/word-hunt"]) {
  const res = await get(path);
  const policy = res.headers.get("Permissions-Policy") || "";
  assert.doesNotMatch(policy, /camera=\(self\)/, `${path} does not get the camera`);
  assert.equal(res.headers.get("Content-Security-Policy"), null, `${path} keeps its own CSP`);
  checks += 2;
}

assert.equal(
  await (await get("/access-practice-lab/vendor/mediapipe/models/efficientdet_lite0.tflite")).text(),
  "ASSET:/access-practice-lab/vendor/mediapipe/models/efficientdet_lite0.tflite",
  "the model is a static asset",
);
checks += 1;
console.log(`access-practice-lab word-hunt camera policy: ${checks} checks passed`);
