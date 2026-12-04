#!/usr/bin/env node
// Translator bundle CLI.
//   node tools/language-bundle.mjs export <code> [--format json|csv] [--corpus ui,directions,feedback,glossary] [--out file]
//   node tools/language-bundle.mjs import <code> <file.json|file.csv> [--strict] [--partial] [--dry-run]
// export writes every string with context, maximum length and placeholders. import validates placeholders, length, HTML
// safety and glossary terms, then stores accepted text as draft-unreviewed. It never writes a reviewed state.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  exportBundle,
  readBundle,
  toCsv,
  validateRows,
  writeImport,
} from "./lib/language-bundle.mjs";
import { CORPORA } from "./lib/language-catalog.mjs";
import { loadRegistry } from "./lib/language-registry.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const [, , cmd, code, file, ...rest] = process.argv;
const args = [file, ...rest].filter(Boolean);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : undefined);

const fail = (m) => {
  console.error(m);
  process.exit(1);
};
if (!["export", "import"].includes(cmd) || !code)
  fail("usage: language-bundle.mjs export|import <code> [file] [options]");
const lang = loadRegistry(ROOT).languages.find((l) => l.code === code);
if (!lang)
  fail(
    `${code} is not in data/languages/registry.json. Add it there first (status draft or planned).`,
  );

if (cmd === "export") {
  const corpora = (opt("corpus") ?? CORPORA.join(",")).split(",");
  const bad = corpora.filter((c) => !CORPORA.includes(c));
  if (bad.length) fail(`unknown corpus: ${bad.join(", ")}`);
  const bundle = exportBundle(ROOT, code, corpora);
  const csv = (opt("format") ?? "json") === "csv";
  const out = opt("out") ?? `language-bundle-${code}.${csv ? "csv" : "json"}`;
  writeFileSync(out, csv ? toCsv(bundle) : `${JSON.stringify(bundle, null, 1)}\n`);
  console.log(`wrote ${out}: ${bundle.units.length} strings for ${lang.englishName} (${code})`);
} else {
  const target = args.find((a) => !a.startsWith("--") && a !== opt("corpus"));
  if (!target) fail("import needs a bundle file");
  const res = validateRows(ROOT, code, readBundle(readFileSync(target, "utf8"), target), {
    strict: flag("strict"),
  });
  for (const r of res.rejected) console.error(`REJECT ${r.id}: ${r.errors.join("; ")}`);
  for (const w of res.warnings) console.warn(`warn ${w}`);
  console.log(
    `${res.accepted.length} accepted, ${res.rejected.length} rejected, ${res.skipped} untranslated rows skipped`,
  );
  if (res.rejected.length && !flag("partial"))
    fail("nothing written: fix the rejected rows or pass --partial");
  if (!res.accepted.length)
    process.exit(
      skipExit(
        "no translated rows were accepted, so nothing was imported",
        "Fill in the translations in the bundle file and run the import again.",
      ),
    );
  if (flag("dry-run")) process.exit(0);
  const written = writeImport(ROOT, code, res.accepted, {
    importedOn: new Date().toISOString().slice(0, 10),
  });
  console.log(`wrote ${written.join(", ")} (all draft-unreviewed)`);
}
