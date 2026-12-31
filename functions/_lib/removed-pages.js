// Pages that moved off this site. Copies cached before the removal can outlive the
// deploy by a week, so these addresses are answered here before the cache is asked.
const REMOVED = [
  "/dovy",
  "/noam-bar-mitzvah",
  "/ecology-noam",
  "/personal/aviad",
  "/personal/first-grade",
  "/personal/first-grade-hebrew",
  "/personal/first-grade-math",
  "/personal/first-grade-reading",
  "/personal/first-grade-writing",
  "/practice/hebrew-prayers",
  "/focus-school",
  "/shai-school",
  "/esol-reading-writing/hebrewquizreview",
  "/esol-reading-writing/hebrewreviewnoam",
  "/esol-reading-writing/noamhebrewreview",
];

export function isRemovedPage(pathname) {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // A malformed escape is matched as written.
  }
  path = path.toLowerCase().replace(/\/{2,}/g, "/");
  return REMOVED.some((p) => path === p || path === `${p}.html` || path.startsWith(`${p}/`));
}
