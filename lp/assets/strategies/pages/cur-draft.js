// Step 4: one starter activity for a gap. The teacher fills the marked blanks and ticks every check; only then can a
// student copy be printed or opened in the Activity Builder, and that copy never holds the teacher's part.
import { CHECKS, fillBlank, isReady, openBlanks, studentCopy } from "../curriculum/drafts.js";
import { loadDraft, printOnly, store as local } from "../../lib.js";
import { button, c, curriculum, draftById, draw, esc, go, h, heading, pointer, S, saveState, say } from "./cur-ui.js";

const marked = (text) => esc(text).replace(/\[\[Add: ([^\]]+)\]\]/g, (_, what) => `<mark>${h("draft.blank")} ${what}</mark>`);
const paras = (text) => String(text || "").split(/\n{2,}/).map((p) => `<p>${marked(p)}</p>`).join("");
const lines = (n) => `<div class="ss-lines">${'<span class="ss-line"></span>'.repeat(n)}</div>`;

/** A block as it looks on paper. */
function blockHtml(b) {
  const head = b.title ? `<h4>${marked(b.title)}</h4>` : "";
  if (b.type === "passage") return `${head}${paras(b.text)}`;
  if (b.type === "audio") return `<p><strong>${marked(b.prompt)}</strong></p>${paras(b.text)}`;
  if (b.type === "frames")
    return `<p><strong>${marked(b.prompt)}</strong></p><ul class="ss-frames">${b.frames.map((f) => `<li>${marked(f)}</li>`).join("")}</ul>${lines(3)}`;
  if (b.type === "rubric")
    return `${head}<ul class="ss-check">${b.criteria.map((x) => `<li><span class="ss-tick" aria-hidden="true"></span>${marked(x)}</li>`).join("")}</ul>`;
  return `<p><strong>${marked(b.prompt)}</strong></p>${lines(b.lines || 4)}`;
}
/** `lang="en"`: the templates are English whatever language the page is in. */
const sheet = (s) =>
  `<article class="ss-sheet" lang="en"><header class="ss-sheet-head"><h3>${marked(s.title)}</h3><p class="ss-sheet-meta"><span>Name: ____________________</span><span>Date: __________</span></p></header>${s.blocks.map((b) => `<section>${blockHtml(b)}</section>`).join("")}</article>`;

export const draft = (id) => ({
  id,
  lost: "#cur-h",
  html() {
    const d = draftById(id);
    const back = `#map=${d.curriculumId}.${d.lessonId}`;
    const blanks = [...new Map(openBlanks(d).map((b) => [b.what, b])).values()];
    const ready = isReady(d);
    const T = d.teacher;
    return `${curriculum(d.curriculumId) ? `<p><a href="${esc(back)}">${h("draft.back")}</a></p>` : ""}${heading("draft.h", { name: d.title, kind: c(`draft.${d.kind}`) })}<p>${h("draft.p")}</p>
<section class="panel" id="cur-blanks" tabindex="-1"><h3>${h("draft.blanks", { n: blanks.length })}</h3>${
      blanks.length
        ? blanks
            .map(
              (b, i) =>
                `<div class="field"><label for="cur-b-${i}">${esc(b.what)}</label><textarea id="cur-b-${i}" rows="3" data-what="${esc(b.what)}"></textarea></div>`,
            )
            .join("") + button("fill", c("draft.fill"), { cls: "btn" })
        : `<p>${h("draft.noBlanks")}</p>`
    }</section>
<section class="panel"><h3>${h("draft.teacher")}</h3><p class="muted">${h("draft.teacherNote")}</p><dl class="cur-dl"><dt>${h("f.objective")}</dt><dd>${esc(T.objective || c("blankValue"))}</dd><dt>${h("m.lang")}</dt><dd>${esc(T.language || c("blankValue"))}</dd><dt>${h("f.standards")}</dt><dd>${esc(T.standards || c("from.noStandards"))}</dd><dt>${h("draft.look")}</dt><dd>${esc(T.look)}</dd></dl>
<h4>${h("draft.rubric")}</h4><ul>${T.rubric.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
${T.missing.length ? `<p class="note amber">${T.missing.map((m) => h(`draft.missing.${m}`)).join(" ")}</p>` : ""}
${T.sources.length ? `<h4>${h("draft.sources")}</h4><ul>${T.sources.map((s) => `<li>${h(`f.${s.field}`)}: ${esc(pointer(s))}</li>`).join("")}</ul>` : ""}
<div class="field"><label for="cur-key">${h("draft.key")}</label><textarea id="cur-key" rows="3" maxlength="3000">${esc(T.key)}</textarea></div></section>
<fieldset class="panel"><legend>${h("draft.checks")}</legend>${CHECKS.map((k) => `<label class="check"><input type="checkbox" id="cur-c-${k}" data-check="${k}"${d.checks[k] ? " checked" : ""}><span>${h(`check.${k}`)}</span></label>`).join("")}</fieldset>
<div class="cur-next"><p id="cur-ready">${h(ready ? "draft.ready" : "draft.notReady")}</p><div class="btn-row">${button("print", c("draft.print"), { cls: "btn", disabled: !ready })}${
      S.confirm === "builder"
        ? `${button("builder-yes", c("draft.builderYes"), { cls: "btn secondary" })}${button("builder-no", c("cancel"))}`
        : button("builder", c("draft.builder"), { disabled: !ready })
    }${button("delete-draft", c("draft.delete"))}</div>${S.confirm === "builder" ? `<p class="note amber">${h("draft.builderWarn")}</p>` : ""}</div>
<section><h3>${h("draft.preview")}</h3><div class="ss-sheet-wrap">${sheet(d.student)}</div></section>
<div id="cur-print" hidden></div>`;
  },
});

const change = (fn) =>
  saveState((s) => {
    const d = s.drafts.find((x) => x.id === S.view.id);
    if (!d) return;
    fn(d);
    d.updated = new Date().toISOString();
  });
/** The student copy, or a message about what is still open. */
function copyOrExplain() {
  const copy = studentCopy(draftById(S.view.id));
  if (!copy) say(c("draft.notReady"));
  return copy;
}
function openBuilder() {
  const copy = copyOrExplain();
  if (!copy) return;
  local.set("draft:activity-builder", { savedAt: Date.now(), data: copy });
  location.href = "/tools/activity-builder/";
}

export const draftActions = {
  fill: () => {
    const typed = [...S.root.querySelectorAll("[data-what]")].filter((x) => x.value.trim());
    if (!typed.length) return say(c("draft.typeFirst"));
    change((d) => {
      for (const el of typed) fillBlank(d, el.dataset.what, el.value);
    });
    say(c("draft.filled", { n: typed.length }));
    draw("#cur-blanks");
  },
  print: () => {
    const copy = copyOrExplain();
    if (!copy) return;
    const box = S.root.querySelector("#cur-print");
    box.innerHTML = sheet(copy);
    printOnly(box);
  },
  builder: () => {
    if (!copyOrExplain()) return;
    if (!loadDraft("activity-builder")) return openBuilder();
    S.confirm = "builder";
    draw('[data-act="builder-yes"]');
  },
  "builder-yes": () => {
    S.confirm = "";
    openBuilder();
  },
  "builder-no": () => {
    S.confirm = "";
    draw('[data-act="builder"]');
  },
  "delete-draft": () => {
    const d = draftById(S.view.id);
    saveState((s) => void (s.drafts = s.drafts.filter((x) => x.id !== d.id)));
    say(c("deleted"));
    go(curriculum(d.curriculumId) ? `#map=${d.curriculumId}.${d.lessonId}` : "#");
  },
};
export function draftChange(el) {
  if (el.dataset.check) change((d) => void (d.checks[el.dataset.check] = el.checked));
  else if (el.id === "cur-key") change((d) => void (d.teacher.key = el.value.slice(0, 3000)));
  else return; // a blank being typed is saved by its own button
  draw();
}
