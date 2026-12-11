// Future Language Lab — Future Problem-Solving Council stage (system "council").
//
// A council chamber: a curved harbor-wood table with one seat per stakeholder, each with a sentiment gauge that
// reads the student's own draft. The rule is the one the lab has always used: a stakeholder is persuaded once the
// draft names any of their keywords. When the new-evidence twist is open, a stakeholder whose concern the twist
// touches (shared keywords) steps back to "considering" until the draft also answers the twist. The HTML stakeholder
// cards are the accessible twin of the chamber picture and carry the same status words.

import { html, raw, rawText } from "../util.js";
import { renderArchetypePortraitSVG } from "./character-archetypes.js";

const INK = "#15324a";
const LEVEL = [
  {
    cls: "is-waiting",
    pct: 14,
    color: "#c85a38",
    mood: "thinking",
    en: "Waiting for evidence",
    es: "Esperando evidencia",
  },
  {
    cls: "is-considering",
    pct: 58,
    color: "#f0b443",
    mood: "clarifying",
    en: "Considering — new evidence",
    es: "Considerando — nueva evidencia",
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

// ── Picture ───────────────────────────────────────────────────────────────────────────────────
const ICONS = [
  [
    /\b(garden|plant|tree|park|green|leaf|compost|wetland)/i,
    `<path d="M0 8 C-10 4 -10 -10 6 -10 C8 2 4 6 0 8 Z M0 8 L-4 12" fill="#2fa36c" stroke="${INK}" stroke-width="1.6"/>`,
  ],
  [
    /\b(book|library|read|story|museum|archive)/i,
    `<path d="M-10 8 L-10 -8 Q-5 -10 0 -7 Q5 -10 10 -8 L10 8 Q5 6 0 9 Q-5 6 -10 8 Z M0 -7 L0 9" fill="#fafcff" stroke="${INK}" stroke-width="1.6"/>`,
  ],
  [
    /\b(solar|sun|energy|power|shade|heat|cool|light)/i,
    `<circle r="6" fill="#f0b443" stroke="${INK}" stroke-width="1.6"/><path d="M0 -11 V-8 M0 8 V11 M-11 0 H-8 M8 0 H11" stroke="${INK}" stroke-width="1.6"/>`,
  ],
  [
    /\b(water|rain|sea|ocean|ship|boat|river|supply)/i,
    `<path d="M0 -11 C6 -2 8 2 8 5 A8 8 0 0 1 -8 5 C-8 2 -6 -2 0 -11 Z" fill="#1fa6a2" stroke="${INK}" stroke-width="1.6"/>`,
  ],
  [
    /\b(food|cafe|lunch|meal|snack|fruit|market|salad)/i,
    `<circle cy="2" r="8" fill="#c85a38" stroke="${INK}" stroke-width="1.6"/><path d="M0 -6 Q2 -10 5 -11" fill="none" stroke="#2a7f56" stroke-width="2"/>`,
  ],
  [
    /\b(play|sport|game|field|court|swing|slide|playground|gym)/i,
    `<circle r="9" fill="#fafcff" stroke="${INK}" stroke-width="1.6"/><path d="M-9 0 H9 M0 -9 Q5 0 0 9 M0 -9 Q-5 0 0 9" fill="none" stroke="${INK}" stroke-width="1.2"/>`,
  ],
  [
    /\b(block|build|robot|tool|repair|bike|bus|transit|road|lane)/i,
    `<circle r="5" fill="#fafcff" stroke="${INK}" stroke-width="1.6"/><path d="M0 -10 V-6 M0 6 V10 M-10 0 H-6 M6 0 H10 M-7 -7 L-4 -4 M4 4 L7 7 M7 -7 L4 -4 M-4 4 L-7 7" stroke="${INK}" stroke-width="2.4"/>`,
  ],
];
const STAR = `<path d="M0 -10 L3 -3 L10 -3 L4 2 L6 9 L0 5 L-6 9 L-4 2 L-10 -3 L-3 -3 Z" fill="#f0b443" stroke="${INK}" stroke-width="1.6"/>`;

function optionIcon(opt) {
  const t = `${opt?.labelEn || ""} ${opt?.detailEn || ""}`;
  return ICONS.find(([re]) => re.test(t))?.[1] || STAR;
}

const shortName = (name) => String(name || "").replace(/\s*\(.*\)\s*$/, "");

function seatXY(i, n) {
  const a = ((200 + (140 * (i + 0.5)) / Math.max(1, n)) * Math.PI) / 180;
  return [Math.round(180 + 128 * Math.cos(a)), Math.round(196 + 128 * Math.sin(a))];
}

function arenaSVG(mission, levels, choiceOpt) {
  const sts = mission.stakeholders || [];
  const seats = sts
    .map((st, i) => {
      const [x, y] = seatXY(i, sts.length);
      const L = LEVEL[levels[i]];
      const portrait = renderArchetypePortraitSVG(st, L.mood, 64, { host: false });
      const svg = typeof portrait === "string" ? portrait : rawText(portrait);
      return `<g class="fl-seat ${L.cls}" data-fl-seat="${i}">
        <circle cx="${x}" cy="${y}" r="40" fill="#fafcff" stroke="#d5e0df" stroke-width="7"/>
        <circle class="fl-gauge" cx="${x}" cy="${y}" r="40" fill="none" stroke="${L.color}" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="${L.pct} 100" transform="rotate(-90 ${x} ${y})"/>
        <g transform="translate(${x - 32} ${y - 32})">${svg}</g>
        <text x="${x}" y="${y + 58}" text-anchor="middle" class="fl-seat-name">${shortName(st.name).replace(/[<&>"]/g, "")}</text>
      </g>`;
    })
    .join("");
  return raw(`<svg class="fl-arena" viewBox="0 0 360 214" aria-hidden="true" focusable="false">
    <rect width="360" height="214" rx="14" fill="#faf6ee"/>
    <path d="M24 214 A156 156 0 0 1 336 214" fill="none" stroke="#8a5a2b" stroke-width="26"/>
    <path d="M24 214 A156 156 0 0 1 336 214" fill="none" stroke="#a66b45" stroke-width="10" opacity=".55"/>
    <path class="fl-amb fl-amb--glow" d="M90 214 A90 90 0 0 1 270 214 Z" fill="#fde18c" opacity=".14"/>
    ${seats}
    <g class="fl-podium" transform="translate(180 186)">
      <rect x="-30" y="-20" width="60" height="40" rx="10" fill="#fafcff" stroke="${INK}" stroke-width="2"/>
      <g transform="scale(1.3)">${choiceOpt ? optionIcon(choiceOpt) : STAR}</g>
    </g>
  </svg>`);
}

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
      ${I.T("Multiple defensible solutions exist. Weigh the options and stakeholders, defend your choice, then adapt when new evidence arrives:", "Existen varias soluciones válidas. Evalúa las opciones, defiende tu postura y ajústala ante nuevos datos:")}
    </p>
    ${
      twistOpen
        ? html`<div class="fl-twist-alert fl-bulletin" role="status">
            <strong class="fl-bulletin-head"
              >${I.T("Breaking news: new evidence", "Última hora: nueva evidencia")}</strong
            >
            <span>${I.T(mission.twistEvidence?.en || "", mission.twistEvidence?.es || "")}</span>
          </div>`
        : ""
    }
    ${arenaSVG(
      mission,
      levels,
      opts.find((o) => o.id === picked),
    )}
    <div
      class="fl-council-options"
      role="radiogroup"
      aria-label="${I.S("Council proposals", "Propuestas del consejo")}"
    >
      ${opts.map(
        (opt) =>
          html`<button
            type="button"
            class="fl-option-card${picked === opt.id ? " is-selected" : ""}"
            data-fl-council-opt="${opt.id}"
            aria-pressed="${picked === opt.id ? "true" : "false"}"
          >
            ${raw(`<svg class="fl-option-icon" viewBox="-13 -13 26 26" aria-hidden="true" focusable="false">${optionIcon(opt)}</svg>`)}
            <strong>${I.T(opt.labelEn, opt.labelEs)}</strong>
            <span>${I.T(opt.detailEn, opt.detailEs)}</span>
            ${picked === opt.id ? html`<span class="fl-option-stamp">${I.T("Selected", "Elegida")}</span>` : ""}
          </button>`,
      )}
    </div>
    <div
      class="fl-stakeholders"
      data-fl-addressed="${I.S("Concern addressed!", "¡Preocupación atendida!")}"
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
          <div class="fl-st-head">
            <strong>${st.name}</strong>
            <span class="fl-st-meter">${I.T(L.en, L.es)}</span>
          </div>
          <p>${I.T(st.concernEn, st.concernEs)}</p>
        </div>`;
      })}
    </div>
    ${twistOpen ? "" : html`<div class="fl-twist-box"><button type="button" class="fl-secondary-btn" data-fl-show-twist>${I.T("Reveal New Evidence Twist & Revise Plan", "Revelar nueva evidencia y revisar plan")}</button></div>`}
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
        stage.querySelector("[data-fl-addressed]")?.dataset.flAddressed || "Concern addressed!";
      card.append(b);
      setTimeout(() => b.remove(), 2600);
    }
  });
  return fresh;
}
