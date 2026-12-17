// The one place to tune how the engagement layer looks, moves and sounds. Timings are milliseconds, sounds are
// [frequency Hz, start s, length s, loudness 0-1] notes. applyTokens() writes the colors and timings to the page as
// --eg-* custom properties, so engage.css and the feature sheets never hold a value of their own.
export const TOKENS = Object.freeze({
  time: { press: 110, pop: 420, shake: 380, slide: 260, burst: 720, stamp: 900, reveal: 600, bar: 700, scene: 1600 },
  ease: {
    out: "cubic-bezier(0.16, 1, 0.3, 1)",
    spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  },
  // Text pairs are 4.5:1 or better on their background (tools/access-engage.test.mjs measures them).
  color: {
    right: "#0f6b4f",
    rightSoft: "#e3f5ec",
    hint: "#8a4b08",
    hintSoft: "#fdf1dc",
    play: "#1d4f91",
    playSoft: "#e6f0fb",
    ink: "#182230",
    paper: "#ffffff",
    stage: "#0d1b2e",
    stageInk: "#ffffff",
    fox: "#d9661f",
    foxDark: "#8f3d0d",
    foxCream: "#fff3e2",
    gold: "#f2b632",
    burst: ["#f2b632", "#1fa6a2", "#d9661f", "#3f7fd1", "#7fb34a"],
    team: ["#1d4f91", "#9a3412", "#0f6b4f", "#6b21a8"],
    // The presenter stage (src/live-class/, src/presenter/): text and bars on the dark stage, 4.5:1 or better there.
    stageRaised: "#1a2d47",
    stageLine: "#48617f",
    stageSoft: "#c6d4e6",
    stageBar: "#2f6199",
    stageRight: "#8fe3bd",
    stageTeam: ["#8cc4ff", "#ffb48a", "#8fe3bd", "#f2cf5b"],
  },
  sound: {
    correct: [[523.25, 0, 0.28, 0.5], [783.99, 0.09, 0.36, 0.45]],
    incorrect: [[293.66, 0, 0.22, 0.3], [329.63, 0.12, 0.26, 0.25]],
    partial: [[392, 0, 0.26, 0.35], [440, 0.1, 0.28, 0.3]],
    streak: [[523.25, 0, 0.2, 0.4], [659.25, 0.08, 0.2, 0.4], [783.99, 0.16, 0.34, 0.45]],
    complete: [[261.63, 0, 0.5, 0.35], [392, 0.08, 0.5, 0.35], [523.25, 0.16, 0.6, 0.4], [659.25, 0.24, 0.7, 0.35]],
    tile: [[349.23, 0, 0.1, 0.25]],
    stamp: [[130.81, 0, 0.14, 0.6], [523.25, 0.14, 0.4, 0.35]],
    reveal: [[392, 0, 0.2, 0.35], [587.33, 0.1, 0.4, 0.4]],
    time: [[440, 0, 0.35, 0.4], [440, 0.45, 0.35, 0.4]],
  },
  soundLevel: 0.14,
  streakFrom: 3,
});

const kebab = (key) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Every token a stylesheet may read, as [name, value] pairs. */
export function cssVars(t = TOKENS) {
  const out = [];
  for (const [k, v] of Object.entries(t.time)) out.push([`--eg-time-${kebab(k)}`, `${v}ms`]);
  for (const [k, v] of Object.entries(t.ease)) out.push([`--eg-ease-${kebab(k)}`, v]);
  for (const [k, v] of Object.entries(t.color))
    if (Array.isArray(v)) v.forEach((c, i) => out.push([`--eg-${kebab(k)}-${i + 1}`, c]));
    else out.push([`--eg-${kebab(k)}`, v]);
  return out;
}

let applied = false;
export function applyTokens(root = globalThis.document?.documentElement) {
  if (applied || !root?.style) return;
  applied = true;
  for (const [name, value] of cssVars()) root.style.setProperty(name, value);
}
