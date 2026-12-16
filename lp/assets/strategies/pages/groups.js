// Flexible groups (/strategies/groups/): temporary, task-specific groups. suggestGroups proposes them with a reason for
// each; the teacher renames, moves, adds or removes groups, picks an optional strategy per group, saves the grouping,
// plans a station rotation and prints the plan. Students without a level are listed apart to place by hand.
import { printOnly } from "../../lib.js";
import { rotation, suggestGroups } from "../recommend.js";
import { BASE, esc, fail, live, loadIndex, mount, sectionPicker, store, t, today } from "../ui.js";
import { draftView, rotationTable, rotationView } from "./cls-groups-view.js";
import {
  commonGrade,
  DOMAINS,
  domName,
  nameWarning,
  paint,
  quietMount,
  statusLine,
} from "./cls-util.js";

const el = mount("groups");
const MODES = ["similar", "mixed", "strength"];
const ui = { draft: null, stations: null, minutes: 15, deleting: "", error: "" };
let index = null;
let say = () => {};

const defaultStations = () => [
  t("ss.cls.rot.teacher"),
  t("ss.cls.rot.partner"),
  t("ss.cls.rot.independent"),
];
const stations = () => ui.stations || defaultStations();
const currentSection = () => {
  const all = store.sections();
  return all.includes(store.state.prefs.section) ? store.state.prefs.section : all[0] || "";
};

function setupForm() {
  const opt = (v, label, cur) =>
    `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(label)}</option>`;
  return `<form class="card ss-cls-gform no-print" data-form="make" novalidate aria-labelledby="cls-g-make-h">
<h2 id="cls-g-make-h">${esc(t("ss.cls.g.make.h"))}</h2>
<div data-cls-pick></div>
<div class="ss-grid-2">
<div class="field"><label for="cls-g-task">${esc(t("ss.cls.g.task"))}</label><span class="hint" id="cls-g-task-h">${esc(t("ss.cls.g.task.h"))}</span><input id="cls-g-task" name="task" type="text" maxlength="60" autocomplete="off" aria-describedby="cls-g-task-h" data-keep></div>
<div class="field"><label for="cls-g-domain">${esc(t("ss.cls.g.domain"))}</label><select id="cls-g-domain" name="domain" data-keep>${DOMAINS.map((d) => opt(d, domName(d), "Speaking")).join("")}</select></div>
<div class="field"><label for="cls-g-size">${esc(t("ss.cls.g.size"))}</label><input id="cls-g-size" name="size" type="number" min="2" max="8" step="1" value="4" inputmode="numeric" data-keep${ui.error ? ' aria-invalid="true" aria-describedby="cls-g-size-err"' : ""}>${ui.error ? `<span class="ss-err" id="cls-g-size-err">${esc(t(ui.error))}</span>` : ""}</div>
<div class="field"><label for="cls-g-mode">${esc(t("ss.cls.g.mode"))}</label><select id="cls-g-mode" name="mode" aria-describedby="cls-g-mode-h" data-keep>${MODES.map((m) => opt(m, t(`ss.cls.g.mode.${m}`), "similar")).join("")}</select><span class="hint" id="cls-g-mode-h">${esc(t("ss.cls.g.mode.h"))}</span></div>
</div>
<p class="btn-row"><button type="submit" class="btn">${esc(t("ss.cls.g.make"))}</button></p>
</form>`;
}

function savedView() {
  const list = store.state.groups;
  const rows = list
    .map((g) => {
      const del =
        ui.deleting === g.id
          ? `<span class="btn-row" role="group" aria-label="${esc(t("ss.cls.g.delQ", { name: g.name }))}"><span>${esc(t("ss.cls.g.delQ", { name: g.name }))}</span><button type="button" class="btn" id="cls-gs-yes" data-act="saved-del-yes" data-id="${esc(g.id)}">${esc(t("ss.cls.g.delYes"))}</button><button type="button" class="btn secondary" id="cls-gs-no" data-act="saved-del-no" data-id="${esc(g.id)}">${esc(t("ss.cls.g.delNo"))}</button></span>`
          : `<button type="button" class="btn ghost" id="cls-gs-del-${esc(g.id)}" data-act="saved-del" data-id="${esc(g.id)}">${esc(t("ss.cls.g.delete"))}<span class="visually-hidden"> ${esc(g.name)}</span></button>`;
      return `<li class="ss-cls-saved-item"><p><strong>${esc(g.name)}</strong> <span class="muted">· ${esc(g.date)} · ${esc(domName(g.domain))} · ${esc(t(`ss.cls.g.mode.${g.mode}`))} · ${esc(t("ss.cls.g.nGroups", { n: g.groups.length }))}</span></p>
<p class="btn-row"><button type="button" class="btn secondary" id="cls-gs-use-${esc(g.id)}" data-act="saved-use" data-id="${esc(g.id)}">${esc(t("ss.cls.g.useAgain"))}<span class="visually-hidden"> ${esc(g.name)}</span></button>${del}</p></li>`;
    })
    .join("");
  return `<section class="ss-cls-saved no-print" aria-labelledby="cls-gs-h"><h2 id="cls-gs-h" tabindex="-1">${esc(t("ss.cls.g.saved.h"))}</h2>
<p class="note">${esc(t("ss.cls.g.temp"))}</p>
${list.length ? `<ul class="ss-cls-saved-list">${rows}</ul>` : `<p class="muted">${esc(t("ss.cls.g.saved.none"))}</p>`}</section>`;
}

function makeCtx(section) {
  const students = store.students(section);
  return {
    draft: ui.draft,
    students,
    byId: new Map(students.map((s) => [s.id, s])),
    index,
    today: today(),
    grade: commonGrade(students),
    stations: stations(),
    minutes: ui.minutes,
  };
}
const roundsOf = (ctx) =>
  ui.draft?.groups.length ? rotation(ui.draft.groups.map((g) => g.id), ctx.stations, ui.minutes) : [];
/** Text fields commit on blur, while focus moves on: refresh only the rotation table, never the inputs. */
function refreshRotation() {
  const box = el.querySelector("#cls-rot-table");
  if (!box || !ui.draft) return;
  const ctx = makeCtx(currentSection());
  box.innerHTML = rotationTable(ctx, roundsOf(ctx));
}

function render(focusId) {
  if (!store.roster().length) {
    paint(
      el,
      `${nameWarning()}<div class="empty empty--start"><p>${esc(t("ss.cls.g.empty"))}</p><p class="empty-actions"><a class="btn" href="?demo=1">${esc(t("ss.demo.sample"))}</a> <a class="btn secondary" href="${BASE}class/">${esc(t("ss.cls.sn.empty.add"))}</a></p><p class="empty-note">${esc(t("ss.demo.note"))}</p></div>`,
    );
    return;
  }
  const section = currentSection();
  const ctx = makeCtx(section);
  let plan = "";
  const students = ctx.students;
  if (ui.draft) {
    const rounds = roundsOf(ctx);
    plan = `<div class="ss-cls-plan" data-cls-print>
<p class="ss-cls-print-head">${esc(t("ss.cls.g.printHead", { section, date: ctx.today }))}</p>
${draftView(ctx)}
${rotationView(ctx, rounds)}
<p class="btn-row no-print"><button type="button" class="btn" id="cls-g-save" data-act="g-save">${esc(t(ui.draft.savedId ? "ss.cls.g.update" : "ss.cls.g.save"))}</button><button type="button" class="btn secondary" id="cls-g-print" data-act="g-print">${esc(t("ss.cls.g.print"))}</button><button type="button" class="btn ghost" id="cls-g-discard" data-act="g-discard">${esc(t("ss.cls.g.discard"))}</button></p>
</div>`;
  }
  paint(
    el,
    `<div class="ss-cls ss-cls-grp">${setupForm()}${students.length ? plan : `<p class="empty">${esc(t("ss.cls.roster.none"))}</p>`}${savedView()}</div>`,
    () =>
      sectionPicker(el.querySelector("[data-cls-pick]"), () => {
        ui.draft = null;
        render("ss-section");
      }),
    focusId,
  );
}

const findGroup = (gid) => ui.draft?.groups.find((g) => g.id === gid);
const nextId = () =>
  `g${Math.max(0, ...ui.draft.groups.map((g) => Number(g.id.slice(1)) || 0)) + 1}`;

function make(form) {
  const f = new FormData(form);
  const size = Number(f.get("size"));
  ui.error = Number.isInteger(size) && size >= 2 && size <= 8 ? "" : "ss.cls.g.sizeErr";
  if (ui.error) return render("cls-g-size");
  const domain = DOMAINS.includes(f.get("domain")) ? f.get("domain") : "Speaking";
  const mode = MODES.includes(f.get("mode")) ? f.get("mode") : "similar";
  const students = store.students(currentSection());
  const res = suggestGroups(students, store.state.goals, today(), {
    domain,
    size,
    mode: mode === "mixed" ? "mixed" : "similar",
    basis: mode === "strength" ? "strength" : "need",
  });
  ui.draft = {
    task: String(f.get("task") || "")
      .trim()
      .slice(0, 60),
    domain,
    mode,
    groups: res.groups.map((g, i) => ({
      ...g,
      name: t("ss.cls.g.nameN", { n: i + 1 }),
      strategy: "",
    })),
    unscored: res.unscored,
  };
  render();
  el.querySelector("#cls-g-draft-h")?.focus();
  say(t("ss.cls.g.made", { n: ui.draft.groups.length, u: res.unscored.length }));
}

const actions = {
  "g-move"(sel) {
    const sid = sel.dataset.sid;
    for (const g of ui.draft.groups) g.studentIds = g.studentIds.filter((x) => x !== sid);
    const to = findGroup(sel.value);
    if (to) to.studentIds.push(sid);
    render(sel.id);
    say(t(to ? "ss.cls.g.moved" : "ss.cls.g.unplaced", { group: to?.name || "" }));
  },
  "g-rename"(input) {
    const g = findGroup(input.dataset.gid);
    if (!g) return;
    g.name = input.value.trim().slice(0, 40) || g.name;
    input.value = g.name;
    for (const o of el.querySelectorAll(`.ss-cls-move option[value="${CSS.escape(g.id)}"]`)) o.textContent = g.name;
    const h = el.querySelector(`[data-gname="${CSS.escape(g.id)}"]`);
    if (h) h.textContent = g.name;
    refreshRotation();
  },
  "g-strategy"(sel) {
    const g = findGroup(sel.dataset.gid);
    if (g) g.strategy = sel.value;
    render(sel.id);
  },
  "g-add"() {
    const id = nextId();
    ui.draft.groups.push({
      id,
      name: t("ss.cls.g.nameN", { n: ui.draft.groups.length + 1 }),
      studentIds: [],
      tier: null,
      reasonKey: "ss.cls.g.manual",
      params: {},
      strategy: "",
    });
    render(`cls-g-name-${ui.draft.groups.length - 1}`);
    say(t("ss.cls.g.added"));
  },
  "g-remove"(b) {
    const g = findGroup(b.dataset.gid);
    ui.draft.groups = ui.draft.groups.filter((x) => x.id !== b.dataset.gid);
    render("cls-g-add");
    if (g) say(t("ss.cls.g.removed", { name: g.name, n: g.studentIds.length }));
  },
  "g-discard"() {
    ui.draft = null;
    render("cls-g-task");
  },
  "g-save"() {
    const d = ui.draft;
    const entry = {
      id: d.savedId || `grp-${Date.now().toString(36)}`,
      name: d.task || t("ss.cls.g.untitled", { date: today() }),
      date: today(),
      task: d.task,
      domain: d.domain,
      mode: d.mode,
      groups: d.groups.map((g) => ({
        id: g.id,
        name: g.name,
        studentIds: [...g.studentIds],
        strategy: g.strategy || "",
      })),
    };
    d.savedId = entry.id;
    store.update((st) => {
      st.groups = [entry, ...st.groups.filter((g) => g.id !== entry.id)];
      return st;
    });
    render("cls-g-save");
    say(t("ss.cls.g.savedMsg", { name: entry.name }));
  },
  "g-print"() {
    printOnly(el.querySelector("[data-cls-print]"));
  },
  "saved-use"(b) {
    const g = store.state.groups.find((x) => x.id === b.dataset.id);
    if (!g) return;
    const live = new Set(store.students(currentSection()).map((s) => s.id));
    ui.draft = {
      savedId: g.id,
      task: g.task,
      domain: g.domain,
      mode: g.mode,
      unscored: [],
      groups: g.groups.map((x) => ({
        ...x,
        studentIds: x.studentIds.filter((id) => live.has(id)),
        reasonKey: "ss.cls.g.reused",
        params: { date: g.date },
      })),
    };
    render();
    el.querySelector("#cls-g-draft-h")?.focus();
    say(t("ss.cls.g.loaded", { name: g.name }));
  },
  "saved-del"(b) {
    ui.deleting = b.dataset.id;
    render("cls-gs-yes");
  },
  "saved-del-no"(b) {
    ui.deleting = "";
    render(`cls-gs-del-${b.dataset.id}`);
  },
  "saved-del-yes"(b) {
    const g = store.state.groups.find((x) => x.id === b.dataset.id);
    ui.deleting = "";
    if (ui.draft?.savedId === b.dataset.id) delete ui.draft.savedId;
    store.update((st) => {
      st.groups = st.groups.filter((x) => x.id !== b.dataset.id);
      return st;
    });
    el.querySelector("#cls-gs-h")?.focus();
    if (g) say(t("ss.cls.g.deleted", { name: g.name }));
  },
  "rot-station"(input) {
    const list = [...stations()];
    list[Number(input.dataset.i)] =
      input.value.trim().slice(0, 40) || list[Number(input.dataset.i)];
    ui.stations = list;
    input.value = list[Number(input.dataset.i)];
    refreshRotation();
  },
  "rot-add"() {
    ui.stations = [...stations(), t("ss.cls.rot.newStation", { n: stations().length + 1 })];
    render(`cls-g-stn-${ui.stations.length - 1}`);
  },
  "rot-del"(b) {
    ui.stations = stations().filter((_, i) => i !== Number(b.dataset.i));
    render("cls-rot-add");
  },
  "rot-min"(input) {
    const n = Math.round(Number(input.value));
    ui.minutes = Number.isFinite(n) ? Math.min(60, Math.max(5, n)) : 15;
    input.value = ui.minutes;
    refreshRotation();
  },
};

if (el) {
  try {
    quietMount(el);
    say = statusLine(el);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b && el.contains(b) && actions[b.dataset.act]) actions[b.dataset.act](b);
    });
    el.addEventListener("change", (e) => {
      const c = e.target.closest("[data-change]");
      if (c && actions[c.dataset.change]) actions[c.dataset.change](c);
    });
    el.addEventListener("submit", (e) => {
      e.preventDefault();
      if (e.target.dataset.form === "make") make(e.target);
    });
    render();
    live(() => render());
    loadIndex()
      .then((ix) => {
        index = ix;
        render();
      })
      .catch((err) => console.error(err));
  } catch (err) {
    fail(el, err);
  }
}
