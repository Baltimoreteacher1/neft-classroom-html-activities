// PLC Data Prep: HTML for the analysis sections. Each function returns a string; the page sets innerHTML.
// Student names pass through shown() so the "initials only" switch hides them everywhere, including on a projector.
import { BAND_LABEL, BANDS, r0, r1, shown, timeline } from "./plc-score.js";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pct = (n) => `${r0(n)}%`;
const list = (names, mode) => names.map((n) => esc(shown(n, mode))).join(", ");

export function statsHtml(an) {
  const cells = [
    ["Students scored", an.count + (an.unscored ? ` (+${an.unscored} unscored)` : "")],
    ["Class average", an.count ? `${pct(an.avgPct)} (${r1(an.avgPts)} of ${an.max || "?"})` : "—"],
    ["Median", an.count ? pct(an.median) : "—"],
    [`Proficient or above (${an.cuts.pr}%+)`, an.count ? `${an.atProf} (${pct(an.atProfPct)})` : "—"],
  ];
  return cells.map(([k, v]) => `<div class="plc-stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join("");
}

export function bandsHtml(an) {
  const total = an.count || 1;
  return BANDS.map((b) => {
    const n = an.bands[b.key].length;
    const w = (n / total) * 100;
    return `<div class="plc-bandrow"><div class="plc-bandname">${b.label}</div>
      <div class="plc-track" aria-hidden="true"><div class="plc-fill b-${b.key}" style="width:${w}%"></div></div>
      <div class="plc-bandcount">${n} · ${r0(w)}%</div></div>`;
  }).join("");
}

export function groupsHtml(an, mode) {
  return BANDS.map((b) => {
    const rows = an.bands[b.key];
    const body = rows.length ? `<ul>${rows.map((s) => `<li>${esc(shown(s.name, mode))}</li>`).join("")}</ul>` : `<p class="plc-none">No students</p>`;
    return `<div class="plc-group g-${b.key}"><h4>${b.label}<span class="plc-tag">${b.tag}</span></h4>${body}</div>`;
  }).join("");
}

const W = 640;
const H = 210;
const PAD = 30;
const BASE = 170;

/** Bar chart of how many students fall in each 10-point range, with cut lines, plus a table with the same numbers. */
export function chartHtml(an) {
  const top = Math.max(1, ...an.bins.map((b) => b.count));
  const slot = (W - PAD * 2) / 10;
  const bars = an.bins
    .map((b, i) => {
      const h = (b.count / top) * (BASE - 46);
      const x = PAD + i * slot + 4;
      return `<rect class="b-${b.band}" x="${x}" y="${BASE - h}" width="${slot - 8}" height="${h}" rx="3"/>
        ${b.count ? `<text x="${x + (slot - 8) / 2}" y="${BASE - h - 5}" text-anchor="middle" class="plc-num">${b.count}</text>` : ""}
        <text x="${x + (slot - 8) / 2}" y="${BASE + 16}" text-anchor="middle" class="plc-axis">${b.from}</text>`;
    })
    .join("");
  const cuts = ["ap", "pr", "ex"]
    .map((k) => {
      const x = PAD + (an.cuts[k] / 100) * (W - PAD * 2);
      const y = k === "pr" ? 24 : 11;
      return `<line x1="${x}" x2="${x}" y1="${y + 4}" y2="${BASE}" class="plc-cut"/><text x="${x}" y="${y}" text-anchor="middle" class="plc-axis">${BAND_LABEL[k]} ${an.cuts[k]}%</text>`;
    })
    .join("");
  const summary = `Scores by 10-point range. ${an.bins.map((b) => `${b.from} to ${b.to} percent: ${b.count}`).join("; ")}. Cut scores: Approaching ${an.cuts.ap} percent, Proficient ${an.cuts.pr} percent, Exceeds ${an.cuts.ex} percent.`;
  const head = an.bins.map((b) => `<th scope="col">${b.from}-${b.to}%</th>`).join("");
  const counts = an.bins.map((b) => `<td>${b.count}</td>`).join("");
  const bandRow = an.bins.map((b) => `<td>${BAND_LABEL[b.band]}</td>`).join("");
  return `<figure class="plc-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="chartTitle chartDesc">
      <title id="chartTitle">How many students scored in each 10-point range</title><desc id="chartDesc">${esc(summary)}</desc>
      <line x1="${PAD}" x2="${W - PAD}" y1="${BASE}" y2="${BASE}" class="plc-base"/>${bars}${cuts}
      <text x="${W / 2}" y="${H - 4}" text-anchor="middle" class="plc-axis">Score in percent (start of each range)</text></svg>
    <div class="plc-scroll"><table class="tt-table plc-bins"><caption class="tt-sr">Students in each score range</caption>
      <thead><tr><th scope="row">Range</th>${head}</tr></thead>
      <tbody><tr><th scope="row">Students</th>${counts}</tr><tr><th scope="row">Band</th>${bandRow}</tr></tbody></table></div></figure>`;
}

export function itemsHtml(an, mode) {
  const rows = an.items
    .map((it, i) => {
      const flag = it.pct === null ? "" : it.pct < 50 ? ` <span class="tt-pill is-bad">Hard</span>` : it.pct < an.cuts.pr ? ` <span class="tt-pill is-warn">Watch</span>` : "";
      const who = it.missedBy.length ? `<details><summary>${it.missedBy.length} missed</summary>${list(it.missedBy, mode)}</details>` : "None missed";
      return `<tr><th scope="row">${esc(it.label)}</th>
        <td><input class="tt-field plc-small" data-item="${i}" data-prop="skill" value="${esc(it.skill)}" aria-label="Skill for ${esc(it.label)}" placeholder="Skill" maxlength="40"></td>
        <td><input class="tt-field plc-tiny" type="number" min="0.5" step="0.5" data-item="${i}" data-prop="max" value="${it.max}" aria-label="Points for ${esc(it.label)}"></td>
        <td>${it.pct === null ? "—" : pct(it.pct)}${flag}</td><td>${who}</td></tr>`;
    })
    .join("");
  const skills = an.skills.length
    ? `<h3>By skill</h3><div class="plc-scroll"><table class="tt-table"><thead><tr><th scope="col">Skill</th><th scope="col">Items</th><th scope="col">Class average</th><th scope="col">Students under ${an.cuts.pr}%</th></tr></thead><tbody>${[...an.skills]
        .sort((x, y) => x.pct - y.pct)
        .map((s) => `<tr><th scope="row">${esc(s.skill)}</th><td>${esc(s.items.join(", "))}</td><td>${pct(s.pct)}</td><td>${s.below.length ? `${s.below.length}: ${list(s.below, mode)}` : "None"}</td></tr>`)
        .join("")}</tbody></table></div>`
    : `<p class="tt-note">Type a skill next to each item (for example "Main idea") to see results by skill. Skills can also come from the file: name the column <b>Q3 [Main idea]</b>.</p>`;
  return `<div class="plc-scroll"><table class="tt-table"><thead><tr><th scope="col">Item</th><th scope="col">Skill</th><th scope="col">Points</th><th scope="col">% of points earned</th><th scope="col">Missed (under half credit)</th></tr></thead><tbody>${rows}</tbody></table></div>${skills}`;
}

const levelRow = (g, label) =>
  `<tr><th scope="row">${esc(label)}</th><td>${g.n}</td><td>${pct(g.avgPct)}</td><td>${pct(g.atProfPct)}</td><td class="plc-barcell"><span class="plc-mini" style="width:${Math.min(100, g.avgPct)}%"></span></td></tr>`;
const langTable = (title, rows) =>
  `<h3>${title}</h3><div class="plc-scroll"><table class="tt-table"><thead><tr><th scope="col">${title.replace("By ", "")}</th><th scope="col">Students</th><th scope="col">Average</th><th scope="col">Proficient or above</th><th scope="col"><span class="tt-sr">Average as a bar</span></th></tr></thead><tbody>${rows}</tbody></table></div>`;

export function langHtml(an) {
  const small = an.wida.some((g) => g.n < 5) || an.langs.some((g) => g.n < 5);
  const wida = an.wida.length
    ? langTable("By WIDA level", an.wida.map((g) => levelRow(g, `WIDA ${g.key}`)).join("") + (an.unknownWida ? `<tr><th scope="row">No level</th><td>${an.unknownWida}</td><td colspan="3">Not counted above</td></tr>` : ""))
    : `<p class="tt-note">No WIDA levels yet. Add them to My class (Class &amp; tools, bottom right) or include a WIDA column in your file.</p>`;
  const langs = an.langs.length ? langTable("By home language", an.langs.map((g) => levelRow(g, g.label)).join("")) : "";
  return `${wida}${langs}${small ? `<p class="tt-note">Groups under 5 students are a lead to check, not a finding. Compare, and do not rank students or groups.</p>` : ""}`;
}

export function compareHtml(saved, cur, prev, move, mode) {
  const rows = timeline(saved);
  const table = `<div class="plc-scroll"><table class="tt-table"><thead><tr><th scope="col">Assessment</th><th scope="col">Date</th><th scope="col">Students</th><th scope="col">Average</th><th scope="col">Proficient or above</th></tr></thead><tbody>${rows
    .map((r) => `<tr${r.id === cur.id ? ' class="plc-current"' : ""}><th scope="row">${esc(r.name)}${r.id === cur.id ? ' <span class="tt-pill">This one</span>' : ""}</th><td>${esc(r.date || "—")}</td><td>${r.n}</td><td>${r.n ? pct(r.avgPct) : "—"}</td><td>${r.n ? pct(r.atProfPct) : "—"}</td></tr>`)
    .join("")}</tbody></table></div>`;
  if (!prev || !move) return `${table}<p class="tt-note">Save a second assessment on the same standard to see growth for each student.</p>`;
  const sign = (d) => `${d >= 0 ? "+" : "−"}${Math.abs(r0(d))}`;
  const detail = move.pairs.length
    ? `<p><b>${move.pairs.length}</b> students are in both. Average change <b>${sign(move.avgChange)} points</b>. Moved up a band: <b>${move.up.length}</b>. Dropped a band: <b>${move.down.length}</b>.</p>
      <div class="plc-scroll"><table class="tt-table"><thead><tr><th scope="col">Student</th><th scope="col">Before</th><th scope="col">Now</th><th scope="col">Change</th></tr></thead><tbody>${[...move.pairs]
        .sort((x, y) => x.delta - y.delta)
        .map((p) => `<tr><th scope="row">${esc(shown(p.name, mode))}</th><td>${pct(p.from)} ${BAND_LABEL[p.fromBand]}</td><td>${pct(p.to)} ${BAND_LABEL[p.toBand]}</td><td>${sign(p.delta)}</td></tr>`)
        .join("")}</tbody></table></div>`
    : `<p class="tt-note">No student names match between these two assessments.</p>`;
  return `${table}<h3>Growth since the earlier assessment</h3>${detail}`;
}

export function studentsHtml(a, an, mode) {
  const byStudent = new Map(an.scored.map((s) => [s.st, s]));
  const derived = a.items?.length > 0;
  const rows = a.students
    .map((st, i) => {
      const s = byStudent.get(st);
      const name = shown(st.name, mode);
      const score = derived
        ? s ? s.score : "—"
        : `<input class="tt-field plc-tiny" type="number" step="0.5" min="0" data-score="${i}" value="${Number.isFinite(Number(st.score)) && st.score !== null ? st.score : ""}" aria-label="Score for ${esc(name)}">`;
      return `<tr><th scope="row">${esc(name)}</th><td>${st.wida || "—"}</td><td>${esc(st.lang || "—")}</td><td>${score}</td><td>${s ? pct(s.pct) : "—"}</td><td>${s ? BAND_LABEL[s.band] : "unscored"}</td></tr>`;
    })
    .join("");
  const note = derived ? `<p class="tt-note">Totals are added up from the item scores. To fix one, change the file and read it again.</p>` : "";
  return `<div class="plc-scroll"><table class="tt-table plc-students"><thead><tr><th scope="col">Student</th><th scope="col">WIDA</th><th scope="col">Home language</th><th scope="col">Score${derived ? "" : ` (of ${a.max || "?"})`}</th><th scope="col">%</th><th scope="col">Band</th></tr></thead><tbody>${rows}</tbody></table></div>${note}`;
}
