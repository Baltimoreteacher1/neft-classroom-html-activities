// The printable school quote and purchase-order sheet. Every figure comes from GET org/quote; the page only lays it out.
import { esc, t } from "../ui.js";
import { day } from "./acct-view.js";

const money = (n, currency) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(
    n,
  );
const row = (label, value) => `<div><dt>${esc(t(label))}</dt><dd>${value}</dd></div>`;

/** The sheet, ready for print. `q` is the server's answer. */
export function quoteSheet(q) {
  const rate = `${esc(money(q.unitPrice, q.currency))}${q.volume ? ` <span class="muted">${esc(t("ss.acct.quote.volume", { n: q.volumeFrom }))}</span>` : ""}`;
  return `<section class="acct-quote" aria-labelledby="acct-quote-h">
<header class="acct-quote-head">
  <div><p class="eyebrow">The Language Page</p><h2 id="acct-quote-h" tabindex="-1">${esc(t("ss.acct.quote.title"))}</h2></div>
  <p class="acct-quote-total"><span>${esc(t("ss.acct.quote.total"))}</span><strong>${esc(money(q.total, q.currency))}</strong></p>
</header>
<p class="note">${esc(t("ss.acct.quote.preview"))}</p>
<dl class="acct-quote-meta">
${row("ss.acct.quote.ref", `<code>${esc(q.reference)}</code>`)}
${row("ss.acct.quote.school", esc(q.school))}
${row("ss.acct.quote.issued", esc(day(q.issuedAt)))}
${row("ss.acct.quote.valid", esc(day(q.validUntil)))}
${row("ss.acct.quote.plan", esc(t("ss.acct.quote.planName")))}
${row("ss.acct.quote.seats", `${esc(String(q.seats))} <span class="muted">${esc(t("ss.acct.quote.inUse", { n: q.seatsInUse }))}</span>`)}
${row("ss.acct.quote.rate", rate)}
</dl>
<div class="acct-quote-sign">
  <p><span>${esc(t("ss.acct.quote.po"))}</span></p>
  <p><span>${esc(t("ss.acct.quote.by"))}</span></p>
  <p><span>${esc(t("ss.acct.quote.date"))}</span></p>
</div>
<div class="btn-row no-print">
  <button type="button" class="btn" data-act="quote-print">${esc(t("ss.acct.quote.print"))}</button>
  <button type="button" class="btn secondary" data-act="quote-close">${esc(t("ss.acct.quote.close"))}</button>
</div>
</section>`;
}
