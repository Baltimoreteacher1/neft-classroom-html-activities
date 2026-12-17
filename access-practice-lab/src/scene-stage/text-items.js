// The same three scene tasks as plain lists, for a standalone scene item (test, print, or a page where the stage did
// not load). Every control is a <select>, so it works by keyboard and screen reader with nothing extra.
import { addItemType } from "../grade.js";
import { html, raw } from "../util.js";
import { accepts, isListScene, linked, SCENE_TYPES, sceneCorrect } from "./answer.js";

const IGN = raw("data-nsr-ignore");

/** [{ key, label, options:[{id,text}], right }] : one row per decision. */
function rows(item, I) {
  const name = (x) => I.S(x.en, x.es);
  const spots = (item.spots || []).map((s) => ({ id: s.id, text: name(s) }));
  const pieces = (item.pieces || []).map((p) => ({ id: p.id, text: name(p) }));
  if (!isListScene(item))
    return item.pieces.map((p) => ({ key: p.id, label: name(p), options: spots, ok: (v) => item.type === "sceneBuild" || accepts(p, v) }));
  const n = item.steps?.length || (item.stack ? pieces.length : 6);
  return Array.from({ length: n }, (_, i) => ({
    key: String(i),
    label: I.S(`Step ${i + 1}`, `Paso ${i + 1}`),
    options: item.stack ? pieces : spots,
    ok: (v, a) =>
      item.steps ? v === item.steps[i].answer : !item.route || linked(item.route, a[i - 1] || item.route.from, v),
  }));
}

export function sceneInputHTML(item, answer, { reveal = "none" } = {}, I) {
  const a = answer || {};
  const locked = reveal !== "none";
  return html`<p class="prompt-text">${I.T(item.job.en, item.job.es)}</p>
    <div class="sorter" data-scene-text="${item.id}">
      ${rows(item, I).map((r) => {
        const v = a[r.key] || "";
        return html`<div class="sort-row ${locked && v ? (r.ok(v, a) ? "is-right" : "is-wrong") : ""}">
          <label class="sort-text" for="stg-${item.id}-${r.key}">${r.label}</label>
          <select class="lp-control" id="stg-${item.id}-${r.key}" data-ans-cloze="${r.key}" ${locked ? raw("disabled") : ""} ${IGN}>
            <option value="">${I.S("choose…", "elige…")}</option>
            ${r.options.map((o) => html`<option value="${o.id}" ${o.id === v ? raw("selected") : ""}>${o.text}</option>`)}
          </select>
        </div>`;
      })}
    </div>`;
}

/** The next answer for one of those selects, or undefined when `t` is something else. */
export function reduceScene(item, answer, t) {
  if (!t.matches?.("[data-ans-cloze]")) return undefined;
  const key = t.dataset.ansCloze;
  if (!isListScene(item)) {
    const next = { ...(answer || {}), [key]: t.value };
    if (!t.value) delete next[key];
    return next;
  }
  const next = Array.isArray(answer) ? [...answer] : [];
  next[Number(key)] = t.value;
  for (let i = 0; i < next.length; i++) next[i] ||= "";
  while (next.length && !next.at(-1)) next.pop();
  return next;
}

/** The right scene in words, for review after a test. */
export function sceneAnswerText(item) {
  const spot = (id) => item.spots?.find((s) => s.id === id)?.en || id;
  if (item.type === "scenePlace") return item.pieces.map((p) => `${p.en}: ${spot([p.answer].flat()[0])}`).join(" · ");
  if (item.type === "sceneFollow") return item.steps.map((s) => spot(s.answer)).join(" → ");
  return "";
}

for (const type of SCENE_TYPES)
  addItemType(type, { correct: sceneCorrect, text: sceneAnswerText, inputHTML: sceneInputHTML, reduce: reduceScene });
