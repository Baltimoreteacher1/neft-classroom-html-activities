// BCPSS Teachers: the activities, lessons, writing, routines, quick tools and printables of one unit.
// The sections are all drawn into one panel; the page's tabs (unit-views.js) show one at a time.
import {
  activityItem,
  lessonItem,
  printableItem,
  studioItem,
  writingItem,
} from "../shared/class-platform/bcpss-assignments.js";
import {
  anchorChartEnabled,
  buildAnchorChart,
  MAX_STAGE,
} from "../shared/bcpss/anchor-chart.mjs";
import {
  dinnerTablePromptsEnabled,
} from "../shared/bcpss/dinner-table-prompts.mjs";
import { buildSubPlan, subPlanEnabled } from "../shared/bcpss/sub-plan.mjs";
import {
  caseFileEnabled,
  setLocalOverride as setCaseFileOverride,
} from "../shared/bcpss/case-file.mjs";
import {
  accessBridgeEnabled,
  BRIDGE_DISCLAIMER,
  buildAccessBridge,
} from "../shared/bcpss/access-bridge.mjs";
import { buildTips, MAX_TIP_CHARS } from "../shared/bcpss-family-tips.js";
import { openAssignDialog } from "./assign-dialog.js";
import {
  cognateLensFlag,
  fadingFramesFlag,
  languageMovePassportFlag,
  languageSnapshotFlag,
  listeningLadderFlag,
  lookForsCardFlag,
  strongerAndClearerFlag,
  whyThatsTricky,
  wordReturnFlag,
} from "./language-studio/studio-kinds/_flags.js";
import {
  isSayItBackEnabled,
  setLocalOverride,
} from "./language-studio/studio-kinds/say_it_back.js";
import { anchorChartDoc, openPrint, subPlanDoc } from "./companion/companion-print.js";
import { openDinnerTableSheet } from "./dinner-table-sheet.js";
import { tipRow } from "./family-tips.js";
import { renderSnapshotPanel } from "./language-studio/snapshot-teacher-view.js";
import { bindRoutines, routinesSection } from "./routines/section.js";

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const DOMAINS = ["Listening", "Speaking", "Reading", "Writing", "Vocabulary", "Game"];

const KIND_LABELS = {
  dictogloss: "Dictogloss",
  match: "Vocab Match",
  word_sort: "Word Sort",
  clue_game: "Clue Detective",
  read_annotate: "Close Reading",
  talk_cards: "Partner Talk",
  info_gap: "Info Gap",
  sequence: "Sequencing",
  cloze: "Cloze Passage",
  unscramble: "Sentence Builder",
  sentence_combine: "Sentence Combining",
  error_analysis: "Error Detective",
  write_scaffold: "Guided Writing",
  listen_and_show: "Listen & Show",
  quiz: "Quick Check",
  flash_retrieval: "Flash Retrieval",
  sentence_xray: "Sentence X-Ray",
  speak_and_record: "Speak & Record",
  exit_check: "Exit Check",
  point_and_say: "Point & Say",
  tpr_cards: "TPR Action Cards",
  home_language_bridge: "Home Language Bridge",
  cognate_detective: "Cognate Detective",
  morph_lab: "Word Parts Lab",
  paragraph_builder: "Paragraph Builder",
  mission_escape: "Mission Escape",
  secret_word: "Secret Word",
  talk_dice: "Roll and Talk",
  sentence_bridge: "Sentence Bridge",
  picture_reveal: "What Is Hiding?",
};

// The lesson sets are drafts written for this site, so the page never says a publisher checked them.
const LESSON_NOTE =
  "These short language lessons are extra support. Each one names the curriculum lesson it goes with. Teach it before or beside that lesson, and follow your own pacing guide for dates.";

const WIDA_LABELS = {
  "1_2": "L1–2 Starter",
  "3_4": "L3–4 Core",
  "5_6": "L5–6 Stretch",
};

// Categorized TpT-grade printable pack. `teacher: true` parts are NEVER offered as student assignments.
const RESOURCE_GROUPS = [
  {
    id: "packets",
    title: "For students",
    note: "Copy and hand out.",
    items: [
      {
        part: "book",
        title: "Student Activity Book",
        note: "Every activity in the unit, with word banks and sentence frames.",
      },
      {
        part: "writing",
        title: "Writing Lab Packet",
        note: "The Writing Lab steps on paper.",
        needsWriting: true,
      },
    ],
  },
  {
    id: "displays",
    title: "For your wall or board",
    note: "Post these or project them.",
    items: [
      {
        part: "wall",
        title: "Word Wall Strips",
        note: "Large-print words with meanings and pictures.",
      },
      {
        part: "poster",
        title: "Mentor Sentence Poster",
        note: "The unit's model sentence, color-coded by part.",
      },
      {
        part: "strips",
        title: "Sentence Strips",
        note: "Sentence frames for desks or a pocket chart.",
      },
    ],
  },
  {
    id: "centers",
    title: "For centers and partners",
    note: "Cut out and use in small groups.",
    items: [
      {
        part: "cards",
        title: "Vocabulary Flashcards",
        note: "Two-sided cards with examples and Spanish.",
      },
      {
        part: "bingo",
        title: "Vocabulary Bingo",
        note: "Six student boards and a call sheet.",
      },
      {
        part: "talk",
        title: "Partner Talk Cards",
        note: "Conversation cards for two or three students.",
      },
    ],
  },
  {
    id: "teacher",
    title: "For you: keys and plans",
    note: "Teacher only. Students are never sent these.",
    items: [
      {
        part: "key",
        title: "Unit Answer Key",
        note: "Answers, sample responses and what to look for.",
        teacher: true,
      },
      {
        part: "packet",
        title: "Unit Overview & Plan",
        note: "One page: standards, goals and WIDA alignment.",
        teacher: true,
      },
      {
        part: "writing-key",
        title: "Writing Lab Teacher Guide",
        note: "Model writing, answers and a rubric for each level.",
        teacher: true,
        needsWriting: true,
      },
    ],
  },
];

// Domain glyphs (colour + shape + word, never colour alone) and the Atlas tool art used as row thumbnails.
const ICON_PATHS = {
  listening: '<path d="M6 9a6 6 0 0 1 0 6M10 6a10 10 0 0 1 0 12M14 3a14 14 0 0 1 0 18"/>',
  reading: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/>',
  speaking: '<path d="M4 5h16v10H10l-4 4v-4H4z"/>',
  writing: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  vocabulary: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  game: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/>',
};
const TOOL_ART = {
  listening: "tool-playlist",
  reading: "tool-organizer",
  speaking: "tool-frames",
  writing: "tool-scaffold",
  vocabulary: "tool-cards",
  game: "tool-game",
};
const domainIcon = (domain) =>
  `<svg class="stt-dom-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[String(domain).toLowerCase()] || ICON_PATHS.game}</svg>`;
const toolThumb = (domain) =>
  `<img class="stt-thumb" src="/access-practice-lab/pictures/atlas/${TOOL_ART[String(domain).toLowerCase()] || "tool-activity"}.svg" alt="" width="96" height="60" loading="lazy" decoding="async" />`;

const widaOf = (level, wida) => (level ? level.slice(1) : wida);

/** Item maker for one assignable thing on the shelf, read from the data-* of its button or checkbox. */
function makerFor(d, unitId, wida) {
  switch (d.kind) {
    case "su":
      return (level) => studioItem(unitId, { level });
    case "wl":
      return (level) => writingItem(unitId, { level });
    case "sa":
      return (level) => activityItem(unitId, Number(d.index), { title: d.title, level });
    case "ls":
      return (level) => lessonItem(d.lesson, { title: d.title, level });
    default:
      return (level) => printableItem(unitId, d.part, widaOf(level, wida), { title: d.title });
  }
}

const assignAttrs = (attrs) =>
  Object.entries(attrs)
    .map(([k, v]) => `data-${k}="${esc(v)}"`)
    .join(" ");

const assignBtn = (label, attrs, cls = "") =>
  `<button type="button" class="stt-assign ${cls}" data-assign ${assignAttrs(attrs)}>${esc(label)}</button>`;

const studioUrl = (unitId, wida, index) => {
  const params = new URLSearchParams({ unit: unitId, level: `l${wida}` });
  if (index) params.set("a", String(index));
  return `/bcpss-teachers/language-studio/?${params}`;
};

const lessonContextUrl = (unitId, lessonId, wida) => {
  const params = new URLSearchParams({ unit: unitId, lesson: lessonId, tab: "studio", wida });
  return `/bcpss-teachers/?${params}`;
};

const exportUrl = (unitId, part, format, wida) =>
  `/api/bcpss/export/${encodeURIComponent(unitId)}?format=${format}&part=${part}&wida=${wida}${format === "html" ? "" : "&download=1"}`;

function writingLabCard(detail, wida) {
  const w = detail.writing;
  if (!w) return "";
  const href = `/bcpss-teachers/writing-lab/?unit=${encodeURIComponent(detail.unit.id)}&level=l${wida}`;
  return `
      <section class="stt-hero stt-hero--writing" data-section="writing" aria-labelledby="sttWlH">
        <div>
          <h3 id="sttWlH">Writing Lab · ${esc(w.title)}</h3>
          <p>${esc(w.prompt[`l${wida}`] || w.prompt.l3_4)}</p>
          <p>Seven steps from The Writing Revolution, at the support level you chose:</p>
          <ol class="stt-steps"><li>Notes</li><li>Because · But · So</li><li>Expansion</li><li>Appositives</li><li>Clue words</li><li>Outline</li><li>Draft and revise</li></ol>
          <label class="stt-say-it-back"><input type="checkbox" id="sttStrongerClearer" class="stt-check" ${strongerAndClearerFlag.isEnabled() ? "checked" : ""} /> Revise step: show the partner-feedback protocol and what changed since draft 1 (saved on this device)</label>
        </div>
        <div class="stt-hero-actions">
          <a class="stt-launch" href="${href}">Open Writing Lab</a>
          <a class="stt-launch stt-launch--twr" data-twr-button href="${href}&amp;step=bbs" aria-label="TWR sentence strategies: Writing Revolution practice for ${esc(w.title)}">TWR sentence strategies</a>
          ${assignBtn("Assign Writing Lab", { kind: "wl" })}
          <div class="stt-hero-exports">
            <a class="stt-print" href="${exportUrl(detail.unit.id, "writing", "html", wida)}" target="_blank" rel="noopener">Print</a>
            <a class="stt-print" href="${exportUrl(detail.unit.id, "writing", "pdf", wida)}" target="_blank" rel="noopener">PDF</a>
            <a class="stt-print" href="${exportUrl(detail.unit.id, "writing", "docx", wida)}" download>Word (.docx)</a>
          </div>
        </div>
      </section>`;
}

function activityLessonLinks(activity, unitId, wida, lessonById) {
  const resolved = (activity.lessons || [])
    .map((link) => {
      const lesson = lessonById.get(link.id);
      if (!lesson) return null;
      return { link, lesson };
    })
    .filter(Boolean);
  if (!resolved.length) return "";
  const items = resolved
    .map(({ link, lesson }) => {
      const objective = lesson.language_objective || {};
      const skill = objective.function || lesson.function || objective.klu || lesson.klu || "";
      const concept = lesson.content_objective || lesson.concept || "";
      const terms = link.terms || [];
      const signal =
        link.how === "uses"
          ? "Exact activity named in lesson companion"
          : link.how === "terms"
            ? "Shared lesson vocabulary"
            : "Topic similarity · review fit before assigning";
      const standards = Array.isArray(lesson.standards) ? lesson.standards : [];
      return `
      <li class="stt-activity-map__item">
        <a href="${lessonContextUrl(unitId, lesson.id, wida)}">Lesson ${esc(lesson.sequence)} · ${esc(lesson.title)}</a>
        ${skill ? `<small><b>Lesson skill:</b> ${esc(skill)}</small>` : ""}
        ${terms.length ? `<small><b>Matched concept terms:</b> ${terms.map(esc).join(", ")}</small>` : concept ? `<small><b>Lesson concept:</b> ${esc(concept)}</small>` : ""}
        ${standards.length ? `<small><b>Standard:</b> ${standards.map(esc).join(", ")}</small>` : ""}
        <small class="stt-activity-map__signal">Supplemental link · ${signal}</small>
      </li>`;
    })
    .join("");
  const count = resolved.length;
  const numbers = resolved
    .map(({ lesson }) => Number(lesson.sequence))
    .sort((a, b) => a - b)
    .join(", ");
  return `<details class="stt-activity-links"><summary>Goes with lesson${count === 1 ? "" : "s"} ${numbers}</summary><ul class="stt-activity-map" aria-label="Lessons, skills, and concepts for ${esc(activity.title)}">${items}</ul></details>`;
}


function printMenu(title, unitId, part, wida) {
  const link = (fmt, label, extra) =>
    `<a href="${exportUrl(unitId, part, fmt, wida)}" ${extra} aria-label="${label} ${esc(title)}">${label}</a>`;
  return `<details class="stt-more"><summary aria-label="Print or download ${esc(title)}">Print</summary><div class="stt-more__menu">${link("html", "Print", 'target="_blank" rel="noopener"')}${link("pdf", "PDF", 'target="_blank" rel="noopener"')}${link("docx", "Word", "download")}</div></details>`;
}

/** One activity as a card. Shared by the unit library and the selected-lesson shelf. */
function activityCard(a, i, unitId, wida, lessonById, { related = "" } = {}) {
  const pick = { kind: "sa", index: i + 1, title: a.title };
  const domain = String(a.domain || "game");
  const kindLabel = KIND_LABELS[a.kind] || a.kind || "";
  const lessonIds = (a.lessons || []).map((l) => l.id).join(" ");
  const searchBlob = `${a.title} ${a.mission} ${a.domain} ${kindLabel} ${a.grouping}`.toLowerCase();
  return `
    <li class="stt-card stt-row--${esc(domain.toLowerCase())}" data-domain="${esc(a.domain)}" data-grouping="${esc(a.grouping)}" data-lessons="${esc(lessonIds)}" data-search="${esc(searchBlob)}">
      <div class="stt-card__top">
        <span class="stt-card__dom">${domainIcon(domain)}${esc(domain)}</span>
        <label class="stt-card__pick"><input type="checkbox" class="stt-check" data-pick ${assignAttrs(pick)} aria-label="Select ${esc(a.title)}" /></label>
      </div>
      <h4 class="stt-card__title">${esc(a.title)}</h4>
      <p class="stt-card__meta">${[kindLabel, `${a.minutes} min`, a.grouping].filter(Boolean).map(esc).join(" · ")}</p>
      <p class="stt-card__mission">${esc(a.mission)}</p>
      ${related ? `<p class="stt-card__why">${esc(related)}</p>` : activityLessonLinks(a, unitId, wida, lessonById)}
      <div class="stt-card__actions">
        <a class="stt-play" href="${studioUrl(unitId, wida, i + 1)}" aria-label="Open ${esc(a.title)}">Open</a>
        ${assignBtn("Assign", pick)}
        ${printMenu(a.title, unitId, `activity-${i + 1}`, wida)}
      </div>
    </li>`;
}

function resourceCard(r, unitId, wida) {
  const assign = r.teacher ? "" : assignBtn("Assign", { kind: "pr", part: r.part, title: r.title });
  return `
    <li class="stt-res${r.teacher ? " stt-res--teacher" : ""}" data-part="${esc(r.part)}">
      <b>${esc(r.title)}</b>
      <span>${esc(r.note)}</span>
      <div class="stt-res__actions">
        <a href="${exportUrl(unitId, r.part, "html", wida)}" target="_blank" rel="noopener" data-res-part="${esc(r.part)}" data-res-fmt="html" aria-label="Print ${esc(r.title)}">Print</a>
        <a href="${exportUrl(unitId, r.part, "pdf", wida)}" target="_blank" rel="noopener" data-res-part="${esc(r.part)}" data-res-fmt="pdf" aria-label="PDF ${esc(r.title)}">PDF</a>
        <a href="${exportUrl(unitId, r.part, "docx", wida)}" download data-res-part="${esc(r.part)}" data-res-fmt="docx" aria-label="Word ${esc(r.title)}">Word</a>
        ${assign}
      </div>
    </li>`;
}

function renderPrintPack(detail, wida) {
  const hasWriting = Boolean(detail?.writing);
  const groups = RESOURCE_GROUPS.map((g) => {
    const items = g.items.filter((it) => !it.needsWriting || hasWriting);
    if (!items.length) return "";
    return `
      <div class="stt-res-group">
        <div class="stt-res-group__head">
          <h4>${esc(g.title)}</h4>
          <p>${esc(g.note)}</p>
        </div>
        <ul class="stt-res-grid">${items.map((r) => resourceCard(r, detail.unit.id, wida)).join("")}</ul>
      </div>`;
  }).join("");
  return `
    <div class="stt-pack-bar">
      <div>
        <h3 id="sttResH" class="stt-h">Ready to print</h3>
        <p class="stt-pack-sub">Letter-size pages. Word files can be edited.</p>
      </div>
      <div class="stt-pack-level" role="group" aria-label="Choose WIDA level for printables">
        <span class="stt-pack-level__label">Support level for printing:</span>
        ${["1_2", "3_4", "5_6"]
          .map(
            (lvl) =>
              `<button type="button" class="stt-pack-lvl" data-pack-wida="${lvl}" aria-pressed="${String(lvl === wida)}">${esc(WIDA_LABELS[lvl])}</button>`,
          )
          .join("")}
      </div>
    </div>
    ${groups}`;
}

const selectControls = (scope) => `
    <label class="stt-pick"><input type="checkbox" data-pick-all="${scope}" /> Select all</label>
    <button type="button" class="stt-assign stt-assign--solid" data-assign-selected="${scope}" disabled>Assign selected</button>`;

const toolbar = (headingId, heading, scope) => `
  <div class="stt-bar">
    <h3 id="${headingId}" class="stt-h">${heading}</h3>
    ${selectControls(scope)}
  </div>`;

/** Teach, student view, assign and print for one lesson. Shared by the lesson card and the list of lessons. */
function lessonActions(l, unitId, wida, pick) {
  const href = `/bcpss-teachers/language-studio/?unit=${encodeURIComponent(unitId)}&lesson=${encodeURIComponent(l.id)}&view=student&level=l${wida}`;
  const teacherHref = `/bcpss-teachers/language-studio/?unit=${encodeURIComponent(unitId)}&lesson=${encodeURIComponent(l.id)}&level=l${wida}`;
  const lessonExport = (format) =>
    `/api/bcpss/lessons/${encodeURIComponent(l.id)}/export?format=${format}&level=l${wida}&part=lesson${format === "html" ? "" : "&download=1"}`;
  return `<div class="stt-actions">
        <a class="stt-play" href="${teacherHref}" aria-label="Teach ${esc(l.title)}">Teach</a>
        <a class="stt-print" href="${href}" aria-label="Student view of ${esc(l.title)}">Student view</a>
        ${assignBtn("Assign", pick)}
        <details class="stt-more"><summary aria-label="Print or download ${esc(l.title)}">Print</summary><div class="stt-more__menu">
          <a href="${lessonExport("html")}" target="_blank" rel="noopener" aria-label="Print ${esc(l.title)}">Print</a>
          <a href="${lessonExport("pdf")}" target="_blank" rel="noopener" aria-label="PDF ${esc(l.title)}">PDF</a>
          <a href="${lessonExport("docx")}" download aria-label="Word ${esc(l.title)}">Word</a>
        </div></details>
      </div>`;
}

const lessonPick = (l) => ({ kind: "ls", lesson: l.id, title: l.title });

function lessonRow(l, unitId, wida) {
  const pick = lessonPick(l);
  return `
    <li class="stt-row stt-row--pick">
      <input type="checkbox" class="stt-check" data-pick ${assignAttrs(pick)} aria-label="Select ${esc(l.title)}" />
      <span class="stt-num" aria-hidden="true">${esc(l.sequence)}</span>
      <div class="stt-main">
        <b>${esc(l.title)}</b>
        <span>${esc(l.function)}</span>
        ${l.core_lesson ? `<small class="stt-meta">Goes with ${esc(l.core_lesson)}</small>` : ""}
        <small class="stt-meta">${esc(l.klu)} · ${esc(l.minutes)} min</small>
      </div>
      ${lessonActions(l, unitId, wida, pick)}
    </li>`;
}

/** The lesson's own activities, in teaching order. Each one opens in the student view at that step. */
function lessonSteps(lesson, unitId, wida) {
  const steps = lesson.steps || [];
  if (!steps.length) return "";
  const href = (i) =>
    `/bcpss-teachers/language-studio/?unit=${encodeURIComponent(unitId)}&lesson=${encodeURIComponent(lesson.id)}&view=student&step=${i + 1}&level=l${wida}`;
  return `<h4 class="stt-lesson__acts">Activities made for this lesson (${steps.length})</h4>
      <ol class="stt-steps">${steps
        .map(
          (s, i) => `<li><a href="${href(i)}"><b>${esc(s.title)}</b><small>${esc(s.domain)}${s.minutes ? ` · ${esc(s.minutes)} min` : ""}</small><span>${esc(s.mission)}</span></a></li>`,
        )
        .join("")}</ol>`;
}

/** The lesson chosen in the dropdown: what it is, how to teach it, then its activities. */
function lessonCard(lesson, { unitId, wida, total, rows, count }) {
  const standards = Array.isArray(lesson.standards) ? lesson.standards : [];
  const fact = (label, value) => (value ? `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>` : "");
  return `
    <section class="stt-related" data-section-group="activities" aria-labelledby="sttRelatedH">
      <div class="stt-lesson">
        <div class="stt-lesson__text">
          <p class="stt-related__kicker">Lesson ${esc(lesson.sequence)}${total ? ` of ${total}` : ""}${lesson.minutes ? ` · ${esc(lesson.minutes)} min` : ""}</p>
          <h3 id="sttRelatedH">${esc(lesson.title)}</h3>
          <dl class="stt-lesson__facts">
            ${fact("Goes with", lesson.core_lesson)}
            ${fact("Students will", (lesson.content_objective || "").replace(/^Students (will )?/, "").replace(/\.$/, ""))}
            ${fact("Language goal", lesson.function)}
            ${fact("Words", (lesson.vocab || []).join(", "))}
            ${fact("Standards", standards.join(", "))}
          </dl>
        </div>
        ${lessonActions(lesson, unitId, wida, lessonPick(lesson))}
      </div>
      ${lessonSteps(lesson, unitId, wida)}
      <h4 class="stt-lesson__acts">More practice from this unit${count ? ` (${count})` : ""}</h4>
      ${rows ? `<ol class="stt-list stt-grid stt-grid--related">${rows}</ol>` : `<p class="stt-related__empty">The unit's extra activities do not match this lesson closely. You can still open them all below.</p>`}
      <p class="stt-provenance" role="note">${LESSON_NOTE}</p>
    </section>`;
}

/**
 * Dinner-Table Prompts card: a one-page printable family sheet and the text-message versions of the
 * unit's 3 selected prompts (reusing the established family-tips copy-button pattern and CSS — see
 * family-tips.js / family-tips.css — rather than inventing a new one). Behind `bcpss_dinner_table_prompts`
 * (default off, ships dark); renders nothing when the flag is off or the unit has no selected prompts yet.
 */
export function fillDinnerPromptsCard(host, detail, flagOverride) {
  if (!host) return;
  const items = detail?.family_card?.dinner_table_prompts?.items;
  if (!dinnerTablePromptsEnabled(flagOverride) || !Array.isArray(items) || !items.length) {
    host.replaceChildren();
    return;
  }
  const hero = document.createElement("section");
  hero.className = "stt-hero";
  hero.setAttribute("aria-labelledby", "sttDinnerH");
  const copy = document.createElement("div");
  copy.innerHTML = `<h3 id="sttDinnerH">Dinner-table questions</h3><p>Three questions about this unit for families to talk about at home, in English and Spanish.</p>`;
  const actions = document.createElement("div");
  actions.className = "stt-hero-actions";
  const printBtn = document.createElement("button");
  printBtn.type = "button";
  printBtn.className = "stt-launch";
  printBtn.textContent = "Print family sheet";
  printBtn.addEventListener("click", () => openDinnerTableSheet(detail.unit, items));
  actions.append(printBtn);
  hero.append(copy, actions);

  const smsTips = buildTips({ talk: items }).filter((t) => t.kind === "ask");
  const extra = [];
  if (smsTips.length) {
    const label = document.createElement("p");
    label.className = "bh-muted";
    label.style.margin = "0.4rem 0 0";
    label.textContent = `Text-message versions (${smsTips.length} of ${items.length} fit the ${MAX_TIP_CHARS}-character limit in both languages) — copy one and send it from your own phone:`;
    const live = document.createElement("p");
    live.className = "visually-hidden";
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    const ul = document.createElement("ul");
    ul.className = "bh-tips";
    for (const tip of smsTips) ul.append(tipRow(tip, live));
    extra.push(label, ul, live);
  }
  host.replaceChildren(hero, ...extra);
}

/** One-tap print card, shared shape for Sub Plan Mode and Anchor Chart Builder. */
function fillPrintCard(
  host,
  { titleId, title, description, buttonLabel, build, print },
) {
  if (!host) return;
  const data = build();
  if (!data) {
    host.replaceChildren();
    return;
  }
  const hero = document.createElement("section");
  hero.className = "stt-hero";
  hero.setAttribute("aria-labelledby", titleId);
  const copy = document.createElement("div");
  copy.innerHTML = `<h3 id="${titleId}">${esc(title)}</h3><p>${esc(description)}</p>`;
  const actions = document.createElement("div");
  actions.className = "stt-hero-actions";
  const printBtn = document.createElement("button");
  printBtn.type = "button";
  printBtn.className = "stt-launch";
  printBtn.textContent = buttonLabel;
  printBtn.addEventListener("click", () => print(data));
  actions.append(printBtn);
  hero.append(copy, actions);
  host.replaceChildren(hero);
}

/** Sub Plan Mode card: one tap prints a self-running sub plan from the unit's real lesson_arc.
 * Behind `bcpss_sub_plan_mode` (default off, ships dark). */
export function fillSubPlanCard(host, detail, flagOverride) {
  if (!host) return;
  if (!subPlanEnabled(flagOverride)) {
    host.replaceChildren();
    return;
  }
  fillPrintCard(host, {
    titleId: "sttSubPlanH",
    title: "Sub plan",
    description:
      "One page a substitute can follow without knowing the unit.",
    buttonLabel: "Print the sub plan",
    build: () => buildSubPlan(detail),
    print: (plan) => openPrint(subPlanDoc(plan), `sub-plan-${detail.unit.id}.html`),
  });
}

/** Anchor Chart Builder card: one tap prints the full (Day 4) anchor chart. Behind
 * `bcpss_anchor_chart_builder` (default off, ships dark). The growing-by-day stepper lives in the
 * Plan & Respond "Anchor chart" view (bcpss-teachers/companion/anchor-chart.js); this card is the
 * one-tap shortcut to the finished chart. */
export function fillAnchorChartCard(host, detail, flagOverride) {
  if (!host) return;
  if (!anchorChartEnabled(flagOverride)) {
    host.replaceChildren();
    return;
  }
  fillPrintCard(host, {
    titleId: "sttAnchorH",
    title: "Anchor chart",
    description:
      "A class anchor chart built from this unit's own words, connectors and frames.",
    buttonLabel: "Print / project this chart",
    build: () => buildAnchorChart(detail, MAX_STAGE),
    print: (chart) => openPrint(anchorChartDoc(chart), `anchor-chart-${detail.unit.id}.html`),
  });
}

/** ACCESS Bridge card: links this unit's own activities to the ACCESS-style practice task type
 * they prepare for, in the ACCESS Practice Lab. Behind `bcpss_access_bridge` (default off, ships
 * dark). Reuses the lab's own mandatory disclaimer verbatim. */
export function fillAccessBridgeCard(host, studio, flagOverride) {
  if (!host) return;
  if (!accessBridgeEnabled(flagOverride)) {
    host.replaceChildren();
    return;
  }
  const groups = buildAccessBridge(studio?.activities);
  if (!groups.length) {
    host.replaceChildren();
    return;
  }
  const hero = document.createElement("section");
  hero.className = "stt-hero";
  hero.setAttribute("aria-labelledby", "sttAccessBridgeH");
  hero.innerHTML = `
    <div>
      <h3 id="sttAccessBridgeH">ACCESS practice match</h3>
      <p>Which of this unit's activities practice the same kind of task as the ACCESS test.</p>
      <ul class="stt-match-list">
        ${groups.map((g) => `<li><b>${esc(g.taskType)}:</b> ${esc(g.activities.map((a) => a.title).join(", "))}</li>`).join("")}
      </ul>
      <p class="stt-provenance">${esc(BRIDGE_DISCLAIMER)}</p>
    </div>
    <div class="stt-hero-actions"><a class="stt-launch" href="/access-practice-lab/" target="_blank" rel="noopener">Open ACCESS Practice Lab</a></div>
  `;
  host.replaceChildren(hero);
}

/** The unit's language lessons as a list. The page already loaded them with the unit. */
function lessonsSection(lessons, unitId, wida) {
  if (!lessons.length) return "";
  return `${toolbar("sttLessH", `Language lessons (${lessons.length})`, "lessons")}<p class="stt-provenance" role="note">${LESSON_NOTE}</p><ol class="stt-list">${lessons.map((l) => lessonRow(l, unitId, wida)).join("")}</ol>`;
}

/** Checkbox + "Assign selected" behavior for one section; a delegated listener, so late-loaded rows work too. */
function bindSection(section, unitId, wida) {
  const scoped = (attr) => section.querySelectorAll(`[${attr}]`);
  const picks = () => [...section.querySelectorAll("[data-pick]")];
  const sync = () => {
    const n = picks().filter((c) => c.checked).length;
    for (const btn of scoped("data-assign-selected")) {
      btn.disabled = n === 0;
      btn.textContent = n ? `Assign ${n} selected` : "Assign selected";
    }
    for (const all of scoped("data-pick-all")) all.checked = n > 0 && n === picks().length;
  };
  section.addEventListener("change", (e) => {
    if (e.target.matches("[data-pick-all]")) for (const c of picks()) c.checked = e.target.checked;
    sync();
  });
  section.addEventListener("click", (e) => {
    const one = e.target.closest("[data-assign]");
    const many = e.target.closest("[data-assign-selected]");
    if (one) openAssignDialog({ makers: [makerFor(one.dataset, unitId, wida)] });
    else if (many) {
      const chosen = picks().filter((c) => c.checked);
      openAssignDialog({
        makers: chosen.map((c) => makerFor(c.dataset, unitId, wida)),
        heading: `Assign ${chosen.length} to students`,
      });
    }
  });
}

function bindActivityFilters(section) {
  const domainChips = [...section.querySelectorAll("[data-act-domain]")];
  const groupSelect = section.querySelector("[data-act-grouping]");
  const input = section.querySelector("[data-act-search]");
  const rows = [...section.querySelectorAll(".stt-grid > li[data-domain]")];
  const status = section.querySelector("[data-act-status]");
  const empty = section.querySelector("[data-act-empty]");
  let activeDomain = "All";
  let activeGrouping = "All";

  const apply = () => {
    const q = (input?.value || "").trim().toLowerCase();
    let shown = 0;
    for (const row of rows) {
      const visible =
        (activeDomain === "All" || row.dataset.domain === activeDomain) &&
        (activeGrouping === "All" || row.dataset.grouping === activeGrouping) &&
        (!q || (row.dataset.search || "").includes(q));
      row.hidden = !visible;
      if (visible) shown++;
    }
    if (status) {
      status.textContent =
        shown === rows.length
          ? ""
          : `Showing ${shown} of ${rows.length} activities`;
    }
    if (empty) empty.hidden = shown > 0;
  };

  for (const chip of domainChips) {
    chip.addEventListener("click", () => {
      activeDomain = chip.dataset.actDomain;
      for (const c of domainChips) c.setAttribute("aria-pressed", String(c === chip));
      apply();
    });
  }
  groupSelect?.addEventListener("change", () => {
    activeGrouping = groupSelect.value;
    apply();
  });
  input?.addEventListener("input", apply);
  apply();
}

const sectionName = (el) => el.dataset.sectionGroup || el.dataset.section;
const sectionsOf = (panel) => [...(panel?.querySelectorAll(".stt > [data-section], .stt > [data-section-group]") || [])];

/** Show one section of the panel. */
export function showStudioSection(panel, name) {
  for (const el of sectionsOf(panel)) {
    el.hidden = sectionName(el) !== name || (el.dataset.section === "snapshot" && !languageSnapshotFlag.isEnabled());
  }
}

/** Names of the sections that have something in them for this unit. */
export function studioSections(panel) {
  return new Set(
    sectionsOf(panel)
      .filter((el) => (el.dataset.section === "snapshot" ? languageSnapshotFlag.isEnabled() : el.childElementCount))
      .map(sectionName),
  );
}

function bindPrintPackLevel(section, unitId) {
  const buttons = [...section.querySelectorAll("[data-pack-wida]")];
  if (!buttons.length) return;
  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      const nextWida = btn.dataset.packWida;
      for (const b of buttons) b.setAttribute("aria-pressed", String(b === btn));
      for (const link of section.querySelectorAll("a[data-res-part]")) {
        link.href = exportUrl(unitId, link.dataset.resPart, link.dataset.resFmt, nextWida);
      }
    });
  }
}

export function renderStudioTab(
  panel,
  { detail, wida, lesson = null, lessons = [], onSectionsChange = () => {} },
) {
  const studio = detail?.studio;
  const unit = detail?.unit;
  if (!studio || !unit) {
    panel.innerHTML = `<div class="bh-empty">The activities for this unit are not ready yet. Check back soon.</div>`;
    return;
  }
  const counts = DOMAINS.map((d) => ({
    d,
    n: studio.activities.filter((a) => a.domain === d).length,
  })).filter((x) => x.n);
  const lessonById = new Map(lessons.map((item) => [item.id, item]));
  const rows = studio.activities
    .map((a, i) => activityCard(a, i, unit.id, wida, lessonById))
    .join("");
  const lessonActivities = lesson?.studio_activities || lesson?.activities || [];
  const relatedRows = lesson
    ? lessonActivities
        .map((link) => {
          const idx = Number(link.n) - 1;
          const activity = studio.activities[idx];
          if (!activity) return "";
          const reason =
            link.how === "terms"
              ? `Shares the words ${(link.terms || []).join(", ") || "in this lesson"}`
              : link.how === "topic"
                ? "Same topic. Check the fit before you assign it."
                : "Named in this lesson's plan";
          return activityCard(activity, idx, unit.id, wida, lessonById, { related: reason });
        })
        .filter(Boolean)
        .join("")
    : "";
  const relatedSection = lesson
    ? lessonCard(lesson, {
        unitId: unit.id,
        wida,
        total: lessons.length,
        rows: relatedRows,
        count: relatedRows ? lessonActivities.length : 0,
      })
    : "";

  const routinesMarkup = routinesSection(detail, wida);
  const groupings = [...new Set(studio.activities.map((a) => a.grouping).filter(Boolean))];
  const groupingFilter =
    groupings.length > 1
      ? `<label class="stt-filter-group">Group size
            <select data-act-grouping>
              <option value="All">Any</option>
              ${groupings.map((g) => `<option>${esc(g)}</option>`).join("")}
            </select>
          </label>`
      : "";
  const widaHref =
    document.getElementById("widaPracticeLink")?.getAttribute("href") || "/bcpss-teachers/wida/";
  const filterChips = [
    `<button type="button" class="stt-filter-chip" data-act-domain="All" aria-pressed="true">All (${studio.activities.length})</button>`,
    ...counts.map(
      (c) =>
        `<button type="button" class="stt-filter-chip" data-act-domain="${esc(c.d)}" aria-pressed="false">${esc(c.d)} (${c.n})</button>`,
    ),
  ].join("");

  panel.innerHTML = `
    <div class="stt">
      ${relatedSection}

      <section aria-labelledby="sttListH" data-section="activities">
        ${lesson ? `<details class="stt-all"><summary>All ${studio.activities.length} activities in this unit</summary>` : ""}
        <div class="stt-launch-row">
          <a class="stt-launch" href="${studioUrl(unit.id, wida)}">Open all as students see them</a>
          <a class="stt-launch stt-launch--wida" href="${esc(widaHref)}" data-wida-link>WIDA practice for this unit</a>
          ${assignBtn("Assign all activities", { kind: "su" })}
        </div>
        <div class="stt-filter-bar" role="region" aria-label="Filter activities">
          <div class="stt-filter-chips" role="group" aria-label="Filter by skill">${filterChips}</div>
          ${groupingFilter}
        </div>
        <div class="stt-list-head">
          <h3 id="sttListH" class="visually-hidden">${lesson ? "All activities in this unit" : "Activities"}</h3>
          <label class="stt-filter-search">
            <span class="visually-hidden">Search activities</span>
            <input type="search" data-act-search placeholder="Search these activities" autocomplete="off" />
          </label>
          <p class="stt-filter-status" data-act-status role="status"></p>
          ${selectControls("activities")}
        </div>
        <ol class="stt-list stt-grid">${rows}</ol>
        <p class="stt-empty" data-act-empty hidden>No activity matches. Clear a filter or search to see them all.</p>
        ${lesson ? "</details>" : ""}
        <details class="stt-labs">
            <summary>Classroom options <span class="stt-labs__count">${[isSayItBackEnabled(), whyThatsTricky.isEnabled(), fadingFramesFlag.isEnabled(), listeningLadderFlag.isEnabled(), wordReturnFlag.isEnabled(), cognateLensFlag.isEnabled(), lookForsCardFlag.isEnabled(), languageSnapshotFlag.isEnabled(), languageMovePassportFlag.isEnabled(), caseFileEnabled()].filter(Boolean).length} of 10 on</span></summary>
            <p class="stt-labs__note">Each switch is saved on this device only. Nothing here sends student work anywhere.</p>
            <label class="stt-say-it-back"><input type="checkbox" id="sttSayItBack" class="stt-check" ${isSayItBackEnabled() ? "checked" : ""} /> Speaking: students record a partner's question and play it back before the answers unlock</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttWhyThatsTricky" class="stt-check" ${whyThatsTricky.isEnabled() ? "checked" : ""} /> Hints: a wrong answer gets a hint about this unit's tricky spots for home languages</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttFadingFrames" class="stt-check" ${fadingFramesFlag.isEnabled() ? "checked" : ""} /> Box Detectives: sentence frames shrink as students succeed</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttListeningLadder" class="stt-check" ${listeningLadderFlag.isEnabled() ? "checked" : ""} /> Listening: audio only, then key words, then the full transcript</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttWordReturn" class="stt-check" ${wordReturnFlag.isEnabled() ? "checked" : ""} /> Word Return: studied words come back later in other activities, spaced out</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttCognateLens" class="stt-check" ${cognateLensFlag.isEnabled() ? "checked" : ""} /> Reading: flag Spanish false friends</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttLookForsCard" class="stt-check" ${lookForsCardFlag.isEnabled() ? "checked" : ""} /> Teacher-only card on each activity: what to listen for</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttLanguageSnapshot" class="stt-check" ${languageSnapshotFlag.isEnabled() ? "checked" : ""} /> Evidence codes: students share an anonymous code; you paste codes to see what they need</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttLanguageMovePassport" class="stt-check" ${languageMovePassportFlag.isEnabled() ? "checked" : ""} /> Passport: where this unit's language move shows up in other subjects</label>
            <label class="stt-say-it-back"><input type="checkbox" id="sttCaseFile" class="stt-check" ${caseFileEnabled() ? "checked" : ""} /> Case file: each finished activity unlocks a clue</label>
          </details>
      </section>

      ${writingLabCard(detail, wida)}
      <section data-section="dinner-prompts"></section>
      <section data-section="sub-plan" data-section-group="tools"></section>
      <section data-section="anchor-chart" data-section-group="tools"></section>
      <section data-section="access-bridge" data-section-group="tools"></section>
      <details class="stt-tip" data-section="snapshot" data-section-group="tools" ${languageSnapshotFlag.isEnabled() ? "" : "hidden"}>
        <summary>Language Snapshot: paste evidence codes</summary>
        <div data-snapshot-host></div>
      </details>

      <section data-section="lessons">${lessonsSection(lessons, unit.id, wida)}</section>

      ${routinesMarkup}

      <section aria-labelledby="sttResH" data-section="resources">
        ${renderPrintPack(detail, wida)}
      </section>
    </div>`;

  for (const section of panel.querySelectorAll(".stt > section")) {
    bindSection(section, unit.id, wida);
  }
  const actSec = panel.querySelector('section[data-section="activities"]:not(.stt-related)');
  if (actSec) bindActivityFilters(actSec);
  const resSec = panel.querySelector('section[data-section="resources"]');
  if (resSec) bindPrintPackLevel(resSec, unit.id);
  bindRoutines(panel.querySelector('[data-section="routines"]'), unit.id);
  fillDinnerPromptsCard(panel.querySelector('[data-section="dinner-prompts"]'), detail);
  fillSubPlanCard(panel.querySelector('[data-section="sub-plan"]'), detail);
  fillAnchorChartCard(panel.querySelector('[data-section="anchor-chart"]'), detail);
  fillAccessBridgeCard(panel.querySelector('[data-section="access-bridge"]'), studio);
  showStudioSection(panel, "activities");
  panel
    .querySelector("#sttSayItBack")
    ?.addEventListener("change", (e) => setLocalOverride(e.target.checked));
  panel
    .querySelector("#sttWhyThatsTricky")
    ?.addEventListener("change", (e) => whyThatsTricky.setLocalOverride(e.target.checked));
  panel
    .querySelector("#sttFadingFrames")
    ?.addEventListener("change", (e) => fadingFramesFlag.setLocalOverride(e.target.checked));
  panel
    .querySelector("#sttListeningLadder")
    ?.addEventListener("change", (e) => listeningLadderFlag.setLocalOverride(e.target.checked));
  panel
    .querySelector("#sttStrongerClearer")
    ?.addEventListener("change", (e) => strongerAndClearerFlag.setLocalOverride(e.target.checked));
  panel
    .querySelector("#sttWordReturn")
    ?.addEventListener("change", (e) => wordReturnFlag.setLocalOverride(e.target.checked));
  panel
    .querySelector("#sttCognateLens")
    ?.addEventListener("change", (e) => cognateLensFlag.setLocalOverride(e.target.checked));
  panel
    .querySelector("#sttLookForsCard")
    ?.addEventListener("change", (e) => lookForsCardFlag.setLocalOverride(e.target.checked));
  const snapshotHost = panel.querySelector("[data-snapshot-host]");
  panel.querySelector("#sttLanguageSnapshot")?.addEventListener("change", (e) => {
    languageSnapshotFlag.setLocalOverride(e.target.checked);
    if (e.target.checked && snapshotHost && !snapshotHost.childElementCount)
      renderSnapshotPanel(snapshotHost);
    onSectionsChange();
  });
  panel
    .querySelector("#sttLanguageMovePassport")
    ?.addEventListener("change", (e) =>
      languageMovePassportFlag.setLocalOverride(e.target.checked),
    );
  if (snapshotHost && languageSnapshotFlag.isEnabled()) renderSnapshotPanel(snapshotHost);
  panel
    .querySelector("#sttCaseFile")
    ?.addEventListener("change", (e) => setCaseFileOverride(e.target.checked));
}
