import { execFileSync } from "node:child_process";
import { routeForFile } from "./config.mjs";

export function changedFiles(repo) {
  const git = (...args) =>
    execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).split("\n");
  return [
    ...new Set(
      [
        ...git("diff", "--name-only", "origin/main...HEAD"),
        ...git("diff", "--name-only", "HEAD"),
        ...git("ls-files", "--others", "--exclude-standard"),
      ].filter(Boolean),
    ),
  ];
}

/**
 * Map changed files to the pages that show them. A changed HTML file is its own
 * route. A changed script, style, data or generator file can affect any page, so
 * it widens the audit to the whole site instead of guessing.
 */
export function changedSeeds(files) {
  const ignored =
    /^(?:docs|reports|tests|scripts\/browser-audit|\.agents|\.claude|\.codex)\/|\.(?:md|test\.mjs)$|^package(?:-lock)?\.json$/;
  const relevant = files.filter((f) => !ignored.test(f));
  const pages = relevant.filter((f) => f.endsWith(".html"));
  if (pages.length !== relevant.length) return { full: true, seeds: [] };
  return { full: false, seeds: pages.map((f) => ({ path: routeForFile(f), type: "changed" })) };
}
