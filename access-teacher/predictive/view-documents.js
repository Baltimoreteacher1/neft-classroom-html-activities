// Document Studio: choose a student or group, choose a purpose, review and edit prefilled content, export.
// Word, Excel and the web page are built from the same Document AST (doc-model.js) the preview shows, so what the
// teacher edits is what is exported. PDF is the browser's print view of a dedicated print container. Nothing leaves
// the device; each export writes one audit entry holding only the template id and the format.
import { buildDocument, contextFrom, defaultSelection, sectionsOf } from "./doc-model.js";
import { DOC_FAMILIES, TEMPLATE_BY_ID, templatesFor } from "./doc-templates.js";
import { astToHtml, astToText, exportDocx } from "./doc-export.js";
import { exportPdf } from "./doc-pdf.js";
import { ES_REVIEW_NOTE } from "./doc-strings-report.js";
import { astToXlsx } from "./doc-xlsx.js";
import { clear, h, table } from "./dom.js";
import { audit } from "./store.js";
import { DOMAINS } from "./rules.js";
import { emptyState, studentPicker } from "./view-common.js";

export { DOC_FAMILIES };

const MIME = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  html: "text/html;charset=utf-8",
};
const FORMAT_WORDS = {
  docx: "Word file",
  xlsx: "Excel file",
  html: "Web page",
  pdf: "PDF file",
  print: "Print view",
  text: "Summary",
};
const CALLOUT = {
  en: { note: "Note", warn: "Important" },
  es: { note: "Nota", warn: "Importante" },
};
const LANG_WORDS = { en: "English", es: "Español", both: "English and Spanish" };
const safeLink = (href) => (/^https:\/\//.test(href || "") ? href : null);

let fieldSeq = 0;

/** AST -> DOM. Editable: `field` blocks become labelled textareas. Not editable: plain text (for the print view). */
function astToDom(ast, { editable = false, onEdit } = {}) {
  const lang = (b) => (b.lang ? { lang: b.lang } : {});
  const itemNode = (i) => {
    const item = typeof i === "string" ? { text: i } : i;
    const href = safeLink(item.href);
    return h(
      "li",
      lang({}),
      href ? h("a", { href, target: "_blank", rel: "noopener noreferrer" }, item.text) : item.text,
    );
  };
  const node = (b) => {
    switch (b.type) {
      case "heading":
        return h(`h${Math.min(6, b.level + 2)}`, lang(b), b.text);
      case "para": {
        const href = safeLink(b.href);
        return h(
          "p",
          { class: b.note ? "docs-note" : "", ...lang(b) },
          b.label ? h("strong", {}, b.label, b.text ? ": " : "") : null,
          href ? h("a", { href, target: "_blank", rel: "noopener noreferrer" }, b.text) : b.text,
        );
      }
      case "bullets":
        return h("ul", lang(b), b.items.map(itemNode));
      case "numbered":
        return h("ol", lang(b), b.items.map(itemNode));
      case "table":
        return table(b.caption, b.header, b.rows, { className: "pi-table docs-table" });
      case "callout":
        return h(
          "div",
          { class: `docs-callout is-${b.kind}`, role: "note", ...lang(b) },
          h("strong", {}, `${(CALLOUT[b.lang || ast.meta.lang] || CALLOUT.en)[b.kind]}: `),
          b.text,
        );
      case "field": {
        const id = `docs-field-${++fieldSeq}`;
        if (!editable)
          return h(
            "div",
            { class: "docs-field", ...lang(b) },
            h("p", { class: "docs-field-label" }, b.label),
            b.hint ? h("p", { class: "docs-hint" }, b.hint) : null,
            h("p", { class: `docs-field-text${b.text ? "" : " is-blank"}` }, b.text),
          );
        const area = h("textarea", {
          id,
          rows: Math.min(
            8,
            Math.max(2, b.text.split("\n").length + Math.floor(b.text.length / 80)),
          ),
          maxlength: "2000",
          "data-field": b.id,
          value: b.text,
          on: { input: (e) => onEdit?.(b, e.currentTarget.value) },
        });
        return h(
          "div",
          { class: "docs-field", ...lang(b) },
          h("label", { for: id }, b.label),
          b.hint ? h("small", { class: "docs-hint" }, b.hint) : null,
          area,
        );
      }
      case "pagebreak":
        return h("hr", { class: "docs-pagebreak", "aria-hidden": "true" });
      default:
        return null;
    }
  };
  return h("div", { class: "docs-doc", lang: ast.meta.lang }, ast.blocks.map(node));
}

function save(data, name, type) {
  const a = h("a", { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
}

/** The browser's print view: only a dedicated container prints (docs-studio.css hides everything else). */
function printAst(ast) {
  const root = h("div", { class: "docs-print-root" }, astToDom(ast));
  const done = () => {
    root.remove();
    document.body.classList.remove("docs-printing");
  };
  document.body.append(root);
  document.body.classList.add("docs-printing");
  window.addEventListener("afterprint", done, { once: true });
  window.print();
}

export const newState = () => ({
  who: "student",
  source: "class",
  picked: [],
  family: "meeting",
  template: null,
  selection: {},
  edits: {},
  lang: "en",
  domain: "",
  key: "",
  status: "",
  search: "",
});

const QUICK_PRESETS = [
  { id: "report-student-progress", who: "student", family: "report", label: "Student progress sheet" },
  { id: "report-family-conference", who: "student", family: "report", label: "Bilingual family conference" },
  { id: "meeting-esol-data", who: "student", family: "meeting", label: "ESOL data meeting" },
  { id: "report-el-committee", who: "student", family: "report", label: "EL committee sheet" },
  { id: "report-class-summary", who: "group", family: "report", label: "Class summary" },
  { id: "inst-grouping-roster", who: "group", family: "instructional", label: "Flexible grouping roster" },
];

export function renderDocuments(ws) {
  if (!ws.students.length) return emptyState(ws);
  const ui = (ws.sub.docs ||= newState());
  const root = h("div", { class: "pi-stack docs-studio" });
  let preview = null;
  let statusEl = null;

  const groups = () => Object.entries(ws.state.groups || {});
  const members = () => {
    if (ui.who === "student") return ws.selected ? [ws.selected] : [];
    if (ui.source === "pick") return ui.picked.filter((id) => ws.students.some((s) => s.id === id));
    const g = ui.source.startsWith("saved:") ? ws.state.groups?.[ui.source.slice(6)] : null;
    return g
      ? g.members.filter((id) => ws.students.some((s) => s.id === id))
      : ws.students.map((s) => s.id);
  };
  const groupName = () =>
    (ui.source.startsWith("saved:")
      ? ws.state.groups?.[ui.source.slice(6)]?.name
      : ui.source === "pick"
        ? null
        : "Whole class") || undefined;
  const kind = () => (ui.who === "student" ? "student" : "class");
  const tpl = () => (ui.template ? TEMPLATE_BY_ID[ui.template] : null);

  const current = () => {
    const t = tpl();
    const lang = t.langs.includes(ui.lang) ? ui.lang : t.langs[0];
    const ctx = contextFrom(ws, {
      kind: ui.who,
      studentIds: members(),
      groupName: groupName(),
      lang,
      domain: t.domain ? ui.domain : "",
      origin: location.origin,
    });
    return buildDocument(t, ctx, { selection: ui.selection, edits: ui.edits, lang });
  };
  const setStatus = (msg) => {
    ui.status = msg;
    if (statusEl) statusEl.textContent = msg;
    ws.announce(msg);
  };

  const refreshPreview = () => {
    const t = tpl();
    const next = h("article", { class: "docs-preview", "aria-label": `Preview of ${t.title.en}` });
    try {
      next.append(
        astToDom(current(), {
          editable: true,
          onEdit: (b, value) =>
            value === b.prefill ? delete ui.edits[b.id] : (ui.edits[b.id] = value),
        }),
      );
    } catch (err) {
      next.append(
        h(
          "p",
          { class: "pi-note", role: "alert" },
          `This document could not be built: ${err.message}`,
        ),
      );
    }
    preview?.replaceWith(next);
    preview = next;
    const count = root.querySelector("[data-docs-count]");
    if (count) count.textContent = countText();
  };
  const countText = () => {
    const secs = sectionsOf(tpl());
    const on = secs.filter((s) => ui.selection[s.key] !== false).length;
    return `${on} of ${secs.length} sections included.`;
  };

  const who = () => {
    const radio = (value, label) =>
      h(
        "label",
        { class: "pi-check" },
        h("input", {
          type: "radio",
          name: "docs-who",
          value,
          checked: ui.who === value,
          "data-fk": `who-${value}`,
          on: { change: () => ((ui.who = value), draw()) },
        }),
        label,
      );
    const sel = h("div", { class: "pi-field" });
    if (ui.who === "group") {
      sel.append(
        h("label", { for: "docs-group" }, "Group"),
        h(
          "select",
          {
            id: "docs-group",
            "data-fk": "group-source",
            on: { change: (e) => ((ui.source = e.target.value), draw()) },
          },
          h(
            "option",
            { value: "class", selected: ui.source === "class" },
            `Whole class (${ws.students.length})`,
          ),
          groups().map(([id, g]) =>
            h(
              "option",
              { value: `saved:${id}`, selected: ui.source === `saved:${id}` },
              `${g.name} (${g.members.length})`,
            ),
          ),
          h("option", { value: "pick", selected: ui.source === "pick" }, "Choose students"),
        ),
      );
      if (ui.source === "pick")
        sel.append(
          h(
            "fieldset",
            { class: "pi-fieldset" },
            h("legend", {}, "Students in this group"),
            ws.students.map((s) =>
              h(
                "label",
                { class: "pi-check" },
                h("input", {
                  type: "checkbox",
                  value: s.id,
                  checked: ui.picked.includes(s.id),
                  on: {
                    change: (e) => (
                      (ui.picked = e.target.checked
                        ? [...ui.picked, s.id]
                        : ui.picked.filter((x) => x !== s.id)),
                      draw()
                    ),
                  },
                }),
                s.name,
              ),
            ),
          ),
        );
    }
    return h(
      "section",
      { class: "docs-step", "aria-labelledby": "docs-h-who" },
      h("h3", { id: "docs-h-who" }, "1. Who is it for?"),
      h(
        "fieldset",
        { class: "pi-fieldset" },
        h("legend", {}, "Document for"),
        h(
          "div",
          { class: "pi-row" },
          radio("student", "One student"),
          radio("group", "A group or the whole class"),
        ),
      ),
      ui.who === "student" ? studentPicker(ws, draw) : sel,
      members().length
        ? h(
            "p",
            { class: "docs-note" },
            ui.who === "student"
              ? ""
              : `${members().length} student${members().length === 1 ? "" : "s"} selected.`,
          )
        : h("p", { class: "pi-note", role: "status" }, "Choose at least one student."),
    );
  };

  const purpose = () => {
    const k = kind();
    const q = (ui.search || "").trim().toLowerCase();
    const counts = Object.fromEntries(
      DOC_FAMILIES.map((f) => [f.id, templatesFor(k, f.id).length]),
    );
    if (!counts[ui.family]) ui.family = DOC_FAMILIES.find((f) => counts[f.id])?.id || ui.family;
    const list = q
      ? templatesFor(k).filter((t) =>
          `${t.title.en} ${t.purpose} ${t.audience}`.toLowerCase().includes(q),
        )
      : templatesFor(k, ui.family);
    return h(
      "section",
      { class: "docs-step", "aria-labelledby": "docs-h-purpose" },
      h("h3", { id: "docs-h-purpose" }, "2. What is it for?"),
      h(
        "div",
        { class: "docs-quick-bar no-print", role: "group", "aria-label": "Quick-start templates" },
        h("span", { class: "fine" }, "Most used:"),
        QUICK_PRESETS.map((p) =>
          h(
            "button",
            {
              type: "button",
              class: `pi-ask-chip${ui.template === p.id ? " is-on" : ""}`,
              on: {
                click: () => {
                  ui.who = p.who;
                  ui.family = p.family;
                  ui.template = p.id;
                  ui.search = "";
                  draw();
                },
              },
            },
            p.label,
          ),
        ),
      ),
      h(
        "div",
        { class: "docs-filter-row" },
        h(
          "div",
          { class: "pi-seg", role: "group", "aria-label": "Document family" },
          DOC_FAMILIES.map((f) =>
            h(
              "button",
              {
                type: "button",
                class: `btn small${!q && ui.family === f.id ? " is-on" : ""}`,
                "aria-pressed": String(!q && ui.family === f.id),
                disabled: !counts[f.id],
                "data-fk": `fam-${f.id}`,
                on: { click: () => ((ui.search = ""), (ui.family = f.id), draw()) },
              },
              `${f.label} (${counts[f.id]})`,
            ),
          ),
        ),
        h(
          "label",
          { class: "pi-field docs-search-field", for: "docs-search" },
          h("span", { class: "visually-hidden" }, "Search document templates"),
          h("input", {
            id: "docs-search",
            type: "search",
            placeholder: "Search templates (e.g. family, MTSS, reclassification)…",
            value: ui.search || "",
            "data-fk": "docs-search",
            on: {
              input: (e) => {
                ui.search = e.target.value;
                draw();
                const el = root.querySelector("#docs-search");
                if (el) {
                  el.focus();
                  el.setSelectionRange(el.value.length, el.value.length);
                }
              },
            },
          }),
        ),
      ),
      h(
        "p",
        { class: "docs-note" },
        q
          ? `${list.length} matching template${list.length === 1 ? "" : "s"} for "${ui.search.trim()}".`
          : DOC_FAMILIES.find((f) => f.id === ui.family)?.blurb,
      ),
      h(
        "ul",
        { class: "docs-cards" },
        list.map((t) =>
          h(
            "li",
            {},
            h(
              "button",
              {
                type: "button",
                class: `docs-card${ui.template === t.id ? " is-on" : ""}`,
                "aria-pressed": String(ui.template === t.id),
                "data-fk": `tpl-${t.id}`,
                "data-template": t.id,
                on: { click: () => ((ui.template = t.id), draw()) },
              },
              h("strong", {}, t.title.en),
              h("span", {}, t.purpose),
              h(
                "small",
                {},
                `For: ${t.audience}${t.langs.length > 1 ? " · English and Spanish" : ""}${t.xlsx ? " · Excel" : ""}`,
              ),
            ),
          ),
        ),
      ),
    );
  };

  const review = () => {
    const t = tpl();
    const secs = sectionsOf(t, ui.lang);
    const lang = t.langs.includes(ui.lang) ? ui.lang : t.langs[0];
    const options = [];
    if (t.langs.length > 1)
      options.push(
        h(
          "div",
          { class: "pi-field pi-field-sm" },
          h("label", { for: "docs-lang" }, "Language"),
          h(
            "select",
            {
              id: "docs-lang",
              "data-fk": "lang",
              on: { change: (e) => ((ui.lang = e.target.value), draw()) },
            },
            t.langs.map((l) => h("option", { value: l, selected: l === lang }, LANG_WORDS[l])),
          ),
        ),
      );
    if (t.domain)
      options.push(
        h(
          "div",
          { class: "pi-field pi-field-sm" },
          h("label", { for: "docs-domain" }, "Language domain"),
          h(
            "select",
            {
              id: "docs-domain",
              "data-fk": "domain",
              on: { change: (e) => ((ui.domain = e.target.value), draw()) },
            },
            h("option", { value: "" }, "Lowest reported domains (automatic)"),
            DOMAINS.map((d) => h("option", { value: d, selected: ui.domain === d }, d)),
          ),
        ),
      );
    preview = null;
    const section = h(
      "section",
      { class: "docs-step", "aria-labelledby": "docs-h-review" },
      h("h3", { id: "docs-h-review" }, "3. Review and edit"),
      t.aggregate
        ? h(
            "p",
            { class: "docs-callout is-warn" },
            "Aggregate document: no student names appear and any group under 10 students is suppressed.",
          )
        : null,
      options.length ? h("div", { class: "pi-row" }, options) : null,
      t.langs.includes("es") && lang !== "en"
        ? h("p", { class: "docs-callout is-warn", role: "note" }, ES_REVIEW_NOTE)
        : null,
      h(
        "fieldset",
        { class: "pi-fieldset docs-sections" },
        h("legend", {}, "Sections to include"),
        h(
          "p",
          { class: "docs-note" },
          "Sensitive sections are off until you turn them on. Anything you switch off is left out of every export.",
        ),
        secs.map((s) =>
          h(
            "label",
            { class: "pi-check" },
            h("input", {
              type: "checkbox",
              "data-fk": `sec-${s.key}`,
              checked: ui.selection[s.key] !== false,
              on: { change: (e) => ((ui.selection[s.key] = e.target.checked), refreshPreview()) },
            }),
            s.title,
            s.sensitive ? h("span", { class: "docs-sens" }, " (sensitive, off by default)") : null,
          ),
        ),
        h("p", { class: "docs-note", "data-docs-count": "" }, countText()),
      ),
      h(
        "p",
        { class: "docs-note" },
        "Edit any boxed field below. Your edits are kept while you change sections and are included in every export.",
      ),
    );
    return { section, hold: h("div", { class: "docs-preview-hold" }) };
  };

  const exporter = () => {
    const t = tpl();
    const run = (fmt, fn) => async () => {
      try {
        setStatus(`Preparing the ${FORMAT_WORDS[fmt].toLowerCase()}...`);
        const ast = current();
        const stem = `${ws.mode === "demo" ? "synthetic-" : ""}wida-${t.id}-${new Date().toISOString().slice(0, 10)}`;
        const done = await fn(ast, stem);
        audit("doc-export", { template: t.id, format: fmt });
        setStatus(done || `${FORMAT_WORDS[fmt]} ready. Check your downloads.`);
      } catch (err) {
        setStatus(`The ${FORMAT_WORDS[fmt].toLowerCase()} could not be made: ${err.message}`);
      }
    };
    const btn = (label, fmt, fn, primary) =>
      h(
        "button",
        {
          type: "button",
          class: `btn${primary ? "" : " ghost"}`,
          "data-export": fmt,
          "data-fk": `export-${fmt}`,
          on: { click: run(fmt, fn) },
        },
        label,
      );
    const fallback = h("textarea", {
      class: "docs-copy-fallback",
      rows: 6,
      readonly: true,
      "aria-label": "Summary text to copy",
      hidden: true,
    });
    return h(
      "section",
      { class: "docs-step no-print", "aria-labelledby": "docs-h-export" },
      h("h3", { id: "docs-h-export" }, "4. Export"),
      h(
        "div",
        { class: "pi-row" },
        btn(
          "Word (.docx)",
          "docx",
          async (ast, stem) => save(await exportDocx(ast), `${stem}.docx`, MIME.docx),
          true,
        ),
        btn("PDF (.pdf)", "pdf", async (ast, stem) =>
          save(await exportPdf(ast), `${stem}.pdf`, MIME.pdf),
        ),
        btn(
          "Print or save tagged PDF",
          "print",
          async (ast) => (
            printAst(ast),
            "Print view opened. Choose Save as PDF in the print window and turn off Headers and footers."
          ),
        ),
        t.xlsx
          ? btn("Excel (.xlsx)", "xlsx", (ast, stem) =>
              save(astToXlsx(ast), `${stem}.xlsx`, MIME.xlsx),
            )
          : null,
        btn("Web page (.html)", "html", (ast, stem) =>
          save(astToHtml(ast), `${stem}.html`, MIME.html),
        ),
        btn("Copy summary", "text", async (ast) => {
          const text = astToText(ast);
          try {
            await navigator.clipboard.writeText(text);
            fallback.hidden = true;
            return "Summary copied to the clipboard.";
          } catch {
            fallback.value = text;
            fallback.hidden = false;
            fallback.select();
            return "Copying was blocked. The summary is selected below; press Ctrl+C or Command+C.";
          }
        }),
      ),
      h(
        "p",
        { class: "docs-note" },
        "PDF (.pdf) is built on this device and nothing is sent anywhere. It has selectable text and a set language but no accessibility tags. For a tagged PDF, choose Print and Save as PDF; Chrome and Edge usually add tags, so run your PDF reader's accessibility check before you share it. The Word file keeps real headings and table headers.",
      ),
      (statusEl = h(
        "p",
        { class: "docs-status", role: "status", "aria-live": "polite" },
        ui.status,
      )),
      fallback,
    );
  };

  function draw() {
    const focus = document.activeElement?.getAttribute?.("data-fk");
    const t = tpl();
    const key = `${ui.template}|${ui.who}|${members().join(",")}`;
    if (key !== ui.key)
      Object.assign(ui, { key, selection: t ? defaultSelection(t) : {}, edits: {}, status: "" });
    if (t && !t.langs.includes(ui.lang)) ui.lang = t.langs[0];
    clear(root);
    root.append(who());
    if (members().length) root.append(purpose());
    if (t && members().length && (t.subject === "student") === (ui.who === "student")) {
      const { section, hold } = review();
      root.append(section, hold, exporter());
      preview = hold;
      refreshPreview();
    }
    if (focus) root.querySelector(`[data-fk="${focus}"]`)?.focus();
  }

  draw();
  return h(
    "div",
    { class: "pi-stack" },
    h(
      "div",
      { class: "pi-sechead" },
      h(
        "div",
        { class: "pi-sechead-text" },
        h("h2", {}, "Document Studio"),
        h(
          "p",
          { class: "pi-sechead-lead" },
          "Choose who it is for and what it is for. Review the prefilled content, edit it, then export. Nothing leaves this device.",
        ),
      ),
    ),
    root,
  );
}
