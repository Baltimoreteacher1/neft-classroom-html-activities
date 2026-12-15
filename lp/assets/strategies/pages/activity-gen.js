// The resource generator on a strategy page ([data-ss-generator]): a form (topic, key words, grade, optional content
// sentences, resource type, student page language), a preview, and the formats: print, Word, PowerPoint (slides and
// cards), a standalone HTML file, and copy text. Teacher notes stay separate from the student page in every format.
// The Word/PowerPoint bundle loads with import() only when a teacher asks for one of those files.
import { copyText, download, printOnly } from "../../lib.js";
import { esc, store, t } from "../ui.js";
import { LIMITS, readInput, TYPES } from "./activity-content.js";
import {
  docxInput,
  fileName,
  notesHtml,
  notesText,
  pptxInput,
  standaloneHtml,
  studentHtml,
  studentText,
} from "./activity-render.js";
import { buildResource } from "./activity-resources.js";

let exporter;
/** The Word/PowerPoint exporter, fetched once from this site. */
export function loadExporter() {
  exporter ||= import("../export.bundle.js").catch((err) => {
    exporter = null;
    throw err;
  });
  return exporter;
}

/** Print an HTML fragment through a temporary region (lib printOnly hides the rest of the page). */
export function printHtml(root, html) {
  let area = root.querySelector("[data-ss-act-print]");
  if (!area) {
    area = document.createElement("div");
    area.className = "ss-act-print";
    area.setAttribute("data-ss-act-print", "");
    area.hidden = true;
    root.append(area);
  }
  area.innerHTML = html;
  printOnly(area);
}

const GRADES = Array.from({ length: 13 }, (_, g) => g);
const field = (id, label, control, hint = "") =>
  `<div class="field"><label for="${id}">${esc(label)}</label>${hint ? `<p class="muted ss-act-hint" id="${id}-hint">${esc(hint)}</p>` : ""}${control}<p class="ss-act-err" id="${id}-err" hidden></p></div>`;

/**
 * Mount the generator. `a` is the full strategy data, `root` the activity page root (for printing).
 * Returns a render function to call when the interface language changes; typed values survive re-rendering.
 */
export function mountGenerator(el, a, root) {
  const values = {
    topic: "",
    words: "",
    grade: String(a.gradeBand.min),
    content: "",
    reading: "",
    minutes: String(Math.min(60, Math.max(10, a.minutes.max))),
    type: "organizer",
    lang: "en",
    org: a.organizers[0]?.id || "",
  };
  let last = null; // {res, input}

  function formHtml() {
    const sel = (v, cur) => (String(v) === String(cur) ? " selected" : "");
    const typeOpts = TYPES.map(
      (x) => `<option value="${x}"${sel(x, values.type)}>${esc(t(`ss.act.type.${x}`))}</option>`,
    ).join("");
    const orgOpts = a.organizers
      .map((o) => `<option value="${esc(o.id)}"${sel(o.id, values.org)}>${esc(o.name.en)}</option>`)
      .join("");
    const usesOrg = ["organizer", "collab", "group", "interactive", "slides"].includes(values.type);
    return `<form class="ss-act-gen" data-act-gen-form novalidate>
<div class="ss-errors" data-act-gen-errors role="alert" hidden></div>
<fieldset><legend>${esc(t("ss.act.gen.lesson"))}</legend>
${field("ssg-topic", t("ss.act.gen.topic"), `<input id="ssg-topic" name="topic" type="text" required maxlength="${LIMITS.topic}" aria-describedby="ssg-topic-hint ssg-topic-err" value="${esc(values.topic)}">`, t("ss.act.gen.topicHint"))}
${field("ssg-words", t("ss.act.gen.words"), `<textarea id="ssg-words" name="words" rows="3" aria-describedby="ssg-words-hint ssg-words-err">${esc(values.words)}</textarea>`, t("ss.act.gen.wordsHint", { n: LIMITS.words }))}
${field("ssg-grade", t("ss.act.gen.grade"), `<select id="ssg-grade" name="grade" aria-describedby="ssg-grade-err">${GRADES.map((g) => `<option value="${g}"${sel(g, values.grade)}>${g === 0 ? "K" : g}</option>`).join("")}</select>`)}
${field("ssg-content", t("ss.act.gen.content"), `<textarea id="ssg-content" name="content" rows="3" maxlength="${LIMITS.content}" aria-describedby="ssg-content-hint ssg-content-err">${esc(values.content)}</textarea>`, t("ss.act.gen.contentHint"))}
</fieldset>
<fieldset><legend>${esc(t("ss.act.gen.resource"))}</legend>
${field("ssg-type", t("ss.act.gen.type"), `<select id="ssg-type" name="type" aria-describedby="ssg-type-hint ssg-type-err">${typeOpts}</select>`, t(`ss.act.type.${values.type}.d`))}
${usesOrg && a.organizers.length > 1 ? field("ssg-org", t("ss.act.gen.org"), `<select id="ssg-org" name="org">${orgOpts}</select>`) : ""}
${values.type === "reading" ? field("ssg-reading", t("ss.act.gen.reading"), `<textarea id="ssg-reading" name="reading" rows="8" maxlength="${LIMITS.reading}" aria-describedby="ssg-reading-hint ssg-reading-err">${esc(values.reading)}</textarea>`, t("ss.act.gen.readingHint")) : ""}
${values.type === "group" ? field("ssg-minutes", t("ss.act.gen.minutes"), `<input id="ssg-minutes" name="minutes" type="number" min="5" max="60" step="1" inputmode="numeric" value="${esc(values.minutes)}" aria-describedby="ssg-minutes-err">`) : ""}
${values.type === "family" ? `<p class="muted">${esc(t("ss.act.gen.familyLang"))}</p>` : field("ssg-lang", t("ss.act.gen.lang"), `<select id="ssg-lang" name="lang" aria-describedby="ssg-lang-hint"><option value="en"${sel("en", values.lang)}>English</option><option value="es"${sel("es", values.lang)}>Español</option></select>`, t("ss.act.gen.langHint"))}
</fieldset>
<div class="btn-row"><button type="submit" class="btn">${esc(t("ss.act.gen.make"))}</button></div>
</form>
<div class="ss-act-gen-out" data-act-gen-out></div>
<p class="ss-act-status" role="status" aria-live="polite" data-act-gen-status></p>`;
  }

  function outHtml() {
    if (!last) return "";
    const { res } = last;
    const btn = (fmt, key) =>
      `<button type="button" class="btn secondary" data-act-fmt="${fmt}">${esc(t(key))}</button>`;
    return `<h4 class="ss-act-out-h" tabindex="-1">${esc(t("ss.act.gen.ready", { title: res.title }))}</h4>
<div class="btn-row ss-act-formats" role="group" aria-label="${esc(t("ss.act.gen.formats"))}">
${btn("print", "ss.act.fmt.print")}${btn("docx", "ss.act.fmt.docx")}${res.slides ? btn("pptx", "ss.act.fmt.pptx") : ""}${btn("html", res.interactive ? "ss.act.fmt.htmlInteractive" : "ss.act.fmt.html")}${btn("html-notes", "ss.act.fmt.htmlNotes")}${btn("copy", "ss.act.fmt.copy")}${btn("copy-notes", "ss.act.fmt.copyNotes")}
</div>
<p class="muted">${esc(t("ss.act.gen.separate"))}</p>
<div class="ss-sheet-wrap ss-act-preview" tabindex="0" role="region" aria-label="${esc(t("ss.act.gen.preview"))}">${studentHtml(res, last.input)}${notesHtml(res)}</div>`;
  }

  const status = (msg) => {
    const s = el.querySelector("[data-act-gen-status]");
    if (s) s.textContent = msg;
  };
  function capture() {
    const f = el.querySelector("[data-act-gen-form]");
    if (!f) return;
    for (const [k, v] of new FormData(f)) values[k] = String(v);
  }
  function showErrors(errors) {
    const box = el.querySelector("[data-act-gen-errors]");
    for (const p of el.querySelectorAll(".ss-act-err")) p.hidden = true;
    for (const c of el.querySelectorAll("[aria-invalid]")) c.removeAttribute("aria-invalid");
    if (!errors.length) {
      box.hidden = true;
      return;
    }
    for (const e of errors) {
      const msg = el.querySelector(`#ssg-${e.field}-err`);
      if (msg) {
        msg.textContent = e.msg;
        msg.hidden = false;
      }
      el.querySelector(`#ssg-${e.field}`)?.setAttribute("aria-invalid", "true");
    }
    box.innerHTML = `<p><strong>${esc(t("ss.act.gen.fix"))}</strong></p><ul>${errors.map((e) => `<li><a href="#ssg-${e.field}">${esc(e.msg)}</a></li>`).join("")}</ul>`;
    box.hidden = false;
    box.querySelector("a")?.focus();
  }

  async function exportFile(kind) {
    const { res, input } = last;
    status(t("ss.act.gen.preparing"));
    try {
      const mod = await loadExporter();
      const blob =
        kind === "pptx"
          ? await mod.makePptx(pptxInput(res))
          : await mod.makeDocx(docxInput(res, input));
      download(fileName(input, res, kind), blob);
      status(t("ss.act.gen.downloaded", { file: fileName(input, res, kind) }));
    } catch (err) {
      console.error(err);
      status(t("ss.act.gen.exportFail"));
    }
  }

  function onFormat(fmt) {
    if (!last) return;
    const { res, input } = last;
    if (fmt === "print") {
      printHtml(root, `${studentHtml(res, input)}${notesHtml(res)}`);
      store.log("print", a.slug);
    } else if (fmt === "docx" || fmt === "pptx") exportFile(fmt);
    else if (fmt === "html" || fmt === "html-notes") {
      const part = fmt === "html" ? "student" : "notes";
      const name = fileName(input, res, "html").replace(
        /\.html$/,
        part === "notes" ? "-teacher-notes.html" : ".html",
      );
      download(name, standaloneHtml(res, input, part), "text/html");
      status(t("ss.act.gen.downloaded", { file: name }));
    } else if (fmt === "copy") copyText(studentText(res));
    else if (fmt === "copy-notes") copyText(notesText(res));
  }

  function render() {
    capture();
    el.innerHTML = formHtml();
    el.querySelector("[data-act-gen-out]").innerHTML = outHtml();
    const form = el.querySelector("[data-act-gen-form]");
    form.addEventListener("input", capture);
    form.querySelector("#ssg-type").addEventListener("change", () => {
      capture();
      render();
      el.querySelector("#ssg-type")?.focus();
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      capture();
      const { input, errors } = readInput(values, values.type);
      showErrors(errors);
      if (errors.length) return;
      last = { res: buildResource(values.type, a, input), input };
      el.querySelector("[data-act-gen-out]").innerHTML = outHtml();
      el.querySelector(".ss-act-out-h")?.focus();
      status("");
    });
  }
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act-fmt]");
    if (b) onFormat(b.getAttribute("data-act-fmt"));
  });
  render();
  return () => {
    // Rebuild the preview in the new interface language from what the teacher already typed.
    if (last) last = { ...last, res: buildResource(last.res.type, a, last.input) };
    render();
  };
}
