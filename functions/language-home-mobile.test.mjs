import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { brandLabHtml } from "./_lib/language-page.js";

test("mobile home stylesheet is scoped to the Language Page home and has a current version", () => {
  const shell = '<html><head><title>ACCESS Practice Lab</title></head><body></body></html>';
  const css = readFileSync(new URL("../assets/language-home-mobile.css", import.meta.url));
  const version = createHash("sha256").update(css).digest("hex").slice(0, 8);
  const href = `/assets/language-home-mobile.css?v=${version}`;
  for (const path of ["/", "/access-practice-lab", "/access-practice-lab/"]) {
    assert.equal(brandLabHtml(shell, path).split(href).length - 1, 1, path);
  }
  for (const path of ["/access-practice-lab/students", "/access-teacher/", "/content/math/"]) {
    assert.ok(!brandLabHtml(shell, path).includes(href), path);
  }
});
