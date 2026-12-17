// Language Studio Player — studio home (v3): sticky section nav, logical learning flow,
// publisher-grade hero & activity gallery, teacher prep & differentiation guide,
// interactive exit ticket with word/connector bank + self-check, and categorized Print & Download Center.
import {
  LEVEL_INFO,
  announce,
  copyText,
  h,
  saveProgress,
  starSvg,
  wordCount,
} from "./studio-core.js";
import { createExportCard, openExportDialog } from "../export-bar.js";
import { icon } from "./studio-icons.js";
import { lessonsSection } from "./studio-lessons.js";
import { mentorSection, wordWall } from "./studio-words.js";
import { languageMovePassportFlag, languageSnapshotFlag } from "./studio-kinds/_flags.js";
import { activityStateKey, storeGet, storeSet } from "./studio-core.js";
import { activityFinderLessons, activityFinderOptions } from "./studio-activity-finder.js";
import { buildSnapshotAttempt, hasEvidence } from "../../shared/bcpss/language-snapshot.mjs";
import {
  hasStamp,
  recordStamp,
  stampId,
  transfersFor,
} from "../../shared/bcpss/language-move-passport.mjs";
import { encodeCode } from "../studio/core/evidence.js";
import {
  buildCaseFile,
  caseFileEnabled,
  completedActivityTitles,
} from "../../shared/bcpss/case-file.mjs";

const FORMATS = [
  ["html", "Print"],
  ["pdf", "PDF"],
  ["docx", "Word"],
];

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

const RESOURCES = [
  [
    "book",
    "Student activity book",
    "Every activity, word bank, and frames in one printable book",
    "book",
    false,
    "packets",
  ],
  [
    "cards",
    "Vocabulary flashcards",
    "Cut-and-keep two-sided word cards with Spanish support",
    "cards",
    false,
    "centers",
  ],
  [
    "Vocabulary",
    "Word wall strips",
    "Large-print vocabulary strips for your classroom focus wall",
    "wall",
    false,
    "displays",
  ],
  [
    "Reading",
    "Mentor sentence poster",
    "Color-coded anchor chart breaking down the unit mentor sentence",
    "poster",
    false,
    "displays",
  ],
  [
    "Writing",
    "Sentence strips",
    "Differentiated academic sentence frames for desks or pocket charts",
    "strips",
    false,
    "displays",
  ],
  [
    "Speaking",
    "Partner talk cards",
    "Structured conversation deck for pairs and small groups",
    "talk",
    false,
    "centers",
  ],
  [
    "Game",
    "Vocabulary bingo",
    "Six unique student boards plus a teacher call sheet",
    "bingo",
    false,
    "centers",
  ],
  [
    "check",
    "Unit answer key",
    "Complete answers, model responses, and teacher look-fors",
    "key",
    true,
    "teacher",
  ],
  [
    "book",
    "Unit overview & plan",
    "One-page teacher planning summary, standards, and pacing notes",
    "packet",
    true,
    "teacher",
  ],
];

const PRINT_GROUPS = [
  {
    id: "packets",
    title: "Student Packets & Workbooks",
    note: "Ready-to-copy student workbooks at the selected WIDA level",
  },
  {
    id: "displays",
    title: "Classroom Wall Displays & Anchor Charts",
    note: "Print and post on your focus wall or project during whole-group lessons",
  },
  {
    id: "centers",
    title: "Hands-On Centers & Partner Decks",
    note: "Cut-and-go flashcards, bingo boards, and partner talk cards",
  },
  {
    id: "teacher",
    title: "Teacher Keys & Planning Guides",
    note: "Teacher-only answer keys, scoring rubrics, and pacing summaries",
  },
];

const WIDA_OPTIONS = [
  ["1_2", "L1–2 Starter"],
  ["3_4", "L3–4 Core"],
  ["5_6", "L5–6 Stretch"],
];

export const widaOf = (level) => String(level || "l3_4").replace(/^l/i, "") || "3_4";

export const exportUrl = (unitId, format, part, wida = "3_4") =>
  `/api/bcpss/export/${encodeURIComponent(unitId)}?format=${format}&part=${part}&wida=${encodeURIComponent(wida)}${format === "html" ? "" : "&download=1"}`;

export function unitExportItems(app) {
  const wida = widaOf(app.level);
  const base = app.family ? RESOURCES.filter((r) => !r[4]) : RESOURCES;
  const list =
    app.detail?.writing && !app.family
      ? [
          ...base,
          [
            "Writing",
            "Writing Lab packet",
            "The whole Writing Revolution path on paper, at your level",
            "writing",
            false,
            "packets",
          ],
          [
            "check",
            "Writing Lab teacher guide",
            "Models for every level, answers, and scoring rubric",
            "writing-key",
            true,
            "teacher",
          ],
        ]
      : base;
  return list.map(([, title, desc, part]) => ({
    title,
    desc,
    printUrl: exportUrl(app.unitId, "html", part, wida),
    pdfUrl: exportUrl(app.unitId, "pdf", part, wida),
    docxUrl: exportUrl(app.unitId, "docx", part, wida),
  }));
}

function ring(done, total) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("class", "sh-ring");
  svg.setAttribute("aria-hidden", "true");
  for (const [cls, len] of [
    ["sh-ring__track", c],
    ["sh-ring__bar", total ? c * (done / total) : 0],
  ]) {
    const circle = document.createElementNS(ns, "circle");
    Object.entries({ cx: 32, cy: 32, r, class: cls, "stroke-dasharray": `${len} ${c}` }).forEach(
      ([k, v]) => circle.setAttribute(k, String(v)),
    );
    svg.append(circle);
  }
  return svg;
}

function jumpNav(app) {
  const acts = app.studio.activities.filter((_, i) => app.allowed(i + 1));
  const links = [
    ["#words", `Word Wall (${app.studio.vocab?.length || 0})`],
    ["#sentence", "Mentor Sentence"],
    ["#activities", `Find activities (${acts.length})`],
    !app.family && app.detail?.writing ? ["#writing-lab", "Writing Lab"] : null,
    !app.family ? ["#exit", "Exit Ticket"] : null,
    !app.family ? ["#lessons", "Lessons"] : null,
    !app.family ? ["#teacher-prep", "Teacher Guide"] : null,
    !app.family ? ["#printables", "Print Pack"] : null,
  ].filter(Boolean);

  return h(
    "nav",
    { class: "sh-jump no-print", "aria-label": "Jump to section in this studio" },
    links.map(([href, label]) => h("a", { class: "sh-jump__link", href }, label)),
  );
}

function hero(app, nextIdx) {
  const { unit, studio, progress } = app;
  const all = studio.activities;
  const acts = all.filter((_, i) => app.allowed(i + 1));
  const done = acts.filter((a) => progress.stars[all.indexOf(a) + 1]).length;
  const totalStars = acts.reduce((n, a) => n + (progress.stars[all.indexOf(a) + 1] || 0), 0);
  const totalMinutes = acts.reduce((n, a) => n + (Number(a.minutes) || 0), 0);
  const next = nextIdx ? all[nextIdx - 1] : null;
  const levelInfo = LEVEL_INFO[app.level];
  const can = (text, label) =>
    h(
      "li",
      { class: "sh-can" },
      h("span", { class: "sh-can__tick" }, icon("check", 16)),
      h("span", null, h("b", null, label), text),
    );
  return h(
    "header",
    { class: "sh-hero" },
    h(
      "div",
      { class: "sh-hero__main" },
      h(
        "p",
        { class: "sh-hero__chips" },
        h("span", { class: "st-tag sh-chip-curr" }, unit.curriculum_name),
        h("span", { class: "st-tag" }, `Grade ${unit.grade}`),
        h("span", { class: "st-tag" }, unit.subject),
        h("span", { class: "st-tag sh-chip-wida" }, `${levelInfo.name} · ${levelInfo.wida}`),
      ),
      h("h1", null, unit.unit_title),
      h("p", { class: "sh-bigq" }, h("span", null, "Big question"), studio.essential_question),
      h(
        "ul",
        { class: "sh-cans", "aria-label": "I can statements" },
        can(studio.can_do.content.replace(/^I can\s+/i, ""), "I can "),
        can(studio.can_do.language.replace(/^I can\s+/i, ""), "I can "),
      ),
      h(
        "div",
        { class: "sh-hero__stats", "aria-label": "Studio overview" },
        h(
          "span",
          { class: "sh-stat" },
          h("strong", null, String(studio.vocab?.length || 0)),
          " focus words",
        ),
        h(
          "span",
          { class: "sh-stat" },
          h("strong", null, String(acts.length)),
          " interactive activities",
        ),
        totalMinutes
          ? h("span", { class: "sh-stat" }, h("strong", null, `~${totalMinutes}`), " min practice")
          : null,
        !app.family
          ? h(
              "a",
              { class: "sh-stat sh-stat--link", href: "#printables" },
              icon("print", 15),
              "Print & Download Pack",
            )
          : null,
      ),
    ),
    h(
      "aside",
      { class: "sh-next", "aria-label": "Your progress" },
      h(
        "div",
        { class: "sh-next__ring" },
        ring(done, acts.length),
        h("span", { class: "sh-next__num" }, `${done}/${acts.length}`),
      ),
      h(
        "div",
        { class: "sh-next__text" },
        h(
          "p",
          { class: "sh-next__label" },
          done ? `${done} of ${acts.length} done · ${totalStars} ★` : "Ready when you are",
        ),
        next
          ? h("p", { class: "sh-next__title" }, `Up next: ${next.title}`)
          : h(
              "p",
              { class: "sh-next__title" },
              app.family
                ? "All activities complete. Great practice!"
                : "All activities complete. Finish with the exit ticket!",
            ),
      ),
      next
        ? h(
            "button",
            {
              type: "button",
              class: "st-btn st-btn--primary st-btn--lg sh-next__go",
              onclick: () => app.go(nextIdx),
            },
            done ? "Continue" : "Start",
            icon("arrow", 20),
          )
        : h(
            "a",
            {
              class: "st-btn st-btn--primary st-btn--lg sh-next__go",
              href: app.family ? "#activities" : "#exit",
            },
            app.family ? "Play again" : "Exit ticket",
            icon("arrow", 20),
          ),
    ),
  );
}

function activityCard(app, act, i, isNext, shownNo) {
  const index = i + 1;
  const earned = app.progress.stars[index] || 0;
  const kindLabel = KIND_LABELS[act.kind] || "";
  const meta = (name, text) => h("span", { class: "sh-meta" }, icon(name, 16), text);
  return h(
    "article",
    {
      class: `sh-act${isNext ? " is-next" : ""}`,
      "data-domain": act.domain,
      "data-done": earned ? "1" : null,
    },
    h(
      "div",
      { class: "sh-act__top" },
      h("span", { class: "sh-act__icon" }, icon(act.domain, 24)),
      h("span", { class: "st-tag", "data-domain": act.domain }, act.domain),
      kindLabel ? h("span", { class: "sh-act__kind" }, kindLabel) : null,
      isNext ? h("span", { class: "sh-act__badge" }, "Up next") : null,
      h("span", { class: "sh-act__num", "aria-hidden": "true" }, String(shownNo).padStart(2, "0")),
    ),
    h("h3", null, act.title),
    h("p", { class: "sh-act__mission" }, act.mission),
    h(
      "p",
      { class: "sh-act__meta" },
      meta("clock", `${act.minutes} min`),
      meta("people", act.grouping),
    ),
    h(
      "div",
      { class: "sh-act__foot" },
      h(
        "span",
        { class: "st-stars sh-act__stars", role: "img", "aria-label": `${earned} of 3 stars` },
        [1, 2, 3].map((n) => starSvg(n <= earned)),
      ),
      h(
        "button",
        {
          type: "button",
          class: `st-btn ${isNext ? "st-btn--primary" : ""}`,
          "aria-label": `${earned ? "Play again" : "Start"}: ${act.title}`,
          onclick: () => app.go(index),
        },
        earned ? "Play again" : "Start",
        icon(earned ? "flip" : "play", 16, { filled: !earned }),
      ),
    ),
    app.family
      ? null
      : h(
          "div",
          { class: "sh-act__extras" },
          act.tip
            ? h(
                "details",
                { class: "st-tip" },
                h("summary", null, "Teacher tip"),
                h("p", null, act.tip),
              )
            : null,
          h(
            "div",
            { class: "sh-act__prints" },
            h(
              "a",
              {
                class: "sh-act__print",
                href: exportUrl(app.unitId, "html", `activity-${index}`, widaOf(app.level)),
                target: "_blank",
                rel: "noopener",
                "aria-label": `Print: ${act.title}`,
              },
              icon("print", 15),
              "Print",
            ),
            h(
              "a",
              {
                class: "sh-act__print",
                href: exportUrl(app.unitId, "pdf", `activity-${index}`, widaOf(app.level)),
                target: "_blank",
                rel: "noopener",
                "aria-label": `PDF: ${act.title}`,
              },
              "PDF",
            ),
            h(
              "a",
              {
                class: "sh-act__print",
                href: exportUrl(app.unitId, "docx", `activity-${index}`, widaOf(app.level)),
                download: "",
                "aria-label": `Download Word (.docx): ${act.title}`,
              },
              "Word",
            ),
          ),
        ),
  );
}

// Language Snapshot (Feature 8): collects the real, already-saved signals from each activity this
// student has done on this unit/device (Listening Ladder rungs, Fading Frames rungs still needed,
// Why That's Tricky misconceptions hit) and lets the student copy an anonymous code for their
// teacher. Nothing is ever sent anywhere; the code is built and shown entirely on-device.
function languageSnapshotSection(app) {
  if (app.family || !languageSnapshotFlag.isEnabled()) return null;
  const activities = (app.studio.activities || []).map((a, i) => ({
    index: i + 1,
    kind: a.kind,
    domain: a.domain,
    state: storeGet(activityStateKey(app.unitId, i + 1)),
  }));
  const attempt = buildSnapshotAttempt({ unitId: app.unitId, wida: app.level, activities });
  const area = h("textarea", { class: "stp-code", readonly: true, rows: "3" });
  const status = h("p", { class: "stp-note", role: "status", "aria-live": "polite" });
  const refresh = () => {
    const code = hasEvidence(attempt) ? encodeCode(attempt) : "";
    area.value = code;
    status.textContent = code
      ? ""
      : "Do a few activities first, then come back to share your evidence.";
  };
  refresh();
  const copy = h(
    "button",
    {
      type: "button",
      class: "st-btn",
      onclick: async () => {
        if (!area.value) return;
        const ok = await copyText(area.value);
        status.textContent = ok
          ? "Copied. Paste it where your teacher asks."
          : "Could not copy automatically — select the text above and copy it.";
        announce(status.textContent);
      },
    },
    "Share with my teacher",
  );
  return h(
    "details",
    { class: "sh-snapshot" },
    h("summary", null, "Share with my teacher"),
    h(
      "p",
      { class: "stp-note" },
      "This code has no name in it. It only shows how your activities went on this device.",
    ),
    area,
    copy,
    status,
  );
}

// Language Move Passport (Feature 10): the unit's own cross_subject_transfers become stamps.
// A unit with no recorded transfer shows nothing - never an invented one.
function passportSection(app) {
  if (app.family || !languageMovePassportFlag.isEnabled()) return null;
  const transfers = transfersFor(app.detail);
  if (!transfers.length) return null;
  const passport = storeGet("bcpss-passport") || { stamps: {} };
  const rows = transfers.map((t) => {
    const id = stampId(app.unitId, t);
    const collected = hasStamp(passport, id);
    const btn = h(
      "button",
      {
        type: "button",
        class: "st-btn st-btn--sm",
        disabled: collected,
        onclick: () => {
          storeSet("bcpss-passport", recordStamp(passport, id, { move: t.move_name }));
          btn.disabled = true;
          btn.textContent = "Stamp collected";
          announce(`Stamp collected: ${t.move_name}.`);
        },
      },
      collected ? "Stamp collected" : "Collect stamp",
    );
    return h(
      "li",
      { class: "sh-passport-row" },
      h("b", null, t.move_name),
      h("span", null, ` also appears in ${t.subject} (${t.unit_title})`),
      t.cross_subject_bridge_note
        ? h("p", { class: "stp-note" }, t.cross_subject_bridge_note)
        : null,
      btn,
    );
  });
  return h(
    "details",
    { class: "sh-passport", open: true },
    h("summary", null, "Language Move Passport"),
    h("ul", null, ...rows),
  );
}

function gallery(app, nextIdx) {
  const writing = app.family ? null : app.detail?.writing;
  const lessons = activityFinderLessons(app.studio, writing);
  const selected = { lesson: "", domain: "", type: "" };
  const availableOptions = (lessonId, domain) => activityFinderOptions(app.studio, writing, lessonId, domain)
    .filter((item) => !item.activity || app.allowed(item.index + 1));
  const visibleLessons = lessons.filter((lesson) =>
    ["Reading", "Writing"].some((domain) => availableOptions(lesson.id, domain).length),
  );
  const grid = h("div", { class: "sh-gallery", id: "shGallery" });
  const statusLine = h("p", { class: "sh-sub sh-gallery-status", role: "status", "aria-live": "polite" });
  const lessonSelect = h("select", { class: "sh-finder__select", id: "shFinderLesson", "aria-describedby": "shFinderHelp" }, h("option", { value: "" }, "Choose a lesson"));
  const domainSelect = h("select", { class: "sh-finder__select", id: "shFinderDomain", disabled: true }, h("option", { value: "" }, "Choose reading or writing"));
  const typeSelect = h("select", { class: "sh-finder__select", id: "shFinderType", disabled: true }, h("option", { value: "" }, "Choose an activity type"));
  const searchInput = h("input", { type: "search", class: "sh-search__input", placeholder: "Search activities…", "aria-label": "Search the selected lesson activities", autocomplete: "off" });
  const paint = () => {
    const options = availableOptions(selected.lesson, selected.domain);
    const relevant = options.filter((item) => item.type === selected.type);
    const query = searchInput.value.trim().toLowerCase();
    const matches = query ? relevant.filter((item) => `${item.title} ${item.purpose || ""} ${item.activity?.mission || ""}`.toLowerCase().includes(query)) : relevant;
    const cards = matches.map((item, n) => {
      if (item.activity) {
        const index = item.index;
        return activityCard(app, item.activity, index, index + 1 === nextIdx, n + 1);
      }
      return h("article", { class: "sh-act sh-act--twr", "data-domain": item.domain },
        h("div", { class: "sh-act__top" }, h("span", { class: "sh-act__icon" }, icon("writing", 24)), h("span", { class: "st-tag", "data-domain": "Writing" }, "TWR writing"), h("span", { class: "sh-act__kind" }, item.title)),
        h("h3", null, item.title),
        h("p", { class: "sh-act__mission" }, item.purpose),
        h("p", { class: "sh-act__meta" }, "Unit-specific instruction · Rehearse the move, then use it in your own writing."),
        h("div", { class: "sh-act__foot" }, h("a", { class: "st-btn st-btn--primary", href: `/bcpss-teachers/writing-lab/?unit=${encodeURIComponent(app.unitId)}&level=${encodeURIComponent(app.level)}&step=${encodeURIComponent(item.step)}` }, "Open this activity")),
      );
    });
    grid.replaceChildren(...(cards.length ? cards : [h("div", { class: "st-card sh-empty" }, h("p", null, relevant.length ? "No activities match that search." : "Choose a lesson, then a focus and activity type to see your options."))]));
    statusLine.textContent = relevant.length && selected.type ? `Showing ${matches.length} of ${relevant.length} activities for this lesson and focus.` : "Activities are grouped by the lesson skill they teach and the language work students will do.";
  };
  const refreshType = () => {
    const options = availableOptions(selected.lesson, selected.domain);
    const unique = [...new Map(options.map((item) => [item.type, item])).values()];
    typeSelect.replaceChildren(h("option", { value: "" }, "Choose an activity type"), ...unique.map((item) => h("option", { value: item.type }, item.typeTitle)));
    typeSelect.disabled = !selected.domain || unique.length === 0;
    selected.type = "";
    paint();
  };
  const refreshDomain = () => {
    const lesson = lessons.find((item) => item.id === selected.lesson);
    const domains = ["Reading", "Writing"].filter((domain) => lesson?.[`has${domain}`] && availableOptions(selected.lesson, domain).length);
    domainSelect.replaceChildren(h("option", { value: "" }, "Choose reading or writing"), ...domains.map((domain) => h("option", { value: domain }, domain)));
    domainSelect.disabled = !selected.lesson || domains.length === 0;
    selected.domain = "";
    refreshType();
  };
  lessonSelect.replaceChildren(h("option", { value: "" }, "Choose a lesson"), ...visibleLessons.map((lesson) => h("option", { value: lesson.id }, `Lesson ${lesson.sequence} · ${lesson.title}`)));
  lessonSelect.addEventListener("change", () => { selected.lesson = lessonSelect.value; refreshDomain(); });
  domainSelect.addEventListener("change", () => { selected.domain = domainSelect.value; refreshType(); });
  typeSelect.addEventListener("change", () => { selected.type = typeSelect.value; paint(); });
  searchInput.addEventListener("input", paint);
  paint();
  return h("section", { class: "sh-section", id: "activities", "aria-labelledby": "shActH" },
    h("div", { class: "sh-sechead" }, h("p", { class: "sh-eyebrow" }, "Find activities for your unit"), h("h2", { id: "shActH" }, "Start with a lesson"), h("p", { class: "sh-sub", id: "shFinderHelp" }, "Choose a lesson, then focus on reading or writing, then select an activity type. Writing activities teach a move, let students rehearse it, and bring it back to this unit's content.")),
    h("div", { class: "sh-finder", "aria-label": "Find activities by lesson, language focus, and activity type" },
      h("label", { class: "sh-finder__field", for: "shFinderLesson" }, h("span", { class: "sh-finder__step" }, "1 · Lesson"), lessonSelect),
      h("label", { class: "sh-finder__field", for: "shFinderDomain" }, h("span", { class: "sh-finder__step" }, "2 · Focus"), domainSelect),
      h("label", { class: "sh-finder__field", for: "shFinderType" }, h("span", { class: "sh-finder__step" }, "3 · Activity type"), typeSelect),
    ),
    h("div", { class: "sh-controls-bar sh-finder__search" }, searchInput),
    statusLine,
    grid,
  );
}

function exitTicket(app) {
  const e = app.studio.exit_ticket;
  const vocabTerms = (app.studio.vocab || []).map((v) => v.term);
  const connectors = app.studio.connectors || [];
  const area = h("textarea", {
    class: "sh-exit__area",
    rows: "4",
    "aria-label": "Your exit ticket answer",
    placeholder: "Write your answer here… Tap any word or connector above to add it.",
  });
  area.value = app.progress.exit || "";
  const count = h("span", { class: "sh-exit__count" });

  const insertToken = (token) => {
    const start = area.selectionStart ?? area.value.length;
    const end = area.selectionEnd ?? area.value.length;
    const before = area.value.slice(0, start);
    const after = area.value.slice(end);
    const padBefore = before && !/\s$/.test(before) ? " " : "";
    const padAfter = after && !/^\s/.test(after) ? " " : " ";
    area.value = `${before}${padBefore}${token}${padAfter}${after}`;
    const pos = before.length + padBefore.length + token.length + padAfter.length;
    area.focus();
    area.setSelectionRange(pos, pos);
    refresh();
  };

  const wordBankRow =
    vocabTerms.length || connectors.length
      ? h(
          "div",
          { class: "sh-exit__bank" },
          vocabTerms.length
            ? h(
                "div",
                { class: "sh-exit__bank-group" },
                h("span", { class: "sh-exit__bank-label" }, "Tap to add a unit word:"),
                ...vocabTerms.map((term) =>
                  h(
                    "button",
                    {
                      type: "button",
                      class: "sh-word-chip",
                      onclick: () => insertToken(term),
                    },
                    term,
                  ),
                ),
              )
            : null,
          connectors.length
            ? h(
                "div",
                { class: "sh-exit__bank-group" },
                h("span", { class: "sh-exit__bank-label" }, "Connectors:"),
                ...connectors.map((c) =>
                  h(
                    "button",
                    {
                      type: "button",
                      class: "sh-word-chip sh-word-chip--conn",
                      onclick: () => insertToken(c),
                    },
                    c,
                  ),
                ),
              )
            : null,
        )
      : null;

  const chkWords = h("li", { class: "sh-rubric__item" }, "10+ words written");
  const chkVocab = h("li", { class: "sh-rubric__item" }, "Uses a unit word");
  const chkConn = h("li", { class: "sh-rubric__item" }, "Uses a connector");
  const chkPunct = h("li", { class: "sh-rubric__item" }, "Complete sentence (. ! ?)");
  const rubric = h(
    "ul",
    { class: "sh-rubric", "aria-label": "Self-check checklist" },
    chkWords,
    vocabTerms.length ? chkVocab : null,
    connectors.length ? chkConn : null,
    chkPunct,
  );

  const model = h(
    "div",
    { class: "sh-exit__model", hidden: true },
    h("p", { class: "sh-eyebrow" }, "One strong answer"),
    h("p", null, e.model),
  );
  const showBtn = h(
    "button",
    { type: "button", class: "st-btn", disabled: true },
    icon("eye", 18),
    "Show a strong answer",
  );
  const copyBtn = h("button", { type: "button", class: "st-btn st-btn--ghost" }, "Copy my answer");
  const hint = h("p", { class: "sh-exit__hint" });

  const refresh = () => {
    const val = area.value;
    const low = val.toLowerCase();
    const n = wordCount(val);
    count.textContent = `${n} word${n === 1 ? "" : "s"}`;
    showBtn.disabled = n < 10;
    hint.textContent =
      n < 10 ? "Write at least 10 words to unlock a strong answer to compare with." : "";
    chkWords.classList.toggle("is-met", n >= 10);
    chkVocab.classList.toggle(
      "is-met",
      vocabTerms.some((t) => low.includes(t.toLowerCase())),
    );
    chkConn.classList.toggle(
      "is-met",
      connectors.some((c) => low.includes(c.toLowerCase())),
    );
    chkPunct.classList.toggle("is-met", /[.!?]\s*$/.test(val.trim()) && n >= 4);
    saveProgress(app.unitId, { exit: val });
  };

  area.addEventListener("input", refresh);
  showBtn.addEventListener("click", () => {
    model.hidden = !model.hidden;
    showBtn.lastChild.textContent = model.hidden
      ? "Show a strong answer"
      : "Hide the strong answer";
  });
  copyBtn.addEventListener("click", async () => {
    announce(
      (await copyText(area.value)) ? "Copied." : "Copy did not work. Select the text and copy it.",
    );
  });
  refresh();

  return h(
    "section",
    { class: "sh-section", id: "exit", "aria-labelledby": "shExitH" },
    h(
      "div",
      { class: "sh-sechead" },
      h("p", { class: "sh-eyebrow" }, app.detail?.writing ? "Step 5" : "Step 4"),
      h("h2", { id: "shExitH" }, "Exit ticket"),
      h(
        "p",
        { class: "sh-sub" },
        "Show what you learned using unit vocabulary and academic connectors.",
      ),
    ),
    h(
      "div",
      { class: "sh-exit st-card" },
      h("p", { class: "sh-exit__prompt" }, e.prompt),
      h("p", { class: "sh-exit__frame" }, h("span", null, "Try this frame"), e.frame),
      wordBankRow,
      area,
      rubric,
      h("div", { class: "sh-exit__bar" }, count, copyBtn, showBtn),
      hint,
      model,
    ),
  );
}

// Writing Lab: the unit's Writing Revolution path (sentence strategies -> outline -> paragraph). /bcpss-teachers/writing-lab/
function writingLab(app) {
  const w = app.detail?.writing;
  if (!w) return null;
  const href = `/bcpss-teachers/writing-lab/?unit=${encodeURIComponent(app.unitId)}&level=${app.level}`;
  const wida = widaOf(app.level);
  const steps = [
    "Notes",
    "Because · But · So",
    "Stretch a sentence",
    "Appositives",
    "Clue words",
    "Outline",
    "Draft & revise",
  ];
  return h(
    "section",
    { class: "sh-section", id: "writing-lab", "aria-labelledby": "shWlH" },
    h(
      "div",
      { class: "sh-sechead" },
      h("p", { class: "sh-eyebrow" }, "Step 4 · Write about it"),
      h("h2", { id: "shWlH" }, "Writing Lab"),
    ),
    h(
      "div",
      { class: "sh-wl st-card" },
      h(
        "div",
        { class: "sh-wl__text" },
        h("h3", null, w.title),
        h("p", null, w.prompt[app.level] || w.prompt.l3_4),
        h("ol", { class: "sh-wl__steps" }, ...steps.map((x) => h("li", null, x))),
      ),
      h(
        "div",
        { class: "sh-wl__actions" },
        h("a", { class: "st-btn st-btn--primary st-btn--lg", href }, "Open Writing Lab →"),
        h(
          "a",
          {
            class: "st-btn st-btn--lg sh-wl__twr",
            "data-twr-button": "",
            href: `${href}&step=bbs`,
            "aria-label": `TWR sentence strategies: Writing Revolution practice for ${w.title}`,
          },
          "TWR sentence strategies →",
        ),
        h(
          "div",
          { class: "sh-wl__exports" },
          h(
            "a",
            {
              class: "st-btn st-btn--sm",
              href: exportUrl(app.unitId, "pdf", "writing", wida),
              target: "_blank",
              rel: "noopener",
            },
            "PDF Packet",
          ),
          h(
            "a",
            {
              class: "st-btn st-btn--sm",
              href: exportUrl(app.unitId, "docx", "writing", wida),
              download: "",
            },
            "Word (.docx)",
          ),
        ),
      ),
    ),
  );
}

// Case File (Part 2 Feature 16): the unit's own lesson_arc phases, read back as a case. Each
// phase's own real `activities` list (confirmed live data) unlocks a clue once the student
// completes one of its named activities - no timers, no score, no invented mystery content.
function caseFileSection(app) {
  if (app.family || !caseFileEnabled()) return null;
  const arc = app.detail?.connections?.[0]?.lesson_arc;
  if (!arc?.length) return null;
  const titles = completedActivityTitles(app.studio.activities, app.progress.stars);
  const clues = buildCaseFile(arc, titles);
  if (!clues.some((c) => c.unlocked)) {
    return h(
      "details",
      { class: "sh-case" },
      h("summary", null, "Case File"),
      h("p", { class: "stp-note" }, "Complete an activity to open your first clue."),
    );
  }
  return h(
    "details",
    { class: "sh-case", open: true },
    h("summary", null, "Case File"),
    h(
      "ol",
      { class: "sh-case-clues" },
      clues
        .filter((c) => c.unlocked)
        .map((c) =>
          h(
            "li",
            { class: "sh-case-clue" },
            h("b", null, c.phase),
            h("span", null, `: ${c.focus}`),
          ),
        ),
    ),
  );
}

/** Teacher Prep & Differentiation Guide: surfaces connectors, watchouts, misconceptions, and 3-tier WIDA frames. */
function teacherPrepSection(app) {
  const { connectors = [], watchouts = [], misconception, frames = {} } = app.studio;
  if (!connectors.length && !watchouts.length && !misconception && !Object.keys(frames).length) {
    return null;
  }
  const tierCols = [
    ["l1_2", "Starter · WIDA L1–2"],
    ["l3_4", "Core · WIDA L3–4"],
    ["l5_6", "Stretch · WIDA L5–6"],
  ].filter(([k]) => frames[k]?.length);

  return h(
    "section",
    { class: "sh-section", id: "teacher-prep", "aria-labelledby": "shPrepH" },
    h(
      "div",
      { class: "sh-sechead" },
      h("p", { class: "sh-eyebrow" }, "For teachers · Co-planning"),
      h("h2", { id: "shPrepH" }, "Teacher Prep & Differentiation Guide"),
      h(
        "p",
        { class: "sh-sub" },
        "Academic connectors, multilingual watch-outs, common misconceptions, and side-by-side WIDA frames.",
      ),
    ),
    h(
      "div",
      { class: "sh-prep-grid" },
      connectors.length
        ? h(
            "article",
            { class: "st-card sh-prep-card" },
            h("h3", null, "Unit Connectors & Signal Words"),
            h(
              "p",
              { class: "sh-prep-note" },
              "Post these on the board and prompt students to use them when explaining ideas.",
            ),
            h(
              "div",
              { class: "sh-conn-chips" },
              connectors.map((c) => h("span", { class: "sh-conn-chip" }, c)),
            ),
          )
        : null,
      misconception
        ? h(
            "article",
            { class: "st-card sh-prep-card sh-prep-card--warn" },
            h("h3", null, "Common Misconception & Redirect"),
            h(
              "p",
              { class: "sh-prep-line" },
              h("b", null, "What students often do: "),
              misconception.pattern,
            ),
            h(
              "p",
              { class: "sh-prep-line sh-prep-fix" },
              h("b", null, "Quick redirect: "),
              misconception.redirect,
            ),
          )
        : null,
      watchouts.length
        ? h(
            "article",
            { class: "st-card sh-prep-card sh-prep-card--wide" },
            h("h3", null, "Multilingual Learner Watch-Outs"),
            h(
              "ul",
              { class: "sh-watchouts" },
              watchouts.map((w) =>
                h(
                  "li",
                  { class: "sh-watchout" },
                  h("span", { class: "st-tag" }, w.group),
                  h("p", null, h("b", null, "Watch for: "), w.issue),
                  h("p", { class: "sh-prep-fix" }, h("b", null, "Move: "), w.fix),
                ),
              ),
            ),
          )
        : null,
      tierCols.length
        ? h(
            "article",
            { class: "st-card sh-prep-card sh-prep-card--wide" },
            h("h3", null, "WIDA Differentiation At-a-Glance"),
            h(
              "div",
              { class: "sh-tier-grid" },
              tierCols.map(([k, title]) =>
                h(
                  "div",
                  { class: `sh-tier-col${app.level === k ? " is-active" : ""}` },
                  h("h4", null, title),
                  h(
                    "ul",
                    null,
                    frames[k].map((f) => h("li", null, f)),
                  ),
                ),
              ),
            ),
          )
        : null,
    ),
  );
}

function resources(app) {
  let packWida = widaOf(app.level);
  const list = app.detail?.writing
    ? [
        ...RESOURCES,
        [
          "Writing",
          "Writing Lab packet",
          "The whole Writing Revolution path on paper, at your level",
          "writing",
          false,
          "packets",
        ],
        [
          "check",
          "Writing Lab teacher guide",
          "Models for every level, answers, and scoring rubric",
          "writing-key",
          true,
          "teacher",
        ],
      ]
    : RESOURCES;

  const linkNodes = [];
  const updateLinks = () => {
    for (const { a, part, fmt } of linkNodes) {
      a.href = exportUrl(app.unitId, fmt, part, packWida);
    }
  };

  const levelBtns = WIDA_OPTIONS.map(([val, label]) => {
    const btn = h(
      "button",
      { type: "button", class: "sh-pack-lvl", "aria-pressed": String(val === packWida) },
      label,
    );
    btn.addEventListener("click", () => {
      packWida = val;
      for (const b of levelBtns) b.setAttribute("aria-pressed", String(b === btn));
      updateLinks();
      announce(`Print pack switched to ${label}.`);
    });
    return btn;
  });

  const groups = PRINT_GROUPS.map((g) => {
    const items = list.filter((r) => r[5] === g.id);
    if (!items.length) return null;
    const rows = items.map(([ic, name, desc, part, isTeacher]) =>
      h(
        "li",
        { class: `sh-res${isTeacher ? " sh-res--teacher" : ""}` },
        h("span", { class: "sh-res__icon" }, icon(ic, 22)),
        h(
          "span",
          { class: "sh-res__text" },
          h(
            "b",
            null,
            name,
            isTeacher ? h("span", { class: "sh-res__badge" }, "Teacher only") : null,
          ),
          h("span", null, desc),
        ),
        h(
          "span",
          { class: "sh-res__links" },
          FORMATS.map(([f, label]) => {
            const a = h(
              "a",
              {
                class: `st-btn st-btn--sm${f === "pdf" ? " st-btn--primary" : ""}`,
                href: exportUrl(app.unitId, f, part, packWida),
                target: f === "docx" ? null : "_blank",
                rel: f === "docx" ? null : "noopener",
                download: f === "docx" ? "" : null,
                "aria-label": `${name}, ${label}`,
              },
              label,
            );
            linkNodes.push({ a, part, fmt: f });
            return a;
          }),
        ),
      ),
    );
    return h(
      "div",
      { class: "sh-res-group" },
      h(
        "div",
        { class: "sh-res-group__head" },
        h("h3", null, g.title),
        h("p", { class: "sh-sub" }, g.note),
      ),
      h("ul", { class: "sh-reslist st-card" }, rows),
    );
  }).filter(Boolean);

  return h(
    "section",
    { class: "sh-section", id: "printables", "aria-labelledby": "shResH" },
    h(
      "div",
      { class: "sh-pack-head" },
      h(
        "div",
        { class: "sh-sechead" },
        h("p", { class: "sh-eyebrow" }, "Take it with you · Publisher-ready printables"),
        h("h2", { id: "shResH" }, "Print & Download Center"),
        h(
          "p",
          { class: "sh-sub" },
          "Switch WIDA levels below to download differentiated PDFs, print sheets, or editable Word (.docx) files.",
        ),
      ),
      h(
        "div",
        {
          class: "sh-pack-level",
          role: "group",
          "aria-label": "Choose WIDA level for printable downloads",
        },
        h("span", { class: "sh-pack-level__label" }, "Download level:"),
        ...levelBtns,
      ),
    ),
    ...groups,
  );
}

export function renderHome(root, app) {
  const acts = app.studio.activities;
  const nextIdx = acts.findIndex((_, i) => app.allowed(i + 1) && !app.progress.stars[i + 1]) + 1;
  const levelInfo = LEVEL_INFO[app.level];
  const levelName = levelInfo.name;
  const wida = widaOf(app.level);
  const topExport = createExportCard({
    title: "Print & Download Unit Materials",
    subtitle: `${app.unit.unit_title} · Student Activity Book (${levelName} · ${levelInfo.wida})`,
    printUrl: exportUrl(app.unitId, "html", "book", wida),
    pdfUrl: exportUrl(app.unitId, "pdf", "book", wida),
    docxUrl: exportUrl(app.unitId, "docx", "book", wida),
    moreLabel: "All unit printables",
    onMore: () =>
      openExportDialog({
        title: `Print & Download — ${app.unit.unit_title}`,
        items: unitExportItems(app),
      }),
    getFallbackTitle: () => `${app.unit.unit_title} — Language Studio`,
    getFallbackRoot: () => root,
  });
  root.replaceChildren(
    h(
      "div",
      { class: "sh st-view" },
      topExport,
      hero(app, nextIdx),
      jumpNav(app),
      wordWall(app.studio, app.band, { unitId: app.unitId, wida, family: app.family }),
      mentorSection(app.studio, app.level, levelName),
      gallery(app, nextIdx),
      app.family ? null : writingLab(app),
      app.family ? null : exitTicket(app),
      app.family ? null : lessonsSection(app),
      app.family ? null : teacherPrepSection(app),
      passportSection(app),
      languageSnapshotSection(app),
      caseFileSection(app),
      app.family ? null : resources(app),
    ),
  );
}
