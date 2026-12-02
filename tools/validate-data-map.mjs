#!/usr/bin/env node
// Data map gate. data/data-map.json is the one source of truth for what the site collects, sends and keeps.
// This fails when source code adds a server-side storage write, an AI call or a cross-origin request from a file no
// declared flow covers, when a flow names a file, table or storage key that does not exist, when a flow lacks its
// retention, deletion or processor fields, and when the generated page /about/data-map/ is stale.
//
//   node tools/validate-data-map.mjs [--root <dir>]     exit 0 pass, 1 findings, 3 tool error
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listFiles } from "../shared/privacy/inventory-files.mjs";
import { PAGE, renderPage } from "./generate-data-map-page.mjs";
import {
  checkDataMap,
  isClientFile,
  isServerFile,
  MIGRATION_DIRS,
  scanClient,
  scanServer,
} from "./lib/data-map-scan.mjs";
import { loadInventory } from "./privacy-inventory.mjs";

const HERE = resolve(fileURLToPath(import.meta.url), "../..");
export const MAP_PATH = "data/data-map.json";
// Floors: a sweep that finds almost nothing means a scanner stopped matching, not a clean site.
export const FLOORS = { server: 40, client: 8, files: 1000 };

const CREATE_TABLE = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?([A-Za-z_]\w*)[`"]?\s*\(/gi;

const diskCache = new Map(); // one read of the tree per process; the tests call checkRoot many times

function readTree(root) {
  if (diskCache.has(root)) return diskCache.get(root);
  const all = listFiles(root, ["."]);
  const text = {};
  for (const f of all) {
    if (!(isServerFile(f) || isClientFile(f))) continue;
    try {
      text[f] = readFileSync(join(root, f), "utf8");
    } catch {}
  }
  const tableNames = new Set();
  for (const f of Object.keys(text)) {
    if (!isServerFile(f)) continue;
    for (const m of text[f].matchAll(CREATE_TABLE)) tableNames.add(m[1]);
  }
  for (const f of all) {
    if (!f.endsWith(".sql") || !MIGRATION_DIRS.some((d) => f.startsWith(`${d}/`))) continue;
    for (const m of readFileSync(join(root, f), "utf8").matchAll(CREATE_TABLE))
      tableNames.add(m[1]);
  }
  const inv = loadInventory(root);
  const tree = { all, text, tableNames, inv, scans: null };
  diskCache.set(root, tree);
  return tree;
}

export function loadScans(root, extraFiles = {}) {
  const tree = readTree(root);
  tree.scans ??= { server: scanServer(tree.text), client: scanClient(tree.text) };
  const scans = Object.keys(extraFiles).length
    ? {
        server: [...tree.scans.server, ...scanServer(extraFiles)],
        client: [...tree.scans.client, ...scanClient(extraFiles)],
      }
    : tree.scans;
  return { scans, tableNames: tree.tableNames, files: tree.all.length, inv: tree.inv };
}

export function floorProblems(scans, files) {
  const out = [];
  if (files < FLOORS.files)
    out.push(`only ${files} tracked files; a sweep that finds nothing proves nothing`);
  if (scans.server.length < FLOORS.server)
    out.push(
      `server scan found ${scans.server.length} call sites (floor ${FLOORS.server}); a scanner stopped matching`,
    );
  if (scans.client.length < FLOORS.client)
    out.push(
      `client scan found ${scans.client.length} call sites (floor ${FLOORS.client}); a scanner stopped matching`,
    );
  return out;
}

export function checkRoot(root, { extraFiles = {}, mutate } = {}) {
  const map = JSON.parse(readFileSync(join(root, MAP_PATH), "utf8"));
  if (mutate) mutate(map);
  const { scans, tableNames, files, inv } = loadScans(root, extraFiles);
  const deviceFields = new Set(
    inv.annotations.data.filter((a) => a.store === "device").map((a) => a.field),
  );
  const errors = checkDataMap(map, scans, {
    exists: (p) => existsSync(join(root, p)),
    knownTables: new Set([...tableNames, ...inv.tables.keys()]),
    deviceFields,
  });
  const floor = floorProblems(scans, files);
  const page = existsSync(join(root, PAGE)) ? readFileSync(join(root, PAGE), "utf8") : null;
  let rendered = null;
  try {
    rendered = renderPage(map);
  } catch {
    // an incomplete flow cannot be rendered; the flow's own error is already in the list
  }
  if (rendered !== null && page !== rendered)
    errors.push(`${PAGE} is stale or missing; run node tools/generate-data-map-page.mjs`);
  return { map, scans, errors: [...floor, ...errors] };
}

function main() {
  const at = process.argv.indexOf("--root");
  const root = at > 0 ? resolve(process.argv[at + 1]) : HERE;
  const { map, scans, errors } = checkRoot(root);
  for (const e of errors) console.error(`DATA-MAP ${e}`);
  console.log(
    `validate-data-map: ${map.flows.length} flows, ${scans.server.length} server and ${scans.client.length} client call sites, ${errors.length} problem(s)`,
  );
  process.exit(errors.length ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`validate-data-map error: ${error.message}`);
    process.exit(3);
  }
}
