// BCPSS Teacher Studio — Command Center.
//
// One search surface for the whole teacher edition: every unit (all nine grades, four content
// areas), the open unit's lesson companions and activities, and every teacher tool. It also
// draws the "Start here" rail that the page shows before a grade is chosen.
//
// Rules this module keeps:
//   - Adds no route, no storage contract and no data: it reads the same /api/bcpss endpoints the
//     page already uses and hands the choice back to bcpss-teachers.js (which owns selection,
//     URL sync and the workspace).
//   - Works with the keyboard alone (aria-activedescendant combobox, ArrowUp/Down, Enter, Esc)
//     and with a mouse. No hover-only affordance, no drag, no animation required.
//   - Nothing about a student is read, stored or sent.
import { buildSearchIndex, normalizeText, searchUnits } from "../shared/bcpss/unified-search.js";

const GRADES = ["K", "1", "2", "3", "4", "5", "6", "7", "8"];
const SUBJECTS = ["ELA", "Math", "Science", "Social Studies"];
const CACHE_KEY = "bcpssTeachers:v1:commandCenterUnits";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const LIMITS = { units: 8, lessons: 5, activities: 8, tools: 6 };
const TAB_ORDER = ["studio", "plan", "overview", "vocab", "reading", "create", "family"];

/** Teacher tools and hubs, in the order a teacher looks for them. Static: no fetch, works offline. */
const TOOLS = [
  {
    label: "Language Studio",
    href: "/bcpss-teachers/language-studio/",
    note: "Student activity player for any unit and WIDA band",
    keys: "speaking listening reading writing practice",
  },
  {
    label: "Writing Lab",
    href: "/bcpss-teachers/writing-lab/",
    note: "The Writing Revolution path: notes, Because/But/So, appositives, draft",
    keys: "twr writing revise paragraph lab",
  },
  {
    label: "WIDA Practice",
    href: "/bcpss-teachers/wida/",
    note: "Four-domain practice by class and support level",
    keys: "wida access speaking listening reading writing practice",
  },
  {
    label: "Year Pathways",
    href: "/bcpss-teachers/pathways/",
    note: "The whole year as a scope-and-sequence map",
    keys: "pacing sequence year plan curriculum map",
  },
  {
    label: "Small Groups",
    href: "/bcpss-teachers/small-groups/",
    note: "Grouped support plans by language need",
    keys: "small group intervention station rotation",
  },
  {
    label: "Speaking Studio",
    href: "/bcpss-teachers/speaking-studio/",
    note: "Oral language routines and recording practice",
    keys: "speaking oral record microphone talk",
  },
  {
    label: "Family Guides",
    href: "/family/bcpss",
    note: "Bilingual family bridge for every unit",
    keys: "family spanish bilingual home guide",
  },
  {
    label: "Home Echo",
    href: "/bcpss-teachers/home-echo/",
    note: "What to send home after the lesson",
    keys: "home echo family talk follow up",
  },
  {
    label: "My Work",
    href: "/bcpss-teachers/my-work/",
    note: "Everything you assigned, built or saved",
    keys: "saved assigned built my work library",
  },
  {
    label: "Insights (beta usage)",
    href: "/bcpss-teachers/insights/",
    note: "Anonymous usage counts for this preview",
    keys: "insights usage data analytics",
  },
  {
    label: "Efficacy",
    href: "/bcpss-teachers/efficacy/",
    note: "What the activities are built to move",
    keys: "efficacy evidence outcome",
  },
  {
    label: "Draft Assistant",
    href: "/bcpss-teachers/draft-assistant/",
    note: "Draft revisions with teacher-written feedback moves",
    keys: "draft revise feedback writing",
  },
  {
    label: "ACCESS Practice Lab",
    href: "/access-practice-lab/",
    note: "WIDA-aligned practice lab home",
    keys: "access practice lab wida home",
  },
  {
    label: "Curriculum Hub",
    href: "/curriculum/",
    note: "Grade 6 Reveal Math and district curriculum launchers",
    keys: "curriculum grade reveal math units",
  },
];

const ICONS = {
  unit: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
  lesson: '<path d="M4 5h9a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z"/><path d="M16 5h4v14h-4"/>',
  activity: '<circle cx="12" cy="12" r="8"/><path d="M10 8.5l6 3.5-6 3.5z"/>',
  tool: '<path d="M4 7h16M4 12h10M4 17h7"/>',
};

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const gradeWord = (grade) => (String(grade) === "K" ? "Kindergarten" : `Grade ${grade}`);

const icon = (name) =>
  `<svg class="cc-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.tool}</svg>`;

let deps = {
  getContext: () => ({ grade: "", subject: "", wida: "3_4", units: [], lessons: [], detail: null }),
  openUnit: () => {},
  openLesson: () => {},
  openActivity: () => {},
  openTab: () => {},
  resume: () => {},
  getResume: () => null,
  getRecents: () => [],
  focusPicker: () => {},
  announce: () => {},
  startHereHost: () => null,
};

let units = null; // every unit summary, all grades and content areas
let index = null; // buildSearchIndex(units)
let loading = null; // Promise while the index loads
let loadError = "";
let palette = null; // { dialog, input, list, status, close }
let results = []; // current option model
let activeIndex = -1;
let lastQuery = "";
let lastScope = "all";

function readCache() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (!raw || !Array.isArray(raw.units) || !raw.units.length) return null;
    if (Date.now() - Number(raw.at || 0) > CACHE_TTL_MS) return null;
    return raw.units;
  } catch {
    return null;
  }
}

function writeCache(list) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), units: list }));
  } catch {
    // Private mode: the index just rebuilds next time.
  }
}

/** Load every unit once, in small batches so a school network is not hit with 36 requests at once. */
function loadAllUnits() {
  const cached = readCache();
  if (cached) {
    units = cached;
    index = buildSearchIndex(units);
    return Promise.resolve(units);
  }
  if (loading) return loading;
  loading = (async () => {
    const out = [];
    const pairs = [];
    for (const grade of GRADES) for (const subject of SUBJECTS) pairs.push([grade, subject]);
    for (let i = 0; i < pairs.length; i += 6) {
      const batch = pairs.slice(i, i + 6);
      await Promise.all(
        batch.map(async ([grade, subject]) => {
          try {
            const res = await fetch(
              `/api/bcpss/units?grade=${encodeURIComponent(grade)}&subject=${encodeURIComponent(subject)}`,
              { headers: { Accept: "application/json" } },
            );
            if (!res.ok) throw new Error(String(res.status));
            const data = await res.json();
            for (const unit of data.units || []) out.push(unit);
          } catch {
            loadError = "Some grades did not answer. Results may be incomplete.";
          }
        }),
      );
    }
    out.sort(
      (a, b) =>
        GRADES.indexOf(String(a.grade)) - GRADES.indexOf(String(b.grade)) ||
        Number(a.unit_number) - Number(b.unit_number),
    );
    if (out.length) {
      units = out;
      index = buildSearchIndex(units);
      writeCache(out);
    }
    return out;
  })();
  return loading;
}

/** Rank a short text by how well it carries the query. Higher is better; 0 means no match. */
function rank(text, query) {
  const hay = normalizeText(text);
  const needle = normalizeText(query);
  if (!needle) return 0;
  if (hay === needle) return 100;
  if (hay.startsWith(needle)) return 80;
  const at = hay.indexOf(needle);
  if (at === 0) return 80;
  if (at > 0) return 60 - Math.min(20, at);
  const words = needle.split(" ").filter(Boolean);
  if (words.length > 1 && words.every((w) => hay.includes(w))) return 40;
  return 0;
}

function lessonMatches(lesson, query) {
  const blob = [
    `lesson ${lesson.sequence}`,
    lesson.title,
    lesson.function,
    lesson.klu,
    ...(Array.isArray(lesson.essential_vocabulary) ? lesson.essential_vocabulary : []),
  ]
    .filter(Boolean)
    .join(" ");
  return rank(blob, query) || rank(lesson.title || "", query);
}

function buildResults(query, scope) {
  const ctx = deps.getContext();
  const q = String(query || "").trim();
  const out = [];

  const toolLimit = scope === "tools" ? TOOLS.length : LIMITS.tools;
  const tools = TOOLS.map((tool) => ({
    tool,
    score: q ? rank(`${tool.label} ${tool.note} ${tool.keys}`, q) : toolLimit,
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, toolLimit);
  if (scope === "tools" || !q) {
    for (const { tool } of tools) {
      out.push({
        type: "tool",
        kicker: "Teacher tool",
        title: tool.label,
        meta: tool.note,
        href: tool.href,
      });
    }
    if (scope === "tools") return out;
  }

  // Units: the whole district index when it is ready, the loaded list before that.
  let unitRows = [];
  if (q && index) {
    unitRows = searchUnits(index, q, { limit: LIMITS.units * 2 })
      .map((hit) => {
        const unit = units.find((u) => u.id === hit.unitId) || {};
        return { unit: { ...unit, ...hit }, titleRank: rank(unit.unit_title || hit.title, q) };
      })
      // A title that opens with the query beats a body match: "ratio" finds "Ratios & Rates" first.
      .sort((a, b) => b.titleRank - a.titleRank || b.unit.score - a.unit.score)
      .slice(0, LIMITS.units);
  } else if (q && Array.isArray(ctx.units) && ctx.units.length) {
    unitRows = ctx.units
      .map((unit) => ({ unit, score: rank(`${unit.unit_title} ${unit.unit_summary}`, q) }))
      .filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, LIMITS.units);
  } else if (!q) {
    unitRows = (ctx.units || []).slice(0, 4).map((unit) => ({ unit }));
  }
  for (const { unit } of unitRows) {
    const standards = Array.isArray(unit.core_standards) ? unit.core_standards.slice(0, 3) : [];
    out.push({
      type: "unit",
      kicker: `${gradeWord(unit.grade)} · ${unit.subject}`,
      title: unit.unit_title || `Unit ${unit.unit_number}`,
      meta:
        unit.id === ctx.detail?.unit?.id
          ? "Open now"
          : [unit.primary_klu, unit.activity_count ? `${unit.activity_count} activities` : "", standards.join(" ")]
              .filter(Boolean)
              .join(" · "),
      unitId: unit.unit_id || unit.unitId || unit.id,
    });
  }

  // Lesson companions and activities of the open unit.
  const lessonList = Array.isArray(ctx.lessons) ? ctx.lessons : [];
  const activityList = Array.isArray(ctx.detail?.studio?.activities) ? ctx.detail.studio.activities : [];
  if (lessonList.length) {
    const rows = lessonList
      .map((lesson) => ({ lesson, score: q ? lessonMatches(lesson, q) : 1 }))
      .filter((row) => row.score > 0)
      .sort((a, b) =>
        q ? b.score - a.score : Number(a.lesson.sequence) - Number(b.lesson.sequence),
      )
      .slice(0, q ? LIMITS.lessons : 4);
    for (const { lesson } of rows) {
      out.push({
        type: "lesson",
        kicker: `Lesson ${lesson.sequence} · this unit`,
        title: lesson.title || `Lesson ${lesson.sequence}`,
        meta: [lesson.function, lesson.klu, lesson.minutes ? `${lesson.minutes} min` : ""]
          .filter(Boolean)
          .join(" · "),
        lessonId: lesson.id,
      });
    }
  }
  if (activityList.length) {
    const rows = activityList
      .map((activity, position) => ({
        activity,
        position,
        score: q ? rank(`${activity.title} ${activity.mission} ${activity.domain}`, q) : 1,
      }))
      .filter((row) => row.score > 0)
      .sort((a, b) => (q ? b.score - a.score : a.position - b.position))
      .slice(0, q ? LIMITS.activities : 4);
    for (const { activity, position } of rows) {
      out.push({
        type: "activity",
        kicker: `${activity.domain || "Activity"} · this unit`,
        title: activity.title,
        meta: [activity.mission, activity.minutes ? `${activity.minutes} min` : ""]
          .filter(Boolean)
          .join(" · "),
        activityIndex: position,
      });
    }
  }

  // With a unit open, that unit answers first: its lessons and activities beat other units. Stable
  // sort, so the ranking inside each group is kept.
  if (ctx.detail?.unit) {
    const weight = { lesson: 0, activity: 1, unit: 2, tool: 3 };
    out.sort((a, b) => weight[a.type] - weight[b.type]);
  }
  return out;
}

function optionHtml(row, position) {
  return `<li class="cc-row" role="option" id="ccOption${position}" aria-selected="false" data-cc-index="${position}">
      <span class="cc-row__ico cc-row__ico--${esc(row.type)}" aria-hidden="true">${icon(row.type)}</span>
      <span class="cc-row__copy">
        <span class="cc-row__kicker">${esc(row.kicker || "")}</span>
        <span class="cc-row__title">${esc(row.title || "")}</span>
        ${row.meta ? `<span class="cc-row__meta">${esc(row.meta)}</span>` : ""}
      </span>
      <span class="cc-row__go" aria-hidden="true">Open</span>
    </li>`;
}

function renderPalette(query, scope) {
  if (!palette) return;
  const { list, input, status } = palette;
  results = buildResults(query, scope);
  list.innerHTML = results.map((row, position) => optionHtml(row, position)).join("");
  const count = results.length;
  const ctx = deps.getContext();
  const where = ctx.detail?.unit
    ? ` in this unit, ${gradeWord(ctx.grade)} ${ctx.subject}`
    : ctx.grade
      ? ` for ${gradeWord(ctx.grade)}`
      : "";
  if (count) {
    status.textContent = `${count} result${count === 1 ? "" : "s"}${query ? ` for “${query}”` : where}${loadError ? `. ${loadError}` : ""}`;
    activeIndex = 0;
  } else {
    status.textContent = loading
      ? "Loading every BCPSS unit…"
      : `No match for “${query}”. Try a topic (ratios), a standard (6.RP.1), a lesson number, or “tools”.`;
    activeIndex = -1;
  }
  paintActive();
}

function paintActive() {
  if (!palette) return;
  const rows = [...palette.list.querySelectorAll(".cc-row")];
  rows.forEach((row, i) => {
    const on = i === activeIndex;
    row.setAttribute("aria-selected", String(on));
    row.classList.toggle("is-active", on);
  });
  const active = rows[activeIndex];
  if (active) {
    palette.input.setAttribute("aria-activedescendant", active.id);
    active.scrollIntoView({ block: "nearest" });
  } else {
    palette.input.removeAttribute("aria-activedescendant");
  }
}

function chooseActive() {
  if (activeIndex < 0 || !results[activeIndex]) return;
  const row = results[activeIndex];
  closePalette();
  if (row.type === "unit") deps.openUnit(row.unitId);
  else if (row.type === "lesson") deps.openLesson(row.lessonId);
  else if (row.type === "activity") deps.openActivity(row.activityIndex);
  else if (row.href) window.location.assign(row.href);
}

function ensurePalette() {
  if (palette) return palette;
  const dialog = document.createElement("dialog");
  dialog.className = "cc-palette no-print";
  dialog.setAttribute("aria-labelledby", "ccPaletteTitle");
  dialog.innerHTML = `
    <div class="cc-palette__panel">
      <div class="cc-palette__bar">
        <span class="cc-palette__mark" aria-hidden="true">${icon("tool")}</span>
        <label class="visually-hidden" for="ccPaletteInput">Search units, lessons, activities and teacher tools</label>
        <input
          id="ccPaletteInput"
          class="cc-palette__input"
          type="search"
          role="combobox"
          autocomplete="off"
          spellcheck="false"
          aria-expanded="true"
          aria-controls="ccPaletteList"
          aria-autocomplete="list"
          placeholder="Search a unit, lesson, activity or tool…"
        />
        <button type="button" class="cc-palette__close" data-cc-close aria-label="Close search">Close</button>
      </div>
      <p id="ccPaletteTitle" class="cc-palette__status" role="status" aria-live="polite"></p>
      <ul id="ccPaletteList" class="cc-palette__list" role="listbox" aria-label="Search results"></ul>
      <p class="cc-palette__tips">
        <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
        <span><kbd>Enter</kbd> open</span>
        <span><kbd>Esc</kbd> close</span>
        <span class="cc-palette__scope">Searching every grade and content area</span>
      </p>
    </div>`;
  document.body.append(dialog);
  const input = dialog.querySelector("#ccPaletteInput");
  const list = dialog.querySelector("#ccPaletteList");
  const status = dialog.querySelector("#ccPaletteTitle");

  input.addEventListener("input", () => {
    lastQuery = input.value;
    renderPalette(lastQuery, lastScope);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || (event.ctrlKey && event.key === "n")) {
      event.preventDefault();
      if (!results.length) return;
      activeIndex = (activeIndex + 1) % results.length;
      paintActive();
    } else if (event.key === "ArrowUp" || (event.ctrlKey && event.key === "p")) {
      event.preventDefault();
      if (!results.length) return;
      activeIndex = (activeIndex - 1 + results.length) % results.length;
      paintActive();
    } else if (event.key === "Enter") {
      event.preventDefault();
      chooseActive();
    } else if (event.key === "Home" && !input.value) {
      activeIndex = 0;
      paintActive();
    } else if (event.key === "End" && !input.value) {
      activeIndex = results.length - 1;
      paintActive();
    }
  });
  list.addEventListener("click", (event) => {
    const row = event.target.closest("[data-cc-index]");
    if (!row) return;
    activeIndex = Number(row.dataset.ccIndex);
    chooseActive();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closePalette();
  });
  dialog.querySelector("[data-cc-close]").addEventListener("click", closePalette);
  dialog.addEventListener("close", () => {
    palette.returnFocus?.focus?.({ preventScroll: true });
  });

  palette = { dialog, input, list, status, returnFocus: null };
  return palette;
}

export function openPalette({ query = "", scope = "all" } = {}) {
  ensurePalette();
  lastScope = scope;
  palette.returnFocus = document.activeElement;
  if (!palette.dialog.open) palette.dialog.showModal();
  palette.input.value = query;
  lastQuery = query;
  renderPalette(query, scope);
  palette.input.focus();
  palette.input.select();
  if (!units && !loading) {
    loadAllUnits().then(() => {
      if (palette?.dialog.open) renderPalette(palette.input.value, lastScope);
    });
  }
  deps.announce("Search open. Type to find a unit, lesson, activity or tool.");
}

export function closePalette() {
  if (palette?.dialog?.open) palette.dialog.close();
}

// ── Start here rail ────────────────────────────────────────────────────────

function recentsHtml() {
  const recents = deps.getRecents?.() || [];
  if (!recents.length) return "";
  return `<div class="cc-start__recents" role="group" aria-label="Recently opened units">
      <span class="cc-start__recents-label">Jump back in</span>
      ${recents
        .map(
          (unit) => `<button type="button" class="cc-recent" data-cc-recent="${esc(unit.unitId)}" aria-label="Open ${esc(unit.label)}">
            <span class="cc-recent__grade">${esc(unit.shortGrade)}</span>
            <span class="cc-recent__title">${esc(unit.title)}</span>
          </button>`,
        )
        .join("")}
    </div>`;
}

const TILE_ART = {
  pick: '<path d="M4 6h7l2 3h7v10H4z"/><path d="M9 14h6"/>',
  find: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.2-4.2"/>',
  year: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v18M15 6v18"/>',
  tools: '<path d="M4 7h16M4 12h10M4 17h7"/><circle cx="18" cy="16" r="2"/>',
};

const tile = ({ art, kicker, title, note, action, attrs, href }) =>
  href
    ? `<a class="cc-tile" href="${esc(href)}" ${attrs || ""}>
        <span class="cc-tile__art" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TILE_ART[art]}</svg></span>
        <span class="cc-tile__kicker">${esc(kicker)}</span>
        <span class="cc-tile__title">${esc(title)}</span>
        <span class="cc-tile__note">${esc(note)}</span>
        <span class="cc-tile__go">${esc(action)}<span aria-hidden="true"> →</span></span>
      </a>`
    : `<button type="button" class="cc-tile" ${attrs || ""}>
        <span class="cc-tile__art" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TILE_ART[art]}</svg></span>
        <span class="cc-tile__kicker">${esc(kicker)}</span>
        <span class="cc-tile__title">${esc(title)}</span>
        <span class="cc-tile__note">${esc(note)}</span>
        <span class="cc-tile__go">${esc(action)}<span aria-hidden="true"> →</span></span>
      </button>`;

export function renderStartHere(host) {
  if (!host) return;
  const resume = deps.getResume();
  host.innerHTML = `
    <section class="cc-start" aria-labelledby="ccStartTitle">
      <div class="cc-start__head">
        <p class="cc-start__eyebrow">Start here</p>
        <h2 id="ccStartTitle" class="cc-start__title">Find the right activity in seconds</h2>
        <p class="cc-start__lead">Search every BCPSS unit, lesson companion, activity, and teacher tool. Or take one of the four paths below.</p>
      </div>
      ${recentsHtml()}
      <button type="button" class="cc-search" data-cc-open aria-keyshortcuts="Control+K Meta+K">
        <span class="cc-search__ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.3-4.3"/></svg></span>
        <span class="cc-search__text">Search units, lessons, activities, tools</span>
        <span class="cc-search__keys" aria-hidden="true"><kbd>⌘</kbd><kbd>K</kbd></span>
      </button>
      ${
        resume
          ? `<p class="cc-start__resume">
              <span class="cc-start__resume-label">Last time: <strong>${esc(resume.label)}</strong></span>
              <button type="button" class="cc-start__resume-btn" data-cc-resume>Resume this lesson</button>
            </p>`
          : ""
      }
      <div class="cc-start__tiles">
        ${tile({
          art: "pick",
          kicker: "Step 1–2",
          title: "Open a unit",
          note: "Pick a grade and content area, then a unit. Nine grades, four content areas.",
          action: "Choose grade",
          attrs: 'data-cc-focus-picker',
        })}
        ${tile({
          art: "find",
          kicker: "Activity",
          title: "Find a lesson activity",
          note: "Search an activity by name, skill, or the lesson it belongs to.",
          action: "Search activities",
          attrs: 'data-cc-scope="activities"',
        })}
        ${tile({
          art: "year",
          kicker: "Plan",
          title: "Map the year",
          note: "See every unit in sequence, with pacing and language moves.",
          action: "Open Year Pathways",
          href: "/bcpss-teachers/pathways/",
        })}
        ${tile({
          art: "tools",
          kicker: "Tool shelf",
          title: "Teacher tools",
          note: "Writing Lab, WIDA Practice, Family Guides, Small Groups, and more.",
          action: "Browse tools",
          attrs: 'data-cc-scope="tools"',
        })}
      </div>
      <p class="cc-start__hint">
        Works with the keyboard: <kbd>⌘K</kbd> / <kbd>Ctrl</kbd>+<kbd>K</kbd> to search,
        <kbd>/</kbd> anywhere on the page, <kbd>?</kbd> for all shortcuts.
        <button type="button" class="cc-start__help" data-cc-help>Keyboard shortcuts</button>
      </p>
    </section>`;

  host.hidden = false;
  if (host.dataset.ccBound === "1") return;
  host.dataset.ccBound = "1";
  host.addEventListener("click", (event) => {
    if (event.target.closest("[data-cc-open]")) {
      openPalette();
      return;
    }
    if (event.target.closest("[data-cc-help]")) {
      openShortcutHelp();
      return;
    }
    if (event.target.closest("[data-cc-resume]")) {
      deps.resume();
      return;
    }
    if (event.target.closest("[data-cc-focus-picker]")) {
      deps.focusPicker();
      return;
    }
    const recent = event.target.closest("[data-cc-recent]");
    if (recent) {
      deps.openUnit(recent.dataset.ccRecent);
      return;
    }
    const scope = event.target.closest("[data-cc-scope]");
    if (scope) openPalette({ scope: scope.dataset.ccScope });
  });
}

export function hideStartHere(host) {
  if (!host) return;
  host.hidden = true;
  host.replaceChildren();
}

// ── Keyboard help ──────────────────────────────────────────────────────────

const SHORTCUTS = [
  ["⌘K", "Ctrl+K", "Search every unit, lesson, activity, and tool"],
  ["/", "/", "Same search, from anywhere on the page"],
  ["?", "?", "This shortcut list"],
  ["Alt+1…7", "Alt+1…7", "Jump to a studio tab (Studio, Plan, Overview, Words, Reading, Create, Family)"],
  ["↑ ↓", "↑ ↓", "Move through search results"],
  ["Enter", "Enter", "Open the highlighted result"],
  ["Esc", "Esc", "Close a panel or leave board mode"],
];

export function openShortcutHelp() {
  let host = document.querySelector("#ccHelp");
  if (!host) {
    host = document.createElement("dialog");
    host.id = "ccHelp";
    host.className = "cc-help no-print";
    host.setAttribute("aria-labelledby", "ccHelpTitle");
    document.body.append(host);
  }
  host.innerHTML = `
    <form method="dialog" class="cc-help__panel">
      <div class="cc-help__head">
        <h2 id="ccHelpTitle">Keyboard shortcuts</h2>
        <button type="submit" class="cc-help__close" aria-label="Close keyboard shortcuts">Close</button>
      </div>
      <dl class="cc-help__list">
        ${SHORTCUTS.map(
          ([mac, win, what]) => `<div>
            <dt><kbd>${esc(mac)}</kbd>${win && win !== mac ? `<span class="cc-help__win"> or <kbd>${esc(win)}</kbd></span>` : ""}</dt>
            <dd>${esc(what)}</dd>
          </div>`,
        ).join("")}
      </dl>
      <p class="cc-help__foot">Every action here also has a button on the page. Nothing needs a shortcut.</p>
    </form>`;
  if (!host.open) host.showModal();
}

// ── Wiring ─────────────────────────────────────────────────────────────────

export function initCommandCenter(options = {}) {
  deps = { ...deps, ...options };
  const host = deps.startHereHost();
  if (host) renderStartHere(host);

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const typing =
      target instanceof Element &&
      (/^(input|textarea|select)$/i.test(target.tagName) || target.isContentEditable);
    if ((event.metaKey || event.ctrlKey) && String(event.key).toLowerCase() === "k") {
      event.preventDefault();
      openPalette();
      return;
    }
    if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      openPalette();
      return;
    }
    if (event.key === "?" && !typing) {
      event.preventDefault();
      openShortcutHelp();
      return;
    }
    if (event.altKey && /^[1-7]$/.test(event.key)) {
      const next = TAB_ORDER[Number(event.key) - 1];
      const button = document.querySelector(`#tab-${next}`);
      if (button && !button.disabled) {
        event.preventDefault();
        deps.openTab(next);
      }
    }
  });

  // Warm the index after first paint so the first ⌘K is instant, without blocking the page.
  const warm = () => {
    if (!units && !loading) loadAllUnits();
  };
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(warm, { timeout: 4000 });
  else window.setTimeout(warm, 2500);

  return { openPalette, closePalette, openShortcutHelp };
}

export { gradeWord };
