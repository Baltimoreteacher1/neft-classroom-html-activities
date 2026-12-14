// BCPSS Teacher Studio — Language Studio tab (v3): publisher-grade teacher command center,
// section jump-nav, domain/search filtering, collapsible lesson alignment, and categorized Print & Download Pack.
import {
  activityItem,
  lessonItem,
  printableItem,
  studioItem,
  writingItem,
} from "../shared/class-platform/bcpss-assignments.js";
import {
  ANCHOR_CHART_FLAG_KEY,
  anchorChartEnabled,
  buildAnchorChart,
  MAX_STAGE,
} from "../shared/bcpss/anchor-chart.mjs";
import {
  DINNER_PROMPTS_FLAG_KEY,
  dinnerTablePromptsEnabled,
} from "../shared/bcpss/dinner-table-prompts.mjs";
import { buildSubPlan, SUB_PLAN_FLAG_KEY, subPlanEnabled } from "../shared/bcpss/sub-plan.mjs";
import {
  caseFileEnabled,
  setLocalOverride as setCaseFileOverride,
} from "../shared/bcpss/case-file.mjs";
import {
  ACCESS_BRIDGE_FLAG_KEY,
  accessBridgeEnabled,
  BRIDGE_DISCLAIMER,
  buildAccessBridge,
} from "../shared/bcpss/access-bridge.mjs";
import { buildTips, MAX_TIP_CHARS } from "../shared/bcpss-family-tips.js";
import registry from "../shared/flags/registry.js";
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
};

const WIDA_LABELS = {
  "1_2": "L1–2 Starter",
  "3_4": "L3–4 Core",
  "5_6": "L5–6 Stretch",
};

// Categorized TpT-grade printable pack. `teacher: true` parts are NEVER offered as student assignments.
const RESOURCE_GROUPS = [
  {
    id: "packets",
    title: "Student Packets & Books",
    note: "Ready-to-copy student workbooks at the selected WIDA level",
    items: [
      {
        part: "book",
        title: "Student Activity Book",
        note: "Complete unit workbook with every activity, word bank, and frames",
        tag: "Complete workbook",
      },
      {
        part: "writing",
        title: "Writing Lab Packet",
        note: "Structured Writing Revolution path on paper, scaffolded by level",
        tag: "Writing path",
        needsWriting: true,
      },
    ],
  },
  {
    id: "displays",
    title: "Classroom Wall Displays & Anchor Charts",
    note: "Print and post on your focus wall or project during whole-group instruction",
    items: [
      {
        part: "wall",
        title: "Word Wall Strips",
        note: "Large-print vocabulary strips with definitions & visual cues",
        tag: "Wall display",
      },
      {
        part: "poster",
        title: "Mentor Sentence Poster",
        note: "Color-coded anchor chart breaking down the unit mentor sentence",
        tag: "Anchor chart",
      },
      {
        part: "strips",
        title: "Sentence Strips",
        note: "Differentiated academic sentence frames for desks or pocket charts",
        tag: "Frames by level",
      },
    ],
  },
  {
    id: "centers",
    title: "Hands-On Centers & Partner Decks",
    note: "Cut-and-go small-group games, flashcards, and partner talk decks",
    items: [
      {
        part: "cards",
        title: "Vocabulary Flashcards",
        note: "Cut-out two-sided cards with Spanish support and examples",
        tag: "Cut & laminate",
      },
      {
        part: "bingo",
        title: "Vocabulary Bingo",
        note: "Six ready-to-play student boards plus teacher call sheet",
        tag: "6 boards + key",
      },
      {
        part: "talk",
        title: "Partner Talk Cards",
        note: "Structured academic conversation deck for pairs and triads",
        tag: "Oral rehearsal",
      },
    ],
  },
  {
    id: "teacher",
    title: "Teacher Keys & Planning Guides",
    note: "Teacher-only answer keys, models, rubrics, and pacing summaries",
    items: [
      {
        part: "key",
        title: "Unit Answer Key",
        note: "Complete answers, sample responses, and look-fors for all activities",
        tag: "Teacher only",
        teacher: true,
      },
      {
        part: "packet",
        title: "Unit Overview & Plan",
        note: "One-page teacher planning summary, standards, and WIDA alignment",
        tag: "Teacher only",
        teacher: true,
      },
      {
        part: "writing-key",
        title: "Writing Lab Teacher Guide",
        note: "Level-by-level exemplar models, answers, and scoring rubric",
        tag: "Teacher only",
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
          <p class="stt-kicker">Structured Writing Path · The Writing Revolution</p>
          <h3 id="sttWlH">Writing Lab · ${esc(w.title)}</h3>
          <p>${esc(w.prompt[`l${wida}`] || w.prompt.l3_4)}</p>
          <p class="stt-chips"><span>1. Notes</span><span>2. Because · But · So</span><span>3. Expansion</span><span>4. Appositives</span><span>5. Clue words</span><span>6. Outline</span><span>7. Draft &amp; revise</span></p>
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
  return `<details class="stt-activity-links"><summary>Skills &amp; standards (${count} lesson${count === 1 ? "" : "s"})</summary><ul class="stt-activity-map" aria-label="Lessons, skills, and concepts for ${esc(activity.title)}">${items}</ul></details>`;
}


/** Short lesson chips: each one opens that lesson's companion, so "what goes with Lesson 5?" is one tap. */
function lessonChips(activity, unitId, wida, lessonById) {
  const chips = (activity.lessons || [])
    .map((link) => ({ link, lesson: lessonById.get(link.id) }))
    .filter((x) => x.lesson)
    .map(({ link, lesson }) => {
      const why =
        link.how === "uses"
          ? "named in the lesson companion"
          : link.how === "terms"
            ? "shares lesson vocabulary"
            : "similar topic";
      return `<a class="stt-lchip" href="${lessonContextUrl(unitId, lesson.id, wida)}" title="${esc(lesson.title)} (${why})">L${esc(lesson.sequence)}</a>`;
    })
    .join("");
  return chips ? `<span class="stt-lchips"><span class="stt-lchips__label">Lessons</span>${chips}</span>` : "";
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
        <span class="stt-card__num" aria-hidden="true">${i + 1}</span>
        <input type="checkbox" class="stt-check" data-pick ${assignAttrs(pick)} aria-label="Select ${esc(a.title)}" />
      </div>
      <h4 class="stt-card__title">${esc(a.title)}</h4>
      ${kindLabel ? `<span class="stt-kind-badge">${esc(kindLabel)}</span>` : ""}
      <p class="stt-card__mission">${esc(a.mission)}</p>
      <p class="stt-card__meta"><span>${esc(a.minutes)} min</span><span>${esc(a.grouping)}</span></p>
      ${related ? `<p class="stt-card__why">Supplemental connection · ${esc(related)}</p>` : lessonChips(a, unitId, wida, lessonById)}
      ${related ? "" : activityLessonLinks(a, unitId, wida, lessonById)}
      <div class="stt-card__actions">
        <a class="stt-play" href="${studioUrl(unitId, wida, i + 1)}">Play</a>
        ${assignBtn("Assign", pick)}
        ${printMenu(a.title, unitId, `activity-${i + 1}`, wida)}
      </div>
    </li>`;
}

function resourceCard(r, unitId, wida) {
  const assign = r.teacher ? "" : assignBtn("Assign", { kind: "pr", part: r.part, title: r.title });
  return `
    <li class="stt-res${r.teacher ? " stt-res--teacher" : ""}" data-part="${esc(r.part)}">
      <span class="stt-res-cover" aria-hidden="true">${esc(r.title.split(" ").map((w) => w[0]).slice(0, 2).join(""))}</span>
      <div class="stt-res__head">
        <b>${esc(r.title)}</b>
        ${r.tag ? `<span class="stt-res__tag${r.teacher ? " is-teacher" : ""}">${esc(r.tag)}</span>` : ""}
      </div>
      <span>${esc(r.note)}</span>
      <div class="stt-res__actions">
        <a href="${exportUrl(unitId, r.part, "html", wida)}" target="_blank" rel="noopener" data-res-part="${esc(r.part)}" data-res-fmt="html">Print</a>
        <a href="${exportUrl(unitId, r.part, "pdf", wida)}" target="_blank" rel="noopener" data-res-part="${esc(r.part)}" data-res-fmt="pdf">PDF</a>
        <a href="${exportUrl(unitId, r.part, "docx", wida)}" download data-res-part="${esc(r.part)}" data-res-fmt="docx">Word</a>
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
        <h3 id="sttResH" class="stt-h">Print &amp; Download Pack</h3>
        <p class="stt-pack-sub">Every classroom printable, anchor chart, center deck, and answer key — formatted for Letter paper, PDF, and editable Word (.docx).</p>
      </div>
      <div class="stt-pack-level" role="group" aria-label="Choose WIDA level for printables">
        <span class="stt-pack-level__label">Print level:</span>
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

const toolbar = (headingId, heading, scope) => `
  <div class="stt-bar">
    <h3 id="${headingId}" class="stt-h">${heading}</h3>
    <label class="stt-pick"><input type="checkbox" data-pick-all="${scope}" /> Select all</label>
    <button type="button" class="stt-assign stt-assign--solid" data-assign-selected="${scope}" disabled>Assign selected</button>
  </div>`;

function lessonRow(l, unitId, wida) {
  const pick = { kind: "ls", lesson: l.id, title: l.title };
  const href = `/bcpss-teachers/language-studio/?unit=${encodeURIComponent(unitId)}&lesson=${encodeURIComponent(l.id)}&view=student&level=l${wida}`;
  const teacherHref = `/bcpss-teachers/language-studio/?unit=${encodeURIComponent(unitId)}&lesson=${encodeURIComponent(l.id)}&level=l${wida}`;
  const lessonExport = (format) =>
    `/api/bcpss/lessons/${encodeURIComponent(l.id)}/export?format=${format}&level=l${wida}&part=lesson${format === "html" ? "" : "&download=1"}`;
  return `
    <li class="stt-row stt-row--pick">
      <input type="checkbox" class="stt-check" data-pick ${assignAttrs(pick)} aria-label="Select ${esc(l.title)}" />
      <span class="stt-cover stt-cover--lesson" aria-hidden="true"><span class="stt-num">${esc(l.sequence)}</span></span>
      <div class="stt-main">
        <b>${esc(l.title)}</b>
        <span>${esc(l.function)}</span>
        <small class="stt-meta">${esc(l.klu)} · ${esc(l.minutes)} min</small>
      </div>
      <div class="stt-actions">
        <a class="stt-play" href="${teacherHref}">Teach</a>
        <a class="stt-print" href="${href}">Student view</a>
        ${assignBtn("Assign", pick)}
        <a class="stt-print" href="${lessonExport("html")}" target="_blank" rel="noopener" aria-label="Print ${esc(l.title)}">Print</a>
        <a class="stt-print" href="${lessonExport("pdf")}" target="_blank" rel="noopener" aria-label="Download ${esc(l.title)} as PDF">PDF</a>
        <a class="stt-print" href="${lessonExport("docx")}" download aria-label="Download ${esc(l.title)} as Word (.docx)">Word</a>
      </div>
    </li>`;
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
  const feature = registry.flags.find((f) => f.key === DINNER_PROMPTS_FLAG_KEY);
  const hero = document.createElement("section");
  hero.className = "stt-hero";
  hero.setAttribute("aria-labelledby", "sttDinnerH");
  const copy = document.createElement("div");
  copy.innerHTML = `<h3 id="sttDinnerH">Dinner-table prompts</h3><p>${esc(feature?.description || "Three real questions from this unit's own family talk prompts, ready to send home.")}</p>`;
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
  { host: _ignored, flagKey, titleId, title, defaultDescription, buttonLabel, build, print },
) {
  if (!host) return;
  const data = build();
  if (!data) {
    host.replaceChildren();
    return;
  }
  const feature = registry.flags.find((f) => f.key === flagKey);
  const hero = document.createElement("section");
  hero.className = "stt-hero";
  hero.setAttribute("aria-labelledby", titleId);
  const copy = document.createElement("div");
  copy.innerHTML = `<h3 id="${titleId}">${esc(title)}</h3><p>${esc(feature?.description || defaultDescription)}</p>`;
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
    flagKey: SUB_PLAN_FLAG_KEY,
    titleId: "sttSubPlanH",
    title: "Sub plan",
    defaultDescription:
      "A self-running, one-page plan for a substitute — no language-teaching background needed.",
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
    flagKey: ANCHOR_CHART_FLAG_KEY,
    titleId: "sttAnchorH",
    title: "Anchor chart",
    defaultDescription:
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
  const feature = registry.flags.find((f) => f.key === ACCESS_BRIDGE_FLAG_KEY);
  const hero = document.createElement("section");
  hero.className = "stt-hero";
  hero.setAttribute("aria-labelledby", "sttAccessBridgeH");
  hero.innerHTML = `
    <h3 id="sttAccessBridgeH">ACCESS bridge</h3>
    <p>${esc(feature?.description || "This unit's activities, linked to the matching practice task type in the ACCESS Practice Lab.")}</p>
    <ul class="stt-related-list">
      ${groups
        .map(
          (g) =>
            `<li class="stt-related-row"><div class="stt-related-row__copy"><b>${esc(g.taskType)}</b><small>${esc(g.activities.map((a) => a.title).join(", "))}</small></div><div class="stt-related-row__actions"><a class="stt-play" href="/access-practice-lab/" target="_blank" rel="noopener">Open ACCESS Practice Lab</a></div></li>`,
        )
        .join("")}
    </ul>
    <p class="stt-chips"><small>${esc(BRIDGE_DISCLAIMER)}</small></p>
  `;
  host.replaceChildren(hero);
}

/** The unit's lessons, filled in after the tab shows (one extra request; the shelf never waits for it). */
async function fillLessons(host, unitId, wida, navBtn) {
  try {
    const res = await fetch(`/api/bcpss/units/${encodeURIComponent(unitId)}/lessons`);
    const data = res.ok ? await res.json() : null;
    const lessons = data?.lessons || [];
    if (navBtn) {
      if (lessons.length) navBtn.textContent = `Lessons (${lessons.length})`;
      else {
        navBtn.hidden = true;
        if (navBtn.getAttribute("aria-pressed") === "true")
          host.closest(".stt")?.querySelector('[data-stt-tab="activities"]')?.click();
      }
    }
    const provenance = data?.source
      ? "Publisher-verified lesson sequence. Language companions and linked activities are supplemental resources."
      : "Supplemental lesson companions aligned to unit vocabulary and WIDA Key Language Uses.";
    host.innerHTML = lessons.length
      ? `${toolbar("sttLessH", `Lesson companions (${lessons.length})`, "lessons")}<p class="stt-provenance" role="note">${esc(provenance)}</p><ol class="stt-list">${lessons.map((l) => lessonRow(l, unitId, wida)).join("")}</ol>`
      : "";
  } catch {
    host.innerHTML = "";
    if (navBtn) {
      navBtn.hidden = true;
      if (navBtn.getAttribute("aria-pressed") === "true")
        host.closest(".stt")?.querySelector('[data-stt-tab="activities"]')?.click();
    }
  }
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
  const groupChips = [...section.querySelectorAll("[data-act-grouping]")];
  const input = section.querySelector("[data-act-search]");
  const lessonSel = section.querySelector("[data-act-lesson]");
  const rail = section.querySelector(".cc-lesson-rail");
  const rows = [...section.querySelectorAll(".stt-grid > li[data-domain]")];
  const status = section.querySelector("[data-act-status]");
  const empty = section.querySelector("[data-act-empty]");
  let activeDomain = "All";
  let activeGrouping = "All";
  let activeLesson = lessonSel?.value || "";

  const apply = () => {
    const q = (input?.value || "").trim().toLowerCase();
    const lessonId = activeLesson;
    let shown = 0;
    for (const row of rows) {
      const visible =
        (activeDomain === "All" || row.dataset.domain === activeDomain) &&
        (activeGrouping === "All" || row.dataset.grouping === activeGrouping) &&
        (!lessonId || (row.dataset.lessons || "").split(" ").includes(lessonId)) &&
        (!q || (row.dataset.search || "").includes(q));
      row.hidden = !visible;
      if (visible) shown++;
    }
    if (status) {
      status.textContent =
        shown === rows.length
          ? `Showing all ${rows.length} activities`
          : `Showing ${shown} of ${rows.length} activities`;
    }
    if (empty) empty.hidden = shown > 0;
  };

  const wire = (chips, attr, set) => {
    for (const chip of chips) {
      chip.addEventListener("click", () => {
        set(chip.dataset[attr]);
        for (const c of chips) c.setAttribute("aria-pressed", String(c === chip));
        apply();
      });
    }
  };
  wire(domainChips, "actDomain", (v) => (activeDomain = v));
  wire(groupChips, "actGrouping", (v) => (activeGrouping = v));
  input?.addEventListener("input", apply);
  const syncRail = () => {
    if (!rail) return;
    for (const chip of rail.querySelectorAll("[data-rail-lesson]")) {
      chip.setAttribute("aria-pressed", String((chip.dataset.railLesson || "") === activeLesson));
    }
  };
  lessonSel?.addEventListener("change", () => {
    activeLesson = lessonSel.value || "";
    syncRail();
    apply();
  });
  rail?.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-rail-lesson]");
    if (!chip) return;
    activeLesson = chip.dataset.railLesson || "";
    if (lessonSel) lessonSel.value = activeLesson;
    syncRail();
    apply();
    const shown = rows.filter((row) => !row.hidden).length;
    if (status) {
      status.textContent = activeLesson
        ? `${shown} of ${rows.length} activities connect to ${chip.dataset.railName || "this lesson"}`
        : `Showing all ${rows.length} activities`;
    }
  });
  syncRail();
  apply();
}

const SECTION_KEY = "bcpssTeachers:v1:studioSection";
const DEFAULT_SECTION = "activities";

/** One section at a time. The choice sticks for the session; a section with nothing to show is never offered. */
function bindSectionNav(root) {
  const buttons = [...root.querySelectorAll("[data-stt-tab]")];
  const sections = [...root.querySelectorAll("[data-section], [data-section-group]")];
  if (!buttons.length) return { restore() {} };
  const offered = () => buttons.filter((b) => !b.hidden).map((b) => b.dataset.sttTab);
  const select = (target, { remember = true } = {}) => {
    const next = offered().includes(target) ? target : DEFAULT_SECTION;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.sttTab === next));
    for (const s of sections) {
      const group = s.dataset.sectionGroup || s.dataset.section;
      s.hidden = next !== "all" && group !== next;
    }
    if (!remember) return;
    try {
      sessionStorage.setItem(SECTION_KEY, next);
    } catch {
      // Private mode: the choice just does not stick.
    }
  };
  /** After a switch, bring the section's first card back under the sticky bars if it scrolled above them. */
  const settle = () => {
    const first = sections.find((s) => !s.hidden && s.offsetParent);
    const tabs = document.querySelector(".bh-tabs");
    const nav = root.querySelector(".stt-nav");
    if (!first || !nav) return;
    const clearance = (tabs?.offsetHeight || 0) + nav.offsetHeight + 8;
    const delta = first.getBoundingClientRect().top - clearance;
    if (delta < 0) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({ top: delta, behavior: calm ? "auto" : "smooth" });
    }
  };
  for (const b of buttons) {
    b.addEventListener("click", () => {
      select(b.dataset.sttTab);
      settle();
    });
  }
  return {
    restore() {
      let saved = "";
      try {
        saved = sessionStorage.getItem(SECTION_KEY) || "";
      } catch {
        // Private mode: start on the default section.
      }
      select(saved || DEFAULT_SECTION, { remember: false });
    },
  };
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

export function renderStudioTab(panel, { detail, wida, lesson = null, lessons = [] }) {
  const studio = detail?.studio;
  const unit = detail?.unit;
  if (!studio || !unit) {
    panel.innerHTML = `<div class="bh-empty">This unit's Language Studio is being finished. Check back soon.</div>`;
    return;
  }
  const counts = DOMAINS.map((d) => ({
    d,
    n: studio.activities.filter((a) => a.domain === d).length,
  })).filter((x) => x.n);
  const totalMinutes = studio.activities.reduce((sum, a) => sum + (Number(a.minutes) || 0), 0);
  const printableCount = RESOURCE_GROUPS.reduce(
    (sum, g) => sum + g.items.filter((it) => !it.needsWriting || detail.writing).length,
    0,
  );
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
              ? `Shared terms: ${(link.terms || []).join(", ") || "lesson vocabulary"}`
              : link.how === "topic"
                ? "Shared topic or concept"
                : "Uses a lesson concept";
          return activityCard(activity, idx, unit.id, wida, lessonById, { related: reason });
        })
        .filter(Boolean)
        .join("")
    : "";
  const lessonProvenance =
    "The lesson sequence is publisher-verified. Activity connections below remain supplemental; each shows the content signal used to surface it.";
  const relatedSection = lesson
    ? `<section class="stt-related" data-section-group="activities" aria-labelledby="sttRelatedH"><div><p class="stt-related__kicker">Selected companion · ${esc(lesson.sequence)} in this set</p><h3 id="sttRelatedH">${esc(lesson.title)}</h3><p>${esc(lesson.function || lesson.klu || "Language practice")} · ${esc(lesson.minutes || "—")} min · WIDA ${esc(WIDA_LABELS[wida] || wida)}</p><p class="stt-provenance" role="note">${esc(lessonProvenance)}</p></div>${relatedRows ? `<ol class="stt-list stt-grid stt-grid--related">${relatedRows}</ol>` : `<p class="stt-related__empty">No supplemental activity has a strong connection recorded for this companion. Browse the unit activity library below.</p>`}</section>`
    : "";

  const routinesMarkup = routinesSection(detail, wida);
  const hasRoutines = Boolean(routinesMarkup && routinesMarkup.trim());

  const groupingsPresent = [...new Set(studio.activities.map((a) => a.grouping).filter(Boolean))];
  const groupingChips = groupingsPresent.length > 1
    ? [
        `<button type="button" class="stt-filter-chip" data-act-grouping="All" aria-pressed="true">Any size</button>`,
        ...groupingsPresent.map(
          (g) => `<button type="button" class="stt-filter-chip" data-act-grouping="${esc(g)}" aria-pressed="false">${esc(g)}</button>`,
        ),
      ].join("")
    : "";
  const lessonsWithActivities = lessons.filter((l) =>
    studio.activities.some((a) => (a.lessons || []).some((x) => x.id === l.id)),
  );
  // The lesson picker is the rail below (one tap per lesson, with the count). One filter, one control.
  // Lesson rail: the whole lesson set as one scannable row, so "what goes with Lesson 5?" is one tap.
  const lessonRail =
    lessonsWithActivities.length > 1
      ? `<div class="cc-lesson-rail" role="group" aria-label="Filter activities by lesson">
          <span class="cc-lesson-rail__label">By lesson</span>
          <button type="button" class="cc-lesson-chip" data-rail-lesson="" aria-pressed="true" aria-label="Show every activity in this unit">All<span class="cc-lesson-chip__count">${studio.activities.length}</span></button>
          ${lessonsWithActivities
            .map((l) => {
              const count = studio.activities.filter((a) =>
                (a.lessons || []).some((x) => x.id === l.id),
              ).length;
              return `<button type="button" class="cc-lesson-chip" data-rail-lesson="${esc(l.id)}" data-rail-name="Lesson ${esc(l.sequence)}: ${esc(l.title)}" aria-pressed="false" aria-label="Lesson ${esc(l.sequence)}: ${esc(l.title)} — ${count} activit${count === 1 ? "y" : "ies"}" title="${esc(l.title)}">L${esc(l.sequence)}<span class="cc-lesson-chip__count">${count}</span></button>`;
            })
            .join("")}
        </div>`
      : "";
  const filterChips = [
    `<button type="button" class="stt-filter-chip" data-act-domain="All" aria-pressed="true">All (${studio.activities.length})</button>`,
    ...counts.map(
      (c) =>
        `<button type="button" class="stt-filter-chip" data-act-domain="${esc(c.d)}" aria-pressed="false">${esc(c.d)} (${c.n})</button>`,
    ),
  ].join("");

  panel.innerHTML = `
    <div class="stt">
      <section class="stt-hero" aria-labelledby="sttHeroH">
        <div>
          <p class="stt-kicker">Complete Unit Bundle · WIDA ${esc(WIDA_LABELS[wida] || wida)}</p>
          <h3 id="sttHeroH">Language Studio</h3>
          <p>${studio.activities.length} self-checking language activities, interactive word wall, mentor sentence workshop, and ${printableCount} ready-to-print classroom resources. No timers; every WIDA level supported.</p>
          <div class="stt-kpi-strip" aria-label="Unit contents at a glance">
            <span class="stt-kpi"><strong>${studio.activities.length}</strong> Interactive Activities</span>
            <span class="stt-kpi"><strong>${studio.vocab?.length || 0}</strong> Focus Words</span>
            <span class="stt-kpi"><strong>${printableCount}</strong> Printables (PDF &amp; Word)</span>
            ${totalMinutes ? `<span class="stt-kpi"><strong>~${totalMinutes}</strong> min Practice</span>` : ""}
          </div>
          <p class="stt-chips">${counts.map((c) => `<span data-d="${esc(String(c.d).toLowerCase())}">${domainIcon(c.d)}${esc(c.d)} · ${c.n}</span>`).join("")}</p>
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
        </div>
        <div class="stt-hero-actions">
          <a class="stt-launch stt-launch--wida" href="${document.getElementById("widaUnitLink")?.getAttribute("href") || "/bcpss-teachers/wida/"}" data-wida-link>WIDA practice for this unit →</a>
          <a class="stt-launch" href="${studioUrl(unit.id, wida)}">Open Language Studio →</a>
          ${assignBtn("Assign whole studio", { kind: "su" })}
          <div class="stt-hero-exports" aria-label="Quick print Student Activity Book">
            <a class="stt-print" href="${exportUrl(unit.id, "book", "html", wida)}" target="_blank" rel="noopener">Print Book</a>
            <a class="stt-print" href="${exportUrl(unit.id, "book", "pdf", wida)}" target="_blank" rel="noopener">PDF Book</a>
            <a class="stt-print" href="${exportUrl(unit.id, "book", "docx", wida)}" download>Word (.docx)</a>
          </div>
        </div>
      </section>

      <nav class="stt-nav" aria-label="Language Studio sections">
        <button type="button" class="stt-nav__btn" data-stt-tab="activities" aria-pressed="true">Activities (${studio.activities.length})</button>
        <button type="button" class="stt-nav__btn" data-stt-tab="lessons" data-stt-lessons-btn aria-pressed="false">Lessons</button>
        ${detail.writing ? `<button type="button" class="stt-nav__btn" data-stt-tab="writing" aria-pressed="false">Writing Lab</button>` : ""}
        ${hasRoutines ? `<button type="button" class="stt-nav__btn" data-stt-tab="routines" aria-pressed="false">Routines</button>` : ""}
        <button type="button" class="stt-nav__btn" data-stt-tab="tools" data-stt-tools-btn aria-pressed="false">Teacher tools</button>
        <button type="button" class="stt-nav__btn" data-stt-tab="resources" aria-pressed="false">Print &amp; Download (${printableCount})</button>
        <span class="stt-nav__sep" aria-hidden="true"></span>
        <button type="button" class="stt-nav__btn" data-stt-tab="all" aria-pressed="false">Show everything</button>
      </nav>

      ${relatedSection}

      <section aria-labelledby="sttListH" data-section="activities">
        ${toolbar("sttListH", lesson ? "Unit activity library" : "Interactive activities", "activities")}
        ${lessonRail}
        <div class="stt-filter-bar" role="region" aria-label="Filter activities">
          <div class="stt-filter-chips" role="group" aria-label="Filter by language domain">${filterChips}</div>
          ${groupingChips ? `          <div class="stt-filter-chips" role="group" aria-label="Filter by group size">${groupingChips}</div>` : ""}
          <label class="stt-filter-search">
            <span class="visually-hidden">Search activities</span>
            <input type="search" data-act-search placeholder="Search activities by title or skill…" autocomplete="off" />
          </label>
        </div>
        <p class="stt-filter-status" data-act-status role="status"></p>
        ${lesson ? `<p class="stt-provenance">The full unit library stays available; the lesson connections above are supplemental.</p>` : ""}
        <ol class="stt-list stt-grid">${rows}</ol>
        <p class="stt-empty" data-act-empty hidden>No activity matches. Clear a filter or search to see them all.</p>
      </section>

      ${writingLabCard(detail, wida)}
      <section data-section="dinner-prompts" data-section-group="tools" aria-live="polite"></section>
      <section data-section="sub-plan" data-section-group="tools" aria-live="polite"></section>
      <section data-section="anchor-chart" data-section-group="tools" aria-live="polite"></section>
      <section data-section="access-bridge" data-section-group="tools" aria-live="polite"></section>
      <details class="stt-tip" data-section="snapshot" data-section-group="tools" ${languageSnapshotFlag.isEnabled() ? "" : "hidden"}>
        <summary>Language Snapshot: paste evidence codes</summary>
        <div data-snapshot-host></div>
      </details>

      <section data-section="lessons" aria-live="polite"></section>

      ${routinesMarkup}

      <section aria-labelledby="sttResH" data-section="resources">
        ${renderPrintPack(detail, wida)}
      </section>
    </div>`;

  const root = panel.querySelector(".stt");
  const sectionNav = bindSectionNav(root);
  for (const section of panel.querySelectorAll(".stt > section")) {
    bindSection(section, unit.id, wida);
  }
  const actSec = panel.querySelector('section[data-section="activities"]:not(.stt-related)');
  if (actSec) bindActivityFilters(actSec);
  const resSec = panel.querySelector('section[data-section="resources"]');
  if (resSec) bindPrintPackLevel(resSec, unit.id);
  bindRoutines(panel.querySelector('[data-section="routines"]'), unit.id);
  void fillLessons(
    panel.querySelector('[data-section="lessons"]'),
    unit.id,
    wida,
    panel.querySelector("[data-stt-lessons-btn]"),
  );
  fillDinnerPromptsCard(panel.querySelector('[data-section="dinner-prompts"]'), detail);
  fillSubPlanCard(panel.querySelector('[data-section="sub-plan"]'), detail);
  fillAnchorChartCard(panel.querySelector('[data-section="anchor-chart"]'), detail);
  fillAccessBridgeCard(panel.querySelector('[data-section="access-bridge"]'), studio);
  const toolsBtn = panel.querySelector("[data-stt-tools-btn]");
  const syncToolsButton = () => {
    if (!toolsBtn) return;
    const filled = ["dinner-prompts", "sub-plan", "anchor-chart", "access-bridge"].some(
      (key) => panel.querySelector(`[data-section="${key}"]`)?.childElementCount,
    );
    toolsBtn.hidden = !(filled || languageSnapshotFlag.isEnabled());
  };
  syncToolsButton();
  sectionNav.restore();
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
  panel.querySelector("#sttLanguageSnapshot")?.addEventListener("change", (e) => {
    languageSnapshotFlag.setLocalOverride(e.target.checked);
    const details = panel.querySelector('[data-section="snapshot"]');
    if (details) details.hidden = !e.target.checked;
    syncToolsButton();
  });
  panel
    .querySelector("#sttLanguageMovePassport")
    ?.addEventListener("change", (e) =>
      languageMovePassportFlag.setLocalOverride(e.target.checked),
    );
  const snapshotHost = panel.querySelector("[data-snapshot-host]");
  if (snapshotHost && languageSnapshotFlag.isEnabled()) renderSnapshotPanel(snapshotHost);
  panel
    .querySelector("#sttCaseFile")
    ?.addEventListener("change", (e) => setCaseFileOverride(e.target.checked));
}
