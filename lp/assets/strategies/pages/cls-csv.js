// My Class: roster CSV import. Download the template, pick a file or paste, check every row with engine.js
// validateRosterCsv, preview valid rows and row-level errors, then import only the valid rows after confirmation.
import { CSV_TEMPLATE, DOMAINS, validateRosterCsv } from "../engine.js";
import { esc, saveFile, store, t, today } from "../ui.js";
import { domName, gradeName, nameWarning } from "./cls-util.js";

const MAX_BYTES = 1_000_000;
const st = { result: null, confirming: false, fileError: "" };

/** Every error code validateRosterCsv can emit; each has an ss.csv.<code> message. */
export const CSV_CODES = [
  "empty",
  "noNickname",
  "unknownColumn",
  "required",
  "tooLong",
  "fullName",
  "duplicate",
  "grade",
  "level",
  "year",
  "yearNeeded",
  "years",
  "yesNo",
  "date",
];
const fieldLabel = (f) => (f ? t(`ss.cls.col.${f}`, {}, f) : "—");

function preview(r) {
  const updates = r.rows.filter((x) =>
    store
      .roster()
      .some((s) => s.section === x.section && s.alias.toLowerCase() === x.alias.toLowerCase()),
  ).length;
  const valid = r.rows.length
    ? `<h4>${esc(t("ss.cls.csv.valid", { n: r.rows.length }))}</h4>
<div class="ss-table-wrap" tabindex="0" role="region" aria-labelledby="cls-csv-ok-cap"><table class="ss-data"><caption id="cls-csv-ok-cap" class="visually-hidden">${esc(t("ss.cls.csv.valid", { n: r.rows.length }))}</caption>
<thead><tr><th scope="col">${esc(t("ss.cls.col.nickname"))}</th><th scope="col">${esc(t("ss.cls.col.class"))}</th><th scope="col">${esc(t("ss.cls.col.grade"))}</th><th scope="col">${esc(t("ss.cls.col.score_year"))}</th><th scope="col">${esc(t("ss.cls.col.overall"))}</th>${DOMAINS.map((d) => `<th scope="col">${esc(domName(d))}</th>`).join("")}</tr></thead>
<tbody>${r.rows
        .map(
          (x) =>
            `<tr><th scope="row">${esc(x.alias)}</th><td>${esc(x.section)}</td><td>${esc(gradeName(x.profile.grade))}</td><td>${esc(x.official?.year || "—")}</td><td>${x.official?.overall != null ? esc(x.official.overall.toFixed(1)) : "—"}</td>${DOMAINS.map((d) => `<td>${x.official?.levels?.[d] != null ? esc(x.official.levels[d].toFixed(1)) : "—"}</td>`).join("")}</tr>`,
        )
        .join("")}</tbody></table></div>`
    : `<p>${esc(t("ss.cls.csv.noValid"))}</p>`;
  const errs = r.errors.length
    ? `<div class="ss-errors"><h4>${esc(t("ss.cls.csv.errors", { n: r.errors.length }))}</h4><p>${esc(t("ss.cls.csv.errors.d"))}</p>
<div class="ss-table-wrap" tabindex="0" role="region" aria-labelledby="cls-csv-err-cap"><table class="ss-data"><caption id="cls-csv-err-cap" class="visually-hidden">${esc(t("ss.cls.csv.errors", { n: r.errors.length }))}</caption>
<thead><tr><th scope="col">${esc(t("ss.cls.csv.line"))}</th><th scope="col">${esc(t("ss.cls.csv.field"))}</th><th scope="col">${esc(t("ss.cls.csv.problem"))}</th></tr></thead>
<tbody>${r.errors.map((e) => `<tr><td>${e.line}</td><td>${esc(fieldLabel(e.field))}</td><td>${esc(t(`ss.csv.${e.code}`))}</td></tr>`).join("")}</tbody></table></div></div>`
    : `<p class="note">${esc(t("ss.cls.csv.clean"))}</p>`;
  const action = !r.rows.length
    ? ""
    : st.confirming
      ? `<div class="note amber" role="group" aria-labelledby="cls-csv-q"><p id="cls-csv-q"><strong>${esc(t("ss.cls.csv.q", { n: r.rows.length }))}</strong> ${esc(t("ss.cls.csv.q.d", { skip: new Set(r.errors.filter((e) => e.line > 1).map((e) => e.line)).size, upd: updates }))}</p>
<p class="btn-row"><button type="button" class="btn" id="cls-csv-yes" data-act="csv-yes">${esc(t("ss.cls.csv.yes"))}</button><button type="button" class="btn secondary" id="cls-csv-no" data-act="csv-no">${esc(t("ss.cls.csv.no"))}</button></p></div>`
      : `<p class="btn-row"><button type="button" class="btn" id="cls-csv-import" data-act="csv-import">${esc(t("ss.cls.csv.import", { n: r.rows.length }))}</button></p>`;
  return `<div class="ss-cls-preview" id="cls-csv-preview" tabindex="-1" aria-labelledby="cls-csv-prev-h"><h3 id="cls-csv-prev-h">${esc(t("ss.cls.csv.preview"))}</h3>${errs}${valid}${action}</div>`;
}

export function csvSection() {
  return `<section class="card ss-cls-csv" aria-labelledby="cls-csv-h">
<h2 id="cls-csv-h">${esc(t("ss.cls.csv.h"))}</h2>
${nameWarning()}
<p>${esc(t("ss.cls.csv.p"))}</p>
<p class="btn-row"><button type="button" class="btn secondary" data-act="csv-template">${esc(t("ss.cls.csv.template"))}</button></p>
<div class="field"><label for="cls-csv-file">${esc(t("ss.cls.csv.file"))}</label><input id="cls-csv-file" type="file" accept=".csv,text/csv,text/plain" data-change="csv-file"${st.fileError ? ' aria-invalid="true" aria-describedby="cls-csv-file-err"' : ""}>${st.fileError ? `<span class="ss-err" id="cls-csv-file-err">${esc(t(st.fileError))}</span>` : ""}</div>
<div class="field"><label for="cls-csv-text">${esc(t("ss.cls.csv.paste"))}</label><span class="hint" id="cls-csv-text-h">${esc(t("ss.cls.csv.paste.h"))}</span><textarea id="cls-csv-text" rows="6" spellcheck="false" autocomplete="off" aria-describedby="cls-csv-text-h" data-keep></textarea></div>
<p class="btn-row"><button type="button" class="btn" id="cls-csv-check" data-act="csv-check">${esc(t("ss.cls.csv.check"))}</button>${st.result ? `<button type="button" class="btn ghost" data-act="csv-reset">${esc(t("ss.cls.csv.reset"))}</button>` : ""}</p>
${st.result ? preview(st.result) : ""}
</section>`;
}

function runCheck(text, ctx) {
  st.result = validateRosterCsv(text);
  st.confirming = false;
  ctx.render();
  ctx.say(t("ss.cls.csv.checked", { ok: st.result.rows.length, bad: st.result.errors.length }));
  ctx.el.querySelector("#cls-csv-preview")?.focus();
}

export const csvActions = {
  "csv-template"(_b, ctx) {
    saveFile("strategy-studio-roster-template.csv", CSV_TEMPLATE, "text/csv");
    ctx.say(t("ss.cls.csv.templateDone"));
  },
  async "csv-file"(input, ctx) {
    const file = input.files?.[0];
    st.fileError = "";
    if (!file) return;
    if (file.size > MAX_BYTES) {
      st.fileError = "ss.cls.csv.big";
      ctx.render("cls-csv-file");
      return;
    }
    const text = await file.text();
    ctx.el.querySelector("#cls-csv-text").value = text;
    runCheck(text, ctx);
  },
  "csv-check"(_b, ctx) {
    runCheck(ctx.el.querySelector("#cls-csv-text").value, ctx);
  },
  "csv-reset"(_b, ctx) {
    st.result = null;
    st.confirming = false;
    st.fileError = "";
    ctx.el.querySelector("#cls-csv-text").value = "";
    ctx.render("cls-csv-text");
  },
  "csv-import"(_b, ctx) {
    st.confirming = true;
    ctx.render("cls-csv-yes");
  },
  "csv-no"(_b, ctx) {
    st.confirming = false;
    ctx.render("cls-csv-import");
  },
  "csv-yes"(_b, ctx) {
    const rows = st.result?.rows || [];
    if (!rows.length) return;
    st.result = null;
    st.confirming = false;
    ctx.el.querySelector("#cls-csv-text").value = "";
    store.update((s) => {
      s.prefs.section = rows[0].section;
      return s;
    });
    store.upsertStudents(rows, today());
    ctx.say(t("ss.cls.csv.done", { n: rows.length }));
    document.getElementById("cls-roster-h")?.setAttribute("tabindex", "-1");
    document.getElementById("cls-roster-h")?.focus();
  },
};
