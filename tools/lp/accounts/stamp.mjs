#!/usr/bin/env node
// Writes the hash of the account bar's files into functions/_lib/account-bar.js, so browsers fetch a changed bar.
import { createHash } from "node:crypto";
import fs from "node:fs";

const at = (file) => new URL(`../../../${file}`, import.meta.url);
const hash = createHash("sha256");
for (const file of ["bar.css", "bar.js", "device.js", "sync.js", "merge.js", "work-keys.js"])
  hash.update(fs.readFileSync(at(`shared/accounts/${file}`)));
const version = hash.digest("hex").slice(0, 8);
const target = at("functions/_lib/account-bar.js");
const text = fs.readFileSync(target, "utf8");
const next = text.replace(/BAR_VERSION = "[0-9a-f]{8}"/, `BAR_VERSION = "${version}"`);
if (process.argv.includes("--check")) {
  if (next !== text) {
    console.error(
      "stale: BAR_VERSION (run node tools/lp/accounts/stamp.mjs, then npm run build:lp)",
    );
    process.exit(1);
  }
} else fs.writeFileSync(target, next);
console.log(`account bar ${version}`);
