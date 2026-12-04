// Participation tracker: HTML builders. Pure functions of their arguments; the page wires the events.
import {
  balanceLabel,
  DOMAINS,
  domainCounts,
  heard,
  lastLabel,
  shiftWeek,
  weekLabel,
} from "./participation-model.js";

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const chip = (attrs, label, pressed) =>
  `<button type="button" class="tt-chip" ${attrs} aria-pressed="${pressed}">${esc(label)}</button>`;

export function weekNavHtml(week, current) {
  const label = week === current ? "This week" : "Week of";
  return `<button type="button" class="tt-btn" data-act="week" data-week="${shiftWeek(week, -1)}" aria-label="Previous week">◀</button>
    <strong>${label} · ${esc(weekLabel(week))}</strong>
    <button type="button" class="tt-btn" data-act="week" data-week="${shiftWeek(week, 1)}" aria-label="Next week" ${week >= current ? "disabled" : ""}>▶</button>
    ${week === current ? "" : `<button type="button" class="tt-btn is-primary" data-act="week" data-week="${current}">This week</button>`}`;
}

export function studentCard(s, number, ctx) {
  const t = ctx.store[ctx.week]?.[s.id] || {};
  const n = heard(ctx.store, ctx.week, s.id);
  const meta = [s.lang, n ? `${t.spoke || 0} spoke · ${t.wrote || 0} wrote` : "not yet this week"]
    .filter(Boolean)
    .join(" · ");
  const marks = ctx.readOnly
    ? ""
    : `<span class="pt-marks">
        <button type="button" class="tt-btn" data-act="mark" data-kind="spoke" data-id="${esc(s.id)}" aria-label="Add spoke for ${esc(s.name)}">＋ Spoke</button>
        <button type="button" class="tt-btn" data-act="mark" data-kind="wrote" data-id="${esc(s.id)}" aria-label="Add wrote for ${esc(s.name)}">＋ Wrote</button>
        <button type="button" class="tt-btn is-quiet" data-act="away" data-id="${esc(s.id)}" aria-pressed="${ctx.away.has(s.id)}" aria-label="Away today: ${esc(s.name)}">Away</button>
      </span>`;
  return `<article class="pt-student ${n === 0 ? "is-cold" : "is-warm"}${ctx.away.has(s.id) ? " is-away" : ""}">
    <div class="pt-top"><span class="pt-num" aria-label="Number ${number}">${number}</span>
      <span class="pt-name">${esc(s.name)}</span>${s.wida ? `<span class="tt-pill">WIDA ${s.wida}</span>` : ""}</div>
    <p class="pt-meta">${esc(meta)}</p>${marks}</article>`;
}

export function matchButtons(matches, numberOf, kind) {
  return matches
    .slice(0, 6)
    .map(
      (s) =>
        `<button type="button" class="tt-chip" data-act="mark" data-kind="${kind}" data-id="${esc(s.id)}">${numberOf(s)} · ${esc(s.name)}</button>`,
    )
    .join("");
}

export function statsHtml(eq) {
  const tile = (big, small) => `<div class="pt-stat"><b>${big}</b><span>${esc(small)}</span></div>`;
  return [
    tile(`${eq.reached} of ${eq.n}`, `heard from (${eq.reach}%)`),
    tile(eq.balance == null ? "—" : `${eq.balance} / 100`, `spread: ${balanceLabel(eq.balance)}`),
    tile(
      eq.topShare == null ? "—" : `${eq.topShare}%`,
      "of contributions came from the top quarter of the class",
    ),
  ].join("");
}

export function summaryTableHtml(rows, week) {
  const dom = rows.some((r) => domainCounts(r.t).some(Boolean));
  const pass = rows.some((r) => r.t?.pass);
  const head = `<thead><tr><th class="num">#</th><th>Student</th><th>WIDA</th><th>Home language</th>
    <th class="num">Spoke</th><th class="num">Wrote</th>
    ${dom ? DOMAINS.map((d) => `<th class="num">${cap(d)}</th>`).join("") : ""}
    ${pass ? '<th class="num">Passed</th>' : ""}<th>Last heard from</th></tr></thead>`;
  const body = rows
    .map(({ s, number, t }) => {
      const c = domainCounts(t);
      return `<tr><td class="num">${number}</td><td>${esc(s.name)}</td><td>${s.wida || ""}</td><td>${esc(s.lang || "")}</td>
        <td class="num">${t?.spoke || 0}</td><td class="num">${t?.wrote || 0}</td>
        ${dom ? c.map((x) => `<td class="num">${x}</td>`).join("") : ""}
        ${pass ? `<td class="num">${t?.pass || 0}</td>` : ""}<td>${lastLabel(t?.last)}</td></tr>`;
    })
    .join("");
  return `<caption class="tt-sr">Contributions for the week of ${esc(week)}</caption>${head}<tbody>${body}</tbody>`;
}

export function trendHtml(hist, viewed, current) {
  return hist
    .map((h) => {
      const now = h.week === viewed;
      return `<button type="button" class="pt-bar${now ? " is-now" : ""}" data-act="week" data-week="${h.week}"
        aria-label="Week of ${esc(weekLabel(h.week))}: ${h.reached} students heard from, ${plural(h.total, "contribution")}${h.week === current ? ", this week" : ""}"
        ${now ? 'aria-current="true"' : ""}><i style="--h:${h.reach}%"></i><b>${h.reach}%</b><span>${esc(weekLabel(h.week).split(" – ")[0])}</span></button>`;
    })
    .join("");
}

const level = (n) => (n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : 3);

export function heatHtml(students, store, weeks) {
  const head = `<thead><tr><th>Student</th>${weeks
    .map((w) => `<th class="num">${esc(weekLabel(w).split(" – ")[0])}</th>`)
    .join("")}</tr></thead>`;
  const body = students
    .map((s) => {
      const cells = weeks
        .map((w) => {
          const n = heard(store, w, s.id);
          return `<td data-l="${level(n)}">${n}</td>`;
        })
        .join("");
      return `<tr><td>${esc(s.name)}</td>${cells}</tr>`;
    })
    .join("");
  return `<caption class="tt-sr">Contributions per student, by week</caption>${head}<tbody>${body}</tbody>`;
}
