// /tools/activity-signals/: the owner's report on anonymous activity counts. Not in the navigation or the sitemap
// (noindex). The page holds no data: lp/assets/tools/activity-signals.js asks /api/signals/summary with the site
// teacher key typed into this page (kept in memory only, sent as a header, never put in a URL).
import { html } from "./util.mjs";

export const signalsReportHero = () => ({
  eyebrow: "Owner report",
  title: ["Activity", { t: "signals", em: true }],
  size: "lg",
  lede: "Which activities get finished, which need the most help and where people leave. Anonymous totals only.",
  mini: true,
});

const select = (id, label, options) =>
  html`<div class="field"><label for="${id}">${label}</label><select id="${id}" name="${id}">${options.map(([v, l]) => html`<option value="${v}">${l}</option>`)}</select></div>`;

export function signalsReportPage() {
  return html`<div class="wrap at-main">
<form class="panel no-print" data-sig-form autocomplete="off">
  <div class="field"><label for="sig-key">Teacher key</label><input type="password" id="sig-key" name="key" autocomplete="off" required aria-describedby="sig-key-note"><p class="muted" id="sig-key-note">Held in this tab only. It is sent as a request header and never saved.</p></div>
  ${select("sig-window", "Period", [
    ["28", "Last 28 days"],
    ["7", "Last 7 days"],
    ["90", "Last 90 days"],
    ["week", "Weekly archive (up to a year)"],
  ])}
  ${select("sig-sort", "Rank by", [
    ["completion-asc", "Lowest finish rate first"],
    ["completion-desc", "Highest finish rate first"],
    ["hints-desc", "Most help requests per start"],
    ["quit-desc", "Most people leaving"],
    ["starts-desc", "Most starts"],
  ])}
  <div class="btn-row"><button type="submit" class="btn">Show report</button><button type="button" class="btn secondary" data-sig-csv disabled>Download CSV</button></div>
</form>
<p class="muted" data-sig-status role="status" aria-live="polite"></p>
<div class="table-wrap" data-sig-table hidden>
<table class="data-table">
<caption>Activities ranked by the chosen measure</caption>
<thead><tr><th scope="col">Activity</th><th scope="col">Where</th><th scope="col">Starts</th><th scope="col">Finished</th><th scope="col">Help requests per start</th><th scope="col">Left without finishing</th><th scope="col">Most people leave at</th><th scope="col">Days counted</th></tr></thead>
<tbody data-sig-rows></tbody>
</table>
</div>
<section class="at-art-sec"><h2>How to read this</h2><div class="at-art-body">
<p>A start is someone opening an activity. Finished is finishes divided by starts, so a day that mixes yesterday's starts with today's finishes can lean either way. Help requests include word help, Spanish help and hint panels.</p>
<p>An activity-day appears here only when that activity logged at least 10 events that day, and an activity is listed only when the counted days hold at least 10 starts. The point where people leave is named only when at least 10 people left. Activities below those lines are left out and only counted. Teacher, class, family and writing pages send nothing, so they are not here.</p>
<p>The counts say what people did, not why. Use them to decide which activities to look at first, not to judge a class.</p>
</div></section>
</div>`;
}
