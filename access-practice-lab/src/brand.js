// The lab is served under two names from one codebase: "ACCESS Practice Lab" on eduwonderlab.com and
// "The Language Page" on thelanguagepage.com, with no EduWonderLab name or links (Joel, 2026-12-08: "Separate it from eduwonderlab"). The server renames the HTML it sends
// (functions/_lib/language-page.js, for crawlers and link previews); this keeps the running app saying the same
// thing after it renders. tools/access-brand.test.mjs fails if the two spellings drift.
export const LANGUAGE_PAGE_HOST = "thelanguagepage.com";
export const BRAND = {
  name: "The Language Page",
  descriptor: "English for school, in your language, K–8",
};

export const onLanguagePage = (hostname = location.hostname) =>
  hostname === LANGUAGE_PAGE_HOST || hostname === `www.${LANGUAGE_PAGE_HOST}`;

/** Who makes the practice, in footers and disclaimers: The Language Page on its own host, EduWonderLab elsewhere. */
export const maker = () =>
  typeof location !== "undefined" && onLanguagePage() ? BRAND.name : "EduWonderLab";
/** True on thelanguagepage.com; false in Node and on eduwonderlab.com. */
export const isLanguagePage = () => typeof location !== "undefined" && onLanguagePage();

/** The product name for this address; `fallback` is the lab's own (possibly Spanish) name. */
export const brandName = (fallback) => (onLanguagePage() ? BRAND.name : fallback);

/** Title for a page: "<page> · <product>". */
export const brandTitle = (page, fallback = "ELL Lab") =>
  page ? `${page} · ${brandName(fallback)}` : brandName(fallback);
