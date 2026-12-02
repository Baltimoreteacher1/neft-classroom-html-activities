// Plan & Respond — Words that travel. For each word in this unit: did students meet it in an earlier grade, and where
// does it come back? New words get explicit teaching; known words get a quick check. Built from the shared term bank,
// which already lists every unit that teaches each word. Nothing leaves the device.
import { doc, FOOT, openPrint, unitLine } from "./companion-print.js";
import { esc, vstate } from "./util.js";

const ID = "journeys";

const unitHref = (id) => `/bcpss-teachers/?unit=${encodeURIComponent(id)}`;
const link = (a) => `<a href="${esc(unitHref(a.unit_id))}">${esc(a.grade_label)}: ${esc(a.title)}</a>`;

export async function load(st, ctx) {
  const vs = vstate(st, ID, {});
  if (vs.requested === ctx.detail.unit.id) return false;
  vs.requested = ctx.detail.unit.id;
  try {
    const res = await fetch(`/api/bcpss/units/${encodeURIComponent(ctx.detail.unit.id)}/word-journeys`);
    vs.data = res.ok ? await res.json() : null;
  } catch {
    vs.data = null;
  }
  vs.failed = !vs.data;
  return true;
}

const trail = (list) => {
  if (!list.length) return "";
  const shown = list.slice(0, 2).map(link).join("; ");
  return list.length > 2 ? `${shown}; and ${list.length - 2} more` : shown;
};

function wordRow(w) {
  const meta = [
    w.es ? `<span class="cp-jw-es">${esc(w.es)}</span>` : "",
    w.cognate === "true" ? `<span class="cp-chipnote">Spanish cognate</span>` : "",
    w.cognate === "false-friend" ? `<span class="cp-chipnote">False friend</span>` : "",
  ].join(" ");
  const before = w.earlier.length
    ? `<span><b>First met:</b> ${link(w.earlier[0])}${w.earlier.length > 1 ? ` <span class="cp-muted">(and ${w.earlier.length - 1} more)</span>` : ""}</span>`
    : "";
  const after = w.later.length ? `<span><b>Comes back:</b> ${trail(w.later)}</span>` : "";
  return `<li class="cp-jw-word"><span class="cp-jw-term">${esc(w.term)} ${meta}</span>${before}${after}</li>`;
}

export function render(st) {
  const vs = vstate(st, ID, {});
  const data = vs.data;
  if (!data)
    return `<p class="cp-note">${vs.failed ? "Word history could not load. Check your connection and try again." : "Loading word history…"}</p>`;
  if (!data.words.length)
    return `<p class="cp-note">This unit has no words in the shared word bank yet.</p>`;
  const fresh = data.words.filter((w) => w.status === "new");
  const met = data.words.filter((w) => w.status === "met");
  const section = (title, hint, list) =>
    list.length
      ? `<div class="cp-card"><h4>${title} <span class="cp-chipnote">${list.length}</span></h4><p class="cp-muted">${hint}</p><ul class="cp-jw-list">${list.map(wordRow).join("")}</ul></div>`
      : "";
  return `
    <div class="cp-journeys">
      <p class="cp-muted">${data.counts.met} of ${data.counts.total} words were taught in an earlier grade. Spend your time on the ${data.counts.new} that are new.</p>
      ${section("New to students: teach these directly", "No earlier unit teaches these words. Use a picture, a gesture and the Spanish.", fresh)}
      ${section("Students have met these: check, then move on", "Ask for a meaning in their own words. Reteach only if they cannot.", met)}
      <div class="cp-actions"><button type="button" class="cp-btn cp-btn--solid" data-cp-act="${ID}:print">Print the word plan</button></div>
    </div>`;
}

export function wordPlanDoc(detail, data) {
  const rows = (list) =>
    list
      .map(
        (w) =>
          `<div class="word"><b>${esc(w.term)}</b>${w.es ? ` <span class="es">(${esc(w.es)})</span>` : ""}${
            w.earlier.length
              ? `<div class="cue">First met: ${esc(w.earlier[0].grade_label)}, ${esc(w.earlier[0].title)}</div>`
              : ""
          }${w.later.length ? `<div class="cue">Comes back: ${esc(w.later[0].grade_label)}, ${esc(w.later[0].title)}</div>` : ""}</div>`,
      )
      .join("");
  const fresh = data.words.filter((w) => w.status === "new");
  const met = data.words.filter((w) => w.status === "met");
  const body = `
    <div class="head"><div><h1>Word Plan</h1><div class="meta">${unitLine(detail.unit)}</div></div></div>
    <p class="q">${data.counts.met} of ${data.counts.total} words are review. ${data.counts.new} are new.</p>
    ${fresh.length ? `<h2>New: teach these directly</h2><div class="words">${rows(fresh)}</div>` : ""}
    ${met.length ? `<h2>Met before: check, then move on</h2><div class="words">${rows(met)}</div>` : ""}`;
  return doc(`Word Plan - ${detail.unit.unit_title}`, body, FOOT);
}

export function act(st, action, _arg, ctx) {
  const vs = vstate(st, ID, {});
  if (action === "print" && vs.data)
    openPrint(wordPlanDoc(ctx.detail, vs.data), `word-plan-${ctx.detail.unit.id}.html`);
  return false;
}
