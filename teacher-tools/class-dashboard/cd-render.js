// Class Dashboard: HTML for each panel. Functions return strings; the page sets innerHTML.
import { esc } from "../plc-data-prep/plc-render.js";
import { TALK_WINDOW_DAYS } from "./cd-model.js";

const pct = (n) => (n === null || n === undefined ? "—" : `${Math.round(n)}%`);
const pill = (kind, text) => `<li class="tt-pill ${kind === "missing" || kind === "low" ? "is-bad" : "is-warn"}">${esc(text)}</li>`;
const widaTag = (s) => (s.wida ? `<span class="tt-pill">WIDA ${s.wida}</span>` : "");

export function statsHtml(o) {
  const cells = [
    ["Students", o.students.length],
    ["Average score", pct(o.classAvg)],
    ["Missing work", o.missingTotal ? `${o.missingTotal} (${pct(o.missingRate * 100)} of due)` : "0"],
    ["To check in with", o.flagged.length],
    [`Talk counts, ${TALK_WINDOW_DAYS} days`, o.talkTotal],
  ];
  return cells.map(([k, v]) => `<div class="cd-stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join("");
}

export function flagListHtml(o, limit = Infinity) {
  if (!o.students.length) return "";
  if (!o.flagged.length) return `<p class="tt-empty">Nobody is flagged right now. Flags appear for missing work, low scores, a drop in scores, or no recent data.</p>`;
  const shown = o.flagged.slice(0, limit);
  const more = o.flagged.length - shown.length;
  return `<ul class="cd-flags">${shown
    .map((s) => `<li><div class="cd-flaghead"><strong>${esc(s.name)}</strong> ${widaTag(s)}</div><ul class="cd-reasons">${s.flags.map((f) => pill(f.kind, f.text)).join("")}</ul></li>`)
    .join("")}</ul>${more > 0 ? `<p class="tt-note">${more} more on the Who to check tab.</p>` : ""}`;
}

const groupTable = (title, rows, label) =>
  `<h3>${title}</h3><div class="cd-scroll"><table class="tt-table"><thead><tr><th scope="col">${label}</th><th scope="col">Students</th><th scope="col">Average score</th><th scope="col">Missing work</th><th scope="col">Talk counts per student</th><th scope="col">To check in with</th></tr></thead><tbody>${rows
    .map((g) => `<tr><th scope="row">${esc(g.rowLabel)}</th><td>${g.n}</td><td>${pct(g.avgPct)}</td><td>${pct(g.missingRate * 100)}</td><td>${g.talkAvg === null ? "—" : Math.round(g.talkAvg * 10) / 10}</td><td>${g.flagged}</td></tr>`)
    .join("")}</tbody></table></div>`;

export function groupsHtml(o) {
  if (!o.wida.length && !o.langs.length) {
    return `<p class="tt-empty">No WIDA levels or home languages yet. Add them to your class in Class &amp; tools (bottom right), under My class. The example class has both.</p>`;
  }
  const small = [...o.wida, ...o.langs].some((g) => g.n < 5);
  return `${o.wida.length ? groupTable("By WIDA level", o.wida.map((g) => ({ ...g, rowLabel: `WIDA ${g.key}` })), "WIDA level") : ""}${
    o.langs.length ? groupTable("By home language", o.langs.map((g) => ({ ...g, rowLabel: g.label })), "Home language") : ""
  }${small ? `<p class="tt-note">Groups under 5 students are a lead to check, not a finding. Compare, and do not rank students or groups.</p>` : ""}`;
}

const W = 640;
const H = 220;
const PAD = 36;

/** Class average per assignment in date order, with the low-score line, plus a table with the same numbers. */
export function trendHtml(o) {
  const rows = o.assignments;
  if (!rows.length) return `<p class="tt-empty">Add an assignment with scores to see a trend.</p>`;
  const xs = (i) => (rows.length === 1 ? W / 2 : PAD + (i * (W - PAD * 2)) / (rows.length - 1));
  const known = rows.map((a) => a.avgPct).filter((v) => v !== null);
  const floor = Math.max(0, Math.floor((Math.min(o.settings.lowCut, ...known) - 10) / 10) * 10);
  const y = (p) => H - 36 - ((Math.max(floor, Math.min(100, p)) - floor) / (100 - floor)) * (H - 64);
  const pts = rows.map((a, i) => (a.avgPct === null ? null : [xs(i), y(a.avgPct), a])).filter(Boolean);
  const line = pts.map((p) => p.slice(0, 2).join(",")).join(" ");
  const summary = `Class average by assignment: ${rows.map((a) => `${a.label} ${pct(a.avgPct)}`).join("; ")}. The dashed line marks ${o.settings.lowCut} percent.`;
  const dots = pts
    .map(([px, py, a]) => `<circle cx="${px}" cy="${py}" r="5" class="cd-dot"/><text x="${px}" y="${py - 10}" text-anchor="middle" class="cd-num">${pct(a.avgPct)}</text>`)
    .join("");
  const labels = rows.map((a, i) => `<text x="${xs(i)}" y="${H - 16}" text-anchor="middle" class="cd-axis">${esc(a.label.length > 14 ? `${a.label.slice(0, 13)}…` : a.label)}</text>`).join("");
  const table = `<div class="cd-scroll"><table class="tt-table"><thead><tr><th scope="col">Assignment</th><th scope="col">Date</th><th scope="col">Class average</th><th scope="col">Scored</th><th scope="col">Missing</th></tr></thead><tbody>${rows
    .map((a) => `<tr><th scope="row">${esc(a.label)}</th><td>${esc(a.date || "—")}</td><td>${pct(a.avgPct)}</td><td>${a.scored}</td><td>${a.missing}</td></tr>`)
    .join("")}</tbody></table></div>`;
  const talk = o.talkDays.length
    ? `<h3>Talk counts by day</h3><div class="cd-scroll"><table class="tt-table"><thead><tr><th scope="col">Day</th><th scope="col">Total counts</th></tr></thead><tbody>${o.talkDays
        .map((d) => `<tr><th scope="row">${esc(d.date)}</th><td>${d.total}</td></tr>`)
        .join("")}</tbody></table></div>`
    : "";
  return `<figure class="cd-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="trTitle trDesc"><title id="trTitle">Class average by assignment</title><desc id="trDesc">${esc(summary)}</desc>
    <line x1="${PAD}" x2="${W - PAD}" y1="${y(0)}" y2="${y(0)}" class="cd-base"/><line x1="${PAD}" x2="${W - PAD}" y1="${y(o.settings.lowCut)}" y2="${y(o.settings.lowCut)}" class="cd-cut"/>
    <text x="${PAD - 4}" y="${y(o.settings.lowCut) + 4}" text-anchor="end" class="cd-axis">${o.settings.lowCut}%</text><text x="${PAD - 4}" y="${y(floor) + 4}" text-anchor="end" class="cd-axis">${floor}%</text>
    <polyline points="${line}" class="cd-line"/>${dots}${labels}</svg></figure>${table}${talk}`;
}

export function assignmentsHtml(cls) {
  if (!cls.assignments.length) return `<p class="tt-note">No assignments yet. Add one, or paste a score sheet below.</p>`;
  return `<div class="cd-scroll"><table class="tt-table"><thead><tr><th scope="col">Assignment</th><th scope="col">Date</th><th scope="col">Points possible</th><th scope="col"><span class="tt-sr">Remove</span></th></tr></thead><tbody>${cls.assignments
    .map(
      (a) => `<tr><td><input class="tt-field" data-as="${esc(a.id)}" data-prop="label" value="${esc(a.label)}" aria-label="Name of assignment" maxlength="60"></td>
      <td><input class="tt-field" type="date" data-as="${esc(a.id)}" data-prop="date" value="${esc(a.date)}" aria-label="Date for ${esc(a.label)}"></td>
      <td><input class="tt-field cd-num-in" type="number" min="1" step="any" data-as="${esc(a.id)}" data-prop="max" value="${a.max}" aria-label="Points possible for ${esc(a.label)}"></td>
      <td><button type="button" class="tt-btn is-danger" data-act="removeAssignment" data-arg="${esc(a.id)}" aria-label="Remove ${esc(a.label)}">Remove</button></td></tr>`,
    )
    .join("")}</tbody></table></div>`;
}

export function gridHtml(o, editable) {
  if (!o.students.length) return `<p class="tt-empty">No students yet. Use your class list, paste a score sheet, or try the example.</p>`;
  if (!o.assignments.length) return `<p class="tt-empty">Add an assignment to start entering scores.</p>`;
  const head = o.assignments
    .map((a) => `<th scope="col" class="cd-col">${esc(a.label)}<small>out of ${a.max}${a.date ? ` · ${esc(a.date.slice(5))}` : ""}</small></th>`)
    .join("");
  const rows = o.students
    .map((s, i) => {
      const byId = new Map(s.entries.map((e) => [e.a.id, e.v]));
      const cells = o.assignments
        .map((a) => {
          const v = byId.get(a.id);
          const late = v === undefined && a.date && a.date <= o.today;
          if (!editable.has(a.id)) return `<td class="${late ? "is-missing" : ""}">${v === undefined ? "—" : Math.round(v * 10) / 10}</td>`;
          return `<td class="${late ? "is-missing" : ""}"><input class="tt-field cd-num-in" type="number" min="0" step="any" data-s="${i}" data-a="${esc(a.id)}" value="${v ?? ""}" aria-label="${esc(s.name)}, ${esc(a.label)}, out of ${a.max}"></td>`;
        })
        .join("");
      return `<tr data-row="${i}"><th scope="row">${esc(s.name)}${widaTag(s)}</th>${cells}<td data-cell="avg">${pct(s.avgPct)}</td><td data-cell="miss">${s.missing.length || "—"}</td></tr>`;
    })
    .join("");
  return `<div class="cd-scroll"><table class="tt-table cd-grid"><caption class="tt-note">Type a score in each box. A shaded blank box is work that was due and has no score.</caption><thead><tr><th scope="col">Student</th>${head}<th scope="col">Average</th><th scope="col">Missing</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

export function talkHtml(o, cls, date) {
  if (!o.students.length) return `<p class="tt-empty">No students yet. Use your class list or try the example.</p>`;
  const today = new Map(cls.talk.filter((t) => t.date === date).map((t) => [t.s.toLowerCase(), t.n]));
  return `<ul class="cd-talk">${o.students
    .map((s, i) => {
      const n = today.get(s.name.toLowerCase()) || 0;
      return `<li><span class="cd-talkname">${esc(s.name)}</span>
        <button type="button" class="tt-btn" data-act="talk" data-arg="${i}:-1" aria-label="One less for ${esc(s.name)}"${n ? "" : " disabled"}>−</button>
        <output class="cd-talkn" aria-label="${esc(s.name)} count for this day">${n}</output>
        <button type="button" class="tt-btn is-primary" data-act="talk" data-arg="${i}:1" aria-label="One more for ${esc(s.name)}">+</button>
        <span class="tt-note">${s.talkRecent} in ${TALK_WINDOW_DAYS} days</span></li>`;
    })
    .join("")}</ul>`;
}
