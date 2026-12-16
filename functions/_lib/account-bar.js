// The two sign-in buttons at the top right of every page on thelanguagepage.com. One piece of markup for every layout:
// the front layer writes it into its pages (tools/lp/site/layout.mjs), and the lab host adds it to the rest on the way
// out (language-page.js). Plain links, so they work before any script runs. shared/accounts/bar.js turns them into
// My Learning or My Classroom once somebody is signed in.
/** Short hash of shared/accounts/bar.css and bar.js; tools/lp/accounts/bar.test.mjs fails when it is stale. */
export const BAR_VERSION = "60fcbf08";
export const BAR_HEAD = `<link rel="stylesheet" href="/shared/accounts/bar.css?v=${BAR_VERSION}" />
<script type="module" src="/shared/accounts/bar.js?v=${BAR_VERSION}"></script>`;
export const BAR_HTML = `<nav class="tlp-bar no-print" data-tlp-bar aria-label="Accounts"><a class="tlp-bar-student" href="/connect/" data-tlp-go="student"><span data-i18n="bar.student">Student Login</span> <small data-i18n="bar.families">and families</small></a><a class="tlp-bar-teacher" href="/connect/classroom/" data-tlp-go="teacher" data-i18n="bar.teacher">Teacher Login</a></nav>`;

/** Front pages run the same check from lp/assets/prefs.js, because their security policy allows no inline script. */
const IDLE_GUARD = `<script>try{var m=JSON.parse(localStorage.getItem("tlp-account"));if(m&&m.role==="student"&&m.shared&&Date.now()-m.at>18e5&&self===top)location.replace("/connect/#idle")}catch(e){}</script>`;

/** Apps that React draws as a whole page: markup added before they start would be thrown away, so bar.js adds it after. */
const APP = /^\/(?:language-adventures|language-studio|studios)(?:\/|$)/;
/** The projector view, its phone page and print views keep the whole screen. */
const NEVER = /^\/(?:tour|access-practice-lab\/family-tour)(?:\/|$)/;

export function accountBarHtml(html, pathname) {
  if (html.includes("data-tlp-bar") || NEVER.test(pathname) || !/<\/head>/i.test(html)) return html;
  const out = html.replace(/<\/head>/i, (tag) => `${IDLE_GUARD}\n${BAR_HEAD}\n${tag}`);
  return APP.test(pathname)
    ? out
    : out.replace(/<body(?:\s[^>]*)?>/i, (tag) => `${tag}\n${BAR_HTML}`);
}
