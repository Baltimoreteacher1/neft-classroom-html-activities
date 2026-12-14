// Domain Lab drawings: listening context scenes, reading graphics, the domain dioramas and the card glyphs, as SVG
// strings built from task data. Every drawing is parameterized by the task (props, stages, events), never by one
// example. Scenes and graphics are role="img" with a short name; the view always prints the same information as
// HTML text next to them. Dioramas and glyphs are decoration (aria-hidden) beside real headings and text.
// Motion is CSS only (dl-wave, dl-talk, dl-bob, dl-pop, dl-reveal, dl-flow, dl-ripple, dl-float...) and
// domain-lab.css holds a complete still pose under reduced motion. Palette: navy, teal, off-white, amber, coral.

const C = {
  ink: "#24323F",
  navy: "#17324D",
  navy2: "#2F5D8A",
  teal: "#1FA6A2",
  tealDeep: "#0b6e6a",
  amber: "#F2C15B",
  amberDeep: "#b8821c",
  coral: "#C8553D",
  coralDeep: "#9a4a26",
  paper: "#F7F4EC",
  wall: "#efe6d3",
  floor: "#d9b98f",
  floorDeep: "#c19a6b",
  board: "#24493f",
  wood: "#a8744a",
  sky: "#cfe8ee",
  line: "#7c8799",
  white: "#ffffff",
  ok: "#166534",
  skin: "#e9b48a",
  skin2: "#b97a52",
  hair: "#2a1d17",
};
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );

/** Split a label into at most `max` lines of about `width` characters (SVG text does not wrap). */
export function wrapLabel(text, width = 14, max = 3) {
  const words = String(text || "")
    .split(/\s+/)
    .filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur ? `${cur} ${w}` : w).length > width && cur) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    kept[max - 1] = `${kept[max - 1].replace(/\s*\S*$/, "")}…`;
    return kept;
  }
  return lines;
}
const textLines = (x, y, lines, { size = 13, fill = C.ink, weight = 600, gap = 1.25 } = {}) =>
  lines
    .map(
      (l, i) =>
        `<text x="${x}" y="${(y + i * size * gap).toFixed(1)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="middle" font-family="Inter, Arial, sans-serif">${esc(l)}</text>`,
    )
    .join("");

// ── listening scenes ─────────────────────────────────────────────────────────
/** A person with a face; `mouth` animates while the message plays (class dl-mouth), `smile` after the outcome. */
function person(x, y, s, shirt, { skin = C.skin, smile = false, talk = true } = {}) {
  const mouth = smile
    ? `<path d="M-5 13 Q0 18 5 13" fill="none" stroke="${C.hair}" stroke-width="1.8" stroke-linecap="round"/>`
    : `<ellipse class="${talk ? "dl-mouth" : ""}" cx="0" cy="14" rx="3.4" ry="1.8" fill="#7a2e22"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="62" rx="24" ry="5" fill="${C.navy}" opacity="0.12"/><path d="M-23 62 C-21 32 -11 26 0 26 C11 26 21 32 23 62 Z" fill="${shirt}"/><path d="M-6 27 L0 35 L6 27" fill="none" stroke="${C.paper}" stroke-width="2" opacity="0.8"/><circle cx="0" cy="8" r="15" fill="${skin}"/><path d="M-15.5 5 C-15 -11 15 -11 15.5 5 C10 -1 -9 -2 -15.5 5 Z" fill="${C.hair}"/><circle cx="-5" cy="8" r="1.8" fill="${C.hair}"/><circle cx="5" cy="8" r="1.8" fill="${C.hair}"/>${mouth}</g>`;
}

/** Sound rings around a source point. Always drawn; CSS shows them only while the message plays. */
const rings = (cx, cy, dir = 1) =>
  `<g class="dl-wave dl-talk" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linecap="round">${[
    14, 26, 38,
  ]
    .map(
      (r, i) =>
        `<path style="--i:${i}" d="M${cx + dir * r * 0.5} ${cy - r} A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${cx + dir * r * 0.5} ${cy + r}"/>`,
    )
    .join("")}</g>`;

function backdrop(setting, w, h) {
  const defs = `<defs><linearGradient id="dlsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.paper}"/><stop offset="1" stop-color="${C.wall}"/></linearGradient><linearGradient id="dlsFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.floorDeep}"/><stop offset="1" stop-color="${C.floor}"/></linearGradient><linearGradient id="dlsBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.amber}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.amber}" stop-opacity="0"/></linearGradient></defs>`;
  const fy = h * 0.6;
  const vx = w / 2;
  const floorLines = [-1.6, -0.9, -0.3, 0.3, 0.9, 1.6]
    .map(
      (k) =>
        `<line x1="${vx + k * 60}" y1="${fy}" x2="${vx + k * 260}" y2="${h}" stroke="${C.wood}" stroke-opacity="0.25"/>`,
    )
    .join("");
  const room = `${defs}<rect width="${w}" height="${h}" fill="url(#dlsWall)"/><rect y="${fy}" width="${w}" height="${h - fy}" fill="url(#dlsFloor)"/>${floorLines}<rect y="${fy - 6}" width="${w}" height="6" fill="${C.wood}" opacity="0.55"/>`;
  const windowArt = (x, y, ww, wh) =>
    `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" rx="4" fill="${C.sky}" stroke="${C.white}" stroke-width="5"/><line x1="${x + ww / 2}" y1="${y}" x2="${x + ww / 2}" y2="${y + wh}" stroke="${C.white}" stroke-width="3"/><circle class="dl-idle-cloud" cx="${x + 22}" cy="${y + 20}" r="8" fill="${C.white}" opacity="0.9"/><circle class="dl-idle-cloud" cx="${x + 32}" cy="${y + 18}" r="10" fill="${C.white}" opacity="0.9"/><polygon points="${x},${y + wh} ${x + ww},${y + wh} ${x + ww + 60},${fy + 70} ${x - 10},${fy + 70}" fill="url(#dlsBeam)" opacity="0.6"/>`;
  const clock = (x, y) =>
    `<g transform="translate(${x} ${y})"><circle r="15" fill="${C.white}" stroke="${C.navy}" stroke-width="3"/><line x1="0" y1="0" x2="0" y2="-9" stroke="${C.navy}" stroke-width="2.5" stroke-linecap="round"/><line class="dl-idle-hand" x1="0" y1="0" x2="7" y2="3" stroke="${C.coral}" stroke-width="2" stroke-linecap="round"/></g>`;
  const plant = (x, y) =>
    `<g transform="translate(${x} ${y})"><path d="M-12 0 h24 l-3 22 h-18z" fill="${C.coral}"/><g class="dl-idle-sway"><path d="M0 0 C-14 -10 -16 -26 -4 -30 C-2 -18 0 -10 0 0Z" fill="${C.tealDeep}"/><path d="M0 0 C12 -8 18 -22 8 -28 C4 -16 2 -8 0 0Z" fill="${C.teal}"/></g></g>`;
  if (setting === "lab")
    return `${room}${[0, 1, 2, 3, 4, 5, 6]
      .map(
        (i) =>
          `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="${fy - 6}" stroke="${C.line}" stroke-opacity="0.12"/>`,
      )
      .join(
        "",
      )}${windowArt(w - 150, 22, 110, 72)}<rect x="${w * 0.33}" y="34" width="${w * 0.3}" height="8" rx="3" fill="${C.wood}"/><rect x="${w * 0.36}" y="14" width="14" height="20" rx="3" fill="${C.teal}" opacity="0.7"/><rect x="${w * 0.42}" y="18" width="12" height="16" rx="3" fill="${C.amber}"/><rect x="${w * 0.48}" y="10" width="10" height="24" rx="3" fill="${C.coral}" opacity="0.7"/><g transform="translate(${w * 0.58} 34)"><path d="M-7 -26 h14 v10 l10 16 h-34 l10 -16z" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/><circle class="dl-idle-bubble" cx="0" cy="-6" r="2.5" fill="${C.teal}"/><circle class="dl-idle-bubble" style="animation-delay:-1.2s" cx="4" cy="-10" r="1.8" fill="${C.teal}"/></g>${clock(w * 0.26, 46)}`;
  if (setting === "table")
    return `${room}${windowArt(w - 140, 20, 100, 66)}<rect x="${w * 0.34}" y="22" width="${w * 0.24}" height="62" rx="4" fill="${C.white}" stroke="${C.navy}" stroke-width="3"/>${[
      0, 1, 2,
    ]
      .map(
        (i) =>
          `<line x1="${w * 0.36}" y1="${38 + i * 14}" x2="${w * (0.5 + i * 0.02)}" y2="${38 + i * 14}" stroke="${C.navy2}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>`,
      )
      .join(
        "",
      )}<ellipse cx="${w / 2}" cy="${h * 0.74}" rx="${w * 0.46}" ry="${h * 0.15}" fill="${C.wood}"/><ellipse cx="${w / 2}" cy="${h * 0.72}" rx="${w * 0.44}" ry="${h * 0.13}" fill="#b98457"/>${plant(w * 0.24, 70)}`;
  return `${room}<rect x="${w * 0.3}" y="22" width="${w * 0.4}" height="74" rx="4" fill="${C.board}" stroke="${C.wood}" stroke-width="5"/><path d="M${w * 0.33} 46 q12 -8 24 0 t24 0" fill="none" stroke="${C.paper}" stroke-opacity="0.7" stroke-width="2"/><text x="${w * 0.46}" y="80" font-size="15" fill="${C.paper}" fill-opacity="0.75" font-family="Inter, Arial, sans-serif">A b C</text>${windowArt(w - 122, 22, 86, 68)}${clock(w * 0.3 - 22, 40)}${plant(w - 26, 150)}`;
}

function speakerArt(kind, { smile }) {
  if (kind === "loudspeaker")
    return `<g><rect x="40" y="30" width="48" height="64" rx="9" fill="${C.navy}"/><rect x="44" y="34" width="40" height="56" rx="7" fill="#22476a"/><circle cx="64" cy="56" r="13" fill="#0f2338"/><circle class="dl-cone" cx="64" cy="56" r="7" fill="#3a5a7a"/><circle cx="64" cy="81" r="5" fill="#0f2338"/><rect x="58" y="94" width="12" height="10" fill="${C.navy}"/>${rings(92, 62)}${smile ? `<g class="dl-reveal dl-spark" style="--d:.9s"><path d="M100 30 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="${C.amber}"/></g>` : ""}</g>`;
  if (kind === "group")
    return `<g>${person(48, 44, 0.95, C.teal, { smile })}${person(98, 50, 0.9, C.amberDeep, { skin: C.skin2, smile })}${rings(70, 58, 1)}</g>`;
  return `<g>${person(64, 38, 1.15, C.navy, { smile })}${rings(86, 50)}</g>`;
}

/**
 * A listening scene. Props are drawn the same way whether or not they are the answer, so the picture cannot
 * give the answer away. `outcome` (only passed after a right answer) adds the staged reveal: a beam of light,
 * the chosen place lifting, numbered badges or a route, and the speaker smiling.
 */
export function sceneSVG(task, { outcome = false, label = "" } = {}) {
  const w = 640;
  const h = 300;
  const props = task.scene.props;
  const n = props.length;
  const slot = (w - 40) / n;
  const tileW = Math.min(130, slot - 14);
  const top = 150;
  const order = task.outcome?.order || [];
  const centers = props.map((_, i) => 20 + slot * i + slot / 2);
  let reveal = "";
  let front = "";
  const tiles = props
    .map((p, i) => {
      const cx = centers[i];
      const hit = outcome && (task.outcome.highlight === p.id || order.includes(p.id));
      const rank = order.indexOf(p.id);
      const bx = cx + tileW / 2 - 10;
      const badge = !outcome
        ? ""
        : rank >= 0
          ? `<g class="dl-pop" style="animation-delay:${(0.5 + rank * 0.18).toFixed(2)}s"><circle cx="${bx}" cy="${top + 4}" r="15" fill="${C.navy}" stroke="${C.white}" stroke-width="2"/><text x="${bx}" y="${top + 9}" font-size="15" font-weight="700" fill="${C.white}" text-anchor="middle" font-family="Inter, Arial, sans-serif">${rank + 1}</text></g>`
          : hit
            ? `<g class="dl-pop" style="animation-delay:.55s"><circle cx="${bx}" cy="${top + 4}" r="15" fill="${C.ok}" stroke="${C.white}" stroke-width="2"/><path d="M${bx - 7} ${top + 4} l5 5 l9 -10" fill="none" stroke="${C.white}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`
            : "";
      if (outcome && hit && !order.length) {
        reveal += `<polygon class="dl-reveal dl-beam" style="--d:.05s" points="${cx - 18},0 ${cx + 18},0 ${cx + tileW / 2 + 14},${top + 118} ${cx - tileW / 2 - 14},${top + 118}" fill="url(#dlsBeam)"/>`;
        front += `<g class="dl-reveal dl-spark" style="--d:.8s" fill="${C.amber}"><path d="M${cx - tileW / 2 - 8} ${top + 18} l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/><path d="M${cx + tileW / 2 + 4} ${top + 64} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="${C.teal}"/><path d="M${cx - 6} ${top - 16} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="${C.coral}"/></g>`;
      }
      const dim = outcome && !hit ? " dl-dim" : "";
      return `<ellipse cx="${cx}" cy="${top + 124}" rx="${tileW / 2}" ry="7" fill="${C.navy}" opacity="0.16"/><rect x="${cx - tileW / 2 + 5}" y="${top + 6}" width="${tileW}" height="118" rx="10" fill="${C.navy}" opacity="0.18"/><g class="dl-prop${hit ? " is-hit" : ""}${dim}"><rect x="${cx - tileW / 2}" y="${top}" width="${tileW}" height="118" rx="10" fill="${C.white}" stroke="${hit ? C.ok : C.line}" stroke-width="${hit ? 4 : 1.5}"/><rect x="${cx - tileW / 2 + 6}" y="${top + 6}" width="${tileW - 12}" height="6" rx="3" fill="${C.paper}"/><circle cx="${cx}" cy="${top + 38}" r="24" fill="${C.paper}"/><g class="dl-bob" style="animation-delay:${(-i * 0.8).toFixed(1)}s"><text x="${cx}" y="${top + 50}" font-size="32" text-anchor="middle">${esc(p.emoji || "")}</text></g>${textLines(cx, top + 82, wrapLabel(p.label, Math.max(8, Math.floor(tileW / 8))), { size: 13 })}${badge}</g>`;
    })
    .join("");
  if (outcome && order.length > 1) {
    const pts = order.map((id) => centers[props.findIndex((p) => p.id === id)]).filter((x) => x);
    const d = pts.map((x, i) => `${i ? "L" : "M"}${x} ${top + 132}`).join(" ");
    reveal += `<path class="dl-reveal dl-route" pathLength="100" d="${d}" fill="none" stroke="${C.teal}" stroke-width="5" stroke-linecap="round" stroke-dasharray="100" style="--d:.1s"/>${pts.map((x, i) => `<circle class="dl-reveal" style="--d:${(0.2 + i * 0.18).toFixed(2)}s" cx="${x}" cy="${top + 132}" r="6" fill="${C.teal}" stroke="${C.white}" stroke-width="2"/>`).join("")}`;
  }
  return `<svg class="dl-scene${outcome ? " has-outcome" : ""}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label || task.context)}" preserveAspectRatio="xMidYMid meet">${backdrop(task.scene.setting, w, h)}${speakerArt(task.scene.speaker?.kind, { smile: outcome })}${reveal}${tiles}${front}</svg>`;
}

// ── reading graphics ─────────────────────────────────────────────────────────
/** Label shown in a stage box: the learner's own pick, or "?" while empty. Correctness is shown by a mark + text. */
const pickText = (picks, id) => picks?.[id] || "?";

/** A raised card on the board: a shadow slab under a paper face, so the graphic reads as tactile pieces. */
function stageBox(x, y, w, hgt, title, body, state) {
  const stroke = state === "ok" ? C.ok : state === "no" ? C.coral : C.line;
  const mark = state === "ok" ? "✓ " : state === "no" ? "✗ " : "";
  const empty = body === "?";
  return `<g class="dl-piece${empty ? " is-empty" : ""}"><rect x="${x + 3}" y="${y + 5}" width="${w}" height="${hgt}" rx="10" fill="${C.navy}" opacity="0.16"/><rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="10" fill="${empty ? C.paper : C.white}" stroke="${stroke}" stroke-width="${state ? 3 : 1.5}" ${state === "no" ? 'stroke-dasharray="6 4"' : empty ? 'stroke-dasharray="4 4"' : ""}/>${textLines(x + w / 2, y + 22, [title], { size: 12, fill: "#475467", weight: 600 })}${textLines(x + w / 2, y + 44, wrapLabel(`${mark}${body}`, Math.floor(w / 8), 3), { size: 14, weight: 700 })}</g>`;
}
const arrow = (x1, y1, x2, y2, flow) =>
  `<line class="${flow ? "dl-flow" : ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.navy}" stroke-width="3" marker-end="url(#dlArrow)" ${flow ? 'stroke-dasharray="8 6"' : ""}/>`;
const defs = `<defs><marker id="dlArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.navy}"/></marker></defs>`;

/** `marks` = { slotId: "ok" | "no" } after a check; `solved` turns on the flow animation. */
export function diagramSVG(
  task,
  { picks = {}, marks = {}, solved = false, order = null, label = "" } = {},
) {
  const kind = task.kind === "sequence" ? "timeline" : task.diagram;
  const w = 640;
  let h = 300;
  let body = "";
  if (kind === "cycle") {
    const n = task.slots.length;
    const cx = w / 2;
    const cy = 150;
    const R = 105;
    const pts = task.slots.map((_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + R * 1.55 * Math.cos(a), cy + R * Math.sin(a)];
    });
    body += `<ellipse cx="${cx}" cy="${cy}" rx="${R * 1.2}" ry="${R * 0.62}" fill="none" stroke="${C.navy2}" stroke-opacity="0.18" stroke-width="10"/>`;
    for (let i = 0; i < n; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % n];
      const k = 0.36;
      body += arrow(
        x1 + (x2 - x1) * k,
        y1 + (y2 - y1) * k,
        x1 + (x2 - x1) * (1 - k),
        y1 + (y2 - y1) * (1 - k),
        solved,
      );
    }
    body += task.slots
      .map((s, i) =>
        stageBox(
          pts[i][0] - 70,
          pts[i][1] - 32,
          140,
          64,
          s.label,
          pickText(picks, s.id),
          marks[s.id],
        ),
      )
      .join("");
  } else if (kind === "line" || kind === "chain") {
    const n = kind === "chain" ? task.slots.length + 1 : task.slots.length;
    const bw = Math.min(140, (w - 30) / n - 16);
    const items =
      kind === "chain"
        ? [
            { title: "Cause", text: task.slots[0].label.replace(/,?\s*so\s*\.\.\.$/i, "") },
            ...task.slots.map((s, i) => ({
              title: `Effect ${i + 1}`,
              text: pickText(picks, s.id),
              state: marks[s.id],
            })),
          ]
        : task.slots.map((s) => ({
            title: s.label,
            text: pickText(picks, s.id),
            state: marks[s.id],
          }));
    const gap = (w - n * bw) / (n + 1);
    h = 200;
    items.forEach((it, i) => {
      const x = gap + i * (bw + gap);
      body += stageBox(x, 50, bw, 96, it.title, it.text, it.state);
      if (i < n - 1) body += arrow(x + bw + 4, 98, x + bw + gap - 6, 98, solved);
    });
  } else if (kind === "timeline") {
    const ids = order || task.events.map((e) => e.id);
    const byId = new Map(task.events.map((e) => [e.id, e]));
    const n = ids.length;
    h = 130;
    const step = (w - 80) / (n - 1 || 1);
    body += `<line x1="40" y1="64" x2="${w - 40}" y2="64" stroke="${C.navy}" stroke-opacity="0.15" stroke-width="10" stroke-linecap="round"/><line x1="40" y1="60" x2="${w - 40}" y2="60" stroke="${C.navy}" stroke-width="4" class="${solved ? "dl-flow" : ""}" ${solved ? 'stroke-dasharray="10 6"' : ""}/>`;
    ids.forEach((id, i) => {
      const x = 40 + step * i;
      const st = marks[id];
      body += `<circle cx="${x + 2}" cy="64" r="16" fill="${C.navy}" opacity="0.18"/><circle cx="${x}" cy="60" r="16" fill="${st === "ok" ? C.ok : st === "no" ? C.white : C.navy}" stroke="${st === "no" ? C.coral : C.white}" stroke-width="3"/><text x="${x}" y="65" font-size="14" font-weight="700" fill="${st === "no" ? C.coralDeep : C.white}" text-anchor="middle" font-family="Inter, Arial, sans-serif">${i + 1}</text>`;
      body += textLines(x, 98, wrapLabel(byId.get(id)?.text || "", 13, 2), {
        size: 11,
        weight: 600,
      });
    });
  } else if (kind === "structure") {
    const whole = task.slots.find((s) => s.id === "whole");
    const paras = task.slots.filter((s) => s.id !== "whole");
    h = 110 + paras.length * 52;
    body += stageBox(20, 14, w - 40, 64, "Whole text", pickText(picks, whole.id), marks[whole.id]);
    paras.forEach((s, i) => {
      const y = 92 + i * 52;
      body += `<rect x="43" y="${y + 4}" width="70" height="40" rx="6" fill="${C.navy}" opacity="0.14"/><rect x="40" y="${y}" width="70" height="40" rx="6" fill="#eae5dc"/>${textLines(75, y + 25, [`¶ ${i + 1}`], { size: 14 })}`;
      body += arrow(114, y + 20, 150, y + 20, solved);
      const st = marks[s.id];
      body += `<rect x="159" y="${y + 4}" width="${w - 196}" height="40" rx="6" fill="${C.navy}" opacity="0.14"/><rect x="156" y="${y}" width="${w - 196}" height="40" rx="6" fill="${C.white}" stroke="${st === "ok" ? C.ok : st === "no" ? C.coral : C.line}" stroke-width="${st ? 3 : 1.5}" ${st === "no" ? 'stroke-dasharray="6 4"' : ""}/>${textLines(156 + (w - 196) / 2, y + 25, [`${st === "ok" ? "✓ " : st === "no" ? "✗ " : ""}${pickText(picks, s.id)}`], { size: 13 })}`;
    });
  } else if (kind === "wordmap") {
    const words = task.slots.filter((s) => !s.id.endsWith("-clue"));
    const colW = (w - 20) / words.length;
    h = 254;
    words.forEach((s, i) => {
      const x = 10 + i * colW;
      const clue = task.slots.find((c) => c.id === `${s.id}-clue`);
      body += `<rect x="${x + 10}" y="20" width="${colW - 16}" height="44" rx="22" fill="${C.navy}" opacity="0.2"/><rect x="${x + 8}" y="16" width="${colW - 16}" height="44" rx="22" fill="${C.navy}"/>${textLines(x + colW / 2, 44, [s.id], { size: 16, fill: C.white, weight: 700 })}`;
      body += arrow(x + colW / 2, 62, x + colW / 2, 84, solved);
      body += stageBox(x + 8, 88, colW - 16, 74, "Meaning", pickText(picks, s.id), marks[s.id]);
      if (clue) {
        body += arrow(x + colW / 2, 166, x + colW / 2, 176, solved);
        body += stageBox(
          x + 8,
          178,
          colW - 16,
          66,
          "Clue",
          pickText(picks, clue.id),
          marks[clue.id],
        );
      }
    });
  }
  return `<svg class="dl-diagram" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label || task.title)}" preserveAspectRatio="xMidYMid meet">${defs}${body}</svg>`;
}

// ── dioramas (decorative 3D headers) ─────────────────────────────────────────
const layer = (depth, inner, vb = "0 0 400 240") =>
  `<svg class="dl-layer dl-layer-${depth}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true">${inner}</svg>`;
const grad = (id, a, b, vertical = true) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
const star = (x, y, r, fill, cls = "dl-float", delay = 0) =>
  `<path class="${cls}" style="animation-delay:${delay}s" d="M${x} ${y - r} l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3} -${r * 0.7} ${r * 0.3} -${r * 0.3} ${r * 0.7} -${r * 0.3} -${r * 0.7} -${r * 0.7} -${r * 0.3} ${r * 0.7} -${r * 0.3}z" fill="${fill}"/>`;

const DIORAMA = {
  Listening: () => [
    layer(
      "back",
      `${grad("dlgL", "#0b4f5c", C.tealDeep)}<rect width="400" height="240" fill="url(#dlgL)"/>${[
        40, 80, 120, 160, 200,
      ]
        .map(
          (r) =>
            `<circle cx="110" cy="140" r="${r}" fill="none" stroke="${C.paper}" stroke-opacity="${(0.16 - r / 2000).toFixed(2)}" stroke-width="2"/>`,
        )
        .join("")}<rect y="196" width="400" height="44" fill="#083f49" opacity="0.6"/>`,
    ),
    layer(
      "mid",
      `<ellipse cx="110" cy="196" rx="54" ry="9" fill="#04262d" opacity="0.5"/><path d="M78 110 h22 l38 -30 v120 l-38 -30 h-22z" fill="${C.paper}"/><rect x="72" y="108" width="12" height="44" rx="4" fill="${C.amber}"/>${[
        30, 52, 74,
      ]
        .map(
          (r, i) =>
            `<path class="dl-ripple" style="animation-delay:${i * 0.5}s" d="M${150 + r * 0.2} ${140 - r} a${r} ${r} 0 0 1 0 ${r * 2}" fill="none" stroke="${C.amber}" stroke-width="5" stroke-linecap="round"/>`,
        )
        .join(
          "",
        )}<g transform="translate(300 128)"><ellipse cx="0" cy="68" rx="40" ry="8" fill="#04262d" opacity="0.5"/><path d="M-30 66 C-28 30 -14 22 0 22 C14 22 28 30 30 66Z" fill="${C.navy}"/><circle cx="0" cy="0" r="24" fill="${C.skin}"/><path d="M-25 -2 C-24 -26 24 -26 25 -2 C14 -10 -14 -10 -25 -2Z" fill="${C.hair}"/><path d="M-27 2 a27 27 0 0 1 54 0" fill="none" stroke="${C.teal}" stroke-width="5"/><rect x="-32" y="-2" width="10" height="18" rx="4" fill="${C.teal}"/><rect x="22" y="-2" width="10" height="18" rx="4" fill="${C.teal}"/></g>`,
    ),
    layer(
      "front",
      `${star(232, 70, 9, C.amber)}${star(262, 190, 6, C.paper, "dl-float", -1.5)}${star(40, 50, 7, C.paper, "dl-float", -0.8)}<rect class="dl-float" style="animation-delay:-2s" x="196" y="96" width="56" height="22" rx="11" fill="${C.paper}"/><rect x="206" y="105" width="36" height="4" rx="2" fill="${C.tealDeep}"/>`,
    ),
  ],
  Reading: () => [
    layer(
      "back",
      `${grad("dlgR", C.navy, C.navy2)}<rect width="400" height="240" fill="url(#dlgR)"/><g transform="translate(250 24)"><path d="M0 120 V50 a55 55 0 0 1 110 0 V120z" fill="#f9e7b8"/><path d="M0 120 V50 a55 55 0 0 1 110 0 V120z" fill="none" stroke="${C.paper}" stroke-width="6"/><line x1="55" y1="0" x2="55" y2="120" stroke="${C.paper}" stroke-width="4"/><line x1="0" y1="66" x2="110" y2="66" stroke="${C.paper}" stroke-width="4"/></g><polygon points="250,144 360,144 300,240 120,240" fill="${C.amber}" opacity="0.22"/>`,
    ),
    layer(
      "mid",
      `<rect x="40" y="186" width="300" height="16" rx="4" fill="#0e2236"/><g transform="translate(150 150)"><path d="M0 36 C-30 26 -60 28 -84 36 V-6 C-60 -14 -30 -12 0 -2Z" fill="${C.paper}"/><path d="M0 36 C30 26 60 28 84 36 V-6 C60 -14 30 -12 0 -2Z" fill="#fffaf0"/>${[
        0, 1, 2, 3,
      ]
        .map(
          (i) =>
            `<line x1="-70" y1="${4 + i * 7}" x2="-14" y2="${4 + i * 7 - 2}" stroke="${C.navy2}" stroke-width="2" opacity="0.5"/><line x1="14" y1="${2 + i * 7}" x2="70" y2="${4 + i * 7}" stroke="${C.navy2}" stroke-width="2" opacity="0.5"/>`,
        )
        .join("")}</g>`,
    ),
    layer(
      "front",
      [
        [70, 60, -14, 0],
        [200, 40, 10, -1.6],
        [330, 170, -8, -3],
        [44, 140, 12, -2.4],
      ]
        .map(
          ([x, y, r, d]) =>
            `<g class="dl-float" style="animation-delay:${d}s"><g transform="translate(${x} ${y}) rotate(${r})"><rect x="-18" y="-24" width="36" height="48" rx="3" fill="${C.paper}" stroke="${C.amber}" stroke-width="2"/><line x1="-11" y1="-12" x2="11" y2="-12" stroke="${C.navy2}" stroke-width="2"/><line x1="-11" y1="-4" x2="11" y2="-4" stroke="${C.navy2}" stroke-width="2"/><line x1="-11" y1="4" x2="5" y2="4" stroke="${C.navy2}" stroke-width="2"/></g></g>`,
        )
        .join(""),
    ),
  ],
  Speaking: () => [
    layer(
      "back",
      `${grad("dlgS", C.coralDeep, C.coral)}<rect width="400" height="240" fill="url(#dlgS)"/><ellipse cx="200" cy="230" rx="220" ry="40" fill="#7a3a1f" opacity="0.5"/><path d="M100 120 Q200 30 300 120" fill="none" stroke="${C.paper}" stroke-opacity="0.35" stroke-width="3" stroke-dasharray="6 8"/><path d="M110 150 Q200 200 290 150" fill="none" stroke="${C.paper}" stroke-opacity="0.25" stroke-width="3" stroke-dasharray="6 8"/>`,
    ),
    layer(
      "mid",
      `${person(92, 132, 1.5, C.navy, { talk: false })}${person(308, 132, 1.5, C.tealDeep, { skin: C.skin2, talk: false })}`,
    ),
    layer(
      "front",
      `<g class="dl-turn dl-turn-a"><path d="M40 40 h110 a14 14 0 0 1 14 14 v26 a14 14 0 0 1 -14 14 h-62 l-18 18 v-18 h-30 a14 14 0 0 1 -14 -14 v-26 a14 14 0 0 1 14 -14z" fill="${C.paper}"/><rect x="50" y="56" width="80" height="6" rx="3" fill="${C.coralDeep}"/><rect x="50" y="70" width="56" height="6" rx="3" fill="${C.coralDeep}" opacity="0.6"/></g><g class="dl-turn dl-turn-b"><path d="M360 60 h-110 a14 14 0 0 0 -14 14 v26 a14 14 0 0 0 14 14 h62 l18 18 v-18 h30 a14 14 0 0 0 14 -14 v-26 a14 14 0 0 0 -14 -14z" fill="${C.amber}"/><rect x="262" y="76" width="80" height="6" rx="3" fill="${C.navy}"/><rect x="262" y="90" width="50" height="6" rx="3" fill="${C.navy}" opacity="0.6"/></g>`,
    ),
  ],
  Writing: () => [
    layer(
      "back",
      `${grad("dlgW", "#f6d98a", C.amber)}<rect width="400" height="240" fill="url(#dlgW)"/>${[
        0, 1, 2, 3, 4, 5,
      ]
        .map(
          (i) =>
            `<line x1="0" y1="${30 + i * 40}" x2="400" y2="${30 + i * 40}" stroke="${C.amberDeep}" stroke-opacity="0.18"/>`,
        )
        .join("")}`,
    ),
    layer(
      "mid",
      `<g transform="translate(70 34) rotate(-3)"><rect x="4" y="6" width="190" height="176" rx="6" fill="#7a5410" opacity="0.25"/><rect width="190" height="176" rx="6" fill="${C.paper}"/>${[
        [150, C.navy],
        [120, C.navy2],
        [160, C.navy2],
        [100, C.navy2],
        [140, C.tealDeep],
      ]
        .map(
          ([len, col], i) =>
            `<rect class="dl-brick" style="animation-delay:${(i * 0.35).toFixed(2)}s" x="${i === 0 ? 20 : 30}" y="${24 + i * 28}" width="${len}" height="14" rx="4" fill="${col}" opacity="${i === 0 ? 1 : 0.75}"/>`,
        )
        .join("")}</g>`,
    ),
    layer(
      "front",
      `<path class="dl-ink" pathLength="100" d="M256 196 C290 176 270 140 300 128 S340 100 330 70" fill="none" stroke="${C.navy}" stroke-width="5" stroke-linecap="round" stroke-dasharray="100"/><g transform="translate(330 62) rotate(32)"><rect x="-8" y="-70" width="16" height="62" rx="4" fill="${C.coral}"/><rect x="-8" y="-24" width="16" height="10" fill="${C.navy}"/><path d="M-8 -8 h16 l-8 18z" fill="${C.ink}"/></g>${star(220, 50, 8, C.paper)}`,
    ),
  ],
  all: () => [
    layer(
      "back",
      `${grad("dlgA", C.navy, "#1d4466")}<rect width="400" height="240" fill="url(#dlgA)"/><ellipse cx="200" cy="232" rx="230" ry="44" fill="#0e2236"/><path class="dl-ink" pathLength="100" stroke-dasharray="100" d="M56 150 C110 90 150 190 200 140 S290 80 344 140" fill="none" stroke="${C.amber}" stroke-width="4" stroke-linecap="round" stroke-opacity="0.75"/>`,
    ),
    layer(
      "mid",
      [
        [56, 150, C.teal, "L"],
        [146, 128, C.coral, "S"],
        [254, 112, C.navy2, "R"],
        [344, 140, C.amber, "W"],
      ]
        .map(
          ([x, y, col, k], i) =>
            `<g class="dl-float" style="animation-delay:${-i * 0.9}s"><ellipse cx="${x}" cy="${y + 40}" rx="30" ry="6" fill="#04121f" opacity="0.5"/><circle cx="${x}" cy="${y}" r="30" fill="${col}" stroke="${C.paper}" stroke-width="3"/>${studioMark(k, x, y)}</g>`,
        )
        .join(""),
    ),
    layer(
      "front",
      `${star(100, 50, 7, C.paper)}${star(300, 40, 9, C.amber, "dl-float", -2)}${star(210, 200, 5, C.paper, "dl-float", -1)}`,
    ),
  ],
};
function studioMark(k, x, y) {
  const s = `fill="none" stroke="${k === "W" ? C.navy : C.paper}" stroke-width="3.5" stroke-linecap="round"`;
  if (k === "L")
    return `<path ${s} d="M${x - 8} ${y - 10} a12 12 0 0 1 0 20 M${x} ${y - 16} a20 20 0 0 1 0 32"/><circle cx="${x - 12}" cy="${y}" r="4" fill="${C.paper}"/>`;
  if (k === "S")
    return `<path ${s} d="M${x - 15} ${y - 10} h18 v12 h-10 l-6 6 v-6 h-2z M${x + 2} ${y - 2} h14 v12 h-3 v5 l-5 -5 h-6z"/>`;
  if (k === "R")
    return `<path ${s} d="M${x} ${y - 8} q-8 -5 -16 -2 v20 q8 -3 16 2 q8 -5 16 -2 v-20 q-8 -3 -16 2z M${x} ${y - 8} v20"/>`;
  return `<path ${s} d="M${x - 14} ${y - 8} h22 M${x - 14} ${y} h28 M${x - 14} ${y + 8} h16"/>`;
}

/** The layered diorama for a domain ("all" for the hub). Purely decorative: the page heading carries the meaning. */
export function dioramaHTML(domain) {
  const make = DIORAMA[domain] || DIORAMA.all;
  return `<div class="dl-diorama dl-dio-${String(domain).toLowerCase()}" aria-hidden="true"><div class="dl-dio-stage">${make().join("")}</div></div>`;
}

/** The quest path art: four studios joined in order Listen → Speak → Read → Write. */
export function questArtSVG() {
  const pts = [
    [30, 52, C.teal, "L"],
    [90, 30, C.coral, "S"],
    [150, 52, C.navy2, "R"],
    [210, 30, C.amber, "W"],
  ];
  return `<svg class="dl-quest-art" viewBox="0 0 240 84" focusable="false" aria-hidden="true"><path class="dl-ink" pathLength="100" stroke-dasharray="100" d="M30 52 Q60 10 90 30 T150 52 T210 30" fill="none" stroke="${C.amber}" stroke-width="4" stroke-linecap="round"/>${pts.map(([x, y, col, k]) => `<circle cx="${x}" cy="${y}" r="21" fill="${col}" stroke="${C.paper}" stroke-width="3"/>${studioMark(k, x, y)}`).join("")}</svg>`;
}

// ── card glyphs ──────────────────────────────────────────────────────────────
const G = (d) =>
  `<svg viewBox="0 0 32 32" width="28" height="28" focusable="false" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const GLYPHS = {
  "Classroom announcement": "M6 12h5l7-5v18l-7-5H6z M22 12a5 5 0 0 1 0 8 M25 9a9 9 0 0 1 0 14",
  "Science demonstration": "M12 5h8 M14 5v8l-7 12a2 2 0 0 0 2 3h14a2 2 0 0 0 2-3l-7-12V5 M10 21h12",
  "Multistep directions": "M5 8h2 M5 16h2 M5 24h2 M12 8h15 M12 16h15 M12 24h10",
  "Collaborative problem solving":
    "M8 22h16 M10 22l-2 6 M22 22l2 6 M16 14a3 3 0 1 0 0-6a3 3 0 0 0 0 6 M7 15a2.5 2.5 0 1 0 0-5 M25 15a2.5 2.5 0 1 0 0-5",
  partner: "M4 7h14v9H10l-4 4v-4H4z M14 19h4 M18 13h10v9h-2v4l-4-4h-4z",
  "Reading:process": "M16 5a11 11 0 0 1 10 7 M26 6v6h-6 M16 27a11 11 0 0 1-10-7 M6 26v-6h6",
  "Reading:sequence": "M4 16h24 M8 16v0 M16 16v0 M24 16v0 M8 12v8 M16 12v8 M24 12v8",
  "Reading:causeEffect": "M3 11h8v10H3z M21 11h8v10h-8z M12 16h7 M16 13l3 3-3 3",
  "Reading:structure": "M5 6h22 M5 12h22 M9 18h18 M9 24h18",
  "Reading:vocab": "M5 7h22v14H14l-5 5v-5H5z M10 17l3-7 3 7 M11 15h4 M20 12v5",
  "Writing:expand": "M4 16h6 M14 16h14 M18 12l-4 4 4 4 M24 12l4 4-4 4",
  "Writing:bbs": "M4 16h8 M12 16l14-9 M12 16h14 M12 16l14 9",
  "Writing:appositive": "M5 14h6 M21 14h6 M14 13v3l-2 3 M18 13v3l-2 3",
  "Writing:sequence": "M4 26h7v-6h7v-6h7V8h4",
  "Writing:spo": "M5 6h22 M9 12h18 M9 17h18 M9 22h18 M5 27h22",
  "Writing:claim": "M16 5v22 M8 27h16 M6 10h20 M6 10l-3 8h6z M26 10l-3 8h6z",
  "Writing:revise": "M20 6l6 6-13 13H7v-6z M17 9l6 6 M5 27h22",
};
/** A small line glyph that hints at the task's scene or writing move (decorative; the card text names it). */
export function glyphSVG(task) {
  const key =
    task.domain === "Listening"
      ? task.context
      : task.domain === "Speaking"
        ? "partner"
        : `${task.domain}:${task.kind}`;
  return G(`<path d="${GLYPHS[key] || GLYPHS.partner}"/>`);
}
