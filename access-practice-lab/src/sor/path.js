// Phonics Path home: the three levels, their units, per-unit progress, a resume card, and a scope-and-sequence table.
import { BAND_INFO, isEarlyBand } from "../bands.js";
import { BASE, html, icon } from "../util.js";
import { lessonHref, loadReadingState, stateFor } from "./player.js";
import { LEVELS, READING_LESSONS, unitsOf } from "./sequence.js";

const LABELS = {
  model: "Learn",
  build: "Build",
  read: "Decode",
  sort: "Sort",
  spell: "Spell",
  text: "Read",
  dictation: "Write",
  transfer: "Apply",
};
const status = (s) =>
  s.doneAt
    ? "Completed on this device"
    : s.phase !== "model"
      ? `In progress: ${LABELS[s.phase] || "Learn"}`
      : "Ready to start";
const meter = (done, total, label) =>
  html`<div
    class="sor2-meter"
    role="img"
    aria-label="${label}: ${done} of ${total} lessons complete"
  >
    <span style="width:${total ? Math.round((done / total) * 100) : 0}%"></span>
  </div>`;

/** The lesson to offer next: the one touched most recently and unfinished, else the first unfinished one. */
function resumeTarget(all) {
  const started = READING_LESSONS.filter(
    (l) => !stateFor(all, l.id).doneAt && stateFor(all, l.id).updatedAt,
  ).sort((a, b) => stateFor(all, b.id).updatedAt.localeCompare(stateFor(all, a.id).updatedAt));
  return started[0] || READING_LESSONS.find((l) => !stateFor(all, l.id).doneAt) || null;
}

function lessonCard(lesson, all, band) {
  const s = stateFor(all, lesson.id);
  const verb = s.doneAt
    ? "Review lesson"
    : s.phase !== "model"
      ? "Continue lesson"
      : "Start lesson";
  const state = s.doneAt ? "is-done" : s.phase !== "model" ? "is-started" : "";
  return html`<article class="sor2-path-card ${state}">
    <span class="sor2-num" aria-hidden="true">${s.doneAt ? icon("check") : lesson.n}</span>
    <div class="sor2-path-body">
      <span class="eyebrow">Lesson ${lesson.n}</span>
      <h4>${lesson.title}</h4>
      <p class="sor2-path-goal">${lesson.objective}</p>
      <p class="fine">${status(s)}</p>
    </div>
    <a class="btn ${s.doneAt ? "" : "btn-primary"}" href="${lessonHref(lesson.id, band)}"
      >${verb} ${icon("arrow-right")}</a
    >
  </article>`;
}

/** A unit opens when it holds the lesson to do next; the rest stay closed so the path fits on a few screens. */
function unitSection(unit, all, band, openId) {
  const done = unit.lessons.filter((l) => stateFor(all, l.id).doneAt).length;
  const isOpen = unit.lessons.some((l) => l.id === openId);
  return html`<details class="sor2-unit ${done === unit.lessons.length ? "is-done" : ""}" id="${unit.id}" ${isOpen ? "open" : ""}>
    <summary>
      <span class="sor2-unit-title">
        <h3 id="${unit.id}-h">${unit.title}</h3>
        <span class="sor2-unit-count">${done} of ${unit.lessons.length} lessons complete</span>
      </span>
      ${meter(done, unit.lessons.length, unit.title)}
    </summary>
    <p>${unit.summary}</p>
    <ul class="sor2-skills" aria-label="Skills in this unit">
      ${unit.skills.map((skill) => html`<li>${skill}</li>`)}
    </ul>
    <div class="sor2-path">${unit.lessons.map((lesson) => lessonCard(lesson, all, band))}</div>
  </details>`;
}

function scopeTable() {
  return html`<details class="sor2-scope">
    <summary>Scope and sequence (all three levels)</summary>
    <table>
      <caption>
        Phonics Path scope and sequence
      </caption>
      <thead>
        <tr>
          <th scope="col">Level</th>
          <th scope="col">Unit</th>
          <th scope="col">Lessons</th>
        </tr>
      </thead>
      <tbody>
        ${LEVELS.flatMap((level) =>
          unitsOf(level).map(
            (unit) =>
              html`<tr>
                <th scope="row">${level.title} · ${level.grade}</th>
                <td><b>${unit.title}</b><br />${unit.skills.join(" · ")}</td>
                <td>${unit.lessons.map((l) => l.title).join("; ")}</td>
              </tr>`,
          ),
        )}
      </tbody>
    </table>
    <p class="fine">Use your browser's print command to print this table for planning.</p>
  </details>`;
}

export function readingPathHTML(ctx) {
  const band = ctx.band;
  const all = loadReadingState();
  const older = band === "6-8";
  const early = isEarlyBand(band);
  const total = READING_LESSONS.length;
  const complete = READING_LESSONS.filter((l) => stateFor(all, l.id).doneAt).length;
  const resume = resumeTarget(all);
  const rs = resume ? stateFor(all, resume.id) : null;
  return {
    title: "Phonics Path · The Language Page",
    html: html`<main class="sor2-shell">
      ${early ? html`<a href="${BASE}/early?grades=${BAND_INFO[band].picker}">${icon("arrow-left")} My practice home</a>` : html`<a href="${BASE}/science-of-reading?grades=${band}">${icon("arrow-left")} Science of Reading Studio</a>`}
      <p class="eyebrow">Structured literacy · original lessons</p>
      <h1>Phonics Path</h1>
      <p>
        Three levels of explicit, systematic phonics. Every lesson teaches one pattern with a clear
        model, sound boxes, word reading, a word sort, spelling, a short connected text, a dictated
        sentence, and an independent new word. Start with the level that fits, or begin anywhere.
      </p>
      <p class="sor2-note">
        ${early ? "Grown-ups can sit with you. Tap the speaker buttons to hear words. Start at Level 1 and take one lesson at a time." : older ? "Older learner route: mature presentation and direct access to prefixes, suffixes, and syllable patterns in Level 3. Your English language level does not determine your decoding lesson." : "New to this? Start at Level 1. Already reading short words with ease? Jump to the level that matches the patterns you need."}
      </p>
      <section class="sor2-resume" aria-label="Your progress">
        <div>
          <p class="eyebrow">${complete} of ${total} lessons complete</p>
          ${meter(complete, total, "Phonics Path")}
          ${resume ? html`<p><strong>${rs.updatedAt ? "Pick up where you left off" : "Start here"}:</strong> ${resume.title} <span class="fine">(${resume.levelTitle} · ${resume.unit})</span></p>` : html`<p><strong>You finished the whole path.</strong> Review any lesson you want.</p>`}
        </div>
        ${resume ? html`<a class="btn btn-primary" href="${lessonHref(resume.id, band)}">${rs.updatedAt ? "Continue" : "Start"} ${icon("arrow-right")}</a>` : ""}
      </section>
      <section class="sor2-k2-studios" aria-label="Interactive K–2 Phonics Wonder Studios">
        <div>
          <p class="eyebrow">Interactive Phonics Studios · Rive + 3D Sound Cubes</p>
          <p><strong>Bring sounds to life before or alongside your lessons:</strong> explore live mouth-articulation coaching, continuous blending slides, Magic Silent-e arches, and 3D word cubes.</p>
        </div>
        <div class="sor2-k2-links">
          <a class="btn" href="${BASE}/science-of-reading/k?grades=K">Kindergarten Studio</a>
          <a class="btn" href="${BASE}/science-of-reading/1?grades=1">Grade 1 Studio</a>
          <a class="btn" href="${BASE}/science-of-reading/2?grades=2-3">Grade 2 Studio</a>
          <a class="btn" href="${BASE}/science-of-reading/k-2?grades=${BAND_INFO[band]?.picker || band || "1"}">K–2 Hub &amp; 3D Cubes</a>
        </div>
      </section>
      <nav class="sor2-levelnav" aria-label="Jump to a level">
        ${LEVELS.map((level) => html`<a href="#level-${level.level}"><b>${level.title}</b><span>${level.grade}</span></a>`)}
      </nav>
      ${LEVELS.map(
        (level) =>
          html`<section
            class="sor2-level"
            id="level-${level.level}"
            aria-labelledby="level-${level.level}-h"
          >
            <h2 id="level-${level.level}-h">${level.title} <small>${level.grade}</small></h2>
            <p class="lead">${level.blurb}</p>
            ${unitsOf(level).map((unit) => unitSection(unit, all, band, resume?.id))}
          </section>`,
      )}
      ${scopeTable()}
      <p class="sor2-reset">
        <button type="button" class="btn" data-start-fresh>Start everything fresh</button>
        <span class="fine">Clears all of your work in every activity on this device.</span>
      </p>
      <p class="disclaimer">
        This is a lesson sequence for practice. It does not assign a reading level or diagnose a
        disability. Work stays on this device unless you share it.
      </p>
    </main>`,
  };
}
