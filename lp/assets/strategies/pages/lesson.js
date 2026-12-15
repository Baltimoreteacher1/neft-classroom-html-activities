// The lesson workspace: /strategies/lesson/. The address says where a teacher is, so Back always returns there:
//   (none) start, #new=map:|activity:|pack:|sample:<ref>[&like=<lesson>], #edit=<id>[&view=preview|teach|share], #like=<id>
// Lessons stay in this browser's workspace store.
import { $, readJson } from "../../lib.js";
import { applyPattern, changes, patternOf, staleScenes } from "../lesson/build.js";
import { el } from "../lesson/dom.js";
import { approved, change } from "../lesson/edit.js";
import { boardView } from "../lesson/editor-board.js";
import { shareView } from "../lesson/editor-share.js";
import { startView } from "../lesson/editor-start.js";
import { lessonFromActivity, lessonFromPack, lessonFromRow, partsFromRow } from "../lesson/from.js";
import { play } from "../lesson/player.js";
import { cleanLesson, compile, mark, problems } from "../lesson/schema.js";
import { button, T } from "../lesson/ui-kit.js";
import { contentLang, fail, mount, today } from "../ui.js";
import { addLessonToWeek } from "../week-model.js";
import { loadCatalog, ws } from "../ws.js";


const root = mount("lesson");
const samples = readJson("lesson-samples") || [];
const VIEWS = ["edit", "preview", "teach", "share"];
let stop = null; // ends the current view: observers, a running player
let undo = [];
let selected = "";
let message = "";
let saved = true;

const params = () => new URLSearchParams(location.hash.slice(1).replace(/^new=([^&]*)/, (_, v) => `new=${encodeURIComponent(decodeURIComponent(v))}`));
const find = (id) => cleanLesson(ws.state.lessons.find((l) => l.id === id));
const go = (hash, replace) => {
  if (replace) {
    history.replaceState(null, "", hash || location.pathname);
    route();
  } else location.hash = hash;
};
/** Two tabs can hold the same lesson. The one that saves second sees the newer version instead of writing over it. */
function changedElsewhere(base) {
  const now = ws.state.lessons.find((l) => l.id === base.id);
  return Boolean(now && now.updated !== base.updated);
}
/** Undo brings back the words, never an old version number: two different lessons must not share one. */
const restored = (back, now) =>
  now.rev === back.rev ? back : cleanLesson({ ...back, rev: now.rev + 1, teacher: { ...back.teacher, approvals: {}, approvedRev: 0 } });
function keep(lesson) {
  saved = ws.update((s) => {
    const i = s.lessons.findIndex((l) => l.id === lesson.id);
    if (i < 0) s.lessons.unshift(lesson);
    else s.lessons[i] = lesson;
  });
}
function opened(lesson, { like = "", replace = false } = {}) {
  let out = { ...lesson, id: ws.state.lessons.some((l) => l.id === lesson.id) ? `l-${mark(lesson.id, Date.now())}` : lesson.id };
  const old = like && find(like);
  if (old) {
    const made = applyPattern(patternOf(old), out);
    if (made.fits) out = made.lesson;
    out.teacher.review = changes(old, out).map((c) => JSON.stringify(c));
  }
  keep(out);
  undo = [];
  selected = "";
  go(`#edit=${out.id}${like ? "&new=1" : ""}`, replace);
}

async function make(ref, like) {
  const at = ref.indexOf(":");
  const [kind, id] = [ref.slice(0, at), ref.slice(at + 1)];
  if (kind === "sample") {
    const s = samples.find((x) => x.id === id);
    if (s) return opened(cleanLesson({ ...s.lesson, id: `l-${mark(id, Date.now())}`, updated: new Date().toISOString() }), { replace: true });
  } else if (kind === "map") {
    const [cid, lid] = id.split(".");
    const c = ws.state.curricula.find((x) => x.id === cid);
    const l = c?.units.flatMap((u) => u.lessons).find((x) => x.id === lid);
    if (l) return opened(lessonFromRow(c, l), { like, replace: true });
  } else if (kind === "pack") {
    const rows = await (await fetch("/lp/assets/strategies/packs.json")).json();
    const p = rows.find((x) => x.id === id);
    if (p) return opened(lessonFromPack(p), { replace: true });
  } else if (kind === "activity") {
    const r = (await loadCatalog()).find((x) => x.id === id);
    if (r) {
      const from = document.referrer ? new URL(document.referrer) : null;
      const back = from?.origin === location.origin && /^\/strategies\/(find|curriculum|week)\//.test(from.pathname) ? from.pathname + from.search : "";
      return opened(lessonFromActivity(r, { back }), { replace: true });
    }
  }
  message = T("gone");
  go("", true);
}

/** The curriculum row behind a lesson changed: name the steps that used the old words. The lesson itself never moves. */
function sourceChanged(lesson, save, pick) {
  const from = lesson.teacher.from;
  if (from?.kind !== "map") return null;
  const [cid, lid] = from.ref.split(".");
  const row = ws.state.curricula.find((x) => x.id === cid)?.units.flatMap((u) => u.lessons).find((l) => l.id === lid);
  if (!row) return el("div", { class: "note", role: "note" }, el("p", { text: T("staleGone") }));
  const parts = partsFromRow(row);
  if (JSON.stringify(parts.map((p) => [p.title, p.lines])) === JSON.stringify(lesson.teacher.parts.map((p) => [p.title, p.lines]))) return null;
  const ids = staleScenes(lesson, parts);
  const list = ids.length ? lesson.scenes.filter((x) => ids.includes(x.id)) : lesson.scenes.filter((x) => x.teacher.source);
  return el("div", { class: "note amber", role: "note" }, el("p", {}, el("strong", { text: T("stale") })), el("ul", {}, list.map((x) => el("li", {}, button(x.title.en, () => pick(x.id), "btn ghost")))), el("p", { text: T("staleNote") }), button(T("staleUse"), () => save(change(lesson, (l) => { l.teacher.parts = parts; })), "btn"));
}

/** What the next lesson keeps and what is new, shown once right after a pattern is reused. */
function comparison(lesson) {
  const rows = lesson.teacher.review.map((r) => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean);
  if (!rows.length) return null;
  return el("section", { class: "note", "aria-labelledby": "lsn-changes" }, el("h2", { id: "lsn-changes", class: "h3", text: T("changed") }), el("div", { class: "table-wrap", tabindex: "0", role: "region", "aria-label": T("changed") }, el("table", { class: "lsn-evidence" }, el("thead", {}, el("tr", {}, ["part", "before", "now"].map((k) => el("th", { scope: "col", text: T(`chg.${k}`) })))), el("tbody", {}, rows.map((r) => el("tr", {}, el("th", { scope: "row", text: T(`chg.${r.what}`) }), el("td", { lang: "en", text: r.before || T("blank") }), el("td", { lang: "en", text: r.after || T("blank") })))))));
}

function shell(lesson, view, body) {
  const p = problems(lesson);
  const open = p.stop.length + p.ask.filter((a) => a.scene).length;
  const state = approved(lesson) && !open ? "ready" : open ? "someOpen" : "needCheck";
  const tabs = el("nav", { class: "lsn-tabs", "aria-label": T("views") }, VIEWS.map((v) => el("a", { href: `#edit=${lesson.id}${v === "edit" ? "" : `&view=${v}`}`, "aria-current": v === view ? "page" : null, text: T(`view.${v}`) })));
  return el("div", { class: `lsn lsn-${view}` }, el("header", { class: "lsn-head" }, el("p", {}, el("a", { href: location.pathname, text: T("allLessons"), on: { click: (e) => { e.preventDefault(); go(""); } } })), el("h2", { class: "lsn-title", lang: "en", tabindex: "-1", text: lesson.title.en }), el("p", { class: "lsn-state", "data-state": state, text: T(state, { n: open }) }), tabs),
    saved ? null : el("p", { class: "note amber", role: "alert", text: T("notSaved") }),
    el("div", { class: "lsn-msg", role: "status" }, message ? el("span", { text: message }) : null, undo.length && view === "edit" ? button(T("undo"), () => { keep(restored(undo.pop(), lesson)); message = T("undone"); route(); }) : null), body);
}

function editor(id, view) {
  const lesson = find(id);
  if (!lesson) {
    message = T("gone");
    return go("", true);
  }
  const save = (next, note = "", { quiet = false } = {}) => {
    if (next === lesson) return;
    if (changedElsewhere(lesson)) {
      message = T("otherTab");
      undo = [];
      return render(id, view, true);
    }
    if (!quiet) undo = [...undo.slice(-19), lesson];
    message = note;
    keep(next);
    render(id, view, true);
  };
  const pick = (scene) => {
    selected = scene;
    if (view === "edit") render(id, view, true);
    else go(`#edit=${id}`);
  };
  const host = { opened, pick, preview: (at) => { selected = at; go(`#edit=${id}&view=preview`); }, addToWeek: (l) => { const plan = addLessonToWeek(ws, l, { today: today() }); location.href = `/strategies/week/#plan=${plan}`; } };
  if (view === "edit") {
    const b = boardView({ lesson, selected, pick, save, host });
    root.replaceChildren(shell(lesson, view, el("div", {}, params().get("new") ? comparison(lesson) : null, sourceChanged(lesson, save, pick), b.node)));
    stop = b.stop;
  } else if (view === "share") root.replaceChildren(shell(lesson, view, shareView({ lesson, save, host })));
  else {
    const stage = el("div", { class: "lsn-player" });
    const ok = !problems(lesson).stop.length;
    const full = view === "teach" && document.fullscreenEnabled ? button(T("full"), () => stage.requestFullscreen().catch(() => {}), "btn") : null;
    root.replaceChildren(shell(lesson, view, el("div", {}, el("div", { class: "btn-row lsn-player-tools" }, el("p", { class: "muted", text: T(`${view}Help`) }), full), ok ? stage : el("p", { class: "note amber", text: T("cannotPlay") }))));
    if (ok) {
      const player = play(stage, compile(lesson), { mode: view === "teach" ? "project" : "preview", lang: contentLang(), at: selected });
      stop = () => player.stop();
    }
  }
  message = "";
}
function render(id, view, same) {
  // The field a teacher is in keeps its focus and place when a change redraws the page.
  const spot = same && document.activeElement?.id ? [...root.querySelectorAll("input,textarea,select,button,summary,a")].indexOf(document.activeElement) : same ? [...root.querySelectorAll("input,textarea,select,button,summary,a")].indexOf(document.activeElement) : -1;
  const openDetails = same ? [...root.querySelectorAll("details")].map((d) => d.open) : [];
  const y = scrollY;
  stop?.();
  stop = null;
  editor(id, view);
  if (!same) return;
  const now = [...root.querySelectorAll("details")];
  if (now.length === openDetails.length) now.forEach((d, i) => { d.open = openDetails[i]; });
  if (spot >= 0) [...root.querySelectorAll("input,textarea,select,button,summary,a")][spot]?.focus({ preventScroll: true });
  scrollTo(0, y);
}

let first = true;
function route() {
  stop?.();
  stop = null;
  const q = params();
  const ref = q.get("new");
  if (ref && ref !== "1") return make(ref, q.get("like") || "").catch((e) => fail(root, e));
  const id = q.get("edit");
  document.body.classList.toggle("lsn-working", Boolean(id)); // the page banner steps aside for the lesson
  if (id) {
    const view = VIEWS.includes(q.get("view")) ? q.get("view") : "edit";
    if (view === "edit" || view === "share") undo = undo.filter((l) => l.id === id);
    render(id, view, false);
    if (!first) $(".lsn-title", root)?.focus({ preventScroll: false });
  } else {
    const like = find(q.get("like") || "");
    const open = (l) => opened(l, { like: like?.id || "" });
    root.replaceChildren(el("div", { class: "lsn" }, message ? el("p", { class: "note", role: "status", text: message }) : null, like ? el("p", { class: "note" }, T("likeOn", { name: like.title.en })) : null, startView({ opened: open, redraw: route, samples })));
    message = "";
  }
  first = false;
}
addEventListener("hashchange", route);
document.addEventListener("lp:lang", route);
if (ws.damaged) message = T("damaged");
root.removeAttribute("aria-live"); // each part announces its own changes
try {
  route();
} catch (e) {
  fail(root, e);
}
