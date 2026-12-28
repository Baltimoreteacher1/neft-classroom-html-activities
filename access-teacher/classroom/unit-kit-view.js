// Unit Teaching Kit view (access-teacher/classroom/): renders the kit built by unit-kit.js inside the unit finder's
// activities panel, and the printable materials into #ukPrint. HTML strings only; units.js owns state and events.
// Everything shown is authored unit content; every value goes through esc().
import {
  answerKeyOf,
  blankify,
  CHECK_MINUTES,
  frameCard,
  KIND_INFO,
  kindVerb,
  LEVELS,
  levelName,
  numberedActivities,
  PRINT_PARTS,
  partnerMaterials,
  previewOf,
  studioLink,
  teacherNotes,
  WARMUP_MINUTES,
  wordCards,
} from "./unit-kit.js";
import { domainArt, subjectArt } from "../../shared/activity-art.js";

export const TABS = Object.freeze([
  { id: "lessons", name: "Lessons" },
  { id: "activities", name: "All activities" },
  { id: "print", name: "Print & prep" },
  { id: "notes", name: "Teacher notes" },
  { id: "make", name: "Make your own" },
]);

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const gradeName = (g) => (String(g) === "K" ? "Kindergarten" : `Grade ${g}`);
const domainSlug = (d) => {
  const s = String(d || "").toLowerCase();
  for (const k of ["listen", "read", "speak", "writ", "vocab", "game"]) if (s.includes(k)) return k;
  return "general";
};
const badge = (domain) => `<span class="uf-badge is-${esc({ listen: "listening", read: "reading", speak: "speaking", writ: "writing", vocab: "vocab", game: "game" }[domainSlug(domain)] || "general")}">${esc(domain)}</span>`;
/** Blanks in authored frames ([word] / ___) shown as a visible line. */
const framed = (text) => esc(blankify(text)).replace(/____/g, '<span class="uk-blank"><span class="uk-sr">blank</span></span>');

export function unitLine(unit) {
  return `${gradeName(unit.grade)} · ${unit.subject}${unit.curriculum_name ? ` · ${unit.curriculum_name}` : ""} · Unit ${unit.unit_number}`;
}

function supportLines(a, level) {
  const ids = level ? [level] : LEVELS.map((l) => l.id);
  const rows = ids
    .map((id) => (a.support?.[id] ? `<li><b>${esc(levelName(id))}:</b> ${esc(a.support[id])}</li>` : ""))
    .join("");
  return rows ? `<ul class="uk-support" role="list">${rows}</ul>` : "";
}

function actionButtons(unitId, a, level, { compact = false } = {}) {
  const href = studioLink(unitId, a.n, level);
  return `<div class="uk-actions">
    <a class="btn btn-primary${compact ? " small" : ""}" href="${esc(href)}">Open activity →</a>
    <button type="button" class="btn${compact ? " small" : ""}" data-uk-share="${a.n}" aria-label="Share or assign ${esc(a.title)}">Share / assign</button>
    <button type="button" class="btn${compact ? " small" : ""}" data-uk-copy="${esc(href)}" aria-label="Copy the link to ${esc(a.title)}">Copy link</button>
  </div>`;
}

function stepMeta(a) {
  const dev = KIND_INFO[a.kind]?.device;
  return `<span class="uk-meta">${a.minutes} min${a.grouping ? ` · ${esc(a.grouping)}` : ""}${dev === "paper" ? ' · <span class="uk-paper">works without devices</span>' : dev === "device" ? " · needs a device with sound" : ""}</span>`;
}

// ------------------------------------------------------------------------------------------------ lessons tab
function warmupHTML(w) {
  if (!w) return "";
  let body = "";
  if (w.kind === "mentor") {
    body = `<p class="uk-mentor">${esc(w.sentence)}</p>
      <ol class="uk-parts" role="list">${w.parts.map((p) => `<li><span class="uk-part">${esc(p.text)}</span> <span class="uk-role">${esc(p.role)}</span><br><span class="uk-ask">Ask: ${esc(p.ask)}</span></li>`).join("")}</ol>
      ${w.gist ? `<p class="fine">What it means: ${esc(w.gist)}</p>` : ""}`;
  } else if (w.kind === "fits") {
    body = `<ul class="uk-fits" role="list">${w.items
      .map(
        (it) => `<li><b>${it.icon ? `<span aria-hidden="true">${esc(it.icon)}</span> ` : ""}${esc(it.term)}</b>
          <span class="uk-yes"><b>Shows it:</b> ${esc(it.yes)}</span>${it.no ? `<span class="uk-no"><b>Not it:</b> ${esc(it.no)}</span>` : ""}</li>`,
      )
      .join("")}</ul>`;
  } else {
    body = `<ul class="uk-frames-mini" role="list">${w.frames.map((f) => `<li><b>${esc(f.level)}:</b> ${framed(f.frame)}</li>`).join("")}</ul>`;
  }
  return `<p class="uk-how">${esc(w.how)}</p>${body}`;
}

function checkHTML(c) {
  if (!c) return "";
  const rubric =
    c.kind === "exit" && c.rubric
      ? `<details class="uk-more"><summary>What to look for</summary><ul class="uk-rubric" role="list">${["emerging", "developing", "proficient"]
          .filter((k) => c.rubric[k])
          .map((k) => `<li><b>${esc({ emerging: "Getting started", developing: "On the way", proficient: "Got it" }[k])}:</b> ${esc(c.rubric[k])}</li>`)
          .join("")}</ul>${c.model ? `<p class="fine"><b>Model answer:</b> ${esc(c.model)}</p>` : ""}</details>`
      : "";
  return `<p class="uk-how">${esc(c.prompt)}</p>
    ${c.frame ? `<p class="uk-frame-line">Frame: ${framed(c.frame)}</p>` : ""}
    ${c.listen ? `<p class="fine">${esc(c.listen)}</p>` : ""}${rubric}`;
}

/** One lesson as a run of screens: warm-up, each activity, check. The lesson view shows one at a time. */
export function lessonSteps(l) {
  return [
    ...(l.warmup ? [{ kind: "warmup", title: l.warmup.title, short: "Warm-up", minutes: WARMUP_MINUTES }] : []),
    ...l.steps.map((a) => ({ kind: "activity", title: a.title, short: a.title, minutes: a.minutes, activity: a })),
    ...(l.check
      ? [{ kind: "check", title: l.check.title, short: l.check.kind === "exit" ? "Exit ticket" : "Quick check", minutes: CHECK_MINUTES }]
      : []),
  ];
}

function stepHTML(unitId, l, step, level) {
  if (step.kind === "activity") {
    const a = step.activity;
    return `<div class="uk-step-head">
        <div><h4 id="ukStepH" tabindex="-1">${esc(a.title)} ${badge(a.domain)}</h4>${stepMeta(a)}</div>
        <span class="uk-step-art" aria-hidden="true">${domainArt(a.domain, "uk-art")}</span></div>
      <p class="uk-how"><b>${esc(kindVerb(a.kind))}.</b> ${esc(a.mission)}</p>
      ${actionButtons(unitId, a, level)}
      ${supportLines(a, level)}
      ${a.tip ? `<p class="uk-tip"><b>Tip:</b> ${esc(a.tip)}</p>` : ""}
      ${previewHTML(a)}`;
  }
  const how =
    step.kind === "warmup"
      ? "Whole class · no materials"
      : l.check.kind === "exit"
        ? "Solo, on paper"
        : "Whole class, out loud";
  return `<div class="uk-step-head"><div><h4 id="ukStepH" tabindex="-1">${esc(step.title)}</h4><span class="uk-meta">${step.minutes} min · ${how}</span></div></div>
      ${step.kind === "warmup" ? warmupHTML(l.warmup) : checkHTML(l.check)}`;
}

/** The lesson tab: the lesson picked in the dropdown, one step on screen at a time. */
export function lessonsTab(unitId, plans, level, { lesson = 0, step = 0 } = {}, twrBlock = "") {
  const l = plans.lessons[lesson] || plans.lessons[0];
  if (!l) return `<p class="fine">This unit has no activities yet.</p>`;
  const li = plans.lessons.indexOf(l);
  const steps = lessonSteps(l);
  const at = Math.min(Math.max(0, step), steps.length - 1);
  const last = at === steps.length - 1;
  const nextLesson = plans.lessons[li + 1];
  const extras = plans.extras.length
    ? `<details class="uk-more uk-extras"><summary>More activities for stations, early finishers and review (${plans.extras.length})</summary>
        <ul class="uk-extra-list" role="list">${plans.extras
          .map(
            (a) => `<li><a href="${esc(studioLink(unitId, a.n, level))}"><b>${esc(a.title)}</b></a> ${badge(a.domain)} <span class="uk-meta">${a.minutes} min · ${esc(kindVerb(a.kind))}</span></li>`,
          )
          .join("")}</ul></details>`
    : "";
  return `<section class="uk-lesson" aria-labelledby="ukLessonH">
      <div class="uk-lesson-top">
        <div><h3 class="uk-lesson-title" id="ukLessonH">${esc(l.title)} <span class="uk-time">About ${l.minutes} min</span></h3>
        <p class="uk-lesson-sub">${esc(l.focus)}</p></div>
        <div class="uk-actions">
          <button type="button" class="btn" data-uk-assign-lesson="${li}">Assign all ${l.steps.length} activities</button>
          <button type="button" class="btn" data-uk-print="plans" data-uk-lesson="${li}">Print plan</button>
        </div>
      </div>
      <nav aria-label="Steps in this lesson"><ol class="uk-track" role="list">${steps
        .map(
          (s, i) => `<li><button type="button" class="uk-track-step${i === at ? " is-on" : ""}" data-uk-step="${i}"${i === at ? ' aria-current="step"' : ""}>
            <span class="uk-step-n" aria-hidden="true">${i + 1}</span><span class="uk-track-name">${esc(s.short)}</span><span class="uk-meta">${s.minutes} min</span></button></li>`,
        )
        .join("")}</ol></nav>
      <article class="uk-step" aria-labelledby="ukStepH">${stepHTML(unitId, l, steps[at], level)}</article>
      <div class="uk-step-nav">
        <button type="button" class="btn" data-uk-step="${at - 1}"${at ? "" : " disabled"}>← Back</button>
        <span class="uk-meta">Step ${at + 1} of ${steps.length}</span>
        ${
          last
            ? nextLesson
              ? `<button type="button" class="btn btn-primary" data-uk-lesson-next="${li + 1}">Next lesson →</button>`
              : `<button type="button" class="btn" disabled>Last step</button>`
            : `<button type="button" class="btn btn-primary" data-uk-step="${at + 1}">Next: ${esc(steps[at + 1].short)} →</button>`
        }
      </div>
    </section>${twrBlock}${extras}`;
}

// ------------------------------------------------------------------------------------------------ TWR path
const STAGE_NAME = { sentences: "Build sentences", join: "Join ideas", paragraphs: "Write a paragraph" };

/**
 * The unit's own TWR path (sets built from its lessons, tools/build-twr-unit-sets.mjs): six steps from sentences to
 * a paragraph, each a direct link into its set and naming the lessons it practises. Nothing when the unit has none.
 */
export function twrPathHTML(twr) {
  if (!twr?.unitPage || !twr.sets?.length) return "";
  const cards = twr.sets
    .map(
      (x, i) => `<li><a class="uk-twr-step" href="${esc(x.url)}">
        <span class="uk-twr-n" aria-hidden="true">${i + 1}</span>
        <span class="uk-twr-stage">${esc(STAGE_NAME[x.stage] || x.strategy)}</span>
        <strong>${esc(x.strategy)}</strong>
        <span class="uk-meta">${esc(String(x.minutes))} min${x.lessons?.length ? ` · From: ${esc(x.lessons.join("; "))}` : ""}</span>
      </a></li>`,
    )
    .join("");
  return `<details class="uk-more uk-twr">
    <summary>TWR writing from this unit's lessons (${twr.sets.length} short sets)</summary>
    <div class="uk-twr-head">
      <span class="uk-twr-art" aria-hidden="true">${domainArt("Writing", "uk-twr-svg")}</span>
      <div><p class="fine">Every sentence comes from this unit${twr.writing ? ` and builds to one paragraph: “${esc(twr.writing)}”` : ""}. Six short sets in learning order; each step opens its set directly.</p></div>
      <a class="btn small" href="${esc(twr.unitPage)}">Sets by lesson →</a>
    </div>
    <ol class="uk-twr-path" role="list">${cards}</ol>
  </details>`;
}

// ------------------------------------------------------------------------------------------------ activities tab
function previewHTML(a) {
  const p = previewOf(a);
  const key = answerKeyOf(a);
  return `<details class="uk-more" data-uk-peek="${a.n}">
    <summary>What's inside${p.count ? ` · ${esc(p.count)}` : ""}</summary>
    <div class="uk-peek">
      ${p.read ? `<blockquote class="uk-read">${esc(p.read)}</blockquote>` : ""}
      ${p.lines.length ? `<dl class="uk-dl">${p.lines.map((l) => `<div><dt>${esc(l.label)}</dt><dd>${framed(l.text)}</dd></div>`).join("")}</dl>` : ""}
      ${a.tip ? `<p class="uk-tip"><b>Tip:</b> ${esc(a.tip)}</p>` : ""}
      ${a.materials.length ? `<p class="fine"><b>Materials:</b> ${esc(a.materials.join(", "))}</p>` : ""}
      ${
        key.length
          ? `<details class="uk-key"><summary>Answer key (${key.length})</summary><ol role="list">${key
              .map((k) => `<li>${k.q ? `<span class="uk-q">${esc(k.q)}</span> → ` : ""}<b>${esc(k.a)}</b></li>`)
              .join("")}</ol></details>`
          : ""
      }
    </div>
  </details>`;
}

export function activitiesTab(unitId, acts, { level, domain, paperOnly }) {
  const domains = [...new Set(acts.map((a) => a.domain))];
  let shown = domain ? acts.filter((a) => a.domain === domain) : acts;
  if (paperOnly) shown = shown.filter((a) => KIND_INFO[a.kind]?.device !== "device");
  const chips = `<div class="uf-filter-row" role="group" aria-label="Filter activities by skill">
    <button type="button" class="uf-chip${domain ? "" : " is-on"}" data-uk-domain="" aria-pressed="${String(!domain)}">All (${acts.length})</button>
    ${domains
      .map((d) => {
        const on = d === domain;
        return `<button type="button" class="uf-chip${on ? " is-on" : ""}" data-uk-domain="${esc(d)}" aria-pressed="${String(on)}">${esc(d)} (${acts.filter((a) => a.domain === d).length})</button>`;
      })
      .join("")}
    <label class="uk-toggle"><input type="checkbox" data-uk-paper${paperOnly ? " checked" : ""}> Hide device-only activities</label>
  </div>`;
  const cards = shown.length
    ? `<ol class="uf-act-grid uk-act-grid" role="list">${shown
        .map(
          (a) => `<li class="uf-act-card uk-act-card">
            <span class="uk-card-art" aria-hidden="true">${domainArt(a.domain, "uk-art")}</span>
            <div class="uf-act-meta">${badge(a.domain)}<span class="fine">${a.minutes} min${a.grouping ? ` · ${esc(a.grouping)}` : ""}</span></div>
            <h3>${a.n}. ${esc(a.title)}</h3>
            <p class="uk-verb">${esc(kindVerb(a.kind))}</p>
            ${a.mission ? `<p class="uf-act-desc">${esc(a.mission)}</p>` : ""}
            ${supportLines(a, level)}
            ${previewHTML(a)}
            ${actionButtons(unitId, a, level, { compact: true })}
          </li>`,
        )
        .join("")}</ol>`
    : `<p class="fine">No activities match. Pick “All” to see every activity in this unit.</p>`;
  return chips + cards;
}

// ------------------------------------------------------------------------------------------------ print tab
export function printTab(studio, plans) {
  const glance = {
    plans: `${plans.lessons.length} lessons`,
    words: `${wordCards(studio).length} cards`,
    frames: `${frameCard(studio).levels.length} levels`,
    partners: (() => {
      const pm = partnerMaterials(studio);
      const n = pm.gaps.length + pm.talk.length;
      return n ? `${n} set${n === 1 ? "" : "s"}` : "";
    })(),
    exit: studio?.exit_ticket ? "2 per page" : "",
    key: `${numberedActivities(studio).filter((a) => answerKeyOf(a).length).length} activities`,
    notes: "1 page",
  };
  return `<p class="uk-intro">Every page prints from this unit's own words, frames and texts. Student pages carry no answers; answer keys and notes are marked for teachers.</p>
  <ul class="uk-print-list" role="list">${PRINT_PARTS.filter((p) => glance[p.id])
    .map(
      (p) => `<li class="uk-print-item">
        <div><h3>${esc(p.name)} ${p.teacher ? '<span class="uk-tag">Teacher</span>' : '<span class="uk-tag uk-tag--s">Students</span>'}</h3>
        <p class="fine">${esc(p.note)} <b>${esc(glance[p.id])}</b></p></div>
        <button type="button" class="btn" data-uk-print="${p.id}">Print</button>
      </li>`,
    )
    .join("")}</ul>`;
}

// ------------------------------------------------------------------------------------------------ notes tab
export function notesTab(studio) {
  const n = teacherNotes(studio);
  return `<div class="uk-notes">
    ${n.canDo.content || n.canDo.language ? `<section><h3>Goals for students</h3><ul role="list">${n.canDo.content ? `<li><b>Content:</b> ${esc(n.canDo.content)}</li>` : ""}${n.canDo.language ? `<li><b>Language:</b> ${esc(n.canDo.language)}</li>` : ""}</ul></section>` : ""}
    ${n.misconception.pattern ? `<section><h3>The mix-up to expect</h3><p>${esc(n.misconception.pattern)}</p><p><b>Try this:</b> ${esc(n.misconception.redirect)}</p></section>` : ""}
    ${n.watchouts.length ? `<section><h3>First-language tips</h3><ul role="list">${n.watchouts.map((w) => `<li><b>${esc(w.group)}:</b> ${esc(w.issue)} <br><span class="uk-fix">Try: ${esc(w.fix)}</span></li>`).join("")}</ul></section>` : ""}
    ${n.connectors.length ? `<section><h3>Connecting words to post</h3><p class="uk-chips">${n.connectors.map((c) => `<span>${esc(c)}</span>`).join("")}</p></section>` : ""}
  </div>`;
}

// ------------------------------------------------------------------------------------------------ make tab
/** The site's builders, next to the unit they are for. The lesson kit itself (#customKitSection) opens under this. */
export function makeTab(unit, { builders = true } = {}) {
  const links = builders
    ? [
        ["/strategies/lesson/", "Build an interactive lesson", "Students open it from a link."],
        ["/strategies/week/", "Plan my week", "Put activities on each day."],
        ["/strategies/find/", "Find a teaching strategy", "Search by skill and time."],
      ]
    : [];
  return `${
    links.length
      ? `<ul class="uk-make" role="list">${links
          .map(([href, name, note]) => `<li><a href="${href}"><strong>${name}</strong><span>${note}</span></a></li>`)
          .join("")}</ul>`
      : ""
  }<h3 class="uk-make-h">Quick lesson kit for ${esc(unit.unit_title)}</h3>
    <p class="uk-intro">A student lesson, board slides, sentence frames and word cards, already filled in with this unit’s question and words. Change anything you like.</p>`;
}

// ------------------------------------------------------------------------------------------------ the panel
export function kitPanelHTML({ detail, plans, state }) {
  const unit = detail.unit;
  const studio = detail.studio;
  const acts = numberedActivities(studio);
  const lv = state.level;
  const tab = TABS.some((t) => t.id === state.tab) ? state.tab : "lessons";
  const body =
    tab === "lessons"
      ? lessonsTab(unit.id, plans, lv, state, twrPathHTML(state.twr))
      : tab === "activities"
        ? activitiesTab(unit.id, acts, { level: lv, domain: state.domainFilter, paperOnly: state.paperOnly })
        : tab === "print"
          ? printTab(studio, plans)
          : tab === "make"
            ? makeTab(unit, { builders: state.builders })
            : notesTab(studio);
  const twrFirst = state.twr?.unitPage || state.twr?.gradeHub || "";
  return `<section class="uf-panel uk-panel" id="ufActivitiesPanel" aria-labelledby="ufActHeading">
    <div class="uf-panel-head uk-panel-head">
      <span class="uk-hero-art" aria-hidden="true">${subjectArt(unit.subject, "uk-hero-svg")}</span>
      <div>
        <p class="uf-kicker">${esc(unitLine(unit))}</p>
        <h2 id="ufActHeading" tabindex="-1">${esc(unit.unit_title)}</h2>
        ${unit.essential_question ? `<p class="uf-eq">${esc(unit.essential_question)}</p>` : ""}
      </div>
      <div class="uf-panel-actions">
        ${twrFirst ? `<a class="btn uk-twr-btn" href="${esc(twrFirst)}" data-uk-twr><span aria-hidden="true">✎</span> TWR writing</a>` : ""}
        <button type="button" class="btn" data-uk-assign-unit>Share the whole unit</button>
        <details class="uk-moremenu">
          <summary class="btn">More</summary>
          <div class="uk-moremenu-list">
            <a href="${esc(studioLink(unit.id, null, lv))}">Open all activities</a>
            ${state.twr?.gradeHub ? `<a href="${esc(state.twr.gradeHub)}">More TWR practice for ${esc(gradeName(unit.grade))} ${esc(unit.subject)}</a>` : ""}
            ${detail.writing ? `<a href="/bcpss-teachers/writing-lab/?unit=${esc(encodeURIComponent(unit.id))}">Writing Lab</a>` : ""}
            <a href="/bcpss-teachers/?unit=${esc(encodeURIComponent(unit.id))}">Full unit guide</a>
            <a href="/family/bcpss/?unit=${esc(encodeURIComponent(unit.id))}">Family page</a>
            <a href="/access-practice-lab/learning-path?for=teacher&amp;choose=1">Language scope and sequence</a>
            ${unit.subject === "Math" ? '<a href="/access-practice-lab/math-literacy">Math Literacy Studio</a>' : ""}
          </div>
        </details>
      </div>
    </div>

    <div class="uk-level" role="group" aria-labelledby="ukLevelLabel">
      <span id="ukLevelLabel" class="uk-level-label">Support level:</span>
      <button type="button" class="uf-chip${lv ? "" : " is-on"}" data-uk-level="" aria-pressed="${String(!lv)}">Mixed: each student picks</button>
      ${LEVELS.map((l) => `<button type="button" class="uf-chip${lv === l.id ? " is-on" : ""}" data-uk-level="${l.id}" aria-pressed="${String(lv === l.id)}" title="${esc(l.hint)}">${esc(l.name)}</button>`).join("")}
    </div>

    <div class="uk-tabs" role="tablist" aria-label="Unit kit">
      ${TABS.map(
        (t) => `<button type="button" role="tab" id="ukTab-${t.id}" class="uk-tab${t.id === tab ? " is-on" : ""}" aria-selected="${String(t.id === tab)}" aria-controls="ukPanel" tabindex="${t.id === tab ? "0" : "-1"}" data-uk-tab="${t.id}">${esc(t.name)}${t.id === "activities" ? ` (${acts.length})` : ""}</button>`,
      ).join("")}
    </div>
    <div class="uk-tabpanel" id="ukPanel" role="tabpanel" aria-labelledby="ukTab-${tab}">${body}</div>
    <p class="fine uk-status" role="status" aria-live="polite">${esc(state.statusNote || "")}</p>
  </section>`;
}

// ------------------------------------------------------------------------------------------------ printing
const lines = (n) => `<div class="ukp-lines">${'<span class="ukp-line"></span>'.repeat(n)}</div>`;

function printHead(unit, title, teacher) {
  return `<header class="ukp-head"><p>${esc(unitLine(unit))} · ${esc(unit.unit_title)}</p><h1>${esc(title)}${teacher ? ' <span class="ukp-tag">Teacher</span>' : ""}</h1></header>`;
}

function printPlans(unit, plans, only) {
  return plans.lessons
    .filter((_, i) => only == null || i === only)
    .map((l) => {
      const w = l.warmup;
      const c = l.check;
      const wBody =
        w.kind === "mentor"
          ? `<p class="ukp-big">${esc(w.sentence)}</p><ul>${w.parts.map((p) => `<li>“${esc(p.text)}” (${esc(p.role)}) · Ask: ${esc(p.ask)}</li>`).join("")}</ul>`
          : w.kind === "fits"
            ? `<ul>${w.items.map((it) => `<li><b>${esc(it.term)}</b>: Shows it: ${esc(it.yes)}${it.no ? ` / Not it: ${esc(it.no)}` : ""}</li>`).join("")}</ul>`
            : `<ul>${w.frames.map((f) => `<li><b>${esc(f.level)}:</b> ${esc(blankify(f.frame))}</li>`).join("")}</ul>`;
      return `<section class="ukp-page">
        ${printHead(unit, `${l.title} · about ${l.minutes} min`, true)}
        <p>${esc(l.focus)}</p>
        <table class="ukp-table"><thead><tr><th>Min</th><th>Step</th><th>Students</th><th>Support by level</th></tr></thead><tbody>
          <tr><td>5</td><td><b>${esc(w.title)}</b><br>${esc(w.how)}</td><td colspan="2">${wBody}</td></tr>
          ${l.steps
            .map(
              (a, i) => `<tr><td>${a.minutes}</td><td><b>${i + 1}. ${esc(a.title)}</b><br>${esc(a.domain)} · ${esc(a.grouping)}<br><span class="ukp-url">Activity ${a.n} in the Language Studio</span></td>
              <td>${esc(a.mission)}${a.tip ? `<br><i>Tip: ${esc(a.tip)}</i>` : ""}</td>
              <td>${LEVELS.map((lv) => (a.support?.[lv.id] ? `<b>${esc(lv.name)}:</b> ${esc(a.support[lv.id])}` : "")).filter(Boolean).join("<br>")}</td></tr>`,
            )
            .join("")}
          <tr><td>5</td><td><b>${esc(c.title)}</b></td><td colspan="2">${esc(c.prompt)}${c.frame ? `<br>Frame: ${esc(blankify(c.frame))}` : ""}${c.listen ? `<br><i>${esc(c.listen)}</i>` : ""}${c.model ? `<br><b>Model:</b> ${esc(c.model)}` : ""}</td></tr>
        </tbody></table>
      </section>`;
    })
    .join("");
}

function printWords(unit, studio) {
  return `<section class="ukp-page">${printHead(unit, "Word wall cards", false)}
    <div class="ukp-words">${wordCards(studio)
      .map(
        (v) => `<article class="ukp-word">
          <div class="ukp-word-top">${v.icon ? `<span class="ukp-icon" aria-hidden="true">${esc(v.icon)}</span>` : `<span class="ukp-draw" aria-hidden="true"></span>`}<div><h2>${esc(v.term)}</h2>${v.pos ? `<small>${esc(v.pos)}</small>` : ""}</div></div>
          <p class="ukp-def">${esc(v.def)}</p>
          <p>✔ ${esc(v.example)}</p>
          ${v.nonexample ? `<p class="ukp-not">✘ ${esc(v.nonexample)}</p>` : ""}
          ${v.es ? `<p class="ukp-es" lang="es">Español: <b>${esc(v.es)}</b></p>` : ""}
          ${!v.icon && v.cue ? `<p class="ukp-cue">Picture: ${esc(v.cue)}</p>` : ""}
        </article>`,
      )
      .join("")}</div></section>`;
}

function printFrames(unit, studio) {
  const f = frameCard(studio);
  return `<section class="ukp-page">${printHead(unit, "Sentence frames", false)}
    ${f.question ? `<p class="ukp-big">${esc(f.question)}</p>` : ""}
    <div class="ukp-levels">${f.levels.map((l) => `<div class="ukp-level"><h2>${esc(l.name)}</h2><ul>${l.frames.map((x) => `<li>${esc(blankify(x))}</li>`).join("")}</ul></div>`).join("")}</div>
    ${f.connectors.length ? `<p><b>Connecting words:</b> ${esc(f.connectors.join(" · "))}</p>` : ""}
    ${f.mentor ? `<p class="ukp-mentor"><b>Model sentence:</b> ${esc(f.mentor)}</p>` : ""}
    <p class="ukp-small">Pick the level that helps you. Try the next level when you are ready.</p>
  </section>`;
}

function printPartners(unit, studio) {
  const pm = partnerMaterials(studio);
  const gaps = pm.gaps
    .map(
      (g) => `<section class="ukp-page">${printHead(unit, `${g.title} · partner cards`, false)}
      <p>${esc(g.goal)} Cut on the dashed line. Do not show your card.</p>
      <div class="ukp-gap">${g.sides
        .map(
          (s) => `<article class="ukp-cut"><h2>${esc(s.title)}</h2>
            <h3>You know</h3><ul>${s.has.map((f) => `<li><b>${esc(f.k)}:</b> ${esc(f.v)}</li>`).join("")}</ul>
            <h3>Ask for</h3><ul>${s.needs.map((n) => `<li>${esc(n)}: <span class="ukp-fill"></span></li>`).join("")}</ul>
            <p class="ukp-small"><b>Ask:</b> ${g.ask.map((x) => esc(blankify(x))).join(" · ")}<br><b>Tell:</b> ${g.tell.map((x) => esc(blankify(x))).join(" · ")}</p>
          </article>`,
        )
        .join("")}</div></section>`,
    )
    .join("");
  const talk = pm.talk
    .map(
      (t) => `<section class="ukp-page">${printHead(unit, `${t.title} · talk cards`, false)}
      ${t.roles.a || t.roles.b ? `<p><b>Partner A:</b> ${esc(t.roles.a)} · <b>Partner B:</b> ${esc(t.roles.b)}</p>` : ""}
      <div class="ukp-talk">${t.cards.map((c) => `<article class="ukp-cut"><p class="ukp-prompt">${esc(c.prompt)}</p><p>Start: ${esc(blankify(c.starter))}</p><p class="ukp-small">Then ask: ${esc(c.followUp)}</p></article>`).join("")}</div>
      ${t.moves.length ? `<p class="ukp-small"><b>Talk moves:</b> ${t.moves.map((m) => `${esc(m.label)}: “${esc(blankify(m.stem))}”`).join(" · ")}</p>` : ""}
    </section>`,
    )
    .join("");
  return gaps + talk;
}

function printExit(unit, studio) {
  const e = studio?.exit_ticket;
  if (!e) return "";
  const one = `<article class="ukp-exit">
    <p class="ukp-small">${esc(unit.unit_title)} · Exit ticket</p>
    <p>Name: <span class="ukp-fill"></span> Date: <span class="ukp-fill ukp-fill--s"></span></p>
    <p class="ukp-prompt">${esc(e.prompt)}</p>
    ${e.frame ? `<p>${esc(blankify(e.frame))}</p>` : ""}
    ${lines(4)}
  </article>`;
  return `<section class="ukp-page ukp-exit-page">${one}${one}</section>`;
}

function printKey(unit, studio) {
  const acts = numberedActivities(studio).filter((a) => answerKeyOf(a).length);
  return `<section class="ukp-page">${printHead(unit, "Answer key", true)}
    ${acts
      .map(
        (a) => `<div class="ukp-keyblock"><h2>${a.n}. ${esc(a.title)} <small>${esc(kindVerb(a.kind))}</small></h2>
        <ol>${answerKeyOf(a)
          .map((k) => `<li>${k.q ? `${esc(k.q)} → ` : ""}<b>${esc(k.a)}</b></li>`)
          .join("")}</ol></div>`,
      )
      .join("")}</section>`;
}

function printNotes(unit, studio) {
  return `<section class="ukp-page">${printHead(unit, "Teacher notes", true)}${notesTab(studio)}</section>`;
}

/** The printable HTML for one part of the kit. `lesson` limits "plans" to one lesson (0-based). */
export function printHTML(part, { detail, plans, lesson = null }) {
  const { unit, studio } = detail;
  const html =
    part === "plans"
      ? printPlans(unit, plans, lesson)
      : part === "words"
        ? printWords(unit, studio)
        : part === "frames"
          ? printFrames(unit, studio)
          : part === "partners"
            ? printPartners(unit, studio)
            : part === "exit"
              ? printExit(unit, studio)
              : part === "key"
                ? printKey(unit, studio)
                : part === "notes"
                  ? printNotes(unit, studio)
                  : "";
  return html ? `${html}<p class="ukp-foot">The Language Page · thelanguagepage.com · original practice, free to copy for your class</p>` : "";
}
