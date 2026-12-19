/**
 * Teacher view: a class grid built from the backups students download (or this device's own work),
 * the student's words, rubric scoring, comments, standards, CSV and print. Everything stays in this
 * browser: nothing is uploaded, and a student is only a label the teacher types.
 */
import { FAMILY } from "../../../curriculum/projects/studio/math.mjs";
import { JUDGED } from "../../../curriculum/projects/studio/feedback.mjs";
import { getProject, PROJECTS, UNIT_NAMES } from "../../../curriculum/projects/studio/projects.mjs";
import { STUDIO_RUBRIC } from "../../../curriculum/projects/studio/rubric.mjs";
import { download, h, plural } from "./dom.mjs";
import {
  addBackups,
  DEVICE_LABEL,
  LIMITS,
  loadRoster,
  loadScores,
  pruneScores,
  removeStudent,
  rosterCSV,
  safeLabel,
  saveRoster,
  saveScores,
  scoreFor,
  setScore,
  statusOf,
} from "./roster.mjs";

const unitName = (n) => (n === 0 ? "Pre-Unit" : `Unit ${n} · ${UNIT_NAMES[n]}`);
const UNITS = [...new Set(PROJECTS.map((p) => p.unit))].sort((a, b) => a - b);

/** A cell for this device's own saved work, in the same shape an imported backup produces. */
function deviceCell(row) {
  const s = row.studio;
  if (!s) return null;
  const changes = s.firstDesign && s.design
    ? row.project.fields
        .filter((f) => s.firstDesign[f.key] !== undefined && s.firstDesign[f.key] !== s.design[f.key])
        .map((f) => `${f.label}: ${s.firstDesign[f.key]} to ${s.design[f.key]}`)
    : [];
  return {
    id: row.project.id,
    step: Math.min(5, s.step),
    checks: s.checks,
    total: 6,
    ready: row.status === "complete",
    words: { context: s.context, vision: s.vision, evidence: s.evidence, critique: s.critique, revision: s.revision, claim: s.claim },
    changes,
  };
}

let active = null;
export function mountTeacher(host, rows, storage) {
  active?.abort();
  active = new AbortController();
  const { signal } = active;
  const on = (type, fn) => host.addEventListener(type, fn, { signal });
  const roster = loadRoster(storage);
  const ui = { roster, scores: pruneScores(loadScores(storage), roster), unit: null, sel: null, msg: "", kept: true, pending: null };
  const stage = h("div");
  const live = h("p", { id: "pf-t-live", class: "pf-sr", role: "status" });
  const firstUnitWithData = () =>
    UNITS.find((u) => PROJECTS.some((p) => p.unit === u && Object.values(ui.roster).some((c) => c[p.id]))) ?? UNITS[1] ?? UNITS[0];
  ui.unit = firstUnitWithData();

  const keep = () => {
    ui.kept = saveRoster(storage, ui.roster) && saveScores(storage, ui.scores);
  };
  const say = (text) => {
    ui.msg = text;
    live.textContent = text;
    const shown = host.querySelector("#pf-t-msg");
    if (shown) shown.textContent = text;
  };

  function toolbar() {
    const unitSelect = h("select", { id: "pf-t-unit", "aria-label": "Show unit" });
    for (const u of UNITS) {
      const option = h("option", { value: String(u), text: unitName(u) });
      if (u === ui.unit) option.selected = true;
      unitSelect.append(option);
    }
    return h("div", { class: "pf-t-tools pf-noprint" },
      h("form", { class: "pf-t-add", "data-t": "add" },
        h("label", { for: "pf-t-label", text: "Student label (initials or a class number)" }),
        h("input", { id: "pf-t-label", maxlength: String(LIMITS.label), autocomplete: "off" }),
        h("label", { for: "pf-t-files", text: "Their project backups (.json files from Project Studio)" }),
        h("input", { id: "pf-t-files", type: "file", accept: ".json,application/json", multiple: true }),
        h("button", { class: "pf-btn pf-primary", type: "submit", text: "Add to class" })),
      h("div", { class: "pf-t-actions" },
        h("button", { class: "pf-btn", type: "button", "data-t": "device", text: "Add this device's work" }),
        h("button", { class: "pf-btn", type: "button", "data-t": "csv", text: "Download class CSV" }),
        h("button", { class: "pf-btn", type: "button", "data-t": "save-all", text: "Download class file" }),
        h("label", { class: "pf-btn", for: "pf-t-restore", text: "Restore class file" }),
        h("input", { id: "pf-t-restore", type: "file", accept: ".json,application/json", class: "pf-sr" }),
        h("button", { class: "pf-btn", type: "button", "data-t": "print", text: "Print class record" })),
      h("label", { for: "pf-t-unit", text: "Unit" }), unitSelect);
  }

  function grid() {
    const missions = PROJECTS.filter((p) => p.unit === ui.unit);
    const labels = Object.keys(ui.roster).sort();
    if (!labels.length)
      return h("p", { class: "pf-empty-note", text: "No students yet. Type a label, choose the backup files students downloaded from Project Studio, and press Add to class." });
    const table = h("table", { class: "pf-t-table" });
    table.append(h("caption", { text: `${unitName(ui.unit)} · ${plural(labels.length, "student")}` }));
    const head = h("tr", {}, h("th", { scope: "col", text: "Student" }), ...missions.map((p) => h("th", { scope: "col", text: p.title })));
    table.append(h("thead", {}, head));
    const body = h("tbody");
    for (const label of labels) {
      const tr = h("tr", {}, h("th", { scope: "row", text: label }));
      for (const p of missions) {
        const cell = ui.roster[label][p.id];
        const st = statusOf(cell);
        const scored = scoreFor(ui.scores, label, p.id).rubric.some(Boolean);
        const content = cell
          ? h("button", { type: "button", class: "pf-t-cell", "data-status": st.key, "data-t": "open", "data-label": label, "data-id": p.id, "aria-pressed": String(ui.sel?.label === label && ui.sel?.id === p.id), text: st.text + (scored ? " · scored" : "") })
          : h("span", { class: "pf-t-none", text: "Not started" });
        tr.append(h("td", {}, content));
      }
      tr.append(h("td", { class: "pf-noprint" }, h("button", { type: "button", class: "pf-btn pf-small", "data-t": "remove", "data-label": label, text: "Remove", "aria-label": `Remove ${label}` })));
      body.append(tr);
    }
    head.append(h("td", { class: "pf-noprint" }));
    table.append(body);
    return h("div", { class: "pf-t-scroll", tabindex: "0", role: "region", "aria-label": "Class grid" }, table);
  }

  function detail() {
    if (!ui.sel) return h("p", { class: "pf-t-hint pf-noprint", text: "Choose a status in the grid to read the student's work and score it." });
    const { label, id } = ui.sel;
    const cell = ui.roster[label]?.[id];
    const project = getProject(id);
    if (!cell || !project) return h("div");
    const score = scoreFor(ui.scores, label, id);
    const dl = h("dl");
    const pair = (t, v) => v && dl.append(h("dt", { text: t }), h("dd", { text: v }));
    pair("Setting chosen", cell.words.context);
    pair("Goal", cell.words.vision);
    project.evidence.forEach((prompt, i) => pair(prompt, cell.words.evidence[i]));
    pair("Changed from the first design", cell.changes.join("; "));
    pair("Question about the design", cell.words.critique);
    pair("Revision and its tradeoff", cell.words.revision);
    pair("Recommendation", cell.words.claim);
    const rubric = h("fieldset", { class: "pf-t-rubric" }, h("legend", { text: "Rubric: score each row 1 to 4" }));
    STUDIO_RUBRIC.forEach((row, r) => {
      const group = h("div", { class: "pf-t-row", role: "radiogroup", "aria-label": row.name }, h("p", { class: "pf-t-rname", text: row.name }), h("p", { class: "pf-t-levels", text: row.levels }));
      const choices = h("div", { class: "pf-t-choices" });
      for (let n = 1; n <= 4; n += 1) {
        const input = h("input", { type: "radio", name: `rub-${r}`, value: String(n), "data-t": "score", "data-row": String(r) });
        if (score.rubric[r] === n) input.checked = true;
        choices.append(h("label", {}, input, ` ${n}`));
      }
      group.append(choices);
      rubric.append(group);
    });
    const standards = `${project.crosswalk.ccss.join(" · ")} · ${project.crosswalk.smp.join(" · ")}`;
    return h("section", { class: "pf-t-detail", "aria-labelledby": "pf-t-dh" },
      h("h3", { id: "pf-t-dh", tabindex: "-1", text: `${label} · ${project.title}` }),
      h("p", { class: "pf-t-st", text: `${statusOf(cell).text}. Standards: ${standards}` }),
      dl.children.length ? dl : h("p", { text: "No written work yet." }),
      h("details", { class: "pf-noprint" }, h("summary", { text: "What the Studio checks and what you judge" }),
        h("p", { text: "The Studio checks arithmetic against the student's own numbers. You judge:" }),
        h("ul", {}, ...JUDGED[project.family].map((t) => h("li", { text: t }))),
        h("p", { class: "pf-t-st", text: `Course standards: ${FAMILY[project.family].standards.join(" · ")}` })),
      rubric,
      h("label", { for: "pf-t-comment", text: "Your comment (kept on this device)" }),
      h("textarea", { id: "pf-t-comment", maxlength: String(LIMITS.comment), rows: "3", "data-t": "comment", text: score.comment }));
  }

  function paint(focusId) {
    stage.replaceChildren(
      h("div", { class: "pf-teach" },
        h("div", { class: "pf-view-head" }, h("h2", { text: "Teacher view" })),
        h("p", { text: "Build a class record from the backups students download in Project Studio. Nothing is uploaded: the class lives in this browser. Use initials or class numbers, not full names." }),
        toolbar(),
        h("p", { id: "pf-t-msg", class: "pf-t-msg", "aria-hidden": "true", text: ui.msg }),
        ui.pending ? confirmBar() : null,
        ui.kept ? null : h("p", { class: "pf-draft", role: "alert", text: "This browser could not keep the class. Download the class file or CSV before you close the page." }),
        grid(),
        detail()),
    );
    if (focusId) host.querySelector(focusId)?.focus();
  }

  /** Files are read one at a time; one over the limit comes back as null, which the importer reports as too large. */
  async function readFiles(fileList, limit = LIMITS.bytes) {
    const out = [];
    for (const file of [...fileList].slice(0, LIMITS.files + 1))
      out.push({ name: file.name.slice(0, 80), text: file.size > limit ? null : await file.text() });
    return out;
  }

  function confirmBar() {
    return h("div", { class: "pf-t-confirm pf-noprint", role: "group", "aria-label": "Confirm restore" },
      h("p", { text: "Restoring replaces the class on this page and every score and comment in it." }),
      h("button", { type: "button", class: "pf-btn pf-primary", "data-t": "confirm-restore", text: "Replace the class" }),
      h("button", { type: "button", class: "pf-btn", "data-t": "cancel-restore", text: "Keep the current class" }));
  }

  /** A class file, checked and rebuilt through the same loaders as stored data. Null when it is not one of ours. */
  function parseClass(text) {
    try {
      if (typeof text !== "string" || text.length > LIMITS.bytes * 2) return null;
      const raw = JSON.parse(text);
      if (!raw || raw.kind !== "nt-project-class:v1") return null;
      const mem = new Map([
        ["nt-project-roster:v1", JSON.stringify(raw.roster ?? {})],
        ["nt-project-teacher:v1", JSON.stringify(raw.scores ?? {})],
      ]);
      const view = { getItem: (k) => mem.get(k) ?? null };
      const restored = loadRoster(view);
      return { roster: restored, scores: pruneScores(loadScores(view), restored) };
    } catch {
      return null;
    }
  }
  function applyClass(next) {
    ui.roster = next.roster;
    ui.scores = next.scores;
    ui.sel = null;
    ui.unit = firstUnitWithData();
    keep();
  }

  on("submit", async (event) => {
    if (event.target.dataset.t !== "add") return;
    event.preventDefault();
    const files = await readFiles(host.querySelector("#pf-t-files").files);
    const label = host.querySelector("#pf-t-label").value;
    const result = addBackups(ui.roster, label, files);
    ui.roster = result.roster;
    if (result.added) {
      keep();
      ui.unit = PROJECTS.find((p) => result.roster[safeLabel(label)]?.[p.id])?.unit ?? ui.unit;
    }
    paint("#pf-t-label");
    say([result.added ? `Added ${plural(result.added, "project")}.` : "", ...result.errors].filter(Boolean).join(" "));
  });

  on("change", async (event) => {
    const t = event.target;
    if (t.id === "pf-t-unit") {
      ui.unit = Number(t.value);
      ui.sel = null;
      paint("#pf-t-unit");
    } else if (t.id === "pf-t-restore" && t.files.length) {
      const [file] = await readFiles(t.files, LIMITS.bytes * 2);
      t.value = "";
      const next = parseClass(file?.text);
      if (!next) {
        paint("#pf-t-label");
        return say(file?.text === null ? "That file is too large to be a class file." : "That is not a class file from this page.");
      }
      if (Object.keys(ui.roster).length) {
        ui.pending = next;
        paint("#pf-t-label");
        return say("Restoring replaces the class on this page. Choose Replace the class to continue.");
      }
      applyClass(next);
      paint("#pf-t-label");
      say("Class file restored.");
    } else if (t.dataset.t === "score" && ui.sel) {
      const { label, id } = ui.sel;
      const rubric = [...scoreFor(ui.scores, label, id).rubric];
      rubric[Number(t.dataset.row)] = Number(t.value);
      ui.scores = setScore(ui.scores, label, id, { rubric });
      keep();
      const cell = ui.roster[label]?.[id];
      for (const button of host.querySelectorAll(".pf-t-cell"))
        if (button.dataset.label === label && button.dataset.id === id) button.textContent = `${statusOf(cell).text} · scored`;
      say("Score saved on this device.");
    }
  });

  on("input", (event) => {
    if (event.target.dataset.t === "comment" && ui.sel) {
      ui.scores = setScore(ui.scores, ui.sel.label, ui.sel.id, { comment: event.target.value });
      keep();
    }
  });

  on("click", (event) => {
    const b = event.target.closest("[data-t]");
    if (!b || b.tagName === "FORM" || b.tagName === "TEXTAREA" || b.tagName === "INPUT") return;
    const action = b.dataset.t;
    if (action === "open") {
      ui.sel = { label: b.dataset.label, id: b.dataset.id };
      paint("#pf-t-dh");
    } else if (action === "remove") {
      const label = b.dataset.label;
      if (b.dataset.armed !== "1") {
        b.dataset.armed = "1";
        b.textContent = "Press again to remove";
        b.setAttribute("aria-label", `Press again to remove ${label}`);
        say(`Press Remove again to delete ${label} from the class.`);
        setTimeout(() => {
          if (!b.isConnected || b.dataset.armed !== "1") return;
          b.dataset.armed = "";
          b.textContent = "Remove";
          b.setAttribute("aria-label", `Remove ${label}`);
        }, 6000);
        return;
      }
      ui.roster = removeStudent(ui.roster, label);
      ui.scores = pruneScores(ui.scores, ui.roster);
      if (ui.sel?.label === label) ui.sel = null;
      keep();
      paint("#pf-t-label");
      say("Student removed from the class.");
    } else if (action === "confirm-restore") {
      applyClass(ui.pending);
      ui.pending = null;
      paint("#pf-t-label");
      say("Class file restored.");
    } else if (action === "cancel-restore") {
      ui.pending = null;
      paint("#pf-t-label");
      say("Kept the current class.");
    } else if (action === "device") {
      const mine = {};
      for (const row of rows) {
        const cell = deviceCell(row);
        if (cell) mine[row.project.id] = cell;
      }
      if (!Object.keys(mine).length) return say("No project work is saved on this device yet.");
      ui.roster = { ...ui.roster, [DEVICE_LABEL]: mine };
      ui.unit = PROJECTS.find((p) => mine[p.id])?.unit ?? ui.unit;
      keep();
      paint("#pf-t-label");
      say(`Added ${plural(Object.keys(mine).length, "project")} from this device.`);
    } else if (action === "csv") {
      if (!Object.keys(ui.roster).length) return say("Add a student first.");
      download("project-class-record.csv", rosterCSV(ui.roster, ui.scores), "text/csv");
    } else if (action === "save-all") {
      download("project-class-file.json", JSON.stringify({ kind: "nt-project-class:v1", roster: ui.roster, scores: ui.scores }), "application/json");
    } else if (action === "print") {
      window.print();
    }
  });

  host.replaceChildren(stage, live);
  paint();
}
