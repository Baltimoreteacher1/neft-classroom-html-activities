// The first screen: bring a file, a curriculum row or an activity, and get a playable lesson. A file with nothing to
// check goes straight to a lesson; a file with what looks like student information stops until those lines are out.
import { value } from "../curriculum/facts.js";
import { searchCatalog } from "../curriculum/match.js";
import { ACCEPT, readSource, readText, scanIdentifiers, SOURCE_ERRORS, SOURCE_WARNINGS } from "../curriculum/read-source.js";
import { contentLang, L } from "../ui.js";
import { loadCatalog, ws } from "../ws.js";
import { buildLesson, partsOf } from "./build.js";
import { el, nextId } from "./dom.js";
import { lessonFromRow } from "./from.js";
import { approved } from "./edit.js";
import { remixScene } from "./remix.js";
import { cleanLesson, mark } from "./schema.js";
import { ask, button, check, field, lines, select, T } from "./ui-kit.js";

const gradeName = (g) => (g === 0 ? "K" : String(g));
const gradeText = (g) => (!g ? "" : g[0] === g[1] ? gradeName(g[0]) : `${gradeName(g[0])}–${gradeName(g[1])}`);

/** After reading a file: which parts to use, what could not be read, and anything that looks like student information. */
function sourceStep(source, opened) {
  const n = source.parts.length;
  const hits = scanIdentifiers(source);
  const range = [1, n];
  const given = {};
  const box = el("div", { class: "lsn-source-step", tabindex: "-1" }, el("h3", { text: T("readDone", { name: source.name, n }) }));
  for (const w of source.warnings || []) {
    const msg = SOURCE_WARNINGS[w.code || w];
    if (msg) box.append(el("p", { class: "note", text: L(msg) }));
  }
  let clear = !hits.length;
  if (hits.length)
    box.append(el("div", { class: "note amber", role: "alert" }, el("p", { text: T("privacyFound") }), el("ul", {}, hits.slice(0, 8).map((h) => el("li", { text: `${L(source.parts.find((p) => p.n === h.part)?.label)}: ${h.text}` }))), check(T("privacyDrop"), false, (on) => { clear = on; go.disabled = !on; })));
  if (n > 1) {
    const opts = source.parts.map((p) => [String(p.n), `${L(p.label)}${p.title ? `: ${p.title.slice(0, 50)}` : ""}`]);
    box.append(el("div", { class: "lsn-range" }, select(T("useFrom"), opts, "1", (v) => { range[0] = Number(v); }), select(T("useTo"), opts, String(n), (v) => { range[1] = Number(v); })));
  }
  for (const p of source.parts.filter((x) => x.skipped?.length).slice(0, 6))
    box.append(field(T("skipped", { where: L(p.label), what: p.skipped.map((s) => T(`skip.${s.kind}`)).join(", ") }), "", (v) => { given[p.n] = v; }, { help: T("skippedHelp"), max: 400 }));
  const go = button(T("build"), () => {
    if (range[0] > range[1]) range.reverse();
    const bad = hits.map((h) => h.text.toLowerCase()).filter(Boolean);
    const safe = (t) => !bad.some((b) => String(t).toLowerCase().includes(b));
    const parts = partsOf(source, range).map((p) => ({ ...p, title: safe(p.title) ? p.title : "", lines: p.lines.filter(safe), notes: p.notes.filter(safe), tables: p.tables.map((t) => t.filter((r) => safe(r.join(" ")))), given: given[p.n] || "" }));
    opened(buildLesson({ parts, source: { id: source.id, name: safe(source.name) ? source.name : "", kind: source.kind }, title: parts.find((p) => p.title)?.title || T("untitled") }));
  }, "btn btn-primary", { disabled: !clear });
  box.append(el("div", { class: "btn-row" }, go));
  return box;
}

function fileCard(opened) {
  const id = nextId("file");
  const out = el("div", { "aria-live": "polite" });
  let stop;
  const show = (source) => {
    const step = sourceStep(source, opened);
    out.replaceChildren(step);
    step.focus();
  };
  async function take(file) {
    stop?.abort();
    stop = new AbortController();
    const mine = stop;
    const bar = el("progress", { max: 1, "aria-label": T("reading") });
    out.replaceChildren(el("p", { text: T("reading") }), bar, button(T("cancel"), () => { mine.abort(); out.replaceChildren(); }));
    try {
      const source = await readSource(file, { signal: mine.signal, onProgress: ({ done, total }) => { if (total) bar.value = done / total; } });
      if (!mine.signal.aborted) show(source);
    } catch (e) {
      if (mine.signal.aborted) return;
      const msg = SOURCE_ERRORS[e.code];
      out.replaceChildren(el("p", { class: "note amber", role: "alert", text: msg ? L(msg) : T("readFail") }));
    }
  }
  const input = el("input", { type: "file", id, accept: ACCEPT, "aria-describedby": `${id}-h`, on: { change: () => input.files[0] && take(input.files[0]) } });
  const drop = el("div", { class: "lsn-drop", on: {
    dragover: (e) => { e.preventDefault(); drop.dataset.over = ""; },
    dragleave: () => { delete drop.dataset.over; },
    drop: (e) => { e.preventDefault(); delete drop.dataset.over; if (e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); },
  } }, el("label", { for: id, class: "lsn-droplabel", text: T("pick") }), input);
  const paste = el("textarea", { id: `${id}-p`, rows: 5, maxlength: 20000 });
  return el("section", { class: "lsn-way", "aria-labelledby": `${id}-t` },
    el("h2", { id: `${id}-t`, text: T("upload") }), el("p", { id: `${id}-h`, text: T("uploadHelp") }), drop,
    el("div", { class: "btn-row" }, button(T("sampleDeck"), async () => {
      try {
        const r = await fetch("/lp/assets/strategies/lesson/sample-slides.pptx");
        if (!r.ok) throw new Error(String(r.status));
        take(new File([await r.blob()], "sample-slides.pptx"));
      } catch { out.replaceChildren(el("p", { class: "note amber", role: "alert", text: T("readFail") })); }
    })),
    el("details", {}, el("summary", { text: T("paste") }), el("div", { class: "field" }, el("label", { for: `${id}-p`, text: T("pasteLabel") }), paste), button(T("usePaste"), () => {
      if (!paste.value.trim()) return paste.focus();
      try { show(readText(paste.value, { name: lines(paste.value)[0].slice(0, 60) })); } catch (e) { out.replaceChildren(el("p", { class: "note amber", role: "alert", text: L(SOURCE_ERRORS[e.code]) || T("readFail") })); }
    })), out);
}

function mapCard(opened, samples) {
  const id = nextId("map");
  const maps = ws.state.curricula;
  const body = [];
  if (!maps.length) {
    const starter = samples.find((s) => s.href) || samples[0];
    body.push(el("p", { text: T("noMap") }), el("div", { class: "btn-row" }, el("a", { class: "btn btn-primary", href: "/strategies/curriculum/", text: T("addMap") })));
    if (starter) body.push(el("div", { class: "lsn-starter" }, el("p", { class: "muted", text: T("mapStarter") }), el("a", { class: "btn ghost", href: `#new=sample:${starter.id}`, text: T("mapStarterGo") })));
  }
  else {
    let pick = "";
    const rows = maps.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => [`${c.id}.${l.id}`, `${value(l, "title") || T("untitled")}${u.title ? ` (${u.title.v || u.title})` : ""}`])));
    body.push(select(T("mapPick"), [["", T("choose")], ...rows], "", (v) => { pick = v; go.disabled = !v; }));
    const go = button(T("buildRow"), () => {
      const c = maps.find((x) => pick.startsWith(`${x.id}.`));
      const l = c?.units.flatMap((u) => u.lessons).find((x) => `${c.id}.${x.id}` === pick);
      if (l) opened(lessonFromRow(c, l));
    }, "btn", { disabled: true });
    body.push(el("div", { class: "btn-row" }, go, el("a", { class: "btn ghost", href: "/strategies/curriculum/", text: T("openMap") })));
  }
  return el("section", { class: "lsn-way", "aria-labelledby": id }, el("h2", { id, text: T("map") }), el("p", { text: T("mapHelp") }), body);
}

function siteCard() {
  const id = nextId("site");
  const list = el("ul", { class: "lsn-plain lsn-hits" });
  const status = el("p", { class: "muted", role: "status" });
  const q = el("input", { type: "search", id: `${id}-q`, autocomplete: "off" });
  let grade = null;
  let timer;
  const run = async () => {
    const text = q.value.trim();
    if (text.length < 2) { list.replaceChildren(); status.textContent = ""; return; }
    try {
      const rows = searchCatalog(await loadCatalog(), text, { grade, limit: 8 });
      if (q.value.trim() !== text) return;
      status.textContent = rows.length ? T("found", { n: rows.length }) : T(grade == null ? "noneFound" : "noneGrade");
      list.replaceChildren(...rows.map((r) => el("li", {}, el("span", { lang: "en", class: "lsn-hit-name", text: r.t }), el("span", { class: "muted", text: [`${T("grade")} ${gradeText(r.g)}`, ...(r.dom || []).map((d) => T(`dom.${d}`)), r.min ? T("min", { n: r.min }) : ""].filter(Boolean).join(", ") }), el("span", { class: "btn-row" }, el("a", { class: "btn ghost", href: r.u, text: T("open"), "aria-label": `${T("open")}: ${r.t}` }), el("a", { class: "btn", href: `#new=activity:${r.id}`, text: T("buildAround"), "aria-label": `${T("buildAround")}: ${r.t}` })))));
    } catch { status.textContent = T("readFail"); }
  };
  q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 200); });
  return el("section", { class: "lsn-way", "aria-labelledby": id }, el("h2", { id, text: T("site") }), el("p", { text: T("siteHelp") }),
    el("div", { class: "lsn-range" }, el("div", { class: "field lsn-field" }, el("label", { for: `${id}-q`, text: T("topic") }), q), select(T("grade"), [["", T("anyGrade")], ...Array.from({ length: 9 }, (_, g) => [String(g), gradeName(g)])], "", (v) => { grade = v === "" ? null : Number(v); run(); })),
    status, list, el("p", {}, el("a", { href: "/strategies/find/", text: T("flow") })));
}

function recent(redraw, samples) {
  const mine = ws.state.lessons.filter((l) => l.scenes).toSorted((a, b) => String(b.updated).localeCompare(String(a.updated)));
  const host = el("div");
  const sample = el("section", { "aria-labelledby": "lsn-samples" }, el("h2", { id: "lsn-samples", text: T("samples") }), el("p", { text: T("samplesHelp") }), el("ul", { class: "lsn-plain lsn-list" }, samples.map((s) => el("li", {}, el("span", {}, el("strong", { lang: "en", text: s.title }), el("span", { class: "muted", text: ` ${T("grade")} ${gradeName(s.grade)}` }), s.href ? null : el("small", { class: "lsn-draft-note", text: T("draftNote") })), el("span", { class: "btn-row" }, s.href ? el("a", { class: "btn btn-primary", href: s.href, text: T("play"), "aria-label": `${T("play")}: ${s.title}` }) : el("span", { class: "lsn-flag", text: T("draft"), title: T("draftNote") }), el("a", { class: "btn ghost", href: `#new=sample:${s.id}`, text: T("makeCopy"), "aria-label": `${T("makeCopy")}: ${s.title}` }))))));
  if (!mine.length) return [sample];
  host.append(el("ul", { class: "lsn-plain lsn-list" }, mine.slice(0, 12).map((l) => el("li", {}, el("span", {}, el("strong", { lang: "en", text: l.title.en }), el("span", { class: "muted", text: ` ${approved(l) ? T("ready") : T("draft")}` })), el("span", { class: "btn-row" }, el("a", { class: "btn", href: `#edit=${l.id}`, text: T("openIt"), "aria-label": `${T("openIt")}: ${l.title.en}` }), button(T("remove"), () => ask(host, T("removeAsk", { name: l.title.en }), T("remove"), () => { ws.update((s) => { s.lessons = s.lessons.filter((x) => x.id !== l.id); }); redraw(); }), "btn ghost", { "aria-label": `${T("remove")}: ${l.title.en}` }))))));
  return [el("section", { "aria-labelledby": "lsn-recent" }, el("h2", { id: "lsn-recent", text: T("recent") }), el("p", { class: "muted", text: T("recentHelp") }), host, el("div", { class: "btn-row" }, button(T("clearAll"), () => ask(host, T("clearAsk"), T("clearAll"), () => { ws.update((s) => { s.lessons = []; }); redraw(); })))), sample];
}

/** A copy the teacher downloaded, possibly on another computer. It is cleaned like any other untrusted file. */
function openCopy(opened) {
  const id = nextId("copy");
  const out = el("div", { role: "status" });
  const input = el("input", { type: "file", id, accept: ".json,application/json", on: { change: async () => {
    const f = input.files[0];
    if (!f) return;
    try {
      if (f.size > 600000) throw new Error("size");
      const j = JSON.parse(await f.text());
      const lesson = j?.format === "thelanguagepage-lesson" && j.version === 1 ? cleanLesson(j.lesson) : null;
      if (!lesson?.scenes.length) throw new Error("shape");
      // Approvals belong to the person who checked, so a copy opens as a draft.
      opened({ ...lesson, id: `l-${mark(lesson.id, Date.now())}`, teacher: { ...lesson.teacher, approvals: {}, approvedRev: 0 } });
    } catch { out.replaceChildren(el("p", { class: "note amber", text: T("badCopy") })); }
  } } });
  return el("details", {}, el("summary", { text: T("openCopy") }), el("div", { class: "field" }, el("label", { for: id, text: T("pick") }), input), out);
}

/** Start from nothing: one remix scene and nothing else. A teacher with a source adds the scene from the editor instead. */
function remixCard(opened) {
  return el("section", { class: "lsn-way", "aria-labelledby": "lsn-remix" }, el("h2", { id: "lsn-remix", text: T("rmx.title") }), el("p", { text: T("rmx.startHelp") }),
    el("div", { class: "btn-row" }, button(T("rmx.start"), () => opened(cleanLesson({ id: `l-${mark("remix", Date.now())}`, title: { en: T("rmx.lessonTitle") }, mode: "linear", scenes: [remixScene()], updated: new Date().toISOString() })), "btn btn-primary")));
}

export function startView({ opened, redraw, samples }) {
  const [mine, ...rest] = recent(redraw, samples);
  return el("div", { class: "lsn-start", "data-lang": contentLang() }, ws.state.lessons.length ? mine : null, el("div", { class: "lsn-ways" }, fileCard(opened), mapCard(opened, samples), siteCard(), remixCard(opened)), ws.state.lessons.length ? rest : mine, openCopy(opened));
}
