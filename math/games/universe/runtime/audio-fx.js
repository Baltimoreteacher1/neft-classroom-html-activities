// Sound effects as data: every one has a transient, a body and a tail, and those that
// ring are tuned to the chord the music is on. Pure: a recipe returns a list of layers;
// audio.js plays them.
//
// A layer: { v: voice, m: midi (or none), t: start, d: seconds held, g: gain, r: release,
//            rate: [from, to, seconds] pitch glide, f: [type, from, to, seconds, Q] filter }
//
// `x` in a recipe: { amount, near(midi) -> chord tone, home(midi) -> tonic-chord tone,
//                    open(midi) -> hanging-chord tone, r() -> 0..1, land -> seconds to the downbeat, opt }

const n = (v, m, t, d, g, more) => ({ v, m, t, d, g, ...more });
const air = (t, d, g, type, f0, f1, q = 0.8, r = 0.1, attack = 0.02) => ({ v: "hiss", t, d, g: g * 2.2, r, attack, f: [type, f0, f1, d + r, q] });

/** What the ground is made of: [heel layers, toe layers, sparkle]. */
export const SURFACES = {
  metal: (x) => [n("metal", 58 + x.r() * 3, 0, 0.14, 0.1, { r: 0.12, f: ["lowpass", 2600, 900, 0.2] }), n("thud", 0, 0, 0.1, 0.16)],
  wood: (x) => [n("wood", 50 + x.r() * 4, 0, 0.2, 0.3, { f: ["lowpass", 2400, 700, 0.2] }), n("thud", 0, 0, 0.1, 0.12)],
  stone: () => [n("click", 0, 0, 0.05, 0.2, { f: ["lowpass", 3200, 1200, 0.05] }), n("thud", 0, 0, 0.1, 0.2), air(0.01, 0.03, 0.06, "bandpass", 1700, 900, 1, 0.05)],
  grass: () => [air(0, 0.05, 0.13, "bandpass", 2600, 1500, 0.7, 0.09), n("thud", 0, 0, 0.08, 0.09)],
  gravel: (x) => [n("crackle", 0, 0, 0.09, 0.2, { rate: [0.9 + x.r() * 0.3], f: ["bandpass", 2200, 1400, 0.1, 0.7] }), n("thud", 0, 0, 0.08, 0.1)],
  felt: () => [n("thud", 0, 0, 0.1, 0.13, { f: ["lowpass", 420, 200, 0.12] }), air(0, 0.03, 0.03, "lowpass", 900, 400, 0.5, 0.05)],
  glass: (x) => [n("glass", x.near(84), 0, 0.12, 0.07, { r: 0.25 }), n("click", 0, 0, 0.05, 0.12)],
  water: (x) => [n("bubbles", 0, 0, 0.16, 0.2, { rate: [1.2 + x.r() * 0.4], r: 0.12 }), air(0, 0.05, 0.1, "bandpass", 1500, 700, 0.7, 0.1)],
  paper: () => [n("crackle", 0, 0, 0.1, 0.12, { rate: [1.3] }), n("thud", 0, 0, 0.08, 0.07)],
};

export const RECIPES = {
  // ---- moving
  step: (x) => (SURFACES[x.opt.surface] || SURFACES.stone)(x),
  jump: (x) => [
    air(0, 0.07, 0.12, "bandpass", 700, 1900, 0.9, 0.09),
    n("reed", x.near(62), 0, 0.09, 0.09, { attack: 0.012, r: 0.08, rate: [0.8, 1.26, 0.12], f: ["lowpass", 900, 1800, 0.1] }),
    n("thud", 0, 0, 0.06, 0.08),
  ],
  land: (x) => [
    n("thud", 0, 0, 0.25, 0.2 + 0.4 * x.amount, { rate: [1.15 - 0.25 * x.amount] }),
    n("click", 0, 0, 0.05, 0.1),
    air(0.01, 0.05, 0.05 + 0.09 * x.amount, "bandpass", 1100, 420, 0.7, 0.16),
  ],
  heavy: (x) => [
    n("thud", 0, 0, 0.5, 0.85, { rate: [0.72] }),
    n("wood", 33, 0.004, 0.35, 0.4, { f: ["lowpass", 1400, 300, 0.3] }),
    n("metal", x.near(41), 0.01, 0.5, 0.11, { r: 0.6, f: ["lowpass", 1500, 400, 0.8] }),
    air(0.03, 0.18, 0.16, "bandpass", 700, 260, 0.6, 0.5, 0.04),
    n("crackle", 0, 0.09, 0.4, 0.12, { rate: [0.7] }),
  ],
  dash: () => [air(0, 0.12, 0.3, "bandpass", 700, 3000, 0.9, 0.18, 0.03), n("thud", 0, 0, 0.1, 0.13, { rate: [1.3] })],
  whoosh: (x) => {
    const s = { small: 0.45, medium: 0.75, large: 1.3 }[x.opt.size] || x.opt.size || 0.35 + x.amount * 0.4;
    return [
      air(0, 0.16 * s, 0.24, "bandpass", 500 / s, 1900 / s, 1.1, 0.3 * s, 0.13 * s),
      air(0.05 * s, 0.12 * s, 0.14, "lowpass", 300, 700 / s, 0.7, 0.34 * s, 0.12 * s),
    ];
  },
  // ---- small controls
  tick: (x) => [n("click", 0, 0, 0.05, 0.2), n("wood", x.near(84), 0, 0.05, 0.07, { r: 0.05 })],
  open: (x) => [
    n("wood", 55, 0, 0.12, 0.14),
    air(0, 0.08, 0.05, "bandpass", 900, 2200, 0.8, 0.12),
    n("marimba", x.near(67), 0.02, 0.25, 0.2, { r: 0.3 }),
    n("marimba", x.near(74), 0.1, 0.35, 0.18, { r: 0.4 }),
  ],
  close: (x) => [n("marimba", x.near(72), 0, 0.2, 0.17, { r: 0.3 }), n("marimba", x.near(65), 0.08, 0.3, 0.18, { r: 0.4 }), n("wood", 50, 0.1, 0.15, 0.2)],
  talk: (x) => {
    const m = x.near(70 + Math.round(x.r() * 5));
    return [
      n("reed", m, 0, 0.05, 0.13, { attack: 0.012, r: 0.05, rate: [0.94, 1.06, 0.06], f: ["bandpass", 900, 1500, 0.07, 1.2] }),
      n("reed", m + 2, 0.095, 0.06, 0.12, { attack: 0.012, r: 0.07, rate: [1.06, 0.98, 0.07], f: ["bandpass", 1400, 1000, 0.08, 1.2] }),
    ];
  },
  pickup: (x) => [n("click", 0, 0, 0.05, 0.08), n("glass", x.near(79), 0, 0.2, 0.17, { r: 0.4 }), n("glass", x.near(86), 0.065, 0.3, 0.15, { r: 0.7 })],
  lock: (x) => [
    n("click", 0, 0, 0.05, 0.28),
    n("wood", 43, 0.012, 0.25, 0.42, { f: ["lowpass", 2600, 600, 0.2] }),
    n("metal", x.near(69), 0.02, 0.18, 0.1, { r: 0.35, f: ["lowpass", 5000, 1200, 0.4] }),
    n("thud", 0, 0.01, 0.2, 0.26),
  ],
  // ---- machines and matter
  power: (x) => [
    n("thud", 0, 0, 0.2, 0.3),
    { v: "motor", t: 0, d: 0.75, g: 0.22, r: 0.35, attack: 0.12, rate: [0.5, 1, 0.6], f: ["lowpass", 260, 1500, 0.7] },
    n("round", x.near(43), 0.04, 0.8, 0.2, { attack: 0.2, r: 0.4 }),
    n("vibes", x.near(62), 0.34, 0.4, 0.13, { r: 0.6 }),
    n("vibes", x.near(69), 0.46, 0.5, 0.12, { r: 0.8 }),
  ],
  brake: () => [
    n("metal", 74, 0, 0.12, 0.05, { r: 0.2 }),
    air(0, 0.22, 0.2, "bandpass", 3000, 1500, 1.4, 0.3, 0.02),
    n("motor", 0, 0, 0.16, 0.12, { r: 0.22, rate: [0.8, 0.4, 0.35], f: ["lowpass", 700, 220, 0.35] }),
    n("thud", 0, 0.27, 0.15, 0.18),
  ],
  steam: () => [air(0, 0.35, 0.22, "bandpass", 3800, 1800, 0.6, 0.6, 0.03), air(0, 0.2, 0.08, "lowpass", 600, 200, 0.6, 0.4, 0.03)],
  whistle: (x) => {
    const a = x.near(74);
    return [a, x.near(a + 4), x.near(a + 8)].map((m, i) =>
      n("flute", m, i * 0.012, 0.34, 0.12, { attack: 0.05, r: 0.28, rate: [0.965, 1, 0.09] }),
    ).concat(air(0, 0.3, 0.05, "bandpass", 2200, 2600, 1, 0.2, 0.03));
  },
  pour: () => [
    n("bubbles", 0, 0, 0.95, 0.42, { attack: 0.06, r: 0.3, rate: [0.85, 1.35, 1.1] }),
    air(0, 0.8, 0.08, "bandpass", 1000, 2300, 1.2, 0.3, 0.12),
  ],
  splash: () => [n("bubbles", 0, 0.05, 0.5, 0.35, { r: 0.3, rate: [1.1] }), air(0, 0.1, 0.24, "bandpass", 2400, 700, 0.6, 0.4, 0.008), n("thud", 0, 0, 0.15, 0.2)],
  glass: (x) => [n("click", 0, 0, 0.05, 0.12), n("glass", x.near(76), 0, 0.35, 0.22, { r: 0.9 }), n("glass", x.near(88), 0.004, 0.15, 0.08, { r: 0.5 })],
  wood: (x) => [n("wood", 48 + x.r() * 5, 0, 0.3, 0.5), n("wood", 36, 0.006, 0.2, 0.22), n("click", 0, 0, 0.05, 0.08)],
  metal: (x) => [n("metal", x.near(57), 0, 0.5, 0.26, { r: 0.9, f: ["lowpass", 6500, 1300, 0.9] }), n("thud", 0, 0, 0.12, 0.2)],
  paper: (x) => [n("crackle", 0, 0, 0.42, 0.34, { rate: [0.9 + x.r() * 0.25] }), air(0, 0.14, 0.09, "bandpass", 1800, 3600, 0.8, 0.14, 0.05)],
  creak: () => [
    n("cello", 41, 0, 0.3, 0.16, { attack: 0.05, r: 0.25, rate: [0.94, 1.07, 0.5], f: ["bandpass", 380, 640, 0.5, 2] }),
    n("wood", 45, 0.2, 0.2, 0.14),
  ],
  "machine-start": () => [
    n("click", 0, 0, 0.05, 0.22), n("thud", 0, 0.02, 0.25, 0.4),
    { v: "motor", t: 0.03, d: 0.7, g: 0.24, r: 0.5, attack: 0.1, rate: [0.35, 1, 0.8], f: ["lowpass", 260, 1300, 0.8] },
  ],
  "machine-run": () => [{ v: "motor", t: 0, d: 0.9, g: 0.2, r: 0.4, attack: 0.12, f: ["lowpass", 1000, 1000, 1] }],
  "machine-stop": () => [
    { v: "motor", t: 0, d: 0.35, g: 0.22, r: 0.65, attack: 0.02, rate: [1, 0.35, 0.9], f: ["lowpass", 1200, 240, 0.8] },
    n("thud", 0, 0.62, 0.3, 0.32, { rate: [0.85] }), air(0.6, 0.12, 0.07, "bandpass", 2600, 1400, 0.7, 0.4),
  ],
  // ---- meaning
  // Effort without arrival: a bowed note leaning on the hanging chord, timber taking load, nothing resolved.
  strain: (x) => [
    n("thud", 0, 0, 0.25, 0.3, { rate: [0.8] }),
    n("cello", x.open(50), 0.02, 0.55, 0.22, { attack: 0.09, r: 0.55, rate: [0.985, 1, 0.3] }),
    n("cello", x.open(55), 0.05, 0.6, 0.17, { attack: 0.14, r: 0.7 }),
    n("wood", 41, 0.09, 0.3, 0.2, { rate: [0.92, 1.04, 0.2] }),
    n("felt", x.open(62), 0.2, 0.7, 0.13, { r: 0.8 }),
  ],
  // A pickup, then the arrival exactly where the music lands on its home chord.
  success: (x) => {
    const L = x.land;
    return [
      n("click", 0, 0, 0.05, 0.1),
      n("vibes", x.home(67), 0, 0.2, 0.17, { r: 0.4 }),
      n("vibes", x.home(71), L * 0.5, 0.2, 0.18, { r: 0.4 }),
      n("thud", 0, L, 0.3, 0.22),
      n("harp", x.home(51), L, 1.2, 0.26, { r: 0.8 }),
      n("vibes", x.home(75), L, 0.9, 0.24, { r: 1 }),
      n("glass", x.home(82), L + 0.07, 0.9, 0.13, { r: 1.2 }),
      n("glass", x.home(87), L + 0.14, 1, 0.1, { r: 1.4 }),
    ];
  },
  discover: (x) => {
    const out = [air(0, 0.4, 0.04, "bandpass", 1500, 4200, 0.8, 0.5, 0.2)];
    let m = x.near(60);
    for (let i = 0; i < 6; i++) {
      out.push(n(i % 2 ? "glass" : "harp", m, i * 0.085, 0.5, 0.2 - i * 0.012, { r: 1 }));
      m = x.near(m + 4.6);
    }
    return out;
  },
  checkpoint: (x) => [n("click", 0, 0, 0.05, 0.08), n("vibes", x.near(67), 0, 0.3, 0.2, { r: 0.6 }), n("vibes", x.near(74), 0.13, 0.6, 0.19, { r: 1 }), n("harp", x.near(55), 0.13, 0.6, 0.16, { r: 0.8 })],
  shift: (x) => [
    air(0, 0.4, 0.22, "bandpass", 300, 3400, 1.3, 0.35, 0.3),
    n("glass", x.near(72), 0, 0.5, 0.14, { r: 0.8, rate: [0.5, 1, 0.5] }),
    n("glass", x.near(79), 0.02, 0.5, 0.12, { r: 0.9, rate: [2, 1, 0.5] }),
    n("cello", x.near(48), 0.05, 0.45, 0.14, { attack: 0.2, r: 0.5 }),
  ],
  rewind: (x) => [
    air(0, 0.35, 0.18, "bandpass", 3000, 500, 1.2, 0.25, 0.12),
    ...[79, 74, 70, 65].map((m, i) => n("vibes", x.near(m), i * 0.075, 0.12, 0.15, { r: 0.25 })),
    n("thud", 0, 0.34, 0.15, 0.16),
  ],
};

export const EFFECTS = Object.keys(RECIPES);

/** Evens out how loud the recipes come out, measured: feet softest, meaning loudest. */
export const LEVEL = {
  "jump": 2.29, "land": 0.57, "heavy": 0.84, "dash": 1.0, "whoosh": 1.64, "tick": 1.45,
  "open": 0.73, "close": 0.73, "talk": 2.66, "pickup": 0.99, "lock": 0.8, "power": 0.9,
  "brake": 1.07, "steam": 0.81, "whistle": 1.57, "pour": 0.6, "splash": 0.51, "glass": 0.72,
  "wood": 0.68, "metal": 0.72, "paper": 1.12, "creak": 1.95, "machine-start": 0.8, "machine-run": 1.1,
  "machine-stop": 0.92, "strain": 0.86, "success": 0.92, "discover": 1.29, "checkpoint": 0.82, "shift": 1.02,
  "rewind": 0.85, "step-metal": 0.9, "step-wood": 0.7, "step-stone": 0.94, "step-grass": 1.35, "step-gravel": 1.64,
  "step-felt": 1.12, "step-glass": 1.62, "step-water": 0.87, "step-paper": 1.82,
};

/** Big moments: the music leans back this much (1 = not at all) for this many seconds. */
export const DUCKS = { success: [0.6, 0.7], discover: [0.55, 0.9], strain: [0.5, 1.1], heavy: [0.55, 0.6], shift: [0.6, 0.7], power: [0.7, 0.8] };

/** Shortest gap between two plays of one effect, in seconds. */
export const GAPS = { step: 0.09, talk: 0.18, strain: 0.35, success: 0.35, discover: 0.35, heavy: 0.2 };
