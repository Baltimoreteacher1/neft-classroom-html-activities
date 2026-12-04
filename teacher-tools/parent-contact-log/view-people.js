// The Follow-ups, Who I have contacted, and Family timeline tabs.
import {
  coverage,
  daysBetween,
  familyEntries,
  groupFollowUps,
  lastFamilyInfo,
  periodStart,
  unlistedStudents,
  usedInterpreter,
} from "./log-model.js";
import { $, esc, fmtDate } from "./dom.js";
import { homeInfo } from "./students.js";
import { entryCard } from "./view-log.js";

const GROUPS = [
  ["overdue", "Overdue"],
  ["today", "Due today"],
  ["undated", "No date set"],
  ["upcoming", "Coming up"],
];

export function renderFollowUps(entries, today) {
  const groups = groupFollowUps(entries, today);
  const total = Object.values(groups).reduce((n, g) => n + g.length, 0);
  $("panel-follow").innerHTML = total
    ? GROUPS.filter(([k]) => groups[k].length)
        .map(
          ([k, label]) =>
            `<div class="pcl-group"><h2>${label} (${groups[k].length})</h2>${groups[k].map((e) => entryCard(e, today)).join("")}</div>`,
        )
        .join("")
    : `<div class="tt-empty"><p><strong>No follow-ups waiting.</strong></p><p>When you log a contact, tick “Remind me to follow up” and it will show up here on its date.</p></div>`;
}

const ago = (days) => (days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`);

const PERIOD_NAME = {
  month: "this month",
  d30: "in the last 30 days",
  d90: "in the last 90 days",
  year: "this school year",
  custom: "since the date you picked",
};

/** Returns the rows shown so the page can copy the names that were not reached. */
export function renderCoverage({ entries, today, students, sourceLabel, period, from, only }) {
  const start = periodStart(period, today, from);
  const rows = coverage(students, entries, start, today, today);
  const missed = rows.filter((r) => r.count === 0);
  const shown = only ? missed : rows;
  const stray = unlistedStudents(students, entries);
  $("covNote").textContent = students.length
    ? `${sourceLabel}. ${rows.length - missed.length} of ${rows.length} students reached ${PERIOD_NAME[period]} (since ${fmtDate(start)}).${stray.length ? ` ${stray.length} logged name${stray.length > 1 ? "s are" : " is"} not on this list.` : ""}`
    : "";
  $("covBody").innerHTML = students.length
    ? `<div class="tt-card pcl-table-wrap"><table class="tt-table"><thead><tr>
        <th scope="col">Student</th><th scope="col">Contacts</th><th scope="col">Last contact</th><th scope="col"><span class="tt-sr">Action</span></th></tr></thead><tbody>${
          shown.length
            ? shown.map((r) => coverageRow(r)).join("")
            : `<tr><td colspan="4">Everyone on the list has been reached ${PERIOD_NAME[period]}.</td></tr>`
        }</tbody></table></div>`
    : `<div class="tt-empty"><p><strong>No student list yet.</strong></p><p>Add your class in <strong>Class &amp; tools</strong> (bottom right), or paste names below. Until then, this view lists the students you have logged.</p></div>`;
  return missed;
}

function coverageRow(r) {
  const home = [r.lang, r.wida ? `WIDA ${r.wida}` : ""].filter(Boolean).join(" · ");
  const status = r.count
    ? `<span class="tt-pill is-good">${r.count} reached</span>${r.positive ? ` <span class="tt-pill">${r.positive} positive</span>` : ""}${r.interpreter ? ` <span class="tt-pill">${r.interpreter} with interpreter</span>` : ""}`
    : `<span class="tt-pill is-bad">Not reached</span>`;
  return `<tr><td><strong>${esc(r.name)}</strong>${home ? `<small>${esc(home)}</small>` : ""}</td>
    <td>${status}</td>
    <td>${r.last ? `${esc(fmtDate(r.last))}<small>${ago(r.daysAgo)}</small>` : "Never"}</td>
    <td><button type="button" class="tt-btn" data-act="log-for" data-name="${esc(r.name)}">Log contact</button></td></tr>`;
}

export function renderFamily({ entries, today, name, classStudents }) {
  const body = $("famBody");
  const clean = name.trim();
  if (!clean) {
    body.innerHTML = `<div class="tt-empty">Choose a student to see every call, message, and meeting with that family in order.</div>`;
    return;
  }
  const list = familyEntries(entries, clean);
  const home = homeInfo(classStudents, clean);
  if (!list.length) {
    body.innerHTML = `<div class="tt-empty"><p><strong>No contacts logged for ${esc(clean)} yet.</strong></p>
      <button type="button" class="tt-btn is-primary" data-act="log-for" data-name="${esc(clean)}">Log the first contact</button></div>`;
    return;
  }
  const info = lastFamilyInfo(entries, clean);
  const positive = list.filter((e) => e.reason === "Positive").length;
  const interp = list.filter(usedInterpreter).length;
  const facts = [
    home?.lang || info.lang
      ? `Language: ${home?.lang || info.lang}${home?.wida ? ` · WIDA ${home.wida}` : ""}`
      : "",
    info.guardian ? `Guardian: ${info.guardian}` : "",
    `${list.length} contact${list.length > 1 ? "s" : ""}`,
    `${positive} positive`,
    interp ? `${interp} with an interpreter` : "",
    `Last contact ${fmtDate(info.last)} (${ago(daysBetween(info.last, today))})`,
  ].filter(Boolean);
  body.innerHTML = `<div class="tt-card"><h2 style="margin:0 0 .4rem">${esc(clean)}</h2>
      <div class="pcl-fam-head">${facts.map((f) => `<span class="pcl-meta">${esc(f)}</span>`).join("")}</div></div>
    <ol class="pcl-timeline">${list.map((e) => `<li>${entryCard(e, today, { showName: false })}</li>`).join("")}</ol>`;
}
