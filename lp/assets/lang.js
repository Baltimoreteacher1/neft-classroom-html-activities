// Interface-language logic for the front layer. Pure functions over a list of live languages, so the same code runs in the
// browser (site.js, lib.js), the page generator (tools/lp/site/layout.mjs) and the Pages Functions (sitemap).
// The list comes from data/languages/registry.json: the generator embeds the live entries in each page as #lp-languages,
// and functions/_lib/language-registry.js carries the full registry. Nothing here names a language.

/** Source language of every interface string (the language strings are written in). */
export const SOURCE = "en";

/** Scripts written right to left. A registry entry may only declare direction rtl with one of these. */
export const RTL_SCRIPTS = Object.freeze(["Adlm", "Arab", "Hebr", "Mand", "Nkoo", "Rohg", "Syrc", "Thaa"]);

const norm = (code) => String(code ?? "").trim().toLowerCase();

/** Live language entries from a parsed #lp-languages block. Anything malformed is dropped, never guessed at. */
export function parseLanguages(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (l) =>
      l &&
      typeof l.code === "string" &&
      /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(l.code) &&
      (l.direction === "ltr" || l.direction === "rtl") &&
      typeof l.endonym === "string" &&
      l.endonym.length > 0,
  );
}

/** The live language a request names, or the source language. `langs` holds live, non-source entries only. */
export function resolveLang(requested, langs) {
  const want = norm(requested);
  if (!want || want === SOURCE) return SOURCE;
  const exact = langs.find((l) => norm(l.code) === want);
  if (exact) return exact.code;
  const primary = want.split("-")[0];
  const base = langs.find((l) => norm(l.code) === primary);
  return base ? base.code : SOURCE;
}

export function dirOf(code, langs) {
  return langs.find((l) => l.code === code)?.direction === "rtl" ? "rtl" : "ltr";
}

/** What <html> should carry for a resolved language. `uiLang` is "" for the source language. */
export function documentState(code, langs) {
  const lang = resolveLang(code, langs);
  return { lang, dir: dirOf(lang, langs), uiLang: lang === SOURCE ? "" : lang };
}

/** The language the picker offers next: cycles source -> each live language -> source. */
export function nextLang(current, langs) {
  const order = [SOURCE, ...langs.map((l) => l.code)];
  return order[(order.indexOf(resolveLang(current, langs)) + 1) % order.length];
}

/**
 * hreflang alternates for one page. The interface switches in place (?lang=), so each live language points at its own
 * query URL; x-default and the source language point at the canonical URL.
 */
export function alternates(langs, path, origin) {
  if (!langs.length) return [];
  const base = `${origin}${path}`;
  return [
    { hreflang: SOURCE, href: base },
    ...langs.map((l) => ({ hreflang: l.code, href: `${base}?lang=${encodeURIComponent(l.code)}` })),
    { hreflang: "x-default", href: base },
  ];
}
