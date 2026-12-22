// The Equilibrium Vault, painted once. Everything here is still: the deep hall
// seen through the arches, each room's stone wall, the floor, the machines, the
// weights and crates, and the out-of-focus things in front. render.js moves the
// light, the beam and the people over it. One key light, from the upper left.

import { defocus, haze, pool, shaft } from "../../runtime/light.js";
import { Baker, dice, mix, paint, rivet, rr } from "../../runtime/materials.js";

export const bake = new Baker();
const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';
const BRASS = "#c9922f";
const IRON = "#4d666c";

/* ---------- helpers ---------- */
function box(g, kind, x, y, w, h, r, o) {
  paint(g, kind, (c) => rr(c, x, y, w, h, r), x, y, w, h, o);
}
function disc(g, kind, x, y, r, o) {
  paint(g, kind, (c) => { c.beginPath(); c.arc(x, y, r, 0, 7); }, x - r, y - r, r * 2, r * 2, o);
}
export function words(g, text, x, y, size, color, edge = "rgba(2,13,18,.75)") {
  g.font = `700 ${size}px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = size * 0.22;
  g.strokeStyle = edge;
  g.strokeText(text, x, y + 1);
  g.fillStyle = color;
  g.fillText(text, x, y);
}
function gear(g, x, y, r, teeth, tone) {
  g.fillStyle = tone;
  g.beginPath();
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const q = i % 4 < 2 ? r : r * 0.84;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.arc(x, y, r * 0.52, 0, 7, true);
  g.fill("evenodd");
  for (let i = 0; i < 6; i++) {
    g.save();
    g.translate(x, y);
    g.rotate((i / 6) * Math.PI * 2);
    g.fillRect(-r * 0.05, 0, r * 0.1, r * 0.56);
    g.restore();
  }
  g.beginPath();
  g.arc(x, y, r * 0.18, 0, 7);
  g.fill();
}
function chainDown(g, x, y0, y1, tone, s = 1) {
  g.strokeStyle = tone;
  g.lineWidth = 2.6 * s;
  for (let y = y0, i = 0; y < y1; y += 9 * s, i++) {
    g.beginPath();
    g.ellipse(x, y, (i % 2 ? 1.4 : 4) * s, 6.5 * s, 0, 0, 7);
    g.stroke();
  }
}

/* ---------- the deep hall (seen through the arches, drifting slowly) ---------- */
function paintFar(g, w, h) {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, "#07202b");
  s.addColorStop(0.45, "#135058");
  s.addColorStop(0.72, "#8d9a78");
  s.addColorStop(0.86, "#c99152");
  s.addColorStop(1, "#4a3a28");
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  pool(g, w * 0.5, 330, 260, "rgba(255,206,120,.5)", 0.8, 0.7);
  // Three ranks of columns and arches, each darker and sharper than the one behind.
  const ranks = [
    ["#3f7470", 90, 190, 20, 14],
    ["#245359", 144, 150, 30, 40],
    ["#123842", 240, 100, 48, 0],
  ];
  ranks.forEach(([tone, step, top, wide, off], k) => {
    g.fillStyle = tone;
    for (let x = off - step; x < w + step; x += step) {
      g.fillRect(x, top, wide, h - top);
      g.fillRect(x - 6, top, wide + 12, 10);
      g.fillStyle = "rgba(255,232,180,.22)";
      g.fillRect(x, top + 10, 3, h - top);
      g.fillStyle = tone;
      g.beginPath();
      g.moveTo(x + wide, top + 10);
      g.quadraticCurveTo(x + wide, top - step * 0.42, x + step / 2 + wide / 2, top - step * 0.42);
      g.quadraticCurveTo(x + step, top - step * 0.42, x + step, top + 10);
      g.lineTo(x + step, top - step);
      g.lineTo(x + wide, top - step);
      g.fill();
    }
    if (k === 0) {
      gear(g, 190, 250, 70, 14, "#35665f");
      gear(g, 268, 298, 38, 9, "#35665f");
      gear(g, 560, 214, 90, 18, "#35665f");
    }
    if (k === 1) {
      // A great balance stands far off in the hall.
      g.fillStyle = "#1c4a51";
      g.fillRect(356, 190, 9, 200);
      g.fillRect(262, 196, 196, 7);
      g.fillRect(330, 386, 60, 10);
      for (const x of [268, 452]) {
        g.strokeStyle = "#1c4a51";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x - 30, 268);
        g.lineTo(x, 200);
        g.lineTo(x + 30, 268);
        g.stroke();
        g.beginPath();
        g.ellipse(x, 268, 36, 9, 0, 0, Math.PI);
        g.fill();
      }
    }
    if (k < 2) haze(g, w, h, "#b7a26c", 0.02, 0.32);
  });
  for (const [x, len] of [[60, 190], [318, 120], [502, 240], [664, 150]]) chainDown(g, x, 0, len, "#0c2a33", 1.3);
}
export const far = () => bake.get("far", 720, 540, paintFar);

/* ---------- one room's wall ---------- */
export const WALL_W = 980;
export const WALL_TOP = -40;
const ARCHES = [[92, 214], [668, 214]];
function archPath(g, x, w) {
  g.moveTo(x, 372);
  g.lineTo(x, 190);
  g.arc(x + w / 2, 190, w / 2, Math.PI, 0);
  g.lineTo(x + w, 372);
  g.closePath();
}
function paintWall(g) {
  g.translate(0, -WALL_TOP);
  const r = dice(311);
  g.save();
  g.beginPath();
  g.rect(0, WALL_TOP, WALL_W, 520 - WALL_TOP);
  for (const [x, w] of ARCHES) archPath(g, x, w);
  g.clip("evenodd");
  // Ashlar courses, cool stone warmed where the lamps reach.
  g.fillStyle = "#14303a";
  g.fillRect(0, WALL_TOP, WALL_W, 560);
  for (let row = 0, y = WALL_TOP; y < 520; y += 44, row++)
    for (let x = row % 2 ? -52 : 0; x < WALL_W; x += 104) {
      const tone = mix("#3c5f63", "#28474f", r());
      box(g, "stone", x + 2, y + 2, 100, 40, 3, { tone, edge: 2.2, rim: 0.5 });
    }
  // Light from the lamp over the balance, falling off to the sides.
  pool(g, 470, 180, 330, "rgba(255,190,100,.34)", 1, 0.95);
  const down = g.createLinearGradient(0, 300, 0, 520);
  down.addColorStop(0, "rgba(3,16,22,0)");
  down.addColorStop(1, "rgba(3,16,22,.66)");
  g.fillStyle = down;
  g.fillRect(0, 300, WALL_W, 220);
  const up = g.createLinearGradient(0, WALL_TOP, 0, 150);
  up.addColorStop(0, "rgba(3,16,22,.85)");
  up.addColorStop(1, "rgba(3,16,22,0)");
  g.fillStyle = up;
  g.fillRect(0, WALL_TOP, WALL_W, 190);
  // The great round seal behind the balance: relief, not a light, so the beam stays in front.
  g.translate(470, 262);
  for (const [rad, a] of [[178, 0.42], [150, 0.3], [96, 0.25]]) {
    g.lineWidth = 14;
    g.strokeStyle = `rgba(4,20,28,${a})`;
    g.beginPath();
    g.arc(2, 3, rad, 0, 7);
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = `rgba(212,170,92,${a})`;
    g.beginPath();
    g.arc(-1, -1, rad, 0, 7);
    g.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    rivet(g, Math.cos(a) * 164, Math.sin(a) * 164, 4, "#8f7a4c");
  }
  g.translate(-470, -262);
  g.restore();
  // Arch surrounds with voussoirs, and iron grilles in the openings.
  for (const [x, w] of ARCHES) {
    g.save();
    g.beginPath();
    archPath(g, x, w);
    g.clip();
    g.strokeStyle = "#0b222c";
    g.lineWidth = 5;
    for (let gx = x + 26; gx < x + w; gx += 42) {
      g.beginPath();
      g.moveTo(gx, 60);
      g.lineTo(gx, 372);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(x, 300);
    g.lineTo(x + w, 300);
    g.stroke();
    g.lineWidth = 16;
    g.strokeStyle = "rgba(3,16,22,.55)";
    g.beginPath();
    archPath(g, x, w);
    g.stroke();
    g.restore();
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      g.save();
      g.translate(x + w / 2 + Math.cos(a) * (w / 2 + 11), 190 + Math.sin(a) * (w / 2 + 11));
      g.rotate(a + Math.PI / 2);
      box(g, "stone", -20, -12, 40, 24, 3, { tone: "#587478" });
      g.restore();
    }
    for (const sx of [x - 20, x + w - 2]) box(g, "stone", sx, 188, 22, 190, 3, { tone: "#4e6b70" });
    box(g, "stone", x - 30, 370, w + 60, 18, 4, { tone: "#6c8588", drop: 5 });
  }
  // Brass service pipes and the pilasters that part the rooms.
  for (const y of [44, 400]) {
    box(g, "brass", -10, y, WALL_W + 20, 11, 5, { tone: "#8d6a2c", round: "y", drop: 4 });
    for (let x = 40; x < WALL_W; x += 186) box(g, "metal", x, y - 3, 16, 17, 3, { tone: IRON });
  }
  for (const x of [-24, WALL_W - 24]) {
    box(g, "stone", x, WALL_TOP, 48, 560, 4, { tone: "#35555c", drop: 9 });
    for (const y of [30, 250, 470]) {
      box(g, "brass", x - 5, y, 58, 20, 4, { tone: "#a3792f", drop: 4 });
      rivet(g, x + 6, y + 10, 3);
      rivet(g, x + 42, y + 10, 3);
    }
  }
  // Brackets for the two sconces that light when the room is solved.
  for (const x of [52, 900]) {
    box(g, "brass", x - 4, 150, 8, 36, 3, { tone: "#8d6a2c" });
    box(g, "brass", x - 15, 144, 30, 10, 4, { tone: BRASS, drop: 4 });
  }
}
export const wall = () => bake.get("wall", WALL_W, 520 - WALL_TOP, paintWall);

function paintFloor(g, w, h) {
  const r = dice(97);
  g.fillStyle = "#0e2229";
  g.fillRect(0, 0, w, h);
  for (let row = 0, y = 6; y < h; y += 30, row++)
    for (let x = row % 2 ? -60 : 0; x < w; x += 122)
      box(g, "stone", x + 2, y + 2, 118, 27, 3, { tone: mix("#4f6a6b", "#2e474c", Math.min(1, r() * 0.6 + row * 0.22)), edge: 2, rim: 0.6 });
  box(g, "brass", -10, 0, w + 20, 9, 3, { tone: "#a87b2e", round: "y" });
  for (let x = 30; x < w; x += 98) rivet(g, x, 4.5, 2.4, "#e2c279");
  const d = g.createLinearGradient(0, 10, 0, h);
  d.addColorStop(0, "rgba(3,16,22,0)");
  d.addColorStop(1, "rgba(3,16,22,.82)");
  g.fillStyle = d;
  g.fillRect(0, 10, w, h - 10);
}
export const floorStrip = () => bake.get("floor", WALL_W, 110, paintFloor);

/* ---------- in front, out of focus ---------- */
function paintNear(g, w, h) {
  defocus(g, w, h, 4, (c) => {
    chainDown(c, 40, -8, h * 0.62, "#061a22", 2.4);
    chainDown(c, 86, -8, h * 0.34, "#061a22", 1.8);
    c.fillStyle = "#061a22";
    c.beginPath();
    c.arc(40, h * 0.66, 16, -0.6, Math.PI + 0.6);
    c.lineWidth = 9;
    c.strokeStyle = "#061a22";
    c.stroke();
  });
}
export const nearChains = () => bake.get("nearChains", 130, 220, paintNear);
function paintRubble(g, w, h) {
  defocus(g, w, h, 4, (c) => {
    c.fillStyle = "#051720";
    rr(c, 6, 36, 76, 80, 6);
    c.fill();
    rr(c, 74, 62, 54, 60, 6);
    c.fill();
    gear(c, 176, 92, 46, 10, "#051720");
    c.strokeStyle = "#20444b";
    c.lineWidth = 2;
    c.strokeRect(12, 42, 64, 66);
  });
}
export const nearRubble = () => bake.get("nearRubble", 240, 120, paintRubble);

/* ---------- the balance ---------- */
export const PIVOT_Y = 270;
function paintStand(g, w) {
  const cx = w / 2;
  // Plinth, fluted column, collars and the knife-edge head.
  box(g, "stone", cx - 84, 242, 168, 30, 5, { tone: "#6b8385", drop: 7 });
  box(g, "stone", cx - 62, 222, 124, 26, 5, { tone: "#7d9493" });
  paint(g, "brass", (c) => {
    c.beginPath();
    c.moveTo(cx - 13, 24);
    c.lineTo(cx + 13, 24);
    c.lineTo(cx + 22, 224);
    c.lineTo(cx - 22, 224);
    c.closePath();
  }, cx - 22, 24, 44, 200, { round: "x", drop: 8 });
  g.fillStyle = "rgba(4,20,28,.28)";
  for (const dx of [-8, 1, 10]) g.fillRect(cx + dx, 40, 2.4, 170);
  for (const [y, hw] of [[46, 22], [190, 30], [212, 36]]) box(g, "brass", cx - hw, y, hw * 2, 13, 5, { round: "y", drop: 3 });
  rivet(g, cx - 70, 257, 4, "#e2c279");
  rivet(g, cx + 70, 257, 4, "#e2c279");
}
/** Canvas is 180 x 280; its top is PIVOT_Y - 22. */
export const stand = () => bake.get("stand", 180, 278, paintStand);

function paintDial(g) {
  // A half dial above the pivot: the needle stands in the sage wedge only when level.
  paint(g, "brass", (c) => { c.beginPath(); c.arc(70, 74, 68, Math.PI, 0); c.closePath(); }, 2, 6, 136, 68, { drop: 5 });
  paint(g, "enamel", (c) => { c.beginPath(); c.arc(70, 74, 58, Math.PI, 0); c.closePath(); }, 12, 16, 116, 58, { tone: "#0f3441", wear: 0 });
  g.fillStyle = "rgba(123,220,143,.5)";
  g.beginPath();
  g.moveTo(70, 74);
  g.arc(70, 74, 56, -Math.PI / 2 - 0.12, -Math.PI / 2 + 0.12);
  g.fill();
  g.strokeStyle = "#f4ecd8";
  g.lineWidth = 1.6;
  for (let i = -6; i <= 6; i++) {
    const a = -Math.PI / 2 + i * 0.2;
    const in_ = i % 3 ? 50 : 44;
    g.beginPath();
    g.moveTo(70 + Math.cos(a) * in_, 74 + Math.sin(a) * in_);
    g.lineTo(70 + Math.cos(a) * 55, 74 + Math.sin(a) * 55);
    g.stroke();
  }
}
export const dial = () => bake.get("dial", 140, 78, paintDial);

export const BEAM_W = 340;
function paintBeam(g) {
  paint(g, "brass", (c) => {
    c.beginPath();
    c.moveTo(14, 13);
    c.quadraticCurveTo(90, 11, 170, 5);
    c.quadraticCurveTo(250, 11, 326, 13);
    c.lineTo(326, 25);
    c.quadraticCurveTo(250, 27, 170, 35);
    c.quadraticCurveTo(90, 27, 14, 25);
    c.closePath();
  }, 14, 5, 312, 30, { tone: "#e0a93c", round: "y", drop: 5 });
  g.fillStyle = "rgba(60,32,4,.55)";
  for (let x = 40; x < 302; x += 13) g.fillRect(x, 17, 1.6, x % 2 ? 8 : 5);
  for (const x of [20, 320]) {
    disc(g, "brass", x, 19, 12, { drop: 3 });
    disc(g, "metal", x, 19, 4.6, { tone: "#2d474f" });
  }
}
export const beam = () => bake.get("beam", BEAM_W, 40, paintBeam);
function paintHub(g) {
  disc(g, "brass", 30, 30, 24, { drop: 5 });
  gear(g, 30, 30, 17, 10, "#6e4d17");
  disc(g, "metal", 30, 30, 7, { tone: "#cfd8d4" });
}
export const hub = () => bake.get("hub", 60, 60, paintHub);

function paintStop(g) {
  box(g, "stone", 14, 8, 76, 46, 4, { tone: "#52727a", drop: 5 });
  box(g, "stone", 4, 2, 96, 12, 4, { tone: "#86a09f" });
  box(g, "brass", 18, 24, 68, 6, 2, { round: "y", tone: "#8d6a2c" });
}
export const stop = () => bake.get("stop", 104, 58, paintStop);

export const PAN_W = 204;
function paintPan(g) {
  paint(g, "brass", (c) => {
    c.beginPath();
    c.moveTo(6, 8);
    c.lineTo(198, 8);
    c.quadraticCurveTo(178, 30, 102, 30);
    c.quadraticCurveTo(26, 30, 6, 8);
    c.closePath();
  }, 6, 8, 192, 22, { tone: "#c18a2a", round: "y", drop: 6 });
  box(g, "brass", 2, 2, 200, 10, 4, { tone: "#e8b94e", round: "y" });
  for (let x = 20; x < 196; x += 27) rivet(g, x, 7, 2, "#f6dda0");
}
export const pan = () => bake.get("pan", PAN_W, 36, paintPan);

function paintLink(g, w) {
  g.lineWidth = 2.6;
  for (let x = 6, i = 0; x < w; x += 10, i++) {
    g.strokeStyle = "rgba(3,16,22,.6)";
    g.beginPath();
    g.ellipse(x + 1, 8, i % 2 ? 6.5 : 7, i % 2 ? 1.5 : 4, 0, 0, 7);
    g.stroke();
    g.strokeStyle = i % 2 ? "#d8b36a" : "#b08636";
    g.beginPath();
    g.ellipse(x, 6.6, i % 2 ? 6.5 : 7, i % 2 ? 1.5 : 4, 0, 0, 7);
    g.stroke();
  }
}
export const chain = () => bake.get("chain", 300, 14, paintLink);

/* ---------- what sits on a pan ---------- */
export const CRATE = 44;
function paintCrate(g) {
  box(g, "wood", 3, 3, CRATE, CRATE, 4, { tone: "#b4763c", plank: 11, drop: 3 });
  g.strokeStyle = "#6d431f";
  g.lineWidth = 4;
  g.strokeRect(9, 9, CRATE - 12, CRATE - 12);
  for (const [x, y] of [[3, 3], [CRATE - 9, 3], [3, CRATE - 9], [CRATE - 9, CRATE - 9]]) {
    box(g, "metal", x, y, 12, 12, 2, { tone: IRON });
    rivet(g, x + 6, y + 6, 1.8);
  }
  box(g, "enamel", 11, 11, 28, 28, 6, { tone: "#1f9c98", wear: 0 });
  words(g, "x", 25, 24, 26, "#fff6e0");
}
export const crate = () => bake.get("crate", CRATE + 7, CRATE + 7, paintCrate);
export const HALF_W = 36;
function paintHalf(g) {
  box(g, "wood", 3, 3, HALF_W, CRATE, 3, { tone: "#b4763c", plank: 11, drop: 3 });
  // The sawn face: pale end grain where the other half was.
  box(g, "wood", HALF_W - 6, 3, 9, CRATE, 1, { tone: "#e6c083", plank: 4 });
  box(g, "metal", 3, 3, 10, 10, 2, { tone: IRON });
  box(g, "metal", 3, CRATE - 7, 10, 10, 2, { tone: IRON });
  box(g, "enamel", 5, 14, 30, 22, 5, { tone: "#1f9c98", wear: 0 });
  words(g, "x/2", 20, 25.5, 21, "#fff6e0");
}
export const half = () => bake.get("half", HALF_W + 7, CRATE + 7, paintHalf);

let partArg = null;
export const PART_W = 42;
function paintPart(g) {
  const { n, d } = partArg;
  const wide = Math.max(7, Math.round((CRATE * n) / d));
  const x = 3 + (PART_W - wide) / 2;
  box(g, "wood", x, 3, wide, CRATE, 2, { tone: "#b4763c", plank: 9, drop: 3 });
  box(g, "wood", x + wide - 4, 3, 5, CRATE, 1, { tone: "#e6c083", plank: 4 });
  box(g, "enamel", 4, 13, PART_W - 2, 23, 5, { tone: "#1f9c98", wear: 0 });
  words(g, `${n > 1 ? n : ""}x/${d}`, 3 + PART_W / 2, 25, 21, "#fff6e0");
}
const partKeys = [];
export function part(n, d) {
  partArg = { n, d };
  return bake.get((partKeys[n * 1000 + d] ||= `part${n}/${d}`), PART_W + 7, CRATE + 7, paintPart);
}

export const weightW = (v) => 36 + Math.min(20, v) * 0.7;
export const weightH = (v) => 30 + Math.min(20, v) * 0.9;
let weightArg = 0;
function paintWeight(g) {
  const v = weightArg;
  const w = weightW(v);
  const h = weightH(v);
  // A ring to lift it by, then a cast block flaring to its foot with a brass band.
  g.strokeStyle = "#8da0a3";
  g.lineWidth = 3.4;
  g.beginPath();
  g.arc(3 + w / 2, 11, 6.5, Math.PI, 0);
  g.stroke();
  paint(g, "metal", (c) => {
    c.beginPath();
    c.moveTo(3 + w * 0.14, 10);
    c.lineTo(3 + w * 0.86, 10);
    c.lineTo(3 + w, 10 + h - 4);
    c.quadraticCurveTo(3 + w, 10 + h, w - 1, 10 + h);
    c.lineTo(7, 10 + h);
    c.quadraticCurveTo(3, 10 + h, 3, 10 + h - 4);
    c.closePath();
  }, 3, 10, w, h, { tone: "#44646c", drop: 3 });
  box(g, "brass", 4, 10 + h - 9, w - 2, 7, 2, { round: "y" });
  words(g, String(v), 3 + w / 2, 10 + (h - 8) / 2 + 1, 21, "#fff6e0");
}
const weightKeys = [];
export function weight(v) {
  weightArg = v;
  return bake.get((weightKeys[v] ||= `w${v}`), weightW(v) + 7, weightH(v) + 16, paintWeight);
}

let balloonArg = "";
function paintBalloon(g) {
  const crateLift = balloonArg === "−x";
  const tone = crateLift ? "#1f9c98" : "#d0653f";
  paint(g, "cloth", (c) => {
    c.beginPath();
    c.moveTo(27, 54);
    c.bezierCurveTo(12, 46, 3, 35, 3, 25);
    c.arc(27, 27, 24, Math.PI, 0);
    c.bezierCurveTo(51, 36, 42, 46, 27, 54);
    c.closePath();
  }, 3, 3, 48, 51, { tone, fold: 16, drop: 3 });
  g.strokeStyle = "rgba(244,236,216,.45)";
  g.lineWidth = 1;
  for (const q of [-13, 0, 13]) {
    g.beginPath();
    g.moveTo(27, 3);
    g.quadraticCurveTo(27 + q * 1.8, 28, 27, 54);
    g.stroke();
  }
  box(g, "brass", 21, 52, 12, 7, 2);
  words(g, balloonArg, 27, 27, 21, "#fff6e0");
}
const balloonKeys = new Map();
export function balloon(text) {
  balloonArg = text;
  let key = balloonKeys.get(text);
  if (!key) balloonKeys.set(text, (key = `b${text}`));
  return bake.get(key, 58, 64, paintBalloon);
}

let waferArg = 0;
function paintWafer(g) {
  box(g, "brass", 4, 30, 52, 10, 3, { drop: 2 });
  box(g, "enamel", 5, 4, 50, 25, 6, { tone: "#1f9c98", wear: 0 });
  words(g, `${waferArg} ÷ x`, 30, 17, 21, "#fff6e0");
}
const waferKeys = [];
export function wafer(v) {
  waferArg = v;
  return bake.get((waferKeys[v] ||= `inv${v}`), 62, 46, paintWafer);
}

/* ---------- machines ---------- */
function badge(g, x, y, glyph) {
  disc(g, "enamel", x, y, 19, { tone: "#123b48", wear: 0, drop: 3 });
  g.strokeStyle = "#e2b552";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(x, y, 19, 0, 7);
  g.stroke();
  words(g, glyph, x, y + 1, 28, "#ffd98a");
}
/** Each machine canvas is 110 x 130 and stands on its bottom edge. */
const PAINT_MACHINE = {
  crane(g) {
    box(g, "metal", 24, 92, 62, 36, 5, { tone: "#3f6670", drop: 5 });
    box(g, "brass", 20, 88, 70, 9, 3, { round: "y" });
    badge(g, 55, 111, "⇅");
  },
  changer(g) {
    // A splitting press: two posts, a head beam and an anvil.
    for (const x of [14, 82]) box(g, "metal", x, 24, 14, 102, 4, { tone: IRON, round: "x", drop: 5 });
    box(g, "brass", 6, 16, 98, 20, 6, { round: "y", drop: 4 });
    box(g, "metal", 20, 92, 70, 16, 4, { tone: "#8fa6ad" });
    box(g, "wood", 10, 106, 90, 22, 5, { tone: "#8b5b36", drop: 4 });
    badge(g, 55, 118, " ");
    g.strokeStyle = "#ffd98a";
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(55, 106);
    g.lineTo(55, 116);
    g.lineTo(45, 128);
    g.moveTo(55, 116);
    g.lineTo(65, 128);
    g.stroke();
  },
  divider(g) {
    // A saw bench: the blade turns behind the table.
    box(g, "wood", 6, 72, 98, 14, 4, { tone: "#96633a", drop: 4 });
    for (const x of [12, 84]) box(g, "metal", x, 84, 14, 44, 3, { tone: IRON });
    box(g, "enamel", 24, 90, 62, 34, 6, { tone: "#2b6f73", drop: 4 });
    badge(g, 55, 107, "÷");
  },
  doubler(g) {
    box(g, "enamel", 8, 44, 94, 80, 12, { tone: "#2b7a78", drop: 6 });
    box(g, "brass", 4, 118, 102, 10, 3, { round: "y" });
    box(g, "metal", 18, 54, 74, 30, 6, { tone: "#1b3a44" });
    box(g, "brass", 30, 24, 14, 22, 3, { round: "x" });
    box(g, "brass", 66, 24, 14, 22, 3, { round: "x" });
    badge(g, 55, 103, "×");
  },
  maker(g) {
    // The locksmith's bench: a lamp, a vice and a great key on the board.
    box(g, "wood", 4, 72, 102, 16, 4, { tone: "#9a6a3c", drop: 4 });
    for (const x of [10, 86]) box(g, "wood", x, 86, 14, 42, 3, { tone: "#7b5230" });
    box(g, "metal", 68, 54, 26, 20, 4, { tone: IRON });
    box(g, "brass", 10, 26, 8, 48, 3, { round: "x" });
    box(g, "enamel", 2, 18, 32, 14, 6, { tone: "#c7643f" });
    badge(g, 55, 104, " ");
    g.strokeStyle = "#ffd98a";
    g.lineWidth = 3.6;
    g.beginPath();
    g.arc(47, 104, 6, 0, 7);
    g.moveTo(53, 104);
    g.lineTo(68, 104);
    g.lineTo(68, 111);
    g.moveTo(62, 104);
    g.lineTo(62, 109);
    g.stroke();
  },
  forge(g) {
    box(g, "stone", 4, 44, 66, 84, 8, { tone: "#8a6a55", drop: 6 });
    box(g, "metal", 30, 8, 18, 40, 3, { tone: IRON, round: "x" });
    g.fillStyle = "#14090a";
    g.beginPath();
    g.arc(37, 92, 22, Math.PI, 0);
    g.lineTo(59, 110);
    g.lineTo(15, 110);
    g.fill();
    pool(g, 37, 100, 28, "rgba(255,140,50,.95)", 1, 0.7);
    paint(g, "metal", (c) => {
      c.beginPath();
      c.moveTo(60, 84);
      c.lineTo(108, 84);
      c.lineTo(96, 96);
      c.lineTo(88, 96);
      c.lineTo(92, 128);
      c.lineTo(68, 128);
      c.lineTo(74, 96);
      c.lineTo(66, 96);
      c.closePath();
    }, 60, 84, 48, 44, { tone: "#7f969c", drop: 4 });
  },
};
export const machine = (kind) => bake.get(kind, 110, 132, PAINT_MACHINE[kind]);

function paintBlade(g) {
  gear(g, 32, 32, 30, 20, "#c3d0cf");
  disc(g, "metal", 32, 32, 9, { tone: "#8fa6ad" });
}
export const blade = () => bake.get("blade", 64, 64, paintBlade);
function paintCog(g) {
  gear(g, 24, 24, 22, 9, "#e0aa3e");
  rivet(g, 24, 24, 4);
}
export const cog = () => bake.get("cog", 48, 48, paintCog);
function paintPiston(g) {
  box(g, "metal", 18, 0, 12, 36, 2, { tone: "#c3d0cf", round: "x" });
  paint(g, "metal", (c) => {
    c.beginPath();
    c.moveTo(6, 34);
    c.lineTo(42, 34);
    c.lineTo(24, 56);
    c.closePath();
  }, 6, 34, 36, 22, { tone: "#8fa6ad" });
}
export const piston = () => bake.get("piston", 48, 58, paintPiston);
function paintHammer(g) {
  box(g, "wood", 8, 18, 40, 9, 3, { tone: "#a5713f" });
  box(g, "metal", 42, 8, 18, 30, 4, { tone: "#6f868d", drop: 3 });
}
export const hammer = () => bake.get("hammer", 66, 44, paintHammer);

/* ---------- door, reader, exit ---------- */
export const GATE_W = 64;
export const GATE_H = 400;
function paintGate(g) {
  for (const x of [8, 27, 46]) {
    box(g, "metal", x, 0, 11, GATE_H - 14, 3, { tone: "#7b939a", round: "x", drop: 4 });
    paint(g, "metal", (c) => {
      c.beginPath();
      c.moveTo(x - 1, GATE_H - 16);
      c.lineTo(x + 12, GATE_H - 16);
      c.lineTo(x + 5.5, GATE_H);
      c.closePath();
    }, x - 1, GATE_H - 16, 13, 16, { tone: "#8fa6ad" });
  }
  for (let y = 26; y < GATE_H - 30; y += 62) {
    box(g, "brass", 0, y, GATE_W, 13, 3, { round: "y", drop: 3 });
    for (const x of [13, 32, 51]) rivet(g, x, y + 6.5, 2.6, "#f6dda0");
  }
}
export const gate = () => bake.get("gate", GATE_W + 4, GATE_H + 4, paintGate);
function paintFrame(g) {
  for (const x of [0, 94]) box(g, "stone", x, 52, 26, 400, 4, { tone: "#647d80", drop: 7 });
  box(g, "stone", -4, 22, 128, 46, 8, { tone: "#738c8d", drop: 8 });
  box(g, "brass", 14, 62, 92, 12, 4, { round: "y", drop: 3 });
}
/** Canvas 124 x 456, its bottom on the floor, centred on the gate. */
export const doorFrame = () => bake.get("doorFrame", 124, 456, paintFrame);
function paintWheel(g) {
  g.strokeStyle = "#e8bc55";
  g.lineWidth = 7;
  g.beginPath();
  g.arc(34, 34, 25, 0, 7);
  g.stroke();
  g.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.moveTo(34, 34);
    g.lineTo(34 + Math.cos(a) * 31, 34 + Math.sin(a) * 31);
    g.stroke();
    rivet(g, 34 + Math.cos(a) * 31, 34 + Math.sin(a) * 31, 3.6, "#f6dda0");
  }
  disc(g, "brass", 34, 34, 9, { drop: 2 });
}
export const wheel = () => bake.get("wheel", 68, 68, paintWheel);
function paintReader(g) {
  box(g, "brass", 2, 4, 58, 76, 8, { drop: 5 });
  box(g, "enamel", 6, 10, 50, 30, 4, { tone: "#0f3441", wear: 0 });
  words(g, "x = ?", 31, 26, 21, "#ffd98a");
  for (let i = 0; i < 9; i++) disc(g, "metal", 19 + (i % 3) * 12, 50 + Math.floor(i / 3) * 10, 3.6, { tone: "#cfd8d4" });
}
export const reader = () => bake.get("reader", 66, 86, paintReader);
function paintExit(g) {
  const s = g.createLinearGradient(0, 10, 0, 170);
  s.addColorStop(0, "#fff2c4");
  s.addColorStop(1, "#e49a4a");
  g.fillStyle = s;
  g.beginPath();
  g.moveTo(24, 172);
  g.lineTo(24, 70);
  g.arc(70, 70, 46, Math.PI, 0);
  g.lineTo(116, 172);
  g.fill();
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    g.save();
    g.translate(70 + Math.cos(a) * 56, 70 + Math.sin(a) * 56);
    g.rotate(a + Math.PI / 2);
    box(g, "stone", -12, -11, 24, 22, 3, { tone: "#738c8d" });
    g.restore();
  }
  for (const x of [4, 114]) box(g, "stone", x, 68, 22, 104, 4, { tone: "#647d80", drop: 5 });
  // Steps leading up and out.
  for (let i = 0; i < 3; i++) box(g, "stone", 14 - i * 6, 142 + i * 11, 112 + i * 12, 11, 2, { tone: mix("#c9a878", "#7d9493", i / 3) });
}
export const exitArch = () => bake.get("exit", 146, 176, paintExit);
export function sconceBeams(g) {
  shaft(g, 64, 6, 60, 150, "#ffcf86", 0.5);
}

/* ---------- ledges and racks ---------- */
let ledgeArg = 120;
function paintLedge(g) {
  const w = ledgeArg;
  box(g, "wood", 4, 4, w, 16, 4, { tone: "#8f5f37", plank: 16, drop: 5 });
  box(g, "brass", 4, 3, w, 5, 2, { round: "y" });
  for (const x of [16, w - 16]) {
    paint(g, "metal", (c) => {
      c.beginPath();
      c.moveTo(x - 6, 20);
      c.lineTo(x + 14, 20);
      c.lineTo(x - 6, 42);
      c.closePath();
    }, x - 6, 20, 20, 22, { tone: IRON });
  }
}
const ledgeKeys = [];
export function ledge(w) {
  ledgeArg = w;
  return bake.get((ledgeKeys[w] ||= `ledge${w}`), w + 12, 46, paintLedge);
}
function paintRack(g) {
  box(g, "wood", 2, 2, 132, 13, 3, { tone: "#a5713f", drop: 4 });
  for (const x of [8, 116]) box(g, "brass", x, 0, 12, 17, 2);
}
export const rack = () => bake.get("rack", 140, 22, paintRack);

/* ---------- the plaque the balance writes on ---------- */
function paintPlaque(g) {
  box(g, "brass", 3, 3, 194, 56, 12, { drop: 5 });
  box(g, "enamel", 9, 9, 182, 44, 8, { tone: "#0e3240", wear: 0 });
  rivet(g, 15, 31, 2.6, "#f6dda0");
  rivet(g, 185, 31, 2.6, "#f6dda0");
}
export const plaque = () => bake.get("plaque", 200, 66, paintPlaque);


/* ---------- the way out: the great round door of the last vault ---------- */
export const ROUND = 130;
/** Morning outside: what the whole breakout was for. */
function paintDawn(g) {
  const r = ROUND;
  g.save();
  g.beginPath();
  g.arc(r, r, r - 2, 0, 7);
  g.clip();
  const s = g.createLinearGradient(0, 0, 0, r * 2);
  s.addColorStop(0, "#1c5a72");
  s.addColorStop(0.45, "#7fc4b8");
  s.addColorStop(0.7, "#ffe2a0");
  g.fillStyle = s;
  g.fillRect(0, 0, r * 2, r * 2);
  pool(g, r + 14, r * 1.36, 120, "#fff2c4", 0.95);
  g.fillStyle = "#fffbe6";
  g.beginPath();
  g.arc(r + 14, r * 1.36, 24, 0, 7);
  g.fill();
  for (const [y, h, tone] of [
    [1.42, 26, "#5fa79d"],
    [1.56, 20, "#2f7f7c"],
    [1.74, 12, "#1b5a60"],
  ]) {
    g.fillStyle = tone;
    g.beginPath();
    g.moveTo(0, r * 2);
    for (let x = 0; x <= r * 2; x += 8) g.lineTo(x, r * y + Math.sin(x / (h * 1.7) + y * 9) * h * 0.5);
    g.lineTo(r * 2, r * 2);
    g.fill();
  }
  // The path out.
  g.fillStyle = "#f2c98a";
  g.beginPath();
  g.moveTo(r - 46, r * 2);
  g.quadraticCurveTo(r + 6, r * 1.76, r + 10, r * 1.62);
  g.lineTo(r + 18, r * 1.62);
  g.quadraticCurveTo(r + 26, r * 1.8, r + 52, r * 2);
  g.fill();
  g.restore();
}
export const dawn = () => bake.get("dawn", ROUND * 2, ROUND * 2, paintDawn);
function paintRound(g) {
  const c = ROUND + 4;
  disc(g, "metal", c, c, ROUND, { tone: IRON, drop: 6 });
  disc(g, "metal", c, c, ROUND - 22, { tone: "#36545c" });
  disc(g, "brass", c, c, 62);
  disc(g, "metal", c, c, 50, { tone: IRON });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rivet(g, c + Math.cos(a) * (ROUND - 11), c + Math.sin(a) * (ROUND - 11), 5, "#f6dda0");
  }
  for (let i = 0; i < 6; i++) {
    g.save();
    g.translate(c, c);
    g.rotate((i / 6) * Math.PI * 2);
    box(g, "brass", 60, -7, 42, 14, 4);
    g.restore();
  }
}
export const roundDoor = () => bake.get("round", ROUND * 2 + 8, ROUND * 2 + 12, paintRound);
function paintRing(g) {
  const c = ROUND + 26;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    g.save();
    g.translate(c + Math.cos(a) * (ROUND + 12), c + Math.sin(a) * (ROUND + 12));
    g.rotate(a + Math.PI / 2);
    box(g, "stone", -24, -12, 48, 24, 3, { tone: i % 2 ? "#738c8d" : "#647d80" });
    g.restore();
  }
}
export const roundFrame = () => bake.get("ring", ROUND * 2 + 52, ROUND * 2 + 52, paintRing);
