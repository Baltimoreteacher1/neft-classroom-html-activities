// The Log tab: filter bar state and the list of contact cards. Also exports entryCard, which the follow-up and
// family views reuse.
import { filterEntries, followUpState, sortEntries } from "./log-model.js";
import { $, esc, fmtDate } from "./dom.js";

const REASON_TONE = {
  Positive: "is-good",
  Behavior: "is-warn",
  Attendance: "is-warn",
  "Missing work": "is-warn",
};

const followPill = (e, today) => {
  const s = followUpState(e, today);
  if (s === "done") return `<span class="tt-pill is-good">Follow-up done</span>`;
  if (s === "overdue")
    return `<span class="tt-pill is-bad">Follow-up overdue since ${esc(fmtDate(e.followUpDate))}</span>`;
  if (s === "today") return `<span class="tt-pill is-warn">Follow up today</span>`;
  if (s === "upcoming")
    return `<span class="tt-pill">Follow up ${esc(fmtDate(e.followUpDate))}</span>`;
  return s === "undated" ? `<span class="tt-pill is-warn">Follow-up needed</span>` : "";
};

export function entryCard(e, today, { showName = true } = {}) {
  const state = followUpState(e, today);
  const open = ["overdue", "today", "undated", "upcoming"].includes(state);
  const who = showName
    ? `<button type="button" class="pcl-name" data-act="family" data-name="${esc(e.student)}">${esc(e.student)}</button>`
    : "";
  const lang = [e.lang, e.interpreter && e.interpreter !== "Not needed" ? e.interpreter : ""]
    .filter(Boolean)
    .join(" · ");
  return `<article class="pcl-entry ${state === "overdue" ? "is-overdue" : state === "today" ? "is-today" : ""}" data-id="${esc(e.id)}">
    <div class="pcl-entry-top">${who}
      <span class="pcl-meta">${esc(fmtDate(e.date))}${e.guardian ? ` · ${esc(e.guardian)}` : ""}</span>
      <span class="tt-pill">${esc(e.method)}</span>
      <span class="tt-pill ${REASON_TONE[e.reason] || ""}">${esc(e.reason)}</span>
      ${lang ? `<span class="tt-pill">${esc(lang)}</span>` : ""}
      ${followPill(e, today)}
    </div>
    ${e.summary ? `<p>${esc(e.summary)}</p>` : ""}
    ${e.outcome ? `<p class="pcl-meta">Next step: ${esc(e.outcome)}</p>` : ""}
    <div class="pcl-actions">
      ${
        open
          ? `<button type="button" class="tt-btn" data-act="done" data-id="${esc(e.id)}">Mark follow-up done</button>
      <button type="button" class="tt-btn" data-act="snooze" data-id="${esc(e.id)}">Push back 1 week</button>`
          : ""
      }
      <button type="button" class="tt-btn" data-act="edit" data-id="${esc(e.id)}">Edit</button>
      <button type="button" class="tt-btn is-danger" data-act="del" data-id="${esc(e.id)}">Delete</button>
    </div>
  </article>`;
}

export function readFilters() {
  return {
    q: $("fSearch").value,
    method: $("fMethod").value,
    reason: $("fReason").value,
    lang: $("fLang").value,
    open: $("fOpen").getAttribute("aria-pressed") === "true",
    interpreter: $("fInterp").getAttribute("aria-pressed") === "true",
  };
}

export const hasFilters = (f) => Object.values(f).some(Boolean);

export const filteredEntries = (entries, today) =>
  sortEntries(filterEntries(entries, readFilters(), today), $("fSort").value);

export function renderLog(entries, today) {
  const rows = filteredEntries(entries, today);
  const list = $("logList");
  $("logCount").textContent = entries.length
    ? `Showing ${rows.length} of ${entries.length} contacts.`
    : "";
  if (!entries.length) {
    list.innerHTML = `<div class="tt-empty"><p><strong>No contacts logged yet.</strong></p>
      <p>Press <strong>+ Log a contact</strong> after your next call or message. Pick a quick start like “Positive call”, choose the student, and save. Or <button type="button" class="tt-btn" data-act="example">load an example</button> to see how it works.</p></div>`;
  } else if (!rows.length) {
    list.innerHTML = `<div class="tt-empty">No contacts match these filters. <button type="button" class="tt-btn" data-act="clear-filters">Clear filters</button></div>`;
  } else {
    list.innerHTML = rows.map((e) => entryCard(e, today)).join("");
  }
}
