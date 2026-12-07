// Domain Lab drawings: listening context scenes and reading graphics, as SVG strings built from task data.
// Every drawing is parameterized by the task (props, stages, events), never by one example. Each drawing is
// role="img" with a short name; the view always prints the same information as HTML text next to it.
// Motion is CSS only (classes dl-wave, dl-flow, dl-pop) and domain-lab.css turns it off under reduced motion.

const C = {
  ink: "#1d2b3a",
  navy: "#123a5c",
  teal: "#0f766e",
  gold: "#b45309",
  coral: "#c8553d",
  paper: "#fbf6ec",
  wall: "#f1e4cf",
  floor: "#d9b98f",
  board: "#2f5d50",
  wood: "#b98457",
  sky: "#bfe0ee",
  line: "#7c8799",
  white: "#ffffff",
  ok: "#166534",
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

function person(x, y, s, shirt) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 60 C-20 30 -10 24 0 24 C10 24 20 30 22 60 Z" fill="${shirt}"/><circle cx="0" cy="8" r="15" fill="#e9b48a"/><path d="M-15 4 C-14 -10 14 -10 15 4 C9 -1 -9 -1 -15 4 Z" fill="#2a1d17"/></g>`;
}

function backdrop(setting, w, h) {
  if (setting === "lab")
    return `<rect width="${w}" height="${h}" fill="#e6eef0"/><rect y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="#cfd8dc"/><rect x="0" y="${h * 0.58}" width="${w}" height="14" fill="${C.navy}"/><rect x="${w - 150}" y="26" width="120" height="70" rx="6" fill="${C.white}" stroke="${C.line}"/><path d="M${w - 130} 80 h20 v-30 h-6 v-8 h-8 v8 h-6z" fill="${C.sky}"/><path d="M${w - 92} 80 h24 l-8 -26 v-12 h-8 v12z" fill="#cde7c6"/>`;
  if (setting === "table")
    return `<rect width="${w}" height="${h}" fill="${C.wall}"/><rect y="${h * 0.68}" width="${w}" height="${h * 0.32}" fill="${C.floor}"/><ellipse cx="${w / 2}" cy="${h * 0.7}" rx="${w * 0.44}" ry="${h * 0.16}" fill="${C.wood}"/>`;
  return `<rect width="${w}" height="${h}" fill="${C.wall}"/><rect y="${h * 0.7}" width="${w}" height="${h * 0.3}" fill="${C.floor}"/><rect x="${w * 0.3}" y="22" width="${w * 0.4}" height="70" rx="4" fill="${C.board}" stroke="${C.wood}" stroke-width="5"/><rect x="${w - 120}" y="24" width="84" height="64" rx="4" fill="${C.sky}" stroke="${C.white}" stroke-width="5"/>`;
}

function speakerArt(kind, playing) {
  const waves = playing
    ? `<g class="dl-wave" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linecap="round"><path d="M92 54 q10 12 0 24"/><path d="M102 46 q18 20 0 40"/><path d="M112 38 q26 28 0 56"/></g>`
    : "";
  if (kind === "loudspeaker")
    return `<g><rect x="40" y="36" width="44" height="58" rx="8" fill="${C.navy}"/><circle cx="62" cy="58" r="12" fill="#3a5a7a"/><circle cx="62" cy="82" r="6" fill="#3a5a7a"/>${waves}</g>`;
  if (kind === "group")
    return `<g>${person(46, 40, 0.95, C.teal)}${person(86, 46, 0.9, C.gold)}<g transform="translate(40 0)">${waves}</g></g>`;
  return `<g>${person(62, 34, 1.15, C.navy)}${waves}</g>`;
}

/**
 * A listening scene. Props are drawn the same way whether or not they are the answer, so the picture cannot
 * give the answer away. `outcome` (only passed after a right answer) marks the result.
 */
export function sceneSVG(task, { playing = false, outcome = false, label = "" } = {}) {
  const w = 640;
  const h = 300;
  const props = task.scene.props;
  const n = props.length;
  const slot = (w - 40) / n;
  const tileW = Math.min(130, slot - 14);
  const top = 150;
  const order = task.outcome?.order || [];
  const tiles = props
    .map((p, i) => {
      const cx = 20 + slot * i + slot / 2;
      const hit = outcome && (task.outcome.highlight === p.id || order.includes(p.id));
      const rank = order.indexOf(p.id);
      const badge = !outcome
        ? ""
        : rank >= 0
          ? `<g class="dl-pop"><circle cx="${cx + tileW / 2 - 10}" cy="${top + 4}" r="15" fill="${C.navy}"/><text x="${cx + tileW / 2 - 10}" y="${top + 9}" font-size="15" font-weight="700" fill="${C.white}" text-anchor="middle" font-family="Inter, Arial, sans-serif">${rank + 1}</text></g>`
          : hit
            ? `<g class="dl-pop"><circle cx="${cx + tileW / 2 - 10}" cy="${top + 4}" r="15" fill="${C.ok}"/><path d="M${cx + tileW / 2 - 17} ${top + 4} l5 5 l9 -10" fill="none" stroke="${C.white}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`
            : "";
      return `<g class="dl-prop${hit ? " is-hit" : ""}"><rect x="${cx - tileW / 2}" y="${top}" width="${tileW}" height="118" rx="10" fill="${C.white}" stroke="${hit ? C.ok : C.line}" stroke-width="${hit ? 4 : 1.5}"/><text x="${cx}" y="${top + 46}" font-size="34" text-anchor="middle">${esc(p.emoji || "")}</text>${textLines(cx, top + 76, wrapLabel(p.label, Math.max(8, Math.floor(tileW / 8))), { size: 13 })}${badge}</g>`;
    })
    .join("");
  return `<svg class="dl-scene" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label || task.context)}" preserveAspectRatio="xMidYMid meet">${backdrop(task.scene.setting, w, h)}${speakerArt(task.scene.speaker?.kind, playing)}${tiles}</svg>`;
}

// ── reading graphics ─────────────────────────────────────────────────────────
/** Label shown in a stage box: the learner's own pick, or "?" while empty. Correctness is shown by a mark + text. */
const pickText = (picks, id) => picks?.[id] || "?";

function stageBox(x, y, w, hgt, title, body, state) {
  const stroke = state === "ok" ? C.ok : state === "no" ? C.coral : C.line;
  const mark = state === "ok" ? "✓ " : state === "no" ? "✗ " : "";
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="10" fill="${C.white}" stroke="${stroke}" stroke-width="${state ? 3 : 1.5}" ${state === "no" ? 'stroke-dasharray="6 4"' : ""}/>${textLines(x + w / 2, y + 22, [title], { size: 12, fill: "#475467", weight: 600 })}${textLines(x + w / 2, y + 44, wrapLabel(`${mark}${body}`, Math.floor(w / 8), 3), { size: 14, weight: 700 })}</g>`;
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
  let w = 640;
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
    h = 120 + n * 0;
    const step = (w - 80) / (n - 1 || 1);
    body += `<line x1="40" y1="60" x2="${w - 40}" y2="60" stroke="${C.navy}" stroke-width="4" class="${solved ? "dl-flow" : ""}" ${solved ? 'stroke-dasharray="10 6"' : ""}/>`;
    ids.forEach((id, i) => {
      const x = 40 + step * i;
      const st = marks[id];
      body += `<circle cx="${x}" cy="60" r="16" fill="${st === "ok" ? C.ok : st === "no" ? C.white : C.navy}" stroke="${st === "no" ? C.coral : "none"}" stroke-width="3"/><text x="${x}" y="65" font-size="14" font-weight="700" fill="${st === "no" ? C.coral : C.white}" text-anchor="middle" font-family="Inter, Arial, sans-serif">${i + 1}</text>`;
      body += textLines(x, 96, wrapLabel(byId.get(id)?.text || "", 13, 2), {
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
      body += `<rect x="40" y="${y}" width="70" height="40" rx="6" fill="#eae5dc"/>${textLines(75, y + 25, [`¶ ${i + 1}`], { size: 14 })}`;
      body += arrow(114, y + 20, 150, y + 20, solved);
      const st = marks[s.id];
      body += `<rect x="156" y="${y}" width="${w - 196}" height="40" rx="6" fill="${C.white}" stroke="${st === "ok" ? C.ok : st === "no" ? C.coral : C.line}" stroke-width="${st ? 3 : 1.5}" ${st === "no" ? 'stroke-dasharray="6 4"' : ""}/>${textLines(156 + (w - 196) / 2, y + 25, [`${st === "ok" ? "✓ " : st === "no" ? "✗ " : ""}${pickText(picks, s.id)}`], { size: 13 })}`;
    });
  } else if (kind === "wordmap") {
    const words = task.slots.filter((s) => !s.id.endsWith("-clue"));
    const colW = (w - 20) / words.length;
    h = 250;
    words.forEach((s, i) => {
      const x = 10 + i * colW;
      const clue = task.slots.find((c) => c.id === `${s.id}-clue`);
      body += `<rect x="${x + 8}" y="16" width="${colW - 16}" height="44" rx="22" fill="${C.navy}"/>${textLines(x + colW / 2, 44, [s.id], { size: 16, fill: C.white, weight: 700 })}`;
      body += arrow(x + colW / 2, 62, x + colW / 2, 84, solved);
      body += stageBox(x + 8, 88, colW - 16, 74, "Meaning", pickText(picks, s.id), marks[s.id]);
      if (clue) {
        body += arrow(x + colW / 2, 164, x + colW / 2, 176, solved);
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
