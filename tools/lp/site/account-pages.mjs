// The account pages under /connect/. Each is a heading, two live regions and a script; shared/accounts/pages/ draws the
// rest after the server says who is signed in, so no page holds anyone's data.
import { html, raw } from "./util.mjs";

const LEGACY = `<div id="connect-legacy" hidden><h2 id="connect-title" tabindex="-1" class="visually-hidden">Connect</h2><p id="connect-status" role="status" aria-atomic="true"></p><p id="connect-error" role="alert" aria-atomic="true"></p><div id="connect-app"></div><nav id="connect-guest" class="connect-actions" aria-label="Independent learning" data-i18n-label="connect.independent"><a class="btn btn-primary" href="/practice/" data-i18n="connect.guest">Practice as a guest</a> <a class="btn secondary" href="/practice/my-practice/" data-i18n="connect.local">My practice on this device</a></nav></div>`;

const shell = ({ path, script, title, h1, lede, extra = "", name = false, styles = [] }) => ({
  path,
  title,
  description: lede[1],
  navKey: "",
  bodyClass: "acct-page",
  noindex: true,
  noSignals: true,
  styles: ["/shared/accounts/pages/accounts.css", ...styles],
  scripts: [`/shared/accounts/pages/${script}.js`],
  body: html`<section class="atlas-band atlas-grain acct-hero"><div class="wrap acct-body-wrap">
    ${name ? raw('<p class="acct-who" data-acct-name translate="no"></p>') : ""}<h1 tabindex="-1" class="atlas-display-lg at-h1" data-i18n="${h1[0]}">${h1[1]}</h1>
    <p class="at-lede" data-i18n="${lede[0]}">${lede[1]}</p>${raw(extra)}
  </div><div class="atlas-edge atlas-edge--from-band" aria-hidden="true"></div></section>
<div class="wrap acct-body">
  <p data-acct-status role="status" aria-atomic="true"></p>
  <p data-acct-error role="alert" aria-atomic="true"></p>
  <div id="acct"><p class="muted" data-i18n="acct.loading">One moment…</p></div>
  <noscript><p>Accounts need JavaScript. <a href="/practice/">Practice without an account</a>.</p></noscript>
  ${raw(path === "/connect/" ? LEGACY : "")}
</div>`,
});

export const accountPages = () => [
  shell({
    path: "/connect/",
    script: "signin",
    title: "Student and family login",
    h1: ["acct.in.h1", "Student Login"],
    lede: [
      "acct.in.lede",
      "Sign in to keep your work and open it on any computer. Families can use this page too.",
    ],
    styles: ["/lp/assets/connect-ui.css"],
  }),
  shell({
    path: "/connect/learning/",
    script: "learning",
    title: "My Learning",
    h1: ["acct.learn.h1", "My Learning"],
    lede: ["acct.learn.lede", "Your next step, your assignments and your saved work."],
    name: true,
  }),
  shell({
    path: "/connect/family/",
    script: "family",
    title: "Family page",
    h1: ["acct.fam.h1", "Family page"],
    lede: ["acct.fam.lede", "See what your child saved, and practice together."],
  }),
  shell({
    path: "/connect/classroom/",
    script: "classroom",
    title: "My Classroom",
    h1: ["acct.class.h1", "My Classroom"],
    lede: ["acct.class.lede", "Classes, assignments and student work."],
    extra:
      '<p data-acct-owner hidden><a href="/connect/admin/" data-i18n="acct.owner">Site owner page</a></p>',
  }),
  shell({
    path: "/connect/admin/",
    script: "admin",
    title: "Site owner",
    h1: ["acct.owner.h1", "Site owner"],
    lede: ["acct.owner.lede", "Teachers, organizations, safety and cost."],
  }),
];
