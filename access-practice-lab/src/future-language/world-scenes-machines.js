// Future Language Lab — world layers where the student's words make a machine or a balance respond:
//   choice   — robot-lab: an articulated arm (claw, warning lamp, dropped cargo / flywheel, lifted cargo, telemetry);
//              eco-station: a pond with a monitoring buoy (gauge, murky water / net or buffer plants, life returns)
//   evidence — a brass-and-teal balance whose beam angle follows supporting vs unanswered competing evidence;
//              answered competing cards turn teal with a "Countered" seal
// Final states are drawn statically; CSS classes added when `animate` is true only replay the change once.

import { C, FONT, anim, clip, esc, f1, gear, pill } from "./world-scenes-kit.js";

const outcomeOf = (sim) =>
  sim?.outcome === "success" ? "success" : sim?.outcome === "blocked" ? "blocked" : "idle";

// ── Choice: robot arm ────────────────────────────────────────────────────────────────────────────────────
function robotArm(state, animate, pick) {
  const ok = state === "success";
  const bad = state === "blocked";
  // Joint angles (degrees) for the final pose: lifted, slumped, or resting.
  const shoulder = ok ? -20 : bad ? -35 : -25;
  const elbow = ok ? -60 : bad ? -115 : -75;
  const claw = ok ? 6 : bad ? 26 : 14;
  const lamp = bad ? C.coral : ok ? C.leaf : "#c9d3da";
  const cargo = `<rect x="-17" y="-14" width="34" height="28" rx="5" fill="${C.sun}" stroke="${C.navy}" stroke-width="2"/><path d="M-17 -2 h34" stroke="${C.navy}" stroke-width="1.5"/>`;
  const telemetry = ok
    ? `<polyline points="40,330 70,330 84,312 98,336 112,318 126,330 190,330" fill="none" stroke="${C.leaf}" stroke-width="3" stroke-linejoin="round"${anim(animate, "fl-ws-draw", 0.9)} style="--len:200" ${animate ? 'stroke-dasharray="200"' : ""}/>`
    : `<polyline points="40,330 190,330" fill="none" stroke="${bad ? C.coral : C.mist}" stroke-width="3"/>`;
  return `<g class="fl-wsx-robot">
    <rect x="30" y="300" width="170" height="44" rx="10" fill="${C.navy}"/>
    ${telemetry}
    <text class="fl-ws-lbl" x="115" y="296" text-anchor="middle" ${FONT} font-size="13" font-weight="700" fill="${C.navy}">${esc(pick("Telemetry", "Telemetría"))}</text>
    <g transform="translate(560 80)">
      <circle r="20" fill="${lamp}" opacity="${bad ? 0.3 : 0}"${anim(animate && bad, "fl-wsx-lamp", 0.6)}/>
      <circle r="11" fill="${lamp}" stroke="${C.navy}" stroke-width="2.5"/>
      <rect x="-6" y="11" width="12" height="14" fill="${C.steel}"/>
    </g>
    <g transform="translate(560 230)">
      <rect x="-70" y="40" width="140" height="22" rx="8" fill="${C.steel}" stroke="${C.navy}" stroke-width="2"/>
      <g transform="translate(46 14)">${ok ? `<g class="${animate ? "fl-ws-spin" : ""}" style="transform-origin:center;transform-box:fill-box">${gear(22, 10, C.teal)}</g>` : gear(22, 10, bad ? C.coral : C.mist)}</g>
      <rect x="-22" y="0" width="44" height="44" rx="10" fill="${C.white}" stroke="${C.navy}" stroke-width="3"/>
      <g${anim(animate && bad, "fl-ws-shake", 0.3)}><g transform="rotate(${shoulder})">
        <rect x="-9" y="-112" width="18" height="112" rx="9" fill="${C.white}" stroke="${C.navy}" stroke-width="3"/>
        <circle r="12" fill="${C.teal}" stroke="${C.navy}" stroke-width="3"/>
        <g transform="translate(0 -112) rotate(${elbow})">
          <rect x="-8" y="-100" width="16" height="100" rx="8" fill="${C.white}" stroke="${C.navy}" stroke-width="3"/>
          <circle r="10" fill="${C.sun}" stroke="${C.navy}" stroke-width="3"/>
          <g transform="translate(0 -100)">
            <path d="M0 0 l${-claw} -18 M0 0 l${claw} -18" stroke="${C.navy}" stroke-width="6" stroke-linecap="round"/>
            ${ok ? `<g transform="translate(0 -30)"><g${anim(animate, "fl-ws-pop", 0.5)}>${cargo}</g></g>` : ""}
          </g>
        </g>
      </g>
    </g></g>
    ${bad ? `<g transform="translate(410 318) rotate(18)"${anim(animate, "fl-wsx-drop", 0.4)}>${cargo}</g><text x="420" y="282" ${FONT} font-size="28" font-weight="900" fill="${C.coral}">!</text>` : ""}
    ${state === "idle" ? `<g transform="translate(262 186)">${cargo}</g>` : ""}
  </g>`;
}

// ── Choice: eco-station pond ─────────────────────────────────────────────────────────────────────────────
// pollutant "trash": litter through a street drain (fix = net). "runoff": fertilizer runoff and algae (fix = buffer).
function ecoPond(state, pollutant, animate, pick) {
  const ok = state === "success";
  const bad = state === "blocked";
  const water = ok ? "#7cc4cf" : bad ? "#8f9a78" : "#9db5aa";
  const runoff = pollutant === "runoff";
  const harm = ok
    ? ""
    : runoff
      ? `<g fill="none" stroke="#8b6a3e" stroke-width="5" stroke-linecap="round" opacity="0.75"><path d="M600 170 Q560 210 520 232"/><path d="M640 190 Q600 230 570 246"/></g>
         <g fill="#6f9a3c" opacity="0.85"><ellipse cx="240" cy="252" rx="26" ry="8"/><ellipse cx="420" cy="278" rx="30" ry="9"/><ellipse cx="330" cy="238" rx="20" ry="6"/></g>`
      : `<g fill="#d9d2c3" stroke="${C.navy}" stroke-width="1.5"><rect x="210" y="248" width="16" height="10" rx="2"/><rect x="380" y="264" width="14" height="9" rx="2"/><circle cx="300" cy="282" r="6"/><rect x="460" y="252" width="18" height="8" rx="2"/></g>`;
  const life = ok
    ? `<g${anim(animate, "fl-ws-pop", 0.6)}>
        <g fill="${C.green}" stroke="${C.navy}" stroke-width="1.5"><ellipse cx="250" cy="240" rx="14" ry="9"/><ellipse cx="420" cy="236" rx="14" ry="9"/></g>
        <g fill="${C.sun}" stroke="${C.navy}" stroke-width="1.5"><path d="M330 286 q14 -10 28 0 q-14 10 -28 0 z"/><path d="M358 286 l8 -6 v12 z"/></g>
        <g fill="none" stroke="${C.white}" stroke-width="2" opacity="0.8"><ellipse cx="300" cy="266" rx="30" ry="6"/><ellipse cx="450" cy="284" rx="22" ry="5"/></g></g>`
    : `<ellipse cx="300" cy="240" rx="12" ry="8" fill="${C.green}" opacity="0.55"/>`;
  const fix = !ok
    ? ""
    : runoff
      ? `<g${anim(animate, "fl-ws-pop", 0.3)}><g fill="${C.leaf}" stroke="${C.navy}" stroke-width="1.5">${[0, 1, 2, 3, 4].map((k) => `<circle cx="${540 + k * 22}" cy="${198 + k * 10}" r="11"/>`).join("")}</g>${pill(590, 172, "BUFFER", { size: 13, fill: C.teal, ink: C.white, stroke: C.teal })}</g>`
      : `<g${anim(animate, "fl-ws-pop", 0.3)}><rect x="560" y="214" width="56" height="44" rx="6" fill="none" stroke="${C.navy}" stroke-width="3" stroke-dasharray="4 3"/>${pill(588, 198, "NET", { size: 13, fill: C.teal, ink: C.white, stroke: C.teal })}</g>`;
  // Monitoring buoy: a gauge whose needle reads the pond's health (the equivalent of the robot's telemetry).
  const needle = ok ? 50 : bad ? -55 : -10;
  const buoy = `<g transform="translate(84 262)">
    <path d="M-18 30 h36 l-6 14 h-24 z" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
    <rect x="-3" y="-6" width="6" height="36" fill="${C.steel}"/>
    <circle cy="-22" r="22" fill="${C.white}" stroke="${C.navy}" stroke-width="2.5"/>
    <path d="M-16 -22 a16 16 0 0 1 32 0" fill="none" stroke="${C.coral}" stroke-width="4"/>
    <path d="M4 -37 a16 16 0 0 1 12 15" fill="none" stroke="${C.leaf}" stroke-width="4"/>
    <g transform="translate(0 -22) rotate(${needle})"${anim(animate, "fl-wsx-needle", 0.4)}><path d="M0 0 v-15" stroke="${C.navy}" stroke-width="3" stroke-linecap="round"/></g>
    <circle cy="-22" r="3" fill="${C.navy}"/></g>`;
  return `<g class="fl-wsx-eco">
    <ellipse cx="370" cy="266" rx="240" ry="62" fill="${water}" stroke="${C.navy}" stroke-width="2.5"/>
    <ellipse cx="370" cy="252" rx="200" ry="36" fill="${C.white}" opacity="0.12"/>
    ${runoff ? "" : `<rect x="600" y="228" width="40" height="22" rx="4" fill="#8a99a6"/>`}${harm}${life}${fix}${buoy}
    <text class="fl-ws-lbl" x="84" y="342" text-anchor="middle" ${FONT} font-size="13" font-weight="700" fill="${C.navy}">${esc(pick("Pond health", "Salud del estanque"))}</text>
  </g>`;
}

export function choiceLayer(mission, sim, { pick, animate }) {
  const state = outcomeOf(sim);
  return mission.sceneId === "robot-lab"
    ? robotArm(state, animate, pick)
    : ecoPond(state, mission.interaction.pollutant, animate, pick);
}

// ── Evidence: the balance ────────────────────────────────────────────────────────────────────────────────
const PIVOT = { x: 340, y: 150 };
const ARM = 190;

function weightCard(
  e,
  y,
  tone,
  pick,
  { seal = "", flip = false, animate = false, delay = 0 } = {},
) {
  const text = clip(pick(e.labelEn, e.labelEs), 18);
  return `<g${anim(animate, flip ? "fl-wsx-flip" : "fl-ws-pop", delay)}>
    <path d="M-70 ${y + 30} h140 l-8 -30 h-124 z" fill="${tone.fill}" stroke="${tone.stroke}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="-10" y="${y - 6}" width="20" height="8" rx="4" fill="${tone.stroke}"/>
    <text x="0" y="${y + 21}" text-anchor="middle" ${FONT} font-size="13" font-weight="700" fill="${C.navy}">${esc(text)}</text>
    ${seal}</g>`;
}

function counteredSeal(y, pick) {
  return `<g transform="translate(62 ${y + 2})"><circle r="15" fill="${C.teal}" stroke="${C.white}" stroke-width="2"/>
    <path d="M-6 0 l4 4 l8 -9" stroke="${C.white}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <title>${esc(pick("Countered", "Refutada"))}</title></g>`;
}

export function evidenceLayer(mission, sim, { pick, animate, revealed }) {
  const ia = mission.interaction;
  const ev = (id) => ia.evidence.find((e) => e.id === id);
  const tilt = revealed ? Number(sim?.tilt) || 0 : 0;
  // A world that resolved always tips the student's way, even when world-sim's raw tilt is level.
  const lean = sim?.outcome === "success" ? Math.max(0.45, tilt) : tilt;
  const angle = Math.max(-1, Math.min(1, lean)) * -14; // supporting side (left) goes down
  const mine = revealed ? (sim?.support || []).map(ev).filter(Boolean) : [];
  const others = revealed ? (sim?.competing || []).map(ev).filter(Boolean) : [];
  const answered = new Set(sim?.answered || []);
  const claim = ia.claims.find((c) => c.id === sim?.claim);
  const stack = (list, side) =>
    list
      .slice(0, 3)
      .map((e, i) => {
        const y = 84 - i * 38;
        if (side === "mine")
          return weightCard(e, y, { fill: C.sky, stroke: C.teal }, pick, {
            animate,
            delay: 0.2 + i * 0.25,
          });
        const done = answered.has(e.id);
        return weightCard(
          e,
          y,
          done ? { fill: C.sky, stroke: C.teal } : { fill: C.coralSoft, stroke: C.coral },
          pick,
          {
            animate,
            flip: done,
            delay: 0.4 + i * 0.25,
            seal: done ? counteredSeal(y, pick) : "",
          },
        );
      })
      .join("");
  const countered = (list) => {
    const k = list.filter((e) => answered.has(e.id)).length;
    return k
      ? `<text class="fl-ws-lbl" x="0" y="164" text-anchor="middle" ${FONT} font-size="13" font-weight="800" fill="${C.teal}">✓ ${esc(pick(`Countered: ${k}`, `Refutadas: ${k}`))}</text>`
      : "";
  };
  const more = (list) =>
    list.length > 3
      ? `<text x="0" y="160" text-anchor="middle" ${FONT} font-size="13" font-weight="700" fill="${C.navy}">+${list.length - 3}</text>`
      : "";
  // A pan hangs from each beam end and stays level (counter-rotated).
  const pan = (x, cards, list, color, cls) => `<g transform="translate(${x} ${PIVOT.y})">
      <g class="fl-wsx-pan ${cls}" transform="rotate(${f1(-angle)})" style="--tiltn:${f1(-angle)}deg">
        <path d="M0 0 L-60 120 M0 0 L60 120" stroke="${C.navy}" stroke-width="1.8"/>
        <path d="M-74 120 h148 q-8 22 -74 22 q-66 0 -74 -22 z" fill="${color}" stroke="${C.navy}" stroke-width="2.5"/>
        <g>${cards}${list.length > 3 ? "" : countered(list)}${more(list)}</g>
      </g></g>`;
  const settle = animate && revealed ? "fl-wsx-settle" : "";
  return `<g class="fl-wsx-evidence">
    <path d="M${PIVOT.x - 70} 336 h140 l-22 -18 h-96 z" fill="${C.navy}"/>
    <rect x="${PIVOT.x - 7}" y="${PIVOT.y}" width="14" height="172" rx="5" fill="${C.brass}" stroke="${C.navy}" stroke-width="2"/>
    <g class="fl-wsx-beam ${settle}" transform="rotate(${f1(angle)} ${PIVOT.x} ${PIVOT.y})" style="--tilt:${f1(angle)}deg">
      <rect x="${PIVOT.x - ARM - 10}" y="${PIVOT.y - 8}" width="${2 * ARM + 20}" height="16" rx="8" fill="${C.sun}" stroke="${C.navy}" stroke-width="2.5"/>
      <rect x="${PIVOT.x - ARM - 10}" y="${PIVOT.y - 8}" width="${ARM + 10}" height="6" rx="3" fill="${C.teal}" opacity="0.55"/>
      ${pan(PIVOT.x - ARM, stack(mine, "mine"), mine, C.teal, settle ? "fl-wsx-counter" : "")}
      ${pan(PIVOT.x + ARM, stack(others, "other"), others, C.coral, settle ? "fl-wsx-counter" : "")}
    </g>
    <circle cx="${PIVOT.x}" cy="${PIVOT.y}" r="13" fill="${C.sun}" stroke="${C.navy}" stroke-width="3"/>
    <path d="M${PIVOT.x} ${PIVOT.y - 13} v-22" stroke="${C.navy}" stroke-width="3"/>
    <path d="M${PIVOT.x - 8} ${PIVOT.y - 30} l8 -12 l8 12 z" fill="${C.brass}" stroke="${C.navy}" stroke-width="2"/>
    ${pill(PIVOT.x - ARM, 96 - 28, claim ? clip(pick(claim.labelEn, claim.labelEs), 28) : pick("Your claim", "Tu postura"), { fill: claim ? C.teal : C.white, ink: claim ? C.white : C.navy, stroke: C.teal })}
    ${pill(PIVOT.x + ARM, 96 - 28, revealed ? pick("Competing evidence", "Evidencia contraria") : pick("After your first draft", "Tras tu primer borrador"), { stroke: C.coral })}
  </g>`;
}
