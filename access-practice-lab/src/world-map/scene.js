// The ground under the buildings: sea, land, hills, river, paths, trees or street blocks, boats and clouds, painted
// back to front from one layout (layouts.js). Nothing here carries meaning a learner needs, so it is all aria-hidden.
import { curve, disc, inside, line, mix, oval, path, pen, poly, rect, sample, seeded } from "./draw.js";

export const DAY = { sea: ["#49c3dd", "#1b86b6"], shallow: "#8fe3e6", foam: "#f2fdfb", sand: "#f6dca0", sandDark: "#d9b673", land: "#86cc6c", land2: "#9ad97c", land3: "#6dbb5f", edge: "#4a9450", road: "#f4e0b4", roadEdge: "#cfa868", water: "#49bfe0", waterEdge: "#e9d59c", rock: "#97a9b8", snow: "#ffffff" };
export const DUSK = { sea: ["#1c5a80", "#0d2c4e"], shallow: "#2c7d98", foam: "#8fd3dc", sand: "#b59a78", sandDark: "#6f6a66", land: "#1f5358", land2: "#286468", land3: "#1a474f", edge: "#123640", road: "#33496b", roadEdge: "#172c49", water: "#2b7fa6", waterEdge: "#17404c", rock: "#4a6583", snow: "#cfe4ee" };

export const near = (x, y, pts, r) => pts.some(([a, b]) => (a - x) ** 2 + (b - y) ** 2 < r * r);

// ── things that stand on the land ────────────────────────────────────────────────────────────────────────────────
export const tree = (p, x, y, s, hue) => oval(x + 7 * s, y, 15 * s, 4.5 * s, "#0f3a3a", ` opacity="${p.night ? 0.4 : 0.2}"`) + rect(x - 2 * s, y - 12 * s, 4 * s, 12 * s, p.c("#8a5a33")) + disc(x, y - 22 * s, 14 * s, p.dk(hue, 0.2)) + disc(x - 3 * s, y - 25 * s, 10.5 * s, p.c(hue)) + disc(x - 6 * s, y - 29 * s, 4.5 * s, p.lt(hue, 0.3));
export const pine = (p, x, y, s, hue) => {
  const tier = (w, b, t) => poly([[x - w * s, y - b * s], [x, y - t * s], [x + w * s, y - b * s]], p.c(hue)) + poly([[x, y - b * s], [x, y - t * s], [x + w * s, y - b * s]], p.dk(hue, 0.26));
  return oval(x + 7 * s, y, 13 * s, 4 * s, "#0f3a3a", ` opacity="${p.night ? 0.4 : 0.2}"`) + rect(x - 2 * s, y - 8 * s, 4 * s, 8 * s, p.c("#7a4e2c")) + tier(13, 7, 27) + tier(10.5, 17, 36) + tier(7.5, 27, 45);
};
const palm = (p, x, y, s) =>
  oval(x + 9 * s, y, 15 * s, 4 * s, "#0f3a3a", ' opacity=".18"') + line(`M${x} ${y}q${3 * s} ${-20 * s} ${9 * s} ${-34 * s}`, p.c("#a5713f"), 4 * s) +
  [[-20, 2], [-14, -12], [4, -17], [20, -8], [20, 5]].map(([a, b], i) => path(`M${x + 9 * s} ${y - 34 * s}q${a * 0.5 * s} ${(b - 11) * s} ${a * s} ${b * s}q${-a * 0.45 * s} ${-5 * s} ${-a * s} ${-b * s}z`, i % 2 ? p.c("#3fa35a") : p.dk("#3fa35a", 0.2))).join("");
export const flowers = (p, x, y, s, col) => [[0, 0], [7, 3], [-6, 4], [2, 7]].map(([a, b]) => disc(x + a * s, y + b * s, 2.3 * s, p.c(col)) + disc(x + a * s, y + b * s, 0.9 * s, "#fff3c4")).join("");
const rock = (p, x, y, s) => oval(x + 4 * s, y, 12 * s, 3.5 * s, "#0f3a3a", ' opacity=".18"') + poly([[x - 9 * s, y], [x - 6 * s, y - 8 * s], [x + 1 * s, y - 11 * s], [x + 8 * s, y - 5 * s], [x + 10 * s, y]], p.c("#a9b3ba")) + poly([[x + 1 * s, y - 11 * s], [x + 8 * s, y - 5 * s], [x + 10 * s, y], [x + 2 * s, y]], p.dk("#a9b3ba", 0.25));
/** A small house for the city blocks of the coast map. */
export const house = (p, x, y, s, k) => {
  const [w, h] = [[20, 26, 18][k % 3] * s, [15, 24, 34][(k * 7) % 3] * s];
  const wall = ["#5d7f9c", "#8f6f5c", "#58808a", "#7f8a93"][k % 4];
  const roof = ["#34597c", "#9a4a34", "#2b6b74"][k % 3];
  const lit = (a, b) => rect(a, b, 4 * s, 5 * s, (Math.round(a * 3 + b) + k) % 3 ? "#ffd27a" : "#2a4668", 0.6);
  return (
    oval(x + 5 * s, y, w * 0.8, 4 * s, "#061328", ' opacity=".4"') + p.box(x - w / 2, y, w, h, 9 * s, wall, roof) + (k % 2 ? p.roof(x - w / 2, y - h, w, 8 * s, 9 * s, roof, wall, 2) : "") +
    [0.16, 0.6].map((f) => Array.from({ length: Math.floor(h / (10 * s)) }, (_, r) => lit(x - w / 2 + w * f, y - h + (4 + r * 10) * s)).join("")).join("")
  );
};
export const lamp = (x, y) => disc(x, y - 15, 13, "#ffc765", ' opacity=".2"') + disc(x, y, 9, "#ffc765", ' opacity=".14"') + line(`M${x} ${y}v-14`, "#0f2340", 2.2) + disc(x, y - 15, 3.2, "#ffe3a0");
export const mountain = (p, c, [x, y, w, h]) =>
  oval(x + 14, y + 2, w * 0.62, 12, "#0f3a3a", ' opacity=".16"') +
  poly([[x - w / 2, y], [x - w * 0.2, y - h * 0.62], [x - w * 0.12, y - h * 0.58], [x, y - h], [x + w * 0.06, y - h * 0.6], [x + w * 0.02, y - h * 0.3], [x + w * 0.1, y]], p.c(c.rock)) +
  poly([[x, y - h], [x + w * 0.18, y - h * 0.66], [x + w * 0.26, y - h * 0.5], [x + w / 2, y], [x + w * 0.1, y], [x + w * 0.02, y - h * 0.3], [x + w * 0.06, y - h * 0.6]], p.dk(c.rock, 0.36)) +
  poly([[x - w * 0.1, y - h * 0.66], [x, y - h], [x + w * 0.04, y - h * 0.68], [x - w * 0.02, y - h * 0.6], [x - w * 0.05, y - h * 0.68]], c.snow) + poly([[x, y - h], [x + w * 0.145, y - h * 0.72], [x + w * 0.1, y - h * 0.66], [x + w * 0.07, y - h * 0.72], [x + w * 0.04, y - h * 0.68]], mix(c.snow, "#7fa6c9", 0.5));
export const hill = (c, [x, y, w, h]) => path(`M${x - w} ${y}q${w * 0.35} ${-h * 1.5} ${w} ${-h}t${w} ${h}q${-w} ${h * 0.35} ${-2 * w} 0z`, c.land2) + path(`M${x + w * 0.12} ${y - h * 0.97}q${w * 0.5} ${h * 0.12} ${w * 0.88} ${h * 0.97}q${-w * 0.4} ${h * 0.2} ${-w * 0.9} ${h * 0.16}q${w * 0.4} ${-h * 0.6} ${w * 0.02} ${-h * 1.13}z`, c.land3) + line(`M${x - w * 0.7} ${y - h * 0.36}q${w * 0.2} ${-h * 0.5} ${w * 0.5} ${-h * 0.5}`, mix(c.land2, "#ffffff", 0.3), 4);
const bridge = (p, [x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${oval(0, 13, 34, 7, "#0f3a3a", ' opacity=".2"')}${path("M-34 10q34-20 68 0v7q-34-18-68 0z", p.dk("#b07a45", 0.25))}${path("M-34-9q34-20 68 0v19q-34-20-68 0z", p.c("#d19a5c"))}${line("M-24-13v19M-12-17v19M0-18v19M12-17v19M24-13v19", p.dk("#d19a5c", 0.18), 1.8)}${line("M-34-13q34-20 68 0", p.c("#8d5a34"), 3.4)}${line("M-34 9q34-20 68 0", p.c("#8d5a34"), 3.4)}</g>`;

// ── things on the water and in the sky ───────────────────────────────────────────────────────────────────────────
const boat = (p, [x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><g>${oval(2, 6, 30, 5, "#0a3f5c", ' opacity=".28"')}${line("M0 0V-44", p.c("#7a4a22"), 3)}${path("M3-44q22 14 20 36H3z", p.c("#ffffff"))}${path("M-3-38Q-18-22-18-8H-3z", p.c("#e0533b"))}${path("M-26-4h54q-6 13-14 13h-28q-8 0-12-13z", p.c("#1d4f91"))}${path("M6-4h22q-6 13-14 13H6z", p.dk("#1d4f91", 0.3))}</g></g>`;
const whale = (p, [x, y]) => `<g transform="translate(${x} ${y})"><g>${path("M-46 4q6-34 42-34 34 0 44 26 10-2 12-18 8 2 14-4 0 22-18 32-10 8-22 8h-48q-22 0-24-10z", p.c("#2c6f9e"))}${path("M-46 4q2 10 24 10h48q12 0 22-8-40 4-60-2-18 8-34 0z", p.c("#d8edf5"))}${disc(-24, -8, 2.800, "#12283f")}${line("M-8-34q-2-14-14-16M-8-34q2-14 14-16M-8-34v-12", "#ffffff", 3.4)}</g></g>`;
const islet = (p, c, [x, y, s]) => path(curve([[x - 40 * s, y], [x - 10 * s, y - 16 * s], [x + 30 * s, y - 10 * s], [x + 42 * s, y + 6 * s], [x, y + 16 * s]], true), c.sand, ` stroke="${c.shallow}" stroke-width="${16 * s}"`) + path(curve([[x - 24 * s, y], [x, y - 10 * s], [x + 24 * s, y - 4 * s], [x + 4 * s, y + 7 * s]], true), c.land) + palm(p, x - 4, y + 2, 0.9 * s) + rock(p, x + 18 * s, y + 4, 0.6);
const compass = (night, [x, y, r]) => {
  const [a, b] = night ? ["#ffd27a", "#4a6f93"] : ["#ffffff", "#15618c"];
  const star = (len, rot, f, g) => `<g transform="rotate(${rot})">${[0, 90, 180, 270].map((q) => `<g transform="rotate(${q})">${poly([[0, 0], [0, -len], [len * 0.2, -len * 0.2]], f)}${poly([[0, 0], [0, -len], [-len * 0.2, -len * 0.2]], g)}</g>`).join("")}</g>`;
  return `<g transform="translate(${x} ${y})" opacity=".95"><circle r="${r * 0.72}" fill="none" stroke="${a}" stroke-width="2.6" opacity=".7"/><circle r="${r * 0.6}" fill="none" stroke="${a}" stroke-width="1.2" opacity=".6"/>${star(r * 0.56, 45, b, a)}${star(r, 0, a, b)}${disc(0, 0, r * 0.1, "#e0533b")}</g>`;
};
const cloud = ([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="26" cy="74" rx="62" ry="11" fill="#0f3a5a" opacity=".13"/><path d="M-62 18q-4-22 20-24 8-26 36-20 22-18 40 4 28-4 30 20 14 6 8 20z" fill="#fff"/><path d="M-62 18q18-4 34-2 24-12 46 0 26-10 54 2H-62z" fill="#d3e8f3"/></g>`;

const sky = (L) => {
  const r = seeded(5);
  const stars = Array.from({ length: Math.round(L.w / 26) }, () => disc(r() * L.w, r() * 92, 0.9 + r() * 1.5, "#f3f8ff", ` opacity="${(0.4 + r() * 0.6).toFixed(2)}"`)).join("");
  let towers = "";
  for (let x = -20, k = 0; x < L.w + 20; k++) {
    const w = 18 + r() * 30;
    const h = 18 + r() * 62 * (0.5 + 0.5 * Math.sin(x / 160));
    towers += rect(x, 158 - h, w, h, k % 2 ? "#17405f" : "#1d4b6b");
    for (let q = 0; q < h / 14; q++) if (r() > 0.35) towers += rect(x + 4 + r() * (w - 12), 156 - h + 5 + q * 12, 3.4, 4.4, "#ffd27a");
    x += w + r() * 10;
  }
  const moon = L.w > 1000 ? L.w - 210 : L.w - 130;
  return `${rect(0, 0, L.w, 156, "url(#wmSky)")}${stars}${disc(moon, 56, 44, "#fff1c9", ' opacity=".14"')}${disc(moon, 56, 30, "#fff1c9")}${disc(moon - 9, 48, 5, "#e9d7a4")}${disc(moon + 8, 62, 7, "#e9d7a4")}${disc(moon + 10, 44, 3, "#e9d7a4")}${path(`M0 156${Array.from({ length: Math.ceil(L.w / 200) + 1 }, (_, i) => `q50 ${-34 - (i % 3) * 14} 100-14t100 14`).join("")}V158H0z`, "#245f7a")}${towers}`;
};

/**
 * The backdrop for one layout as two SVG strings: `ground` never moves, and `water` (waves, boats, the whale) is its own
 * layer, so the browser can slide it without painting the land again.
 */
export function sceneSVG(theme, L) {
  const p = pen(theme.night);
  const c = theme.night ? DUSK : DAY;
  const r = seeded(L.seed);
  const ring = sample(L.land, true);
  const land = curve(L.land, true);
  const roads = L.paths.map((pts) => ({ d: curve(pts), pts: sample(pts) }));
  const river = L.river ? sample(L.river) : [];
  const ways = [...roads.flatMap((x) => x.pts)];
  const [tw, th] = L.tag;
  const places = Object.entries(L.at).map(([, at]) => at);
  const blocked = (x, y) =>
    places.some(([a, b]) => (Math.abs(x - a) < L.art * 0.5 + 8 && y > b - L.art * 0.72 && y < b + 16) || (Math.abs(x - a) < tw / 2 + 12 && y > b - 4 && y < b + th + 34)) ||
    near(x, y, ways, 24) || near(x, y - 12, ways, 22) || near(x, y, river, 30) || (L.lake && Math.abs(x - L.lake[0]) < L.lake[2] + 20 && Math.abs(y - L.lake[1]) < L.lake[3] + 22) || L.mountains.some(([a, b, w, h]) => Math.abs(x - a) < w * 0.45 && y > b - h && y < b + 4);

  const things = [];
  for (let i = 0; i < L.plants * 6 && things.length < L.plants; i++) {
    const [x, y] = [r() * L.w, (L.horizon || 0) + 14 + r() * (L.h - (L.horizon || 0) - 14)];
    const k = r();
    if (!inside([x, y], ring) || blocked(x, y) || near(x, y, things.map((t) => t.at), theme.night ? 25 : 17)) continue;
    const shore = near(x, y, ring, 34);
    const s = 0.72 + r() * 0.42;
    const grove = Math.sin(x / 90) + Math.cos(y / 70);
    let svg;
    if (theme.night) svg = shore && !L.horizon ? rock(p, x, y, s) : grove > 0.25 ? (k > 0.5 ? pine(p, x, y, s, "#2f8a72") : tree(p, x, y, s, "#3f9a72")) : k > 0.2 ? house(p, x, y, s * 1.05, Math.floor(r() * 12)) : tree(p, x, y, s, "#3f9a72");
    else if (shore) svg = k > 0.62 ? palm(p, x, y, s) : k > 0.4 ? rock(p, x, y, s * 0.8) : "";
    else if (k < 0.16) svg = flowers(p, x, y, s, ["#ffffff", "#ffd45e", "#f08a3c"][i % 3]);
    else if (k < 0.2) svg = rock(p, x, y, s * 0.8);
    else svg = grove > 0.1 && y < L.h * 0.6 ? pine(p, x, y, s, "#3a9a63") : tree(p, x, y, s, ["#4fae55", "#62bd57", "#3f9f5c"][i % 3]);
    things.push({ at: [x, y], svg });
  }
  const lamps = theme.night ? roads.flatMap((w) => w.pts.filter((_, i) => i % 5 === 2)).filter(([x, y]) => x > 8 && x < L.w - 8 && !places.some(([a, b]) => Math.abs(x - a) < tw / 2 + 4 && y > b - 20 && y < b + th + 24) && !near(x, y, river, 34)).map(([x, y]) => ({ at: [x, y - 15], svg: lamp(x, y - 15) })) : [];
  const standing = [...things, ...lamps, ...L.mountains.map((m) => ({ at: [m[0], m[1]], svg: mountain(p, c, m) }))].sort((a, b) => a.at[1] - b.at[1]);

  let waves = "";
  for (let i = 0; i < (L.w * L.h) / 15000; i++) {
    const [x, y] = [r() * L.w, (L.horizon || 0) + r() * (L.h - (L.horizon || 0))];
    if (inside([x, y], ring) || near(x, y, ring, 52)) continue;
    waves += `M${Math.round(x)} ${Math.round(y)}q8-7 16 0t16 0`;
  }
  // Solid ground under each building, so nothing floats on the paths or the water.
  const pools = theme.night ? places.map(([x, y]) => oval(x, y - 6, L.art * 0.74, L.art * 0.3, "url(#wmPool)")).join("") : "";
  const plaza = Object.entries(L.at).filter(([id]) => id !== "adventure-worlds").map(([, [x, y]]) => oval(x + 4, y + 2, L.art * 0.53, L.art * 0.13, theme.night ? "#2f5f6c" : "#b7e39a") + oval(x + 4, y + 1, L.art * 0.47, L.art * 0.105, theme.night ? "#3a6f79" : "#c8ecab")).join("");
  const moonlight = theme.night ? Array.from({ length: 9 }, (_, i) => line(`M${L.w - 190 - (i % 3) * 22} ${L.h - 330 + i * 36}h${40 + ((i * 37) % 60)}`, "#ffe6a8", 3, ' opacity=".35"')).join("") : "";
  const S = (d, stroke, w, more) => line(d, stroke, w, more);
  const frame = (cls, inner) => `<svg class="${cls}" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true" focusable="false" preserveAspectRatio="none">${inner}</svg>`;
  const water = frame("wm-water", S(waves || "M0 0", theme.night ? "#5fa5c0" : "#c9f1f5", 2.6, ' opacity=".75"') + L.sea.boats.map((b) => boat(p, b)).join("") + (L.sea.whale ? whale(p, L.sea.whale) : ""));
  const ground = frame("wm-scene", `
<defs><linearGradient id="wmSea" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${c.sea[0]}"/><stop offset="1" stop-color="${c.sea[1]}"/></linearGradient><linearGradient id="wmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2748"/><stop offset=".55" stop-color="#2a6688"/><stop offset=".85" stop-color="#f0a35e"/></linearGradient><radialGradient id="wmPool"><stop offset="0" stop-color="#ffc765" stop-opacity=".42"/><stop offset="1" stop-color="#ffc765" stop-opacity="0"/></radialGradient></defs>
${rect(0, 0, L.w, L.h, "url(#wmSea)")}
${moonlight}
${path(land, "none", ` stroke="${c.shallow}" stroke-width="84" opacity=".45" stroke-linejoin="round"`)}${path(land, "none", ` stroke="${c.shallow}" stroke-width="54" opacity=".7" stroke-linejoin="round"`)}${path(land, "none", ` stroke="${c.foam}" stroke-width="36" opacity=".85" stroke-linejoin="round"`)}
<g transform="translate(0 9)">${path(land, c.sandDark, ` stroke="${c.sandDark}" stroke-width="26" stroke-linejoin="round"`)}</g>${path(land, c.sand, ` stroke="${c.sand}" stroke-width="26" stroke-linejoin="round"`)}
<clipPath id="wmLand"><path d="${land}"/></clipPath><g transform="translate(0 5)">${path(land, c.edge)}</g>${path(land, c.land)}
<g clip-path="url(#wmLand)">${Array.from({ length: Math.round((L.w * L.h) / 70000) }, () => oval(r() * L.w, r() * L.h, 70 + r() * 110, 26 + r() * 44, r() > 0.5 ? c.land2 : c.land3, ' opacity=".5"')).join("")}${L.hills.map((h) => hill(c, h)).join("")}${L.river ? S(curve(L.river), c.waterEdge, 40) : ""}</g>
${L.river ? oval(L.river.at(-1)[0], L.river.at(-1)[1], 34, 15, c.shallow) + S(curve(L.river), c.water, 29) + S(curve(L.river.map(([x, y]) => [x - 4, y])), mix(c.water, "#ffffff", 0.45), 3.4, ' stroke-dasharray="26 34"') : ""}${L.horizon ? sky(L) : ""}
${L.lake ? oval(L.lake[0], L.lake[1] + 4, L.lake[2] + 9, L.lake[3] + 8, c.waterEdge) + oval(...L.lake, c.water) + S(`M${L.lake[0] - 50} ${L.lake[1] - 8}q10-7 20 0t20 0M${L.lake[0] + 6} ${L.lake[1] + 10}q10-7 20 0t20 0`, "#d8f5fb", 2.6) : ""}
${roads.map((w) => S(w.d, c.roadEdge, theme.night ? 31 : 25)).join("")}${roads.map((w) => S(w.d, c.road, theme.night ? 24 : 17)).join("")}${roads.map((w) => S(w.d, theme.night ? "#ffd27a" : "#ffffff", theme.night ? 2.2 : 3, ` stroke-dasharray="${theme.night ? "12 16" : "2 15"}" opacity="${theme.night ? 0.75 : 0.95}"`)).join("")}
${L.bridges.map((b) => bridge(p, b)).join("")}${pools}${plaza}
${L.sea.islets.map((i) => islet(p, c, i)).join("")}${standing.map((t) => t.svg).join("")}
${L.sea.compass ? compass(theme.night, L.sea.compass) : ""}`);
  return { ground, water };
}

export const cloudsSVG = (L) => (L.clouds.length ? `<svg class="wm-sky" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true" focusable="false" preserveAspectRatio="none">${L.clouds.map(cloud).join("")}</svg>` : "");
