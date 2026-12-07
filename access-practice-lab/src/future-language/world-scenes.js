// Future Language Lab — reactive SVG worlds for the world-simulation missions.
// A backdrop keyed by mission.sceneId, plus one layer per interaction type drawn from the world-sim.js result.
// Motion only happens on the render right after the student submits (`animate`), and never under reduced motion:
// every animated element is drawn at its FINAL position first, so a still frame carries the full meaning.
// Before the student writes, nothing here shows a route, an order, a cause, or which evidence supports what.

import { raw } from "../util.js";

const W = 680;
const H = 360;
const FONT = 'font-family="Inter, system-ui, sans-serif"';
const C = {
  navy: "#15324a",
  teal: "#0d7a74",
  sun: "#f0b443",
  coral: "#c85a38",
  green: "#2a7f56",
  cream: "#faf6ee",
  mist: "#9fb1bc",
};

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch],
  );
const clip = (s, n) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s));

function pill(
  x,
  y,
  text,
  { fill = "#ffffff", ink = C.navy, stroke = C.navy, size = 12, anchor = "middle" } = {},
) {
  const w = Math.max(40, String(text).length * size * 0.56 + 22);
  const x0 = anchor === "middle" ? x - w / 2 : x;
  return `<rect x="${x0.toFixed(1)}" y="${y - 14}" width="${w.toFixed(1)}" height="26" rx="13" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
    <text x="${(x0 + w / 2).toFixed(1)}" y="${y + 4}" text-anchor="middle" ${FONT} font-size="${size}" font-weight="800" fill="${ink}">${esc(text)}</text>`;
}

// ── Backdrops (one per scene) ────────────────────────────────────────────────────────────────────────────
const BACKDROPS = {
  "transit-hub": () => `<rect width="${W}" height="${H}" rx="18" fill="#e3eef2"/>
    <rect y="40" width="${W}" height="18" fill="#c9dbe3"/><rect y="330" width="${W}" height="30" fill="#d5dfe3"/>
    <g fill="#ffffff" opacity="0.7"><rect x="30" y="64" width="90" height="38" rx="6"/><rect x="560" y="64" width="90" height="38" rx="6"/></g>`,
  "robot-lab": () => `<rect width="${W}" height="${H}" rx="18" fill="#e9eef3"/>
    <rect y="270" width="${W}" height="90" fill="#cdd6de"/>
    <g stroke="#b7c3cd" stroke-width="2"><line x1="0" y1="270" x2="${W}" y2="270"/><line x1="60" y1="270" x2="40" y2="360"/><line x1="620" y1="270" x2="640" y2="360"/></g>
    <rect x="40" y="200" width="250" height="18" rx="9" fill="#8a99a6"/>`,
  "eco-station": () => `<rect width="${W}" height="${H}" rx="18" fill="#dcefe8"/>
    <path d="M0 150 Q170 130 340 150 T680 145 L680 360 L0 360 Z" fill="#b9dcb7"/>
    <g transform="translate(40 92)"><rect x="0" y="30" width="96" height="62" rx="6" fill="${C.cream}" stroke="${C.navy}" stroke-width="2.5"/>
      <polygon points="-8,32 48,0 104,32" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="14" y="46" width="26" height="20" rx="3" fill="#b7e4dc" stroke="${C.navy}" stroke-width="2"/>
      <line x1="80" y1="0" x2="80" y2="-26" stroke="${C.navy}" stroke-width="2.5"/><circle cx="80" cy="-28" r="5" fill="${C.sun}" stroke="${C.navy}" stroke-width="2"/></g>
    <g stroke="${C.green}" stroke-width="3" stroke-linecap="round"><path d="M130 250 v-34 M140 252 v-26 M150 250 v-38"/><path d="M590 300 v-30 M600 302 v-22"/></g>`,
  market: () => `<rect width="${W}" height="${H}" rx="18" fill="#f6ecdc"/>
    <g>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${i * 100} 18 h100 v26 q-25 14 -50 0 q-25 14 -50 0 Z" fill="${i % 2 ? C.coral : C.sun}" opacity="0.8"/>`).join("")}</g>
    <rect y="318" width="${W}" height="42" fill="#e5d3b6"/>`,
  "comms-center": () => `<rect width="${W}" height="${H}" rx="18" fill="#dfe9f1"/>
    <path d="M60 330 Q340 250 620 330" fill="none" stroke="#b8cad8" stroke-width="2" stroke-dasharray="6 6"/>
    <circle cx="340" cy="60" r="16" fill="#ffffff" stroke="${C.navy}" stroke-width="2"/><rect x="316" y="54" width="48" height="12" rx="3" fill="${C.teal}" opacity="0.7"/>`,
  "space-station": () => `<rect width="${W}" height="${H}" rx="18" fill="#0e2236"/>
    <g fill="#ffffff" opacity="0.7">${[60, 150, 240, 330, 420, 510, 600].map((x, i) => `<circle cx="${x}" cy="${30 + ((i * 47) % 90)}" r="${1.2 + (i % 2)}"/>`).join("")}</g>
    <circle cx="90" cy="330" r="120" fill="#1f6f8b" opacity="0.55"/>`,
  "green-city": () => `<rect width="${W}" height="${H}" rx="18" fill="#e6f0ea"/>
    <g fill="#c7d3cc">${[20, 120, 470, 560].map((x, i) => `<rect x="${x}" y="${70 + (i % 2) * 30}" width="90" height="${200 - (i % 2) * 30}" rx="6"/>`).join("")}</g>
    <rect y="290" width="${W}" height="70" fill="#b9c4be"/>`,
  "digital-museum": () => `<rect width="${W}" height="${H}" rx="18" fill="#f1ede6"/>
    <rect x="40" y="40" width="600" height="20" rx="6" fill="#e0d6c6"/><rect y="300" width="${W}" height="60" fill="#e4dacb"/>
    <g fill="none" stroke="#d4c6ae" stroke-width="2"><rect x="60" y="80" width="80" height="100" rx="4"/><rect x="540" y="80" width="80" height="100" rx="4"/></g>`,
  "emergency-center": () => `<rect width="${W}" height="${H}" rx="18" fill="#eef0f3"/>
    <rect x="30" y="30" width="620" height="44" rx="10" fill="${C.navy}"/>
    <text x="340" y="58" text-anchor="middle" ${FONT} font-size="14" font-weight="800" fill="#ffffff" letter-spacing="2">ALERT CENTER</text>
    <rect y="300" width="${W}" height="60" fill="#d8dde3"/>`,
};

// ── Route: the traveler walks the path the directions describe ───────────────────────────────────────────
function routeLayer(ia, sim, { pick, animate }) {
  const node = (id) => ia.nodes.find((n) => n.id === id);
  const closed = new Set(ia.closed || []);
  const path = sim?.path || [ia.start];
  const pts = path.map((id) => node(id));
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  const len = pts.reduce(
    (sum, p, i) => (i ? sum + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0),
    0,
  );
  const end = pts[pts.length - 1];
  const stopNode = sim?.stop ? node(sim.stop.to) : null;
  const edges = ia.edges
    .map(([a, b]) => {
      const p = node(a);
      const q = node(b);
      return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${closed.has(a) || closed.has(b) ? "#e3b3a3" : "#b7c6cf"}" stroke-width="8" stroke-linecap="round"/>`;
    })
    .join("");
  const nodes = ia.nodes
    .map((n) => {
      const onPath = path.includes(n.id);
      const isGoal = n.id === ia.goal;
      const fill = closed.has(n.id) ? "#fbe3da" : onPath ? C.teal : "#ffffff";
      const ring = closed.has(n.id) ? C.coral : isGoal ? C.sun : C.navy;
      const labelY = n.y > 260 ? n.y + 32 : n.y - 24;
      const x = Math.min(W - 60, Math.max(60, n.x));
      return `<g><circle cx="${n.x}" cy="${n.y}" r="13" fill="${fill}" stroke="${ring}" stroke-width="3"/>
        ${closed.has(n.id) ? `<path d="M${n.x - 6} ${n.y - 6} L${n.x + 6} ${n.y + 6} M${n.x + 6} ${n.y - 6} L${n.x - 6} ${n.y + 6}" stroke="${C.coral}" stroke-width="3"/>` : ""}
        ${pill(x, labelY, clip(pick(n.labelEn, n.labelEs), 24), { size: 11, stroke: ring })}</g>`;
    })
    .join("");
  const route =
    path.length > 1
      ? `<path d="${d}" fill="none" stroke="${C.teal}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" class="${animate ? "fl-ws-draw" : ""}" style="--len:${len.toFixed(0)}" stroke-dasharray="${animate ? len.toFixed(0) : "none"}"/>`
      : "";
  const motion =
    animate && path.length > 1
      ? `<animateMotion dur="${Math.min(4, 0.9 * path.length).toFixed(1)}s" fill="freeze" path="${d}"/>`
      : "";
  const traveler = `<g class="fl-ws-traveler" ${motion ? "" : `transform="translate(${end.x} ${end.y})"`}>
      ${motion}<circle r="11" fill="${C.sun}" stroke="${C.navy}" stroke-width="2.5"/><circle cx="-3.5" cy="-2" r="1.8" fill="${C.navy}"/><circle cx="3.5" cy="-2" r="1.8" fill="${C.navy}"/></g>`;
  const stopMark = stopNode
    ? `<g class="fl-ws-pop"><circle cx="${(end.x + stopNode.x) / 2}" cy="${(end.y + stopNode.y) / 2}" r="15" fill="${C.coral}"/><text x="${(end.x + stopNode.x) / 2}" y="${(end.y + stopNode.y) / 2 + 6}" text-anchor="middle" ${FONT} font-size="17" font-weight="900" fill="#ffffff">?</text></g>`
    : "";
  return `${edges}${route}${nodes}${stopMark}${traveler}`;
}

// ── Sequence: the process plays in the student's order ───────────────────────────────────────────────────
function sequenceLayer(mission, sim, { pick, animate }) {
  const order = mission.interaction.order;
  const placed = sim?.placed || [];
  const label = (id) => {
    const c = mission.rubric.contentConcepts.find((x) => x.id === id);
    return pick(c.label.en, c.label.es);
  };
  const n = order.length;
  const gap = (W - 80) / n;
  const slots = order.map((_, i) => {
    const x = 40 + gap * i + gap / 2;
    const id = placed[i];
    const jam = sim?.jamAt === i;
    const live = id && (sim.jamAt < 0 || i < sim.jamAt);
    const fill = jam ? "#fbe3da" : live ? "#e3f2ee" : "#ffffff";
    const stroke = jam ? C.coral : live ? C.teal : C.mist;
    const words = id ? clip(label(id), 26).split(" ") : ["?"];
    const mid = Math.ceil(words.length / 2);
    const lines = id ? [words.slice(0, mid).join(" "), words.slice(mid).join(" ")] : ["?"];
    return `<g class="${animate && id ? "fl-ws-pop" : ""}" style="animation-delay:${(i * 0.55).toFixed(2)}s">
      <rect x="${(x - gap / 2 + 6).toFixed(1)}" y="150" width="${(gap - 12).toFixed(1)}" height="96" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="${id ? 3 : 2}" stroke-dasharray="${id ? "0" : "6 5"}"/>
      <circle cx="${x.toFixed(1)}" cy="150" r="14" fill="${jam ? C.coral : live ? C.teal : C.mist}"/>
      <text x="${x.toFixed(1)}" y="155" text-anchor="middle" ${FONT} font-size="13" font-weight="900" fill="#ffffff">${i + 1}</text>
      ${lines.map((t, li) => `<text x="${x.toFixed(1)}" y="${(id ? 192 : 206) + li * 17}" text-anchor="middle" ${FONT} font-size="${id ? 12 : 22}" font-weight="800" fill="${C.navy}">${esc(t)}</text>`).join("")}
      ${jam ? `<text x="${x.toFixed(1)}" y="270" text-anchor="middle" ${FONT} font-size="12" font-weight="900" fill="${C.coral}">✕ ${esc(pick("Jammed", "Trabado"))}</text>` : ""}
    </g>`;
  });
  const reach = sim?.placed ? (sim.jamAt >= 0 ? sim.jamAt : placed.length) : 0;
  const pathD = `M${40 + gap / 2} 118 H${(40 + gap * Math.max(0, reach - 1) + gap / 2).toFixed(1)}`;
  const packet =
    reach > 0
      ? `<g class="fl-ws-packet" ${animate ? "" : `transform="translate(${(40 + gap * (reach - 1) + gap / 2).toFixed(1)} 118)"`}>${animate ? `<animateMotion dur="${(0.55 * reach).toFixed(2)}s" fill="freeze" path="${pathD}"/>` : ""}<rect x="-14" y="-10" width="28" height="20" rx="5" fill="${C.sun}" stroke="${C.navy}" stroke-width="2"/></g>`
      : "";
  return `<line x1="${40 + gap / 2}" y1="118" x2="${(W - 40 - gap / 2).toFixed(1)}" y2="118" stroke="#b8cad8" stroke-width="4" stroke-dasharray="4 6"/>${slots.join("")}${packet}`;
}

// ── Choice: the world tries the option the student chose ─────────────────────────────────────────────────
function robotSubject(state) {
  const ok = state === "success";
  const bad = state === "blocked";
  const eye = ok ? C.teal : bad ? C.coral : "#5b7285";
  return `<g transform="translate(420 90)">
    <rect x="0" y="60" width="120" height="120" rx="18" fill="#ffffff" stroke="${C.navy}" stroke-width="3"/>
    <rect x="18" y="0" width="84" height="58" rx="14" fill="#ffffff" stroke="${C.navy}" stroke-width="3"/>
    <circle cx="44" cy="28" r="8" fill="${eye}"/><circle cx="76" cy="28" r="8" fill="${eye}"/>
    <g class="${bad ? "fl-ws-shake" : ""}"><path d="M0 100 L-70 ${ok ? 70 : 120}" stroke="${C.navy}" stroke-width="10" stroke-linecap="round"/>
      <path d="M-70 ${ok ? 60 : 110} l-16 -8 M-70 ${ok ? 80 : 130} l-16 8" stroke="${C.navy}" stroke-width="6" stroke-linecap="round"/>
      ${ok ? `<rect x="-104" y="56" width="22" height="30" rx="5" fill="${C.sun}" stroke="${C.navy}" stroke-width="2" class="fl-ws-pop"/>` : ""}</g>
    ${bad ? `<rect x="-120" y="164" width="30" height="22" rx="5" transform="rotate(80 -105 175)" fill="${C.sun}" stroke="${C.navy}" stroke-width="2"/><text x="-60" y="160" ${FONT} font-size="26" font-weight="900" fill="${C.coral}">!</text>` : ""}
    ${ok ? `<g class="fl-ws-spin" style="transform-origin:60px 120px"><circle cx="60" cy="120" r="20" fill="none" stroke="${C.teal}" stroke-width="4" stroke-dasharray="10 6"/></g>` : `<circle cx="60" cy="120" r="20" fill="none" stroke="${bad ? C.coral : C.mist}" stroke-width="4" stroke-dasharray="10 6"/>`}
  </g>`;
}

// pollutant "trash": litter through a street drain (fix = net). "runoff": fertilizer runoff and algae (fix = buffer plants).
function ecoSubject(state, pollutant = "trash") {
  const ok = state === "success";
  const bad = state === "blocked";
  const water = ok ? "#5fb4c8" : bad ? "#7d8a6a" : "#8aa69a";
  const runoff = pollutant === "runoff";
  const harm = ok
    ? ""
    : runoff
      ? `<g fill="none" stroke="#8b6a3e" stroke-width="5" stroke-linecap="round" opacity="0.75"><path d="M600 170 Q560 210 520 232"/><path d="M640 190 Q600 230 570 246"/></g>
         <g fill="#6f9a3c" opacity="0.8"><ellipse cx="240" cy="250" rx="26" ry="8"/><ellipse cx="420" cy="276" rx="30" ry="9"/><ellipse cx="330" cy="236" rx="20" ry="6"/></g>`
      : `<g fill="#d9d2c3" stroke="${C.navy}" stroke-width="1.5"><rect x="210" y="246" width="16" height="10" rx="2"/><rect x="380" y="262" width="14" height="9" rx="2"/><circle cx="300" cy="280" r="6"/><rect x="460" y="250" width="18" height="8" rx="2"/></g>`;
  const life = ok
    ? `<g class="fl-ws-pop" fill="${C.green}" stroke="${C.navy}" stroke-width="1.5"><ellipse cx="250" cy="236" rx="14" ry="9"/><ellipse cx="420" cy="232" rx="14" ry="9"/><ellipse cx="350" cy="292" rx="12" ry="8"/></g>`
    : `<ellipse cx="300" cy="236" rx="12" ry="8" fill="${C.green}" opacity="0.6"/>`;
  const fix = !ok
    ? ""
    : runoff
      ? `<g class="fl-ws-pop" fill="${C.green}" stroke="${C.navy}" stroke-width="1.5">${[0, 1, 2, 3, 4].map((k) => `<circle cx="${540 + k * 22}" cy="${196 + k * 10}" r="11"/>`).join("")}</g>${pill(590, 172, "BUFFER", { size: 11, fill: C.teal, ink: "#ffffff", stroke: C.teal })}`
      : `<g class="fl-ws-pop"><rect x="560" y="214" width="56" height="44" rx="6" fill="none" stroke="${C.navy}" stroke-width="3" stroke-dasharray="4 3"/>${pill(588, 200, "NET", { size: 11, fill: C.teal, ink: "#ffffff", stroke: C.teal })}</g>`;
  return `<ellipse cx="370" cy="262" rx="240" ry="62" fill="${water}" stroke="${C.navy}" stroke-width="2.5" class="fl-ws-fade"/>
    ${runoff ? "" : `<rect x="600" y="226" width="40" height="22" rx="4" fill="#8a99a6"/>`}${harm}${life}${fix}`;
}

function choiceLayer(mission, sim, { animate }) {
  const state =
    sim?.outcome === "success" ? "success" : sim?.outcome === "blocked" ? "blocked" : "idle";
  const subject = mission.sceneId === "robot-lab" ? robotSubject(state) : ecoSubject(state, mission.interaction.pollutant);
  return `<g class="${animate ? "fl-ws-fade" : ""}">${subject}</g>`;
}

// ── Steps: each precise term moves the craft one step closer ─────────────────────────────────────────────
function stepsLayer(mission, sim, { pick, animate }) {
  const order = mission.interaction.order;
  const done = sim?.done || [];
  const streak = sim?.streak || 0;
  const x0 = 110;
  const x1 = 520;
  const at = (k) => x0 + ((x1 - x0) * k) / order.length;
  const marks = order
    .map((id, i) => {
      const ok = done.includes(id);
      const c = mission.rubric.contentConcepts.find((x) => x.id === id);
      const x = at(i + 1);
      return `<g class="${animate && ok ? "fl-ws-pop" : ""}" style="animation-delay:${(i * 0.5).toFixed(1)}s"><circle cx="${x}" cy="250" r="15" fill="${ok ? C.teal : "#1b4364"}" stroke="#8ad4e6" stroke-width="2"/>
        <text x="${x}" y="255" text-anchor="middle" ${FONT} font-size="13" font-weight="900" fill="#ffffff">${ok ? "✓" : i + 1}</text>
        ${pill(x, i % 2 ? 300 : 210, ok ? clip(pick(c.label.en, c.label.es), 22) : `${pick("Step", "Paso")} ${i + 1}`, { size: 10.5, fill: ok ? C.cream : "#1b4364", ink: ok ? C.navy : "#e3f2ee", stroke: "#8ad4e6" })}</g>`;
    })
    .join("");
  const craftX = at(streak);
  const motion =
    animate && streak > 0
      ? `<animateMotion dur="${(0.6 * streak + 0.4).toFixed(1)}s" fill="freeze" path="M${x0} 150 H${craftX}"/>`
      : "";
  const craft = `<g ${motion ? "" : `transform="translate(${craftX} 150)"`}>${motion}<rect x="-26" y="-16" width="52" height="32" rx="10" fill="#e9eef2" stroke="#ffffff" stroke-width="2.5"/><rect x="-46" y="-8" width="20" height="16" fill="${C.teal}" stroke="#ffffff" stroke-width="1.5"/><circle cx="12" cy="0" r="6" fill="#89d2dc"/></g>`;
  const docked = streak === order.length;
  return `<line x1="${x0}" y1="150" x2="${x1 + 40}" y2="150" stroke="#8ad4e6" stroke-width="2" stroke-dasharray="6 6"/>
    <g transform="translate(570 90)"><rect x="0" y="0" width="90" height="120" rx="14" fill="#e3f2ee" stroke="#ffffff" stroke-width="3"/><circle cx="0" cy="60" r="18" fill="${docked ? C.teal : "#566b7c"}" stroke="#ffffff" stroke-width="3"/></g>
    <line x1="${x0}" y1="250" x2="${x1}" y2="250" stroke="#2c5a7a" stroke-width="4"/>${marks}${craft}`;
}

// ── Evidence: cited evidence lands on the balance; competing evidence appears after the first draft ──────
function evidenceLayer(mission, sim, { pick, animate, revealed }) {
  const ia = mission.interaction;
  const card = (e, x, y, tone) =>
    `<g class="${animate ? "fl-ws-pop" : ""}"><rect x="${x - 62}" y="${y}" width="124" height="30" rx="8" fill="${tone.fill}" stroke="${tone.stroke}" stroke-width="2"/>
      <text x="${x}" y="${y + 19}" text-anchor="middle" ${FONT} font-size="10.5" font-weight="800" fill="${C.navy}">${esc(clip(pick(e.labelEn, e.labelEs), 20))}</text></g>`;
  const ev = (id) => ia.evidence.find((e) => e.id === id);
  const angle = (revealed ? sim?.tilt || 0 : 0) * -12;
  const mine = revealed ? (sim?.support || []).map(ev) : [];
  const others = revealed ? (sim?.competing || []).map(ev) : [];
  const claim = ia.claims.find((c) => c.id === sim?.claim);
  const left = mine
    .map((e, i) => card(e, 190, 196 - i * 34, { fill: "#e3f2ee", stroke: C.teal }))
    .join("");
  const right = others
    .map((e, i) => {
      const answered = (sim?.answered || []).includes(e.id);
      return card(
        e,
        490,
        196 - i * 34,
        answered ? { fill: "#eef1f3", stroke: C.mist } : { fill: "#fbe3da", stroke: C.coral },
      );
    })
    .join("");
  return `<g transform="rotate(${angle.toFixed(1)} 340 240)" class="${animate ? "fl-ws-tilt" : ""}" style="--tilt:${angle.toFixed(1)}deg">
      <rect x="120" y="234" width="440" height="12" rx="6" fill="${C.navy}"/>
      <path d="M150 246 L130 290 H250 L230 246" fill="none" stroke="${C.navy}" stroke-width="2"/><rect x="120" y="288" width="140" height="10" rx="5" fill="${C.teal}"/>
      <path d="M450 246 L430 290 H550 L530 246" fill="none" stroke="${C.navy}" stroke-width="2"/><rect x="420" y="288" width="140" height="10" rx="5" fill="${C.coral}"/>
      <g transform="translate(0 0)">${left}${right}</g>
    </g>
    <path d="M340 246 L310 320 H370 Z" fill="#5b7285"/>
    ${pill(190, 96, claim ? clip(pick(claim.labelEn, claim.labelEs), 30) : pick("Your claim", "Tu postura"), { fill: claim ? C.teal : "#ffffff", ink: claim ? "#ffffff" : C.navy, stroke: C.teal })}
    ${pill(490, 96, revealed ? pick("Competing evidence", "Evidencia contraria") : pick("Appears after your first draft", "Aparece tras tu primer borrador"), { stroke: C.coral })}`;
}

const STATUS_FILL = { success: C.teal, blocked: C.coral, partial: C.sun, idle: C.navy };

/**
 * The full world for a mission with an `interaction`.
 * @param {object} mission
 * @param {object|null} sim     simulateWorld() result from the last submitted draft (null before the first try)
 * @param {{pick:(en:string,es:string)=>string, animate?:boolean, statusText?:string}} opts
 */
export function renderSimWorldSVG(mission, sim, { pick, animate = false, statusText = "" }) {
  const ia = mission.interaction;
  const revealed = Boolean(sim);
  const backdrop = (BACKDROPS[mission.sceneId] || BACKDROPS["comms-center"])();
  let layer = "";
  if (ia.type === "route") layer = routeLayer(ia, sim, { pick, animate });
  else if (ia.type === "sequence") layer = sequenceLayer(mission, sim, { pick, animate });
  else if (ia.type === "choice") layer = choiceLayer(mission, sim, { animate });
  else if (ia.type === "steps") layer = stepsLayer(mission, sim, { pick, animate });
  else if (ia.type === "evidence") layer = evidenceLayer(mission, sim, { pick, animate, revealed });
  const outcome = sim?.outcome || "idle";
  const title = pick(mission.title.en, mission.title.es);
  return raw(`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="fl-stage-svg fl-ws-svg" role="img" aria-label="${esc(`${title}. ${statusText}`)}" data-outcome="${outcome}">
    ${backdrop}${layer}
    ${statusText ? pill(18, 30, clip(statusText, 52), { anchor: "start", fill: STATUS_FILL[outcome] || C.navy, ink: outcome === "partial" ? C.navy : "#ffffff", stroke: STATUS_FILL[outcome] || C.navy, size: 12 }) : ""}
  </svg>`);
}
