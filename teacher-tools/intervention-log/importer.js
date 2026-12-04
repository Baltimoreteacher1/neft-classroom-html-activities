// Intervention Log: paste or file import with a preview, and the optional Intervention Radar import.
import { $, wireDialog } from "./dom.js";
import { planImport } from "./csv.js";
import { esc } from "./model.js";
import { aggregateRadar, fetchStruggles, isLanguagePage, planSeed, RADAR_KEY } from "./radar.js";

let plan = null;

function preview(records) {
  const text = $("i_text").value;
  plan = text.trim() ? planImport(records, text) : null;
  const go = $("i_go");
  if (!plan) {
    $("i_preview").textContent = "";
    go.disabled = true;
    return;
  }
  const parts = [`Ready to add ${plan.addedPoints} score${plan.addedPoints === 1 ? "" : "s"}`];
  if (plan.newRecords)
    parts.push(`${plan.newRecords} new intervention${plan.newRecords === 1 ? "" : "s"}`);
  if (plan.duplicates) parts.push(`${plan.duplicates} already in the log, skipped`);
  const bad = plan.problems
    .slice(0, 6)
    .map((p) => `<li>Row ${p.line}: ${esc(p.msg)}</li>`)
    .join("");
  const more = plan.problems.length > 6 ? `<li>and ${plan.problems.length - 6} more</li>` : "";
  $("i_preview").innerHTML =
    `<p>${parts.join(", ")}.</p>${plan.problems.length ? `<p><strong>${plan.problems.length} row${plan.problems.length === 1 ? "" : "s"} could not be used:</strong></p><ul>${bad}${more}</ul>` : ""}`;
  go.disabled = !(plan.addedPoints || plan.newRecords);
}

/** getRecords() returns the current list; onImport(records, summary) saves it. */
export function setupImport({ getRecords, onImport }) {
  wireDialog($("importDlg"));
  $("i_text").addEventListener("input", () => preview(getRecords()));
  $("i_file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    $("i_text").value = await file.text();
    preview(getRecords());
  });
  $("importForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!plan) return;
    const done = plan;
    $("importDlg").close();
    onImport(
      done.records,
      `Added ${done.addedPoints} score${done.addedPoints === 1 ? "" : "s"}${done.newRecords ? ` and ${done.newRecords} new intervention${done.newRecords === 1 ? "" : "s"}` : ""}.`,
    );
  });
}

export function openImport() {
  $("i_text").value = "";
  $("i_file").value = "";
  plan = null;
  $("i_preview").textContent = "";
  $("i_go").disabled = true;
  $("importDlg").showModal();
  $("i_text").focus();
}

/** The Radar import needs /api, which is not mounted on thelanguagepage.com. */
export function setupRadar({ slot, getRecords, onSeed, say }) {
  if (isLanguagePage()) {
    slot.innerHTML =
      "Importing flagged students from Intervention Radar is not available on this site. Use Add from my class, or Paste scores.";
    return;
  }
  slot.innerHTML =
    '<button type="button" class="tt-btn" data-act="radar">Add flagged students from Radar</button>';
  slot.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-act=radar]")) return;
    let key = "";
    try {
      key = localStorage.getItem(RADAR_KEY) || "";
    } catch {
      key = "";
    }
    if (!key) {
      key = (prompt("Enter your teacher key (the one Intervention Radar uses):", "") || "").trim();
      if (!key) return;
      try {
        localStorage.setItem(RADAR_KEY, key);
      } catch {
        /* storage blocked: the key is used for this request only */
      }
    }
    say("Contacting Intervention Radar.");
    const res = await fetchStruggles(key);
    if (res.badKey) {
      try {
        localStorage.removeItem(RADAR_KEY);
      } catch {
        /* nothing to remove */
      }
    }
    if (res.error) return say(res.error, "err");
    const { fresh, skipped } = planSeed(aggregateRadar(res.rows), getRecords());
    if (!fresh.length)
      return say(
        skipped
          ? `No new students: ${skipped} already in the log.`
          : "Radar has no flagged students.",
      );
    onSeed(
      fresh,
      `Added ${fresh.length} student${fresh.length === 1 ? "" : "s"} from Radar${skipped ? ` (skipped ${skipped} already logged)` : ""}. Set the baseline, goal and support on each.`,
    );
  });
}
