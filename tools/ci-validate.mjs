#!/usr/bin/env node
// CI's run of `npm run validate`: every gate in that chain except the unit suite, which CI runs in its own job.
// It does not stop at the first failure, so one run reports every failing gate. package.json stays the only list.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function ciGates(validate) {
  const commands = validate.split("&&").map((command) => command.trim());
  // Splitting on && is only safe while every link is a plain script call.
  const odd = commands.find((command) => !/^npm (test|run [\w:.-]+)$/.test(command));
  if (odd !== undefined) throw new Error(`validate has a link CI cannot run on its own: ${odd}`);
  return commands.filter((command) => command !== "npm run test" && command !== "npm test");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const gates = ciGates(scripts.validate);
  const failed = [];
  for (const [index, command] of gates.entries()) {
    const started = Date.now();
    console.log(`\n[${index + 1}/${gates.length}] ${command}`);
    const { status } = spawnSync(command, { shell: true, stdio: "inherit" });
    console.log(
      `[${index + 1}/${gates.length}] ${status === 0 ? "ok" : "FAILED"} in ${Math.round((Date.now() - started) / 1000)}s`,
    );
    if (status !== 0) failed.push(command);
  }
  console.log(
    failed.length
      ? `\n${failed.length} of ${gates.length} gates failed:\n  ${failed.join("\n  ")}`
      : `\nAll ${gates.length} gates passed.`,
  );
  process.exit(failed.length ? 1 : 0);
}
