// Ratio Rush — the picture. Reads the world, never writes it. What never moves
// is baked once; trains, lamps and crews are drawn each frame.
//
// Three planes: hazy ridges and forest behind, the lit line in the middle, dark
// grass and telegraph poles close to the lens. One low light from the upper
// left; every car has a lit roof, a shaded side and a contact shadow.

import { label, PAL } from "../../runtime/art.js";
import { drawOri, drawWren, motion, Person } from "../../runtime/cast.js";
import { H, W } from "../../runtime/chrome.js";
import { glow, pool, shaft } from "../../runtime/light.js";
import { Baker, contact, paint, put, rivet, rr, setLevelView, slab } from "../../runtime/materials.js";
import { MI, RAIL } from "./levels.js";
import { place, signScale } from "./place.js";
import { minutesAt, nextStop } from "./rules.js";
import { flush, ink, SCENES, setWriting, startInk, stateOf } from "./scenes.js";

const bake = new Baker();

/** Colour scripts: sky top, horizon, far ridge, near forest, ground, light. No violet. */
export const SKIES = {
  dusk: { top: "#0f2a3d", mid: "#2f6a72", low: "#f0a25c", sun: "#ffd590", far: "#3d6a70", near: "#173f3d", grass: "#3f5b3c", star: 0 },
  noon: { top: "#2a7f95", mid: "#7fc4c2", low: "#f4ecd8", sun: "#fff4cc", far: "#6c9c93", near: "#2f6150", grass: "#6e8a4a", star: 0 },
  night: { top: "#04121c", mid: "#0b2b3a", low: "#2c6467", sun: "#e8f4ee", far: "#143a44", near: "#0a2427", grass: "#1f3a2e", star: 1 },
  dawn: { top: "#1c4a63", mid: "#c9896a", low: "#f7d9a0", sun: "#fff0c0", far: "#8a7a6a", near: "#35503f", grass: "#667a44", star: 0 },
};

function ridge(g, w, h, color, seed, lo, hi, pines) {
  const at = (x) => h * (lo + hi * (0.5 + 0.3 * Math.sin((x / w) * Math.PI * 4 + seed) + 0.2 * Math.sin((x / w) * Math.PI * 10 + seed * 3)));
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, at(x));
  g.lineTo(w, h);
  g.fill();
  if (!pines) return;
  for (let x = 6, i = 0; x < w - 6; x += 17, i++) {
    const y = at(x) + 6 + ((i * 13) % 11);
    const tall = 30 + ((i * 29) % 34);
    g.beginPath();
    for (let k = 0; k < 3; k++) {
      const top = y - tall + k * tall * 0.24;
      const half = 6 + k * 4;
      g.moveTo(x, top);
      g.lineTo(x + half, top + tall * 0.42);
      g.lineTo(x - half, top + tall * 0.42);
      g.closePath();
    }
    g.fill();
  }
}

export function drawBackdrop(ctx, cam, w, t, lowfx) {
  const c = SKIES[w.sky] || SKIES.dusk;
  const sky = bake.get(`sky:${w.sky}:${W}x${H}`, W, H, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, H * 0.8);
    grad.addColorStop(0, c.top);
    grad.addColorStop(0.55, c.mid);
    grad.addColorStop(1, c.low);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    if (c.star)
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(232,244,238,${0.25 + ((i * 7) % 10) / 16})`;
        g.fillRect((i * 137.5) % W, (i * 71.3) % (H * 0.5), 1.6, 1.6);
      }
    const sx = W * 0.7;
    const sy = H * (c.star ? 0.16 : 0.36);
    glow(g, sx, sy, 170, c.sun, 0.45);
    g.fillStyle = c.sun;
    g.beginPath();
    g.arc(sx, sy, c.star ? 22 : 36, 0, Math.PI * 2);
    g.fill();
    if (c.star) {
      g.fillStyle = c.top;
      g.beginPath();
      g.arc(sx + 10, sy - 6, 19, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 9; i++) {
      // long soft clouds, lit from below
      const x = (i * 211) % W;
      const y = 40 + ((i * 53) % 150);
      g.fillStyle = "rgba(244,236,216,0.09)";
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.ellipse(x + k * 34, y + (k % 2) * 6, 60 - k * 6, 9, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  slab(ctx, sky, 0, 0);
  const layer = (key, h, y, depth, draw) => {
    const s = bake.get(`${key}:${w.sky}`, 960, h, draw);
    let x = (cam.parallax(depth) % 960) - 960;
    for (x = x <= -1920 ? x + 960 : x; x < W; x += 960) if (x + 960 > 0) slab(ctx, s, x, y);
  };
  const base = H - 540;
  layer("far", 260, base + 140, 0.12, (g, ww, hh) => {
    ridge(g, ww, hh, c.far, 1, 0.08, 0.55);
    g.fillStyle = "rgba(244,236,216,0.14)";
    g.fillRect(0, hh * 0.7, ww, hh * 0.3);
  });
  if (lowfx) return;
  layer("mid", 220, base + 250, 0.3, (g, ww, hh) => ridge(g, ww, hh, c.near, 2.4, 0.3, 0.35, true));
  layer("mist", 90, base + 350, 0.42, (g, ww, hh) => {
    const m = g.createLinearGradient(0, 0, 0, hh);
    m.addColorStop(0, "rgba(244,236,216,0)");
    m.addColorStop(0.55, c.star ? "rgba(111,227,216,0.12)" : "rgba(244,236,216,0.24)");
    m.addColorStop(1, "rgba(244,236,216,0)");
    g.fillStyle = m;
    g.fillRect(0, 0, ww, hh);
  });
}

/** 320 units of line: ballast, wooden sleepers, two bright rails. */
function trackTile() {
  return bake.get("track", 320, 34, (g) => {
    g.fillStyle = "#4a4038";
    g.fillRect(0, 12, 320, 18);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = ["#6b6055", "#35302c", "#84776a"][i % 3];
      g.fillRect((i * 37) % 320, 13 + ((i * 11) % 16), 3, 2.4);
    }
    for (let x = 4; x < 320; x += 20) paint(g, "wood", (c) => rr(c, x, 7, 11, 17, 2), x, 7, 11, 17, { tone: "#6d4a30", seed: x });
    for (const y of [5, 14]) {
      g.fillStyle = "#3b4a52";
      g.fillRect(0, y, 320, 5);
      g.fillStyle = "#dfe9e6";
      g.fillRect(0, y, 320, 1.8);
    }
  });
}

export function track(ctx, x0, x1, y) {
  const s = trackTile();
  for (let x = x0; x < x1; x += 320) {
    const wide = Math.min(320, x1 - x);
    ctx.drawImage(s.img, 0, 0, (s.img.width * wide) / 320, s.img.height, x, y - 8, wide, 34);
  }
}

function bank(ctx, cam, w) {
  const c = SKIES[w.sky] || SKIES.dusk;
  const s = bake.get(`bank:${w.sky}`, 480, 520, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 240);
    grad.addColorStop(0, c.grass);
    grad.addColorStop(1, "#0d241f");
    g.fillStyle = grad;
    g.fillRect(0, 12, 480, 508);
    for (let i = 0; i < 260; i++) {
      const x = (i * 97) % 478;
      const y = 16 + ((i * 41) % 190);
      g.strokeStyle = i % 4 ? "rgba(6,30,24,0.35)" : "rgba(236,222,150,0.28)";
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 1, y - 7, x + 4 - (i % 3) * 3, y - 10);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = (i * 131) % 460;
      const y = 70 + ((i * 67) % 130);
      paint(g, "stone", (k) => rr(k, x, y, 14 + (i % 3) * 6, 9, 4), x, y, 26, 9, { tone: "#4f625a", seed: i + 1 });
    }
  });
  for (let x = Math.floor(cam.x / 480) * 480; x < cam.x + cam.viewW + 480; x += 480) put(ctx, s, x, RAIL);
}

// ---------- rolling stock ----------
function wheel(ctx, x, y, r, a) {
  const s = bake.get(`wheel:${r}`, r * 2 + 6, r * 2 + 6, (g) => {
    const c = r + 3;
    g.fillStyle = "#10222b";
    g.beginPath();
    g.arc(c, c, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#c3d3d0";
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(c, c, r - 1.6, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "#8ea4a6";
    g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const k = (i * Math.PI) / 4;
      g.beginPath();
      g.moveTo(c - Math.cos(k) * (r - 3), c - Math.sin(k) * (r - 3));
      g.lineTo(c + Math.cos(k) * (r - 3), c + Math.sin(k) * (r - 3));
      g.stroke();
    }
    rivet(g, c, c, Math.max(2.4, r * 0.24), "#f2b84b");
  });
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h);
  ctx.restore();
}

/** The body of a locomotive, 250 by 130, nose at the right, rail at its foot. */
function engineBody(tone, trim) {
  return bake.get(`engine:${tone}`, 262, 150, (g) => {
    // footplate and cow catcher
    paint(g, "metal", (c) => rr(c, 8, 110, 232, 14, 4), 8, 110, 232, 14, { tone: "#35505a" });
    g.fillStyle = "#22343c";
    g.beginPath();
    g.moveTo(232, 112);
    g.lineTo(258, 142);
    g.lineTo(226, 142);
    g.fill();
    g.strokeStyle = trim;
    g.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(232 + i * 2, 116);
      g.lineTo(232 + i * 7, 141);
      g.stroke();
    }
    // boiler
    paint(g, "enamel", (c) => rr(c, 98, 58, 130, 54, 24), 98, 58, 130, 54, { tone, round: "y", drop: 3 });
    for (const x of [122, 156, 190]) paint(g, "brass", (c) => rr(c, x, 56, 7, 58, 3), x, 56, 7, 58, { round: "y" });
    paint(g, "metal", (c) => rr(c, 216, 56, 18, 58, 8), 216, 56, 18, 58, { tone: "#2c424c", round: "y" });
    for (let y = 64; y < 112; y += 11) rivet(g, 225, y, 1.8);
    // chimney, dome, bell
    paint(g, "metal", (c) => c.rect(196, 26, 20, 34), 196, 26, 20, 34, { tone: "#2c424c", round: "x" });
    paint(g, "brass", (c) => rr(c, 190, 18, 32, 11, 4), 190, 18, 32, 11, {});
    paint(g, "brass", (c) => c.ellipse(150, 58, 17, 15, 0, Math.PI, 0), 133, 43, 34, 15, {});
    // headlamp
    paint(g, "brass", (c) => rr(c, 230, 62, 16, 18, 4), 230, 62, 16, 18, {});
    g.fillStyle = "#fff4cc";
    g.beginPath();
    g.arc(244, 71, 6, 0, Math.PI * 2);
    g.fill();
    // the open cab: back post, roof, low side door
    paint(g, "wood", (c) => c.rect(10, 16, 8, 96), 10, 16, 8, 96, { tone: "#8a5a34" });
    paint(g, "wood", (c) => c.rect(92, 16, 8, 96), 92, 16, 8, 96, { tone: "#8a5a34" });
    paint(g, "enamel", (c) => rr(c, 2, 4, 108, 16, 7), 2, 4, 108, 16, { tone: "#c7643f", drop: 3 });
    g.fillStyle = trim;
    g.fillRect(6, 17, 100, 3);
  }, 1.3);
}

/** The cab's side, drawn over whoever stands in it. */
function cabSide(tone, trim) {
  return bake.get(`cab:${tone}`, 100, 36, (g) => {
    paint(g, "enamel", (c) => rr(c, 2, 2, 94, 32, 5), 2, 2, 94, 32, { tone });
    g.strokeStyle = trim;
    g.lineWidth = 2;
    rr(g, 7, 7, 84, 22, 4);
    g.stroke();
    for (const x of [12, 86]) rivet(g, x, 12, 2);
  }, 1.3);
}

const rider = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: 1.2, pose: "" };
const mate = { x: 0, y: 0, face: 1, mood: "happy", t: 0, scale: 1 };

/**
 * A locomotive with its nose at x on a rail at y.
 * @param {{ tone?: string, trim?: string, t: number, crew?: boolean, lamp?: boolean, pose?: string, scale?: number }} o
 */
export function engine(ctx, x, y, o) {
  const k = o.scale || 1;
  const tone = o.tone || "#1f8a86";
  const trim = o.trim || "#f2b84b";
  contact(ctx, x - 130 * k, y + 8, 135 * k, 0.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  put(ctx, engineBody(tone, trim), -250, -144);
  if (o.crew) {
    rider.x = -196;
    rider.y = -30;
    rider.t = o.t;
    rider.pose = o.pose || "";
    drawWren(ctx, rider);
  }
  put(ctx, cabSide(tone, trim), -244, -68);
  const spin = x / 22;
  wheel(ctx, -208, -13, 21, spin);
  wheel(ctx, -156, -13, 21, spin);
  for (const wx of [-92, -44]) wheel(ctx, wx, -10, 18, (spin * 21) / 18);
  wheel(ctx, -8, -5, 13, spin * 1.6);
  const ry = -13 + Math.sin(spin) * 9;
  const rx = Math.cos(spin) * 9;
  ctx.strokeStyle = "#cfdcd8";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-208 + rx, ry);
  ctx.lineTo(-156 + rx, ry);
  ctx.stroke();
  // smoke: three soft puffs from the chimney
  if (!motion.low)
    for (let i = 0; i < 4; i++) {
      const p = motion.calm ? i / 4 : (o.t * 0.5 + i / 4) % 1;
      ctx.fillStyle = `rgba(232,240,232,${0.34 * (1 - p)})`;
      ctx.beginPath();
      ctx.arc(-44 - p * 90, -134 - Math.sin(p * 3) * 22 - p * 20, 8 + p * 20, 0, Math.PI * 2);
      ctx.fill();
    }
  if (o.lamp && !motion.low) glow(ctx, 2, -73, 46, "rgba(255,240,190,0.9)", 0.45);
  if (o.crew) {
    mate.x = -90;
    mate.y = -168;
    mate.t = o.t;
    drawOri(ctx, mate);
  }
  ctx.restore();
}

/** One freight car, 56 wide, its left edge at x. kind: timber | grain | tank | flat. */
export function car(ctx, x, y, kind) {
  const s = bake.get(`car:${kind}`, 58, 56, (g) => {
    paint(g, "metal", (c) => rr(c, 2, 38, 52, 8, 2), 2, 38, 52, 8, { tone: "#2f454e" });
    if (kind === "timber") {
      for (const [lx, ly] of [[5, 28], [21, 28], [37, 28], [13, 15], [29, 15]]) {
        paint(g, "wood", (c) => c.ellipse(lx + 8, ly + 5, 9, 7.5, 0, 0, Math.PI * 2), lx - 1, ly - 3, 18, 15, { tone: "#b4804a", seed: lx + ly });
        g.strokeStyle = "#6d4a30";
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(lx + 8, ly + 5, 3.5, 0, Math.PI * 2);
        g.stroke();
      }
    } else if (kind === "grain") {
      paint(g, "enamel", (c) => {
        c.moveTo(3, 12);
        c.lineTo(53, 12);
        c.lineTo(44, 40);
        c.lineTo(12, 40);
        c.closePath();
      }, 3, 12, 50, 28, { tone: "#c9932f" });
      paint(g, "cloth", (c) => c.ellipse(28, 13, 23, 8, 0, Math.PI, 0), 5, 5, 46, 8, { tone: "#f0d38a" });
    } else if (kind === "tank") {
      paint(g, "enamel", (c) => rr(c, 3, 13, 50, 27, 13), 3, 13, 50, 27, { tone: "#c7643f", round: "y" });
      paint(g, "brass", (c) => rr(c, 22, 7, 12, 8, 3), 22, 7, 12, 8, {});
    } else {
      paint(g, "wood", (c) => rr(c, 2, 30, 52, 9, 2), 2, 30, 52, 9, { tone: "#8a5a34" });
      for (const px of [5, 48]) paint(g, "wood", (c) => c.rect(px, 18, 4, 13), px, 18, 4, 13, { tone: "#8a5a34" });
    }
  }, 1.3);
  put(ctx, s, x, y - 52);
  wheel(ctx, x + 14, y - 6, 7, x / 9);
  wheel(ctx, x + 42, y - 6, 7, x / 9);
}

const crews = new Map();
const LOOKS = [
  { skin: "#8d5a3a", coat: "#c7643f", hair: "cap", hairTone: "#1f4e69", build: 1.1, habit: "sway" },
  { skin: "#e0b08a", coat: "#1f8a86", hair: "scarf", hairTone: "#f2b84b", build: 1, habit: "peek" },
  { skin: "#5f3b28", coat: "#5f8368", hair: "curls", hairTone: "#14222a", glasses: true, build: 1.05, habit: "tap" },
  { skin: "#c48a63", coat: "#c9932f", hair: "bun", hairTone: "#3a241c", build: 0.95, habit: "sway" },
];
const pose = { x: 0, y: 0, t: 0, scale: 1, mood: "wait", look: { x: 0, y: 0 } };
/** A station hand with a body and a habit; `id` keeps each one the same person. */
export function hand(ctx, id, x, y, t, mood, scale = 1.05) {
  let p = crews.get(id);
  if (!p) {
    p = new Person({ ...LOOKS[id % LOOKS.length], seed: id + 1 });
    crews.set(id, p);
  }
  pose.x = x;
  pose.y = y;
  pose.t = t;
  pose.mood = mood;
  pose.scale = scale;
  p.draw(ctx, pose);
}

function signal(ctx, x, y, open) {
  const post = bake.get("signal", 34, 130, (g) => {
    paint(g, "metal", (c) => c.rect(14, 40, 6, 88), 14, 40, 6, 88, { tone: "#4a6670", round: "x" });
    paint(g, "metal", (c) => rr(c, 4, 2, 26, 46, 10), 4, 2, 26, 46, { tone: "#152f3d", drop: 2 });
  });
  put(ctx, post, x - 17, y - 122);
  const ly = open ? y - 86 : y - 106;
  ctx.fillStyle = open ? PAL.ok : "#ef7a52";
  ctx.beginPath();
  ctx.arc(x, ly, 7, 0, Math.PI * 2);
  ctx.fill();
  if (!motion.low) glow(ctx, x, ly, 26, open ? PAL.ok : "#ef7a52", 0.55);
}

function lamp(ctx, x, y) {
  const s = bake.get("lamp", 40, 150, (g) => {
    paint(g, "metal", (c) => c.rect(18, 24, 5, 124), 18, 24, 5, 124, { tone: "#22404a", round: "x" });
    paint(g, "brass", (c) => rr(c, 9, 8, 23, 20, 6), 9, 8, 23, 20, {});
    g.fillStyle = "#fff0c0";
    g.fillRect(13, 13, 15, 11);
  });
  put(ctx, s, x - 20, y - 150);
  if (!motion.low) {
    shaft(ctx, x, y - 126, 54, 130, "#ffcf86", 0.16);
    pool(ctx, x, y, 60, "rgba(255,200,120,.35)", 0.6, 0.25);
  }
}

function tunnel(ctx, x, y, open) {
  const s = bake.get("tunnel", 250, 230, (g) => {
    paint(g, "stone", (c) => {
      c.moveTo(0, 230);
      c.quadraticCurveTo(20, 20, 140, 16);
      c.quadraticCurveTo(245, 20, 250, 230);
      c.closePath();
    }, 0, 16, 250, 214, { tone: "#5d7672" });
    paint(g, "plaster", (c) => {
      c.moveTo(30, 230);
      c.lineTo(30, 130);
      c.arc(105, 130, 75, Math.PI, 0);
      c.lineTo(180, 230);
      c.closePath();
    }, 30, 55, 150, 175, { tone: "#c9b79a" });
    g.fillStyle = "#04121c";
    g.beginPath();
    g.moveTo(45, 230);
    g.lineTo(45, 130);
    g.arc(105, 130, 60, Math.PI, 0);
    g.lineTo(165, 230);
    g.fill();
  });
  put(ctx, s, x, y - 210);
  if (open && !motion.low) glow(ctx, x + 105, y - 80, 70, "rgba(255,220,150,.8)", 0.5);
}

/** @param {{ words: Record<string, string>, lowfx: boolean, t: (k: string, v?: any) => string }} view */
export function draw(ctx, w, t, view) {
  const cam = view.cam;
  const tr = w.train;
  bank(ctx, cam, w);
  track(ctx, -320, w.len * MI + 640, RAIL);
  const left = cam.x - 700;
  const right = cam.x + cam.viewW + 100;
  for (let x = 200; x < w.len * MI; x += 440) if (x > left && x < right) lamp(ctx, x, RAIL);
  const active = nextStop(w);
  // Signs stand up for the signal being worked, and for the one just solved.
  const focus = signed(w);
  startInk();
  for (const s of w.stops) {
    const ox = s.x * MI;
    if (ox > right || ox + (s.span + 1) * MI < cam.x - 100) continue;
    const st = stateOf(w, s);
    setWriting(s === focus);
    SCENES[s.kind](ctx, { w, s, st, ox, t, view, active: s === active });
    signal(ctx, ox + 34, RAIL, !!s.done || st?.out === 1);
  }
  const ex = w.exit * MI - 60;
  tunnel(ctx, ex, RAIL, w.stops.every((s) => s.done));

  // The player's train: during a run it is wherever the mathematics put it.
  let x = tr.x * MI;
  const run = w.run;
  if (run) x = SCENES.trainX(w, run, x);
  const lane = run ? SCENES.trainY(run) : RAIL;
  engine(ctx, x, lane, {
    t,
    scale: run?.kind === "junction" ? 0.8 : 1.12,
    crew: true,
    lamp: true,
    pose: run && run.out !== undefined ? (run.out ? "celebrate" : "worry") : "",
  });
  setWriting(true);
  // Minute marks: where each train was at each whole minute of a paced run.
  if (run?.kind === "couple") {
    const whole = Math.floor(minutesAt(run, w.tick - run.t0));
    for (let m = 1; m <= whole && m <= 60; m++) SCENES.minuteMarks(ctx, w, run, m, view);
  }
}

/** The signal whose signs are up. */
export function signed(w) {
  if (w.run) return w.stops.find((s) => s.id === w.run.stop);
  return w.stops.find((s) => Math.abs(w.train.x - s.x) < (s.done ? 0.5 : 0.06));
}

/** Over everything in the world, confetti too: the student's work, then the signs and numbers. */
export function drawOverlay(ctx, view) {
  const cam = view.cam;
  const k = cam.scale;
  const screen = (i) => ({ name: i.name, thing: !!i.thing, tick: !!i.tick, x: (i.x - cam.x) * k, y: (i.y - cam.y) * k, w: i.w * k, h: i.h * k });
  const things = ink.filter((i) => i.thing);
  // Beside a console on a small screen the console says it all, readably.
  const signs = view.hush ? [] : ink.filter((i) => !i.thing);
  const min = signScale(view.cssPerUnit);
  cam.begin(ctx);
  for (const i of things) i.paint?.(ctx);
  if (k >= min) for (const i of signs) i.paint(ctx);
  ctx.restore();
  setLevelView(true);
  view.waiting = 0;
  if (k >= min) {
    view.boxes = [...things.filter((i) => !i.quiet), ...signs].map(screen);
    return;
  }
  // Too small to read at the world's size: each sign keeps its own, and finds room.
  const at = ink.filter((i) => !i.quiet).map(screen);
  const mid = (get, size) => (Math.min(...at.map(get)) + Math.max(...at.map((b) => get(b) + size(b)))) / 2;
  const cx = mid((b) => b.x, (b) => b.w);
  const cy = mid((b) => b.y, (b) => b.h);
  const grow = min / k;
  const wished = signs.map((i) => {
    const b = screen(i);
    // An axis title stays by its axis; a board spreads out from the middle.
    const spread = i.tick || i.stay ? 1 : grow;
    const x = i.tick || i.stay ? b.x + b.w / 2 : cx + (b.x + b.w / 2 - cx) * spread;
    const y = i.tick || i.stay ? b.y + b.h / 2 : cy + (b.y + b.h / 2 - cy) * spread;
    return { x: x - (i.w * min) / 2, y: y - (i.h * min) / 2, w: i.w * min, h: i.h * min, tick: i.tick };
  });
  const spots = place(wished, view.safe, things.map(screen));
  view.boxes = things.filter((i) => !i.quiet).map(screen);
  // Signs still waiting for room; none once the picture has settled.
  view.waiting = spots.filter((spot, n) => !spot && !signs[n].tick).length;
  setLevelView(false);
  signs.forEach((i, n) => {
    const spot = spots[n];
    if (!spot) return;
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.scale(min, min);
    ctx.translate(-i.x, -i.y);
    i.paint(ctx);
    ctx.restore();
    view.boxes.push({ name: i.name, thing: false, tick: !!i.tick, ...spot });
  });
  setLevelView(true);
}
