// Pages that moved to their own sign-in site. Answering here, before the static files, also overrides copies of the old
// pages that Cloudflare can keep serving for up to a week after they leave the build.
//
// Only pages that exist at the new address redirect. Anything else under these folders answers "gone": the new site sends
// unknown addresses back to this one, so redirecting them would loop.
const NEW_HOME = "https://family.eduwonderlab.com";
const PAGES = new Set([
  "/dovy/",
  "/ecology-noam/",
  "/noam-bar-mitzvah/",
  "/noam-bar-mitzvah/haftarah",
  "/noam-bar-mitzvah/parsha",
  "/personal/aviad/",
  "/personal/aviad/civics/",
  "/personal/aviad/english/",
  "/personal/aviad/genz/",
  "/personal/aviad/hebrew/",
  "/personal/aviad/math/",
  "/personal/aviad/panther/",
  "/personal/aviad/science/",
  "/personal/first-grade/",
  "/personal/first-grade-hebrew/",
  "/personal/first-grade-math/",
  "/personal/first-grade-reading/",
  "/personal/first-grade-writing/",
  "/practice/hebrew-prayers/",
  "/esol-reading-writing/hebrewquizreview/",
  "/esol-reading-writing/hebrewreviewnoam/",
  "/esol-reading-writing/noamhebrewreview/",
  "/esol-reading-writing/noamhebrewreview/quiz-54/",
  "/esol-reading-writing/noamhebrewreview/study-guide-53/",
  "/esol-reading-writing/noamhebrewreview/units-53-54/",
]);
const FOLDERS = [
  "/dovy/",
  "/ecology-noam/",
  "/noam-bar-mitzvah/",
  "/personal/aviad/",
  "/personal/first-grade/",
  "/personal/first-grade-hebrew/",
  "/personal/first-grade-math/",
  "/personal/first-grade-reading/",
  "/personal/first-grade-writing/",
  "/practice/hebrew-prayers/",
  "/esol-reading-writing/hebrewquizreview/",
  "/esol-reading-writing/hebrewreviewnoam/",
  "/esol-reading-writing/noamhebrewreview/",
];

/** `{ location }` for a moved page, `{ gone: true }` for anything else in its folder, null for every other path. */
export function movedPage(url) {
  let path;
  try {
    path = decodeURIComponent(url.pathname).toLowerCase();
  } catch {
    return null;
  }
  const clean = path
    .replace(/\/{2,}/g, "/")
    .replace(/index\.html$/, "")
    .replace(/\.html$/, "");
  const slashed = clean.endsWith("/") ? clean : `${clean}/`;
  if (!FOLDERS.some((folder) => slashed.startsWith(folder))) return null;
  const page = PAGES.has(clean) ? clean : PAGES.has(slashed) ? slashed : null;
  return page ? { location: `${NEW_HOME}${page}` } : { gone: true };
}
