// Future Language Lab — simulation drawings for plant-growth (K-5) and playground-shade (3-5).
// Every drawn number comes from the slider values (vars) or runSimulationModel() output (out); see sim-kit.js
// for the geometry/template contract that keeps a fresh render identical to an in-place patch.

import { a, clamp, FONT, mix, num, r1, show, simFrame, t } from "./sim-kit.js";

// ── Plant growth ────────────────────────────────────────────────────────────────────
const STEM = [
  [340, 250],
  [326, 200],
  [354, 150],
  [340, 94],
];
const CM_PX = 5.2; // 30 cm (the model's maximum height) spans the 156px stem
const RULER_X = 470;
const bez = (tt) => {
  const u = 1 - tt;
  const k = [u * u * u, 3 * u * u * tt, 3 * u * tt * tt, tt * tt * tt];
  return [0, 1].map((d) => r1(STEM.reduce((s, p, i) => s + p[d] * k[i], 0)));
};
const LEAVES = [0.22, 0.42, 0.62, 0.82];
const LEAF_D = "M0 0 C10 -15 32 -15 44 0 C32 11 10 11 0 0 Z";

export function plantGeometry(vars, out, triggered = []) {
  const water = clamp(num(vars?.water, 50), 0, 100);
  const sun = clamp(num(vars?.sun, 50), 0, 100);
  const height = clamp(num(out?.heightCm, 4), 0, 30);
  const f = height / 30;
  const health = out?.health || "growing";
  const leaf = health === "thriving" ? "#2a7f56" : health === "growing" ? "#6da34d" : "#b89643";
  const droop = health === "wilting";
  const [tipX, tipY] = bez(Math.max(0.02, f));
  const markY = r1(250 - height * CM_PX);
  const g = {
    "sun-core": { style: `opacity:${r1(0.5 + sun / 200)}` },
    "sun-rays": {
      style: `opacity:${r1(0.2 + (0.8 * sun) / 100)};transform:scale(${r1(0.55 + (0.6 * sun) / 100)})`,
    },
    "sun-shaft": { style: `opacity:${(0.04 + (0.22 * sun) / 100).toFixed(2)}` },
    soil: { style: `fill:${mix("#c4a274", "#5e3d28", water / 100)}` },
    stem: {
      stroke: leaf,
      style: `stroke-dashoffset:${(1 - Math.max(0.02, f)).toFixed(3)};stroke:${leaf}`,
    },
    bloom: {
      style: `transform:translate(${tipX}px,${tipY - 6}px) scale(${health === "thriving" ? 1 : 0})`,
    },
    "h-line": { y1: markY, y2: markY, x1: tipX + 8, x2: RULER_X - 20 },
    "h-badge": { style: `transform:translateY(${markY}px)` },
    "h-text": { text: `${num(out?.heightCm, 0)} cm` },
    linked: show(triggered.length > 0),
  };
  [0, 1, 2].forEach((i) => {
    g[`drop-${i}`] = {
      style: `opacity:${water > i * 33 ? 1 : 0};--drip:${r1(2.8 - (1.4 * water) / 100)}s;--i:${i}`,
    };
  });
  LEAVES.forEach((at, i) => {
    const s = f >= at + 0.04 ? 1 : 0.05;
    const up = droop ? 34 : -24 + i * 4;
    g[`leaf-${i}-r`] = { fill: leaf, style: `opacity:${s === 1 ? 1 : 0};transform:rotate(${up}deg) scale(${s});fill:${leaf}` };
    g[`leaf-${i}-l`] = {
      fill: leaf,
      style: `opacity:${s === 1 ? 1 : 0};transform:rotate(${-up}deg) scale(${-s},${s});fill:${leaf}`,
    };
  });
  return g;
}

export function plantTemplate(g) {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const ang = (i / 12) * Math.PI * 2;
    return `<line x1="${r1(610 + 36 * Math.cos(ang))}" y1="${r1(60 + 36 * Math.sin(ang))}" x2="${r1(610 + 54 * Math.cos(ang))}" y2="${r1(60 + 54 * Math.sin(ang))}"/>`;
  }).join("");
  const leaves = LEAVES.map((at, i) => {
    const [x, y] = bez(at);
    return `<g transform="translate(${x} ${y})"><path class="fl-sim-tween" d="${LEAF_D}" stroke="#15324a" stroke-width="2"${a(g, `leaf-${i}-r`)}/><path class="fl-sim-tween" d="${LEAF_D}" stroke="#15324a" stroke-width="2"${a(g, `leaf-${i}-l`)}/></g>`;
  }).join("");
  const petals = Array.from(
    { length: 10 },
    (_, i) =>
      `<ellipse cx="0" cy="-17" rx="7" ry="13" transform="rotate(${i * 36})" fill="#f0b443" stroke="#15324a" stroke-width="1.4"/>`,
  ).join("");
  const ticks = [0, 5, 10, 15, 20, 25, 30]
    .map((cm) => {
      const y = r1(250 - cm * CM_PX);
      const major = cm % 10 === 0;
      return `<line x1="${RULER_X}" y1="${y}" x2="${RULER_X + (major ? 18 : 10)}" y2="${y}" stroke="#15324a" stroke-width="2"/>${major ? `<text x="${RULER_X + 26}" y="${y + 10}" text-anchor="start" font-family="${FONT}" font-size="30" font-weight="700" fill="#15324a">${cm}</text>` : ""}`;
    })
    .join("");
  return simFrame(
    "plant-growth",
    `<defs><linearGradient id="fls-plant-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e3f2ee"/><stop offset="100%" stop-color="#fafcff"/></linearGradient></defs>
    <rect width="680" height="360" rx="18" fill="url(#fls-plant-sky)"/>
    <polygon points="590,84 636,84 400,250 290,250" fill="#fde18c"${a(g, "sun-shaft")} class="fl-sim-tween"/>
    <g stroke="#e0a83a" stroke-width="4" stroke-linecap="round" class="fl-sim-tween fl-sim-center"${a(g, "sun-rays")}>${rays}</g>
    <circle cx="610" cy="60" r="28" fill="#f0b443" stroke="#15324a" stroke-width="2.5" class="fl-sim-tween"${a(g, "sun-core")}/>
    <rect x="0" y="312" width="680" height="48" fill="#d8c3a0"/><path d="M0 312 H680" stroke="#b89a70" stroke-width="3"/>
    <g transform="translate(150 118) rotate(18)">
      <path d="M-46 -28 h70 a8 8 0 0 1 8 8 v44 a8 8 0 0 1 -8 8 h-70 a8 8 0 0 1 -8 -8 v-44 a8 8 0 0 1 8 -8 z" fill="#1fa6a2" stroke="#15324a" stroke-width="2.4"/>
      <path d="M-46 -16 q-26 4 -26 24 q0 18 24 20" fill="none" stroke="#15324a" stroke-width="5"/>
      <path d="M30 -6 L112 -34 L116 -24 L32 10 Z" fill="#1fa6a2" stroke="#15324a" stroke-width="2.2"/>
      <ellipse cx="116" cy="-29" rx="6" ry="9" transform="rotate(-20 116 -29)" fill="#0d7a74" stroke="#15324a" stroke-width="2"/>
    </g>
    <g fill="#1fa6a2" stroke="#15324a" stroke-width="1.2">${[0, 1, 2].map((i) => `<path class="fl-amb fl-sim-drop" d="M${284 + i * 8} 150 q4 7 0 11 q-4 -4 0 -11 z"${a(g, `drop-${i}`)}/>`).join("")}</g>
    <g class="fl-sim-plant" data-sim-ghost>
      <path d="M${STEM[0].join(" ")} C${STEM[1].join(" ")}, ${STEM[2].join(" ")}, ${STEM[3].join(" ")}" fill="none" stroke-width="8" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" class="fl-sim-tween"${a(g, "stem")}/>
      ${leaves}
      <g class="fl-sim-tween"${a(g, "bloom")}>${petals}<circle r="9" fill="#6b4730" stroke="#15324a" stroke-width="1.6"/>
        <g class="fl-amb fl-amb-rise" fill="#fde18c">${[-16, 0, 16].map((x, i) => `<circle cx="${x}" cy="${-34 - i * 4}" r="2.6"/>`).join("")}</g></g>
    </g>
    <ellipse cx="340" cy="252" rx="54" ry="8"${a(g, "soil")} class="fl-sim-tween"/>
    <polygon points="282,258 398,258 384,312 296,312" fill="#c85a38" stroke="#15324a" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="272" y="244" width="136" height="16" rx="6" fill="#a8492d" stroke="#15324a" stroke-width="2.5"/>
    <circle cx="340" cy="280" r="76" fill="none" stroke="#1fa6a2" stroke-width="4" stroke-dasharray="10 8" class="fl-sim-tween"${a(g, "linked")}/>
    <line x1="${RULER_X}" y1="94" x2="${RULER_X}" y2="250" stroke="#15324a" stroke-width="3"/>${ticks}
    <line stroke="#0d7a74" stroke-width="2.5" stroke-dasharray="5 5" class="fl-sim-tween"${a(g, "h-line")}/>
    <g class="fl-sim-tween"${a(g, "h-badge")}><path d="M${RULER_X - 4} 0 l-16 -10 v20 z" fill="#0d7a74" stroke="#15324a" stroke-width="1.6"/></g>
    <rect x="${RULER_X - 10}" y="318" width="170" height="38" rx="19" fill="#15324a"/>
    <text x="${RULER_X + 75}" y="348" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="800" fill="#ffffff"${a(g, "h-text")}>${t(g, "h-text")}</text>`,
  );
}

// ── Playground shade ────────────────────────────────────────────────────────────────
const SAFE_F = 88; // the missions' stated safe line ("88°F or cooler"), the same rule runSimulationModel uses
const tempY = (f) => r1(262 - (clamp(f, 60, 120) - 60) * 3.3);

export function shadeGeometry(vars, out) {
  const shade = clamp(num(vars?.shade, 20), 0, 100);
  const reflect = clamp(num(vars?.reflect, 20), 0, 100);
  const temp = num(out?.tempF, 100);
  const safe = out?.safe === true;
  const k = Math.max(0.04, shade / 100);
  const hot = safe ? "#0d7a74" : "#c85a38";
  return {
    surface: { style: `fill:${mix("#59636c", "#e8e2d4", reflect / 100)}` },
    sail: { style: `opacity:${shade > 0 ? 1 : 0};transform-origin:60px 0px;transform:scaleX(${r1(k * 100) / 100})` },
    shadow: { style: `opacity:${shade > 0 ? 1 : 0};transform-origin:60px 0px;transform:scaleX(${r1(k * 100) / 100})` },
    "post-r": {
      style: `opacity:${shade > 0 ? 1 : 0};transform:translateX(${r1(410 * k - 410)}px)`,
    },
    shimmer: show(temp > SAFE_F),
    sparkle: show(reflect > 50),
    mercury: {
      style: `transform-origin:600px 262px;transform:scaleY(${((clamp(temp, 60, 120) - 60) / 60).toFixed(3)});fill:${hot}`,
    },
    bulb: { style: `fill:${hot}` },
    "t-text": { text: `${temp}°F`, style: `fill:${safe ? "#0b5e59" : "#9c391c"}` },
    "ok-mark": show(safe),
    "hot-mark": show(!safe),
  };
}

export function shadeTemplate(g) {
  const shimmer = [140, 300, 430]
    .map(
      (x) =>
        `<path d="M${x} 300 q8 -9 0 -18 q-8 -9 0 -18 q8 -9 0 -18"/><path d="M${x + 20} 300 q8 -9 0 -18 q-8 -9 0 -18"/>`,
    )
    .join("");
  const sparkle = [
    [110, 300],
    [250, 312],
    [400, 296],
    [470, 318],
  ]
    .map(([x, y]) => `<path d="M${x} ${y - 9} l3 6 l6 3 l-6 3 l-3 6 l-3 -6 l-6 -3 l6 -3 z"/>`)
    .join("");
  return simFrame(
    "playground-shade",
    `<defs><linearGradient id="fls-shade-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e3f2ee"/><stop offset="100%" stop-color="#fafcff"/></linearGradient></defs>
    <rect width="680" height="360" rx="18" fill="url(#fls-shade-sky)"/>
    <circle cx="96" cy="56" r="40" fill="#fde18c" opacity="0.5"/><circle cx="96" cy="56" r="26" fill="#f0b443" stroke="#15324a" stroke-width="2.4"/>
    <path d="M0 214 H680 V342 A18 18 0 0 1 662 360 H18 A18 18 0 0 1 0 342 Z" fill="#c9e4c5"/>
    <rect x="24" y="222" width="500" height="116" rx="12" stroke="#15324a" stroke-width="2.4" class="fl-sim-tween"${a(g, "surface")}/>
    <polygon points="70,236 480,230 500,312 60,318" fill="#15324a" fill-opacity="0.26" class="fl-sim-tween" data-sim-ghost${a(g, "shadow")}/>
    <g class="fl-sim-tween" fill="none" stroke="#c85a38" stroke-width="2.4" stroke-linecap="round"${a(g, "shimmer")}><g class="fl-amb fl-amb-shimmer">${shimmer}</g></g>
    <g class="fl-sim-tween" fill="#ffffff" stroke="#e0a83a" stroke-width="1"${a(g, "sparkle")}><g class="fl-amb fl-amb-twinkle">${sparkle}</g></g>
    <g stroke="#15324a" stroke-width="2.4">
      <path d="M140 300 A54 60 0 0 1 248 300" fill="none" stroke="#c85a38" stroke-width="6"/><path d="M158 300 A36 44 0 0 1 230 300 M194 240 V300 M146 276 H242" fill="none" stroke="#c85a38" stroke-width="4"/>
      <rect x="330" y="200" width="44" height="12" rx="3" fill="#f0b443"/><path d="M336 212 V300 M368 212 V300" stroke-width="4"/>
      <path d="M336 232 H368 M336 254 H368 M336 276 H368" stroke-width="3"/><path d="M374 204 C420 212 430 286 490 300" fill="none" stroke="#0d7a74" stroke-width="12" stroke-linecap="round"/>
    </g>
    <line x1="60" y1="108" x2="60" y2="318" stroke="#6c7d8a" stroke-width="6" stroke-linecap="round"/>
    <line x1="470" y1="94" x2="470" y2="312" stroke="#6c7d8a" stroke-width="6" stroke-linecap="round" class="fl-sim-tween"${a(g, "post-r")}/>
    <polygon points="60,112 470,98 460,150 70,162" fill="#1fa6a2" stroke="#15324a" stroke-width="2.4" stroke-linejoin="round" class="fl-sim-tween"${a(g, "sail")}/>
    <rect x="584" y="40" width="32" height="232" rx="16" fill="#fafcff" stroke="#15324a" stroke-width="2.5"/>
    <rect x="592" y="64" width="16" height="198" rx="8" class="fl-sim-tween" data-sim-ghost${a(g, "mercury")}/>
    <circle cx="600" cy="284" r="22" stroke="#15324a" stroke-width="2.5" class="fl-sim-tween"${a(g, "bulb")}/>
    <line x1="576" y1="${tempY(SAFE_F)}" x2="624" y2="${tempY(SAFE_F)}" stroke="#0d7a74" stroke-width="3" stroke-dasharray="5 4"/>
    <text x="566" y="${tempY(SAFE_F) + 9}" text-anchor="end" font-family="${FONT}" font-size="30" font-weight="800" fill="#0b5e59">${SAFE_F}°</text>
    <text x="616" y="346" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="900" class="fl-sim-tween"${a(g, "t-text")}>${t(g, "t-text")}</text>
    <g class="fl-sim-tween"${a(g, "ok-mark")}><circle cx="548" cy="336" r="16" fill="#0d7a74"/><path d="M540 336 l6 6 l10 -12" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g class="fl-sim-tween"${a(g, "hot-mark")}><circle cx="548" cy="336" r="16" fill="#c85a38"/><path d="M548 326 v12 M548 344 v1" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/></g>`,
  );
}
