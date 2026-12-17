#!/usr/bin/env node
// Gate for the .bridge file (Episode Maker, access-practice-lab/src/bridge-city/bridge-file.js).
//   node tools/validate-bridge-files.mjs
// A .bridge file is text a student saved and a teacher opens, so the way in is checked like an upload: schema, size cap, text only,
// no markup, link, address or data URI, panel and branch limits. It runs the page's own parser on good files (all must open) and on a
// malicious set built in code (every one must be refused) before it judges anything else, and it fails on an empty sweep.
// It also checks that no file of the Maker can make a request, that the art kit's names all have labels, and that
// a file's text is never written back as markup.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAX_BYTES,
  parseFile,
  problems,
  toFileText,
} from "../access-practice-lab/src/bridge-city/bridge-file.js";
import { missingLabels } from "../access-practice-lab/src/bridge-city/maker-labels.js";
import { goodFiles, maliciousFiles } from "./city/bridge-fixtures.mjs";
import { assertNonEmpty } from "./lib/non-empty.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const failures = [];
const fail = (m) => failures.push(m);

// 1. good files open, and a saved file opens again unchanged
const good = goodFiles();
assertNonEmpty("good .bridge fixtures", good, "tools/city/bridge-fixtures.mjs", 3);
for (const f of good) {
  const text = JSON.stringify(f);
  const r = parseFile(text);
  if (!r.ok) fail(`good file "${f.title}" was refused: ${r.code} at ${r.at}`);
  else if (parseFile(toFileText(r.episode)).ok !== true)
    fail(`good file "${f.title}" does not survive a save and an open`);
}

// 2. every malicious file is refused
const bad = maliciousFiles();
assertNonEmpty("malicious .bridge fixtures", bad, "tools/city/bridge-fixtures.mjs", 40);
for (const [name, text] of bad) {
  let r;
  try {
    r = parseFile(text);
  } catch (e) {
    fail(`malicious file "${name}" made the parser throw: ${e.message}`);
    continue;
  }
  if (r.ok) fail(`malicious file "${name}" was ACCEPTED`);
}

// 3. the checks themselves still fire: break a good file one field at a time and expect a named problem
const probe = JSON.parse(JSON.stringify(good[0]));
probe.open[0].t = "<b>x</b>";
if (!problems(probe).some((p) => p.code === "unsafe"))
  fail("self-test: markup in text no longer reports 'unsafe'");
if (parseFile(`${JSON.stringify(good[0])}${" ".repeat(MAX_BYTES)}`).code !== "size")
  fail("self-test: the size cap no longer reports 'size'");

// 4. every name in the art kit has a label in both languages
const gaps = missingLabels();
if (gaps.length) fail(`names with no label: ${gaps.join(", ")}`);

// 5. the Maker's files cannot make a request or write a file's text back as markup
const files = ["bridge-file", "maker-labels", "maker-store", "maker-ui", "premiere-ui"].map((n) =>
  join(root, `access-practice-lab/src/bridge-city/${n}.js`),
);
assertNonEmpty(
  "Maker source files",
  files.filter((f) => readFileSync(f, "utf8").length > 0),
  "access-practice-lab/src/bridge-city",
  5,
);
const NET =
  /\b(?:fetch|sendBeacon|XMLHttpRequest|WebSocket|EventSource|importScripts)\s*\(|navigator\.sendBeacon|new\s+(?:WebSocket|EventSource)\b|\beval\s*\(|new\s+Function\s*\(|document\.write\s*\(/;
for (const f of files) {
  const text = readFileSync(f, "utf8").replace(/\/\/.*$/gm, "");
  const hit = NET.exec(text);
  if (hit)
    fail(
      `${f.split("/").pop()}: ${hit[0]} (the Maker makes no request and builds no code from text)`,
    );
}
const ui = readFileSync(files[3], "utf8");
if (/\.innerHTML\s*=\s*(?!\s|toHtml\(|panelArt\()/.test(ui))
  fail("maker-ui.js writes innerHTML from something other than toHtml() or panelArt()");

if (failures.length) {
  console.error(`validate-bridge-files: ${failures.length} problem(s)`);
  for (const m of failures) console.error(`  FAIL ${m}`);
  process.exit(1);
}
console.log(
  `validate-bridge-files: ${good.length} good files open, ${bad.length} malicious files refused, no request in ${files.length} Maker files`,
);
