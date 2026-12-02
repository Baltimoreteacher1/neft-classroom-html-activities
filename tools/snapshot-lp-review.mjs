#!/usr/bin/env node
// npm run snapshot:lp-review -- [--base https://thelanguagepage.com]
// Copies the public review status (roles, dates and hashes; no names, no content) into data/lp-review/status-snapshot.json
// so the repo gate can check any "reviewed" it carries against the registry. Read-only against the site; writes one local file.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SNAPSHOT_FILE = "data/lp-review/status-snapshot.json";

/** Only reviewed targets are kept (a pending target is the absence of a record). */
export function buildSnapshot(payload, base, now = new Date()) {
  if (!payload?.ok || !payload.blocks)
    throw new Error("the status endpoint did not return a block list");
  const blocks = {};
  for (const [id, b] of Object.entries(payload.blocks)) {
    const targets = b.targets
      .filter((t) => t.state === "reviewed")
      .map(({ dimension, lang, state, reviewedHash, role, date }) => ({
        dimension,
        lang,
        state,
        reviewedHash,
        role,
        date,
      }));
    if (targets.length) blocks[id] = { targets };
  }
  return {
    schema: "lp.review.snapshot/1",
    note: "What the public status endpoint reported at capture time. Written only by `npm run snapshot:lp-review`; empty means no person has reviewed anything yet. The gate checks it against the registry; the live pages read the endpoint, never this file.",
    capturedAt: now.toISOString(),
    base,
    blocks,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--base");
  const base = (i > 0 ? process.argv[i + 1] : "https://thelanguagepage.com").replace(/\/$/, "");
  const res = await fetch(`${base}/api/review/lp/status`);
  if (!res.ok) throw new Error(`${base}/api/review/lp/status answered ${res.status}`);
  const snap = buildSnapshot(await res.json(), base);
  fs.writeFileSync(path.join(ROOT, SNAPSHOT_FILE), `${JSON.stringify(snap, null, 2)}\n`);
  console.log(
    `snapshot: ${Object.keys(snap.blocks).length} blocks with a human review, written to ${SNAPSHOT_FILE}`,
  );
}
