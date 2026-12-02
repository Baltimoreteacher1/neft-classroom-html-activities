#!/usr/bin/env node
// Put the access profile tags first in <head> of every hand-authored Language Page page. Idempotent.
//   node tools/wire-a11y-profile.mjs          write
//   node tools/wire-a11y-profile.mjs --check  fail when a page is missing them
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { profilePages, withAccessProfile } from "./lib/a11y-profile-pages.mjs";

const root = process.cwd();
const check = process.argv.includes("--check");
const stale = [];
for (const page of profilePages(root)) {
  const html = readFileSync(join(root, page), "utf8");
  const next = withAccessProfile(html);
  if (next === html) continue;
  stale.push(page);
  if (!check) writeFileSync(join(root, page), next);
}
if (check && stale.length) {
  console.error(
    `FAIL wire-a11y-profile: ${stale.length} page(s) lack the profile tags:\n  ${stale.join("\n  ")}`,
  );
  process.exit(1);
}
console.log(
  check ? "PASS wire-a11y-profile" : `wire-a11y-profile: updated ${stale.length} page(s)`,
);
