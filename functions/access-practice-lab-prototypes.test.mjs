/* The lab Pages Function serves the app shell for extensionless paths. Flag-gated prototypes are standalone static pages,
 * so /access-practice-lab/prototypes/<name>/ must reach the asset store, while app routes keep getting the shell.
 * Run: node functions/access-practice-lab-prototypes.test.mjs */
import assert from "node:assert/strict";
import { onRequest } from "./access-practice-lab/[[path]].js";

const env = { ASSETS: { fetch: async (req) => new Response(`ASSET:${new URL(req.url).pathname}`) } };
const body = async (path) => (await onRequest({ request: new Request(`https://example.test${path}`), env })).text();

assert.equal(await body("/access-practice-lab/prototypes/cause-effect/"), "ASSET:/access-practice-lab/prototypes/cause-effect/");
assert.equal(await body("/access-practice-lab/Listening/A/classroom-directions"), "ASSET:/access-practice-lab/app-shell");
assert.equal(await body("/access-practice-lab/family-tour/"), "ASSET:/access-practice-lab/family-tour/");
assert.equal(await body("/access-practice-lab/living-evidence/"), "ASSET:/access-practice-lab/living-evidence/");
const noSlash = await onRequest({ request: new Request("https://example.test/access-practice-lab/living-evidence"), env });
assert.equal(noSlash.status, 308);
assert.equal(noSlash.headers.get("location"), "https://example.test/access-practice-lab/living-evidence/");
console.log("access-practice-lab prototypes routing: 6 checks passed");
