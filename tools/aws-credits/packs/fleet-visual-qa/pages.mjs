/**
 * The page fleet: every tracked, public, student- or family-facing HTML page, as a site URL.
 * Teacher answer keys, internal reports, templates, tests and fixtures are left out; privacy-pattern
 * paths never appear. `lessons/1-1/index.html` becomes `/lessons/1-1/`.
 */
import { trackedPublicFiles } from "../lib/privacy.mjs";

const NOT_PAGES = new RegExp(
  [
    String.raw`(^|/)\.`, // dot folders (.qa-logs, .github)
    String.raw`^(docs|tools|reports|audit|scripts|tests?|test-results|playwright-report|coverage|functions)/`,
    String.raw`(^|/)(_template|_incoming-decks|__tests__|fixtures?|vendor|node_modules|dist|partials?|templates?)/`,
    String.raw`answer-key|\.test\.html$|\.spec\.|(^|/)404\.html$`,
  ].join("|"),
);

export function urlFor(file) {
  const u = `/${file}`.replace(/\/index\.html$/, "/");
  return u;
}

export const slugFor = (file) =>
  file
    .replace(/\/index\.html$/, "")
    .replace(/\.html$/, "")
    .replace(/[^A-Za-z0-9._-]+/g, "_");

export function listPages(root, { only } = {}) {
  const re = only ? new RegExp(only) : null;
  return trackedPublicFiles(root, "*.html")
    .filter((f) => !NOT_PAGES.test(f))
    .filter((f) => !re || re.test(f))
    .sort()
    .map((file) => ({ file, url: urlFor(file), slug: slugFor(file) }));
}
