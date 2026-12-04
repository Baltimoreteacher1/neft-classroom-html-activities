// Builds the print-ready record an administrator or a conference file can use: full text, oldest first.
import { esc, fmtDate } from "./dom.js";
import { followUpState } from "./log-model.js";

const followText = (e, today) => {
  const s = followUpState(e, today);
  if (s === "none") return "";
  if (s === "done") return "Follow-up completed";
  return e.followUpDate ? `Follow up by ${fmtDate(e.followUpDate)}` : "Follow-up needed";
};

/** title: heading text. scope: a line about what is included, such as the active filters. */
export function printHtml({ entries, title, scope, teacher, today }) {
  const rows = entries
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => {
      const lang = [e.lang, e.interpreter].filter(Boolean).join(", ");
      const follow = [e.outcome ? `Next step: ${e.outcome}` : "", followText(e, today)]
        .filter(Boolean)
        .join("\n");
      return `<tr><td>${esc(fmtDate(e.date))}</td><td>${esc(e.student)}${e.guardian ? `<br><small>${esc(e.guardian)}</small>` : ""}</td>
        <td>${esc(e.method)}${lang ? `<br><small>${esc(lang)}</small>` : ""}</td><td>${esc(e.reason)}</td>
        <td style="white-space:pre-wrap">${esc(e.summary)}</td><td style="white-space:pre-wrap">${esc(follow)}</td></tr>`;
    })
    .join("");
  return `<h1>${esc(title)}</h1>
    <p class="pcl-sign">Teacher: ${teacher ? esc(teacher) : "______________________________"} &nbsp; School year: ____________ &nbsp; Printed: ${esc(fmtDate(today))}</p>
    <p class="pcl-sign">${esc(scope)} ${entries.length} contact${entries.length === 1 ? "" : "s"}.</p>
    <table class="tt-table"><thead><tr><th>Date</th><th>Student / guardian</th><th>Method / language</th><th>Reason</th><th>What was discussed</th><th>Next step</th></tr></thead><tbody>${rows}</tbody></table>`;
}
