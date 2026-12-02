import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { toCsv } from "./csv.mjs";

/** Write a file under a pack's output dir, creating folders. Returns the path. */
export function writeOut(outDir, name, content) {
  const p = join(outDir, name);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  return p;
}

export const writeCsv = (outDir, name, columns, rows) =>
  writeOut(outDir, name, toCsv(columns, rows));
export const writeJsonl = (outDir, name, rows) =>
  writeOut(outDir, name, `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`);

/** Stable short id from text. */
import { createHash } from "node:crypto";
export const shortHash = (s, n = 12) =>
  createHash("sha1").update(String(s)).digest("hex").slice(0, n);
