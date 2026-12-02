// Data and privacy: where the Studio keeps data, session-only mode, backup and restore, deleting everything,
// and the local action log. Everything here acts on this browser only; nothing is sent anywhere.
import { h } from "./dom.js";
import {
  BACKUP_KEYS,
  KEYS,
  backupProblems,
  clearAllLocalData,
  isSessionOnly,
  makeBackup,
  read,
  restoreBackup,
  setSessionOnly,
} from "./store.js";

const fmtTime = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
};

function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function sessionCard(ws) {
  const box = h("input", {
    type: "checkbox",
    id: "piSessionOnly",
    checked: isSessionOnly(),
    "data-testid": "session-only",
  });
  box.addEventListener("change", () => {
    setSessionOnly(box.checked);
    ws.announce(
      box.checked
        ? "Session-only mode is on. Changes will not be kept after this tab closes."
        : "Session-only mode is off.",
    );
    ws.reload();
  });
  return h(
    "section",
    { class: "pi-card" },
    h("h3", {}, "Session-only workspace"),
    h(
      "p",
      {},
      "Turn this on on a shared or borrowed computer. Anything you add or change from now on is kept only until this browser tab closes. What was already saved on this device stays as it was.",
    ),
    h(
      "label",
      { class: "pi-check", for: "piSessionOnly" },
      box,
      " Keep my changes only for this session",
    ),
    isSessionOnly()
      ? h(
          "p",
          { class: "pi-note", role: "note" },
          "On. Your changes are not being saved to this device.",
        )
      : null,
  );
}

function backupCard(ws) {
  const status = h("p", { class: "pi-note", role: "status", "data-testid": "backup-status" });
  const file = h("input", {
    type: "file",
    accept: "application/json,.json",
    id: "piRestoreFile",
    class: "visually-hidden-input",
  });
  const replace = h("input", { type: "checkbox", id: "piRestoreOk" });
  const restoreBtn = h(
    "button",
    { type: "button", class: "btn", disabled: true, "data-testid": "restore" },
    "Restore from file",
  );
  replace.addEventListener(
    "change",
    () => (restoreBtn.disabled = !(replace.checked && file.files?.length)),
  );
  file.addEventListener(
    "change",
    () => (restoreBtn.disabled = !(replace.checked && file.files?.length)),
  );
  restoreBtn.addEventListener("click", async () => {
    try {
      const parsed = JSON.parse(await file.files[0].text());
      const problems = backupProblems(parsed);
      if (problems.length) return (status.textContent = problems.join(" "));
      const out = restoreBackup(parsed);
      status.textContent = out.ok
        ? `Restored ${out.restored} stores on this device.`
        : out.problems.join(" ");
      if (out.ok) ws.reload();
    } catch {
      status.textContent = "That file could not be read as a Data Studio backup.";
    }
  });
  return h(
    "section",
    { class: "pi-card" },
    h("h3", {}, "Backup and restore"),
    h(
      "p",
      {},
      "A backup is one file with your students, scores, evidence, plans and notes. It contains student information. Keep it where you keep other student records, and do not email it or put it in a shared folder.",
    ),
    h(
      "button",
      {
        type: "button",
        class: "btn",
        "data-testid": "backup",
        on: {
          click: () => {
            download(
              `data-studio-backup-${new Date().toISOString().slice(0, 10)}.json`,
              JSON.stringify(makeBackup(), null, 2),
            );
            status.textContent = "Backup downloaded to this computer.";
          },
        },
      },
      "Download a backup",
    ),
    h(
      "div",
      { class: "pi-stack" },
      h("label", { for: "piRestoreFile" }, "Restore from a backup file"),
      file,
      h(
        "label",
        { class: "pi-check", for: "piRestoreOk" },
        replace,
        " I understand this replaces the data on this device with the file's data",
      ),
      restoreBtn,
    ),
    status,
  );
}

function deleteCard(ws) {
  const status = h("p", { class: "pi-note", role: "status" });
  const ok = h("input", { type: "checkbox", id: "piDeleteOk" });
  const btn = h(
    "button",
    { type: "button", class: "btn pi-danger", disabled: true, "data-testid": "delete-all" },
    "Delete everything on this device",
  );
  ok.addEventListener("change", () => (btn.disabled = !ok.checked));
  btn.addEventListener("click", () => {
    const n = clearAllLocalData();
    status.textContent = `Deleted ${n} store${n === 1 ? "" : "s"} from this device and this session. This cannot be undone.`;
    ws.announce(status.textContent);
    ws.reload();
  });
  return h(
    "section",
    { class: "pi-card" },
    h("h3", {}, "Delete everything"),
    h(
      "p",
      {},
      "Removes the class list, ACCESS and MODEL results, evidence, plans, notes and the action log that this Studio and the Teacher Hub keep in this browser. It does not touch files you downloaded.",
    ),
    h(
      "label",
      { class: "pi-check", for: "piDeleteOk" },
      ok,
      " I have a backup, or I do not need this data",
    ),
    btn,
    status,
  );
}

function classDataCard(ws) {
  return h(
    "section",
    { class: "pi-card", "data-cd-privacy": "" },
    h("h3", {}, "Class data (assessment scores)"),
    h(
      "ul",
      {},
      [
        "Class data is the assessment scores you import or paste: a student name or alias, a score, and optionally a standard, assessment, class or period, plus any extra columns you attach.",
        "It is saved in this browser only, in two separate stores: one for My class and one for the Sample class. Up to 5,000 score rows are kept in each. Nothing is uploaded.",
        "Backup and restore include class data, and Delete everything removes it with the rest.",
        "To remove only class data, open Class data import and choose Clear class data. A project file you save from there contains student names: store it as you would a gradebook.",
      ].map((t) => h("li", {}, t)),
    ),
    h("button", { type: "button", class: "btn small", on: { click: () => ws.go("cd-data") } }, "Open class data import"),
  );
}

export function renderSettings(ws) {
  const log = read(KEYS.audit, []).slice(-20).reverse();
  return h(
    "div",
    { class: "pi-stack", "data-view": "settings" },
    h("h2", {}, "Data and privacy"),
    h(
      "section",
      { class: "pi-card" },
      h("h3", {}, "Where your data is"),
      h(
        "ul",
        {},
        [
          "Everything is read and calculated in this browser. No score, name or note is uploaded.",
          "Data is saved in this browser on this device. Anyone who can open this browser profile can see it, as with the rest of the Teacher Hub.",
          "Students are shown by the names you use in the Teacher Hub. For documents you share, use initials or a student code.",
          "Nothing about a student goes into a web address.",
          "The Sample class is made of fictional students and is never saved to your class.",
          "These are technical safeguards. They are not a legal compliance review. Ask your school or district about FERPA and local data rules before using real student data.",
        ].map((t) => h("li", {}, t)),
      ),
    ),
    classDataCard(ws),
    sessionCard(ws),
    backupCard(ws),
    deleteCard(ws),
    h(
      "section",
      { class: "pi-card" },
      h("h3", {}, "What the Studio has done on this device"),
      h(
        "p",
        { class: "fine" },
        "The last 20 actions, with time and counts only. No names or scores are recorded.",
      ),
      log.length
        ? h(
            "ul",
            { class: "pi-log" },
            log.map((e) =>
              h(
                "li",
                {},
                `${fmtTime(e.at)} · ${e.action}${e.count != null ? ` (${e.count})` : ""}`,
              ),
            ),
          )
        : h("p", { class: "pi-note" }, "Nothing yet."),
    ),
  );
}
