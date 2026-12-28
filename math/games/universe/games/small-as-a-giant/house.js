// Small as a Giant — the far side of the room: moonlit wall, window, and the
// giant asleep under a patchwork quilt. Screen space, a long way behind the
// play plane, so it barely grows or shrinks when Tuck does. The still parts are
// painted once to their own canvases; only breath, embers, dust and light move.

import { layer, PAL, rr } from "../../runtime/art.js";
import { motion } from "../../runtime/cast.js";
import { W } from "../../runtime/chrome.js";
import { sheet } from "../../runtime/surface.js";

const TAU = Math.PI * 2;
const SW = 1500; // the whole wall, in 540-high screen units
const SH = 640;
const RES = 1.5;
const INK = "#0c182b";

let wall = null;
let quilt = null;
let street = null;
let asleep = null;
let awake = null;
export const sprites = { warm: null, cool: null };
const DUST = new Float32Array(48 * 4);

const paintAt = (w, h, fn) =>
  layer(w * RES, h * RES, (g) => {
    g.scale(RES, RES);
    fn(g);
  });

function build() {
  if (wall) return;
  let s = 91;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < DUST.length; i++) DUST[i] = rnd();
  const soft = (rgb) =>
    layer(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      r.addColorStop(0, `rgba(${rgb},0.95)`);
      r.addColorStop(0.35, `rgba(${rgb},0.42)`);
      r.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    });
  sprites.warm = soft("255,202,112");
  sprites.cool = soft("150,228,226");
  wall = paintAt(SW, SH, (g) => paintWall(g, rnd));
  street = paintAt(SW, 260, (g) => paintStreet(g, rnd));
  quilt = paintAt(520, 260, (g) => paintQuilt(g, rnd));
  asleep = paintAt(260, 260, (g) => paintHead(g, false));
  awake = paintAt(260, 260, (g) => paintHead(g, true));
}

function paintWall(g, rnd) {
  const sky = g.createLinearGradient(0, 0, 0, SH);
  sky.addColorStop(0, "#10203a");
  sky.addColorStop(0.7, "#1d3a57");
  sky.addColorStop(1, "#214459");
  g.fillStyle = sky;
  g.fillRect(0, 0, SW, SH);
  // Wallpaper: sprigs, barely there.
  g.strokeStyle = "rgba(156,185,154,0.16)";
  g.fillStyle = "rgba(156,185,154,0.13)";
  g.lineWidth = 1.6;
  for (let y = 0; y < 13; y++)
    for (let x = 0; x < 31; x++) {
      const cx = x * 50 + (y % 2 ? 25 : 0);
      const cy = y * 44 + 16;
      g.beginPath();
      g.moveTo(cx, cy + 12);
      g.quadraticCurveTo(cx + 2, cy + 2, cx, cy - 8);
      g.stroke();
      g.beginPath();
      g.ellipse(cx - 5, cy, 5, 2.4, 0.7, 0, TAU);
      g.ellipse(cx + 5, cy - 4, 5, 2.4, -0.7, 0, TAU);
      g.fill();
    }
  const moon = g.createRadialGradient(250, 260, 30, 250, 260, 560);
  moon.addColorStop(0, "rgba(150,220,222,0.42)");
  moon.addColorStop(1, "rgba(150,220,222,0)");
  g.fillStyle = moon;
  g.fillRect(0, 0, SW, SH);
  const fire = g.createRadialGradient(1380, 560, 10, 1380, 560, 330);
  fire.addColorStop(0, "rgba(242,150,80,0.42)");
  fire.addColorStop(1, "rgba(242,150,80,0)");
  g.fillStyle = fire;
  g.fillRect(900, 200, 600, SH - 200);

  // Window.
  g.fillStyle = "#3a2f33";
  rr(g, 118, 88, 266, 362, 10);
  g.fill();
  const out = g.createLinearGradient(0, 100, 0, 440);
  out.addColorStop(0, "#0f2c4c");
  out.addColorStop(1, "#4c8f9c");
  g.fillStyle = out;
  g.fillRect(132, 102, 238, 334);
  g.fillStyle = "#eaf6ea";
  for (let i = 0; i < 40; i++) {
    g.globalAlpha = 0.35 + rnd() * 0.6;
    g.fillRect(134 + rnd() * 232, 104 + rnd() * 190, 1.8, 1.8);
  }
  g.globalAlpha = 1;
  const halo = g.createRadialGradient(286, 196, 20, 286, 196, 110);
  halo.addColorStop(0, "rgba(255,246,214,0.7)");
  halo.addColorStop(1, "rgba(255,246,214,0)");
  g.fillStyle = halo;
  g.fillRect(132, 102, 238, 210);
  g.fillStyle = "#fbf1d2";
  g.beginPath();
  g.arc(286, 196, 42, 0, TAU);
  g.fill();
  g.fillStyle = "rgba(201,178,132,0.4)";
  for (const [x, y, r] of [[272, 184, 9], [300, 206, 12], [292, 172, 5], [266, 212, 6]]) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  g.fillStyle = "#23566a";
  g.beginPath();
  g.moveTo(132, 400);
  g.quadraticCurveTo(200, 340, 262, 384);
  g.quadraticCurveTo(320, 350, 370, 372);
  g.lineTo(370, 436);
  g.lineTo(132, 436);
  g.fill();
  g.fillStyle = "#4b3c3c";
  g.fillRect(246, 102, 10, 334);
  g.fillRect(132, 206, 238, 9);
  g.fillRect(132, 320, 238, 9);
  g.fillStyle = "#5b4844";
  rr(g, 104, 440, 294, 18, 5);
  g.fill();
  // Curtains.
  for (const side of [0, 1]) {
    g.save();
    if (side) {
      g.translate(502, 0);
      g.scale(-1, 1);
    }
    const c = g.createLinearGradient(66, 0, 164, 0);
    c.addColorStop(0, "#6b3327");
    c.addColorStop(0.5, "#a84f31");
    c.addColorStop(1, "#5a2c26");
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(66, 66);
    g.lineTo(196, 66);
    g.bezierCurveTo(180, 190, 150, 250, 112, 306);
    g.bezierCurveTo(134, 390, 132, 450, 136, 516);
    g.lineTo(66, 516);
    g.fill();
    g.strokeStyle = "rgba(20,14,20,0.35)";
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(84 + i * 26, 70);
      g.bezierCurveTo(88 + i * 18, 180, 94 + i * 8, 250, 86 + i * 9, 306);
      g.lineTo(80 + i * 15, 512);
      g.stroke();
    }
    g.fillStyle = PAL.goldDeep;
    rr(g, 76, 298, 48, 12, 5);
    g.fill();
    g.restore();
  }
  g.fillStyle = "#7d5a36";
  rr(g, 52, 56, 398, 12, 6);
  g.fill();

  // Boots, a chair, a framed bean.
  g.fillStyle = "#14263d";
  g.beginPath();
  g.moveTo(438, SH - 26);
  g.lineTo(438, SH - 128);
  g.quadraticCurveTo(462, SH - 138, 484, SH - 128);
  g.lineTo(486, SH - 62);
  g.quadraticCurveTo(536, SH - 56, 534, SH - 26);
  g.fill();
  g.fillStyle = "#1d3650";
  g.fillRect(434, SH - 134, 54, 14);
  g.strokeStyle = "#7d5a36";
  g.lineWidth = 10;
  g.strokeRect(1010, 96, 132, 158);
  g.fillStyle = "#e6dcc0";
  g.fillRect(1015, 101, 122, 148);
  g.strokeStyle = PAL.sageDeep;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(1076, 236);
  g.bezierCurveTo(1056, 200, 1100, 176, 1074, 122);
  g.stroke();
  g.fillStyle = PAL.sageDeep;
  for (const [x, y, a] of [[1058, 206, 0.5], [1096, 188, -0.5], [1062, 164, 0.5], [1094, 146, -0.5]]) {
    g.beginPath();
    g.ellipse(x, y, 15, 7, a, 0, TAU);
    g.fill();
  }

  // Bed frame.
  g.fillStyle = "#4a352f";
  g.beginPath();
  g.moveTo(560, SH - 30);
  g.lineTo(560, 330);
  g.quadraticCurveTo(660, 232, 770, 330);
  g.lineTo(770, SH - 30);
  g.fill();
  g.fillStyle = "#5f443a";
  g.beginPath();
  g.moveTo(576, SH - 60);
  g.lineTo(576, 342);
  g.quadraticCurveTo(662, 262, 754, 342);
  g.lineTo(754, SH - 60);
  g.fill();
  g.fillStyle = PAL.goldDeep;
  g.beginPath();
  g.arc(560, 322, 13, 0, TAU);
  g.arc(770, 322, 13, 0, TAU);
  g.fill();
  g.fillStyle = "#4a352f";
  g.fillRect(560, SH - 92, 630, 40);
  g.fillRect(572, SH - 60, 22, 60);
  rr(g, 1164, SH - 214, 30, 214, 10);
  g.fill();
  g.fillStyle = "#e9e3d0";
  rr(g, 584, SH - 256, 190, 96, 40);
  g.fill();
  g.fillStyle = "rgba(20,40,64,0.24)";
  rr(g, 594, SH - 196, 176, 34, 16);
  g.fill();

  // Hearth.
  g.fillStyle = "#39434f";
  rr(g, 1262, 330, 238, 320, 12);
  g.fill();
  g.strokeStyle = "rgba(12,24,43,0.5)";
  g.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(1262, 362 + i * 32);
    g.lineTo(1500, 362 + i * 32);
    g.stroke();
  }
  g.fillStyle = "#5b4844";
  rr(g, 1240, 306, 270, 28, 6);
  g.fill();
  g.fillStyle = "#0c1524";
  g.beginPath();
  g.moveTo(1306, SH);
  g.lineTo(1306, 470);
  g.quadraticCurveTo(1384, 398, 1462, 470);
  g.lineTo(1462, SH);
  g.fill();
  // Jars on the mantel.
  for (const [x, h, c] of [[1270, 44, PAL.tealInk], [1312, 32, PAL.terraDeep], [1350, 54, PAL.sageDeep], [1420, 38, PAL.goldDeep]]) {
    g.fillStyle = c;
    rr(g, x, 306 - h, 30, h, 7);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.fillRect(x + 5, 312 - h, 4, h - 14);
  }

  // Skirting board and the far floor.
  g.fillStyle = "#2a4256";
  g.fillRect(0, SH - 58, SW, 30);
  g.fillStyle = "rgba(180,226,226,0.2)";
  g.fillRect(0, SH - 58, SW, 2.5);
  const boards = g.createLinearGradient(0, SH - 28, 0, SH);
  boards.addColorStop(0, "#1b2a3b");
  boards.addColorStop(1, "#4a3a38");
  g.fillStyle = boards;
  g.fillRect(0, SH - 28, SW, 28);
  // Everything back there is night-soft, so the play plane reads first.
  g.fillStyle = "rgba(13,27,46,0.26)";
  g.fillRect(0, 0, SW, SH);
}

/** Under the boards: the back wall of the crawl space, where the mice have built a street. */
function paintStreet(g, rnd) {
  const bg = g.createLinearGradient(0, 0, 0, 260);
  bg.addColorStop(0, "#0d1a2a");
  bg.addColorStop(0.3, "#1d3347");
  bg.addColorStop(1, "#24404c");
  g.fillStyle = bg;
  g.fillRect(0, 0, SW, 260);
  // Old brick, half in shadow.
  for (let y = 0; y < 8; y++)
    for (let x = -1; x < 30; x++) {
      if (rnd() < 0.42) continue;
      g.fillStyle = rnd() < 0.5 ? "rgba(168,84,58,0.17)" : "rgba(150,190,196,0.08)";
      rr(g, x * 52 + (y % 2 ? 26 : 0) + 2, y * 24 + 6, 48, 20, 3);
      g.fill();
    }
  // A copper pipe with a slow drip and a towel over it.
  g.fillStyle = "#6a4334";
  g.fillRect(0, 26, SW, 11);
  g.fillStyle = "#c07a55";
  g.fillRect(0, 28, SW, 2.5);
  for (let x = 110; x < SW; x += 310) {
    g.fillStyle = "#8a5a40";
    rr(g, x, 22, 18, 19, 4);
    g.fill();
  }
  const ground = 118;
  const windowAt = (x, y, w, h, on) => {
    if (on) {
      const l = g.createRadialGradient(x, y, 2, x, y, w * 2.4);
      l.addColorStop(0, "rgba(255,205,120,0.5)");
      l.addColorStop(1, "rgba(255,205,120,0)");
      g.fillStyle = l;
      g.fillRect(x - w * 2.4, y - w * 2.4, w * 4.8, w * 4.8);
    }
    g.fillStyle = "#2a1a12";
    rr(g, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, w * 0.4);
    g.fill();
    g.fillStyle = on ? "#ffd98c" : "#3d5a6b";
    rr(g, x - w / 2, y - h / 2, w, h, w * 0.36);
    g.fill();
    g.fillStyle = "#2a1a12";
    g.fillRect(x - 0.8, y - h / 2, 1.6, h);
    g.fillRect(x - w / 2, y - 0.8, w, 1.6);
  };
  const roofs = ["#a84f31", "#1a7a78", "#c98a1f", "#5f8368"];
  const walls = ["#7d5a4a", "#8a6b4e", "#5b7280", "#8d7a5c"];
  // Houses made of what fell through the cracks: matchboxes, tins, a teacup, a boot.
  let x = 26;
  let i = 0;
  while (x < SW - 90) {
    const w = 58 + rnd() * 34;
    const h = 40 + rnd() * 22;
    const y = ground - h;
    const kind = i % 4;
    g.fillStyle = walls[i % 4];
    rr(g, x, y, w, h, kind === 1 ? 10 : 3);
    g.fill();
    g.fillStyle = "rgba(255,244,214,0.13)";
    g.fillRect(x + 3, y + 3, 4, h - 6);
    g.fillStyle = roofs[(i * 3) % 4];
    g.beginPath();
    if (kind === 1) g.ellipse(x + w / 2, y + 3, w * 0.56, 13, 0, Math.PI, 0);
    else {
      g.moveTo(x - 7, y + 3);
      g.lineTo(x + w * (kind === 2 ? 0.2 : 0.5), y - 19);
      g.lineTo(x + w + 7, y + 3);
    }
    g.fill();
    // A thimble chimney.
    g.fillStyle = "#9fb3b8";
    rr(g, x + w * 0.72, y - 20, 9, 15, 3);
    g.fill();
    windowAt(x + w * 0.26, y + h * 0.42, 14, 14, rnd() < 0.7);
    if (w > 74) windowAt(x + w * 0.8, y + h * 0.42, 12, 14, rnd() < 0.6);
    // A door with a button for a knob.
    g.fillStyle = "#3b2620";
    rr(g, x + w * 0.45, ground - 25, 16, 25, 7);
    g.fill();
    g.fillStyle = PAL.gold;
    g.beginPath();
    g.arc(x + w * 0.45 + 12, ground - 12, 1.8, 0, TAU);
    g.fill();
    x += w + 20 + rnd() * 26;
    // Between two houses: a spool, a jam jar, a pencil post.
    const gx = x - 14;
    const what = (rnd() * 3) | 0;
    if (what === 0) {
      g.fillStyle = "#b98a67";
      rr(g, gx - 9, ground - 16, 18, 4, 1);
      g.fill();
      rr(g, gx - 9, ground - 4, 18, 4, 1);
      g.fill();
      g.fillStyle = PAL.terra;
      g.fillRect(gx - 6, ground - 12, 12, 8);
    } else if (what === 1) {
      g.fillStyle = "rgba(190,226,226,0.4)";
      rr(g, gx - 8, ground - 20, 16, 20, 4);
      g.fill();
      g.fillStyle = "#a84f31";
      rr(g, gx - 6.5, ground - 12, 13, 11, 3);
      g.fill();
      g.fillStyle = PAL.sage;
      g.fillRect(gx - 8, ground - 23, 16, 4);
    } else {
      g.fillStyle = PAL.gold;
      g.fillRect(gx - 2, ground - 42, 4, 42);
      g.fillStyle = PAL.cream;
      g.beginPath();
      g.moveTo(gx - 2, ground - 42);
      g.lineTo(gx, ground - 49);
      g.lineTo(gx + 2, ground - 42);
      g.fill();
    }
    i++;
  }
  // A string of lights from house to house.
  g.strokeStyle = "rgba(20,12,10,0.8)";
  g.lineWidth = 1.4;
  for (let k = 0; k < SW; k += 125) {
    g.beginPath();
    g.moveTo(k, 46);
    g.quadraticCurveTo(k + 62, 64, k + 125, 46);
    g.stroke();
    for (let j = 1; j < 6; j++) {
      const u = j / 6;
      const lx = k + u * 125;
      const ly = 46 + 36 * u * (1 - u);
      g.fillStyle = "rgba(255,214,140,0.24)";
      g.beginPath();
      g.arc(lx, ly + 4, 7, 0, TAU);
      g.fill();
      g.fillStyle = j % 2 ? "#ffd98c" : "#9fe0d6";
      g.beginPath();
      g.arc(lx, ly + 4, 2.4, 0, TAU);
      g.fill();
    }
  }
  // The street, and earth below it with a button, a key and a coin nobody came back for.
  g.fillStyle = "#3e3a38";
  g.fillRect(0, ground, SW, 142);
  g.fillStyle = "#6b5b4c";
  g.fillRect(0, ground, SW, 4);
  for (let k = 0; k < 120; k++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(255,240,206,0.09)" : "rgba(6,12,20,0.24)";
    g.beginPath();
    g.ellipse(rnd() * SW, ground + 10 + rnd() * 120, 3 + rnd() * 12, 2 + rnd() * 5, 0, 0, TAU);
    g.fill();
  }
}

function paintQuilt(g, rnd) {
  const shape = () => {
    g.beginPath();
    g.moveTo(0, 260);
    g.lineTo(0, 150);
    g.bezierCurveTo(30, 60, 90, 20, 170, 22);
    g.bezierCurveTo(260, 24, 300, 92, 370, 96);
    g.bezierCurveTo(420, 98, 430, 60, 470, 58);
    g.bezierCurveTo(508, 60, 518, 120, 518, 260);
    g.closePath();
  };
  g.save();
  shape();
  g.clip();
  const colors = ["#1a7a78", "#a84f31", "#c98a1f", "#5f8368", "#24406b", "#cdbf9b"];
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 11; x++) {
      g.fillStyle = colors[(x * 2 + y * 3 + ((rnd() * 2) | 0)) % colors.length];
      g.fillRect(x * 48, y * 46, 48, 46);
      if ((x + y) % 3 === 0) {
        g.fillStyle = "rgba(244,236,216,0.35)";
        g.beginPath();
        g.moveTo(x * 48 + 24, y * 46 + 8);
        g.lineTo(x * 48 + 40, y * 46 + 23);
        g.lineTo(x * 48 + 24, y * 46 + 38);
        g.lineTo(x * 48 + 8, y * 46 + 23);
        g.fill();
      }
    }
  g.setLineDash([5, 4]);
  g.strokeStyle = "rgba(244,236,216,0.4)";
  g.lineWidth = 1.4;
  for (let x = 1; x < 11; x++) {
    g.beginPath();
    g.moveTo(x * 48 + 3, 0);
    g.lineTo(x * 48 + 3, 260);
    g.stroke();
  }
  g.setLineDash([]);
  const sh = g.createLinearGradient(0, 20, 0, 260);
  sh.addColorStop(0, "rgba(180,230,230,0.22)");
  sh.addColorStop(0.35, "rgba(12,24,43,0.1)");
  sh.addColorStop(1, "rgba(12,24,43,0.72)");
  g.fillStyle = sh;
  g.fillRect(0, 0, 520, 260);
  g.restore();
  shape();
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.stroke();
}

function paintHead(g, open) {
  const skin = "#d39a76";
  // A long sage nightcap with cream stripes, trailing off the pillow.
  const cap = () => {
    g.beginPath();
    g.moveTo(68, 112);
    g.bezierCurveTo(70, 34, 150, 14, 194, 96);
    g.bezierCurveTo(150, 74, 110, 80, 68, 112);
    g.closePath();
    g.moveTo(92, 66);
    g.bezierCurveTo(60, 26, 22, 44, 12, 128);
    g.bezierCurveTo(34, 96, 54, 92, 78, 104);
    g.closePath();
  };
  cap();
  g.fillStyle = PAL.sageDeep;
  g.fill();
  g.save();
  cap();
  g.clip();
  g.strokeStyle = "#dfe6cd";
  g.lineWidth = 8;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(8 + i * 24, 134);
    g.quadraticCurveTo(22 + i * 24, 70, 48 + i * 24, 10);
    g.stroke();
  }
  g.restore();
  cap();
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.stroke();
  g.fillStyle = PAL.gold;
  g.beginPath();
  g.arc(12, 132, 12, 0, TAU);
  g.fill();
  g.stroke();
  // Ear, face, nose.
  g.fillStyle = "#b97f5f";
  g.beginPath();
  g.ellipse(70, 142, 13, 19, 0, 0, TAU);
  g.fill();
  g.fillStyle = skin;
  g.beginPath();
  g.ellipse(130, 138, 62, 58, 0, 0, TAU);
  g.fill();
  g.strokeStyle = PAL.goldDeep;
  g.lineWidth = 13;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(74, 110);
  g.quadraticCurveTo(130, 72, 188, 104);
  g.stroke();
  // Beard and moustache.
  g.fillStyle = "#8a4a30";
  g.beginPath();
  g.moveTo(74, 150);
  g.bezierCurveTo(66, 214, 100, 250, 134, 246);
  g.bezierCurveTo(176, 248, 202, 208, 188, 148);
  g.bezierCurveTo(166, 176, 96, 176, 74, 150);
  g.fill();
  g.fillStyle = "#a85d3a";
  g.beginPath();
  g.ellipse(108, 170, 28, 13, -0.2, 0, TAU);
  g.ellipse(156, 170, 28, 13, 0.2, 0, TAU);
  g.fill();
  g.strokeStyle = "rgba(60,26,16,0.45)";
  g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(94 + i * 15, 190);
    g.quadraticCurveTo(98 + i * 13, 214, 106 + i * 10, 232);
    g.stroke();
  }
  g.fillStyle = "#c27c5c";
  g.beginPath();
  g.ellipse(132, 148, 19, 16, 0, 0, TAU);
  g.fill();
  g.fillStyle = "rgba(255,240,220,0.35)";
  g.beginPath();
  g.ellipse(138, 141, 6, 4, 0, 0, TAU);
  g.fill();
  // Brows and eyes.
  g.strokeStyle = "#8a4a30";
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(88, open ? 108 : 114);
  g.quadraticCurveTo(102, open ? 98 : 107, 116, open ? 106 : 114);
  g.moveTo(148, open ? 106 : 114);
  g.quadraticCurveTo(162, open ? 98 : 107, 176, open ? 108 : 114);
  g.stroke();
  if (open) {
    for (const x of [102, 162]) {
      g.fillStyle = "#fdf8ea";
      g.beginPath();
      g.ellipse(x, 129, 11, 10, 0, 0, TAU);
      g.fill();
      g.fillStyle = PAL.tealInk;
      g.beginPath();
      g.arc(x + 1, 131, 6, 0, TAU);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(x + 3, 128, 2.2, 0, TAU);
      g.fill();
    }
    g.fillStyle = "#7c3d2e";
    g.beginPath();
    g.arc(132, 180, 11, 0, Math.PI);
    g.fill();
  } else {
    g.strokeStyle = "#5e3b30";
    g.lineWidth = 3.4;
    g.beginPath();
    g.arc(102, 124, 11, 0.12 * Math.PI, 0.88 * Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(162, 124, 11, 0.12 * Math.PI, 0.88 * Math.PI);
    g.stroke();
  }
}

/** Two mice out late, each with a lantern. They stop, look about and trot on. */
function walkers(ctx, y, t, still) {
  for (let i = 0; i < 4; i++) {
    const a = (still ? i : t * (0.05 + i * 0.011) + i * 1.9) % TAU;
    const x = 190 + i * 360 + Math.sin(a) * 130;
    const face = Math.cos(a) > 0 ? 1 : -1;
    const bob = still ? 0 : Math.abs(Math.sin(t * 6 + i)) * 1.6 * Math.min(1, Math.abs(Math.cos(a)) * 3);
    ctx.save();
    ctx.translate(x, y - bob);
    ctx.scale(face, 1);
    ctx.globalAlpha = 0.6;
    ctx.drawImage(sprites.warm, -4, -30, 40, 40);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#c9a08f";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.quadraticCurveTo(-17, -2, -15, -12);
    ctx.stroke();
    ctx.fillStyle = MICE[i];
    ctx.beginPath();
    ctx.ellipse(0, -8, 7, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#b4bfc2";
    ctx.beginPath();
    ctx.arc(-1, -23, 4, 0, TAU);
    ctx.arc(6, -23, 4, 0, TAU);
    ctx.ellipse(4, -18, 6.6, 5.4, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(6, -20, 1.8, 2.2);
    ctx.fillRect(9.4, -17.6, 1.8, 1.8);
    ctx.fillStyle = "#ffd98c";
    ctx.fillRect(13.4, -12.6, 5, 6.4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(13.4, -12.6, 5, 6.4);
    ctx.restore();
  }
}
const MICE = ["#5f8368", "#a84f31", "#1a7a78", "#c98a1f"];

// ---------- the still room: wall, street, bedside and moonbeam in one opaque picture ----------
const UP = 580;
const DOWN = 180;
const still = { img: null, ctx: null, s: 0, px: 0, last: 0, calm: 0 };

function bakeStill(s, px) {
  if (!still.img) {
    still.img = sheet(1, 1);
    still.ctx = still.img.getContext("2d", { alpha: false });
  }
  still.s = s;
  still.px = px;
  still.img.width = Math.ceil(SW * s * px);
  still.img.height = Math.ceil((UP + DOWN) * s * px);
  const ctx = still.ctx;
  ctx.setTransform(s * px, 0, 0, s * px, 0, UP * s * px);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(wall, 0, -SH, SW, SH);
  ctx.drawImage(street, 0, 0, SW, 260);
  // The side of the bed: a rail, a gathered valance, and a foot on the floor.
  ctx.fillStyle = "#274a55";
  ctx.fillRect(700, -36, 462, 34);
  ctx.fillStyle = "#35606a";
  for (let x = 706; x < 1160; x += 22) ctx.fillRect(x, -36, 9, 33);
  ctx.fillStyle = "#5f443a";
  ctx.fillRect(688, -48, 484, 14);
  ctx.fillStyle = "#7d5a4a";
  ctx.fillRect(688, -48, 484, 3);
  // Moonlight.
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = "#bdeeea";
  ctx.beginPath();
  ctx.moveTo(150, -520);
  ctx.lineTo(360, -520);
  ctx.lineTo(760, 0);
  ctx.lineTo(330, 0);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * Copied pixel for pixel while the camera rests. While it zooms, the last picture is
 * stretched; the room is painted afresh once the zoom has settled.
 */
function drawStill(ctx, left, floor, s, px) {
  still.calm = Math.abs(s - still.last) < 0.0004 ? still.calm + 1 : 0;
  still.last = s;
  if (still.px !== px || (still.calm > 6 && Math.abs(s - still.s) > 0.0008)) bakeStill(s, px);
  const same = Math.abs(s - still.s) <= 0.0008;
  const f = same ? 1 : s / still.s;
  const im = still.img;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = !same && !motion.plain;
  ctx.drawImage(im, Math.round(left * px), Math.round((floor - UP * s) * px), im.width * f, im.height * f);
  ctx.restore();
}

/** The far room. `cam` is a HouseCamera; W is live and in 540-high units here. */
export function drawHouse(ctx, cam, w, t, o) {
  build();
  const k = cam.h / 540;
  const floor = cam.floorY / k + (cam.lift / k) * 0.3;
  const s = Math.max(0.9, Math.min(1.2, (cam.z / 3) ** 0.1));
  const u = Math.max(0, Math.min(1, cam.cx / w.w));
  const left = -u * (SW * s - W);
  drawStill(ctx, left, floor, s, ctx.canvas.width / W);
  ctx.save();
  ctx.translate(left, floor);
  ctx.scale(s, s);
  // The camera has gone under the boards: the street slides down with them.
  const y0 = Math.max(0, (cam.lift * 0.7) / k / s);
  if (y0 > 0.5) {
    ctx.fillStyle = "#10203a";
    ctx.fillRect(0, 0, SW, y0);
    ctx.drawImage(street, 0, y0, SW, 260);
    ctx.fillStyle = "#2c2c2f";
    ctx.fillRect(0, y0 + 259, SW, 600);
  }
  if (!o.lowfx) walkers(ctx, y0 + 118, t, o.reduced);

  // Embers.
  const flick = o.reduced ? 0.7 : 0.62 + Math.sin(t * 5.1) * 0.08 + Math.sin(t * 8.7) * 0.06;
  ctx.globalAlpha = flick;
  ctx.drawImage(sprites.warm, 1300, -132, 170, 160);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PAL.terra;
  for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 2 + i * 1.7);
    ctx.fillRect(1334 + i * 14, -38 - (i % 3) * 5, 9, 6);
  }
  ctx.globalAlpha = 1;

  // The giant: a long breath in, a longer one out.
  const wake = w.woke ? Math.min(1, w.rooms[w.rooms.length - 1].lit / 60) : 0;
  const c = (t * 0.17) % 1;
  const breath = c < 0.4 ? Math.sin((c / 0.4) * Math.PI * 0.5) : Math.cos(((c - 0.4) / 0.6) * Math.PI * 0.5);
  const br = o.reduced ? breath * 0.4 : breath;
  const head = wake > 0.4 ? awake : asleep;
  ctx.save();
  ctx.translate(676, -150 - br * 4 - wake * 26);
  ctx.rotate(-0.1 + wake * 0.1 - br * 0.012);
  ctx.drawImage(head, -122, -176, 236, 236);
  ctx.restore();
  ctx.save();
  ctx.translate(690, -52);
  ctx.scale(1, 1 + br * 0.075);
  // Down to the bed rail, which is part of the still picture.
  ctx.drawImage(quilt, 0, 0, quilt.width, quilt.height * 0.93, 0, -204, 486, 208);
  ctx.restore();
  // A hand over the quilt.
  ctx.fillStyle = "#c98e6c";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  const hy = -196 - br * 14;
  ctx.beginPath();
  ctx.ellipse(872, hy, 34, 15, 0.16, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(884 + i * 7, hy - 6 + i * 3);
    ctx.lineTo(900 + i * 3, hy - 2 + i * 4);
  }
  ctx.stroke();
  // Breath: a little curl of moonlit air on the way out.
  if (!wake && c > 0.42 && !o.lowfx) {
    const v = (c - 0.42) / 0.58;
    ctx.globalAlpha = (1 - v) * 0.4;
    ctx.strokeStyle = "#d8f3ee";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 2; i++) {
      const x = 720 + v * 46 + i * 15;
      const y = -186 - v * 66 - i * 11;
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 14, y - 12, x + 24, y + 4, x + 12, y + 7);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // What floats in the moonlight.
  if (!o.lowfx) {
    ctx.fillStyle = "#e6fbf4";
    const slow = o.reduced ? 0.15 : 1;
    for (let i = 0; i < 48; i++) {
      const v = (DUST[i * 4] + t * slow * (0.008 + DUST[i * 4 + 1] * 0.014)) % 1;
      const x = 190 + v * 330 + DUST[i * 4 + 2] * 210 + Math.sin(t * 0.5 * slow + i) * 9;
      ctx.globalAlpha = 0.5 * Math.sin(v * Math.PI) * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 * slow + i)));
      const r = 1.3 + DUST[i * 4 + 3] * 2;
      ctx.fillRect(x, -500 + v * 480, r, r);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
