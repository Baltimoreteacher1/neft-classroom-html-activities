// Future Language Lab — Future Problem-Solving Council stage (system "council").
//
// One painted portrait per council member, each inside a ring that fills as the student's own draft answers them, and
// a painted card for each plan. The rule is the one the lab has always used: a stakeholder is persuaded once the
// draft names any of their keywords. When the new-evidence twist is open, a stakeholder whose concern the twist
// touches (shared keywords) steps back to "considering" until the draft also answers the twist. The status words beside
// each portrait say what the ring shows.

import { html, raw } from "../util.js";
import { personHTML, planHTML } from "./stage-paint.js";

const LEVEL = [
  {
    cls: "is-waiting",
    pct: 14,
    color: "#c85a38",
    mood: "thinking",
    en: "Wants a fact",
    es: "Quiere un dato",
  },
  {
    cls: "is-considering",
    pct: 58,
    color: "#f0b443",
    mood: "clarifying",
    en: "Thinking about the new fact",
    es: "Pensando en el dato nuevo",
  },
  {
    cls: "is-persuaded",
    pct: 100,
    color: "#0d7a74",
    mood: "encouraging",
    en: "Persuaded ✓",
    es: "Convencido ✓",
  },
];

const lower = (s) => String(s || "").toLowerCase();
const mentions = (draftLower, words = []) => words.some((kw) => draftLower.includes(lower(kw)));

/** Gauge level per stakeholder (0 waiting, 1 considering, 2 persuaded) for `draft`, honouring the twist. */
export function councilLevels(mission, draft, twistOpen = false) {
  const d = lower(draft);
  const twist = (mission.twistKeywords || []).map(lower);
  return (mission.stakeholders || []).map((st) => {
    const kws = (st.keywords || []).map(lower);
    if (!mentions(d, kws)) return 0;
    const touched = twistOpen && kws.some((k) => twist.includes(k));
    return touched && !mentions(d, twist) ? 1 : 2;
  });
}

/** A council member's portrait inside the ring that fills as the draft answers them. */
const seatHTML = (mission, st, i, L) => html`<span class="fl-seat ${L.cls}" data-fl-seat="${i}">
  ${personHTML(mission, st.name, L.mood)}
  ${raw(`<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="46" fill="none" stroke="#d5e0df" stroke-width="6"/><circle class="fl-gauge" cx="50" cy="50" r="46" fill="none" stroke="${L.color}" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="${L.pct} 100" transform="rotate(-90 50 50)"/></svg>`)}
</span>`;

/**
 * Stage HTML for a council mission (no `interaction`). `choice` is the selected option id, `twistOpen` whether the
 * new-evidence twist is shown, `draft` the student's current draft text.
 */
export function councilStageHTML(mission, { I, choice = "", twistOpen = false, draft = "" } = {}) {
  const opts = mission.options || [];
  const picked = choice || opts[0]?.id || "";
  const levels = councilLevels(mission, draft, twistOpen);
  return html`<div
    class="fl-stage-card fl-council-stage"
    data-fl-twist-open="${twistOpen ? "1" : "0"}"
  >
    <p class="fl-stage-hint">
      ${I.T("There is more than one good answer. Read each plan. Pick one and tell why. Then see the new fact.", "Hay más de una buena respuesta. Lee cada plan. Elige uno y di por qué. Luego mira el dato nuevo.")}
    </p>
    ${
      twistOpen
        ? html`<div class="fl-twist-alert fl-bulletin" role="status">
            <strong class="fl-bulletin-head"
              >${I.T("Breaking news: a new fact", "Última hora: un dato nuevo")}</strong
            >
            <span>${I.T(mission.twistEvidence?.en || "", mission.twistEvidence?.es || "")}</span>
          </div>`
        : ""
    }
    <div
      class="fl-stakeholders"
      data-fl-addressed="${I.S("You answered my worry!", "¡Respondiste a mi preocupación!")}"
    >
      ${(mission.stakeholders || []).map((st, i) => {
        const L = LEVEL[levels[i]];
        return html`<div
          class="fl-stakeholder-card ${L.cls}${levels[i] === 2 ? " is-persuaded" : ""}"
          data-fl-st="${i}"
          data-fl-level="${levels[i]}"
          data-l0="${I.S(LEVEL[0].en, LEVEL[0].es)}"
          data-l1="${I.S(LEVEL[1].en, LEVEL[1].es)}"
          data-l2="${I.S(LEVEL[2].en, LEVEL[2].es)}"
        >
          ${seatHTML(mission, st, i, L)}
          <div class="fl-st-words">
          <div class="fl-st-head">
            <strong>${st.name}</strong>
            <span class="fl-st-meter">${I.T(L.en, L.es)}</span>
          </div>
          <p>${I.T(st.concernEn, st.concernEs)}</p>
          </div>
        </div>`;
      })}
    </div>
    <div
      class="fl-council-options"
      role="radiogroup"
      aria-label="${I.S("Plans to choose from", "Planes para elegir")}"
    >
      ${opts.map(
        (opt) =>
          html`<button
            type="button"
            class="fl-option-card${picked === opt.id ? " is-selected" : ""}"
            data-fl-council-opt="${opt.id}"
            aria-pressed="${picked === opt.id ? "true" : "false"}"
          >
            ${planHTML(mission.id, opt.id)}
            <span class="fl-option-words"><strong>${I.T(opt.labelEn, opt.labelEs)}</strong>
            <span>${I.T(opt.detailEn, opt.detailEs)}</span>
            ${picked === opt.id ? html`<span class="fl-option-stamp">${I.T("Your pick", "Tu elección")}</span>` : ""}</span>
          </button>`,
      )}
    </div>
    ${twistOpen ? "" : html`<div class="fl-twist-box"><button type="button" class="fl-secondary-btn" data-fl-show-twist>${I.T("Show the new fact", "Mostrar el dato nuevo")}</button></div>`}
  </div>`;
}

/**
 * While typing: move each gauge and status in place. A stakeholder who has just become persuaded gets a short
 * "Concern addressed!" bubble. Returns the names newly persuaded (so the caller can play a sound).
 */
export function updateCouncilLive(rootEl, mission, draft = "") {
  const stage =
    rootEl?.closest?.(".fl-council-stage") ||
    rootEl?.querySelector?.(".fl-council-stage") ||
    rootEl;
  if (!stage?.querySelectorAll) return [];
  const levels = councilLevels(mission, draft, stage.dataset.flTwistOpen === "1");
  const fresh = [];
  const sts = mission.stakeholders || [];
  levels.forEach((lv, i) => {
    const L = LEVEL[lv];
    const seat = stage.querySelector(`[data-fl-seat="${i}"]`);
    if (seat) {
      for (const l of LEVEL) seat.classList.toggle(l.cls, l === L);
      seat.querySelector("[data-mood]")?.setAttribute("data-mood", L.mood);
      const g = seat.querySelector(".fl-gauge");
      g?.setAttribute("stroke-dasharray", `${L.pct} 100`);
      g?.setAttribute("stroke", L.color);
    }
    const card = stage.querySelector(`[data-fl-st="${i}"]`);
    if (!card) return;
    const prev = Number(card.dataset.flLevel);
    if (prev === lv) return;
    card.dataset.flLevel = String(lv);
    for (const l of LEVEL) card.classList.toggle(l.cls, l === L);
    card.classList.toggle("is-persuaded", lv === 2);
    const meter = card.querySelector(".fl-st-meter");
    if (meter) meter.textContent = card.dataset[`l${lv}`] || "";
    if (lv === 2 && prev < 2) {
      fresh.push(sts[i]?.name || "");
      card.querySelector(".fl-st-bubble")?.remove();
      const b = document.createElement("span");
      b.className = "fl-st-bubble";
      b.setAttribute("role", "status");
      b.textContent =
        stage.querySelector("[data-fl-addressed]")?.dataset.flAddressed || "You answered my worry!";
      card.append(b);
      setTimeout(() => b.remove(), 2600);
    }
  });
  return fresh;
}
