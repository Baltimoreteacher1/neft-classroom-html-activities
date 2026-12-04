// The lesson cards in step 2. Pure markup: builder.js owns state and events.
import { longDate } from "./preview.js";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const input = (id, label, attrs, value, extra = "") =>
  `<label class="tt-label ${extra}">${label}<input class="tt-field" id="${id}" ${attrs} value="${esc(value)}" autocomplete="off" /></label>`;
const area = (id, label, attrs, value, rows = 3) =>
  `<label class="tt-label">${label}<textarea class="tt-field" id="${id}" rows="${rows}" ${attrs}>${esc(value)}</textarea></label>`;

function extraHtml(l, x, j, last) {
  const base = `${l.id}_x${j}`;
  const at = `data-lesson="${l.id}" data-extra="${j}"`;
  return `<div class="upb-extra">
    ${input(`${base}_title`, "Assignment title", `${at} data-field="title" placeholder="Paragraph planner"`, x.title)}
    ${input(`${base}_points`, "Points", `${at} data-field="points" inputmode="decimal" placeholder="5"`, x.points)}
    <div class="upb-wide">${area(`${base}_body`, "Directions (blank = use the lesson text)", `${at} data-field="body"`, x.body, 2)}</div>
    <div class="upb-extra-actions upb-wide">
      <button type="button" class="tt-btn" data-act="x-up" data-lesson="${l.id}" data-extra="${j}" ${j === 0 ? "disabled" : ""}>Up</button>
      <button type="button" class="tt-btn" data-act="x-down" data-lesson="${l.id}" data-extra="${j}" ${last ? "disabled" : ""}>Down</button>
      <button type="button" class="tt-btn is-danger" data-act="x-remove" data-lesson="${l.id}" data-extra="${j}">Remove assignment</button>
    </div></div>`;
}

export function lessonHtml(l, i, count, { collapsed, invalid }) {
  const at = `data-lesson="${l.id}"`;
  const summary = [l.date ? longDate(l.date) : "", l.title].filter(Boolean).join(" · ");
  const act = (name, label, disabled = false, cls = "") =>
    `<button type="button" class="tt-btn ${cls}" data-act="${name}" ${at} ${disabled ? "disabled" : ""}>${label}</button>`;
  return `<section class="upb-lesson${collapsed ? " is-collapsed" : ""}${invalid ? " has-error" : ""}" data-id="${l.id}" aria-label="Lesson ${i + 1}">
    <div class="upb-card-head">
      <h3>Lesson ${i + 1}<small data-summary="${l.id}">${esc(summary)}</small></h3>
      <button type="button" class="tt-btn" data-act="toggle" ${at} aria-expanded="${!collapsed}">${collapsed ? "Open" : "Close"}</button>
      ${act("up", "Up", i === 0)}${act("down", "Down", i === count - 1)}${act("dup", "Duplicate")}${act("remove", "Remove", false, "is-danger")}
    </div>
    <div class="upb-card-body">
      <div class="upb-grid">
        ${input(`${l.id}_date`, "Lesson date", `${at} data-field="date" type="date"`, l.date)}
        ${input(`${l.id}_title`, "Lesson title", `${at} data-field="title" placeholder="L1: Describing places"`, l.title)}
      </div>
      ${area(`${l.id}_body`, "Objective and directions", `${at} data-field="body" placeholder="Objective: I can ..."`, l.body, 4)}
      <div class="upb-grid">
        ${input(`${l.id}_links`, "Link for students", `${at} data-field="links" placeholder="https://thelanguagepage.com/subjects"`, l.links)}
        ${input(`${l.id}_points`, "Exit ticket points (blank = no exit ticket)", `${at} data-field="points" inputmode="decimal" placeholder="10"`, l.points)}
      </div>
      ${area(`${l.id}_announce`, "Morning announcement (optional)", `${at} data-field="announce" placeholder="Good morning! Open today's lesson and finish the exit ticket."`, l.announce, 2)}
      ${l.extras.map((x, j) => extraHtml(l, x, j, j === l.extras.length - 1)).join("")}
      <div><button type="button" class="tt-btn" data-act="x-add" ${at}>+ Add another assignment</button></div>
    </div></section>`;
}

export const lessonsHtml = (lessons, ui) =>
  lessons
    .map((l, i) =>
      lessonHtml(l, i, lessons.length, {
        collapsed: ui.collapsed.has(l.id),
        invalid: ui.invalid.has(l.id),
      }),
    )
    .join("");
