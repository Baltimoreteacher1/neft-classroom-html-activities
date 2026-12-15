// Family letters (/strategies/letters/): pick a template and a language, fill the merge fields, preview, copy or
// print. Informational letters and notice drafts are separate groups; notice drafts need school approval. Per-student
// printing fills only the student's nickname, never a full name. The teacher's own details are saved in prefs.
import { copyText } from "../../lib.js";
import { mergeLetter } from "../engine.js";
import { BASE, esc, fail, live, loadReference, mount, store, t } from "../ui.js";
import {
  announce,
  classPicker,
  idPart,
  isQuiet,
  nickWarn,
  printPages,
  quietUpdate,
  reviewBadge,
} from "./fam-common.js";

const SAVED_FIELDS = ["teacherName", "schoolName", "contact"];
const el = mount("letters");
let data;
let tplId = "";
let lang = "en";
const values = {};
const picked = new Set();

const tpl = () => data.templates.find((x) => x.id === tplId) || data.templates[0];
const langName = (code) => data.languages.find((l) => l.code === code)?.name || code;
const merged = (code) => mergeLetter(tpl().body[code] || tpl().body.en, values);
const letterHtml = (paras, code) =>
  `<div class="ss-letter" lang="${esc(code)}">${paras.map((p) => `<p>${esc(p)}</p>`).join("")}</div>`;

function fillDefaults() {
  const d = store.state.prefs.letterDefaults || {};
  for (const k of SAVED_FIELDS) if (values[k] === undefined && d[k]) values[k] = d[k];
  if (values.date === undefined)
    values.date = new Date().toLocaleDateString(lang === "en" ? "en-US" : lang);
}

function tplGroup(kind, headKey, extra = "") {
  const list = data.templates.filter((x) => x.kind === kind);
  return `<fieldset class="ss-fam-group"><legend>${esc(t(headKey))}</legend>${extra}${list
    .map(
      (x) =>
        `<label class="check"><input type="radio" name="ss-let-tpl" value="${esc(x.id)}"${x.id === tpl().id ? " checked" : ""}> <span>${esc(x.title[lang] || x.title.en)}</span></label>`,
    )
    .join("")}</fieldset>`;
}

function fieldInput(f) {
  const id = `ss-let-f-${idPart(f)}`;
  const isStudent = f === "studentName";
  const hint = isStudent
    ? `<span class="hint" id="${id}-h">${esc(t("ss.fam.let.studentHint"))}</span>`
    : SAVED_FIELDS.includes(f)
      ? `<span class="hint" id="${id}-h">${esc(t("ss.fam.let.savedHint"))}</span>`
      : "";
  return `<div class="field"><label for="${id}">${esc(t(`ss.fam.let.f.${f}`))}</label><input type="text" id="${id}" data-field="${esc(f)}" value="${esc(values[f] ?? "")}" maxlength="120" autocomplete="off"${hint ? ` aria-describedby="${id}-h${isStudent ? " ss-fam-nick" : ""}"` : ""}>${hint}</div>`;
}

function studentsPanel() {
  const sections = store.sections();
  if (!sections.length)
    return `<div class="empty"><p>${esc(t("ss.fam.let.noStudents"))}</p><p><a class="btn" href="${BASE}class/">${esc(t("ss.fam.let.addStudents"))}</a></p><p><a href="?demo=1">${esc(t("ss.demo.try"))}</a></p></div>`;
  return `<div data-ss-let-section></div><div data-ss-let-students></div>`;
}

function renderStudents(root, section) {
  const box = root.querySelector("[data-ss-let-students]");
  if (!box) return;
  const list = store.students(section);
  for (const id of [...picked]) if (!list.some((s) => s.id === id)) picked.delete(id);
  box.innerHTML = list.length
    ? `<fieldset><legend>${esc(t("ss.fam.let.pickStudents"))}</legend><div class="btn-row"><button type="button" class="btn ghost" data-ss-let-all>${esc(t("ss.fam.let.all"))}</button><button type="button" class="btn ghost" data-ss-let-none>${esc(t("ss.fam.let.none"))}</button></div>${list
        .map(
          (s) =>
            `<label class="check"><input type="checkbox" value="${esc(s.id)}"${picked.has(s.id) ? " checked" : ""}> <span>${esc(s.alias)}</span></label>`,
        )
        .join(
          "",
        )}</fieldset><p class="note">${esc(t("ss.fam.let.handName"))}</p><div class="btn-row"><button type="button" class="btn" data-ss-let-each>${esc(t("ss.fam.let.printEach", { n: picked.size }))}</button></div>`
    : `<p class="empty">${esc(t("ss.fam.let.emptyClass"))}</p>`;
  box.querySelectorAll("input[type=checkbox]").forEach((c) =>
    c.addEventListener("change", () => {
      if (c.checked) picked.add(c.value);
      else picked.delete(c.value);
      box.querySelector("[data-ss-let-each]").textContent = t("ss.fam.let.printEach", {
        n: picked.size,
      });
    }),
  );
  const setAll = (on) => {
    for (const s of list) on ? picked.add(s.id) : picked.delete(s.id);
    renderStudents(root, section);
  };
  box.querySelector("[data-ss-let-all]")?.addEventListener("click", () => setAll(true));
  box.querySelector("[data-ss-let-none]")?.addEventListener("click", () => setAll(false));
  box.querySelector("[data-ss-let-each]")?.addEventListener("click", () => {
    const chosen = list.filter((s) => picked.has(s.id));
    if (!chosen.length)
      return announce(root.querySelector("[data-ss-let-status]"), t("ss.fam.let.pickFirst"));
    store.log("print", "family-letter");
    printPages(
      chosen.map((s) =>
        letterHtml(
          mergeLetter(tpl().body[lang] || tpl().body.en, { ...values, studentName: s.alias }),
          lang,
        ),
      ),
    );
  });
}

function render() {
  if (isQuiet() || !data) return;
  fillDefaults();
  const x = tpl();
  const draft = lang !== "en" && !x.reviewed?.[lang];
  const notice = x.kind === "notice-draft";
  el.innerHTML = `<div class="ss-fam ss-fam-letters">
${nickWarn()}
<div class="ss-grid-2">
<section aria-labelledby="ss-let-pick-h"><h2 id="ss-let-pick-h">${esc(t("ss.fam.let.step1"))}</h2>
${tplGroup("informational", "ss.fam.let.info")}
${tplGroup("notice-draft", "ss.fam.let.notice", `<p class="ss-warn">${esc(t("ss.fam.let.noticeWarn"))}</p>`)}
<fieldset><legend>${esc(t("ss.fam.let.lang"))}</legend><div class="btn-row">${data.languages
    .map(
      (l) =>
        `<label class="check"><input type="radio" name="ss-let-lang" value="${esc(l.code)}"${l.code === lang ? " checked" : ""}> <span lang="${esc(l.code)}">${esc(l.name)}</span></label>`,
    )
    .join("")}</div></fieldset>
<h2>${esc(t("ss.fam.let.step2"))}</h2>
${x.fields.map(fieldInput).join("")}
<p class="muted" role="status" data-ss-let-status></p>
</section>
<section aria-labelledby="ss-let-prev-h"><h2 id="ss-let-prev-h">${esc(t("ss.fam.let.preview"))}</h2>
<p><strong>${esc(x.title[lang] || x.title.en)}</strong> ${draft ? reviewBadge() : ""}</p>
${notice ? `<p class="ss-warn">${esc(t("ss.fam.let.noticeWarn"))}</p>` : ""}
${draft ? `<p class="note amber">${esc(t("ss.fam.let.draftNote", { lang: langName(lang) }))}</p>` : ""}
<div data-ss-let-preview>${letterHtml(merged(lang), lang)}</div>
<div class="btn-row no-print">
<button type="button" class="btn" data-ss-let-copy>${esc(t("ss.fam.let.copy"))}</button>
<button type="button" class="btn secondary" data-ss-let-print>${esc(t("ss.fam.let.print"))}</button>
${lang !== "en" ? `<button type="button" class="btn secondary" data-ss-let-both>${esc(t("ss.fam.let.printBoth", { lang: langName(lang) }))}</button>` : ""}
</div>
${lang === "en" ? `<p class="muted">${esc(t("ss.fam.let.bothHint"))}</p>` : ""}
</section>
</div>
<section class="ss-fam-each" aria-labelledby="ss-let-each-h"><h2 id="ss-let-each-h">${esc(t("ss.fam.let.eachTitle"))}</h2>
<p class="muted">${esc(t("ss.fam.let.eachLede"))}</p>
${studentsPanel()}
</section>
</div>`;
  wire();
}

function wire() {
  const status = el.querySelector("[data-ss-let-status]");
  el.querySelectorAll("input[name=ss-let-tpl]").forEach((r) =>
    r.addEventListener("change", () => {
      tplId = r.value;
      render();
      el.querySelector(`input[name=ss-let-tpl][value="${CSS.escape(tplId)}"]`)?.focus();
    }),
  );
  el.querySelectorAll("input[name=ss-let-lang]").forEach((r) =>
    r.addEventListener("change", () => {
      lang = r.value;
      render();
      el.querySelector(`input[name=ss-let-lang][value="${CSS.escape(lang)}"]`)?.focus();
    }),
  );
  el.querySelectorAll("input[data-field]").forEach((inp) => {
    inp.addEventListener("input", () => {
      values[inp.dataset.field] = inp.value;
      el.querySelector("[data-ss-let-preview]").innerHTML = letterHtml(merged(lang), lang);
    });
    if (SAVED_FIELDS.includes(inp.dataset.field))
      inp.addEventListener("change", () => {
        const ok = quietUpdate((st) => {
          st.prefs.letterDefaults = {
            ...(st.prefs.letterDefaults || {}),
            [inp.dataset.field]: inp.value.trim().slice(0, 120),
          };
          return st;
        });
        announce(status, t(ok ? "ss.fam.let.saved" : "ss.fam.saveFail"));
      });
  });
  el.querySelector("[data-ss-let-copy]").addEventListener("click", async () => {
    await copyText(merged(lang).join("\n\n"));
    announce(status, t("ss.fam.let.copied"));
  });
  el.querySelector("[data-ss-let-print]").addEventListener("click", () => {
    store.log("print", "family-letter");
    printPages([letterHtml(merged(lang), lang)]);
  });
  el.querySelector("[data-ss-let-both]")?.addEventListener("click", () => {
    store.log("print", "family-letter");
    printPages([letterHtml(merged("en"), "en"), letterHtml(merged(lang), lang)]);
  });
  const secBox = el.querySelector("[data-ss-let-section]");
  if (secBox) {
    const section = classPicker(secBox, (s) => renderStudents(el, s), { id: "ss-let-class" });
    renderStudents(el, section);
  }
}

loadReference()
  .then((ref) => {
    data = ref.letters;
    const want = new URLSearchParams(location.search).get("template");
    tplId = data.templates.some((x) => x.id === want) ? want : data.templates[0].id;
    live(render);
    render();
  })
  .catch((e) => fail(el, e));
