// Intervention Log: "Add from my class" - one intervention per checked student, from a preset.
import { $, classStudents, fillSelect, wireDialog } from "./dom.js";
import { addDays, esc, isoDate, normalizeRecord, sameName, TIERS, uid } from "./model.js";
import { PRESETS, presetFor } from "./presets.js";

let students = [];
let existing = [];

const OPEN = ["Active", "Monitoring"];
const preset = () => PRESETS.find((p) => p.id === $("b_preset").value);

function hasOne(s) {
  const area = preset()?.area;
  return existing.some(
    (r) => sameName(r.student, s.name) && r.area === area && OPEN.includes(r.status),
  );
}

function drawList() {
  const host = $("bulkList");
  $("bulkGo").disabled = !students.length;
  if (!students.length) {
    host.innerHTML = `<div class="tt-empty">No class list yet. <button type="button" class="tt-btn" data-open-class>Open Class &amp; tools</button> and paste your students once. Then come back here.</div>`;
    return;
  }
  host.innerHTML = `<label class="iv-check iv-all"><input type="checkbox" id="b_all" checked /> <strong>Select all (${students.length})</strong></label>${students
    .map((s, i) => {
      const dup = hasOne(s);
      return `<label class="iv-check"><input type="checkbox" name="s" value="${i}" ${dup ? "" : "checked"} /> ${esc(s.name)} ${s.wida ? `<span class="tt-pill">WIDA ${s.wida}</span>` : ""} ${s.lang ? `<span class="tt-note">${esc(s.lang)}</span>` : ""} ${dup ? '<span class="tt-pill is-warn">already has one</span>' : ""}</label>`;
    })
    .join("")}`;
}

export function openBulk(records) {
  existing = records;
  students = classStudents();
  drawList();
  $("bulkDlg").showModal();
}

/** onAdd(records) receives the new records; the page saves them and says what happened. */
export function setupBulk({ onAdd }) {
  fillSelect(
    $("b_preset"),
    PRESETS.map((p) => [p.id, p.label]),
  );
  fillSelect($("b_tier"), TIERS);
  wireDialog($("bulkDlg"));
  $("b_preset").addEventListener("change", drawList);
  $("bulkDlg").addEventListener("click", (e) => {
    if (e.target.closest("[data-open-class]")) {
      $("bulkDlg").close();
      globalThis.ttKit?.open("class");
    }
  });
  $("bulkDlg").addEventListener("change", (e) => {
    if (e.target.id === "b_all") {
      $("bulkList")
        .querySelectorAll('input[name="s"]')
        .forEach((c) => {
          c.checked = e.target.checked;
        });
    }
  });
  $("bulkForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = $("b_preset").value;
    const tier = $("b_tier").value;
    const today = isoDate();
    const made = [...$("bulkList").querySelectorAll('input[name="s"]:checked')].map((c) => {
      const s = students[Number(c.value)];
      const p = presetFor(id, tier, s.wida);
      return normalizeRecord({
        id: uid(),
        student: s.name,
        wida: s.wida,
        lang: s.lang,
        tier,
        area: p.area,
        concern: p.concern,
        measure: p.measure,
        unit: p.unit,
        strategy: p.strategy,
        frequency: p.frequency,
        startDate: today,
        reviewDate: addDays(today, 56),
        status: "Active",
      });
    });
    $("bulkDlg").close();
    if (made.length) onAdd(made);
  });
}
