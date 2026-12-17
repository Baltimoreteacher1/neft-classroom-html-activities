// The Road to ACCESS drawn as a winding road with one stop a week (flag world_map). views/road.js owns the page; this
// file draws the path and its twelve stops. Every stop is a link, whatever its state (road-state.js).
import { applyTokens } from "../engage/tokens.js";
import { ensureStylesheet, formatDate, html, icon, raw } from "../util.js";
import { buildingSVG } from "./buildings.js";
import { curve, line, oval, path, pen, rect, sample, seeded } from "./draw.js";
import { DAY, DUSK, flowers, hill, house, mountain, near, pine, tree } from "./scene.js";

/** Stops per row by room: a phone gets one zigzag column, a tablet rows of three, a wide page rows of four. */
export const columnsFor = (width) => (width < 640 ? 1 : width < 1000 ? 3 : 4);

/** The stops and the size of the sheet for `count` weeks. The road runs left to right, then back, like a board game. */
export function roadLayout(count, cols) {
  if (cols === 1) return { w: 360, h: 222 + count * 122, stops: Array.from({ length: count }, (_, i) => [i % 2 ? 262 : 98, 150 + i * 122]) };
  const w = cols === 3 ? 790 : 1140;
  const pitch = 224;
  const stops = Array.from({ length: count }, (_, i) => {
    const r = Math.floor(i / cols);
    const k = r % 2 ? cols - 1 - (i % cols) : i % cols;
    return [w / cols / 2 + (k * w) / cols + (cols === 4 ? 16 : 0), 176 + r * pitch + (k % 2 ? -22 : 14)];
  });
  return { w, h: 176 + Math.ceil(count / cols) * pitch - 20, stops };
}

function sceneSVG(L, cols, night, reached) {
  const p = pen(night);
  const c = night ? DUSK : DAY;
  const r = seeded(cols * 17 + 3);
  const first = L.stops[0];
  const road = cols === 1 ? [[40, 40], ...L.stops, [L.w / 2, L.h + 30]] : [[-30, first[1] + 10], ...L.stops.flatMap((s, i) => {
    const next = L.stops[i + 1];
    // A turn at the end of a row swings out to the edge before it comes back.
    return next && next[1] - s[1] > 150 ? [s, [s[0] + (s[0] > L.w / 2 ? 1 : -1) * (L.w / cols / 2 - 22), (s[1] + next[1]) / 2]] : [s];
  })];
  const pts = sample(road, false, 14);
  const far = reached > 0 ? pts.slice(0, pts.findIndex(([x, y]) => Math.hypot(x - L.stops[reached - 1][0], y - L.stops[reached - 1][1]) < 1) + 1) : [];
  const d = curve(road);
  const peaks = cols === 1 ? [[300, 96, 100, 84]] : [[L.w * 0.36, 108, 130, 100], [L.w * 0.43, 112, 90, 66], [L.w * 0.8, 104, 110, 84]];
  const taken = (x, y) => near(x, y, pts, 30) || near(x, y - 14, pts, 26) || L.stops.some(([a, b]) => Math.abs(x - a) < 104 && y > b - 44 && y < b + 142) || peaks.some(([a, b, w, h]) => Math.abs(x - a) < w / 2 && y > b - h && y < b + 6);
  const things = peaks.map((m) => [m[1], mountain(p, c, m)]);
  const spots = [];
  for (let i = 0; i < 900 && spots.length < (L.w * L.h) / 5200; i++) {
    const [x, y, k, s] = [r() * L.w, 84 + r() * (L.h - 90), r(), 0.7 + r() * 0.4];
    if (taken(x, y) || near(x, y, spots, 20)) continue;
    spots.push([x, y]);
    things.push([y, night ? (k > 0.55 ? house(p, x, y, s, Math.floor(k * 40)) : k > 0.3 ? pine(p, x, y, s, "#2f8a72") : tree(p, x, y, s, "#3f9a72")) : k < 0.2 ? flowers(p, x, y, s * 1.1, ["#ffffff", "#ffd45e", "#f08a3c"][i % 3]) : k > 0.6 ? pine(p, x, y, s, "#3a9a63") : tree(p, x, y, s, ["#4fae55", "#62bd57"][i % 2])]);
  }
  things.sort((a, b) => a[0] - b[0]);
  const skyline = `M0 78${Array.from({ length: Math.ceil(L.w / 160) }, (_, i) => `q40 ${-22 - (i % 3) * 9} 80-6t80 6`).join("")}V130H0z`;
  return `<svg class="rp-scene" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true" focusable="false" preserveAspectRatio="none">
<defs><linearGradient id="rpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night ? "#0f2748" : "#7fd0ec"}"/><stop offset="1" stop-color="${night ? "#f0a35e" : "#dff5fb"}"/></linearGradient></defs>
${rect(0, 0, L.w, L.h, c.land)}${rect(0, 0, L.w, 84, "url(#rpSky)")}${path(skyline, night ? "#24566a" : "#a8dc95")}${rect(0, 92, L.w, 60, c.land)}
${Array.from({ length: Math.round(L.h / 70) }, () => oval(r() * L.w, 130 + r() * L.h, 60 + r() * 110, 24 + r() * 34, r() > 0.5 ? c.land2 : c.land3, ' opacity=".5"')).join("")}${hill(c, [L.w * 0.1, 118, 80, 36])}${hill(c, [L.w * 0.62, 116, 100, 40])}
${line(d, c.roadEdge, 42)}${line(d, c.road, 33)}${far.length > 1 ? line(curve(far.filter((_, i) => i % 2 === 0 || i === far.length - 1)), night ? "#f2b632" : "#f2a51f", 33) : ""}${line(d, night ? "#e8f1fa" : "#ffffff", 3.4, ' stroke-dasharray="10 15"')}
${things.map((t) => t[1]).join("")}</svg>`;
}

const WORDS = {
  done: ["Finished", "Terminada"],
  now: ["This week", "Esta semana"],
  open: ["Ready to start", "Lista para empezar"],
  ahead: ["Look ahead", "Mira lo que viene"],
};

/** The path as an ordered list of links. `href(week)` gives a stop's address, `focusN` is the week open below. */
export async function roadPathHTML(I, { states, focusN, band, width, href }) {
  applyTokens();
  await ensureStylesheet("road-path.css");
  const cols = columnsFor(width);
  const L = roadLayout(states.length, cols);
  const night = band === "6-8";
  const reached = states.reduce((n, s, i) => (s.done || s.isNow ? i + 1 : n), 0);
  const pct = (v) => `${Math.round(v * 1e4) / 100}%`;
  return html`<div class="rp is-cols-${cols}${night ? " is-night" : ""}" data-road-path data-cols="${cols}" style="aspect-ratio:${L.w}/${L.h}">
    ${raw(sceneSVG(L, cols, night, reached))}
    <span class="rp-gate" aria-hidden="true">${raw(buildingSVG("road", night))}</span>
    <ol class="rp-stops">
      ${states.map(({ week: w, done, isNow, state }, i) => {
        const [x, y] = L.stops[i];
        return html`<li class="rp-stop is-${state}${done ? " is-done" : ""}${w.n === focusN ? " is-picked" : ""}" style="left:${pct(x / L.w)};top:${pct(y / L.h)}">
          <a href="${href(w)}" aria-current="${w.n === focusN ? "step" : "false"}" data-road-week="${w.n}">
            <span class="rp-medal" aria-hidden="true"><span class="rp-n">${w.n}</span>${done ? html`<span class="rp-stamp">${icon("check")}</span>` : ""}</span>
            <span class="rp-card">
              <strong>${I.T(`Week ${w.n}`, `Semana ${w.n}`)}</strong>
              <span class="rp-theme" lang="en">${w.theme}</span>
              <span class="rp-state">${isNow ? I.T(...WORDS.now) : done ? I.T(...WORDS.done) : I.T(...WORDS[state])}${isNow && done ? html` · ${I.T(...WORDS.done)}` : state === "ahead" ? html` <span class="rp-date">${formatDate(w.start)}</span>` : ""}</span>
            </span>
          </a>
        </li>`;
      })}
    </ol>
  </div>`;
}

/** Draws the page again when the window moves to another number of columns. */
export function watchWidth(el, width, redraw) {
  const onResize = () => {
    if (!el.isConnected) return removeEventListener("resize", onResize);
    if (columnsFor(width()) !== Number(el.dataset.cols)) {
      removeEventListener("resize", onResize);
      redraw();
    }
  };
  addEventListener("resize", onResize);
}
