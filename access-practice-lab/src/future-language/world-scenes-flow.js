// Future Language Lab — world layers where the student's words move something along a path:
//   route    — a traveller walks the directions on a map (glowing trail, numbered step markers, barrier, flag)
//   sequence — a pipeline machine runs the steps in the student's order (chambers, conduits, gears, jam, glow)
//   steps    — a craft hops a stepping-stone beacon track (lit beacons, arc to the next stone, dock)
// Every element is drawn at its FINAL state; the CSS classes added when `animate` is true only replay the change.

import {
  C,
  FONT,
  H,
  SPRITES,
  W,
  anim,
  clip,
  esc,
  f1,
  flagBurst,
  gear,
  pill,
  spriteFor,
} from "./world-scenes-kit.js";

// ── Route ────────────────────────────────────────────────────────────────────────────────────────────────
export function routeLayer(mission, sim, { pick, animate }) {
  const ia = mission.interaction;
  const node = (id) => ia.nodes.find((n) => n.id === id);
  const closed = new Set(ia.closed || []);
  const path = sim?.path?.length ? sim.path : [ia.start];
  const pts = path.map(node).filter(Boolean);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  const len = pts.reduce(
    (sum, p, i) => (i ? sum + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0),
    0,
  );
  const end = pts[pts.length - 1];
  const outcome = sim?.outcome || "idle";
  const stopNode = sim?.stop ? node(sim.stop.to) : null;
  const edges = ia.edges
    .map(([a, b]) => {
      const p = node(a);
      const q = node(b);
      const shut = closed.has(a) || closed.has(b);
      return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${shut ? "#e7c2b4" : "#c3d1d9"}" stroke-width="12" stroke-linecap="round"/>
        <line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${C.white}" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round" opacity="0.8"/>`;
    })
    .join("");
  const nodes = ia.nodes
    .map((n) => {
      const onPath = path.includes(n.id);
      const isGoal = n.id === ia.goal;
      const isStart = n.id === ia.start;
      const shut = closed.has(n.id);
      const fill = shut ? C.coralSoft : onPath ? C.sky : C.white;
      const ring = shut ? C.coral : isGoal ? C.sun : onPath ? C.teal : C.navy;
      const labelY = n.y > 260 ? n.y + 36 : n.y - 28;
      const x = Math.min(W - 70, Math.max(70, n.x));
      const glyph = shut
        ? `<path d="M${n.x - 6} ${n.y - 6} L${n.x + 6} ${n.y + 6} M${n.x + 6} ${n.y - 6} L${n.x - 6} ${n.y + 6}" stroke="${C.coral}" stroke-width="3" stroke-linecap="round"/>`
        : isGoal
          ? `<path d="M${n.x} ${n.y - 7} l2 5 h5 l-4 3 l2 5 l-5 -3 l-5 3 l2 -5 l-4 -3 h5 z" fill="${C.sun}" stroke="${C.navy}" stroke-width="1"/>`
          : isStart
            ? `<circle cx="${n.x}" cy="${n.y}" r="4" fill="${C.navy}"/>`
            : "";
      return `<g><circle cx="${n.x}" cy="${n.y}" r="15" fill="${fill}" stroke="${ring}" stroke-width="3"/>${glyph}
        ${pill(x, labelY, clip(pick(n.labelEn, n.labelEs), 22), { size: 13, stroke: ring })}</g>`;
    })
    .join("");
  // Barriers stand on every closed place (they are part of the map); the one the traveller hit shakes.
  const barriers = [...closed]
    .map((id) => {
      const n = node(id);
      if (!n) return "";
      const hit = sim?.stop?.kind === "closed" && sim.stop.to === id;
      return `<g transform="translate(${n.x} ${n.y + 26})"><g${anim(animate && hit, "fl-wsx-shake", 0.9)}>
        <rect x="-22" y="-7" width="44" height="12" rx="3" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
        <path d="M-16 -7 l8 12 M-2 -7 l8 12 M12 -7 l6 9" stroke="${C.coral}" stroke-width="4"/>
        <path d="M-18 5 v10 M18 5 v10" stroke="${C.navy}" stroke-width="3" stroke-linecap="round"/></g></g>`;
    })
    .join("");
  const trail =
    pts.length > 1
      ? `<path d="${d}" fill="none" stroke="${C.bright}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity="0.22"/>
        <path d="${d}" fill="none" stroke="${C.teal}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${animate ? f1(len) : "1 11"}" style="--len:${f1(len)}" class="${animate ? "fl-ws-draw" : "fl-ws-trail"}"/>
        ${animate ? `<path d="${d}" fill="none" stroke="${C.white}" stroke-width="2" stroke-dasharray="1 11" stroke-linecap="round" opacity="0.9"/>` : ""}`
      : "";
  // Step markers: a numbered dot on each place the directions reached, in order.
  const markers = pts
    .slice(1, -1)
    .map(
      (
        p,
        i,
      ) => `<g${anim(animate, "fl-ws-pop", 0.35 + i * 0.45)}><circle cx="${p.x + 14}" cy="${p.y - 14}" r="10" fill="${C.teal}" stroke="${C.white}" stroke-width="2"/>
      <text x="${p.x + 14}" y="${p.y - 9.5}" text-anchor="middle" ${FONT} font-size="13" font-weight="800" fill="${C.white}">${i + 1}</text></g>`,
    )
    .join("");
  const dur = Math.min(4, 0.9 * path.length).toFixed(1);
  const motion =
    animate && pts.length > 1 ? `<animateMotion dur="${dur}s" fill="freeze" path="${d}"/>` : "";
  const sprite = SPRITES[spriteFor(mission.sceneId)]();
  const traveler = `<g class="fl-ws-traveler" ${motion ? "" : `transform="translate(${end.x} ${end.y - 4})"`}>${motion}<g transform="${motion ? "translate(0 -4)" : ""}">${sprite}</g></g>`;
  const gapMark =
    stopNode && sim?.stop?.kind === "gap"
      ? `<g${anim(animate, "fl-ws-pop", Number(dur))}><circle cx="${f1((end.x + stopNode.x) / 2)}" cy="${f1((end.y + stopNode.y) / 2)}" r="16" fill="${C.coral}" stroke="${C.white}" stroke-width="2"/><text x="${f1((end.x + stopNode.x) / 2)}" y="${f1((end.y + stopNode.y) / 2 + 6)}" text-anchor="middle" ${FONT} font-size="18" font-weight="900" fill="${C.white}">?</text></g>`
      : "";
  const goal = node(ia.goal);
  const flag = outcome === "success" && goal ? flagBurst(goal.x + 30, goal.y + 36, animate) : "";
  return `<g class="fl-wsx-route">${edges}${trail}${barriers}${nodes}${markers}${gapMark}${flag}${traveler}</g>`;
}

/** Up to two lines of at most `max` characters, breaking on spaces; the second line ends with … if cut. */
function wrap(text, max) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [""];
  for (const word of words) {
    const cur = lines[lines.length - 1];
    if (!cur) lines[lines.length - 1] = word;
    else if (`${cur} ${word}`.length <= max) lines[lines.length - 1] = `${cur} ${word}`;
    else if (lines.length < 2) lines.push(word);
    else {
      lines[1] = clip(`${lines[1]} ${word}`, max);
      break;
    }
  }
  return lines.map((l) => clip(l, max));
}

// ── Sequence ─────────────────────────────────────────────────────────────────────────────────────────────
export function sequenceLayer(mission, sim, { pick, animate }) {
  const order = mission.interaction.order;
  const placed = sim?.placed || [];
  const jamAt = typeof sim?.jamAt === "number" ? sim.jamAt : -1;
  const label = (id) => {
    const c = mission.rubric.contentConcepts.find((x) => x.id === id);
    return c ? pick(c.label.en, c.label.es) : "";
  };
  const n = order.length;
  const gap = (W - 80) / n;
  const cx = (i) => 40 + gap * i + gap / 2;
  const reach = placed.length ? (jamAt >= 0 ? jamAt : placed.length) : 0;
  const running = animate && placed.length > 0;
  const success = sim?.outcome === "success";
  const conduits = order
    .slice(1)
    .map((_, i) => {
      const lit = i + 1 < reach;
      const x1 = cx(i) + gap / 2 - 8;
      const x2 = cx(i + 1) - gap / 2 + 8;
      return `<rect x="${f1(x1 - 6)}" y="190" width="${f1(x2 - x1 + 12)}" height="16" rx="8" fill="${lit ? C.sky : "#dfe6eb"}" stroke="${lit ? C.teal : C.mist}" stroke-width="2"/>
        <line x1="${f1(x1)}" y1="198" x2="${f1(x2)}" y2="198" stroke="${lit ? C.bright : C.white}" stroke-width="${lit ? 5 : 3}" stroke-linecap="round"${anim(animate && lit, "fl-wsx-flow", 0.55 * (i + 1))}/>`;
    })
    .join("");
  const chambers = order.map((_, i) => {
    const x = cx(i);
    const id = placed[i];
    const jam = jamAt === i;
    const live = Boolean(id) && (jamAt < 0 || i < jamAt);
    const fill = jam ? C.coralSoft : live ? C.sky : C.white;
    const stroke = jam ? C.coral : live ? C.teal : C.mist;
    const w = gap - 18;
    const lines = id ? wrap(label(id), Math.max(8, Math.floor(w / 8.2))) : ["?"];
    const gearSpin = running && live && !jam ? " fl-amb fl-wsx-gear" : "";
    const gearLock = animate && jam ? " fl-wsx-wobble" : "";
    const steam = jam
      ? `<g${anim(animate, "fl-wsx-steam", 0.55 * i + 0.3)} fill="${C.white}" stroke="${C.mist}" stroke-width="1.5"><circle cx="${f1(x + 14)}" cy="112" r="9"/><circle cx="${f1(x + 26)}" cy="100" r="7"/><circle cx="${f1(x + 6)}" cy="98" r="6"/></g>`
      : "";
    return `<g${anim(animate && Boolean(id), "fl-ws-pop", i * 0.55)}>
      <g transform="translate(${f1(x)} 140)"><g class="fl-wsx-gearwrap${gearSpin}${gearLock}">${gear(17, 8, jam ? C.coral : live ? C.teal : C.mist)}</g></g>
      <rect x="${f1(x - w / 2)}" y="160" width="${f1(w)}" height="104" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="${id ? 3 : 2}" stroke-dasharray="${id ? "0" : "6 5"}"/>
      <circle cx="${f1(x - w / 2 + 16)}" cy="176" r="12" fill="${jam ? C.coral : live ? C.teal : C.mist}"/>
      <text x="${f1(x - w / 2 + 16)}" y="181" text-anchor="middle" ${FONT} font-size="13" font-weight="800" fill="${C.white}">${i + 1}</text>
      ${lines.map((t, li) => `<text class="fl-ws-lbl" x="${f1(x)}" y="${(id ? 214 : 222) + li * 18}" text-anchor="middle" ${FONT} font-size="${id ? 14 : 20}" font-weight="700" fill="${C.navy}">${esc(t)}</text>`).join("")}
      ${jam ? `<text x="${f1(x)}" y="284" text-anchor="middle" ${FONT} font-size="14" font-weight="800" fill="${C.coral}">✕ ${esc(pick("Jammed", "Trabado"))}</text>` : ""}
      ${steam}
    </g>`;
  });
  const glow = success
    ? `<rect x="26" y="120" width="${W - 52}" height="160" rx="24" fill="none" stroke="${C.bright}" stroke-width="5" opacity="0.55"${anim(animate, "fl-wsx-glow", 0.55 * n)}/>`
    : "";
  const pathD = `M${f1(cx(0))} 316 H${f1(cx(Math.max(0, reach - 1)))}`;
  const packet =
    reach > 0
      ? `<g class="fl-ws-packet" ${animate ? "" : `transform="translate(${f1(cx(reach - 1))} 316)"`}>${animate ? `<animateMotion dur="${(0.55 * reach).toFixed(2)}s" fill="freeze" path="${pathD}"/>` : ""}<rect x="-15" y="-11" width="30" height="22" rx="6" fill="${C.sun}" stroke="${C.navy}" stroke-width="2"/><path d="M-8 0 h16 M3 -5 l5 5 l-5 5" stroke="${C.navy}" stroke-width="2" fill="none"/></g>`
      : "";
  const belt = `<rect x="34" y="304" width="${W - 68}" height="24" rx="12" fill="#cfd8de" stroke="${C.navy}" stroke-width="2"/>
    <line x1="48" y1="316" x2="${W - 48}" y2="316" stroke="${C.white}" stroke-width="3" stroke-dasharray="4 10"/>`;
  return `<g class="fl-wsx-seq">${glow}${belt}${conduits}${chambers.join("")}${packet}</g>`;
}

// ── Steps ────────────────────────────────────────────────────────────────────────────────────────────────
export function stepsLayer(mission, sim, { pick, animate }) {
  const order = mission.interaction.order;
  const done = sim?.done || [];
  const streak = sim?.streak || 0;
  const n = order.length;
  // Stones climb a gentle arc from the launch pad (index 0) to the dock (index n + 1).
  const stone = (k) => {
    const t = k / (n + 1);
    return { x: 70 + t * 520, y: 270 - Math.sin(t * Math.PI) * 90 - t * 40 };
  };
  const pad = stone(0);
  const dockAt = stone(n + 1);
  const track = Array.from({ length: n + 2 }, (_, k) => stone(k));
  const trackD = track.map((p, k) => `${k ? "L" : "M"}${f1(p.x)} ${f1(p.y)}`).join(" ");
  const beacons = order
    .map((id, i) => {
      const p = stone(i + 1);
      const ok = done.includes(id);
      const inOrder = i < streak;
      const c = mission.rubric.contentConcepts.find((x) => x.id === id);
      const text =
        ok && c ? clip(pick(c.label.en, c.label.es), 22) : `${pick("Step", "Paso")} ${i + 1}`;
      const ly = i % 2 ? p.y + 46 : p.y - 46;
      return `<g${anim(animate && ok, "fl-ws-pop", i * 0.5)}>
        <ellipse cx="${f1(p.x)}" cy="${f1(p.y + 8)}" rx="30" ry="10" fill="#2c5a7a" stroke="#8ad4e6" stroke-width="2"/>
        ${inOrder ? `<circle cx="${f1(p.x)}" cy="${f1(p.y - 10)}" r="22" fill="${C.sun}" opacity="0.25"/>` : ""}
        <rect x="${f1(p.x - 5)}" y="${f1(p.y - 18)}" width="10" height="24" rx="3" fill="${C.steel}"/>
        <circle cx="${f1(p.x)}" cy="${f1(p.y - 20)}" r="9" fill="${inOrder ? C.sun : ok ? C.sunSoft : "#1b4364"}" stroke="#ffffff" stroke-width="2"/>
        <text x="${f1(p.x)}" y="${f1(p.y + 13)}" text-anchor="middle" ${FONT} font-size="13" font-weight="800" fill="#ffffff">${ok ? "✓" : i + 1}</text>
        ${pill(p.x, ly, text, { size: 13, fill: ok ? C.cream : "#1b4364", ink: ok ? C.navy : C.sky, stroke: "#8ad4e6" })}</g>`;
    })
    .join("");
  // The arc to the next stone shows where the next precise word takes the craft.
  const from = stone(streak);
  const to = stone(Math.min(n + 1, streak + 1));
  const arc =
    streak < n
      ? `<path d="M${f1(from.x)} ${f1(from.y - 24)} Q${f1((from.x + to.x) / 2)} ${f1(Math.min(from.y, to.y) - 70)} ${f1(to.x)} ${f1(to.y - 24)}" fill="none" stroke="${C.sun}" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round" opacity="0.9"/>`
      : "";
  const craftAt = stone(streak === n ? n + 1 : streak);
  const hops = Array.from({ length: (streak === n ? n + 1 : streak) + 1 }, (_, k) => stone(k));
  const hopD = hops.map((p, k) => `${k ? "L" : "M"}${f1(p.x)} ${f1(p.y - 34)}`).join(" ");
  const motion =
    animate && hops.length > 1
      ? `<animateMotion dur="${(0.6 * hops.length).toFixed(1)}s" fill="freeze" path="${hopD}"/>`
      : "";
  const craft = `<g ${motion ? "" : `transform="translate(${f1(craftAt.x)} ${f1(craftAt.y - 34)})"`}>${motion}${SPRITES.shuttle()}</g>`;
  const docked = streak === n;
  return `<g class="fl-wsx-steps">
    <path d="${trackD}" fill="none" stroke="#2c5a7a" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>
    <rect x="${f1(pad.x - 36)}" y="${f1(pad.y)}" width="72" height="14" rx="7" fill="${C.steel}" stroke="#8ad4e6" stroke-width="2"/>
    <g transform="translate(${f1(dockAt.x - 10)} ${f1(dockAt.y - 70)})"><rect x="0" y="0" width="80" height="110" rx="14" fill="${C.sky}" stroke="#ffffff" stroke-width="3"/>
      <circle cx="0" cy="55" r="18" fill="${docked ? C.teal : C.steel}" stroke="#ffffff" stroke-width="3"/>
      ${docked ? `<circle cx="0" cy="55" r="28" fill="none" stroke="${C.sun}" stroke-width="3"${anim(animate, "fl-wsx-glow", 0.6 * (n + 1))}/>` : ""}</g>
    ${beacons}${arc}${craft}</g>`;
}

export const FLOW_SIZE = { W, H };
