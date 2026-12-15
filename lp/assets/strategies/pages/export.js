// Export and backup (/strategies/export/). A three-step export (what, format, review and download), a one-file
// backup of every local The Language Page store, restore with a preview of what it replaces, and a two-step clear.
// Nothing is uploaded: every file is built in the browser and saved by the browser.
import { toCsv } from "../engine.js";
import {
  esc,
  fail,
  live,
  loadIndex,
  loadReference,
  mount,
  saveFile,
  store,
  t,
  today,
} from "../ui.js";
import { DATASETS, buildTables, tableObjects } from "./fam-export-data.js";
import { announce, classPicker, isQuiet, printPages, readFileText } from "./fam-common.js";

const el = mount("export");
let index = [];
let ref = {};
const chosen = new Set(["roster", "goals"]);
let section = "";
let format = "csv";
let pending = null; // {obj, check} while a restore waits for confirmation
let clearing = false;

const slug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const prefix = () => (store.demo ? "sample-data-" : "");
const tables = () => buildTables([...chosen], section, today(), index, ref);
const status = () => el.querySelector("[data-ss-exp-status]");

function reviewHtml() {
  if (!chosen.size) return `<p class="muted">${esc(t("ss.fam.exp.pickOne"))}</p>`;
  const tbs = tables();
  const total = tbs.reduce((n, tb) => n + tb.rows.length, 0);
  const files = format === "csv" ? tbs.length : 1;
  return `<div class="ss-table-wrap"><table class="ss-data"><caption>${esc(t("ss.fam.exp.reviewCap"))}</caption><thead><tr><th scope="col">${esc(t("ss.fam.exp.colData"))}</th><th scope="col">${esc(t("ss.fam.exp.colFile"))}</th><th scope="col">${esc(t("ss.fam.exp.colRows"))}</th></tr></thead><tbody>${tbs
    .map(
      (tb) =>
        `<tr><td>${esc(t(`ss.fam.exp.ds.${tb.dataset}`))}</td><td>${esc(format === "csv" ? `${prefix()}${tb.file}.csv` : format === "json" ? `${prefix()}strategy-studio-export.json` : t("ss.fam.exp.fmt.print"))}</td><td>${tb.rows.length}</td></tr>`,
    )
    .join("")}</tbody></table></div>
<p>${esc(t("ss.fam.exp.summary", { rows: total, files: format === "print" ? 0 : files }))}</p>
${total === 0 ? `<p class="note">${esc(t("ss.fam.exp.nothing"))} <a href="?demo=1">${esc(t("ss.demo.try"))}</a></p>` : ""}`;
}

function render() {
  if (isQuiet()) return;
  const hasStudents = store.sections().length > 0;
  el.innerHTML = `<div class="ss-fam ss-fam-export">
<p class="ss-warn">${esc(t("ss.fam.exp.warn"))}</p>
${store.demo ? `<p class="note amber">${esc(t("ss.fam.exp.demo"))}</p>` : ""}
<section class="card" aria-labelledby="ss-exp-1"><h2 id="ss-exp-1">${esc(t("ss.fam.exp.step1"))}</h2>
<fieldset><legend>${esc(t("ss.fam.exp.what"))}</legend>${DATASETS.map(
    (d) =>
      `<label class="check"><input type="checkbox" name="ds" value="${d}"${chosen.has(d) ? " checked" : ""}> <span>${esc(t(`ss.fam.exp.ds.${d}`))} <span class="muted">· ${esc(t(`ss.fam.exp.ds.${d}.d`))}</span></span></label>`,
  ).join("")}</fieldset>
${hasStudents ? `<div data-ss-exp-class></div><p class="muted">${esc(t("ss.fam.exp.classNote"))}</p>` : `<p class="muted">${esc(t("ss.fam.exp.noClass"))}</p>`}
</section>
<section class="card" aria-labelledby="ss-exp-2"><h2 id="ss-exp-2">${esc(t("ss.fam.exp.step2"))}</h2>
<fieldset><legend>${esc(t("ss.fam.exp.format"))}</legend>${["csv", "json", "print"]
    .map(
      (f) =>
        `<label class="check"><input type="radio" name="fmt" value="${f}"${f === format ? " checked" : ""}> <span>${esc(t(`ss.fam.exp.fmt.${f}`))} <span class="muted">· ${esc(t(`ss.fam.exp.fmt.${f}.d`))}</span></span></label>`,
    )
    .join("")}</fieldset>
</section>
<section class="card" aria-labelledby="ss-exp-3"><h2 id="ss-exp-3">${esc(t("ss.fam.exp.step3"))}</h2>
<div data-ss-exp-review aria-live="polite">${reviewHtml()}</div>
<div class="btn-row"><button type="button" class="btn" data-ss-exp-go>${esc(t("ss.fam.exp.go"))}</button></div>
</section>
<p class="muted" role="status" data-ss-exp-status></p>
<section aria-labelledby="ss-exp-bk"><h2 id="ss-exp-bk">${esc(t("ss.fam.exp.backup"))}</h2>
<p>${esc(t("ss.fam.exp.backup.d"))}</p>
${store.demo ? `<p class="note">${esc(t("ss.fam.exp.backupDemo"))}</p>` : ""}
<div class="btn-row"><button type="button" class="btn secondary" data-ss-exp-backup>${esc(t("ss.fam.exp.backupGo"))}</button></div>
<h3>${esc(t("ss.fam.exp.restore"))}</h3>
<div class="field"><label for="ss-exp-file">${esc(t("ss.fam.exp.restoreFile"))}</label><input type="file" id="ss-exp-file" accept="application/json,.json"></div>
<div data-ss-exp-restore aria-live="polite"></div>
<h3>${esc(t("ss.fam.exp.clear"))}</h3>
<div data-ss-exp-clear>${clearHtml()}</div>
</section>
</div>`;
  wire();
}

function restoreHtml() {
  if (!pending) return "";
  if (!pending.check.ok)
    return `<p class="ss-errors">${esc(t({ keys: "ss.fam.exp.badKeys", size: "ss.fam.exp.tooBig", newer: "ss.fam.exp.newer" }[pending.check.error] || "ss.fam.exp.badFile"))}</p>`;
  const groups = { "lp:": 0, "accessPracticeLab:": 0, "accessTeacher:": 0 };
  for (const k of pending.check.keys)
    for (const p of Object.keys(groups)) if (k.startsWith(p)) groups[p]++;
  const when = pending.obj.exported ? new Date(pending.obj.exported).toLocaleString() : "?";
  return `<div class="note amber"><p>${esc(t("ss.fam.exp.restoreWhat", { when, n: pending.check.keys.length }))}</p><ul>
<li>${esc(t("ss.fam.exp.restoreStudio"))}</li>
<li>${esc(t("ss.fam.exp.restoreLp", { n: groups["lp:"] }))}</li>
<li>${esc(t("ss.fam.exp.restoreLab", { n: groups["accessPracticeLab:"] }))}</li>
<li>${esc(t("ss.fam.exp.restoreHub", { n: groups["accessTeacher:"] }))}</li></ul>
<p>${esc(t("ss.fam.exp.restoreWarn"))}</p>
<div class="btn-row"><button type="button" class="btn" data-ss-exp-restore-yes>${esc(t("ss.fam.exp.restoreYes"))}</button><button type="button" class="btn ghost" data-ss-exp-restore-no>${esc(t("ss.fam.exp.cancel"))}</button></div></div>`;
}

function clearHtml() {
  if (!clearing)
    return `<p>${esc(t("ss.fam.exp.clear.d"))}</p><div class="btn-row"><button type="button" class="btn secondary" data-ss-exp-clear1>${esc(t("ss.fam.exp.clearGo"))}</button></div>`;
  return `<div class="ss-errors"><p>${esc(t("ss.fam.exp.clearAsk"))}</p>
<label class="check"><input type="checkbox" data-ss-exp-roster> <span>${esc(t("ss.fam.exp.clearRoster"))}</span></label>
<div class="btn-row"><button type="button" class="btn" data-ss-exp-clear2>${esc(t("ss.fam.exp.clearYes"))}</button><button type="button" class="btn ghost" data-ss-exp-clear-no>${esc(t("ss.fam.exp.cancel"))}</button></div></div>`;
}

function refreshReview() {
  el.querySelector("[data-ss-exp-review]").innerHTML = reviewHtml();
}

function download() {
  const tbs = tables();
  if (!tbs.length) return announce(status(), t("ss.fam.exp.pickOne"));
  const sec = section ? `-${slug(section)}` : "";
  const stamp = today();
  if (format === "csv") {
    tbs.forEach((tb, i) =>
      setTimeout(
        () =>
          saveFile(
            `${prefix()}${tb.file}${sec}-${stamp}.csv`,
            toCsv(tb.header, tb.rows),
            "text/csv;charset=utf-8",
          ),
        i * 350,
      ),
    );
    return announce(status(), t("ss.fam.exp.done", { n: tbs.length }));
  }
  if (format === "json") {
    const out = {
      format: "strategy-studio-export",
      version: 1,
      exported: new Date().toISOString(),
      sampleData: store.demo,
      class: section || "all",
      datasets: Object.fromEntries(tbs.map((tb) => [tb.file, tableObjects(tb)])),
    };
    saveFile(
      `${prefix()}strategy-studio-export${sec}-${stamp}.json`,
      `${JSON.stringify(out, null, 2)}\n`,
      "application/json",
    );
    return announce(status(), t("ss.fam.exp.done", { n: 1 }));
  }
  const head = `<p class="ss-sheet-meta"><span>${esc(t("ss.fam.exp.printed", { date: stamp }))}</span><span>${esc(section || t("ss.fam.allClasses"))}</span>${store.demo ? `<strong>${esc(t("ss.fam.exp.sample"))}</strong>` : ""}</p>`;
  printPages(
    tbs.map(
      (tb) =>
        `<div class="ss-sheet">${head}<h2>${esc(t(`ss.fam.exp.ds.${tb.dataset}`))} · ${esc(tb.file)}</h2>${
          tb.rows.length
            ? `<table class="ss-data"><thead><tr>${tb.header.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${tb.rows
                .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
                .join("")}</tbody></table>`
            : `<p>${esc(t("ss.fam.exp.noRows"))}</p>`
        }</div>`,
    ),
  );
}

function wireBackup() {
  const box = el.querySelector("[data-ss-exp-restore]");
  box.innerHTML = restoreHtml();
  box.querySelector("[data-ss-exp-restore-no]")?.addEventListener("click", () => {
    pending = null;
    el.querySelector("#ss-exp-file").value = "";
    wireBackup();
    el.querySelector("#ss-exp-file").focus();
  });
  box.querySelector("[data-ss-exp-restore-yes]")?.addEventListener("click", () => {
    const res = store.restore(pending.obj);
    pending = null;
    render();
    announce(status(), t(res.ok ? "ss.fam.exp.restored" : "ss.fam.exp.badFile"));
    el.querySelector("#ss-exp-bk")?.setAttribute("tabindex", "-1");
    el.querySelector("#ss-exp-bk")?.focus();
  });
  const cbox = el.querySelector("[data-ss-exp-clear]");
  cbox.innerHTML = clearHtml();
  cbox.querySelector("[data-ss-exp-clear1]")?.addEventListener("click", () => {
    clearing = true;
    wireBackup();
    cbox.querySelector("[data-ss-exp-roster]").focus();
  });
  cbox.querySelector("[data-ss-exp-clear-no]")?.addEventListener("click", () => {
    clearing = false;
    wireBackup();
    cbox.querySelector("[data-ss-exp-clear1]").focus();
  });
  cbox.querySelector("[data-ss-exp-clear2]")?.addEventListener("click", () => {
    const includeRoster = cbox.querySelector("[data-ss-exp-roster]").checked;
    clearing = false;
    store.clearAll({ includeRoster });
    render();
    announce(status(), t(includeRoster ? "ss.fam.exp.clearedAll" : "ss.fam.exp.cleared"));
    el.querySelector("#ss-exp-bk")?.setAttribute("tabindex", "-1");
    el.querySelector("#ss-exp-bk")?.focus();
  });
}

function wire() {
  el.querySelectorAll("input[name=ds]").forEach((c) =>
    c.addEventListener("change", () => {
      if (c.checked) chosen.add(c.value);
      else chosen.delete(c.value);
      refreshReview();
    }),
  );
  el.querySelectorAll("input[name=fmt]").forEach((r) =>
    r.addEventListener("change", () => {
      format = r.value;
      refreshReview();
    }),
  );
  const cls = el.querySelector("[data-ss-exp-class]");
  if (cls)
    section = classPicker(
      cls,
      (v) => {
        section = v;
        refreshReview();
      },
      { all: true, id: "ss-exp-class" },
    );
  else section = "";
  refreshReview();
  el.querySelector("[data-ss-exp-go]").addEventListener("click", download);
  el.querySelector("[data-ss-exp-backup]").addEventListener("click", () => {
    saveFile(
      `thelanguagepage-backup-${today()}.json`,
      `${JSON.stringify(store.backup())}\n`,
      "application/json",
    );
    announce(status(), t("ss.fam.exp.backupDone"));
  });
  el.querySelector("#ss-exp-file").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const obj = JSON.parse(await readFileText(file));
      pending = { obj, check: store.inspectBackup(obj) };
    } catch (err) {
      pending = {
        obj: null,
        check: { ok: false, error: err.message === "toobig" ? "size" : "format" },
      };
    }
    wireBackup();
    el.querySelector("[data-ss-exp-restore] button")?.focus();
  });
  wireBackup();
}

Promise.all([loadIndex(), loadReference()])
  .then(([i, r]) => {
    index = i;
    ref = r;
    live(render);
    render();
  })
  .catch((e) => fail(el, e));
