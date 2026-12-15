// Planner: saved lessons list (open, duplicate, print, delete) and the actions under a lesson (save, print, .json,
// .docx, copy text, share link).
import { copyText, encodeShare, printOnly } from "../../lib.js";
import { BASE, empty, esc, L, saveFile, store, t } from "../ui.js";
import { docxOrPrint, fileSlug, label, uid } from "./pln-common.js";
import { sharePayload } from "./pln-lesson.js";
import { lessonDoc, lessonSheetHtml, lessonText } from "./pln-lesson-out.js";

export function lessonActions() {
  const b = (act, key, kind = "secondary") =>
    `<button type="button" class="btn ${kind}" data-act="${act}" data-focus="act-${act}">${esc(t(key))}</button>`;
  return `<div class="pln-actions no-print">
<div class="btn-row">${b("save", "ss.pln.act.save", "")}${b("print", "ss.pln.act.print")}${b("docx", "ss.pln.act.docx")}${b("json", "ss.pln.act.json")}${b("copy", "ss.pln.act.copy")}${b("share", "ss.pln.act.share")}</div>
<div class="card pln-share-out" data-pln-share-out hidden>
<p class="ss-warn">${esc(t("ss.pln.share.warn"))}</p>
<div class="field"><label for="pln-share-url">${esc(t("ss.pln.share.label"))}</label><input type="text" id="pln-share-url" readonly></div>
<div class="btn-row"><button type="button" class="btn" data-act="copy-link">${esc(t("ss.pln.share.copy"))}</button></div>
</div></div>`;
}

/** ctx: {index, ref, status, printEl, classFor, lesson(), validate(), save()} */
export function wireLessonActions(box, ctx) {
  box.querySelector(".pln-actions").addEventListener("click", async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "copy-link") return copyText(box.querySelector("#pln-share-url").value);
    if (!ctx.validate()) return;
    const lesson = ctx.lesson();
    const cls = ctx.classFor(lesson.inputs);
    const name = fileSlug(lesson.inputs.title);
    if (act === "save") ctx.save();
    else if (act === "print") printLesson(lesson, ctx, cls);
    else if (act === "copy") copyText(lessonText(lesson, ctx.index, ctx.ref, cls));
    else if (act === "json") {
      const { section, ...inputs } = lesson.inputs;
      saveFile(
        `${name}.json`,
        JSON.stringify(
          {
            format: "lp-strategy-lesson",
            version: 1,
            exported: new Date().toISOString(),
            lesson: { ...lesson, inputs },
          },
          null,
          2,
        ),
        "application/json",
      );
      ctx.status(t("ss.pln.json.done"));
    } else if (act === "docx") {
      ctx.printEl.innerHTML = lessonSheetHtml(lesson, ctx.index, ctx.ref, cls);
      await docxOrPrint(lessonDoc(lesson, ctx.index, ctx.ref, cls, `${name}.docx`), ctx.printEl);
    } else if (act === "share") {
      const code = await encodeShare(sharePayload(lesson));
      const out = box.querySelector("[data-pln-share-out]");
      out.hidden = false;
      const input = out.querySelector("#pln-share-url");
      input.value = `${location.origin}${location.pathname}#plan=${code}`;
      input.focus();
      input.select();
      ctx.status(t("ss.pln.share.ready"));
    }
  });
}

function printLesson(lesson, ctx, cls) {
  ctx.printEl.innerHTML = lessonSheetHtml(lesson, ctx.index, ctx.ref, cls);
  printOnly(ctx.printEl);
}

/** ctx: {index, ref, status, open(id), printEl, classFor} */
export function renderLessons(view, ctx) {
  const lessons = [...store.state.lessons].sort((a, b) =>
    (b.updated || "").localeCompare(a.updated || ""),
  );
  if (!lessons.length) {
    view.innerHTML = `<h2>${esc(t("ss.pln.lessons.title"))}</h2>${empty("ss.pln.lessons.empty", "#build", "ss.pln.lessons.start")}`;
    return;
  }
  view.innerHTML = `<h2>${esc(t("ss.pln.lessons.title"))}</h2>
<p class="muted">${esc(t("ss.pln.lessons.lede"))}</p>
<div class="ss-table-wrap"><table class="ss-data"><caption class="visually-hidden">${esc(t("ss.pln.lessons.title"))}</caption>
<thead><tr><th scope="col">${esc(t("ss.pln.f.title"))}</th><th scope="col">${esc(t("ss.pln.f.subject"))}</th><th scope="col">${esc(t("ss.pln.f.date"))}</th><th scope="col">${esc(t("ss.pln.lessons.updated"))}</th><th scope="col">${esc(t("ss.pln.lessons.actions"))}</th></tr></thead>
<tbody>${lessons
    .map(
      (
        l,
      ) => `<tr><th scope="row">${esc(l.inputs.title)}<br><span class="muted">${esc(l.inputs.topic)}</span></th>
<td>${esc(label(ctx.ref, "subjects", l.inputs.subject))}</td><td>${esc(l.inputs.date || "—")}</td><td>${esc((l.updated || "").slice(0, 10))}</td>
<td><div class="btn-row pln-row-actions">
<button type="button" class="btn small" data-open="${esc(l.id)}" aria-label="${esc(t("ss.pln.lessons.open.aria", { title: l.inputs.title }))}">${esc(t("ss.pln.lessons.open"))}</button>
<button type="button" class="btn small secondary" data-dup="${esc(l.id)}" aria-label="${esc(t("ss.pln.lessons.dup.aria", { title: l.inputs.title }))}">${esc(t("ss.pln.lessons.dup"))}</button>
<button type="button" class="btn small secondary" data-print="${esc(l.id)}" aria-label="${esc(t("ss.pln.lessons.print.aria", { title: l.inputs.title }))}">${esc(t("ss.pln.act.print"))}</button>
<button type="button" class="btn small ghost" data-del="${esc(l.id)}" aria-label="${esc(t("ss.pln.lessons.del.aria", { title: l.inputs.title }))}">${esc(t("ss.pln.lessons.del"))}</button>
</div></td></tr>`,
    )
    .join("")}</tbody></table></div>
<p class="muted">${esc(t("ss.pln.lessons.strats"))} <a href="${BASE}library/">${esc(t("ss.pln.library"))}</a></p>`;
  view.querySelector("tbody").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const find = (id) => store.state.lessons.find((l) => l.id === id);
    if (b.dataset.open) ctx.open(b.dataset.open);
    else if (b.dataset.print) {
      const l = find(b.dataset.print);
      if (l) printLesson(l, ctx, ctx.classFor(l.inputs));
    } else if (b.dataset.dup) {
      const l = find(b.dataset.dup);
      if (!l) return;
      const now = new Date().toISOString();
      const copy = { ...structuredClone(l), id: uid("l"), created: now, updated: now };
      copy.inputs.title = t("ss.pln.lessons.copyOf", { title: l.inputs.title }).slice(0, 120);
      store.update((st) => {
        st.lessons = [...st.lessons, copy];
        return st;
      });
      ctx.status(t("ss.pln.lessons.dupDone"));
    } else if (b.dataset.del) {
      const l = find(b.dataset.del);
      if (!l || !confirm(t("ss.pln.lessons.del.confirm", { title: l.inputs.title }))) return;
      store.update((st) => {
        st.lessons = st.lessons.filter((x) => x.id !== l.id);
        return st;
      });
      ctx.status(t("ss.pln.lessons.delDone"));
      view.querySelector("h2")?.setAttribute("tabindex", "-1");
      view.querySelector("h2")?.focus();
    }
  });
}

export const lessonTitle = (index, slug) => L(index.find((a) => a.slug === slug)?.title);
