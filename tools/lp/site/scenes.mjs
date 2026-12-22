// Scenes: the pictures a practice task asks a student to LOOK AT ("Look at the town map", "Look at the bar
// graph"), drawn at build time as inline SVG from data in tools/lp/data/practice/*.json (`scene` on a task or item).
// Before scenes existed those tasks showed a row of icons, so a prompt about a map with Site 1 and Site 2 had no map.
//
// Every scene is real data, never a raster: labels are SVG <text>, colors come from CSS classes (so the access
// themes and dark mode recolor them), icons are the site's own sprite. The whole drawing is role="img" with the
// task's alt text, and a visually hidden list repeats every label and value for screen readers and translation.
// SCHEMA.md ("Scenes") documents each kind; gates/static.mjs (checkScene) validates them.
import { CONTENT_ICONS } from "./icons.mjs";
import { ART_NAMES, art, mapTree } from "./scene-art.mjs";

/* Which drawing a label gets: an explicit `art` wins, else the first rule whose pattern matches the label (and, for
 * map places, the icon). No match falls back to the line icon, so new data never renders blank. */
const ART_RULES = [
  [/^in the sun$/i, "ice-sun"],
  [/^in the shade$/i, "ice-shade"],
  [/plant helper/i, "plant-helper"],
  [/paper helper/i, "paper-helper"],
  [/fish helper/i, "fish-helper"],
  [/once a year/i, "calendar-year"],
  [/every month/i, "calendar-month"],
  [/^plan a\b/i, "plan-plants"],
  [/stone wall/i, "plan-wall"],
  [/\bwalks?$/i, "walk"],
  [/\bbikes?$/i, "bike"],
  [/\bnew houses|\bhouses\b/i, "houses"],
  [/\bhouse\b|^house$/i, "house"],
  [/school/i, "school"],
  [/\bpark\b|^park$/i, "park"],
  [/bus stop|^bus$/i, "bus-stop"],
  [/\blot\b|^flag$/i, "lot"],
  [/store/i, "store"],
  [/museum/i, "museum"],
  [/aquarium/i, "aquarium"],
  [/farm/i, "barn"],
  [/muddy/i, "beaker-muddy"],
  [/rocks only|^filter a$/i, "filter-a"],
  [/^filter b$/i, "filter-b"],
  [/rocks/i, "cup-rocks"],
  [/sand/i, "cup-sand"],
  [/cotton/i, "cotton"],
  [/timer/i, "timer"],
  [/cereal/i, "cereal"],
  [/dried apples/i, "dried-apples"],
  [/seeds/i, "seeds"],
  [/window/i, "plant-window"],
  [/closet/i, "plant-closet"],
  [/shelf/i, "plant-shelf"],
  [/reading/i, "reading"],
  [/math game/i, "math-game"],
  [/dani/i, "trail-mix-big"],
  [/original/i, "trail-mix"],
];
export const SCENE_ART = ART_NAMES;
export function artFor(x) {
  if (x.art) return ART_NAMES.includes(x.art) ? x.art : null;
  for (const [re, name] of ART_RULES)
    if (re.test(String(x.label || "")) || (x.icon && re.test(x.icon))) return name;
  return null;
}

export const SCENE_KINDS = ["bar", "map", "panels", "card", "compare", "picture"];

/* ---------- picture: a full-color illustration from the ACCESS Practice Lab library ----------
 * `src` names a file in access-practice-lab/pictures/; `crop` [x, y, w, h] picks one panel of a sequence. The build
 * (build-site.mjs) writes the (cropped) copy to lp/assets/pictures/ so the Language Page serves it from its own host. */
export const PICTURE_SRC_DIR = "access-practice-lab/pictures";
export const pictureFile = (s) =>
  `${s.src.replace(/\.svg$/, "")}${s.crop ? `-${s.crop.map((n) => Math.round(n)).join("-")}` : ""}.svg`;
/** The served copy: the library SVG with its viewBox narrowed to `crop` and its title set to this task's alt. */
// A few library pictures use mauve pinks that the Language Page palette rule (G-06: no purple, violet or lavender)
// rejects; the served copy swaps them for the nearest coral.
// Any color with a hue from violet to rose (255-345 degrees) and real saturation becomes a coral of the same lightness.
function deMauve(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 0.08) return hex;
  const sat = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 255 || h > 345 || sat < 0.15) return hex;
  // coral: hue 10, saturation .7, same lightness
  const c = (1 - Math.abs(2 * l - 1)) * 0.7;
  const x = c * (1 - Math.abs(((10 / 60) % 2) - 1));
  const m = l - c / 2;
  return `#${[c + m, x + m, m]
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
export function pictureSvg(text, s, alt) {
  let out = text.replace(/#[0-9a-f]{6}\b/gi, (h) => deMauve(h.toLowerCase()));
  if (s.crop) {
    const [x, y, w, h] = s.crop;
    out = out.replace(/<svg([^>]*?)\sviewBox="[^"]*"/, `<svg$1 viewBox="${x} ${y} ${w} ${h}"`);
    out = out
      .replace(/(<svg[^>]*?)\swidth="[^"]*"/, `$1 width="${w}"`)
      .replace(/(<svg[^>]*?)\sheight="[^"]*"/, `$1 height="${h}"`);
  }
  if (alt) out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${e(alt)}</title>`);
  return out;
}
/** A set's cover: the illustration that shows what the whole set is about (`cover` on the set, else the first library
 *  picture one of its tasks shows). Returns { file, alt } for the served copy in lp/assets/pictures/, or null. */
export function coverOf(set) {
  if (set.cover) return { file: set.cover.src, alt: set.cover.alt, src: set.cover.src };
  for (const x of [...(set.tasks || []), ...(set.items || [])])
    if (x.scene?.kind === "picture" && !x.scene.crop)
      return {
        file: pictureFile(x.scene),
        alt: x.visual?.alt || x.scene.title || "",
        src: x.scene.src,
      };
  return null;
}
const pictureSize = (s) => (s.crop ? [s.crop[2], s.crop[3]] : [640, 400]);

const e = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const use = (name, x, y, size, cls = "sc-ico") =>
  CONTENT_ICONS[name]
    ? `<use href="/lp/assets/icons.svg#i-${name}" x="${x}" y="${y}" width="${size}" height="${size}" class="${cls}"/>`
    : "";

/** Wrap text to lines of at most `max` characters (SVG has no text wrapping). */
export function wrap(text, max) {
  const out = [];
  let line = "";
  for (const w of String(text).split(/\s+/)) {
    if (line && (line + " " + w).length > max) {
      out.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(line);
  return out;
}
const tspans = (lines, x, dy) =>
  lines.map((l, i) => `<tspan x="${x}" dy="${i ? dy : 0}">${e(l)}</tspan>`).join("");

function frame(w, h, inner, alt, title, extra = "") {
  const t = title
    ? `<text class="sc-title" x="${w / 2}" y="30" text-anchor="middle">${e(title)}</text>`
    : "";
  return `<figure class="scene${extra}"><svg class="scene-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${e(alt)}" focusable="false" preserveAspectRatio="xMidYMid meet"><rect class="sc-bg" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16"/>${t}${inner}</svg>`;
}

/* ---------- bar graph: every bar labeled with its value, axis ticks every `step` ---------- */
function bar(s) {
  const bars = s.bars;
  const W = 640;
  const H = 400;
  const left = 64;
  const right = 24;
  const top = 56;
  const bottom = 124;
  const max = s.max || Math.max(...bars.map((b) => b.value));
  const step = s.step || (max <= 12 ? 2 : max <= 30 ? 5 : 10);
  const plotH = H - top - bottom;
  const plotW = W - left - right;
  const slot = plotW / bars.length;
  const bw = Math.min(110, slot * 0.58);
  const yOf = (v) => top + plotH - (v / max) * plotH;
  let g = "";
  for (let v = 0; v <= max; v += step)
    g += `<line class="sc-grid" x1="${left}" x2="${W - right}" y1="${yOf(v)}" y2="${yOf(v)}"/><text class="sc-tick" x="${left - 10}" y="${yOf(v) + 5}" text-anchor="end">${v}</text>`;
  g += `<line class="sc-axis" x1="${left}" x2="${left}" y1="${top}" y2="${top + plotH}"/><line class="sc-axis" x1="${left}" x2="${W - right}" y1="${top + plotH}" y2="${top + plotH}"/>`;
  if (s.unit)
    g += `<text class="sc-tick" transform="translate(18 ${top + plotH / 2}) rotate(-90)" text-anchor="middle">${e(s.unit)}</text>`;
  bars.forEach((b, i) => {
    const cx = left + slot * i + slot / 2;
    const y = yOf(b.value);
    g += `<rect class="sc-bar sc-tone-${i % 4}" x="${cx - bw / 2}" y="${y}" width="${bw}" height="${top + plotH - y}" rx="6"/>`;
    g += `<text class="sc-val" x="${cx}" y="${y - 8}" text-anchor="middle">${b.value}</text>`;
    const a = artFor(b);
    g += a ? art(a, cx - 32, top + plotH + 4, 64) : use(b.icon, cx - 14, top + plotH + 8, 28);
    g += `<text class="sc-label" x="${cx}" y="${top + plotH + (a ? 86 : 56)}" text-anchor="middle">${tspans(wrap(b.label, 16), cx, 18)}</text>`;
  });
  return { w: W, h: H, inner: g };
}

/* ---------- map: a grid town with roads, labeled places, optional site markers and a compass ---------- */
function map(s) {
  const cell = 120;
  const pad = 24;
  const top = s.title ? 52 : 20;
  // The compass sits in its own margin to the right of the town, never on a place.
  const W = pad * 2 + s.cols * cell + (s.compass ? 96 : 0);
  const H = top + pad + s.rows * cell;
  const X = (c) => pad + c * cell;
  const Y = (r) => top + r * cell;
  let g = `<rect class="sc-land" x="${pad}" y="${top}" width="${s.cols * cell}" height="${s.rows * cell}" rx="10"/>`;
  for (const r of s.roads || []) {
    if (r.dir === "h") {
      const y = Y(r.at) + cell / 2;
      g += `<rect class="sc-road" x="${pad}" y="${y - 15}" width="${s.cols * cell}" height="30"/><line class="sc-road-line" x1="${pad + 6}" x2="${pad + s.cols * cell - 6}" y1="${y}" y2="${y}"/>`;
      if (r.label)
        g += `<rect class="sc-road-tag" x="${pad + 4}" y="${y - 11}" width="${r.label.length * 8.4 + 16}" height="22" rx="4"/><text class="sc-road-label" x="${pad + 12}" y="${y + 5}">${e(r.label)}</text>`;
    } else {
      const x = X(r.at) + cell / 2;
      g += `<rect class="sc-road" x="${x - 15}" y="${top}" width="30" height="${s.rows * cell}"/><line class="sc-road-line" x1="${x}" x2="${x}" y1="${top + 6}" y2="${top + s.rows * cell - 6}"/>`;
      if (r.label)
        g += `<rect class="sc-road-tag" x="${x - 11}" y="${top + 4}" width="22" height="${r.label.length * 8.4 + 16}" rx="4"/><text class="sc-road-label" transform="translate(${x - 5} ${top + 12}) rotate(90)">${e(r.label)}</text>`;
    }
  }
  for (const c of s.crosswalks || []) {
    const cx = X(c.x) + cell / 2;
    const cy = Y(c.y) + cell / 2;
    for (let k = -2; k <= 2; k++)
      g +=
        c.dir === "v"
          ? `<rect class="sc-cross" x="${cx - 15}" y="${cy + k * 7 - 2}" width="30" height="4"/>`
          : `<rect class="sc-cross" x="${cx + k * 7 - 2}" y="${cy - 15}" width="4" height="30"/>`;
  }
  // Empty blocks get trees, so the town reads as a place and not a grid of boxes.
  const busy = new Set(s.places.map((p) => `${p.x},${p.y}`));
  for (const r of s.roads || [])
    for (let i = 0; i < (r.dir === "h" ? s.cols : s.rows); i++)
      busy.add(r.dir === "h" ? `${i},${r.at}` : `${r.at},${i}`);
  for (let r = 0; r < s.rows; r++)
    for (let c = 0; c < s.cols; c++)
      if (!busy.has(`${c},${r}`) && (c + r) % 2 === 0) g += mapTree(X(c) + 12, Y(r) + 6, cell - 24);
  for (const p of s.places) {
    const x = X(p.x) + 6;
    const y = Y(p.y) + 4;
    const w = cell - 12;
    const a = artFor(p);
    const lines = wrap(p.label, 11);
    const pillH = lines.length * 15 + 8;
    const pillW = Math.min(w, Math.max(...lines.map((l) => l.length)) * 7.6 + 16);
    g += `<g class="sc-place${p.mark ? " is-marked" : ""}">${p.mark ? `<rect class="sc-lot" x="${x}" y="${y}" width="${w}" height="${cell - 8}" rx="10"/>` : ""}${a ? art(a, x + w / 2 - 40, y + 2, 80) : use(p.icon, x + w / 2 - 17, y + 14, 34)}<rect class="sc-pill" x="${x + w / 2 - pillW / 2}" y="${y + cell - 10 - pillH}" width="${pillW}" height="${pillH}" rx="8"/><text class="sc-place-label" x="${x + w / 2}" y="${y + cell - 10 - pillH + 16}" text-anchor="middle">${tspans(lines, x + w / 2, 15)}</text></g>`;
    if (p.mark)
      g += `<g class="sc-pin"><rect x="${x + w / 2 - 34}" y="${y - 14}" width="68" height="24" rx="12"/><text x="${x + w / 2}" y="${y + 3}" text-anchor="middle">${e(p.mark)}</text></g>`;
  }
  if (s.compass) {
    const cx = pad + s.cols * cell + 52;
    const cy = top + 50;
    g += `<g class="sc-compass"><circle cx="${cx}" cy="${cy}" r="24"/><path d="M${cx} ${cy - 18}l6 16h-12z"/><text x="${cx}" y="${cy - 26}" text-anchor="middle">N</text><text x="${cx}" y="${cy + 38}" text-anchor="middle">S</text><text x="${cx + 34}" y="${cy + 5}" text-anchor="middle">E</text><text x="${cx - 34}" y="${cy + 5}" text-anchor="middle">W</text></g>`;
  }
  return { w: W, h: H, inner: g };
}

/* ---------- panels: a numbered picture sequence ("first, next, last") or a single scene card ---------- */
function panels(s) {
  const n = s.panels.length;
  const pw = n === 1 ? 560 : 200;
  const gap = 20;
  const top = s.title ? 52 : 20;
  const W = n * pw + (n - 1) * gap + 48;
  const ph = 250;
  const H = top + ph + 24;
  let g = "";
  s.panels.forEach((p, i) => {
    const x = 24 + i * (pw + gap);
    g += `<g class="sc-panel"><rect class="sc-card" x="${x}" y="${top}" width="${pw}" height="${ph}" rx="14"/>`;
    if (n > 1)
      g += `<circle class="sc-num" cx="${x + 24}" cy="${top + 24}" r="15"/><text class="sc-num-t" x="${x + 24}" y="${top + 30}" text-anchor="middle">${i + 1}</text>`;
    const icons = p.icons || [];
    const size = icons.length > 3 ? 42 : 54;
    const span = icons.length * size + (icons.length - 1) * 10;
    icons.forEach((ic, k) => {
      g += use(
        ic,
        x + pw / 2 - span / 2 + k * (size + 10),
        top + 46,
        size,
        `sc-ico sc-tone-ico-${k % 4}`,
      );
    });
    const lines = wrap(p.caption, n === 1 ? 52 : 19);
    g += `<text class="sc-caption" x="${x + pw / 2}" y="${top + 136}" text-anchor="middle">${tspans(lines.slice(0, 5), x + pw / 2, 21)}</text></g>`;
    if (i < n - 1)
      g += `<path class="sc-arrow" d="M${x + pw + 3} ${top + ph / 2}h${gap - 6}m-6 -6l6 6-6 6"/>`;
  });
  return { w: W, h: H, inner: g };
}

/* ---------- card: a recipe card, a lab table list, a data card — icon, name, amount per row ---------- */
function card(s) {
  const rowH = 56;
  const top = 64;
  const W = 560;
  const H = top + s.rows.length * rowH + (s.footer ? 56 : 24);
  let g = `<rect class="sc-card" x="24" y="44" width="${W - 48}" height="${H - 64}" rx="14"/>`;
  s.rows.forEach((r, i) => {
    const y = top + i * rowH;
    if (i) g += `<line class="sc-grid" x1="44" x2="${W - 44}" y1="${y}" y2="${y}"/>`;
    const a = artFor(r);
    g += `${a ? art(a, 42, y + 4, 48) : use(r.icon, 48, y + 12, 32, `sc-ico sc-tone-ico-${i % 4}`)}<text class="sc-label sc-row" x="104" y="${y + 35}">${e(r.label)}</text>`;
    if (r.value)
      g += `<text class="sc-val sc-row" x="${W - 48}" y="${y + 35}" text-anchor="end">${e(r.value)}</text>`;
  });
  if (s.footer)
    g += `<text class="sc-footer" x="${W / 2}" y="${H - 34}" text-anchor="middle">${e(s.footer)}</text>`;
  return { w: W, h: H, inner: g };
}

/* ---------- compare: two (or three) side-by-side columns with icons and short facts ---------- */
function compare(s) {
  const n = s.sides.length;
  // Three sides get narrower cards with wrapped, centered facts, so the figure keeps a readable scale.
  const narrow = n > 2;
  const cw = narrow ? 210 : 280;
  const gap = narrow ? 18 : 24;
  const top = s.title ? 52 : 20;
  const W = n * cw + (n - 1) * gap + 48;
  const factLines = (side) => (narrow ? side.lines.flatMap((l) => wrap(l, 18)) : side.lines);
  const lines = Math.max(...s.sides.map((x) => factLines(x).length));
  const H = top + 150 + lines * 30 + 28;
  let g = "";
  s.sides.forEach((side, i) => {
    const x = 24 + i * (cw + gap);
    g += `<g class="sc-side sc-side-${i}"><rect class="sc-card" x="${x}" y="${top}" width="${cw}" height="${H - top - 20}" rx="14"/><rect class="sc-side-head" x="${x}" y="${top}" width="${cw}" height="44" rx="14"/><rect class="sc-side-head" x="${x}" y="${top + 24}" width="${cw}" height="20"/><text class="sc-side-label" x="${x + cw / 2}" y="${top + 29}" text-anchor="middle">${e(side.label)}</text>`;
    const a = artFor(side);
    if (a) g += art(a, x + cw / 2 - 50, top + 44, 100);
    else {
      const icons = side.icons || [];
      const span = icons.length * 44 + (icons.length - 1) * 8;
      icons.forEach((ic, k) => {
        g += use(
          ic,
          x + cw / 2 - span / 2 + k * 52,
          top + 58,
          44,
          `sc-ico sc-tone-ico-${(k + i) % 4}`,
        );
      });
    }
    if (narrow)
      factLines(side).forEach((l, k) => {
        g += `<text class="sc-fact" x="${x + cw / 2}" y="${top + 160 + k * 30}" text-anchor="middle">${e(l)}</text>`;
      });
    else
      side.lines.forEach((l, k) => {
        g += `<text class="sc-fact" x="${x + 24}" y="${top + 160 + k * 30}"><tspan class="sc-bullet">•</tspan> ${e(l)}</text>`;
      });
    g += "</g>";
  });
  return { w: W, h: H, inner: g };
}

const KIND = { bar, map, panels, card, compare };

/** The words of a scene, for the visually hidden description list (and translation tools). */
export function sceneWords(s) {
  switch (s.kind) {
    case "bar":
      return s.bars.map((b) => `${b.label}: ${b.value}${s.unit ? ` ${s.unit}` : ""}`);
    case "map":
      return [
        ...(s.roads || []).filter((r) => r.label).map((r) => r.label),
        ...s.places.map((p) => (p.mark ? `${p.mark}: ${p.label}` : p.label)),
      ];
    case "panels":
      return s.panels.map((p, i) => (s.panels.length > 1 ? `${i + 1}. ${p.caption}` : p.caption));
    case "card":
      return [
        ...s.rows.map((r) => (r.value ? `${r.label}: ${r.value}` : r.label)),
        ...(s.footer ? [s.footer] : []),
      ];
    case "compare":
      return s.sides.map((x) => `${x.label}: ${x.lines.join("; ")}`);
    case "picture":
      return s.captions || [];
    default:
      return [];
  }
}

/** One scene as a <figure>: the SVG plus a visually hidden list of every label. `alt` is the task's visual alt. */
export function renderScene(s, alt) {
  if (s.kind === "picture") {
    const [w, h] = pictureSize(s);
    const words = sceneWords(s)
      .map((x) => `<li>${e(x)}</li>`)
      .join("");
    return `<figure class="scene scene--picture${s.crop ? " is-crop" : ""}">${s.title ? `<p class="sc-pic-title">${e(s.title)}</p>` : ""}<img class="sc-pic" src="/lp/assets/pictures/${e(pictureFile(s))}" alt="${e(alt || s.title || "")}" width="${w}" height="${h}" decoding="async"><figcaption class="visually-hidden"><ul>${words}</ul></figcaption></figure>`;
  }
  const fn = KIND[s.kind];
  if (!fn) throw new Error(`unknown scene kind: ${s.kind}`);
  const { w, h, inner } = fn(s);
  const words = sceneWords(s)
    .map((x) => `<li>${e(x)}</li>`)
    .join("");
  return `${frame(w, h, inner, alt || s.title || "", s.title, ` scene--${s.kind}`)}<figcaption class="visually-hidden"><ul>${words}</ul></figcaption></figure>`;
}
