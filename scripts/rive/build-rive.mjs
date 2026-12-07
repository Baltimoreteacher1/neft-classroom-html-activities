#!/usr/bin/env node
// Builds and checks every Rive experience asset.
//
//   node scripts/rive/build-rive.mjs            check only (offline, no Rive CLI needed): the gate
//   node scripts/rive/build-rive.mjs --publish  verify + inspect + publish changed projects, rewrite the manifest
//   node scripts/rive/build-rive.mjs --publish --force   republish every project (spends Rive publishes)
//
// Source of truth: rive/<id>/ (rive.yaml, *.rml, contract.json). Output: assets/rive/<id>.riv and
// assets/rive/manifest.json. A project is republished only when its source hash changes, because a Free Rive
// workspace allows 50 publishes a month. See docs/rive/README.md.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SRC = join(ROOT, "rive");
const OUT = join(ROOT, "assets/rive");
const MANIFEST = join(OUT, "manifest.json");
export const BUDGET_BYTES = 80 * 1024; // per asset; the shared runtime is budgeted separately (docs/rive/README.md)
const PROP_TYPES = new Set(["enum", "boolean", "number", "trigger", "string", "color"]);

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

function filesOf(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === "build" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...filesOf(p));
    else out.push(p);
  }
  return out;
}

export function sourceHash(dir) {
  const h = createHash("sha256");
  for (const f of filesOf(dir)) h.update(relative(dir, f)).update("\0").update(readFileSync(f));
  return h.digest("hex");
}

export function projects() {
  if (!existsSync(SRC)) return [];
  return readdirSync(SRC)
    .filter((d) => existsSync(join(SRC, d, "rive.yaml")))
    .sort();
}

/** Validates one contract.json against its RML. Returns a list of problems (empty = fine). */
export function contractProblems(id, contract, rml) {
  const p = [];
  if (!contract || typeof contract !== "object")
    return [`${id}: contract.json missing or not an object`];
  if (contract.id !== id) p.push(`${id}: contract id "${contract.id}" does not match its folder`);
  for (const k of ["artboard", "stateMachine", "purpose", "fallback"]) {
    if (typeof contract[k] !== "string" || !contract[k].trim())
      p.push(`${id}: contract.${k} is required`);
  }
  if (!Array.isArray(contract.usedBy) || !contract.usedBy.length)
    p.push(`${id}: contract.usedBy must list the host files`);
  for (const f of contract.usedBy || [])
    if (!existsSync(join(ROOT, f))) p.push(`${id}: usedBy file ${f} does not exist`);
  if (contract.artboard && !rml.includes(`name="${contract.artboard}"`))
    p.push(`${id}: artboard "${contract.artboard}" not in the RML`);
  if (
    contract.stateMachine &&
    !new RegExp(`<StateMachine[^>]*name="${contract.stateMachine}"`).test(rml)
  )
    p.push(`${id}: state machine "${contract.stateMachine}" not in the RML`);
  const props = contract.viewModel?.properties || {};
  if (!Object.keys(props).length)
    p.push(`${id}: contract.viewModel.properties is empty (Rive must be driven by host state)`);
  for (const [name, spec] of Object.entries(props)) {
    if (!PROP_TYPES.has(spec.type)) p.push(`${id}: property ${name} has unknown type ${spec.type}`);
    if (!new RegExp(`<ViewModelProperty\\w*[^>]*name="${name}"`).test(rml))
      p.push(`${id}: property ${name} not declared in the RML`);
    if (spec.type === "enum") {
      if (!Array.isArray(spec.values) || !spec.values.length)
        p.push(`${id}: enum ${name} lists no values`);
      for (const v of spec.values || [])
        if (!rml.includes(`key="${v}"`)) p.push(`${id}: enum ${name} value "${v}" not in the RML`);
    }
  }
  return p;
}

function readContract(id) {
  const dir = join(SRC, id);
  const contract = JSON.parse(readFileSync(join(dir, "contract.json"), "utf8"));
  const rml = filesOf(dir)
    .filter((f) => f.endsWith(".rml"))
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");
  return { dir, contract, rml };
}

/** Verify, inspect, then publish once. Returns the CLI's combined output (the watermark notice is on stderr). */
function publish(id, dir) {
  const run = (args) => {
    const r = spawnSync("rive", args, { encoding: "utf8" });
    if (r.error) throw new Error(`${id}: cannot run the Rive CLI (${r.error.message})`);
    if (r.status !== 0)
      throw new Error(`${id}: rive ${args.join(" ")} failed\n${r.stderr || r.stdout}`);
    return `${r.stdout}\n${r.stderr}`;
  };
  run([dir, "--verify"]);
  const inspect = JSON.parse(
    spawnSync("rive", ["inspect", dir, "--summary"], { encoding: "utf8" }).stdout || "{}",
  );
  const errors = (inspect.problems || []).filter((x) => x.severity === "error");
  if (errors.length)
    throw new Error(`${id}: rive inspect errors\n${JSON.stringify(errors, null, 2)}`);
  return run([dir, "--publish", `--output-dir=${OUT}`]);
}

function main() {
  const args = new Set(process.argv.slice(2));
  const doPublish = args.has("--publish");
  const force = args.has("--force");
  const manifest = existsSync(MANIFEST)
    ? JSON.parse(readFileSync(MANIFEST, "utf8"))
    : { version: 1, runtime: null, assets: {} };
  const problems = [];
  const ids = projects();
  if (!ids.length)
    problems.push("no Rive projects found under rive/ (a sweep of zero projects fails)");

  for (const id of ids) {
    const { dir, contract, rml } = readContract(id);
    problems.push(...contractProblems(id, contract, rml));
    const hash = sourceHash(dir);
    const prev = manifest.assets[id];
    const file = join(OUT, `${id}.riv`);
    if (doPublish && (force || !prev || prev.sourceHash !== hash || !existsSync(file))) {
      const log = publish(id, dir);
      const buf = readFileSync(file);
      manifest.assets[id] = {
        file: `${id}.riv`,
        bytes: buf.length,
        sha256: sha(buf),
        sourceHash: hash,
        artboard: contract.artboard,
        stateMachine: contract.stateMachine,
        watermarked: /watermarked:/.test(log),
        properties: contract.viewModel.properties,
        purpose: contract.purpose,
        fallback: contract.fallback,
        usedBy: contract.usedBy,
      };
      console.log(
        `published ${id} (${buf.length} bytes${manifest.assets[id].watermarked ? ", watermarked" : ""})`,
      );
    } else if (doPublish) {
      // Keep contract-derived fields current without spending a publish.
      Object.assign(prev, {
        artboard: contract.artboard,
        stateMachine: contract.stateMachine,
        properties: contract.viewModel.properties,
        purpose: contract.purpose,
        fallback: contract.fallback,
        usedBy: contract.usedBy,
      });
    }
    const entry = manifest.assets[id];
    if (!entry) {
      problems.push(`${id}: no manifest entry; run node scripts/rive/build-rive.mjs --publish`);
      continue;
    }
    if (entry.sourceHash !== hash)
      problems.push(`${id}: source changed since the last publish; run --publish`);
    if (!existsSync(file)) problems.push(`${id}: ${relative(ROOT, file)} missing`);
    else {
      const buf = readFileSync(file);
      if (sha(buf) !== entry.sha256)
        problems.push(`${id}: ${id}.riv does not match the manifest sha256`);
      if (buf.length > BUDGET_BYTES)
        problems.push(`${id}: ${buf.length} bytes is over the ${BUDGET_BYTES}-byte asset budget`);
    }
    if (JSON.stringify(entry.properties) !== JSON.stringify(contract.viewModel?.properties))
      problems.push(`${id}: manifest properties are stale against contract.json; run --publish`);
  }
  for (const id of Object.keys(manifest.assets))
    if (!ids.includes(id)) problems.push(`${id}: manifest entry has no rive/${id}/ source`);

  const runtimeDir = join(ROOT, "assets/vendor/rive-canvas-lite-2.57.1");
  for (const f of ["rive.js", "rive.wasm", "rive_fallback.wasm", "LICENSE"])
    if (!existsSync(join(runtimeDir, f))) problems.push(`runtime file missing: ${f}`);
  manifest.runtime = {
    package: "@rive-app/canvas-lite",
    version: "2.57.1",
    dir: "assets/vendor/rive-canvas-lite-2.57.1",
  };

  if (doPublish) writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  if (problems.length) {
    console.error(`FAIL validate:rive (${problems.length})\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }
  const wm = Object.values(manifest.assets).filter((a) => a.watermarked).length;
  console.log(
    `PASS validate:rive ${ids.length} assets` +
      (wm
        ? ` (${wm} watermarked: off in production until republished from a paid Rive workspace)`
        : ""),
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
