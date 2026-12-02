#!/usr/bin/env node
// npm run generate:lp-review [-- --check]
// Rebuilds shared/lp-review/registry.generated.js and the review packs under access-practice-lab/content/review/.
// --check writes nothing and fails when a committed file differs (a stale registry would let a changed text keep
// its old hash, so an edit would not invalidate its review).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAll, PACK_DIR, REGISTRY_FILE, registryModule } from "./lib/lp-review-build.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const abs = (p) => path.join(ROOT, p);
export const diskIo = {
  read: (p) => fs.readFileSync(abs(p), "utf8"),
  list: (d) => (fs.existsSync(abs(d)) ? fs.readdirSync(abs(d)).sort() : []),
};

/** Differences between a fresh build and what is committed: [{file, why}]. */
export async function staleness(io = diskIo) {
  const { registry, packs } = await buildAll(io);
  const issues = [];
  const want = new Map([[REGISTRY_FILE, registryModule(registry)], ...packs]);
  for (const [file, text] of want) {
    if (!fs.existsSync(abs(file))) issues.push({ file, why: "missing" });
    else if (fs.readFileSync(abs(file), "utf8") !== text)
      issues.push({ file, why: "differs from a fresh build" });
  }
  if (fs.existsSync(abs(PACK_DIR)))
    for (const f of fs.readdirSync(abs(PACK_DIR)))
      if (!want.has(`${PACK_DIR}/${f}`))
        issues.push({ file: `${PACK_DIR}/${f}`, why: "no block owns this pack" });
  return { issues, want, registry };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const { issues, want, registry } = await staleness();
  if (check) {
    for (const i of issues) console.error(`stale: ${i.file}: ${i.why}`);
    console.log(`lp-review registry: ${registry.length} blocks, ${issues.length} stale file(s)`);
    process.exit(issues.length ? 1 : 0);
  }
  fs.mkdirSync(abs(PACK_DIR), { recursive: true });
  for (const [file, text] of want) fs.writeFileSync(abs(file), text);
  for (const i of issues.filter((x) => x.why.startsWith("no block"))) fs.rmSync(abs(i.file));
  console.log(`lp-review registry: wrote ${registry.length} blocks and ${want.size - 1} packs`);
}
