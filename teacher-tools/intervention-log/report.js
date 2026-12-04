// Intervention Log: class overview rows, and the one-page student summary for MTSS / RTI meetings.
// The summary is plain HTML so it prints from the page and also opens in Word (see wordDocument).
import { chartSvg, dataTableHtml, legendHtml } from "./chart.js";
import { analyze } from "./goalline.js";
import { DAY, esc, isoDate, sameName, toTime } from "./model.js";

/** Order for "needs attention first". */
const ATTENTION = ["change", "watch", "met", "raise", "collect", "setup", "continue"];

export function overviewRows(records, now = Date.now()) {
  return records.map((rec) => {
    const an = analyze(rec);
    const last = an.pts[an.pts.length - 1];
    const lastT = last ? last.t : toTime(rec.startDate);
    return {
      rec,
      an,
      latest: last ? last.score : null,
      lastDate: last ? last.date : "",
      daysSince: lastT == null ? null : Math.max(0, Math.floor((now - lastT) / DAY)),
      trend: an.trend ? an.trend.perWeek : null,
    };
  });
}

const SORT_VALUE = {
  student: (r) => r.rec.student.toLowerCase(),
  area: (r) => r.rec.area.toLowerCase(),
  tier: (r) => r.rec.tier,
  wida: (r) => r.rec.wida || 99,
  latest: (r) => r.latest ?? -Infinity,
  trend: (r) => r.trend ?? -Infinity,
  decision: (r) => ATTENTION.indexOf(r.an.decision.code),
  last: (r) => r.daysSince ?? -1,
};

export const SORT_KEYS = Object.keys(SORT_VALUE);

export function sortRows(rows, key = "decision", dir = 1) {
  const value = SORT_VALUE[key] || SORT_VALUE.decision;
  return rows.slice().sort((a, b) => {
    const x = value(a);
    const y = value(b);
    const order = x < y ? -1 : x > y ? 1 : 0;
    return (order || a.rec.student.localeCompare(b.rec.student)) * (order ? dir : 1);
  });
}

export function filterRecords(records, { q = "", status = "", tier = "", student = "" } = {}) {
  const needle = q.toLowerCase().trim();
  return records.filter((r) => {
    if (status && r.status !== status) return false;
    if (tier && r.tier !== tier) return false;
    if (student && !sameName(r.student, student)) return false;
    if (!needle) return true;
    return [r.student, r.area, r.concern, r.lang, r.strategy, r.notes]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });
}

export const studentNames = (records) =>
  [...new Set(records.map((r) => r.student))].sort((a, b) => a.localeCompare(b));

const DECISIONS = [
  "Continue",
  "Change the intervention",
  "Raise the goal",
  "End the support",
  "Refer for more support",
];

function itemHtml(rec, { word }) {
  const an = analyze(rec);
  const goal =
    rec.goal === ""
      ? ""
      : `Baseline ${esc(rec.baseline === "" ? "?" : rec.baseline)} to goal ${esc(rec.goal)} ${esc(rec.unit)}`;
  const line = (label, text) => (text ? `<p><strong>${label}:</strong> ${esc(text)}</p>` : "");
  const chart =
    word || !an.pts.length
      ? ""
      : `<div class="sum-chart">${chartSvg(rec, an, { height: 190, id: `s-${rec.id}` })}${legendHtml()}</div>`;
  return `<section class="sum-item">
<h3>${esc(rec.area)} <span class="sum-tag">${esc(rec.tier)} · ${esc(rec.status)}</span></h3>
${line("Concern", rec.concern)}${line("Measure", rec.measure)}
${goal ? `<p><strong>Goal:</strong> ${goal}. Started ${esc(rec.startDate || "not set")}, review ${esc(rec.reviewDate || "not set")}.</p>` : ""}
${line("Support", rec.strategy)}${line("How often", rec.frequency)}
<p class="sum-decision"><strong>Decision rule (${rec.rule} scores):</strong> ${esc(an.decision.label)}. ${esc(an.decision.detail)}</p>
<p class="sum-text">${esc(an.summary)}</p>
${chart}${dataTableHtml(rec, an, { limit: 8 })}
${line("Notes", rec.notes)}
</section>`;
}

/** One page per student: their interventions, chart, recent scores, and space for the team's decision. */
export function studentSummaryHtml(records, { word = false, today = isoDate() } = {}) {
  const first = records[0];
  const meta = [
    first.wida ? `WIDA level ${first.wida}` : "",
    first.lang ? `Home language: ${first.lang}` : "",
    first.grade ? `Grade ${first.grade}` : "",
    `Prepared ${today}`,
  ].filter(Boolean);
  return `<article class="sum">
<h2>Intervention summary: ${esc(first.student)}</h2>
<p class="sum-meta">${meta.map(esc).join(" · ")}</p>
${records.map((r) => itemHtml(r, { word })).join("")}
<div class="sum-team"><p><strong>Team decision:</strong></p><p>${DECISIONS.map((d) => `&#9744; ${esc(d)}`).join("&nbsp;&nbsp; ")}</p><p>Next review date: ______________ &nbsp; Next step: ______________________________</p></div>
<p class="sum-sign">Teacher signature / date: ______________________________</p>
</article>`;
}

const WORD_CSS = `body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#17233a}h2{font-size:16pt;margin:0 0 4pt}h3{font-size:12.5pt;margin:12pt 0 3pt}p{margin:2pt 0}.sum-meta{color:#44546a}.sum-tag{font-weight:normal;color:#44546a}table{border-collapse:collapse;margin:4pt 0}th,td{border:1px solid #888;padding:2pt 6pt;text-align:left}.sum{page-break-after:always}`;

/** A Word-openable document (HTML saved as .doc). Charts are left out; the score table and text summary carry the data. */
export function wordDocument(title, bodyHtml) {
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${WORD_CSS}</style></head><body>${bodyHtml}</body></html>`;
}
