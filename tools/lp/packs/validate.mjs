#!/usr/bin/env node
// Checks every instructional pack.   node tools/lp/packs/validate.mjs            errors and review status
//                                    node tools/lp/packs/validate.mjs --hash <id>  the hash a review record needs
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadProgressions, loadRefs, readPackFiles } from "./load.mjs";
import {
  isApproved,
  isReleased,
  packHash,
  reviewRows,
  validatePack,
  validatePackSet,
} from "./schema.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

/** Every problem in the pack files under `root`. The build calls this and stops on the first non-empty result. */
export function packErrors(root = ROOT) {
  const files = readPackFiles(root);
  const progressions = loadProgressions(root);
  const refs = loadRefs(root);
  return [
    ...files.flatMap(({ file, pack }) => validatePack(pack, { refs, progressions, file })),
    ...validatePackSet(
      files.map((f) => f.pack),
      progressions,
    ),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const packs = readPackFiles(ROOT).map((f) => f.pack);
  const at = process.argv.indexOf("--hash");
  if (at > 0) {
    const pack = packs.find((p) => p.id === process.argv[at + 1]);
    if (!pack) {
      console.error(`No pack has the id "${process.argv[at + 1]}".`);
      process.exit(1);
    }
    console.log(packHash(pack));
    process.exit(0);
  }
  const errs = packErrors();
  for (const e of errs) console.error(`error: ${e}`);
  for (const p of packs) {
    const rows = reviewRows(p);
    const n = rows.filter((r) => r.state === "reviewed").length;
    const changed = rows.filter((r) => r.state === "changed").map((r) => r.dimension);
    console.log(
      `${p.id} r${p.revision}: ${isApproved(p) ? "APPROVED, will be published" : isReleased(p) ? "RELEASED by the site owner, will be published" : "draft, preview only"} (${n}/${rows.length} reviews${changed.length ? `; text changed since review: ${changed.join(", ")}` : ""})`,
    );
  }
  console.log(`${packs.length} packs, ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}
