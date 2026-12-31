#!/usr/bin/env node
// CI's run of `npm run validate`: every gate in that chain except the unit suite, which CI runs in its own job.
// It does not stop at the first failure, so one run reports every failing gate. package.json stays the only list.
//
// Two things keep it from taking 90 minutes:
//   - Many gates also call test files by name. `npm test` finds and runs every *.test file in the unit-test job, and
//     the required verdict needs both jobs, so a plain call to one is skipped here and named in the log. A call with
//     an environment variable, an argument or a glob is not provably the same run, so it stays.
//   - validate:access-lab is about half of the total, so it runs beside the other gates. Two browser gates at once
//     is the limit scripts/qa-run.mjs already uses. Gates that measure speed run last, with nothing beside them.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { delimiter, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TEST_FILE = String.raw`(?!\S*(?:node_modules|dist|coverage|/\.|\.\.)/?)[\w/-][\w/.-]*\.test\.(?:mjs|cjs|js)`;
const SUITE_CALL = new RegExp(`^node (?:--test )?${TEST_FILE}(?: ${TEST_FILE})*$`);
const LONG_GATES = new Set(["npm run validate:access-lab"]);
const TIMED_GATES = new Set([
  "npm run validate:family-performance",
  "npm run validate:family-visual",
]);

const links = (chain) => chain.split("&&").map((command) => command.trim());

export function ciGates(validate) {
  const commands = links(validate);
  // Splitting on && is only safe while every link is a plain script call.
  const odd = commands.find((command) => !/^npm (test|run [\w:.-]+)$/.test(command));
  if (odd !== undefined) throw new Error(`validate has a link CI cannot run on its own: ${odd}`);
  return commands.filter((command) => command !== "npm run test" && command !== "npm test");
}

/** Splits a gate into the commands CI must run and the test files the unit-test job already runs. */
export function gatePlan(gate, scripts) {
  const run = [];
  const covered = [];
  const visit = (command) => {
    const name = /^npm run ([\w:.-]+)$/.exec(command)?.[1];
    // A script with npm pre/post hooks, or with shell syntax beyond &&, must stay whole.
    const plain =
      name &&
      scripts[name] &&
      !scripts[`pre${name}`] &&
      !scripts[`post${name}`] &&
      !/[|;()<>`$\n]|(^|[^&])&([^&]|$)/.test(scripts[name]);
    if (plain) links(scripts[name]).forEach(visit);
    else if (SUITE_CALL.test(command)) covered.push(command);
    else run.push(command);
  };
  visit(gate);
  // Nothing to skip: run the gate exactly as package.json has it.
  return covered.length ? { run, covered } : { run: [gate], covered };
}

/** Lanes run side by side; `last` runs alone after both. */
export function schedule(gates) {
  return {
    lanes: [
      gates.filter((gate) => LONG_GATES.has(gate)),
      gates.filter((gate) => !LONG_GATES.has(gate) && !TIMED_GATES.has(gate)),
    ],
    last: gates.filter((gate) => TIMED_GATES.has(gate)),
  };
}

function runShell(command) {
  const env = {
    ...process.env,
    PATH: `${resolve(ROOT, "node_modules/.bin")}${delimiter}${process.env.PATH}`,
  };
  return new Promise((done) => {
    const output = [];
    const child = spawn(command, {
      shell: true,
      cwd: ROOT,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => output.push(chunk));
    child.on("error", (error) => done({ ok: false, output: String(error) }));
    child.on("close", (code) => done({ ok: code === 0, output: Buffer.concat(output).toString() }));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { scripts } = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
  const gates = ciGates(scripts.validate);
  const failed = [];
  // Output is printed when a gate ends, so two gates never mix their lines.
  const runGate = async (gate) => {
    const label = `[${gates.indexOf(gate) + 1}/${gates.length}]`;
    const { run, covered } = gatePlan(gate, scripts);
    const started = Date.now();
    console.log(`${label} started ${gate}`);
    const { ok, output } = run.length ? await runShell(run.join(" && ")) : { ok: true, output: "" };
    const skipped = covered.map((command) => `  in the unit-test job: ${command}\n`).join("");
    console.log(
      `\n${label} ${gate}\n${skipped}${output}${label} ${ok ? "ok" : "FAILED"} in ${Math.round((Date.now() - started) / 1000)}s`,
    );
    if (!ok) failed.push(gate);
  };
  const runLane = async (lane) => {
    for (const gate of lane) await runGate(gate);
  };
  const { lanes, last } = schedule(gates);
  await Promise.all(lanes.map(runLane));
  await runLane(last);
  console.log(
    failed.length
      ? `\n${failed.length} of ${gates.length} gates failed:\n  ${failed.join("\n  ")}`
      : `\nAll ${gates.length} gates passed.`,
  );
  process.exitCode = failed.length ? 1 : 0;
}
