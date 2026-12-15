// Printable forms (/strategies/forms/): pick a form, fill it in on screen, save drafts on this device
// (store.state.forms[formId] = [{id, updated, values}]), reopen or delete them, and print the form filled or blank.
import { BASE, L, esc, fail, live, loadReference, mount, store, t } from "../ui.js";
import { announce, idPart, isQuiet, nickWarn, printPages, quietUpdate } from "./fam-common.js";

const el = mount("forms");
let forms = [];
let formId = "";
let draftId = null;
let values = {};
let confirmDelete = null;

const form = () => forms.find((f) => f.id === formId) || forms[0];
const fields = (f) => f.sections.flatMap((s) => s.fields);
const drafts = () =>
  Array.isArray(store.state.forms[form().id]) ? store.state.forms[form().id] : [];
const fid = (f) => `ss-form-${idPart(f.id)}`;
const when = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString(document.documentElement.lang || undefined);
};

/** Keep only values for fields this form has, in the right type. */
function clean(f, raw) {
  const out = {};
  for (const fld of fields(f)) {
    const v = raw?.[fld.id];
    if (fld.kind === "check") out[fld.id] = v === true;
    else if (fld.kind === "scale")
      out[fld.id] = ["1", "2", "3", "4", "5"].includes(String(v)) ? String(v) : "";
    else
      out[fld.id] = typeof v === "string" ? v.slice(0, fld.kind === "textarea" ? 4000 : 200) : "";
  }
  return out;
}

function fieldHtml(fld) {
  const id = fid(fld);
  const v = values[fld.id];
  const label = esc(L(fld.label));
  if (fld.kind === "check")
    return `<label class="check"><input type="checkbox" id="${id}" data-f="${esc(fld.id)}"${v ? " checked" : ""}> <span>${label}</span></label>`;
  if (fld.kind === "scale")
    return `<fieldset class="ss-fam-scale"><legend>${label}</legend><div class="btn-row">${[
      "1",
      "2",
      "3",
      "4",
      "5",
    ]
      .map(
        (n) =>
          `<label class="check"><input type="radio" name="${id}" value="${n}" data-f="${esc(fld.id)}"${v === n ? " checked" : ""}> <span>${n}</span></label>`,
      )
      .join("")}</div></fieldset>`;
  const desc = ` aria-describedby="ss-fam-nick"`;
  if (fld.kind === "textarea")
    return `<div class="field"><label for="${id}">${label}</label><textarea id="${id}" data-f="${esc(fld.id)}" maxlength="4000"${desc}>${esc(v || "")}</textarea></div>`;
  if (fld.kind === "date")
    return `<div class="field"><label for="${id}">${label}</label><input type="date" id="${id}" data-f="${esc(fld.id)}" value="${esc(v || "")}"></div>`;
  return `<div class="field"><label for="${id}">${label}</label><input type="text" id="${id}" data-f="${esc(fld.id)}" maxlength="200" autocomplete="off" value="${esc(v || "")}"${desc}><span class="hint">${esc(t("ss.fam.form.textHint"))}</span></div>`;
}

function draftLabel(d) {
  const f = form();
  const first = fields(f).find((x) => x.kind === "text");
  const who = first ? String(d.values?.[first.id] || "").trim() : "";
  return who || t("ss.fam.form.untitled");
}

function draftsHtml() {
  const list = [...drafts()].sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
  if (!list.length) return `<p class="muted">${esc(t("ss.fam.form.noDrafts"))}</p>`;
  return `<ul class="ss-fam-drafts">${list
    .map((d) => {
      const cur =
        d.id === draftId ? ` <span class="chip teal">${esc(t("ss.fam.form.open"))}</span>` : "";
      const actions =
        confirmDelete === d.id
          ? `<span>${esc(t("ss.fam.form.delAsk"))}</span> <button type="button" class="btn secondary" data-del-yes="${esc(d.id)}">${esc(t("ss.fam.form.delYes"))}</button> <button type="button" class="btn ghost" data-del-no>${esc(t("ss.fam.form.delNo"))}</button>`
          : `<button type="button" class="btn ghost" data-open="${esc(d.id)}">${esc(t("ss.fam.form.reopen"))}</button> <button type="button" class="btn ghost" data-del="${esc(d.id)}">${esc(t("ss.fam.form.delete"))}</button>`;
      return `<li><span><strong>${esc(draftLabel(d))}</strong>${cur} <span class="muted">${esc(t("ss.fam.form.updated", { when: when(d.updated) }))}</span></span> <span class="btn-row">${actions}</span></li>`;
    })
    .join("")}</ul>`;
}

function render() {
  if (isQuiet() || !forms.length) return;
  const f = form();
  el.innerHTML = `<div class="ss-fam ss-fam-forms">
<div class="ss-toolbar no-print"><div class="field"><label for="ss-form-pick">${esc(t("ss.fam.form.pick"))}</label><select id="ss-form-pick">${forms
    .map(
      (x) =>
        `<option value="${esc(x.id)}"${x.id === f.id ? " selected" : ""}>${esc(L(x.title))}</option>`,
    )
    .join("")}</select></div></div>
<section class="no-print" aria-labelledby="ss-form-drafts-h"><h2 id="ss-form-drafts-h">${esc(t("ss.fam.form.drafts"))}</h2><div data-ss-form-drafts>${draftsHtml()}</div></section>
<form class="ss-fam-form" data-ss-form novalidate aria-labelledby="ss-form-h">
<h2 id="ss-form-h">${esc(L(f.title))}</h2>
<p>${esc(L(f.intro))}</p>
${nickWarn()}
${f.sections.map((s) => `<fieldset><legend>${esc(L(s.heading))}</legend>${s.fields.map(fieldHtml).join("")}</fieldset>`).join("")}
<div class="btn-row no-print">
<button type="submit" class="btn">${esc(t("ss.fam.form.save"))}</button>
<button type="button" class="btn secondary" data-print-filled>${esc(t("ss.fam.form.printFilled"))}</button>
<button type="button" class="btn secondary" data-print-blank>${esc(t("ss.fam.form.printBlank"))}</button>
<button type="button" class="btn ghost" data-new>${esc(t("ss.fam.form.new"))}</button>
</div>
<p class="muted" role="status" data-ss-form-status></p>
</form>
<p class="muted no-print">${esc(t("ss.fam.form.where"))} <a href="${BASE}export/">${esc(t("ss.fam.form.exportLink"))}</a></p>
</div>`;
  wire();
}

function readForm() {
  const out = {};
  for (const inp of el.querySelectorAll("[data-ss-form] [data-f]")) {
    const k = inp.dataset.f;
    if (inp.type === "checkbox") out[k] = inp.checked;
    else if (inp.type === "radio") {
      if (inp.checked) out[k] = inp.value;
      else out[k] ??= "";
    } else out[k] = inp.value;
  }
  return clean(form(), out);
}

function rerenderDrafts() {
  el.querySelector("[data-ss-form-drafts]").innerHTML = draftsHtml();
  wireDrafts();
}

function wireDrafts() {
  const box = el.querySelector("[data-ss-form-drafts]");
  const status = el.querySelector("[data-ss-form-status]");
  box.querySelectorAll("[data-open]").forEach((b) =>
    b.addEventListener("click", () => {
      const d = drafts().find((x) => x.id === b.dataset.open);
      if (!d) return;
      draftId = d.id;
      values = clean(form(), d.values);
      render();
      el.querySelector("#ss-form-h")?.setAttribute("tabindex", "-1");
      el.querySelector("#ss-form-h")?.focus();
      announce(el.querySelector("[data-ss-form-status]"), t("ss.fam.form.opened"));
    }),
  );
  box.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmDelete = b.dataset.del;
      rerenderDrafts();
      box.querySelector("[data-del-yes]")?.focus();
    }),
  );
  box.querySelector("[data-del-no]")?.addEventListener("click", () => {
    const id = confirmDelete;
    confirmDelete = null;
    rerenderDrafts();
    box.querySelector(`[data-del="${CSS.escape(id)}"]`)?.focus();
  });
  box.querySelector("[data-del-yes]")?.addEventListener("click", (e) => {
    const id = e.currentTarget.dataset.delYes;
    const ok = quietUpdate((st) => {
      st.forms[form().id] = (st.forms[form().id] || []).filter((d) => d.id !== id);
      return st;
    });
    if (draftId === id) draftId = null;
    confirmDelete = null;
    rerenderDrafts();
    el.querySelector("#ss-form-drafts-h").setAttribute("tabindex", "-1");
    el.querySelector("#ss-form-drafts-h").focus();
    announce(status, t(ok ? "ss.fam.form.deleted" : "ss.fam.saveFail"));
  });
}

function sheet(blank) {
  const f = form();
  const v = blank ? {} : readForm();
  const line = `<span class="ss-fam-line" aria-hidden="true"></span>`;
  const cell = (fld) => {
    const label = esc(L(fld.label));
    if (fld.kind === "check") return `<p>${v[fld.id] ? "☑" : "☐"} ${label}</p>`;
    if (fld.kind === "scale")
      return `<p><strong>${label}</strong><br>${["1", "2", "3", "4", "5"].map((n) => (v[fld.id] === n ? `<strong>[${n}]</strong>` : ` ${n} `)).join(" ")}</p>`;
    const val = String(v[fld.id] || "").trim();
    if (val) return `<p><strong>${label}</strong><br>${esc(val).replace(/\n/g, "<br>")}</p>`;
    return `<p><strong>${label}</strong></p>${fld.kind === "textarea" ? line.repeat(3) : line}`;
  };
  return `<div class="ss-sheet"><h2>${esc(L(f.title))}</h2><p>${esc(L(f.intro))}</p>${f.sections
    .map((s) => `<h3>${esc(L(s.heading))}</h3>${s.fields.map(cell).join("")}`)
    .join("")}</div>`;
}

function wire() {
  const status = el.querySelector("[data-ss-form-status]");
  el.querySelector("#ss-form-pick").addEventListener("change", (e) => {
    formId = e.target.value;
    draftId = null;
    confirmDelete = null;
    values = clean(form(), {});
    render();
    el.querySelector("#ss-form-pick").focus();
  });
  el.querySelector("[data-ss-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    values = readForm();
    const now = new Date().toISOString();
    const id = draftId || `d${Date.now().toString(36)}`;
    const ok = quietUpdate((st) => {
      const list = Array.isArray(st.forms[form().id]) ? st.forms[form().id] : [];
      const rest = list.filter((d) => d.id !== id);
      st.forms[form().id] = [...rest, { id, updated: now, values }];
      return st;
    });
    draftId = id;
    rerenderDrafts();
    announce(status, t(ok ? "ss.fam.form.savedMsg" : "ss.fam.saveFail"));
  });
  el.querySelector("[data-new]").addEventListener("click", () => {
    draftId = null;
    values = clean(form(), {});
    render();
    el.querySelector("[data-ss-form] [data-f]")?.focus();
    announce(el.querySelector("[data-ss-form-status]"), t("ss.fam.form.newMsg"));
  });
  el.querySelector("[data-print-filled]").addEventListener("click", () =>
    printPages([sheet(false)]),
  );
  el.querySelector("[data-print-blank]").addEventListener("click", () => printPages([sheet(true)]));
  wireDrafts();
}

loadReference()
  .then((ref) => {
    forms = Array.isArray(ref.forms) ? ref.forms : ref.forms?.forms || [];
    const want = new URLSearchParams(location.search).get("form");
    formId = forms.some((f) => f.id === want) ? want : forms[0]?.id;
    values = clean(form(), {});
    live(() => {
      // Another change (language, other tab, demo switch): keep what is typed, drop a draft that no longer exists.
      if (isQuiet()) return;
      if (el.querySelector("[data-ss-form]")) values = readForm();
      if (draftId && !drafts().some((d) => d.id === draftId)) draftId = null;
      render();
    });
    render();
  })
  .catch((e) => fail(el, e));
