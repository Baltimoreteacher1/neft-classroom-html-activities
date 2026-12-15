// Step 1 (saved maps, and how to start) and the check of what was read: personal information first, then the content.
import { WORKSPACE_VERSION, EXPORT_FORMAT, emptyWorkspace } from "../workspace-store.js";
import { toCsv } from "../engine.js";
import { coverage, lessonsOf } from "../curriculum/build-map.js";
import { cleanLink, extractUnits, makeCurriculum, redact, sourceRecord } from "../curriculum/extract.js";
import { FIELDS, fact, value } from "../curriculum/facts.js";
import { hashText } from "../curriculum/limits.js";
import { ACCEPT, readSource, readText, SOURCE_ERRORS, SOURCE_WARNINGS, scanIdentifiers } from "../curriculum/read-source.js";
import { diffCurriculum } from "../curriculum/reimport.js";
import { contentLang, saveFile } from "../ui.js";
import { fileSlug } from "./pln-common.js";
import { button, c, curriculum, draw, esc, go, gradeOptions, h, heading, S, SUBJECTS, saveState, say, select, subjectName, ws } from "./cur-ui.js";

const now = () => new Date().toISOString();
const errorText = (code) => (SOURCE_ERRORS[code] || SOURCE_ERRORS.corrupt)[contentLang()];

/* ---------- saved maps ---------- */

function savedMap(cur) {
  const cov = coverage(cur, ws.state.drafts);
  const sum = (k) => cov.reduce((n, u) => n + u[k], 0);
  const name = cur.title || c("untitled");
  const link = cur.sources.find((s) => s.link)?.link;
  return `<li class="ss-card cur-saved"><h3>${esc(name)}</h3>
<p class="muted">${h("saved.counts", { units: cur.units.length, lessons: sum("lessons"), mapped: sum("mapped"), gaps: sum("gaps") })}</p>
${link ? `<p><a href="${esc(link)}" rel="noopener noreferrer" target="_blank">${h("link.open")}</a></p>` : ""}
<div class="btn-row"><a class="btn" href="#map=${esc(cur.id)}">${h("saved.map")}</a><a class="btn ghost" href="#review=${esc(cur.id)}">${h("saved.review")}</a><a class="btn ghost" href="#update=${esc(cur.id)}">${h("saved.update")}</a></div>
<details><summary>${h("saved.more")}</summary><div class="btn-row">${button("export-json", c("export.json"), { id: cur.id })}${button("export-csv", c("export.csv"), { id: cur.id })}${
    S.confirm === cur.id
      ? `${button("delete", c("delete.sure", { name }), { id: cur.id, cls: "btn secondary" })}${button("keep", c("cancel"), { id: cur.id })}`
      : button("ask-delete", c("delete"), { id: cur.id })
  }</div></details></li>`;
}

const filePanel = () => `<section class="panel"><h3>${h("file.h")}</h3><div class="field"><label for="cur-file">${h("file.label")}</label><span class="hint" id="cur-file-hint">${h("file.hint")}</span><input type="file" id="cur-file" accept="${ACCEPT}" aria-describedby="cur-file-hint"></div>
<p>${button("template", c("file.template"))}</p></section>`;
const pastePanel = () => `<section class="panel"><h3>${h("paste.h")}</h3><div class="field"><label for="cur-paste">${h("paste.label")}</label><span class="hint">${h("paste.hint")}</span><textarea id="cur-paste" rows="6"></textarea></div>
<label class="check"><input type="checkbox" id="cur-keep"><span>${h("paste.keep")}</span></label><p>${button("read-text", c("paste.go"), { cls: "btn" })}</p></section>`;
const linkPanel = () => `<section class="panel"><h3>${h("link.h")}</h3><div class="field"><label for="cur-link">${h("link.label")}</label><span class="hint" id="cur-link-hint">${h("link.hint")}</span><input type="url" id="cur-link" inputmode="url" autocomplete="off" aria-describedby="cur-link-hint cur-link-err"><p class="ss-err" id="cur-link-err" hidden></p></div>
<div class="btn-row">${button("save-link", c("link.save"), { cls: "btn" })}${S.canFetch ? button("read-link", c("link.read")) : ""}</div></section>`;
const blankPanel = () => `<section class="panel"><h3>${h("blank.h")}</h3><div class="field"><label for="cur-blank">${h("blank.label")}</label><input type="text" id="cur-blank" maxlength="120"></div>
${select("cur-blank-grade", c("f.grade"), gradeOptions(), "")}${select("cur-blank-subject", c("f.subject"), [["", c("choose")], ...SUBJECTS.map((s) => [s, subjectName(s)])], "")}<p>${button("blank", c("blank.go"), { cls: "btn" })}</p></section>`;

export const home = {
  lost: "#cur-h",
  html() {
    const list = ws.state.curricula;
    const saved = list.length
      ? `<section><h2>${h("saved.h")}</h2><ul class="cur-list">${list.map(savedMap).join("")}</ul><p>${
          S.confirm === "all"
            ? `${h("deleteAll.sure", { n: list.length, d: ws.state.drafts.length })} ${button("delete-all", c("deleteAll.yes"), { cls: "btn secondary" })} ${button("keep", c("cancel"), { id: "all" })}`
            : button("ask-delete", c("deleteAll"), { id: "all" })
        }</p></section>`
      : "";
    return `${saved}<section>${heading("start.h")}<p>${h("start.privacy")}</p><div class="cur-ways">${filePanel()}${pastePanel()}${linkPanel()}${blankPanel()}</div></section>`;
  },
};
export const update = (id) => ({
  id,
  lost: "#cur-h",
  html: () =>
    `<p><a href="#">${h("back.maps")}</a></p>${heading("update.h", { name: curriculum(id)?.title || c("untitled") })}<p>${h("update.p")}</p><div class="cur-ways">${filePanel()}${pastePanel()}</div>`,
});

/* ---------- reading ---------- */

function begin(source, extra = {}) {
  S.flow = { source, resolved: new Set(), columns: {}, updating: S.view.id || "", ...extra };
  S.message = null;
  go("#check");
}
async function read(job) {
  S.job?.abort();
  const stop = new AbortController();
  S.job = stop;
  S.message = null;
  S.root.setAttribute("aria-busy", "true");
  say(c("reading"));
  try {
    const source = await job(stop.signal);
    if (S.job === stop) begin(source);
  } catch (err) {
    if (err?.name === "AbortError" || S.job !== stop) return;
    S.message = { kind: "error", text: err?.code ? errorText(err.code) : err?.text || errorText("corrupt") };
    draw("#cur-message");
  } finally {
    S.root.removeAttribute("aria-busy");
    if (S.job === stop) S.job = null;
  }
}

async function readLink(url, signal) {
  const res = await fetch("/api/workspace/source", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    signal,
  });
  const body = await res.json().catch(() => null);
  if (!body?.ok) throw { text: c("link.unread") };
  return readText(body.text, { name: new URL(url).hostname });
}

function newMap({ title, grade = "", subject = "", link = "" }) {
  const at = now();
  const id = `cur-${hashText(`${title}|${at}|${Math.random()}`)}`;
  const sources = link ? [{ id: `s-${hashText(link)}`, name: title, kind: "link", imported: at, link }] : [];
  saveState((s) => {
    s.curricula.push({ id, title, grade, subject, sources, units: [], updated: at });
  });
  return id;
}

/** The address field's value when it is a web address; otherwise the error is shown on the field. */
function linkValue() {
  const input = S.root.querySelector("#cur-link");
  const url = cleanLink(input.value);
  const err = S.root.querySelector("#cur-link-err");
  err.hidden = Boolean(url);
  err.textContent = url ? "" : c("link.bad");
  input.toggleAttribute("aria-invalid", !url);
  if (!url) input.focus();
  return url;
}

const TEMPLATE = [["Grade", "Subject", "Unit", "Lesson", "Dates", "Objective", "Language objective", "Standards", "Vocabulary"]];
function exportCsv(cur) {
  const head = ["Unit", ...FIELDS.map((f) => c(`f.${f}`)), c("m.lang"), c("m.activity")];
  const rows = lessonsOf(cur).map(({ unit, lesson }) => [
    unit.title,
    ...FIELDS.map((f) => value(lesson, f)),
    lesson.map?.lang || "",
    lesson.map?.match?.id || "",
  ]);
  saveFile(`${fileSlug(cur.title)}.csv`, toCsv(head, rows), "text/csv;charset=utf-8");
}

export const startActions = {
  template: () => saveFile("curriculum-template.csv", toCsv(TEMPLATE[0], []), "text/csv;charset=utf-8"),
  "read-text": () => {
    const text = S.root.querySelector("#cur-paste").value;
    const keep = S.root.querySelector("#cur-keep").checked;
    try {
      begin(readText(text, { name: c("paste.name") }), { keepText: keep });
    } catch (err) {
      S.root.querySelector("#cur-paste").focus();
      say(errorText(err.code));
      S.message = { kind: "error", text: errorText(err.code) };
      const typed = text;
      draw("#cur-message");
      S.root.querySelector("#cur-paste").value = typed;
    }
  },
  "save-link": () => {
    const link = linkValue();
    if (!link) return;
    const id = newMap({ title: new URL(link).hostname, link });
    S.message ||= { kind: "info", text: c("link.saved") };
    go(`#update=${id}`);
  },
  "read-link": () => {
    const link = linkValue();
    if (link)
      read(async (signal) => {
        const source = await readLink(link, signal);
        return { ...source, link };
      });
  },
  blank: () => {
    const get = (id) => S.root.querySelector(id).value;
    go(`#review=${newMap({ title: get("#cur-blank").trim() || c("untitled"), grade: get("#cur-blank-grade"), subject: get("#cur-blank-subject") })}`);
  },
  "ask-delete": (id) => {
    S.confirm = id;
    draw(id === "all" ? '[data-act="delete-all"]' : `[data-act="delete"][data-id="${id}"]`);
  },
  keep: (id) => {
    S.confirm = "";
    draw(`[data-act="ask-delete"][data-id="${id}"]`);
  },
  delete: (id) => {
    S.confirm = "";
    saveState((s) => {
      s.curricula = s.curricula.filter((x) => x.id !== id);
      s.drafts = s.drafts.filter((x) => x.curriculumId !== id);
    });
    say(c("deleted"));
    draw("#cur-h");
  },
  "delete-all": () => {
    S.confirm = "";
    saveState((s) => {
      s.curricula = [];
      s.drafts = s.drafts.filter((x) => !x.curriculumId);
    });
    S.flow = null;
    say(c("deleted"));
    draw("#cur-h");
  },
  "export-json": (id) => {
    const cur = curriculum(id);
    // The workspace's own file format, so the same file can be brought back on another device.
    const file = {
      format: EXPORT_FORMAT,
      version: WORKSPACE_VERSION,
      exported: now(),
      workspace: { ...emptyWorkspace(), curricula: [cur], drafts: ws.state.drafts.filter((d) => d.curriculumId === id) },
    };
    saveFile(`${fileSlug(cur.title)}.json`, JSON.stringify(file, null, 1), "application/json");
  },
  "export-csv": (id) => exportCsv(curriculum(id)),
};
export function startChange(el) {
  if (el.id === "cur-file" && el.files?.[0]) {
    const file = el.files[0];
    read((signal) =>
      readSource(file, {
        signal,
        onProgress: ({ done, total }) => say(c("reading.n", { n: done + 1, total })),
      }),
    );
  }
}

/* ---------- checking what was read ---------- */

const keyOf = (f) => `${f.kind}|${f.text}`;
/** Findings still waiting for a decision, one per text. */
function waiting() {
  const seen = new Map();
  for (const f of scanIdentifiers(S.flow.source)) {
    const k = keyOf(f);
    if (S.flow.resolved.has(k)) continue;
    if (!seen.has(k)) seen.set(k, { ...f, key: k, parts: new Set() });
    seen.get(k).parts.add(f.part);
  }
  return [...seen.values()];
}

function privacyHtml(found) {
  const label = (n) => S.flow.source.parts.find((p) => p.n === n)?.label[contentLang()] || n;
  return `<section class="panel" id="cur-privacy" tabindex="-1"><h3>${h("privacy.h")}</h3><p>${h("privacy.p")}</p>${
    found.length
      ? `<p><strong>${h("privacy.n", { n: found.length })}</strong></p><ul class="cur-list">${found
          .map(
            (f) =>
              `<li class="cur-finding"><p><strong>${h(`id.${f.kind}`)}:</strong> <q>${esc(f.text)}</q> <span class="muted">${esc([...f.parts].map(label).join(", "))}</span></p><div class="btn-row">${button("redact", c("privacy.remove"), { id: f.key, cls: "btn", name: c("privacy.removeName", { text: f.text }) })}${button("not-personal", c("privacy.ok"), { id: f.key, name: c("privacy.okName", { text: f.text }) })}</div></li>`,
          )
          .join("")}</ul>${found.length > 1 ? button("redact-all", c("privacy.removeAll"), { cls: "btn secondary" }) : ""}`
      : `<p>${h("privacy.none")}</p>`
  }</section>`;
}

/** A saved map that this file looks like a newer version of: at least half of the lessons are already there. */
function earlier(next) {
  const total = lessonsOf(next).length;
  if (!total) return null;
  return ws.state.curricula.find((cur) => {
    const { counts } = diffCurriculum(cur, next);
    return cur.units.length && (counts.same + counts.changed) * 2 >= total;
  });
}

const COLUMN_CHOICES = ["", "unit", "title", "grade", "subject", "course", "dates", "objective", "language", "standards", "vocabulary"];
function columnsHtml(tables) {
  return tables
    .slice(0, 6)
    .map(
      (tb) => `<details class="panel"${tb.known ? "" : " open"}><summary>${h(tb.known ? "col.known" : "col.ask", { name: tb.name || c("col.table") })}</summary><div class="cur-fields">${tb.header
        .slice(0, 24)
        .map((head, i) =>
          select(
            `cur-col-${tb.key.replace(".", "-")}-${i}`,
            c("col.label", { n: i + 1, text: (head || "").slice(0, 60) }),
            COLUMN_CHOICES.map((f) => [f, f ? c(`f.${f}`) : c("col.skip")]),
            tb.fields[i] || "",
            `data-col="${i}" data-table="${esc(tb.key)}"`,
          ),
        )
        .join("")}</div></details>`,
    )
    .join("");
}

export const check = {
  lost: "#cur-privacy",
  html() {
    const { source, updating } = S.flow;
    const found = waiting();
    const got = extractUnits(source, { columns: S.flow.columns });
    S.flow.got = got;
    const lessons = got.units.reduce((n, u) => n + u.lessons.length, 0);
    const lang = contentLang();
    const same = updating ? null : earlier({ units: got.units });
    const next = found.length
      ? `<p id="cur-blocked"><strong>${h("check.blocked")}</strong></p>`
      : !lessons
        ? `<p class="note amber">${h("check.none")}</p>${button("empty-map", c("check.blank"), { cls: "btn" })}`
        : updating
          ? button("to-diff", c("check.compare"), { cls: "btn" })
          : same
            ? `<p class="note">${h("check.seen", { name: same.title })}</p><div class="btn-row">${button("to-diff", c("check.update"), { id: same.id, cls: "btn" })}${button("save-new", c("check.new"))}</div>`
            : button("save-new", c("check.save"), { cls: "btn" });
    return `<p><a href="#">${h("back.maps")}</a></p>${heading("check.h")}
<p>${h("check.read", { name: source.name || c("untitled"), parts: source.counts.parts, units: got.units.length, lessons })}</p>
${source.warnings.length ? `<ul>${source.warnings.map((w) => `<li>${esc(SOURCE_WARNINGS[w]?.[lang] || w)}</li>`).join("")}</ul>` : ""}
${privacyHtml(found)}${columnsHtml(got.tables)}
<details class="panel"><summary>${h("check.text")}</summary><div class="cur-read" tabindex="0" role="region" aria-label="${h("check.text")}">${source.parts
      .slice(0, 60)
      .map(
        (p) =>
          `<h4>${esc(p.label[lang])}${p.title ? `: ${esc(p.title)}` : ""}</h4>${p.text.map((x) => `<p>${esc(x)}</p>`).join("")}${p.tables
            .map((rows) => `<table>${rows.slice(0, 60).map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</table>`)
            .join("")}`,
      )
      .join("")}</div></details>
<div class="cur-next">${next}</div>`;
  },
};

const record = () => {
  const { source, keepText, link } = S.flow;
  const kept = keepText && source.kind === "text" ? source.parts.map((p) => [p.title, ...p.text, ...p.tables.flat().map((r) => r.join("\t"))].filter(Boolean).join("\n")).join("\n\n") : "";
  return { now: now(), link: source.link || link || "", keepText: kept };
};
function finding(key, remove) {
  const f = waiting().find((x) => x.key === key);
  if (!f) return;
  if (remove) S.flow.source = redact(S.flow.source, f.text);
  // Removing a short text could leave it inside a longer one; a decision is only needed once either way.
  S.flow.resolved.add(key);
}
export const checkActions = {
  redact: (key) => {
    finding(key, true);
    say(c("privacy.left", { n: waiting().length }));
    draw("#cur-privacy");
  },
  "not-personal": (key) => {
    finding(key, false);
    say(c("privacy.left", { n: waiting().length }));
    draw("#cur-privacy");
  },
  "redact-all": () => {
    for (const f of waiting().sort((a, b) => b.text.length - a.text.length)) finding(f.key, true);
    say(c("privacy.left", { n: waiting().length }));
    draw("#cur-privacy");
  },
  "save-new": () => {
    if (waiting().length) return;
    const cur = makeCurriculum(S.flow.got, S.flow.source, record());
    if (saveState((s) => void s.curricula.push(cur))) S.flow = null;
    go(`#review=${cur.id}`);
  },
  "empty-map": () => {
    if (waiting().length) return;
    go(`#review=${S.flow.updating || newMap({ title: S.flow.got.title || c("untitled") })}`);
  },
  "to-diff": (id) => {
    if (waiting().length) return;
    const { got, source } = S.flow;
    S.flow.updating ||= id;
    const r = record();
    S.flow.incoming = makeCurriculum(got, source, r);
    S.flow.record = sourceRecord(source, r);
    go(`#compare=${S.flow.updating}`);
  },
};
export function checkChange(el) {
  if (el.dataset.col === undefined) return;
  const tb = S.flow.got.tables.find((x) => x.key === el.dataset.table);
  const fields = [...tb.fields];
  if (el.value) fields.forEach((f, i) => f === el.value && (fields[i] = "")); // one column per kind
  fields[Number(el.dataset.col)] = el.value;
  S.flow.columns[el.dataset.table] = fields;
  draw();
}

/** A lesson a teacher adds by hand, with the map's own grade and subject. */
export const newLesson = (cur) => {
  const facts = Object.fromEntries(FIELDS.map((f) => [f, fact("")]));
  facts.title = { ...fact(c("lesson.new")), by: "teacher" };
  facts.grade = { ...fact(cur.grade), by: "teacher" };
  facts.subject = { ...fact(cur.subject), by: "teacher" };
  facts.objective.flags = ["missing"];
  for (const f of ["grade", "subject"]) if (!facts[f].v) facts[f].flags = ["missing"];
  return { id: `l-${hashText(`${Date.now()}|${Math.random()}`)}`, facts, approved: false, map: null };
};
