/**
 * What a pack may read. Only public curriculum text and public site assets go to AWS: never rosters,
 * student work, grades, submissions, backups, exports or anything private. The exclusion regex is the
 * one the credits tools already share (tools/tts/extract-tts-manifest.mjs); every pack input builder
 * filters its file list through `isPublicPath` and refuses to build when a path fails it.
 */
import { execFileSync } from "node:child_process";
import { PRIVACY_EXCLUDE } from "../../../tts/extract-tts-manifest.mjs";

export { PRIVACY_EXCLUDE };

/** Build output, vendored code and test fixtures are never curriculum content. */
const NOT_CONTENT =
  /(^|\/)(node_modules|dist|\.git|vendor|reports|output|canvas-packages|_template|_incoming-decks)\//;

export const isPublicPath = (p) => !PRIVACY_EXCLUDE.test(p) && !NOT_CONTENT.test(p);

/**
 * The environment for a git call that must look at `cwd` and nothing else. A git hook runs with GIT_INDEX_FILE (and
 * sometimes GIT_DIR) set to the commit in progress; inherited, they make `git ls-files` in another directory read the
 * wrong index, and `git init` / `git add` in a fixture write into the real repository.
 */
export const cleanGitEnv = () =>
  Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));

/** Tracked files matching a pathspec, privacy-filtered. */
export function trackedPublicFiles(root, ...pathspecs) {
  const out = execFileSync("git", ["ls-files", "-z", "--", ...pathspecs], {
    cwd: root,
    env: cleanGitEnv(),
    maxBuffer: 1 << 29,
  }).toString();
  return out.split("\0").filter((f) => f && isPublicPath(f));
}

/** Throws when a path that would be sent fails the privacy rule (a builder bug, never data to skip). */
export function assertPublic(paths) {
  const bad = paths.filter((p) => !isPublicPath(p));
  if (bad.length)
    throw new Error(`privacy: refusing to send non-public path(s): ${bad.slice(0, 3).join(", ")}`);
}
