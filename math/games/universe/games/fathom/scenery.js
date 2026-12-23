// Fathom — the far picture: sky, coast, cliffs, sunken ruins and the light in the water.
// Every function here paints once into a cached canvas; a frame only copies the result.

const TAU = Math.PI * 2;
const rnd = (i) => {
  const x = Math.sin(i * 91.7 + 47.3) * 24634.6345;
  return x - Math.floor(x);
};
const fade = (g, x0, y0, x1, y1, stops) => {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  for (const [at, tone] of stops) f.addColorStop(at, tone);
  return f;
};
function glow(g, x, y, r, rgb, a) {
  const f = g.createRadialGradient(x, y, 1, x, y, r);
  f.addColorStop(0, `rgba(${rgb},${a})`);
  f.addColorStop(0.45, `rgba(${rgb},${a * 0.35})`);
  f.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
function puffs(g, list, dx, dy, grow) {
  g.beginPath();
  for (const [x, y, rx, ry] of list) {
    g.moveTo(x + dx + rx * grow, y + dy);
    g.ellipse(x + dx, y + dy, rx * grow, ry * grow, 0, 0, TAU);
  }
}
/** A heaped cloud: flat shaded base, bright crown on the sun's side. */
function cloud(g, x, y, size, seed, a) {
  const list = [[x, y, size * 1.5, size * 0.3]];
  for (let i = 0; i < 7; i++) {
    const k = i / 6 - 0.5;
    const r = size * (0.62 - Math.abs(k) * 0.55 + rnd(seed + i) * 0.18);
    list.push([x + k * size * 2.3, y - r * 0.55, r, r * 0.8]);
  }
  g.globalAlpha = a * 0.3;
  g.fillStyle = "#f6f1e2";
  puffs(g, list, 0, 0, 1.18);
  g.fill();
  g.globalAlpha = a;
  g.fillStyle = fade(g, 0, y - size, 0, y + size * 0.3, [[0, "#fffdf4"], [0.55, "#f3ecdc"], [1, "#a9c3cc"]]);
  puffs(g, list, 0, 0, 1);
  g.fill();
  g.fillStyle = "rgba(255,255,250,.5)";
  puffs(g, list.slice(2, 6), -size * 0.09, -size * 0.11, 0.62);
  g.fill();
  g.globalAlpha = 1;
}
/** One range of hills: a smooth ridge, lit along the crest, sinking into haze at its foot. */
function range(g, w, h, { high, low, seed, step, top, foot, rim, trees }) {
  const pts = [];
  for (let x = -step, i = 0; x <= w + step * 2; x += step, i++) pts.push([x, h - low - rnd(seed + i) * (high - low)]);
  const ridge = () => {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  };
  g.fillStyle = fade(g, 0, h - high, 0, h, [[0, top], [1, foot]]);
  g.beginPath();
  ridge();
  g.lineTo(w + step * 2, h);
  g.lineTo(-step, h);
  g.fill();
  g.strokeStyle = rim;
  g.lineWidth = 2;
  g.beginPath();
  ridge();
  g.stroke();
  // Folds in the slope, each with a shaded side away from the sun.
  g.fillStyle = "rgba(20,62,66,.13)";
  for (let i = 1; i < pts.length - 2; i++) {
    const [x, y] = pts[i];
    g.beginPath();
    g.moveTo(x + 6, y + 8);
    g.quadraticCurveTo(x + step * 0.7, y + (h - y) * 0.45, x + step * 0.35, h);
    g.lineTo(x + step * 0.9, h);
    g.quadraticCurveTo(x + step * 0.8, y + (h - y) * 0.3, x + 6, y + 8);
    g.fill();
  }
  if (!trees) return;
  g.fillStyle = trees;
  for (let i = 0; i < w / 7; i++) {
    const x = rnd(seed + i + 200) * w;
    const n = Math.floor((x + step) / step);
    const y = (pts[n]?.[1] ?? h) + 9 + rnd(i) * 26;
    g.beginPath();
    g.ellipse(x, y, 3 + rnd(i + 1) * 4, 4 + rnd(i + 2) * 5, 0, 0, TAU);
    g.fill();
  }
}

/** The whole sky and coast, `w` wide, standing on the waterline at the bottom edge. */
export function paintSky(g, w, h) {
  g.fillStyle = fade(g, 0, 0, 0, h, [[0, "#3f7f9e"], [0.34, "#6ea9ba"], [0.62, "#b4d4ca"], [0.82, "#f1e3bc"], [1, "#f8d9a0"]]);
  g.fillRect(0, 0, w, h);
  const sx = Math.max(70, w * 0.11);
  const sy = h - 172;
  glow(g, sx, sy, 330, "255,226,160", 0.85);
  glow(g, sx, sy, 90, "255,244,208", 0.9);
  g.fillStyle = "#fff8e0";
  g.beginPath();
  g.arc(sx, sy, 24, 0, TAU);
  g.fill();
  // High thin cloud.
  g.fillStyle = "rgba(255,249,232,.34)";
  for (let i = 0; i < w / 60; i++) {
    g.beginPath();
    g.ellipse(rnd(i + 1) * w, h - 215 - rnd(i + 2) * 150, 30 + rnd(i + 3) * 80, 2 + rnd(i + 4) * 4, -0.04, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < Math.ceil(w / 300); i++) cloud(g, 40 + i * 300 + rnd(i + 30) * 110, h - 150 - rnd(i + 31) * 40, 17 + rnd(i + 32) * 9, i * 9 + 3, 0.7);
  range(g, w, h, { high: 126, low: 50, seed: 11, step: 120, top: "#86adb8", foot: "#e3ddc0", rim: "rgba(255,238,200,.75)" });
  range(g, w, h, { high: 84, low: 20, seed: 57, step: 96, top: "#5b9190", foot: "#c2d2b9", rim: "rgba(255,230,170,.6)" });
  // The near headland on the right, with its lighthouse, and a low island on the left.
  const head = (x0, x1, tall, seed) => {
    g.save();
    g.beginPath();
    g.rect(x0 - 2, 0, x1 - x0 + 4, h);
    g.clip();
    g.fillStyle = fade(g, 0, h - tall, 0, h, [[0, "#3c7560"], [0.75, "#2f5f58"], [1, "#56807a"]]);
    g.beginPath();
    g.moveTo(x0, h);
    g.bezierCurveTo(x0 + (x1 - x0) * 0.22, h - tall * 0.35, x0 + (x1 - x0) * 0.4, h - tall, x0 + (x1 - x0) * 0.6, h - tall * 0.9);
    g.bezierCurveTo(x0 + (x1 - x0) * 0.78, h - tall * 0.72, x0 + (x1 - x0) * 0.9, h - tall * 0.95, x1, h - tall * 0.7);
    g.lineTo(x1, h);
    g.fill();
    g.clip();
    for (let i = 0; i < (x1 - x0) / 5; i++) {
      g.fillStyle = i % 3 ? "rgba(22,66,56,.5)" : "rgba(140,176,108,.5)";
      g.beginPath();
      g.ellipse(x0 + rnd(seed + i) * (x1 - x0), h - rnd(seed + i + 1) * tall, 3 + rnd(i) * 5, 2 + rnd(i + 7) * 4, 0, 0, TAU);
      g.fill();
    }
    g.restore();
  };
  head(w - Math.min(420, w * 0.34), w + 10, 112, 300);
  head(-10, Math.min(210, w * 0.2), 40, 900);
  const lx = w - Math.min(420, w * 0.34) * 0.45;
  const ly = h - 98;
  g.fillStyle = fade(g, lx - 9, 0, lx + 9, 0, [[0, "#fff6dc"], [1, "#b9c2b4"]]);
  g.beginPath();
  g.moveTo(lx - 9, ly + 6);
  g.lineTo(lx - 6, ly - 52);
  g.lineTo(lx + 6, ly - 52);
  g.lineTo(lx + 9, ly + 6);
  g.fill();
  g.fillStyle = "#a84f31";
  g.fillRect(lx - 7, ly - 30, 14, 9);
  g.fillRect(lx - 9, ly - 55, 18, 4);
  g.beginPath();
  g.moveTo(lx - 8, ly - 63);
  g.lineTo(lx, ly - 72);
  g.lineTo(lx + 8, ly - 63);
  g.fill();
  glow(g, lx, ly - 59, 16, "255,226,150", 0.9);
  g.fillStyle = "#ffe9a8";
  g.fillRect(lx - 4, ly - 63, 8, 8);
  // Haze, then the far sea out to the horizon with the sun lying along it.
  g.fillStyle = fade(g, 0, h - 52, 0, h - 14, [[0, "rgba(248,226,180,0)"], [1, "rgba(248,226,180,.55)"]]);
  g.fillRect(0, h - 52, w, 38);
  g.fillStyle = fade(g, 0, h - 16, 0, h, [[0, "#a9cabc"], [0.3, "#6cada8"], [1, "#4c9a9c"]]);
  g.fillRect(0, h - 16, w, 16);
  for (let i = 0; i < w / 6; i++) {
    const near = rnd(i + 70);
    const x = i % 2 ? sx + (rnd(i + 71) - 0.5) * (40 + near * 120) : rnd(i + 71) * w;
    g.fillStyle = i % 2 ? "rgba(255,244,200,.85)" : "rgba(232,248,236,.4)";
    g.fillRect(x, h - 14 + near * 12, 3 + near * 9, 1.2);
  }
}

/** A few near clouds that drift across on their own. */
export function paintClouds(g) {
  cloud(g, 120, 108, 46, 80, 0.92);
  cloud(g, 340, 56, 26, 90, 0.7);
  cloud(g, 560, 122, 34, 101, 0.8);
}

/** Daylight let down through the ripples: soft-edged shafts that die with depth. */
function paintShafts(g, w, h) {
  for (let i = 0; i < 9; i++) {
    const x = -60 + i * 76 + rnd(i + 5) * 40;
    const wide = 12 + rnd(i + 6) * 46;
    const long = h * (0.5 + rnd(i + 7) * 0.5);
    g.fillStyle = fade(g, 0, 0, 0, long, [[0, "rgba(206,255,232,.055)"], [0.55, "rgba(206,255,232,.022)"], [1, "rgba(206,255,232,0)"]]);
    for (let soft = 0; soft < 4; soft++) {
      const e = soft * wide * 0.16;
      g.beginPath();
      g.moveTo(x + e, 0);
      g.lineTo(x + wide - e, 0);
      g.lineTo(x + wide * 1.5 - e + long * 0.24, long);
      g.lineTo(x - wide * 0.1 + e + long * 0.24, long);
      g.fill();
    }
  }
}

/** The net of light under the surface. Repeats sideways every `w`. */
export function paintCaustics(g, w, h) {
  g.lineCap = "round";
  for (let row = 0; row < 4; row++) {
    const y = 8 + row * 17;
    const a = 0.3 * (1 - row / 4) ** 1.4;
    for (const [wide, k] of [[5, 0.3], [1.6, 1]]) {
      g.strokeStyle = `rgba(212,255,236,${a * k})`;
      g.lineWidth = wide;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const u = (x / w) * TAU;
        const v = y + Math.sin(u * 3 + row * 2.1) * 7 + Math.sin(u * 7 + row) * 4;
        if (x) g.lineTo(x, v);
        else g.moveTo(x, v);
      }
      g.stroke();
      // cross links, so the bands close into cells
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const x = (i + 0.3 + rnd(row * 9 + i) * 0.4) * (w / 6);
        const u = (x / w) * TAU;
        const v = y + Math.sin(u * 3 + row * 2.1) * 7 + Math.sin(u * 7 + row) * 4;
        g.moveTo(x, v);
        g.quadraticCurveTo(x + 16, v + 9, x + 5, v + 21);
      }
      g.stroke();
    }
  }
}

/** A drop-off wall at the edge of the shot, hazed by the water between. */
function paintCliff(g, w, h) {
  for (const [reach, tone, lip, seed] of [[0.95, "rgba(14,70,84,.4)", "rgba(130,206,188,.16)", 20], [0.56, "rgba(5,38,52,.82)", "rgba(110,190,170,.2)", 63]]) {
    // A broken face: broad buttresses, with small chips between them.
    const pts = [[0, seed]];
    for (let y = seed + 40, i = 0; y < h; i++) {
      const out = w * reach * (0.3 + rnd(seed + i) * 0.62) * Math.min(1, 0.3 + i * 0.16);
      pts.push([out * 0.82, y], [out, y + 26 + rnd(i + seed + 1) * 50]);
      y += 100 + rnd(i + seed + 2) * 130;
      pts.push([out * (0.4 + rnd(i + seed + 3) * 0.35), y - 24]);
    }
    const face = () => {
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1];
        const [x, y] = pts[i];
        g.quadraticCurveTo((x0 + x) / 2 + (rnd(i + seed) - 0.3) * 30, (y0 + y) / 2 + (rnd(i + seed + 5) - 0.5) * 20, x, y);
      }
    };
    g.fillStyle = tone;
    g.beginPath();
    g.moveTo(0, pts[0][1]);
    face();
    g.lineTo(0, h);
    g.fill();
    g.strokeStyle = lip;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, pts[0][1]);
    face();
    g.stroke();
    for (let i = 2; i < pts.length; i += 3) {
      const [x, y] = pts[i];
      // cracks in the face
      g.strokeStyle = "rgba(2,20,30,.3)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x - 4, y);
      g.lineTo(x * 0.6, y + 14 + rnd(i) * 20);
      g.lineTo(x * 0.34, y + 6 + rnd(i + 1) * 30);
      g.stroke();
      if (i % 2) continue;
      // weed on the shoulder of the rock
      g.strokeStyle = "rgba(56,126,96,.6)";
      g.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        const bx = x * 0.5 + k * 9 + rnd(i + k) * 8;
        const tall = 20 + rnd(i + k + 2) * 50;
        const by = y - 22;
        g.beginPath();
        g.moveTo(bx, by);
        g.bezierCurveTo(bx - 12, by - tall * 0.35, bx + 16, by - tall * 0.65, bx + 4, by - tall);
        g.stroke();
      }
    }
  }
}

/** The rest of the drowned observatory, far off behind the ledge. */
function paintRuins(g, w, h) {
  const layer = (base, tone, seed, k) => {
    g.fillStyle = tone;
    for (let x = rnd(seed) * 80, i = 0; x < w; x += 130 * k + rnd(seed + i) * 110, i++) {
      const tall = (60 + rnd(seed + i + 1) * 130) * k;
      const kind = (i + seed) % 3;
      if (kind === 0) {
        g.fillRect(x - 38 * k, base - tall * 0.6, 76 * k, tall * 0.6);
        g.beginPath();
        g.arc(x, base - tall * 0.6, 46 * k, Math.PI, 0);
        g.fill();
        g.fillRect(x - 3, base - tall * 0.6 - 64 * k, 6, 22 * k);
      } else if (kind === 1) {
        for (let c = 0; c < 3; c++) {
          const cut = tall * (1 - rnd(i * 3 + c) * 0.45);
          g.fillRect(x - 40 * k + c * 32 * k, base - cut, 13 * k, cut);
          g.fillRect(x - 43 * k + c * 32 * k, base - cut - 6, 19 * k, 7);
        }
      } else {
        g.beginPath();
        g.moveTo(x - 80 * k, base);
        g.quadraticCurveTo(x - 30 * k, base - tall, x, base - tall * 0.7);
        g.quadraticCurveTo(x + 40 * k, base - tall * 0.95, x + 90 * k, base);
        g.fill();
      }
    }
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, base);
    for (let x = 0; x <= w + 90; x += 90) g.quadraticCurveTo(x - 45, base - 8 - rnd(x + seed) * 26, x, base);
    g.lineTo(w, h);
    g.fill();
  };
  layer(h - 150, "rgba(22,86,98,.36)", 5, 0.75);
  layer(h - 105, "rgba(8,52,68,.56)", 14, 1);
  layer(h - 52, "rgba(4,31,44,.7)", 31, 0.6);
  g.fillStyle = "rgba(255,212,130,.5)";
  for (let i = 0; i < w / 90; i++) g.fillRect(rnd(i + 400) * w, h - 110 - rnd(i + 401) * 60, 3, 5);
}

/** A jellyfish carrying its own light: teal or amber. */
export function paintJelly(g, rgb) {
  glow(g, 40, 34, 40, rgb, 0.45);
  g.strokeStyle = `rgba(${rgb},.55)`;
  g.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) {
    const x = 27 + i * 5.2;
    g.beginPath();
    g.moveTo(x, 34);
    g.bezierCurveTo(x - 7, 50, x + 8, 62, x + (i - 2.5) * 2, 80 + rnd(i) * 14);
    g.stroke();
  }
  g.fillStyle = fade(g, 0, 16, 0, 36, [[0, `rgba(${rgb},.95)`], [1, `rgba(${rgb},.35)`]]);
  g.beginPath();
  g.moveTo(23, 36);
  g.bezierCurveTo(22, 10, 58, 10, 57, 36);
  g.quadraticCurveTo(40, 29, 23, 36);
  g.fill();
  g.fillStyle = "rgba(255,255,244,.7)";
  g.beginPath();
  g.ellipse(34, 23, 5, 3, -0.6, 0, TAU);
  g.fill();
}

/** A clump of branching coral on a knuckle of rock, faintly alight. */
export function paintCoral(g, w, h) {
  glow(g, w / 2, h - 22, 44, "96,232,208", 0.2);
  g.lineCap = "round";
  const twig = (x, y, a, len, wide, tone, tip, seed) => {
    const x1 = x + Math.sin(a) * len;
    const y1 = y - Math.cos(a) * len;
    g.strokeStyle = tone;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x, y - len * 0.6, x1, y1);
    g.stroke();
    if (wide < 2.4) {
      g.fillStyle = tip;
      g.beginPath();
      g.arc(x1, y1, 1.7, 0, TAU);
      g.fill();
      return;
    }
    twig(x1, y1, a - 0.5 - rnd(seed) * 0.35, len * 0.72, wide * 0.66, tone, tip, seed + 3);
    twig(x1, y1, a + 0.35 + rnd(seed + 1) * 0.4, len * 0.78, wide * 0.66, tone, tip, seed + 7);
  };
  twig(w * 0.34, h - 8, -0.25, 17, 5.5, "#b9664a", "#ffc08e", 4);
  twig(w * 0.6, h - 8, 0.2, 13, 4.6, "#3f8f80", "#a6f4e0", 9);
  twig(w * 0.76, h - 6, 0.55, 9, 3.6, "#b08a48", "#ffe4a0", 15);
  g.fillStyle = fade(g, 0, h - 16, 0, h, [[0, "#4a716c"], [1, "#1c3f44"]]);
  g.beginPath();
  g.moveTo(6, h);
  g.quadraticCurveTo(w * 0.22, h - 17, w * 0.45, h - 9);
  g.quadraticCurveTo(w * 0.72, h - 19, w - 6, h);
  g.fill();
}

/** The ship's picture above the water, turned over, fading and broken by ripples. */
export function paintReflection(g, w, h, hull, waterline) {
  const k = hull.img.width / hull.w;
  g.save();
  g.translate(0, h);
  g.scale(1, -1);
  g.drawImage(hull.img, 0, 0, hull.img.width, waterline * k, 0, 0, w, h);
  g.restore();
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = fade(g, 0, 0, 0, h, [[0, "rgba(0,0,0,.9)"], [0.8, "rgba(0,0,0,0)"]]);
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "destination-out";
  for (let y = 5, i = 0; y < h; y += 8, i++) g.fillRect(0, y, w, 2.5 + i * 0.4);
  g.globalCompositeOperation = "source-over";
}

const DEEP = [[0, "#62c4b2"], [45, "#3da59f"], [130, "#268089"], [380, "#115b70"], [700, "#0a3f56"], [1000, "#072d40"], [1400, "#052030"], [1800, "#041520"]];

/** The water from the surface down, `h` units deep and as wide as the window. */
export function paintSea(g, w, h) {
  g.fillStyle = fade(g, 0, 0, 0, h, DEEP.map(([d, tone]) => [d / h, tone]));
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(-90, 0);
  g.scale((w + 120) / 640, 900 / 420);
  paintShafts(g, 640, 420);
  g.restore();
  // The drowned observatory stands off behind the ledge.
  g.save();
  g.translate(0, 700);
  paintRuins(g, w, 360);
  g.fillStyle = fade(g, 0, 360, 0, 800, [[0, "rgba(4,31,44,.7)"], [1, "rgba(4,31,44,0)"]]);
  g.fillRect(0, 359, w, 442);
  g.restore();
  const k = Math.max(0.42, Math.min(1, w / 1150));
  for (const [x, y, side] of [[0, 190, 1], [w, 280, -1]]) {
    g.save();
    g.translate(x, y);
    g.scale(side * k, 1);
    paintCliff(g, 300, 1500);
    g.restore();
  }
}
