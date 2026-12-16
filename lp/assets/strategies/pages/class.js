// My Class (/strategies/class/): add students by nickname, see each one's levels with tier and source, edit teacher
// observations and program fields, import a roster CSV, bring in Practice Lab estimates with confirmation, clear data.
// Students live in the Teacher Hub roster through the one store (data.js); nothing leaves the browser.
import { CSV_COLUMNS, DOMAINS, parseLevel, validateRosterCsv } from "../engine.js";
import { esc, fail, live, mount, sectionPicker, store, t, today } from "../ui.js";
import { csvActions, csvSection } from "./cls-csv.js";
import { clearActions, clearSection, tiersSection } from "./cls-more.js";
import { practiceActions, practiceSection } from "./cls-practice.js";
import {
  domainCell,
  domName,
  flagChips,
  gradeName,
  nameWarning,
  overallCell,
  paint,
  quietMount,
  statusLine,
} from "./cls-util.js";

const el = mount("class");
const ui = { editing: "", removing: "", addErrors: [], editErrors: [] };
let say = () => {};

/* ---------- add a student ---------- */

const FIELD_ID = {
  nickname: "cls-nick",
  class: "cls-sec",
  grade: "cls-grade",
  years_us: "cls-yus",
  years_esol: "cls-yesol",
  home_language: "cls-lang",
  exit_date: "cls-exit",
  score_year: "cls-year",
  overall: "cls-ov",
  listening: "cls-L",
  speaking: "cls-S",
  reading: "cls-R",
  writing: "cls-W",
  interrupted: "cls-sife",
  parent_refusal: "cls-refusal",
};
const fieldErr = (errs, field) => errs.find((e) => e.field === field);
const errText = (e) => t(e.code === "exists" ? "ss.cls.add.exists" : `ss.csv.${e.code}`);

function input(errs, field, labelKey, { type = "text", hint = "", attrs = "" } = {}) {
  const id = FIELD_ID[field];
  const e = fieldErr(errs, field);
  const hintId = hint ? `${id}-hint` : "";
  const errId = e ? `${id}-err` : "";
  const desc = [hintId, errId].filter(Boolean).join(" ");
  return `<div class="field"><label for="${id}">${esc(t(labelKey))}</label>${hint ? `<span class="hint" id="${hintId}">${esc(t(hint))}</span>` : ""}<input id="${id}" name="${field}" type="${type}" data-keep ${attrs}${desc ? ` aria-describedby="${desc}"` : ""}${e ? ' aria-invalid="true"' : ""}>${e ? `<span class="ss-err" id="${errId}">${esc(errText(e))}</span>` : ""}</div>`;
}
const check = (field, labelKey) =>
  `<label class="check"><input type="checkbox" id="${FIELD_ID[field]}" name="${field}" data-keep> ${esc(t(labelKey))}</label>`;

function gradeSelect(id, cur = "") {
  const opts = [
    ["", t("ss.cls.f.gradeNone")],
    ["K", "K"],
  ];
  for (let g = 1; g <= 12; g++) opts.push([String(g), String(g)]);
  return `<select id="${id}" name="grade" data-keep>${opts.map(([v, l]) => `<option value="${v}"${v === cur ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
}

function addSection() {
  const errs = ui.addErrors;
  const sections = store.sections();
  const ge = fieldErr(errs, "grade");
  const summary = errs.length
    ? `<div class="ss-errors" id="cls-add-errors" tabindex="-1"><p><strong>${esc(t("ss.cls.add.fix", { n: errs.length }))}</strong></p><ul>${errs.map((e) => `<li><a href="#${FIELD_ID[e.field] || "cls-nick"}">${esc(t(`ss.cls.col.${e.field}`))}: ${esc(errText(e))}</a></li>`).join("")}</ul></div>`
    : "";
  return `<section class="card ss-cls-add" aria-labelledby="cls-add-h">
<h2 id="cls-add-h">${esc(t("ss.cls.add.h"))}</h2>
${nameWarning()}
${summary}
<form data-form="add" novalidate>
<div class="ss-grid-2">
${input(errs, "nickname", "ss.cls.f.nick", { hint: "ss.cls.f.nick.h", attrs: 'maxlength="24" autocomplete="off" required' })}
${input(errs, "class", "ss.cls.f.sec", { hint: "ss.cls.f.sec.h", attrs: `list="cls-sec-list" maxlength="40" autocomplete="off"${sections.length ? ` placeholder="${esc(sections[0])}"` : ""}` })}
<datalist id="cls-sec-list">${sections.map((s) => `<option value="${esc(s)}"></option>`).join("")}</datalist>
<div class="field"><label for="cls-grade">${esc(t("ss.cls.f.grade"))}</label>${gradeSelect("cls-grade")}${ge ? `<span class="ss-err">${esc(errText(ge))}</span>` : ""}</div>
</div>
<fieldset><legend>${esc(t("ss.cls.f.program"))}</legend>
<div class="ss-grid-2">
${input(errs, "years_us", "ss.cls.f.yus", { type: "number", attrs: 'min="0" max="15" step="0.5" inputmode="decimal"' })}
${input(errs, "years_esol", "ss.cls.f.yesol", { type: "number", attrs: 'min="0" max="15" step="0.5" inputmode="decimal"' })}
${input(errs, "home_language", "ss.cls.f.lang", { attrs: 'maxlength="40" autocomplete="off"' })}
${input(errs, "exit_date", "ss.cls.f.exit", { type: "date", hint: "ss.cls.f.exit.h" })}
</div>
${check("interrupted", "ss.cls.f.sife")}
${check("parent_refusal", "ss.cls.f.refusal")}
</fieldset>
<fieldset><legend>${esc(t("ss.cls.f.official"))}</legend>
<p class="hint muted">${esc(t("ss.cls.f.official.h"))}</p>
<div class="ss-cls-levels">
${input(errs, "score_year", "ss.cls.f.year", { hint: "ss.cls.f.year.h", attrs: 'placeholder="2025-26" maxlength="7" autocomplete="off"' })}
${input(errs, "overall", "ss.cls.f.overall", { attrs: 'inputmode="decimal" maxlength="3" autocomplete="off"' })}
${DOMAINS.map((d) => input(errs, d.toLowerCase(), `ss.cls.dom.${d}`, { attrs: 'inputmode="decimal" maxlength="3" autocomplete="off"' })).join("")}
</div>
</fieldset>
<p class="btn-row"><button type="submit" class="btn">${esc(t("ss.cls.add.btn"))}</button></p>
</form>
</section>`;
}

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

function submitAdd(form) {
  const f = new FormData(form);
  const v = (k) => String(f.get(k) ?? "").trim();
  const section =
    v("class") || store.state.prefs.section || store.sections()[0] || t("ss.cls.defaultClass");
  const values = {
    ...Object.fromEntries(CSV_COLUMNS.map((c) => [c, v(c)])),
    class: section,
    interrupted: f.get("interrupted") ? "Y" : "N",
    parent_refusal: f.get("parent_refusal") ? "Y" : "N",
  };
  const csv = `${CSV_COLUMNS.join(",")}\n${CSV_COLUMNS.map((c) => csvCell(values[c])).join(",")}\n`;
  const { rows, errors } = validateRosterCsv(csv);
  const errs = errors.map(({ field, code }) => ({ field, code }));
  const nick = v("nickname");
  if (
    nick &&
    store
      .roster()
      .some((s) => s.section === section && s.alias.toLowerCase() === nick.toLowerCase())
  )
    errs.push({ field: "nickname", code: "exists" });
  ui.addErrors = errs;
  if (errs.length || !rows.length) {
    render();
    el.querySelector("#cls-add-errors")?.focus();
    return;
  }
  form.reset();
  form.querySelector("#cls-sec").value = section;
  store.update((st) => {
    st.prefs.section = section;
    return st;
  });
  store.upsertStudents(rows, today());
  say(t("ss.cls.add.done", { name: rows[0].alias, section }));
}

/* ---------- roster table ---------- */

function rosterSection() {
  const host = `<div data-cls-pick class="no-print"></div>`;
  if (!store.roster().length)
    return `<section class="ss-cls-roster" aria-labelledby="cls-roster-h"><h2 id="cls-roster-h">${esc(t("ss.cls.roster.h"))}</h2>
<div class="empty empty--start"><p>${esc(t("ss.cls.empty"))}</p><p class="empty-actions"><a class="btn" href="?demo=1">${esc(t("ss.demo.sample"))}</a> <a class="btn secondary" href="#cls-nick">${esc(t("ss.cls.empty.add"))}</a> <a class="btn ghost" href="#cls-csv-h">${esc(t("ss.cls.empty.csv"))}</a></p><p class="empty-note">${esc(t("ss.demo.note"))}</p></div></section>`;
  const section = store.state.prefs.section;
  const list = store.students(store.sections().includes(section) ? section : store.sections()[0]);
  const now = today();
  const rows = list
    .map(
      (
        s,
        i,
      ) => `<tr><th scope="row">${esc(s.alias)}</th><td>${esc(gradeName(s.profile.grade))}</td><td>${overallCell(s)}</td>${DOMAINS.map((d) => `<td>${domainCell(s, d)}</td>`).join("")}<td>${flagChips(s, now)}</td>
<td><button type="button" class="btn ghost" id="cls-edit-${i}" data-act="edit" data-id="${esc(s.id)}" aria-expanded="${ui.editing === s.id}" aria-controls="cls-editor">${esc(t("ss.cls.edit"))}<span class="visually-hidden"> ${esc(s.alias)}</span></button></td></tr>`,
    )
    .join("");
  const editing = list.find((s) => s.id === ui.editing);
  return `<section class="ss-cls-roster" aria-labelledby="cls-roster-h"><h2 id="cls-roster-h">${esc(t("ss.cls.roster.h"))}</h2>
${host}
${
  list.length
    ? `<p class="muted">${esc(t("ss.cls.roster.count", { n: list.length }))}</p>
<div class="ss-table-wrap" tabindex="0" role="region" aria-labelledby="cls-roster-cap"><table class="ss-data"><caption id="cls-roster-cap" class="visually-hidden">${esc(t("ss.cls.roster.cap"))}</caption>
<thead><tr><th scope="col">${esc(t("ss.cls.col.nickname"))}</th><th scope="col">${esc(t("ss.cls.col.grade"))}</th><th scope="col">${esc(t("ss.cls.col.overall"))}</th>${DOMAINS.map((d) => `<th scope="col">${esc(domName(d))}</th>`).join("")}<th scope="col">${esc(t("ss.cls.col.flags"))}</th><th scope="col"><span class="visually-hidden">${esc(t("ss.cls.edit"))}</span></th></tr></thead>
<tbody>${rows}</tbody></table></div>`
    : `<p class="empty">${esc(t("ss.cls.roster.none"))}</p>`
}
${editing ? editor(editing) : ""}
<p class="muted ss-cls-legend">${esc(t("ss.cls.roster.note"))}</p>
</section>`;
}

function editor(s) {
  const p = s.profile;
  const errs = ui.editErrors;
  const err = (f) => {
    const e = fieldErr(errs, f);
    return e
      ? `<span class="ss-err" id="cls-e-${f}-err">${esc(t(e.code === "level" ? "ss.csv.level" : `ss.csv.${e.code}`))}</span>`
      : "";
  };
  const inv = (f) =>
    fieldErr(errs, f) ? ` aria-invalid="true" aria-describedby="cls-e-${f}-err"` : "";
  const tl = (d) => p.teacherLevels?.[d];
  const removing = ui.removing === s.id;
  return `<div class="card ss-cls-editor" id="cls-editor" tabindex="-1" aria-labelledby="cls-editor-h">
<h3 id="cls-editor-h">${esc(t("ss.cls.ed.h", { name: s.alias }))}</h3>
<form data-form="edit" data-id="${esc(s.id)}" novalidate>
<fieldset><legend>${esc(t("ss.cls.ed.teacher"))}</legend><p class="hint muted">${esc(t("ss.cls.ed.teacher.h"))}</p>
<div class="ss-cls-levels">${DOMAINS.map((d) => `<div class="field"><label for="cls-e-${d}">${esc(domName(d))}</label><input id="cls-e-${d}" name="tl-${d}" type="text" inputmode="decimal" maxlength="3" autocomplete="off" value="${tl(d) ? esc(tl(d).value.toFixed(1)) : ""}"${inv(d)}>${tl(d)?.date ? `<span class="hint">${esc(t("ss.cls.ed.dated", { date: tl(d).date }))}</span>` : ""}${err(d)}</div>`).join("")}</div>
</fieldset>
<fieldset><legend>${esc(t("ss.cls.f.program"))}</legend><div class="ss-grid-2">
<div class="field"><label for="cls-e-grade">${esc(t("ss.cls.f.grade"))}</label>${gradeSelect("cls-e-grade", p.grade === 0 ? "K" : p.grade ? String(p.grade) : "")}</div>
<div class="field"><label for="cls-e-yus">${esc(t("ss.cls.f.yus"))}</label><input id="cls-e-yus" name="years_us" type="number" min="0" max="15" step="0.5" inputmode="decimal" value="${p.yearsUs ?? ""}"${inv("years_us")}>${err("years_us")}</div>
<div class="field"><label for="cls-e-yesol">${esc(t("ss.cls.f.yesol"))}</label><input id="cls-e-yesol" name="years_esol" type="number" min="0" max="15" step="0.5" inputmode="decimal" value="${p.yearsEsol ?? ""}"${inv("years_esol")}>${err("years_esol")}</div>
<div class="field"><label for="cls-e-lang">${esc(t("ss.cls.f.lang"))}</label><input id="cls-e-lang" name="home_language" type="text" maxlength="40" value="${esc(p.homeLanguage || "")}"${inv("home_language")}>${err("home_language")}</div>
<div class="field"><label for="cls-e-exit">${esc(t("ss.cls.f.exit"))}</label><input id="cls-e-exit" name="exit_date" type="date" value="${esc(p.exitDate || "")}"${inv("exit_date")}>${err("exit_date")}</div>
</div>
<label class="check"><input type="checkbox" name="interrupted"${p.interrupted ? " checked" : ""}> ${esc(t("ss.cls.f.sife"))}</label>
<label class="check"><input type="checkbox" name="parent_refusal"${p.refusal ? " checked" : ""}> ${esc(t("ss.cls.f.refusal"))}</label>
</fieldset>
<p class="btn-row"><button type="submit" class="btn">${esc(t("ss.cls.ed.save"))}</button><button type="button" class="btn secondary" data-act="edit-close">${esc(t("ss.cls.ed.close"))}</button></p>
</form>
<div class="ss-cls-danger">${
    removing
      ? `<div class="note amber" role="group" aria-labelledby="cls-rm-q"><p id="cls-rm-q"><strong>${esc(t("ss.cls.rm.q", { name: s.alias }))}</strong> ${esc(t("ss.cls.rm.d"))}</p><p class="btn-row"><button type="button" class="btn" id="cls-rm-yes" data-act="rm-yes" data-id="${esc(s.id)}">${esc(t("ss.cls.rm.yes"))}</button><button type="button" class="btn secondary" id="cls-rm-no" data-act="rm-no">${esc(t("ss.cls.rm.no"))}</button></p></div>`
      : `<button type="button" class="btn ghost" id="cls-rm" data-act="rm">${esc(t("ss.cls.rm.btn", { name: s.alias }))}</button>`
  }</div>
</div>`;
}

function saveEdit(form) {
  const id = form.dataset.id;
  const s = store.students().find((x) => x.id === id);
  if (!s) return;
  const f = new FormData(form);
  const v = (k) => String(f.get(k) ?? "").trim();
  const errs = [];
  const levels = {};
  for (const d of DOMAINS) {
    const raw = v(`tl-${d}`);
    if (raw && parseLevel(raw) === null) errs.push({ field: d, code: "level" });
    levels[d] = raw;
  }
  const cols = ["nickname", "grade", "years_us", "years_esol", "home_language", "exit_date"];
  const csv = `${cols.join(",")}\nx,${cols
    .slice(1)
    .map((c) => csvCell(v(c)))
    .join(",")}\n`;
  const check = validateRosterCsv(csv);
  errs.push(...check.errors.map(({ field, code }) => ({ field, code })));
  ui.editErrors = errs;
  if (errs.length) {
    render();
    return;
  }
  const prof = check.rows[0].profile;
  const date = today();
  for (const d of DOMAINS) {
    const cur = s.profile.teacherLevels?.[d]?.value;
    const next = levels[d] === "" ? null : parseLevel(levels[d]);
    if (cur !== next) store.setTeacherLevel(id, d, levels[d], date);
  }
  store.update((st) => {
    st.profiles[id] = {
      ...(st.profiles[id] || {}),
      grade: prof.grade,
      yearsUs: prof.yearsUs,
      yearsEsol: prof.yearsEsol,
      homeLanguage: prof.homeLanguage,
      exitDate: prof.exitDate,
      interrupted: Boolean(f.get("interrupted")),
      refusal: Boolean(f.get("parent_refusal")),
      updated: date,
    };
    return st;
  });
  say(t("ss.cls.ed.saved", { name: s.alias }));
}

/* ---------- page ---------- */

const actions = {
  edit(b) {
    ui.editing = ui.editing === b.dataset.id ? "" : b.dataset.id;
    ui.removing = "";
    ui.editErrors = [];
    render();
    if (ui.editing) el.querySelector("#cls-editor")?.focus();
  },
  "edit-close"() {
    const i = [...el.querySelectorAll('[data-act="edit"]')].findIndex(
      (x) => x.dataset.id === ui.editing,
    );
    ui.editing = "";
    ui.editErrors = [];
    render(i >= 0 ? `cls-edit-${i}` : "");
  },
  rm() {
    ui.removing = ui.editing;
    render("cls-rm-yes");
  },
  "rm-no"() {
    ui.removing = "";
    render("cls-rm");
  },
  "rm-yes"(b) {
    const s = store.students().find((x) => x.id === b.dataset.id);
    ui.removing = "";
    ui.editing = "";
    store.removeStudents([b.dataset.id]);
    if (s) say(t("ss.cls.rm.done", { name: s.alias }));
    document.getElementById("cls-roster-h")?.setAttribute("tabindex", "-1");
    document.getElementById("cls-roster-h")?.focus();
  },
  ...csvActions,
  ...practiceActions,
  ...clearActions,
};
const ctx = { render: (f) => render(f), say: (m) => say(m), el };

function render(focusId) {
  paint(
    el,
    `<div class="ss-cls">${rosterSection()}${addSection()}${csvSection()}${practiceSection()}${tiersSection()}${clearSection()}</div>`,
    () => {
      const pick = el.querySelector("[data-cls-pick]");
      if (pick)
        sectionPicker(pick, () => {
          ui.editing = "";
        });
    },
    focusId,
  );
}

if (el) {
  try {
    quietMount(el);
    say = statusLine(el);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b && el.contains(b) && actions[b.dataset.act]) actions[b.dataset.act](b, ctx, e);
    });
    el.addEventListener("change", (e) => {
      const c = e.target.closest("[data-change]");
      if (c && actions[c.dataset.change]) actions[c.dataset.change](c, ctx, e);
    });
    el.addEventListener("submit", (e) => {
      const form = e.target;
      e.preventDefault();
      if (form.dataset.form === "add") submitAdd(form);
      else if (form.dataset.form === "edit") saveEdit(form);
      else if (actions[`submit-${form.dataset.form}`])
        actions[`submit-${form.dataset.form}`](form, ctx, e);
    });
    render();
    live(() => render());
  } catch (err) {
    fail(el, err);
  }
}
