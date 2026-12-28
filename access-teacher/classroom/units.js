// Classroom Teacher Unit Finder (access-teacher/classroom/units.js):
// Pick Grade (K–8) + Subject (ELA, Math, Science, Social Studies) -> choose a Unit -> launch activities for that unit.
// Backed by the existing K–8 curriculum API (/api/bcpss/units and /api/bcpss/units/:unitId) with zero duplicate data.

export const GRADES = Object.freeze(["K", "1", "2", "3", "4", "5", "6", "7", "8"]);
export const SUBJECTS = Object.freeze(["ELA", "Math", "Science", "Social Studies"]);

import { buildLessonPlans, LEVEL_IDS, numberedActivities, wordCards } from "./unit-kit.js";
import { kitPanelHTML, printHTML, TABS } from "./unit-kit-view.js";
import { loadTwrIndex, unitTwr } from "./twr-match.js";
import { fillVocabPictures } from "../../shared/bcpss/term-pictures-fill.js";

const STORAGE_KEY = "accessTeacher:v1:unitFinder";
// The lesson builder, week planner and strategy finder exist on thelanguagepage.com only.
const BUILDER_HOSTS = new Set(["thelanguagepage.com", "www.thelanguagepage.com"]);

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export const gradeLabel = (g) => (g === "K" ? "Kindergarten" : `Grade ${g}`);
export const gradeShort = (g) => String(g);

export function unitStudioUrl(unitId, activityOrder = null) {
  const params = new URLSearchParams({ unit: String(unitId || "") });
  if (activityOrder !== null && activityOrder !== undefined && Number(activityOrder) > 0) {
    params.set("a", String(Number(activityOrder)));
  }
  return `/bcpss-teachers/language-studio/?${params}`;
}

export function unitWorkspaceUrl(unitId) {
  return `/bcpss-teachers/?unit=${encodeURIComponent(String(unitId || ""))}`;
}

export function writingLabUrl(unitId) {
  return `/bcpss-teachers/writing-lab/?unit=${encodeURIComponent(String(unitId || ""))}`;
}

/** TWR picker band for a classroom grade: K, 1, 2-3 (grades 2 and 3), 4-5, 6-8. Same ids as the lab's ?grades=. */
export function twrBand(grade) {
  const g = String(grade || "");
  if (g === "K" || g === "1") return g;
  if (g === "2" || g === "3") return "2-3";
  if (g === "4" || g === "5") return "4-5";
  return "6-8";
}

/** The TWR writing hub for one grade and subject; the hub opens on that subject's sets and shows the teacher bar. */
export function twrUrl(grade, subject) {
  const params = new URLSearchParams({ grades: twrBand(grade) });
  if (SUBJECTS.includes(subject)) params.set("subject", subject);
  params.set("from", "teacher");
  return `/access-practice-lab/twr?${params}`;
}

export function domainSlug(domain) {
  const d = String(domain || "").toLowerCase();
  if (d.includes("listen")) return "listening";
  if (d.includes("read")) return "reading";
  if (d.includes("speak")) return "speaking";
  if (d.includes("writ")) return "writing";
  if (d.includes("vocab")) return "vocab";
  if (d.includes("game")) return "game";
  return "general";
}

export function normalizeActivities(detail) {
  const raw = Array.isArray(detail?.activities) ? detail.activities : [];
  return [...raw]
    .sort((a, b) => (Number(a.activity_order) || 0) - (Number(b.activity_order) || 0))
    .map((a, idx) => ({
      id: a.id || `${detail?.unit?.id || "u"}-${idx + 1}`,
      order: Number(a.activity_order) || idx + 1,
      title: a.title || `Activity ${idx + 1}`,
      domain: a.domain || "Activity",
      grouping: a.grouping || "",
      duration: Number(a.duration_minutes) || 0,
      prompt: a.student_prompt || a.mission || "",
      href: unitStudioUrl(detail?.unit?.id || a.unit_id, Number(a.activity_order) || idx + 1),
    }));
}

export function extractUnitKeyWords(detail, max = 8) {
  const terms = [];
  const seen = new Set();
  const add = (val) => {
    const clean = String(val || "").trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key) || terms.length >= max) return;
    seen.add(key);
    terms.push(clean);
  };
  for (const conn of detail?.connections || []) {
    const vocab = conn?.tier2_tier3_vocab;
    if (Array.isArray(vocab)) {
      for (const item of vocab) add(typeof item === "string" ? item : item?.term || item?.word);
    } else if (vocab && typeof vocab === "object") {
      for (const list of Object.values(vocab)) {
        if (Array.isArray(list)) {
          for (const item of list) add(typeof item === "string" ? item : item?.term || item?.word);
        }
      }
    }
  }
  return terms;
}

function readSaved() {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function writeSaved(patch) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readSaved(), ...patch }));
  } catch {}
}

const SUBJECT_CODES = { ela: "ELA", math: "Math", sci: "Science", science: "Science", ss: "Social Studies" };

/** Grade and subject from a unit id (g6-math-u2), for links that name only the unit. */
export function placeOfUnit(unitId) {
  const m = /^g(k|[1-8])-([a-z]+)-/.exec(String(unitId || ""));
  return { grade: m ? m[1].toUpperCase() : "", subject: (m && SUBJECT_CODES[m[2]]) || "" };
}

export function mountUnitFinder(host, { fetcher = (...args) => fetch(...args) } = {}) {
  if (!host) return;
  const saved = readSaved();
  const params = new URLSearchParams(location.search);
  const urlGrade = params.get("grade");
  const urlSubject = params.get("subject");
  const urlUnit = params.get("unit") || "";
  const unitPlace = placeOfUnit(urlUnit);

  const state = {
    grade: GRADES.includes(urlGrade) ? urlGrade : unitPlace.grade ? unitPlace.grade : GRADES.includes(saved.grade) ? saved.grade : "",
    subject: SUBJECTS.includes(urlSubject)
      ? urlSubject
      : unitPlace.subject
        ? unitPlace.subject
        : SUBJECTS.includes(saved.subject)
        ? saved.subject
        : "",
    units: [],
    unitsLoading: false,
    unitsError: "",
    selectedUnitId: urlUnit || "",
    detail: null,
    detailLoading: false,
    detailError: "",
    domainFilter: "",
    statusNote: "",
    // Unit Teaching Kit (unit-kit.js): the support level every link carries, the open tab, the device-free filter.
    level: LEVEL_IDS.includes(saved.level) ? saved.level : "",
    tab: TABS.some((t) => t.id === params.get("tab"))
      ? params.get("tab")
      : TABS.some((t) => t.id === saved.tab)
        ? saved.tab
        : "lessons",
    paperOnly: false,
    plans: null,
    lesson: 0,
    step: 0,
    builders: BUILDER_HOSTS.has(location.hostname),
    // The lesson kit (#customKitSection): open for any topic without a unit, and which unit last filled it in.
    anyTopic: params.has("use") || /^#(lcForm|kit|customKit)/.test(location.hash),
    kitUnit: "",
    twr: null,
  };

  let unitsReqId = 0;
  let detailReqId = 0;

  // Opening or leaving a unit is a step in the browser history, so Back returns to the list of units.
  function syncUrl() {
    try {
      const url = new URL(location.href);
      const before = url.searchParams.get("unit") || "";
      for (const [key, value] of [["grade", state.grade], ["subject", state.subject], ["unit", state.selectedUnitId]]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      const method = (state.selectedUnitId || "") === before ? "replaceState" : "pushState";
      history[method](history.state, "", url);
    } catch {}
  }

  async function loadUnits({ keepSelected = false } = {}) {
    const req = ++unitsReqId;
    detailReqId++; // a unit still loading must not draw over the list
    state.unitsLoading = true;
    state.unitsError = "";
    if (!keepSelected) {
      state.selectedUnitId = "";
      state.detail = null;
      state.detailError = "";
      state.domainFilter = "";
    }
    writeSaved({ grade: state.grade, subject: state.subject });
    syncUrl();
    if (!state.grade || !state.subject) {
      state.units = [];
      state.unitsLoading = false;
      render();
      return;
    }
    render();

    try {
      const res = await fetcher(
        `/api/bcpss/units?grade=${encodeURIComponent(state.grade)}&subject=${encodeURIComponent(state.subject)}`,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (req !== unitsReqId) return;
      state.units = Array.isArray(data?.units) ? data.units : [];
      state.unitsLoading = false;

      if (state.selectedUnitId && state.units.some((u) => u.id === state.selectedUnitId)) {
        render();
        await loadUnitDetail(state.selectedUnitId);
      } else {
        state.selectedUnitId = "";
        state.detail = null;
        syncUrl();
        render();
      }
    } catch {
      if (req !== unitsReqId) return;
      state.unitsLoading = false;
      state.units = [];
      state.unitsError = "Could not load units right now. Check your connection and try again.";
      render();
    }
  }

  async function loadUnitDetail(unitId, { focus = "" } = {}) {
    if (!unitId) return;
    const req = ++detailReqId;
    state.lesson = 0;
    state.step = 0;
    state.selectedUnitId = unitId;
    state.detailLoading = true;
    state.detail = null;
    state.plans = null;
    state.detailError = "";
    state.domainFilter = "";
    state.statusNote = "";
    syncUrl();
    render();

    try {
      const res = await fetcher(`/api/bcpss/units/${encodeURIComponent(unitId)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      // Word cards show a picture for every key word that has one in the shared picture map; the TWR path is the
      // unit's own sets, built from its lessons. Both are best-effort: a slow fetch never blocks the kit.
      const [, twrIndex] = await Promise.all([
        data?.studio?.vocab ? fillVocabPictures(data.studio.vocab) : 0,
        loadTwrIndex(fetcher),
      ]);
      if (req !== detailReqId) return;
      state.detail = data;
      const unitGrade = String(data?.unit?.grade ?? state.grade);
      const unitSubject = data?.unit?.subject || state.subject;
      const own = twrIndex ? unitTwr(twrIndex, unitId, unitGrade) : null;
      state.twr = {
        gradeHub: twrUrl(unitGrade, unitSubject),
        unitPage: own?.page || "",
        writing: own?.writing || "",
        sets: own?.sets || [],
      };
      state.plans = data?.studio?.activities?.length ? buildLessonPlans(data.studio) : null;
      state.detailLoading = false;
      render();
      if (focus) host.querySelector(focus)?.focus({ preventScroll: true });
      if (focus === "#ufActHeading") window.scrollTo(0, 0);
    } catch {
      if (req !== detailReqId) return;
      state.detailLoading = false;
      state.detail = null;
      state.detailError = "Could not load activities for this unit. Try again.";
      render();
    }
  }

  function renderActivitiesPanel() {
    if (!state.selectedUnitId) {
      return "";
    }
    if (state.detailLoading) {
      return `<div class="uf-panel" id="ufActivitiesPanel" role="status">
        <p class="fine">Loading unit activities…</p>
      </div>`;
    }
    if (state.detailError) {
      return `<div class="uf-panel" id="ufActivitiesPanel" role="alert">
        <p>${esc(state.detailError)}</p>
        <button type="button" class="btn small" data-uf-retry-detail>Try again</button>
      </div>`;
    }
    const unit = state.detail?.unit;
    if (!unit) return "";
    // Authored units (every BCPSS unit today) get the full teaching kit; anything else keeps the plain list below.
    if (state.plans && numberedActivities(state.detail.studio).length)
      return kitPanelHTML({ detail: state.detail, plans: state.plans, state });
    const allActivities = normalizeActivities(state.detail);
    const domains = [...new Set(allActivities.map((a) => a.domain).filter(Boolean))];
    const shown = state.domainFilter
      ? allActivities.filter((a) => a.domain === state.domainFilter)
      : allActivities;
    const hasWriting = Boolean(state.detail?.writing);

    return `<section class="uf-panel" id="ufActivitiesPanel" aria-labelledby="ufActHeading">
      <div class="uf-panel-head">
        <div>
          <p class="uf-kicker">${esc(gradeLabel(unit.grade))} · ${esc(unit.subject)}${unit.curriculum_name ? ` · ${esc(unit.curriculum_name)}` : ""} · Unit ${esc(unit.unit_number)}</p>
          <h2 id="ufActHeading" tabindex="-1">${esc(unit.unit_title)}</h2>
          ${unit.essential_question ? `<p class="uf-eq">${esc(unit.essential_question)}</p>` : unit.unit_summary ? `<p class="uf-eq">${esc(unit.unit_summary)}</p>` : ""}
        </div>
        <div class="uf-panel-actions">
          <a class="btn btn-primary" href="${esc(unitStudioUrl(unit.id))}">Launch all unit activities →</a>
          <a class="btn uk-twr-btn" href="${esc(state.twr?.sets?.[0]?.url || twrUrl(unit.grade, unit.subject))}" data-uk-twr><span aria-hidden="true">✎</span> TWR writing</a>
          ${hasWriting ? `<a class="btn" href="${esc(writingLabUrl(unit.id))}">Writing Lab</a>` : ""}
          <a class="btn" href="${esc(unitWorkspaceUrl(unit.id))}">Full unit guide &amp; printables</a>
          <button type="button" class="btn" data-uf-fill-kit>Make a lesson kit</button>
        </div>
      </div>

      ${
        domains.length > 1
          ? `<div class="uf-filter-row" role="group" aria-label="Filter unit activities by skill">
              <button type="button" class="uf-chip${state.domainFilter === "" ? " is-on" : ""}" data-uf-domain="" aria-pressed="${String(state.domainFilter === "")}">All (${allActivities.length})</button>
              ${domains
                .map((d) => {
                  const count = allActivities.filter((a) => a.domain === d).length;
                  const on = state.domainFilter === d;
                  return `<button type="button" class="uf-chip${on ? " is-on" : ""}" data-uf-domain="${esc(d)}" aria-pressed="${String(on)}">${esc(d)} (${count})</button>`;
                })
                .join("")}
            </div>`
          : ""
      }

      ${
        shown.length
          ? `<ol class="uf-act-grid" role="list">
              ${shown
                .map(
                  (a) => `<li class="uf-act-card">
                    <div class="uf-act-meta">
                      <span class="uf-badge is-${esc(domainSlug(a.domain))}">${esc(a.domain)}</span>
                      <span class="fine">${a.duration ? `${a.duration} min` : ""}${a.duration && a.grouping ? " · " : ""}${esc(a.grouping)}</span>
                    </div>
                    <h3>${esc(a.title)}</h3>
                    ${a.prompt ? `<p class="uf-act-desc">${esc(a.prompt)}</p>` : ""}
                    <div class="uf-act-links">
                      <a class="btn btn-primary small" href="${esc(a.href)}">Open activity →</a>
                      <button type="button" class="btn small" data-uf-copy="${esc(a.href)}">Copy link</button>
                    </div>
                  </li>`,
                )
                .join("")}
            </ol>`
          : `<p class="fine">No activities match that filter. Pick “All” to see every activity in this unit.</p>`
      }
      ${state.statusNote ? `<p class="fine" role="status" aria-live="polite">${esc(state.statusNote)}</p>` : ""}
    </section>`;
  }

  const options = (items, current) =>
    items
      .map(([value, label]) => `<option value="${esc(value)}"${value === current ? " selected" : ""}>${esc(label)}</option>`)
      .join("");

  /** A unit is open: Grade, Subject, Unit and Lesson as dropdowns, and one way back to the list. */
  function unitBarHTML() {
    const lessons = state.plans?.lessons || [];
    return `<button type="button" class="uf-link" data-uf-close>← All ${esc(gradeLabel(state.grade))} ${esc(state.subject)} units</button>
      <div class="uf-bar">
        <label>Grade <select id="ufGradeSel" data-uf-select="grade">${options(GRADES.map((g) => [g, gradeLabel(g)]), state.grade)}</select></label>
        <label>Subject <select id="ufSubjectSel" data-uf-select="subject">${options(SUBJECTS.map((x) => [x, x]), state.subject)}</select></label>
        <label>Unit <select id="ufUnitSel" data-uf-select="unit">${options(state.units.map((u) => [u.id, `Unit ${u.unit_number}: ${u.unit_title}`]), state.selectedUnitId)}</select></label>
        ${lessons.length ? `<label>Lesson <select id="ufLessonSel" data-uf-select="lesson">${options(lessons.map((l, i) => [String(i), l.title.replace(" · ", ": ")]), String(state.lesson))}</select></label>` : ""}
      </div>`;
  }

  function pickerHTML() {
    const ready = state.grade && state.subject;
    return `<div class="uf-picker-grid">
          <div class="uf-step-group">
            <span class="uf-step-label" id="ufGradeLabel"><span class="lc-step" aria-hidden="true">1</span> Grade</span>
            <div class="uf-pills" role="group" aria-labelledby="ufGradeLabel">
              ${GRADES.map(
                (g) =>
                  `<button type="button" class="uf-pill${state.grade === g ? " is-on" : ""}" data-uf-grade="${g}" aria-pressed="${String(state.grade === g)}" aria-label="${esc(gradeLabel(g))}">${esc(gradeShort(g))}</button>`,
              ).join("")}
            </div>
          </div>

          <div class="uf-step-group">
            <span class="uf-step-label" id="ufSubjectLabel"><span class="lc-step" aria-hidden="true">2</span> Subject</span>
            <div class="uf-pills" role="group" aria-labelledby="ufSubjectLabel">
              ${SUBJECTS.map(
                (s) =>
                  `<button type="button" class="uf-pill uf-pill-wide${state.subject === s ? " is-on" : ""}" data-uf-subject="${esc(s)}" aria-pressed="${String(state.subject === s)}">${esc(s)}</button>`,
              ).join("")}
            </div>
          </div>
        </div>
        ${ready ? `<div class="uf-units-block">${unitsHTML()}</div>` : ""}
        <button type="button" class="uf-link" data-uf-any aria-expanded="${String(state.anyTopic)}" aria-controls="customKitSection">${state.anyTopic ? "Close the lesson kit" : "Teaching something else? Make a kit for any topic"}</button>`;
  }

  function unitsHTML() {
    const name = `${esc(gradeLabel(state.grade))} ${esc(state.subject)}`;
    const head = `<div class="uf-units-head"><h2 id="ufUnitsTitle"><span class="lc-step" aria-hidden="true">3</span> Unit</h2>
        <p class="fine">${name}${state.units[0]?.curriculum_name ? ` · ${esc(state.units[0].curriculum_name)}` : ""}</p></div>`;
    if (state.unitsLoading) return `${head}<p class="fine" role="status">Loading units for ${name}…</p>`;
    if (state.unitsError)
      return `${head}<div class="uf-error" role="alert"><p>${esc(state.unitsError)}</p><button type="button" class="btn small" data-uf-retry-units>Try again</button></div>`;
    if (!state.units.length) return `${head}<p class="fine">No units found for ${name}.</p>`;
    return `${head}<ul class="uf-unit-grid" role="list">
      ${state.units
        .map(
          (u) => `<li><button type="button" class="uf-unit-card" data-uf-unit="${esc(u.id)}">
            <span class="uf-unit-num">Unit ${esc(u.unit_number)}</span>
            <strong>${esc(u.unit_title)}</strong>
            ${u.unit_summary ? `<span class="uf-unit-sum">${esc(u.unit_summary)}</span>` : ""}
          </button></li>`,
        )
        .join("")}
    </ul>`;
  }

  /** The lesson kit lives outside this host (card.js owns it); this decides when it is on screen and fills it once per unit. */
  function syncKit() {
    const kit = document.getElementById("customKitSection");
    if (!kit) return;
    const unit = state.detail?.unit;
    const inUnit = Boolean(unit && state.plans && state.tab === "make");
    kit.hidden = !(inUnit || (state.anyTopic && (!state.selectedUnitId || (unit && !state.plans))));
    if (inUnit && state.kitUnit !== unit.id) fillKit();
  }

  function fillKit() {
    const unit = state.detail?.unit;
    if (!unit) return;
    state.kitUnit = unit.id;
    // Six words to start: enough to say something with, and a lesson code that still scans easily. The rest are offered.
    const terms = wordCards(state.detail.studio)
      .slice(0, 12)
      .map((v) => ({ w: v.term, m: v.def, s: v.es }));
    const { CustomEvent: Ev } = document.defaultView || globalThis;
    document.dispatchEvent(
      new Ev("lc:fill-unit", {
        detail: {
          grade: String(unit.grade || state.grade),
          topic: unit.unit_title || "",
          question: unit.essential_question || "",
          words: (terms.length >= 3 ? terms.slice(0, 6).map((t) => t.w) : extractUnitKeyWords(state.detail)).join(", "),
          terms,
          unit: String(unit.id || ""),
        },
      }),
    );
  }

  function render() {
    const open = Boolean(state.selectedUnitId);
    const focused = focusKey();
    document.body.classList.toggle("lc-unit-open", open);
    host.innerHTML = `<div class="uf-shell">${open ? unitBarHTML() : pickerHTML()}${renderActivitiesPanel()}</div>`;
    if (focused) host.querySelector(focused)?.focus({ preventScroll: true });
    syncKit();
  }

  /** Selector for the focused control, so a redraw (units loading, a new level) does not drop keyboard focus. */
  function focusKey() {
    const el = document.activeElement;
    if (!el || !host.contains(el)) return "";
    if (el.id) return `#${CSS.escape(el.id)}`;
    const attr = [...el.attributes].find((a) => a.name.startsWith("data-u"));
    return attr ? `[${attr.name}="${CSS.escape(attr.value)}"]` : "";
  }

  /** Redraw after a control inside this host was used, and put focus back on it. */
  function renderKeeping(selector) {
    render();
    host.querySelector(selector)?.focus({ preventScroll: true });
  }

  function goToStep(lesson, step) {
    state.lesson = lesson;
    state.step = step;
    renderKeeping("#ukStepH");
    host.querySelector(".uk-lesson")?.scrollIntoView({ block: "start" });
  }

  function setStatus(text) {
    const el = host.querySelector(".uk-status");
    if (el) el.textContent = text;
    else {
      state.statusNote = text;
      render();
    }
  }

  async function copyLink(path, label = "Copied student link") {
    const abs = new URL(path, location.origin).href;
    try {
      await navigator.clipboard.writeText(abs);
      setStatus(`${label}: ${abs}`);
    } catch {
      setStatus(`Copy this link: ${abs}`);
    }
  }

  async function openAssign(indexes, heading) {
    const unitId = state.detail?.unit?.id;
    const acts = numberedActivities(state.detail?.studio);
    try {
      const [{ openAssignDialog }, { activityItem, studioItem }] = await Promise.all([
        import("../../bcpss-teachers/assign-dialog.js"),
        import("../../shared/class-platform/bcpss-assignments.js"),
      ]);
      const makers = indexes
        ? indexes.map(
            (n) => (level) =>
              activityItem(unitId, n, {
                title: acts[n - 1]?.title || "",
                level: level || state.level,
              }),
          )
        : [(level) => studioItem(unitId, { level: level || state.level })];
      openAssignDialog({ makers, heading });
    } catch {
      // The assign dialog could not load (offline, or a unit id outside the class contract): hand out the link.
      const n = indexes?.length === 1 ? indexes[0] : null;
      const q = new URLSearchParams({ unit: unitId });
      if (n) q.set("a", String(n));
      if (state.level) q.set("level", state.level);
      await copyLink(`/bcpss-teachers/language-studio/?${q}`);
    }
  }

  function printKit(part, lesson) {
    const out = document.getElementById("ukPrint");
    if (!out || !state.detail || !state.plans) return;
    out.innerHTML = printHTML(part, { detail: state.detail, plans: state.plans, lesson });
    if (!out.innerHTML) return;
    document.body.dataset.print = "unit";
    const clear = () => {
      delete document.body.dataset.print;
      out.innerHTML = "";
      window.removeEventListener("afterprint", clear);
    };
    window.addEventListener("afterprint", clear);
    window.print();
  }

  function selectTab(id, focus = false) {
    if (!TABS.some((t) => t.id === id)) return;
    state.tab = id;
    writeSaved({ tab: id });
    render();
    if (focus) host.querySelector(`#ukTab-${id}`)?.focus();
  }

  /** Clicks inside the Unit Teaching Kit. Returns true when the click was the kit's. */
  async function handleKitClick(e) {
    const t = e.target;
    const tab = t.closest("[data-uk-tab]");
    if (tab) {
      selectTab(tab.dataset.ukTab);
      return true;
    }
    const step = t.closest("[data-uk-step]");
    if (step) {
      goToStep(state.lesson, Number(step.dataset.ukStep));
      return true;
    }
    const nextLesson = t.closest("[data-uk-lesson-next]");
    if (nextLesson) {
      goToStep(Number(nextLesson.dataset.ukLessonNext), 0);
      return true;
    }
    const lv = t.closest("[data-uk-level]");
    if (lv) {
      state.level = LEVEL_IDS.includes(lv.dataset.ukLevel) ? lv.dataset.ukLevel : "";
      writeSaved({ level: state.level });
      render();
      return true;
    }
    const dom = t.closest("[data-uk-domain]");
    if (dom) {
      state.domainFilter = dom.dataset.ukDomain;
      render();
      return true;
    }
    const copy = t.closest("[data-uk-copy]");
    if (copy) {
      await copyLink(copy.dataset.ukCopy);
      return true;
    }
    const share = t.closest("[data-uk-share]");
    if (share) {
      const n = Number(share.dataset.ukShare);
      await openAssign(
        [n],
        `Share “${numberedActivities(state.detail?.studio)[n - 1]?.title || "this activity"}”`,
      );
      return true;
    }
    const lessonBtn = t.closest("[data-uk-assign-lesson]");
    if (lessonBtn) {
      const lesson = state.plans?.lessons?.[Number(lessonBtn.dataset.ukAssignLesson)];
      if (lesson)
        await openAssign(
          lesson.steps.map((a) => a.n),
          `Assign ${lesson.title}`,
        );
      return true;
    }
    if (t.closest("[data-uk-assign-unit]")) {
      await openAssign(null, `Share ${state.detail?.unit?.unit_title || "this unit"}`);
      return true;
    }
    const print = t.closest("[data-uk-print]");
    if (print) {
      const lesson = print.dataset.ukLesson != null ? Number(print.dataset.ukLesson) : null;
      printKit(print.dataset.ukPrint, Number.isInteger(lesson) ? lesson : null);
      return true;
    }
    return false;
  }

  host.addEventListener("change", (e) => {
    const pick = e.target.dataset?.ufSelect;
    if (pick === "lesson") {
      state.lesson = Number(e.target.value) || 0;
      state.step = 0;
      state.tab = "lessons";
      renderKeeping("#ufLessonSel");
    } else if (pick === "unit") loadUnitDetail(e.target.value, { focus: "#ufUnitSel" });
    else if (pick) {
      state[pick] = e.target.value;
      loadUnits().then(() => host.querySelector("[data-uf-unit]")?.focus());
    }
    if (e.target.matches("[data-uk-paper]")) {
      state.paperOnly = e.target.checked;
      render();
      host.querySelector("[data-uk-paper]")?.focus();
    }
  });

  // Tabs follow the ARIA tabs pattern: Left/Right/Home/End move between them.
  host.addEventListener("keydown", (e) => {
    const tab = e.target.closest?.("[data-uk-tab]");
    if (!tab) return;
    const ids = TABS.map((x) => x.id);
    const i = ids.indexOf(tab.dataset.ukTab);
    const next =
      e.key === "ArrowRight"
        ? ids[(i + 1) % ids.length]
        : e.key === "ArrowLeft"
          ? ids[(i - 1 + ids.length) % ids.length]
          : e.key === "Home"
            ? ids[0]
            : e.key === "End"
              ? ids[ids.length - 1]
              : null;
    if (!next) return;
    e.preventDefault();
    selectTab(next, true);
  });

  host.addEventListener("click", async (e) => {
    const gradeBtn = e.target.closest("[data-uf-grade]");
    if (gradeBtn) {
      const next = gradeBtn.dataset.ufGrade;
      if (GRADES.includes(next) && next !== state.grade) {
        state.grade = next;
        loadUnits();
      }
      return;
    }
    const subjBtn = e.target.closest("[data-uf-subject]");
    if (subjBtn) {
      const next = subjBtn.dataset.ufSubject;
      if (SUBJECTS.includes(next) && next !== state.subject) {
        state.subject = next;
        loadUnits();
      }
      return;
    }
    const unitBtn = e.target.closest("[data-uf-unit]");
    if (unitBtn) {
      loadUnitDetail(unitBtn.dataset.ufUnit, { focus: "#ufActHeading" });
      return;
    }
    if (e.target.closest("[data-uf-close]")) {
      const left = state.selectedUnitId;
      await loadUnits();
      host.querySelector(`[data-uf-unit="${CSS.escape(left)}"]`)?.focus();
      return;
    }
    if (e.target.closest("[data-uf-any]")) {
      state.anyTopic = !state.anyTopic;
      renderKeeping("[data-uf-any]");
      if (state.anyTopic) document.getElementById("lcForm")?.scrollIntoView({ block: "start" });
      return;
    }
    if (await handleKitClick(e)) return;
    const domBtn = e.target.closest("[data-uf-domain]");
    if (domBtn) {
      state.domainFilter = domBtn.dataset.ufDomain;
      render();
      return;
    }
    const copyBtn = e.target.closest("[data-uf-copy]");
    if (copyBtn) {
      const abs = new URL(copyBtn.dataset.ufCopy, location.origin).href;
      try {
        await navigator.clipboard.writeText(abs);
        state.statusNote = `Copied student link: ${abs}`;
      } catch {
        state.statusNote = `Copy this link: ${abs}`;
      }
      render();
      return;
    }
    if (e.target.closest("[data-uf-fill-kit]") && state.detail?.unit) {
      state.anyTopic = true;
      fillKit();
      syncKit();
      document.getElementById("lcForm")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (e.target.closest("[data-uf-retry-units]")) {
      loadUnits({ keepSelected: true });
      return;
    }
    if (e.target.closest("[data-uf-retry-detail]")) {
      loadUnitDetail(state.selectedUnitId);
    }
  });

  window.addEventListener("popstate", () => {
    const q = new URLSearchParams(location.search);
    state.grade = GRADES.includes(q.get("grade")) ? q.get("grade") : "";
    state.subject = SUBJECTS.includes(q.get("subject")) ? q.get("subject") : "";
    state.selectedUnitId = q.get("unit") || "";
    state.detail = null;
    loadUnits({ keepSelected: Boolean(state.selectedUnitId) });
  });

  loadUnits({ keepSelected: Boolean(state.selectedUnitId) });
}

const root = typeof document !== "undefined" ? document.getElementById("unitFinder") : null;
if (root) mountUnitFinder(root);
