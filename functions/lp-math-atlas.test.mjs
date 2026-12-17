#!/usr/bin/env node
/**
 * lp-math-atlas.test.mjs: the Language Page's math presentation layer (math/lp-atlas/*.css) is written into math HTML
 * by the lab host only. Pins: (1) other hosts get the page byte-for-byte; (2) each surface gets its marker and sheets;
 * (3) the cache-bust version matches the sheets; (4) the palette mirrors engine/design/atlas.css; (5) no purple.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { accountBarHtml } from "./_lib/account-bar.js";
import { MATH_ATLAS, brandLabHtml, brandLabResponse, mathAtlasHtml, mathSurface } from "./_lib/language-page.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
let passed = 0;
const t = async (name, fn) => {
  await fn();
  passed++;
  console.log(`  ok  ${name}`);
};
const page = (extra = "") =>
  `<!doctype html><html lang="en"><head><title>x</title>${extra}</head><body></body></html>`;

await t("surfaces are recognised by path", () => {
  const cases = {
    "/content/math/": "front",
    "/content/math/grade-6/ratios/": "front",
    "/math/fluency-lab/": "shell",
    "/math/fluency-lab/grade-6/unit-rates/": "shell",
    "/math/fluency-lab/skills/": "shell",
    "/math/fluency-lab/adults.html": "shell",
    "/math/fluency-lab/lab.html": "lab",
    "/math/fluency-lab/family/": "family",
    "/math/fluency-lab/family/play.html": "family",
    "/math/fluency-lab/reality/": null,
    "/math/unit-3/": null,
    "/content/ela/": null,
    "/access-practice-lab/": null,
  };
  for (const [path, want] of Object.entries(cases)) assert.equal(mathSurface(path), want, path);
});

await t("the lab host adds the marker and the sheets, once", () => {
  const out = mathAtlasHtml(page(), "/math/fluency-lab/grade-6/unit-rates/");
  assert.match(out, /<html lang="en" data-lpm="shell">/);
  assert.match(out, /lp-math\.css\?v=/);
  assert.match(out, /lp-math-lab\.css\?v=/);
  assert.match(out, /plus-jakarta-sans-source-serif-4-lp\.css/);
  assert.doesNotMatch(out, /lp-math-front/);
  assert.equal(mathAtlasHtml(out, "/math/fluency-lab/"), out, "idempotent");
  const front = mathAtlasHtml(page('<meta name="lp-front" content="1">'), "/content/math/");
  assert.match(front, /data-lpm="front"/);
  assert.match(front, /lp-math-front\.css/);
  assert.doesNotMatch(front, /lp-math-lab|plus-jakarta/);
  // A front page gets no lab branding; it does get the account bar every layout shares (account-bar.js, accounts-c).
  assert.equal(
    brandLabHtml(page('<meta name="lp-front" content="1">'), "/content/ela/"),
    accountBarHtml(page('<meta name="lp-front" content="1">'), "/content/ela/"),
  );
});

await t("eduwonderlab.com and non-math pages are untouched", async () => {
  const html = page();
  const res = await brandLabResponse(
    new Response(html, { headers: { "content-type": "text/html" } }),
    new URL("https://eduwonderlab.com/math/fluency-lab/"),
  );
  assert.equal(await res.text(), html);
  assert.equal(mathAtlasHtml(html, "/math/unit-3/"), html);
  const lp = await brandLabResponse(
    new Response(html, { headers: { "content-type": "text/html" } }),
    new URL("https://thelanguagepage.com/math/fluency-lab/"),
  );
  assert.match(await lp.text(), /data-lpm="shell"/);
});

await t("the cache-bust version matches the three sheets", () => {
  const hash = createHash("sha1");
  for (const f of ["lp-math.css", "lp-math-front.css", "lp-math-lab.css"]) hash.update(read(`math/lp-atlas/${f}`));
  assert.equal(MATH_ATLAS.version, hash.digest("hex").slice(0, 8), "bump MATH_ATLAS.version in functions/_lib/language-page.js");
});

await t("the palette mirrors engine/design/atlas.css and has no purple", () => {
  const atlas = read("engine/design/atlas.css");
  const css = read("math/lp-atlas/lp-math.css");
  const token = (src, name) => new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i").exec(src)?.[1]?.toLowerCase();
  const pairs = {
    "--lpm-ink": "--harbor-800",
    "--lpm-paper": "--paper",
    "--lpm-paper-deep": "--paper-deep",
    "--lpm-a": "--listen-bright",
    "--lpm-a-ink": "--listen-ink",
    "--lpm-a-soft": "--listen-soft",
    "--lpm-b": "--write-bright",
    "--lpm-b-ink": "--write-ink",
    "--lpm-b-soft": "--write-soft",
    "--lpm-x": "--speak-fill",
    "--lpm-x-ink": "--speak-ink",
    "--lpm-x-soft": "--speak-soft",
    "--lpm-c-soft": "--read-soft",
  };
  for (const [mine, theirs] of Object.entries(pairs))
    assert.equal(token(css, mine), token(atlas, theirs), `${mine} drifted from ${theirs}`);
  for (const f of ["lp-math.css", "lp-math-front.css", "lp-math-lab.css"])
    for (const hex of read(`math/lp-atlas/${f}`).match(/#[0-9a-f]{6}\b/gi) ?? []) {
      const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
      const max = Math.max(r, g, b);
      const d = max - Math.min(r, g, b);
      if (d < 0.08) continue;
      const h = (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
      const hue = (h + 360) % 360;
      assert.ok(hue < 255 || hue > 335, `${f}: ${hex} is purple-ish (hue ${Math.round(hue)})`);
    }
});

console.log(`lp-math-atlas: ${passed} passed`);
