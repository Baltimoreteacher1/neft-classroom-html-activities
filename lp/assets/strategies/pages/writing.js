// /strategies/writing/: sentence-level writing routine generator. The teacher picks a routine and gives their own
// sentences or text; fixed templates turn that text into a student practice set (three support tiers), with teacher
// notes on a separate printed page. ?routine=<id> preselects a routine.
import { copyText, printOnly } from "../../lib.js";
import { BASE, esc, fail, L, live, loadIndex, loadReference, mount, t } from "../ui.js";
import {
  announce,
  docxOrPrint,
  fileSlug,
  gradeName,
  gradeOptions,
  keepFocus,
  label,
  options,
  showErrors,
} from "./pln-common.js";
import {
  EXAMPLES,
  parseContent,
  practiceSet,
  ROUTINE_IDS,
  ROUTINES,
  tl,
  wordBank,
} from "./pln-routines.js";

const el = mount("writing");
let index = [];
let ref = null;
const asked = new URLSearchParams(location.search).get("routine");
const ui = {
  routine: ROUTINE_IDS.includes(asked) ? asked : ROUTINE_IDS[0],
  badRoutine: Boolean(asked) && !ROUTINE_IDS.includes(asked),
  subject: "",
  grade: "",
  topic: "",
  content: "",
  tier: "moderate",
  dlang: "en",
  out: null,
};

const kind = () => ROUTINES[ui.routine].kind;
const rName = (id = ui.routine) => label(ref, "writingRoutines", id);

function formHtml() {
  const tierRadio = (k) =>
    `<label class="check"><input type="radio" name="tier" value="${k}"${ui.tier === k ? " checked" : ""}> <span>${esc(t(`ss.pln.wr.tier.${k}`))}</span></label>`;
  return `<form class="card pln-form no-print" data-wr-form novalidate>
<div class="ss-errors" tabindex="-1" role="alert" data-wr-errors hidden></div>
${ui.badRoutine ? `<p class="note amber">${esc(t("ss.pln.wr.badRoutine"))}</p>` : ""}
<div class="ss-grid-2">
<div class="field"><label for="wr-routine">${esc(t("ss.pln.wr.routine"))}</label><select id="wr-routine" name="routine">${options(ref, "writingRoutines", ui.routine)}</select></div>
<div class="field"><label for="wr-subject">${esc(t("ss.pln.f.subject"))}</label><select id="wr-subject" name="subject">${options(ref, "subjects", ui.subject, { blank: t("ss.pln.choose") })}</select></div>
<div class="field"><label for="wr-grade">${esc(t("ss.pln.f.grade"))}</label><select id="wr-grade" name="grade"><option value="">${esc(t("ss.pln.choose"))}</option>${gradeOptions(ui.grade)}</select></div>
<div class="field"><label for="wr-topic">${esc(t("ss.pln.f.topic"))}</label><input type="text" id="wr-topic" name="topic" maxlength="160" value="${esc(ui.topic)}"></div>
</div>
<div class="field"><label for="wr-content">${esc(t(`ss.pln.wr.content.${kind()}`))}</label>
<span class="hint" id="wr-content-hint">${esc(t(`ss.pln.wr.hint.${kind()}`))}</span>
<textarea id="wr-content" name="content" rows="6" maxlength="2000" aria-describedby="wr-content-hint">${esc(ui.content)}</textarea></div>
<div class="btn-row"><button type="button" class="btn secondary" data-wr-example>${esc(t("ss.pln.wr.example"))}</button></div>
<p class="muted">${esc(t("ss.pln.wr.example.note"))}</p>
<fieldset class="field pln-radios"><legend>${esc(t("ss.pln.wr.tier"))}</legend>${["high", "moderate", "light"].map(tierRadio).join("")}</fieldset>
<div class="field"><label for="wr-dlang">${esc(t("ss.pln.wr.dlang"))}</label><select id="wr-dlang" name="dlang">
<option value="en"${ui.dlang === "en" ? " selected" : ""}>English</option><option value="es"${ui.dlang === "es" ? " selected" : ""}>Español (${esc(t("ss.pln.draft"))})</option></select></div>
<div class="btn-row"><button type="submit" class="btn">${esc(t("ss.pln.wr.make"))}</button></div>
</form>`;
}

function infoHtml() {
  const links = index.filter((a) => a.wr === ui.routine);
  return `<section class="card pln-wr-info no-print" aria-labelledby="wr-info-h">
<h2 id="wr-info-h">${esc(rName())}</h2>
<p><strong>${esc(t("ss.pln.wr.model"))}</strong> ${esc(t(`ss.pln.wr.model.${ui.routine}`))}</p>
<p class="muted">${esc(t("ss.pln.wr.demand"))}</p>
${
  links.length
    ? `<p><strong>${esc(t("ss.pln.wr.links"))}</strong></p><ul>${links.map((a) => `<li><a href="${BASE}${esc(a.slug)}/">${esc(L(a.title))}</a> <span class="muted">· ${esc(gradeName(a.g[0]))}–${esc(gradeName(a.g[1]))}</span></li>`).join("")}</ul>`
    : `<p class="muted">${esc(t("ss.pln.wr.noLinks"))} <a href="${BASE}library/">${esc(t("ss.pln.library"))}</a></p>`
}</section>`;
}

const cellHtml = (c) => esc(c).replace(/\n/g, "<br>");
function studentHtml(o) {
  const d = ui.dlang;
  const s = o.set;
  const bank = o.bank
    ? `<div class="pln-bank"><p><strong>${esc(tl("ss.pln.wr.s.bank", d))}</strong></p><p>${[...o.bank.connectors, ...o.bank.content].map(esc).join(" · ")}</p></div>`
    : "";
  return `<article class="ss-sheet pln-wr-sheet" lang="${d}">
<p class="ss-sheet-meta"><span>${esc(tl("ss.pln.wr.s.name", d))} ________________</span><span>${esc(tl("ss.pln.wr.s.date", d))} ____________</span></p>
<h2>${esc(o.title)}</h2>
${o.topic ? `<p class="ss-sheet-topic">${esc(o.topic)}</p>` : ""}
<p>${esc(s.directions)}</p>
${bank}
${s.show ? `<blockquote class="pln-show" lang="en">${esc(s.show)}</blockquote>` : ""}
${
  s.table
    ? `<table class="ss-table"><thead><tr>${s.table.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${s.table.rows
        .map((r) => `<tr>${r.map((c) => `<td>${cellHtml(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table>`
    : ""
}
${itemsHtml(s.items)}
${s.checklist ? `<ul class="ss-check">${s.checklist.map((c) => `<li><span class="ss-tick" aria-hidden="true"></span>${esc(c)}</li>`).join("")}</ul>` : ""}
</article>`;
}
/** Number the practice items: a heading item (the teacher's sentence or question) starts a numbered group and the
 * frames under it are unnumbered parts of that group. */
function itemsHtml(items) {
  const groups = [];
  for (const it of items) {
    const head = it.lines === 0 && !it.frame;
    if (head) groups.push({ head: it, parts: [] });
    else if (groups.at(-1)?.head && groups.at(-1).open !== false) groups.at(-1).parts.push(it);
    else groups.push({ head: null, parts: [it], open: false });
  }
  if (!groups.length) return "";
  return `<ol class="pln-items">${groups
    .map((g) =>
      g.head
        ? `<li><span class="pln-item-head">${partHtml(g.head)}</span>${g.parts.length ? `<ul class="pln-parts">${g.parts.map((p) => `<li>${partHtml(p)}</li>`).join("")}</ul>` : ""}</li>`
        : `<li>${partHtml(g.parts[0])}</li>`,
    )
    .join("")}</ol>`;
}
function partHtml(it) {
  const lines = it.lines ? `<span class="ss-lines">${'<span class="ss-line"></span>'.repeat(it.lines)}</span>` : "";
  return `${it.prompt ? `<span class="pln-prompt" lang="en">${esc(it.prompt)}</span>` : ""}${it.frame ? ` <span class="pln-frame" lang="en">${esc(it.frame)}</span>` : ""}${lines}`;
}

function teacherHtml(o) {
  const key = ui.routine === "fragments" ? o.data.filter((x) => x.key) : [];
  const links = index.filter((a) => a.wr === ui.routine);
  return `<article class="ss-sheet ss-teacher-notes pln-wr-teacher">
<h2>${esc(t("ss.pln.wr.tnotes", { routine: rName() }))}</h2>
<p><strong>${esc(t("ss.pln.wr.tier"))}:</strong> ${esc(t(`ss.pln.wr.tier.${ui.tier}`))}</p>
<p><strong>${esc(t("ss.pln.wr.model"))}</strong> ${esc(t(`ss.pln.wr.model.${ui.routine}`))}</p>
<p>${esc(t("ss.pln.wr.demand"))}</p>
<p>${esc(t("ss.pln.wr.fromText"))}</p>
${
  ui.routine === "fragments"
    ? key.length
      ? `<p><strong>${esc(t("ss.pln.wr.key"))}</strong></p><ol>${key.map((x) => `<li lang="en">${esc(x.text)}: ${x.key}</li>`).join("")}</ol>`
      : `<p>${esc(t("ss.pln.wr.key.none"))}</p>`
    : ""
}
${links.length ? `<p><strong>${esc(t("ss.pln.wr.links"))}</strong></p><ul>${links.map((a) => `<li>${esc(L(a.title))}: ${esc(location.origin)}${BASE}${esc(a.slug)}/</li>`).join("")}</ul>` : ""}
</article>`;
}

function plainText(o) {
  const s = o.set;
  const out = [o.title, o.topic, "", s.directions];
  if (o.bank)
    out.push(
      `${tl("ss.pln.wr.s.bank", ui.dlang)} ${[...o.bank.connectors, ...o.bank.content].join(", ")}`,
    );
  if (s.show) out.push("", s.show);
  if (s.table)
    out.push(
      "",
      s.table.head.join(" | "),
      ...s.table.rows.map((r) => r.map((c) => c.replace(/\n/g, " ") || "____").join(" | ")),
    );
  s.items.forEach((it, i) =>
    out.push(
      `${i + 1}. ${[it.prompt, it.frame].filter(Boolean).join(" ")}${it.lines ? " ____" : ""}`,
    ),
  );
  if (s.checklist) out.push("", ...s.checklist.map((c) => `[ ] ${c}`));
  out.push(
    "",
    "---",
    t("ss.pln.wr.tnotes", { routine: rName() }),
    t(`ss.pln.wr.model.${ui.routine}`),
    t("ss.pln.wr.demand"),
  );
  return out.join("\n");
}

/** Input for makeDocx in export.bundle.js: the student page, then the teacher notes on a new page. */
function docModel(o) {
  const s = o.set;
  const d = ui.dlang;
  const blocks = [{ k: "p", text: s.directions }];
  if (o.bank) blocks.push({ k: "p", strong: true, text: tl("ss.pln.wr.s.bank", d) }, { k: "words", items: [...o.bank.connectors, ...o.bank.content] });
  if (s.show) blocks.push({ k: "p", cls: "note", text: s.show });
  if (s.table && ui.routine === "fragments")
    s.table.rows.forEach((r, i) => blocks.push({ k: "p", text: `${i + 1}. ${r[0]}    ${s.table.head[1]}: ____` }, { k: "lines", n: 1 }));
  else if (s.table) blocks.push({ k: "table", columns: s.table.head, rows: s.table.rows.length });
  for (const it of s.items) {
    if (it.prompt) blocks.push({ k: "p", strong: !it.lines && !it.frame, text: it.prompt });
    if (it.frame) blocks.push({ k: "frames", items: [it.frame] });
    if (it.lines) blocks.push({ k: "lines", n: it.lines });
  }
  if (s.checklist) blocks.push({ k: "checklist", items: s.checklist });
  const key = ui.routine === "fragments" ? o.data.filter((x) => x.key) : [];
  const links = index.filter((a) => a.wr === ui.routine);
  return {
    title: o.title,
    filename: `${fileSlug(`${rName()}-${ui.topic || ""}`)}.docx`,
    sections: [
      {
        heading: o.title,
        meta: [`${tl("ss.pln.wr.s.name", d)} ____________________    ${tl("ss.pln.wr.s.date", d)} __________`, ...(o.topic ? [o.topic] : [])],
        blocks,
      },
      {
        heading: t("ss.pln.wr.tnotes", { routine: rName() }),
        pageBreakBefore: true,
        blocks: [
          { k: "p", text: `${t("ss.pln.wr.tier")}: ${t(`ss.pln.wr.tier.${ui.tier}`)}` },
          { k: "p", text: `${t("ss.pln.wr.model")} ${t(`ss.pln.wr.model.${ui.routine}`)}` },
          { k: "p", text: t("ss.pln.wr.demand") },
          { k: "p", text: t("ss.pln.wr.fromText") },
          ...(key.length ? [{ k: "list", summary: t("ss.pln.wr.key"), ordered: true, items: key.map((x) => `${x.text}: ${x.key}`) }] : []),
          ...(links.length ? [{ k: "list", summary: t("ss.pln.wr.links"), items: links.map((a) => `${L(a.title)}: ${location.origin}${BASE}${a.slug}/`) }] : []),
        ],
      },
    ],
  };
}

function outputHtml() {
  if (!ui.out) return `<p class="muted">${esc(t("ss.pln.wr.empty"))}</p>`;
  return `<section aria-labelledby="wr-out-h"><h2 id="wr-out-h" tabindex="-1">${esc(t("ss.pln.wr.preview"))}</h2>
<div class="btn-row no-print"><button type="button" class="btn" data-wr-act="print">${esc(t("ss.pln.act.print"))}</button>
<button type="button" class="btn secondary" data-wr-act="docx">${esc(t("ss.pln.act.docx"))}</button>
<button type="button" class="btn secondary" data-wr-act="copy">${esc(t("ss.pln.act.copy"))}</button></div>
<div class="ss-sheet-wrap" data-wr-print>${studentHtml(ui.out)}${teacherHtml(ui.out)}</div></section>`;
}

function generate(form) {
  const { data, errors } = parseContent(ui.routine, ui.content, ui.topic);
  const errs = errors.map((k) => ({ field: "wr-content", msg: t(k) }));
  if (!showErrors(form.querySelector("[data-wr-errors]"), form, errs)) return false;
  const set = practiceSet(ui.routine, data, ui.tier, ui.dlang, ui.topic);
  ui.out = {
    data,
    set,
    title: tl(`ss.pln.wr.s.title.${ui.routine}`, ui.dlang),
    topic: [
      ui.subject ? label(ref, "subjects", ui.subject) : "",
      ui.grade !== "" ? gradeName(ui.grade) : "",
      ui.topic,
    ]
      .filter(Boolean)
      .join(" · "),
    bank: ui.tier === "high" ? wordBank(ui.routine, ui.content) : null,
  };
  return true;
}

function render() {
  keepFocus(() => {
    el.innerHTML = `<p class="visually-hidden" role="status" data-wr-status></p>${formHtml()}${infoHtml()}<div class="pln-wr-out">${outputHtml()}</div>`;
    wire();
  });
}
const status = (m) => announce(el.querySelector("[data-wr-status]"), m);

function wire() {
  const form = el.querySelector("[data-wr-form]");
  form.addEventListener("input", (e) => {
    if (["subject", "grade", "topic", "content", "tier", "dlang"].includes(e.target.name))
      ui[e.target.name] = e.target.value;
  });
  form.addEventListener("change", (e) => {
    if (e.target.name === "routine" && ROUTINE_IDS.includes(e.target.value)) {
      const before = kind();
      ui.routine = e.target.value;
      ui.badRoutine = false;
      ui.out = null;
      if (ROUTINES[ui.routine].kind !== before) ui.content = "";
      history.replaceState(null, "", `?routine=${ui.routine}`);
      render();
      status(t("ss.pln.wr.picked", { routine: rName() }));
    } else if (e.target.name) ui[e.target.name] = e.target.value;
  });
  form.querySelector("[data-wr-example]").addEventListener("click", () => {
    if (!ui.subject) {
      showErrors(form.querySelector("[data-wr-errors]"), form, [
        { field: "wr-subject", msg: t("ss.pln.wr.err.subject") },
      ]);
      return;
    }
    ui.content = EXAMPLES[kind()][ui.subject];
    const ta = form.querySelector("#wr-content");
    ta.value = ui.content;
    ta.focus();
    status(t("ss.pln.wr.exampleIn"));
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!generate(form)) return;
    render();
    el.querySelector("#wr-out-h")?.focus();
    status(t("ss.pln.wr.made"));
  });
  el.querySelector(".pln-wr-out").addEventListener("click", (e) => {
    const act = e.target.closest("[data-wr-act]")?.dataset.wrAct;
    if (!act || !ui.out) return;
    const box = el.querySelector("[data-wr-print]");
    if (act === "print") printOnly(box);
    else if (act === "copy") copyText(plainText(ui.out));
    else if (act === "docx") docxOrPrint(docModel(ui.out), box);
  });
}

async function init() {
  try {
    [index, ref] = await Promise.all([loadIndex(), loadReference()]);
    el.removeAttribute("aria-live"); // status changes go through the page's own status line
    live(() => {
      if (ui.out) generate(el.querySelector("[data-wr-form]")); // relabel the sheet in the new language
      render();
    });
    render();
  } catch (err) {
    fail(el, err);
  }
}
init();
