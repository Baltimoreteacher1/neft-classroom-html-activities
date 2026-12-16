// /strategies/account/: optional teacher sign-in. Without JavaScript the page says the workspace needs no account;
// pages/account.js does the rest.
import { html } from "./util.mjs";

/** Body for the page shell. `T` is makeT(strings).T from strategies.mjs. */
export const accountBody = (T) => html`<div class="wrap ss-wrap acct">
<p class="visually-hidden" role="status" data-acct-status></p>
<div class="ss-app ss-app-full" data-ss-app="account"><p class="muted" data-ss-loading>${T("ss.loading")}</p></div>
<noscript><p class="note">${T("ss.acct.noscript")}</p></noscript>
</div>`;
