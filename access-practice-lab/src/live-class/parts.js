// Pictures shared by the presenter screen and the setup page: the class sky, team shapes and the timer.
import { html, raw } from "../util.js";

/** Team name and shape. The shape and the word carry the team; the color only repeats it. */
export const TEAMS = Object.freeze({
  circle: { name: ["Circles", "Círculos"], path: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z" },
  triangle: { name: ["Triangles", "Triángulos"], path: "M12 2 23 21H1z" },
  square: { name: ["Squares", "Cuadrados"], path: "M3 3h18v18H3z" },
  star: { name: ["Stars", "Estrellas"], path: "m12 1 3.2 7.2 7.8.8-5.9 5.2 1.7 7.8L12 18l-6.8 4 1.7-7.8L1 9l7.8-.8z" },
});
export const shape = (team) => raw(`<svg class="lv-shape lv-team-${team}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${TEAMS[team]?.path || ""}"/></svg>`);

// The class sky: a fox drawn in stars. Each answer lights the next star, so the class finishes one picture together.
const STARS = [
  [60, 30], [86, 74], [104, 96], [136, 96], [154, 74], [180, 30], [192, 84], [184, 120], [160, 152], [120, 176], [80, 152], [56, 120], [48, 84],
  [94, 120], [146, 120], [120, 146], [72, 52], [168, 52], [76, 112], [164, 112], [104, 134], [136, 134], [100, 164], [140, 164],
];
const LINES = [[0, 16], [16, 1], [1, 2], [2, 3], [3, 4], [4, 17], [17, 5], [5, 6], [6, 7], [7, 8], [8, 23], [23, 9], [9, 22], [22, 10], [10, 11], [11, 12], [12, 0], [11, 18], [18, 20], [20, 15], [15, 21], [21, 19], [19, 7]];
// The order the stars light in: around the face first, then the eyes and nose.
const ORDER = [0, 16, 1, 2, 3, 4, 17, 5, 6, 7, 8, 23, 9, 22, 10, 11, 12, 18, 20, 15, 21, 19, 13, 14];
const DUST = [[16, 22], [30, 170], [222, 22], [214, 168], [120, 18], [14, 110], [226, 112], [202, 60], [34, 56], [120, 62]];
const spark = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`;

/** How many of the sky's stars are lit for `answered` of `total`. The last star waits for the last answer. */
export const litStars = (answered, total) => (!total || !answered ? 0 : answered >= total ? STARS.length : Math.min(STARS.length - 1, Math.max(1, Math.floor((STARS.length * answered) / total))));

export function skySVG() {
  return `<svg class="lv-sky-art" viewBox="0 0 240 194" aria-hidden="true" focusable="false">
    ${DUST.map(([x, y], i) => `<circle class="lv-dust" cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.5}"/>`).join("")}
    ${LINES.map(([a, b]) => `<path class="lv-link" data-a="${ORDER.indexOf(a)}" data-b="${ORDER.indexOf(b)}" d="M${STARS[a].join(" ")}L${STARS[b].join(" ")}"/>`).join("")}
    ${ORDER.map((s, i) => `<path class="lv-star" data-n="${i}" d="${spark(...STARS[s], s === 13 || s === 14 || s === 15 ? 11 : 8.5)}"/>`).join("")}</svg>`;
}

/** Lights the first `lit` stars and the lines between them. Returns the stars that just came on. */
export function lightSky(root, lit) {
  const fresh = [];
  for (const star of root?.querySelectorAll(".lv-star") || []) {
    const on = Number(star.dataset.n) < lit;
    if (on && !star.classList.contains("is-lit")) fresh.push(star);
    star.classList.toggle("is-lit", on);
  }
  for (const line of root?.querySelectorAll(".lv-link") || []) line.classList.toggle("is-lit", Number(line.dataset.a) < lit && Number(line.dataset.b) < lit);
  return fresh;
}

/** The timer: a disc that shrinks as time passes, with the seconds in words for everyone who cannot see it. */
export const timerHTML = (cls = "") =>
  html`<div class="lv-timer ${cls}" data-timer hidden><span class="lv-timer-disc" aria-hidden="true"><i></i></span><span class="lv-timer-n" data-timer-n></span></div>`;

export function paintTimer(root, timer, nowMs) {
  const box = root?.querySelector("[data-timer]");
  if (!box) return 0;
  box.hidden = !timer;
  if (!timer) return 0;
  const left = Math.max(0, Math.ceil((timer.endsAt - nowMs) / 1000));
  box.style.setProperty("--left", String(Math.min(1, Math.max(0, (timer.endsAt - nowMs) / (timer.total * 1000)))));
  const n = box.querySelector("[data-timer-n]");
  const text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  if (n.textContent !== text) n.textContent = text;
  return left;
}
