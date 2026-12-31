/**
 * The field-error reporter must not let a blocked Cloudflare analytics script
 * hide a real script failure. Both carry the message "resource-failed: script",
 * and the reporter sends each message once per page load.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const code = readFileSync(new URL("../assets/nt-usage.js", import.meta.url), "utf8");
const BLOCKED = "https://static.cloudflareinsights.com/beacon.min.js/v1";

/** Runs the real reporter, fires a failed-script event per URL, returns the reported sources. */
async function report(urls) {
  const sent = [];
  const listeners = {};
  const root = {
    location: { hostname: "eduwonderlab.com", protocol: "https:", pathname: "/x", search: "" },
    navigator: { sendBeacon: (url, blob) => sent.push([url, blob]) },
    localStorage: { getItem: () => null },
    innerWidth: 1366,
    addEventListener: (type, fn) => {
      listeners[type] = fn;
    },
    document: {
      visibilityState: "visible",
      addEventListener() {},
      querySelector: () => ({}),
    },
  };
  vm.runInNewContext(code, { window: root, Blob, URLSearchParams });
  for (const src of urls)
    listeners.error({
      target:
        typeof src === "string" ? { tagName: "SCRIPT", src } : { tagName: "image", href: src },
    });
  const bodies = await Promise.all(
    sent.filter(([url]) => url === "/api/signal/error").map(([, blob]) => blob.text()),
  );
  return bodies.map((body) => JSON.parse(body).source);
}

test("a blocked analytics script is not reported", async () => {
  assert.deepEqual(await report([BLOCKED]), []);
});

test("a site script that fails after the blocked one is still reported", async () => {
  const real = "https://eduwonderlab.com/assets/real.js";
  assert.deepEqual(await report([BLOCKED, real]), [real]);
});

test("a look-alike host is still reported", async () => {
  const fake = "https://static.cloudflareinsights.com.example.org/beacon.min.js";
  assert.deepEqual(await report([fake]), [fake]);
});

test("a failed SVG image, whose href is an object, is reported by its address", async () => {
  const lost = "https://eduwonderlab.com/assets/lost.svg";
  assert.deepEqual(await report([{ baseVal: lost, animVal: lost }]), [lost]);
});
