// thelanguagepage.com front-door CSP: the self-hosted Rive runtime needs WebAssembly compilation, and nothing else
// may loosen. Until 2026-12-08 FRONT_CSP was `script-src 'self'`, so rive.wasm never compiled and every Rive host
// on the domain (Luma, lp-coach, the Future Language partner) silently fell back to SVG while every gate was green.
import assert from "node:assert/strict";
import test from "node:test";
import { FRONT_CSP, frontHeaders } from "../functions/_lib/lp-front.js";

const directive = (csp, name) =>
  csp
    .split(";")
    .map((d) => d.trim().split(/\s+/))
    .find(([n]) => n === name)
    ?.slice(1) || [];

test("script-src allows WebAssembly compilation for the Rive runtime", () => {
  assert.ok(directive(FRONT_CSP, "script-src").includes("'wasm-unsafe-eval'"));
});

test("script-src stays otherwise locked: self only, no eval, no inline, no hosts", () => {
  const src = directive(FRONT_CSP, "script-src");
  assert.deepEqual(src.sort(), ["'self'", "'wasm-unsafe-eval'"].sort());
  for (const bad of ["'unsafe-eval'", "'unsafe-inline'", "*", "https:", "data:", "blob:"])
    assert.ok(!src.includes(bad), `script-src must not include ${bad}`);
});

test("frontHeaders sends that CSP", () => {
  assert.equal(frontHeaders("/").get("Content-Security-Policy"), FRONT_CSP);
});

test("negative control: the directive reader catches a CSP without the token", () => {
  const old = FRONT_CSP.replace(" 'wasm-unsafe-eval'", "");
  assert.ok(!directive(old, "script-src").includes("'wasm-unsafe-eval'"));
  assert.ok(directive(old, "script-src").includes("'self'"));
});
