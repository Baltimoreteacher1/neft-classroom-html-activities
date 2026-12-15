// /strategies/account/: what the signed-in teacher has, in plain words. The body says what is true for everyone (the
// workspace is free and needs no account) without JavaScript; pages/account.js adds the rest when the server has it on.
import { html } from "./util.mjs";

const BASE = "/strategies/";

/** Body for the page shell. `T` is makeT(strings).T from strategies.mjs. */
export function accountBody(T) {
  return html`<div class="wrap ss-wrap acct">
<section class="card" aria-labelledby="acct-free-h">
  <h2 id="acct-free-h">${T("ss.acct.free.title")}</h2>
  <p>${T("ss.acct.free.body")}</p>
  <p>${T("ss.acct.free.device")}</p>
  <p><a href="${BASE}">${T("ss.acct.free.link")}</a></p>
</section>
<p class="visually-hidden" role="status" data-acct-status></p>
<div class="ss-app ss-app-full" data-ss-app="account"><p class="muted" data-ss-loading>${T("ss.loading")}</p></div>
<noscript><p class="note">${T("ss.acct.noscript")}</p></noscript>
</div>`;
}
