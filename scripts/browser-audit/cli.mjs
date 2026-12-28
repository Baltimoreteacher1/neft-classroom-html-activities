import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { changedFiles, changedSeeds } from "./changed.mjs";
import { reportDir, seedsFor, sites } from "./config.mjs";
import { markdownReport, summarize } from "./core.mjs";
import { crawl } from "./crawl.mjs";
import { isRuntimeProblem, runtime } from "./runtime.mjs";

const { values: args } = parseArgs({
  options: {
    site: { type: "string" },
    repo: { type: "string" },
    origin: { type: "string" },
    engine: { type: "string", default: "lightpanda" },
    label: { type: "string", default: "latest" },
    changed: { type: "boolean", default: false },
    runtime: { type: "boolean", default: false },
    "runtime-only": { type: "string" },
    concurrency: { type: "string", default: "6" },
    pages: { type: "string", default: "12000" },
  },
});

async function main() {
  const site = sites[args.site];
  if (!site) throw new Error(`Specify --site=${Object.keys(sites).join(" or ")}`);
  if (!["lightpanda", "http"].includes(args.engine))
    throw new Error("--engine is lightpanda or http");
  const concurrency = Number(args.concurrency);
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 12)
    throw new Error("--concurrency is 1-12");
  const origin = args.origin || site.origin;
  const repo = resolve(args.repo || site.repo);
  const log = (m) => console.error(m);
  mkdirSync(reportDir, { recursive: true });
  const stem = join(reportDir, `${args.site}-${args.changed ? "changed" : args.label}`);

  let seeds = seedsFor(args.site, repo);
  let follow = true;
  if (args.changed) {
    const narrowed = changedSeeds(changedFiles(repo));
    if (!narrowed.full) {
      if (!narrowed.seeds.length) return console.log("No changed site files. Nothing to audit.");
      seeds = narrowed.seeds;
      follow = false;
    }
  }

  let report;
  if (args["runtime-only"]) {
    report = JSON.parse(readFileSync(args["runtime-only"], "utf8"));
  } else {
    const { entries, skipped } = await crawl({
      origin,
      seeds,
      engine: args.engine,
      follow,
      concurrency,
      pages: Number(args.pages),
      log,
    });
    report = {
      site: args.site,
      origin,
      engine: args.engine,
      generatedAt: new Date().toISOString(),
      entries,
      skipped,
    };
  }
  if (args.runtime || args["runtime-only"]) {
    const urls = report.entries.filter((e) => e.page && e.isSeed).map((e) => e.url);
    report.runtime = await runtime({ urls, origin, concurrency, log });
  }
  report.summary = summarize(report, isRuntimeProblem);
  writeFileSync(`${stem}.json`, `${JSON.stringify(report, null, 1)}\n`);
  writeFileSync(`${stem}.md`, markdownReport(report, isRuntimeProblem));
  console.log(JSON.stringify({ report: `${stem}.md`, ...report.summary }, null, 1));
  if (report.summary.broken) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 2;
});
