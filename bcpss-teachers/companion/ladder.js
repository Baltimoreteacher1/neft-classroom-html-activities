// Plan & Respond — Step down, step up (Language Ladder). The same language move is taught in every grade, so the
// unit one grade below is a ready-made scaffold and the unit one grade above is the stretch. Built from the
// connection rows that already exist for all 162 units: nothing is authored twice and nothing leaves the device.
import { blanks, doc, FOOT, openPrint, unitLine } from "./companion-print.js";
import { blanks as uiBlanks, esc, vstate } from "./util.js";

const ID = "ladder";
const TIER_LABEL = { l1_2: "Levels 1–2", l3_4: "Levels 3–4", l5_6: "Levels 5–6" };

const unitHref = (id) => `/bcpss-teachers/?unit=${encodeURIComponent(id)}`;
const tierKey = (st) => `l${st.level || "3_4"}`;

export async function load(st, ctx) {
  const vs = vstate(st, ID, { scope: "subject" });
  if (vs.requested === ctx.detail.unit.id) return false;
  vs.requested = ctx.detail.unit.id;
  try {
    const res = await fetch(`/api/bcpss/units/${encodeURIComponent(ctx.detail.unit.id)}/ladder`);
    vs.data = res.ok ? await res.json() : null;
  } catch {
    vs.data = null;
  }
  vs.failed = !vs.data;
  return true;
}

function stepCard(kind, rung, here) {
  if (!rung) {
    const text =
      kind === "down"
        ? "This is the lowest rung. Use the Levels 1–2 frames below, with pictures and gestures."
        : "This is the top rung. Stretch with the Levels 5–6 frames below.";
    return `<div class="cp-card cp-ladder-step"><h4>${kind === "down" ? "Step down" : "Step up"}</h4><p class="cp-muted">${text}</p></div>`;
  }
  const where = rung.same_subject ? "" : ` <span class="cp-muted">(${esc(rung.subject)})</span>`;
  const why =
    kind === "down"
      ? `Students who need a simpler version practice the same move here first, then return to this unit.`
      : `Students who are ready for more try the same move here.`;
  return `<div class="cp-card cp-ladder-step">
    <h4>${kind === "down" ? "Step down" : "Step up"}: ${esc(rung.grade_label)}${where}</h4>
    <p><a href="${esc(unitHref(rung.unit_id))}"><b>${esc(rung.title)}</b></a></p>
    ${rung.frame ? `<p class="cp-say">${uiBlanks(rung.frame)}</p>` : ""}
    <p class="cp-muted">${why}</p>
  </div>`;
}

function rungRow(r) {
  return `<li class="cp-ladder-rung${r.here ? " is-here" : ""}"${r.here ? ' aria-current="true"' : ""}>
    <span class="cp-ladder-grade">${esc(r.grade === "K" ? "K" : r.grade)}</span>
    <span class="cp-ladder-body">
      <span class="cp-ladder-title">${r.here ? `${esc(r.title)} <em>(you are here)</em>` : `<a href="${esc(unitHref(r.unit_id))}">${esc(r.title)}</a>`}
        <span class="cp-muted"> · ${esc(r.subject)} Unit ${esc(r.unit_number)}</span></span>
      ${r.frame ? `<span class="cp-ladder-frame">${uiBlanks(r.frame)}</span>` : ""}
    </span></li>`;
}

export function render(st, detail) {
  const vs = vstate(st, ID, { scope: "subject" });
  const data = vs.data;
  if (!data)
    return `<p class="cp-note">${vs.failed ? "The language ladder could not load. Check your connection and try again." : "Loading the ladder…"}</p>`;
  const here = data.rungs.find((r) => r.here);
  const rungs =
    vs.scope === "all" ? data.rungs : data.rungs.filter((r) => r.subject === here.subject);
  const chip = (arg, label) =>
    `<button type="button" class="cp-chip" data-cp-act="${ID}:scope" data-cp-arg="${arg}" aria-pressed="${vs.scope === arg}">${label}</button>`;
  const tier = data.tiers[tierKey(st)];
  return `
    <div class="cp-ladder">
      <p class="cp-muted">Every unit teaches one language move. Here is the same move across the grades, so you can borrow a simpler frame or stretch to a harder one.</p>
      <div class="cp-card">
        <h4>${esc(data.move.name)} <span class="cp-chipnote">${esc(data.move.klu)}</span></h4>
        <p class="cp-muted">Sentence pattern: ${esc(data.move.syntax_pattern)}</p>
      </div>
      <div class="cp-two">${stepCard("down", data.down, here)}${stepCard("up", data.up, here)}</div>
      ${
        tier?.frames?.length
          ? `<div class="cp-card"><h4>Frames for ${esc(TIER_LABEL[tierKey(st)] || "this level")}</h4>
        <ul>${tier.frames.map((f) => `<li>${uiBlanks(f)}</li>`).join("")}</ul>
        ${tier.teacher_move ? `<p class="cp-muted"><b>Teacher move:</b> ${esc(tier.teacher_move)}</p>` : ""}</div>`
          : ""
      }
      <div class="cp-card"><h4>The whole ladder, kindergarten to grade 8</h4>
        <div class="cp-chiprow cp-chiprow--tight" role="group" aria-label="Which units to show">${chip("subject", `${esc(here.subject)} only`)}${chip("all", "All subjects")}</div>
        <ol class="cp-ladder-list">${rungs.map(rungRow).join("")}</ol>
      </div>
      <div class="cp-actions"><button type="button" class="cp-btn cp-btn--solid" data-cp-act="${ID}:print">Print the scaffold sheet</button></div>
    </div>`;
}

/** One page: this unit's frame next to the step-down frame, then the move's frames at all three WIDA levels. */
export function ladderDoc(detail, data) {
  const here = data.rungs.find((r) => r.here);
  const side = (label, r) =>
    r
      ? `<div class="step"><h3>${esc(label)} <small>${esc(r.grade_label)} · ${esc(r.subject)}</small></h3><p><b>${esc(r.title)}</b></p>${r.frame ? `<p class="say">${blanks(r.frame)}</p>` : ""}</div>`
      : "";
  const tiers = Object.entries(data.tiers)
    .map(
      ([k, t]) =>
        `<h3>${esc(TIER_LABEL[k])}</h3><ol class="frames">${t.frames.map((f) => `<li>${blanks(f)}</li>`).join("")}</ol>`,
    )
    .join("");
  const body = `
    <div class="head"><div><h1>Step Down, Step Up</h1><div class="meta">${unitLine(detail.unit)}</div></div></div>
    <p class="q">${esc(data.move.name)} (${esc(data.move.klu)})</p>
    <p class="small">${esc(data.move.syntax_pattern)}</p>
    <h2>The same move in nearby grades</h2>
    ${side("Step down", data.down)}${side("This unit", here)}${side("Step up", data.up)}
    <h2>Frames at each WIDA level</h2>${tiers}`;
  return doc(`Step Down, Step Up - ${detail.unit.unit_title}`, body, FOOT);
}

export function act(st, action, arg, ctx) {
  const vs = vstate(st, ID, { scope: "subject" });
  if (action === "scope") {
    if (arg !== "subject" && arg !== "all") return false;
    vs.scope = arg;
    return true;
  }
  if (action === "print" && vs.data) {
    openPrint(ladderDoc(ctx.detail, vs.data), `language-ladder-${ctx.detail.unit.id}.html`);
  }
  return false;
}
