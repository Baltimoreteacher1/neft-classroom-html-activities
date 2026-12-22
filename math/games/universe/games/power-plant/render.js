// Power Plant — drawing. Reads the world, never writes it.
// Helix Station: a boiler hall at dusk that comes back to light as it is repaired.
// The mathematics is built INTO the machinery: a reactor's plate is its expression,
// its coils are its factors, a lift docks on the line cast for the power it needs.
// No machine prints what it put out: the structure shows that.

import { drawOri, drawWren, glow, label, PAL, rr, shadow, sky } from "../../runtime/art.js";
import { H, W } from "../../runtime/chrome.js";
import { pool, shaft, skyline } from "../../runtime/light.js";
import { Baker, contact, paint, put, rivet, slab } from "../../runtime/materials.js";
import { COIL_TICKS, ventActive, ventWarn } from "./rules.js";

const bake = new Baker();
const STEEL = "#56707a";
const BRASS = "#c9932f";
const COPPER = "#b86a3a";
const DECK = "#2d4a58";

/** What is only seen: doors sliding, lamps warming. */
export class Stage {
  constructor() {
    this.open = new Map();
    this.last = 0;
    this.dt = 0;
  }
  reset() {
    this.open.clear();
    this.last = 0;
  }
  step(t) {
    this.dt = Math.max(0, Math.min(0.05, t - this.last));
    this.last = t;
  }
  /** Ease a value toward 0 or 1. */
  ease(key, to, calm) {
    let v = this.open.get(key);
    if (v === undefined || calm) v = to;
    v += (to - v) * Math.min(1, this.dt * 5);
    this.open.set(key, v);
    return v;
  }
}

// ---------- the hall ----------
const far = () =>
  bake.get("far", 1200, 300, (g, w, h) => {
    skyline(g, w, h, { tone: "#2b5560", seed: 11, width: 90, lights: "#ffd98a", min: 0.12, max: 0.34 });
    // Cooling towers and tanks: this skyline is a power station, not a city.
    const tower = (x, s) => {
      paint(
        g,
        "plaster",
        (c) => {
          c.beginPath();
          c.moveTo(x - 80 * s, h);
          c.bezierCurveTo(x - 40 * s, h - 110 * s, x - 42 * s, h - 170 * s, x - 52 * s, h - 230 * s);
          c.lineTo(x + 52 * s, h - 230 * s);
          c.bezierCurveTo(x + 42 * s, h - 170 * s, x + 40 * s, h - 110 * s, x + 80 * s, h);
          c.closePath();
        },
        x - 80 * s,
        h - 230 * s,
        160 * s,
        230 * s,
        { tone: "#3b6068" },
      );
      g.fillStyle = "rgba(244,236,216,.14)";
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.arc(x + i * 14 * s - 20, h - 240 * s - i * 7 * s, (22 + i * 6) * s, 0, 7);
        g.fill();
      }
    };
    tower(190, 1);
    tower(345, 0.78);
    tower(960, 0.92);
    for (const [x, r] of [[640, 46], [735, 34]]) {
      paint(g, "metal", (c) => (c.beginPath(), c.arc(x, h - r - 30, r, 0, 7)), x - r, h - 2 * r - 30, 2 * r, 2 * r, { tone: "#436b73" });
      g.fillStyle = "#24464f";
      g.fillRect(x - r * 0.7, h - 36, 6, 36);
      g.fillRect(x + r * 0.7 - 6, h - 36, 6, 36);
    }
    g.fillStyle = "rgba(214,150,96,.16)";
    g.fillRect(0, h - 120, w, 120);
  });

const truss = () =>
  bake.get("truss", 640, 420, (g, w, h) => {
    const beam = (x, y, bw, bh, tone = "#1f3d47") => paint(g, "metal", (c) => rr(c, x, y, bw, bh, 3), x, y, bw, bh, { tone });
    g.strokeStyle = "#1c3741";
    g.lineWidth = 6;
    for (let x = 0; x < w; x += 80) {
      g.beginPath();
      g.moveTo(x, 34);
      g.lineTo(x + 40, 74);
      g.lineTo(x + 80, 34);
      g.stroke();
    }
    beam(0, 24, w, 14);
    beam(0, 72, w, 12);
    for (const x of [40, 360]) {
      beam(x, 0, 26, h);
      for (let y = 20; y < h; y += 46) rivet(g, x + 13, y, 2.4, "#7fa3a8");
    }
    // Pipe runs with flanges.
    for (const [y, r, tone] of [[210, 14, "#356069"], [242, 8, "#8a5634"], [330, 20, "#2e545e"]]) {
      paint(g, "metal", (c) => rr(c, 0, y, w, r * 1.6, 2), 0, y, w, r * 1.6, { tone, round: "y" });
      for (let x = 100; x < w; x += 170) beam(x, y - 3, 10, r * 1.6 + 6, "#456d74");
    }
  });

export function drawBackdrop(ctx, cam, w, t, lowfx) {
  const restored = w.devices.filter((d) => d.phase === "dock").length / w.devices.length;
  sky(ctx, W, H, "#0d2434", "#1f5560", `rgba(236,160,88,${0.26 + restored * 0.3})`);
  if (lowfx) return;
  const f = far();
  for (let x = (cam.parallax(0.12) % f.w) - f.w; x < W; x += f.w) slab(ctx, f, x, H - f.h - 40);
  const m = truss();
  ctx.globalAlpha = 0.85;
  for (let x = (cam.parallax(0.45) % m.w) - m.w; x < W; x += m.w) slab(ctx, m, x, 60);
  ctx.globalAlpha = 1;
  // Hanging lamps wake as the station does.
  for (let i = 0; i < 6; i++) {
    const x = ((((i * 270 + cam.parallax(0.6)) % 1620) + 1620) % 1620) - 160;
    const on = i / 6 < restored + 0.2;
    ctx.fillStyle = "#0c202a";
    ctx.fillRect(x - 1.5, 0, 3, 74);
    ctx.fillStyle = on ? "#ffdf9c" : "#4a6a70";
    rr(ctx, x - 14, 72, 28, 12, 6);
    ctx.fill();
    if (on) shaft(ctx, x, 84, 90, 340, "#ffcf86", 0.22 + 0.02 * Math.sin(t + i));
  }
}

// ---------- structure ----------
const wall = () =>
  bake.get("wall", 160, 160, (g) => {
    paint(g, "metal", (c) => rr(c, 0, 0, 160, 160, 0), 0, 0, 160, 160, { tone: DECK, seed: 4 });
    g.fillStyle = "rgba(3,14,20,.45)";
    g.fillRect(0, 0, 160, 2);
    g.fillRect(0, 80, 160, 2);
    g.fillRect(0, 0, 2, 80);
    g.fillRect(80, 80, 2, 80);
    g.fillStyle = "rgba(255,240,205,.08)";
    g.fillRect(0, 2, 160, 2);
    g.fillRect(0, 82, 160, 2);
    for (const [x, y] of [[9, 10], [151, 10], [9, 70], [151, 70], [89, 90], [71, 90], [89, 150], [71, 150]]) rivet(g, x, y, 2.2, "#8fb0b2");
  });
const lip = () =>
  bake.get("lip", 160, 22, (g) => {
    paint(g, "brass", (c) => rr(c, 0, 0, 160, 9, 1), 0, 0, 160, 9, { seed: 9 });
    g.fillStyle = "#0b1d26";
    for (let x = 4; x < 160; x += 12) g.fillRect(x, 3, 6, 3);
    const v = g.createLinearGradient(0, 9, 0, 22);
    v.addColorStop(0, "rgba(2,13,18,.6)");
    v.addColorStop(1, "rgba(2,13,18,0)");
    g.fillStyle = v;
    g.fillRect(0, 9, 160, 13);
  });

/** Repeat a tile across a rectangle, cut at the edges. */
function fill(ctx, s, x, y, w, h) {
  const k = s.img.width / s.w;
  for (let dy = 0; dy < h; dy += s.h)
    for (let dx = 0; dx < w; dx += s.w) {
      const cw = Math.min(s.w, w - dx);
      const ch = Math.min(s.h, h - dy);
      ctx.drawImage(s.img, 0, 0, cw * k, ch * k, x + dx, y + dy, cw, ch);
    }
}

function drawSolid(ctx, s, view) {
  if (s.kind === "floor" || s.kind === "block") {
    fill(ctx, wall(), s.x, s.y, s.w, Math.min(s.h, 620 - s.y));
    fill(ctx, lip(), s.x, s.y, s.w, 22);
    ctx.fillStyle = "rgba(255,228,170,.18)";
    ctx.fillRect(s.x, s.y, 2, Math.min(s.h, 620 - s.y));
    ctx.fillStyle = "rgba(2,13,18,.5)";
    ctx.fillRect(s.x + s.w - 4, s.y, 4, Math.min(s.h, 620 - s.y));
  } else if (s.kind === "ledge") {
    put(ctx, bake.get(`ledge${s.w}`, s.w, 30, (g) => {
      paint(g, "brass", (c) => rr(c, 0, 0, s.w, 12, 4), 0, 0, s.w, 12, { seed: s.w });
      g.strokeStyle = "#24434d";
      g.lineWidth = 4;
      g.beginPath();
      for (const x of [14, s.w - 14]) {
        g.moveTo(x, 12);
        g.lineTo(x + (x < s.w / 2 ? 18 : -18), 30);
      }
      g.stroke();
    }), s.x, s.y);
  } else if (s.kind === "gate") drawGate(ctx, s, view);
}

function drawGate(ctx, s, view) {
  const door = bake.get(`door${s.h}`, s.w, s.h, (g, w, h) => {
    paint(g, "metal", (c) => rr(c, 1, 0, w - 2, h, 3), 1, 0, w - 2, h, { tone: "#8b4a36", round: "x" });
    for (let y = 16; y < h - 10; y += 34) {
      paint(g, "metal", (c) => rr(c, 0, y, w, 10, 2), 0, y, w, 10, { tone: "#5d3326" });
      rivet(g, 5, y + 5);
      rivet(g, w - 5, y + 5);
    }
    g.fillStyle = PAL.gold;
    for (let y = h - 26; y < h; y += 10) g.fillRect(3, y, w - 6, 4);
  });
  const up = view.stage.ease(s.id, s.open ? 1 : 0, view.calm);
  const lift = up * (s.h - 16);
  const k = door.img.width / door.w;
  ctx.drawImage(door.img, 0, lift * k, door.img.width, (s.h - lift) * k, s.x, s.y, s.w, s.h - lift);
  put(ctx, bake.get("housing", 52, 24, (g) => {
    paint(g, "metal", (c) => rr(c, 0, 0, 52, 22, 5), 0, 0, 52, 22, { tone: "#2a4a55" });
    for (const x of [7, 45]) rivet(g, x, 11);
  }), s.x + s.w / 2 - 26, s.y - 8);
  lamp(ctx, s.x + s.w / 2, s.y + 3, s.open ? PAL.ok : PAL.terra, view);
}

function lamp(ctx, x, y, color, view) {
  if (!view.lowfx) glow(ctx, x, y, 18, color, 0.7);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, 7);
  ctx.fill();
}

/** A cast brass sign: what a structure needs, or what a machine is. */
function sign(ctx, x, y, text, size, ok) {
  ctx.font = `700 ${size}px system-ui,sans-serif`;
  const w = Math.ceil((ctx.measureText(text).width + 22) / 4) * 4;
  const h = size + 14;
  put(ctx, bake.get(`sign${w}x${h}${ok ? "ok" : ""}`, w, h + 3, (g) => {
    paint(g, "brass", (c) => rr(c, 0, 0, w, h, 6), 0, 0, w, h, { tone: ok ? "#7fae6a" : BRASS, drop: 2, seed: w });
    g.fillStyle = "#0b222c";
    rr(g, 4, 4, w - 8, h - 8, 4);
    g.fill();
  }), x - w / 2, y - h / 2);
  label(ctx, text, x, y + 1, size, PAL.cream);
}

function drawLift(ctx, w, d, view) {
  const s = w.solids[d.solid];
  const top = d.y - 216 - 16;
  for (const x of [d.x + 4, d.x + d.w - 12])
    put(ctx, bake.get("rail", 8, 232, (g) => {
      paint(g, "metal", (c) => rr(c, 0, 0, 8, 232, 3), 0, 0, 8, 232, { tone: STEEL, round: "x" });
      for (let y = 12; y < 232; y += 20) rivet(g, 4, y, 1.8);
    }), x, top);
  // The hydraulic ram under the platform.
  const cx = d.x + d.w / 2;
  const tall = d.y + 40 - s.y;
  ctx.fillStyle = "#a9bcc0";
  ctx.fillRect(cx - 7, s.y + 12, 14, tall);
  ctx.fillStyle = "#e8f1ee";
  ctx.fillRect(cx - 4, s.y + 12, 3, tall);
  put(ctx, bake.get("ram", 36, 44, (g) => paint(g, "copper", (c) => rr(c, 0, 0, 36, 44, 4), 0, 0, 36, 44, { tone: COPPER, round: "x" })), cx - 18, d.y + 30);
  put(ctx, bake.get(`plat${s.w}`, s.w, 20, (g) => {
    paint(g, "metal", (c) => rr(c, 0, 0, s.w, 16, 4), 0, 0, s.w, 16, { tone: "#6b868d" });
    g.fillStyle = PAL.gold;
    for (let x = 6; x < s.w - 10; x += 18) {
      g.beginPath();
      g.moveTo(x, 14);
      g.lineTo(x + 7, 4);
      g.lineTo(x + 13, 4);
      g.lineTo(x + 6, 14);
      g.fill();
    }
  }), s.x, s.y);
  // The dock line: where the power this structure needs puts the platform.
  const dockY = d.y - d.need * d.unit;
  const ok = d.phase === "dock";
  ctx.fillStyle = ok ? PAL.ok : PAL.gold;
  for (let x = d.x - 14; x < d.x + d.w + 10; x += 14) ctx.fillRect(x, dockY - 2, 9, 3);
  lamp(ctx, d.x + d.w + 16, dockY, ok ? PAL.ok : d.phase === "trip" ? PAL.terra : PAL.gold, view);
  sign(ctx, d.x + d.w / 2, dockY - 26, `${view.words.needs} ${d.need}`, 18, ok);
}

function drawBridge(ctx, w, d, view) {
  const s = w.solids[d.solid];
  const ok = d.phase === "dock";
  const anchor = (x) =>
    put(ctx, bake.get("anchor", 26, 60, (g) => {
      paint(g, "metal", (c) => rr(c, 3, 8, 20, 52, 4), 3, 8, 20, 52, { tone: "#3d5f68", round: "x" });
      paint(g, "brass", (c) => rr(c, 0, 0, 26, 12, 3), 0, 0, 26, 12);
    }), x - 13, d.y - 8);
  anchor(d.x - 6);
  anchor(d.x + d.span + 6);
  lamp(ctx, d.x + d.span + 6, d.y - 16, ok ? PAL.ok : d.phase === "trip" ? PAL.terra : PAL.gold, view);
  sign(ctx, d.x + d.span / 2, d.y - 92, `${view.words.needs} ${d.need}`, 18, ok);
  if (s.w <= 1) return;
  // Girder: structural panels of one length, whatever the power units are.
  const girder = bake.get("girder", 30, 34, (g) => {
    paint(g, "metal", (c) => rr(c, 0, 0, 30, 10, 1), 0, 0, 30, 10, { tone: "#7b969c" });
    g.strokeStyle = "#4e6d75";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 10);
    g.lineTo(15, 30);
    g.lineTo(30, 10);
    g.stroke();
    g.fillStyle = "#4e6d75";
    g.fillRect(0, 28, 30, 4);
    rivet(g, 4, 5, 1.8);
  });
  fill(ctx, girder, s.x, s.y, s.w, girder.h);
  ctx.fillStyle = d.phase === "trip" ? PAL.terra : PAL.tealGlow;
  ctx.fillRect(s.x + s.w - 5, s.y - 2, 6, 14);
}

// ---------- machines ----------
const vessel = (by) =>
  bake.get(`vessel${by}`, 76, 108, (g) => {
    const tone = by === "wren" ? COPPER : "#6f8d74";
    paint(g, "copper", (c) => rr(c, 8, 10, 60, 92, 24), 8, 10, 60, 92, { tone, round: "x", drop: 3 });
    for (const y of [26, 84]) {
      paint(g, "brass", (c) => rr(c, 4, y, 68, 9, 3), 4, y, 68, 9, { round: "x" });
      for (const x of [12, 38, 64]) rivet(g, x, y + 4.5, 2);
    }
    paint(g, "metal", (c) => rr(c, 0, 98, 76, 10, 3), 0, 98, 76, 10, { tone: "#35525b" });
    paint(g, "brass", (c) => rr(c, 30, 0, 16, 14, 4), 30, 0, 16, 14, { round: "x" });
  });

/** One coil: windings of copper on a brass former, `×base` stamped beside it. */
const coil = (lit) =>
  bake.get(`coil${lit ? 1 : 0}`, 44, 14, (g) => {
    paint(g, "brass", (c) => rr(c, 0, 1, 44, 12, 5), 0, 1, 44, 12, { tone: lit ? "#ffc861" : "#7a6a4c" });
    g.strokeStyle = lit ? "#8a4618" : "#3d3426";
    g.lineWidth = 2;
    for (let x = 6; x < 42; x += 5) {
      g.beginPath();
      g.moveTo(x, 2);
      g.lineTo(x - 3, 12);
      g.stroke();
    }
  });

/** The expression on a plate, exponent raised. An untried machine shows an empty slot. */
function exprPlate(ctx, x, y, base, exp) {
  put(ctx, bake.get("expr", 84, 46, (g) => {
    paint(g, "brass", (c) => rr(c, 0, 0, 84, 42, 8), 0, 0, 84, 42, { drop: 2 });
    g.fillStyle = "#08202a";
    rr(g, 5, 5, 74, 32, 5);
    g.fill();
    for (const sx of [3, 81]) rivet(g, sx, 21, 1.8);
  }), x - 42, y - 21);
  label(ctx, String(base), x - 9, y + 3, 24, PAL.cream);
  if (exp === null) {
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(x + 7, y - 14, 14, 16);
    ctx.setLineDash([]);
  } else label(ctx, String(exp), x + 15, y - 6, 18, PAL.gold);
}

/** A pipe that carries a high-mounted machine down to the deck. */
function strut(ctx, x, y, h) {
  put(ctx, bake.get(`strut${h}`, 18, h, (g) => paint(g, "metal", (c) => rr(c, 0, 0, 18, h, 3), 0, 0, 18, h, { tone: "#35525b", round: "x" })), x - 9, y);
}

function drawReactor(ctx, w, m, view) {
  const { x, y } = m;
  const charging = m.state === "charge";
  const ran = charging || m.state === "fire" || m.out > 0 || !!m.jam || m.held > 0;
  const base = m.jam ? m.jam.base : m.base;
  const exp = m.jam ? m.jam.exp : m.exp;
  // A feed of the core shows its setting always: it is set, not run.
  const shown = ran || m.target === 0;
  const lit = charging ? Math.min(exp, Math.floor(m.t / COIL_TICKS) + 1) : ran ? exp : 0;
  contact(ctx, x, y, 44);
  if (m.drives === "bridge1" && y < 300) strut(ctx, x, y, 340 - y);
  put(ctx, vessel(m.by), x - 38, y - 108);
  if (!view.lowfx && charging) glow(ctx, x, y - 78, 60, "rgba(255,190,90,1)", 0.45);
  // The coil rail above: one coil per factor, lit in the order it multiplies.
  if (shown && exp > 0) {
    ctx.fillStyle = "#8ea6aa";
    ctx.fillRect(x - 2, y - 112 - exp * 16, 4, exp * 16 + 8);
    for (let i = 0; i < exp; i++) {
      const cy = y - 122 - i * 16;
      const on = i < lit;
      put(ctx, coil(on), x - 22, cy - 7);
      if (on) {
        if (!view.lowfx && charging && i === lit - 1) glow(ctx, x, cy, 30, PAL.gold, 0.7);
        label(ctx, `×${base}`, x + 40, cy, 14, PAL.gold);
      }
    }
  }
  // A porthole with the furnace inside.
  ctx.fillStyle = "#1a0f0a";
  ctx.beginPath();
  ctx.arc(x, y - 66, 13, 0, 7);
  ctx.fill();
  ctx.fillStyle = charging ? "#ffd58a" : ran ? "#d97a3f" : "#3a4a4e";
  ctx.beginPath();
  ctx.arc(x, y - 66, 9 + (charging && !view.calm ? Math.sin(m.t * 0.5) * 2 : 0), 0, 7);
  ctx.fill();
  exprPlate(ctx, x, y + 36, base, shown ? exp : null);
  if (m.jam) lamp(ctx, x + 30, y - 96, PAL.terra, view);
}

function drawSequencer(ctx, m, view) {
  const { x, y } = m;
  const tokens = m.jam ? m.jam.tokens : m.tokens;
  const group = m.jam ? m.jam.group : m.group;
  contact(ctx, x, y, 80);
  strut(ctx, x - 80, y - 130, (y < 300 ? 340 : y) - y + 130);
  strut(ctx, x + 80, y - 130, (y < 300 ? 340 : y) - y + 130);
  put(ctx, bake.get("seqbody", 180, 52, (g) => {
    paint(g, "copper", (c) => rr(c, 2, 2, 176, 44, 22), 2, 2, 176, 44, { tone: "#3f7a7c", round: "y", drop: 3 });
    for (const bx of [20, 154]) paint(g, "brass", (c) => rr(c, bx, 0, 8, 48, 2), bx, 0, 8, 48, { round: "y" });
  }), x - 90, y - 172);
  // The expression, stamped along the pipe; the clamp is a pair of brass jaws.
  const widths = tokens.map((t, k) => (tokens[k - 1] === "^" ? 12 : t === "^" ? 2 : 18));
  let cx = x - widths.reduce((a, b) => a + b, 0) / 2;
  const at = [];
  tokens.forEach((t, k) => {
    at.push(cx);
    const mid = cx + widths[k] / 2;
    cx += widths[k];
    if (t === "^") return;
    const up = tokens[k - 1] === "^";
    label(ctx, String(t), mid, y - (up ? 156 : 148), up ? 15 : 21, PAL.cream);
  });
  if (group) {
    const a = at[group[0]] - 1;
    const b = at[group[1]] + widths[group[1]] + 1;
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (const [px, dir] of [[a, 1], [b, -1]]) {
      ctx.moveTo(px + dir * 6, y - 168);
      ctx.lineTo(px, y - 162);
      ctx.lineTo(px, y - 134);
      ctx.lineTo(px + dir * 6, y - 128);
    }
    ctx.stroke();
  }
  // Stage lamps: one per operation, lighting in the machine's own order.
  const ops = tokens.filter((t) => typeof t !== "number").length;
  const done = m.state === "charge" ? Math.floor(m.t / 30) + 1 : m.out ? ops : 0;
  for (let i = 0; i < ops; i++) lamp(ctx, x + (i - (ops - 1) / 2) * 22, y - 116, i < done ? PAL.tealGlow : "#40585e", view);
  if (m.jam) lamp(ctx, x + 84, y - 176, PAL.terra, view);
}

function drawCore(ctx, w, d, m, t, view) {
  const x = d.x;
  const y = d.y;
  const stable = d.phase === "dock";
  if (!view.lowfx) glow(ctx, x, y, 170, stable ? PAL.ok : PAL.terra, 0.3 + (view.calm ? 0 : 0.08 * Math.sin(t * 3)));
  put(ctx, bake.get("core", 160, 160, (g) => {
    paint(g, "metal", (c) => (c.beginPath(), c.arc(80, 80, 76, 0, 7)), 4, 4, 152, 152, { tone: "#42646c", drop: 4 });
    paint(g, "brass", (c) => (c.beginPath(), c.arc(80, 80, 56, 0, 7)), 24, 24, 112, 112);
    g.fillStyle = "#08202a";
    g.beginPath();
    g.arc(80, 80, 46, 0, 7);
    g.fill();
    for (let i = 0; i < 12; i++) rivet(g, 80 + Math.cos(i * 0.5236) * 68, 80 + Math.sin(i * 0.5236) * 68, 2.6);
  }), x - 80, y - 80);
  ctx.lineWidth = 7;
  for (let i = 0; i < m.loads.length; i++) {
    ctx.strokeStyle = i < d.phaseIndex ? PAL.ok : i === d.phaseIndex ? PAL.gold : "#284a54";
    ctx.beginPath();
    const a0 = -Math.PI / 2 + (i / m.loads.length) * Math.PI * 2 + 0.08;
    ctx.arc(x, y, 62, a0, a0 + (Math.PI * 2) / m.loads.length - 0.16);
    ctx.stroke();
  }
  label(ctx, stable ? "✓" : String(m.loads[d.phaseIndex]), x, y - 6, 34, stable ? PAL.ok : PAL.gold);
  label(ctx, stable ? view.words.stable : view.words.load, x, y + 24, 16, PAL.muted);
  contact(ctx, m.x, m.y, 100);
  put(ctx, bake.get("combiner", 210, 80, (g) => {
    paint(g, "metal", (c) => rr(c, 5, 6, 200, 72, 12), 5, 6, 200, 72, { tone: "#2f515a", drop: 3 });
    for (const rx of [14, 196]) for (const ry of [15, 69]) rivet(g, rx, ry);
  }), m.x - 105, m.y - 78);
  sign(ctx, m.x, m.y + 36, "A + B × C", 22, stable);
  // One dial lamp per load, green once the core has taken it.
  for (let i = 0; i < m.loads.length; i++)
    lamp(ctx, m.x + (i - 1) * 40, m.y - 40, i < d.phaseIndex ? PAL.ok : "#7b9296", view);
  for (const [i, part] of m.parts.entries()) {
    const p = w.machines.find((q) => q.id === part);
    label(ctx, "ABC"[i], p.x - 34, p.y - 66, 22, PAL.gold);
  }
}

// ---------- the small things ----------
function drawProps(ctx, w, t, view) {
  const e = w.exit;
  if (!view.lowfx) glow(ctx, e.x + e.w / 2, e.y + e.h / 2 + 10, 100, PAL.gold, 0.45);
  put(ctx, bake.get("exit", 100, 124, (g) => {
    paint(g, "brass", (c) => rr(c, 6, 4, 88, 120, 34), 6, 4, 88, 120, { drop: 3 });
    const v = g.createLinearGradient(0, 20, 0, 124);
    v.addColorStop(0, "#ffe6ad");
    v.addColorStop(1, "#e0913f");
    g.fillStyle = v;
    rr(g, 18, 16, 64, 108, 26);
    g.fill();
  }), e.x + e.w / 2 - 50, e.y + e.h - 124);
  label(ctx, "➜", e.x + e.w / 2, e.y + e.h - 56, 30, "#5a3208");
  for (const c of w.checkpoints) {
    put(ctx, bake.get("post", 16, 60, (g) => paint(g, "metal", (p) => rr(p, 5, 6, 6, 54, 2), 5, 6, 6, 54, { tone: STEEL, round: "x" })), c.x - 8, c.y - 60);
    lamp(ctx, c.x, c.y - 56, c.hit ? PAL.ok : "#7b9296", view);
  }
  for (const b of w.benches) {
    contact(ctx, b.x, b.y, 56);
    put(ctx, bake.get(`bench${b.kind}`, 110, 56, (g) => {
      for (const lx of [10, 92]) paint(g, "wood", (c) => rr(c, lx, 22, 9, 34, 2), lx, 22, 9, 34, { tone: "#6d4527" });
      paint(g, "wood", (c) => rr(c, 2, 20, 106, 14, 4), 2, 20, 106, 14, { tone: "#a8723f", plank: 30, drop: 3 });
      // The crate of coils, or a rack of clamps.
      paint(g, "wood", (c) => rr(c, 14, 4, 34, 18, 3), 14, 4, 34, 18, { tone: "#8a5a30", plank: 9 });
      g.strokeStyle = BRASS;
      g.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        if (b.kind === "coil") g.ellipse(64 + i * 13, 13, 5, 7, 0, 0, 7);
        else {
          g.moveTo(68 + i * 12, 4);
          g.arc(70 + i * 12, 12, 8, -2.2, 2.2, true);
        }
        g.stroke();
      }
    }), b.x - 55, b.y - 56);
    sign(ctx, b.x, b.y - 74, view.words.bench, 16, false);
  }
  for (const c of w.calls) {
    put(ctx, bake.get("call", 28, 50, (g) => {
      paint(g, "metal", (p) => rr(p, 4, 6, 20, 44, 6), 4, 6, 20, 44, { tone: "#4f7a68", round: "x" });
      paint(g, "brass", (p) => rr(p, 6, 0, 16, 16, 8), 6, 0, 16, 16);
    }), c.x - 14, c.y - 50);
    lamp(ctx, c.x, c.y - 42, PAL.sage, view);
  }
}

function drawHazards(ctx, w, t, view) {
  for (const v of w.vents) {
    put(ctx, bake.get(`grate${v.w}`, v.w + 8, 12, (g) => {
      paint(g, "metal", (c) => rr(c, 0, 0, v.w + 8, 10, 3), 0, 0, v.w + 8, 10, { tone: "#46626a" });
      g.fillStyle = "#08161c";
      for (let x = 6; x < v.w; x += 9) g.fillRect(x, 2, 4, 6);
    }), v.x - 4, v.y - 6);
    if (ventWarn(v)) {
      lamp(ctx, v.x - 8, v.y - 4, PAL.gold, view);
      if (!view.lowfx) glow(ctx, v.x + v.w / 2, v.y - 6, 30, PAL.gold, view.calm ? 0.6 : 0.4 + 0.3 * Math.sin(t * 16));
    }
    if (ventActive(v)) {
      ctx.fillStyle = "rgba(244,236,216,.3)";
      for (let i = 0; i < 9; i++) {
        const k = view.calm ? i / 9 : (i / 9 + t * 1.6) % 1;
        ctx.beginPath();
        ctx.arc(v.x + v.w / 2 + Math.sin(i * 2.4) * 8 * k, v.y - k * 118, 8 + k * 15, 0, 7);
        ctx.fill();
      }
    }
  }
  for (const b of w.bots) {
    contact(ctx, b.x + b.w / 2, b.y, 22);
    put(ctx, bake.get("bot", 40, 36, (g) => {
      paint(g, "metal", (c) => rr(c, 3, 2, 34, 26, 10), 3, 2, 34, 26, { tone: "#c4663c", drop: 2 });
      for (const x of [11, 29]) {
        g.fillStyle = "#122630";
        g.beginPath();
        g.arc(x, 29, 7, 0, 7);
        g.fill();
        rivet(g, x, 29, 2.6);
      }
    }), b.x - 3, b.y - b.h - 4);
    lamp(ctx, b.x + b.w / 2 + b.dir * 8, b.y - b.h / 2 - 5, PAL.cream, view);
  }
  const s = w.pulse;
  if (s?.period) {
    if (s.t > s.period - 70) lamp(ctx, 14, 506, PAL.gold, view);
    if (s.x >= 0) {
      if (!view.lowfx) glow(ctx, s.x, 506, 44, PAL.terra, 0.8);
      ctx.fillStyle = "#ffc08a";
      rr(ctx, s.x - 6, 494, 12, 26, 6);
      ctx.fill();
    }
  }
}

const hero = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: 1.1, acting: false };
const helper = { x: 0, y: 0, face: 1, mood: "curious", t: 0, talk: 0, scale: 1.05 };

/** @param {{words: Record<string, string>, oriMood: string, lowfx: boolean, calm: boolean, acting: boolean, talk: boolean, stage: Stage}} view */
export function draw(ctx, w, t, view) {
  view.stage.step(t);
  for (const d of w.devices) {
    if (d.kind === "lift") drawLift(ctx, w, d, view);
    if (d.kind === "bridge") drawBridge(ctx, w, d, view);
  }
  for (const s of w.solids) if (s.kind !== "lift" && s.kind !== "bridge") drawSolid(ctx, s, view);
  for (const d of w.devices) {
    if (d.kind !== "gate") continue;
    const s = w.solids[d.gateSolid];
    sign(ctx, s.x - 52, s.y + 96, `${view.words.needs} ${d.need}`, 18, d.phase === "dock");
  }
  if (!view.lowfx) for (const m of w.machines) if (m.kind !== "combo") pool(ctx, m.x, m.y, 90, "rgba(255,196,120,1)", 0.16, 0.24);
  drawProps(ctx, w, t, view);
  for (const m of w.machines) {
    if (m.kind === "power") drawReactor(ctx, w, m, view);
    else if (m.kind === "ops") drawSequencer(ctx, m, view);
    else drawCore(ctx, w, w.devices.find((d) => d.id === m.drives), m, t, view);
  }
  drawHazards(ctx, w, t, view);

  const p = w.p;
  shadow(ctx, p.x + p.w / 2, p.y + p.h, 18, p.ground ? 0.35 : 0.15);
  if (w.stun > 0 && !view.calm && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.5;
  hero.x = p.x + p.w / 2;
  hero.y = p.y + p.h;
  hero.face = p.face;
  hero.vx = p.vx;
  hero.vy = p.vy;
  hero.ground = p.ground;
  hero.dash = p.dashT;
  hero.landed = p.landed;
  hero.t = t;
  hero.acting = view.acting;
  drawWren(ctx, hero);
  ctx.globalAlpha = 1;
  helper.x = w.ori.x;
  helper.y = w.ori.y - 8;
  helper.face = p.x > w.ori.x ? 1 : -1;
  helper.mood = view.oriMood;
  helper.t = t;
  helper.talk = view.talk ? 1 : 0;
  drawOri(ctx, helper);
}

/** Screen-space: the coil budget, when the level has one. */
export function drawOverlay(ctx, w, words) {
  if (w.coils < 0) return;
  sign(ctx, W - 90, H - 30, `${words.coils}: ${w.coils}`, 18, false);
}
