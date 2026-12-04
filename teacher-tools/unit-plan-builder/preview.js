// The review step: a picture of what Canvas will get, and the raw rows of the file.
import { dayName } from "./dates.js";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const longDate = (iso) =>
  iso
    ? `${dayName(iso)}, ${new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`
    : "No date";

const clip = (s, n = 360) => (s.length > n ? `${s.slice(0, n).trimEnd()}...` : s);
const links = (s) =>
  String(s || "")
    .split(/\s+/)
    .filter((u) => /^https?:\/\//i.test(u))
    .map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`)
    .join("<br>");

function itemHtml(r, setup) {
  const kind = r.type.toLowerCase();
  const pill = r.type === "Assignment" ? "is-good" : r.type === "Announcement" ? "is-warn" : "";
  const when =
    r.type === "Assignment"
      ? `${r.points ? `${esc(r.points)} points · ` : "Not graded · "}Due ${esc(longDate(r.date))} at ${esc(setup.default_due_time)}`
      : r.type === "Announcement"
        ? `Posts ${esc(longDate(r.date))} at ${esc(setup.default_release_time)}`
        : `Opens ${esc(longDate(r.date))} at ${esc(setup.default_release_time)}`;
  return `<article class="upb-item" data-kind="${kind}"><span class="tt-pill ${pill}">${esc(r.type)}</span>
    <h4>${esc(r.title)}</h4><div class="upb-meta">${when}</div>
    ${r.body ? `<p>${esc(clip(r.body))}</p>` : ""}${r.links ? `<p>${links(r.links)}</p>` : ""}</article>`;
}

/** Plan rows grouped by day under the module header, as a teacher would see them in Canvas. */
export function canvasHtml(rows, setup) {
  const [module, ...items] = rows;
  const unlock = module.date
    ? `Unlocks ${longDate(module.date)} at ${setup.default_release_time}`
    : "No unlock date";
  let day = "";
  const body = items
    .map((r) => {
      const heading = r.date !== day ? `<h3 class="upb-day">${esc(longDate(r.date))}</h3>` : "";
      day = r.date;
      return heading + itemHtml(r, setup);
    })
    .join("");
  return `<div class="upb-canvas"><div class="upb-module"><strong>${esc(module.title || "Unit name missing")}</strong>
    <small>${esc(unlock)} · ${setup.publish === "No" ? "Saved as drafts" : "Published"} · ${items.length} items</small></div>${body}</div>`;
}

export function rowsHtml(rows, csv) {
  const tr = rows
    .map(
      (r) =>
        `<tr><td>${r.order}</td><td>${esc(r.date || "")}</td><td><span class="tt-pill">${esc(r.type)}</span></td><td>${esc(r.title || "")}</td><td>${esc(r.points || "")}</td></tr>`,
    )
    .join("");
  return `<div style="overflow-x:auto"><table class="tt-table"><thead><tr><th>#</th><th>Date</th><th>Type</th><th>Title</th><th>Points</th></tr></thead><tbody>${tr}</tbody></table></div>
    <details><summary class="tt-note">Show the file text</summary><pre class="upb-csv">${esc(csv)}</pre></details>`;
}
