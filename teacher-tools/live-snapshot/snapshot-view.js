// Live Class Snapshot: HTML builders. Pure functions of their arguments; snapshot.js wires the events.
import { averagePct, LEVELS, pctOf, scoreLabel } from "./snapshot-model.js";

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export const chip = (attrs, label, pressed) =>
  `<button type="button" class="tt-chip" ${attrs} aria-pressed="${pressed}">${esc(label)}</button>`;

function resultCell(r, draft) {
  if (draft.mode === "score") {
    return `<input class="tt-field" type="number" inputmode="decimal" min="0" max="${draft.max}" step="any" data-score
      value="${r.score ?? ""}" aria-label="Score for ${esc(r.name)} out of ${draft.max}" />`;
  }
  return `<span class="ls-lvl" role="group" aria-label="Result for ${esc(r.name)}">${LEVELS.map(
    (l) => chip(`data-level="${l.value}"`, l.label, r.level === l.value),
  ).join("")}</span>`;
}

export function entryTableHtml(draft) {
  const head = `<thead><tr><th>#</th><th>Student</th><th>WIDA</th><th>${
    draft.mode === "score" ? `Score (out of ${draft.max})` : "Result"
  }</th><th><span class="tt-sr">Remove</span></th></tr></thead>`;
  const body = draft.rows
    .map(
      (r, i) => `<tr data-row="${esc(r.id)}"><td>${i + 1}</td><td>${esc(r.name)}</td>
        <td>${r.wida || ""}</td><td>${resultCell(r, draft)}</td>
        <td><button type="button" class="tt-btn is-quiet ls-x" data-remove="${esc(r.id)}" aria-label="Remove ${esc(r.name)}">✕</button></td></tr>`,
    )
    .join("");
  return `${head}<tbody>${body}</tbody>`;
}

function studentHtml(r, i, count, names, draft) {
  const move = (dir, label) =>
    `<button type="button" class="tt-btn is-quiet ls-mv" data-move="${dir}" data-id="${esc(r.id)}"
      aria-label="Move ${esc(r.name)} to ${esc(names[i + dir] ?? "")}" ${names[i + dir] ? "" : "disabled"}>${label}</button>`;
  return `<li class="ls-student">${move(-1, "◀")}<span class="ls-sname">${esc(r.name)}
    ${r.wida ? `<span class="tt-pill">WIDA ${r.wida}</span>` : ""}
    <small>${esc(scoreLabel(r, draft.mode, draft.max))}</small></span>${move(1, "▶")}</li>`;
}

export function groupHtml({ g, i, count, names, draft }) {
  const avg = averagePct(g, draft.mode, draft.max);
  const level = draft.groupMode !== "mixed";
  const plan = level
    ? `<label class="tt-label ls-plan" data-text="${esc(draft.notes[i])}"><span>Plan for this group</span>
        <textarea class="tt-field" data-note="${i}">${esc(draft.notes[i])}</textarea></label>`
    : "";
  return `<article class="ls-group" data-tier="${level ? i : ""}">
    <h3 class="ls-ghead"><span>${esc(names[i])}</span><span>${g.length} ${g.length === 1 ? "student" : "students"}${avg == null ? "" : ` · ${avg}%`}</span></h3>
    ${plan}<ul class="ls-list">${g.map((r) => studentHtml(r, i, count, names, draft)).join("")}</ul></article>`;
}

const names = (list, tierNames) =>
  list.map((m) => `${esc(m.name)} (${tierNames[m.from]} to ${tierNames[m.to]})`).join(", ");

export function compareHtml(cmp, prev, tierNames) {
  const delta = cmp.delta == null ? "" : ` (${cmp.delta >= 0 ? "+" : ""}${cmp.delta} points)`;
  const lines = [
    `<p><strong>Compared with ${esc(prev.title)}, ${esc(prev.date)}:</strong> class average ${cmp.avgPrev ?? "—"}% to ${cmp.avgCur ?? "—"}%${delta}.</p>`,
  ];
  if (cmp.up.length) lines.push(`<p>Moved up: ${names(cmp.up, tierNames)}.</p>`);
  if (cmp.down.length) lines.push(`<p>Moved down: ${names(cmp.down, tierNames)}.</p>`);
  if (!cmp.up.length && !cmp.down.length) lines.push("<p>No one changed group.</p>");
  if (cmp.added.length) lines.push(`<p>New since then: ${cmp.added.map(esc).join(", ")}.</p>`);
  return `<div class="tt-note">${lines.join("")}</div>`;
}

export function snapsHtml(snaps, openId, compareFor) {
  if (!snaps.length)
    return '<p class="tt-empty">Nothing saved yet. Press <strong>Save this snapshot</strong> after a check to build a history.</p>';
  return [...snaps]
    .sort((a, b) => (a.date === b.date ? b.savedAt - a.savedAt : a.date < b.date ? 1 : -1))
    .map((s) => {
      const avg = averagePct(s.rows, s.mode, s.max);
      const n = s.rows.filter((r) => pctOf(r, s.mode, s.max) != null).length;
      return `<div class="ls-snap"><strong>${esc(s.title)}<br /><span class="tt-note">${esc(s.date)} · ${n} students · average ${avg ?? "—"}%</span></strong>
        <button type="button" class="tt-btn" data-snap-compare="${esc(s.id)}" aria-expanded="${openId === s.id}">Compare</button>
        <button type="button" class="tt-btn" data-snap-open="${esc(s.id)}">Open</button>
        <button type="button" class="tt-btn is-danger" data-snap-delete="${esc(s.id)}">Delete</button></div>
        ${openId === s.id ? compareFor(s) : ""}`;
    })
    .join("");
}
