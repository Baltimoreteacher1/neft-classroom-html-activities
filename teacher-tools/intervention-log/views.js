// Intervention Log: HTML for the class overview table, the student cards and the empty state.
import { chartBlockHtml } from "./chart.js";
import { esc, fmt, isoDate } from "./model.js";

const PILL = {
  change: "is-bad",
  watch: "is-warn",
  met: "is-good",
  raise: "is-good",
  continue: "is-good",
};

export const decisionPill = (an) =>
  `<span class="tt-pill ${PILL[an.decision.code] || ""}">${esc(an.decision.label)}</span>`;

const staleNote = (row) =>
  row.daysSince != null && row.daysSince > 10 && ["Active", "Monitoring"].includes(row.rec.status)
    ? `<span class="tt-pill is-warn">${row.daysSince} days ago</span>`
    : row.daysSince == null
      ? ""
      : `${row.daysSince === 0 ? "Today" : `${row.daysSince} days ago`}`;

const COLUMNS = [
  ["student", "Student", ""],
  ["area", "Area", "iv-hide-sm"],
  ["tier", "Tier", "iv-hide-sm"],
  ["wida", "WIDA", "iv-hide-sm"],
  ["latest", "Latest", ""],
  ["trend", "Per week", "iv-hide-sm"],
  ["decision", "Decision", ""],
  ["last", "Last score", "iv-hide-sm"],
];

export function overviewHtml(rows, sort) {
  const head = COLUMNS.map(([key, label, cls]) => {
    const on = sort.key === key;
    const arrow = on ? (sort.dir > 0 ? " ▲" : " ▼") : "";
    return `<th scope="col" class="${cls}" aria-sort="${on ? (sort.dir > 0 ? "ascending" : "descending") : "none"}"><button type="button" class="iv-sort" data-sort="${key}">${label}${arrow}</button></th>`;
  }).join("");
  const body = rows
    .map((row) => {
      const r = row.rec;
      const unit = r.unit ? ` ${esc(r.unit)}` : "";
      const label = `${esc(r.student)}, ${esc(r.area)}`;
      return `<tr data-id="${esc(r.id)}">
<th scope="row"><button type="button" class="iv-link" data-act="student" data-student="${esc(r.student)}">${esc(r.student)}</button></th>
<td class="iv-hide-sm">${esc(r.area)}</td><td class="iv-hide-sm">${esc(r.tier)}</td><td class="iv-hide-sm">${r.wida || ""}</td>
<td>${row.latest == null ? "" : `${fmt(row.latest)}${unit}`}</td>
<td class="iv-hide-sm">${row.trend == null ? "" : `${row.trend > 0 ? "+" : ""}${fmt(row.trend)}`}</td>
<td>${decisionPill(row.an)}</td>
<td class="iv-hide-sm">${staleNote(row)}</td>
<td class="tt-noprint"><form class="iv-quick" data-act="quickadd" data-id="${esc(r.id)}"><input class="tt-field iv-score" name="score" type="number" step="any" inputmode="decimal" aria-label="New score for ${label}" placeholder="Score" /><button type="submit" class="tt-btn" aria-label="Add score for ${label}">Add</button></form></td>
</tr>`;
    })
    .join("");
  return `<div class="iv-tablewrap"><table class="tt-table iv-overview"><caption class="tt-sr">All interventions. Sort with the column buttons. Type a score in a row and press Enter to add it.</caption><thead><tr>${head}<th scope="col" class="tt-noprint">Add score</th></tr></thead><tbody>${body}</tbody></table></div>`;
}

const line = (label, text) =>
  text ? `<p class="iv-line"><strong>${label}:</strong> ${esc(text)}</p>` : "";

export function cardHtml(rec, an) {
  const goal =
    rec.goal === ""
      ? ""
      : `Baseline ${esc(rec.baseline === "" ? "?" : rec.baseline)} to goal ${esc(rec.goal)} ${esc(rec.unit)}`;
  const meta = [
    rec.grade ? `Grade ${esc(rec.grade)}` : "",
    rec.wida ? `WIDA ${rec.wida}` : "",
    rec.lang ? esc(rec.lang) : "",
    `Start ${esc(rec.startDate || "not set")}`,
    `Review ${esc(rec.reviewDate || "not set")}`,
  ].filter(Boolean);
  const last = an.pts[an.pts.length - 1];
  const id = esc(rec.id);
  return `<article class="tt-card iv-card" data-id="${id}" aria-labelledby="h-${id}">
<div class="iv-card-head"><h2 id="h-${id}"><button type="button" class="iv-link" data-act="student" data-student="${esc(rec.student)}" title="Show only this student">${esc(rec.student || "(no name)")}</button></h2>
<span class="tt-pill ${rec.tier === "Tier 3" ? "is-warn" : ""}">${esc(rec.tier)}</span> <span class="tt-pill">${esc(rec.area)}</span> <span class="tt-pill ${rec.status === "Referred" ? "is-bad" : rec.status === "Met goal" ? "is-good" : ""}">${esc(rec.status)}</span></div>
<p class="tt-note">${meta.join(" · ")}</p>
${line("Concern", rec.concern)}${line("Measure", rec.measure)}
${goal ? `<p class="iv-line"><strong>Goal:</strong> ${goal}</p>` : ""}
${line("Support", rec.strategy)}${line("How often", rec.frequency)}
<p class="iv-decision">${decisionPill(an)} <span>${esc(an.decision.detail)}</span></p>
${chartBlockHtml(rec, an, `ch-${id}`)}
<form class="iv-add tt-noprint" data-act="addpoint" data-id="${id}">
<label class="tt-label">Date<input class="tt-field" name="date" type="date" value="${isoDate()}" required /></label>
<label class="tt-label">Score<input class="tt-field iv-score" name="score" type="number" step="any" inputmode="decimal" required /></label>
<button type="submit" class="tt-btn is-primary">Add score</button>
${last ? `<button type="button" class="tt-btn" data-act="repeat" data-id="${id}" title="Add ${fmt(last.score)} again, dated as shown">Repeat last (${fmt(last.score)})</button>` : ""}
</form>
${line("Notes", rec.notes)}
<div class="tt-row tt-noprint iv-actions">
<button type="button" class="tt-btn" data-act="edit" data-id="${id}">Edit</button>
<button type="button" class="tt-btn" data-act="print" data-student="${esc(rec.student)}">Print student summary</button>
<button type="button" class="tt-btn" data-act="word" data-student="${esc(rec.student)}">Word summary</button>
<button type="button" class="tt-btn is-danger" data-act="delete" data-id="${id}">Delete</button>
</div>
</article>`;
}

export function emptyHtml() {
  return `<section class="tt-card iv-start"><h2>Start here</h2>
<ol class="iv-steps"><li><strong>Add your class.</strong> Open <em>Class &amp; tools</em> (bottom right) and paste your student list once. Every tool can use it.</li>
<li><strong>Add interventions.</strong> Choose <em>Add from my class</em>, pick the students and a preset. The preset fills in the measure and a support plan that fits each student's WIDA level.</li>
<li><strong>Enter scores each week.</strong> The overview has a score box on every row. Type a number, press Enter, and the aim line and decision update.</li></ol>
<div class="tt-row"><button type="button" class="tt-btn is-primary" data-act="bulk">Add from my class</button><button type="button" class="tt-btn" data-act="new">New intervention</button><button type="button" class="tt-btn" data-act="sample">Try an example</button><button type="button" class="tt-btn" data-act="import">Paste scores from a spreadsheet</button></div>
<p class="tt-note">Everything stays in this browser.</p></section>`;
}
