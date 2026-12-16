import { html } from "./util.mjs";

export function connectPage() {
  return {
    path: "/connect/",
    title: "Connect",
    description: "Open your classroom or practice on your own at The Language Page.",
    navKey: "connect",
    bodyClass: "connect-page",
    noindex: true,
    noSignals: true,
    styles: ["/lp/assets/connect-ui.css"],
    scripts: ["/lp/assets/connect-ui.js"],
    body: html`<section class="atlas-band atlas-grain at-hero connect-hero">
  <div class="wrap connect-wrap">
    <h1 id="connect-title" tabindex="-1" class="atlas-display-lg at-h1" data-i18n="nav.connect">Connect</h1>
    <p class="at-lede" data-i18n="connect.intro">Open your classroom or practice on your own.</p>
  </div>
  <div class="atlas-edge atlas-edge--from-band" aria-hidden="true"></div>
</section>
<div class="wrap connect-wrap connect-body">
  <p id="connect-status" role="status" aria-atomic="true"></p>
  <p id="connect-error" role="alert" aria-atomic="true"></p>
  <div id="connect-app"></div>
  <nav id="connect-guest" class="connect-actions" aria-label="Independent learning" data-i18n-label="connect.independent">
    <a class="btn btn-primary" href="/practice/" data-i18n="connect.guest">Practice as a guest</a>
    <a class="btn secondary" href="/practice/my-practice/" data-i18n="connect.local">My practice on this device</a>
  </nav>
</div>`,
  };
}
