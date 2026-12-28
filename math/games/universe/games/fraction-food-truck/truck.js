// The Half & Whole food truck, painted once. Everything here is still: the street
// at dusk, the wall with its window, the counter and floor, and the out-of-focus
// things in front. render.js moves the light, the food and the people over it.

import { sheet } from "../../runtime/surface.js";
import { defocus, haze, pool, shaft, skyline } from "../../runtime/light.js";
import { Baker, darken, dice, lighten, mix, paint, rivet, rr } from "../../runtime/materials.js";
import { FLOOR } from "./levels.js";

const bake = new Baker();
/** The service window, in world units. */
export const WINDOW = { x: 748, y: 112, w: 424, h: 326 };
export const COUNTER_Y = 438;

/* ---------- outside ---------- */
export function street() {
  return bake.get("street", 560, 340, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, "#0d3340");
    s.addColorStop(0.34, "#1f6a6c");
    s.addColorStop(0.56, "#8fa98c");
    s.addColorStop(0.72, "#f0bd72");
    s.addColorStop(0.86, "#e58a58");
    s.addColorStop(1, "#b0573a");
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(330, 236, 4, 330, 236, 200);
    sun.addColorStop(0, "rgba(255,240,196,.95)");
    sun.addColorStop(0.12, "rgba(255,220,150,.6)");
    sun.addColorStop(1, "rgba(255,190,110,0)");
    g.fillStyle = sun;
    g.fillRect(0, 0, w, h);
    const r = dice(41);
    // Long, low clouds lit from beneath.
    for (let i = 0; i < 9; i++) {
      const y = 60 + r() * 120;
      const x = r() * w;
      const len = 60 + r() * 130;
      const c = g.createLinearGradient(0, y - 7, 0, y + 7);
      c.addColorStop(0, "rgba(38,92,96,.5)");
      c.addColorStop(1, "rgba(250,196,126,.62)");
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y, len, 3 + r() * 5, 0, 0, 7);
      g.ellipse(x + len * 0.3, y - 4, len * 0.45, 4 + r() * 4, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = "#fff6e0";
    for (let i = 0; i < 26; i++) {
      g.globalAlpha = 0.2 + r() * 0.6;
      g.fillRect(r() * w, r() * 70, 1.3, 1.3);
    }
    g.globalAlpha = 1;
    const town = (y, hh, o) => {
      g.save();
      const c = sheet(1, 1);
      c.width = w * 2;
      c.height = hh * 2;
      const q = c.getContext("2d");
      q.scale(2, 2);
      skyline(q, w, hh, o);
      if (o.mist) haze(q, w, hh, o.mist, 0.05, 0.75);
      g.drawImage(c, 0, y, w, hh);
      g.restore();
    };
    town(120, 150, { tone: "#6f8f80", seed: 12, width: 44, min: 0.35, max: 0.75, mist: "#eab377" });
    town(140, 170, { tone: "#2f5f62", seed: 5, width: 62, min: 0.35, max: 0.72, lights: "#ffd98a", mist: "#c98a5c" });
    // Trees and the market across the road.
    for (let i = 0; i < 9; i++) {
      const x = i * 66 + r() * 20;
      const y = 262 + r() * 8;
      for (let k = 0; k < 8; k++) {
        g.fillStyle = mix("#1d4a45", "#6f8f5a", r() * 0.5);
        g.beginPath();
        g.arc(x + (r() - 0.5) * 40, y - 12 - r() * 26, 10 + r() * 9, 0, 7);
        g.fill();
      }
      g.fillStyle = "#24362c";
      g.fillRect(x - 2, y - 10, 4, 34);
    }
    for (const [x, tone] of [[40, "#c7643f"], [196, "#1f8f8c"], [412, "#d9a441"]]) {
      g.fillStyle = "#173840";
      g.fillRect(x, 246, 96, 60);
      const c = g.createLinearGradient(0, 248, 0, 300);
      c.addColorStop(0, "#ffe2a0");
      c.addColorStop(1, "#e29a4e");
      g.fillStyle = c;
      g.fillRect(x + 6, 250, 84, 34);
      g.fillStyle = "#3a5a4c";
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.arc(x + 14 + k * 14, 284, 5 + (k % 3), Math.PI, 0);
        g.fill();
      }
      paint(g, "wood", (q) => rr(q, x - 2, 284, 100, 24, 2), x - 2, 284, 100, 24, { tone: "#7d5534", plank: 8 });
      for (let k = 0; k < 8; k++) {
        g.fillStyle = k % 2 ? "#f4ecd8" : tone;
        g.beginPath();
        g.moveTo(x - 6 + k * 13.5, 230);
        g.lineTo(x + 7.5 + k * 13.5, 230);
        g.lineTo(x + 8.5 + k * 13.5, 250);
        g.arc(x + 1.5 + k * 13.5, 250, 7, 0, Math.PI);
        g.fill();
      }
      g.fillStyle = "rgba(4,20,28,.22)";
      g.fillRect(x - 6, 244, 108, 6);
    }
    const road = g.createLinearGradient(0, 300, 0, h);
    road.addColorStop(0, "#8b6148");
    road.addColorStop(1, "#3b3f3c");
    g.fillStyle = road;
    g.fillRect(0, 304, w, 40);
  });
}

/** Lamplight falling through the window onto whoever is waiting there. */
export function windowLight() {
  return bake.get("windowLight", WINDOW.w, WINDOW.h, (g) => {
    g.translate(-WINDOW.x, -WINDOW.y);
    pool(g, 960, 250, 230, "rgba(255,170,96,.16)", 0.8, 0.8);
    shaft(g, 1010, 114, 170, 330, "#ffcf86", 0.24);
  });
}

/* ---------- inside ---------- */
function jar(g, x, y, w, h, fill, r) {
  g.fillStyle = "rgba(4,20,28,.35)";
  g.beginPath();
  g.ellipse(x + w / 2 + 3, y + h, w * 0.62, 3, 0, 0, 7);
  g.fill();
  g.save();
  rr(g, x + 1.5, y + h * 0.26, w - 3, h * 0.72, 3);
  g.clip();
  g.fillStyle = fill;
  g.fillRect(x, y + h * 0.26, w, h);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = r() < 0.5 ? lighten(fill, 0.35) : darken(fill, 0.3);
    g.beginPath();
    g.arc(x + r() * w, y + h * (0.3 + r() * 0.7), 1.2 + r() * 1.5, 0, 7);
    g.fill();
  }
  g.restore();
  paint(g, "glass", (c) => rr(c, x, y + 4, w, h - 4, 4), x, y + 4, w, h - 4);
  paint(g, "brass", (c) => rr(c, x + 1, y - 2, w - 2, 7, 2), x + 1, y - 2, w - 2, 7, { round: "x" });
}

export function interior() {
  return bake.get("interior", 1200, 620, (g) => {
    const r = dice(77);
    const W = WINDOW;
    // Tongue-and-groove wall, deep teal, warmed by the lamps.
    g.save();
    g.beginPath();
    g.rect(0, 0, 1200, FLOOR);
    g.rect(W.x + W.w, W.y, -W.w, W.h);
    g.clip("evenodd");
    for (let x = 0; x < 1200; x += 40) {
      const tone = mix("#2c6462", "#234f53", r());
      const c = g.createLinearGradient(x, 0, x + 40, 0);
      c.addColorStop(0, darken(tone, 0.45));
      c.addColorStop(0.07, lighten(tone, 0.16));
      c.addColorStop(0.2, tone);
      c.addColorStop(0.94, darken(tone, 0.14));
      c.addColorStop(1, darken(tone, 0.5));
      g.fillStyle = c;
      g.fillRect(x, 0, 40, FLOOR);
    }
    for (let i = 0; i < 700; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,240,205,${r() * 0.06})` : `rgba(4,20,28,${r() * 0.1})`;
      g.fillRect(r() * 1200, r() * FLOOR, 1 + r() * 2, 6 + r() * 40);
    }
    for (const [lx, a] of [[250, 0.5], [640, 0.42], [960, 0.36]]) {
      const l = g.createRadialGradient(lx, 110, 10, lx, 190, 300);
      l.addColorStop(0, `rgba(255,214,140,${a})`);
      l.addColorStop(0.5, `rgba(242,170,90,${a * 0.34})`);
      l.addColorStop(1, "rgba(242,170,90,0)");
      g.fillStyle = l;
      g.fillRect(0, 0, 1200, FLOOR);
    }
    const down = g.createLinearGradient(0, 330, 0, FLOOR);
    down.addColorStop(0, "rgba(4,20,28,0)");
    down.addColorStop(1, "rgba(4,20,28,.62)");
    g.fillStyle = down;
    g.fillRect(0, 330, 1200, FLOOR - 330);
    // Tile splashback behind the work side.
    for (let y = 356; y < 430; y += 25)
      for (let x = 20; x < 740; x += 38) {
        const odd = ((y - 356) / 25) % 2 ? 19 : 0;
        const tone = mix("#e9dcbb", "#cdbf98", r());
        paint(g, "enamel", (c) => rr(c, x + odd, y, 36, 23, 2.5), x + odd, y, 36, 23, { tone: mix(tone, "#7f8f7a", 0.26), wear: 0, edge: 1.4 });
      }
    const dim = g.createLinearGradient(0, 356, 0, 440);
    dim.addColorStop(0, "rgba(4,20,28,.12)");
    dim.addColorStop(1, "rgba(4,20,28,.5)");
    g.fillStyle = dim;
    g.fillRect(0, 354, 748, 90);
    g.restore();
    // Ceiling: curved ribs, a vent and the wiring for the lamps.
    paint(g, "metal", (c) => { c.beginPath(); c.rect(0, 0, 1200, 84); }, 0, 0, 1200, 84, { tone: "#5d7a7c", round: "y" });
    for (let x = 60; x < 1200; x += 150) {
      paint(g, "metal", (c) => rr(c, x, 0, 12, 92, 3), x, 0, 12, 92, { tone: "#7d9697" });
      rivet(g, x + 6, 78);
    }
    g.fillStyle = "rgba(4,20,28,.4)";
    g.fillRect(0, 84, 1200, 7);
    // Shelves with jars, stacks of bowls and the radio.
    for (const [sy, x0, x1] of [[222, 18, 196], [312, 18, 150]]) {
      paint(g, "wood", (c) => rr(c, x0, sy, x1 - x0, 11, 3), x0, sy, x1 - x0, 11, { tone: "#96653b", drop: 5 });
      for (const bx of [x0 + 16, x1 - 26]) paint(g, "brass", (c) => rr(c, bx, sy + 10, 6, 17, 2), bx, sy + 10, 6, 17);
    }
    jar(g, 28, 176, 28, 46, "#d9734e", r);
    jar(g, 62, 184, 24, 38, "#e8b451", r);
    jar(g, 92, 172, 28, 50, "#6f9a62", r);
    jar(g, 126, 186, 24, 36, "#a5492f", r);
    jar(g, 156, 180, 26, 42, "#f0dfb4", r);
    for (let i = 0; i < 5; i++)
      paint(g, "enamel", (c) => { c.beginPath(); c.moveTo(30, 300 - i * 7); c.lineTo(78, 300 - i * 7); c.quadraticCurveTo(74, 312 - i * 7, 64, 312 - i * 7); c.lineTo(44, 312 - i * 7); c.quadraticCurveTo(34, 312 - i * 7, 30, 300 - i * 7); }, 30, 300 - i * 7, 48, 12, { tone: i % 2 ? "#f0e4c6" : "#d9734e", wear: 0 });
    jar(g, 92, 270, 32, 42, "#c98a4a", r);
    // The stove: steel, a glowing window, two pans.
    paint(g, "metal", (c) => rr(c, 14, 418, 172, 96, 6), 14, 418, 172, 96, { tone: "#6d8488", drop: 6 });
    paint(g, "metal", (c) => rr(c, 8, 408, 184, 16, 4), 8, 408, 184, 16, { tone: "#93a7a8", round: "y" });
    g.fillStyle = "#04141c";
    rr(g, 34, 446, 112, 50, 8);
    g.fill();
    const oven = g.createRadialGradient(90, 492, 4, 90, 484, 60);
    oven.addColorStop(0, "#ffce72");
    oven.addColorStop(0.45, "#d9632f");
    oven.addColorStop(1, "#3a130a");
    g.fillStyle = oven;
    rr(g, 38, 450, 104, 42, 6);
    g.fill();
    for (const kx of [160, 173]) rivet(g, kx, 458, 4.4, "#c9932f");
    // Window frame.
    const frame = (c) => {
      c.beginPath();
      c.rect(W.x - 13, W.y - 13, W.w + 26, W.h + 13);
      c.rect(W.x + W.w, W.y, -W.w, W.h);
    };
    g.save();
    g.shadowColor = "rgba(2,13,18,.6)";
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    frame(g);
    g.fillStyle = "#6b4022";
    g.fill("evenodd");
    g.restore();
    for (const [x, y, w, h] of [[W.x - 13, W.y - 13, W.w + 26, 13], [W.x - 13, W.y - 13, 13, W.h + 13], [W.x + W.w, W.y - 13, 13, W.h + 13]])
      paint(g, "wood", (c) => { c.beginPath(); c.rect(x, y, w, h); }, x, y, w, h, { tone: "#a06a3c" });
    // Under-cupboards between stove and serving counter.
    for (let x = 196; x < 560; x += 91) {
      paint(g, "wood", (c) => rr(c, x, 446, 88, 66, 3), x, 446, 88, 66, { tone: "#7a5233", plank: 22 });
      paint(g, "brass", (c) => rr(c, x + 34, 460, 20, 5, 2.4), x + 34, 460, 20, 5, { round: "y" });
    }
    paint(g, "wood", (c) => rr(c, 192, 432, 372, 16, 3), 192, 432, 372, 16, { tone: "#b98250", drop: 4 });
    // Things left on the side: a board, a loaf, a bunch of carrots.
    paint(g, "wood", (c) => rr(c, 420, 422, 92, 10, 4), 420, 422, 92, 10, { tone: "#d6a86a" });
    paint(g, "stone", (c) => { c.beginPath(); c.moveTo(430, 422); c.bezierCurveTo(430, 394, 494, 394, 494, 422); c.closePath(); }, 430, 398, 64, 24, { tone: "#c58544" });
    g.strokeStyle = "rgba(255,232,186,.75)";
    g.lineWidth = 2.4;
    for (const x of [446, 460, 474]) {
      g.beginPath();
      g.moveTo(x, 404);
      g.lineTo(x + 7, 415);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? "#e5823c" : "#d06a2c";
      g.beginPath();
      g.moveTo(214, 420 + i * 3);
      g.lineTo(258, 416 + i * 4.2);
      g.lineTo(258, 423 + i * 3);
      g.closePath();
      g.fill();
      g.strokeStyle = "#5c8a4a";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(258, 420 + i * 3);
      g.quadraticCurveTo(272, 410 + i * 3, 282, 416 + i * 4);
      g.stroke();
    }
    jar(g, 300, 392, 28, 40, "#c7643f", r);
    // The lamp's cone and its warmth, painted in: this light never moves.
    pool(g, 420, 330, 330, "rgba(255,176,92,.3)", 0.75, 0.62);
    shaft(g, 330, 114, 170, 330, "#ffcf86", 0.3);
    g.clearRect(W.x, W.y, W.w, W.h);
  });
}

/** The serving counter and the floor: in front of the customers, behind Wren. */
export function counter() {
  return bake.get("counter", 1200, 620 - 424, (g) => {
    g.translate(0, -424);
    // Floor: checker laid in perspective, warm where the lamps reach.
    const rows = [506, 520, 540, 570, 620];
    for (let k = 0; k < 4; k++) {
      const y0 = rows[k];
      const y1 = rows[k + 1];
      const s0 = 48 + k * 9;
      const s1 = 48 + (k + 1) * 9;
      for (let i = -16; i < 17; i++) {
        g.fillStyle = (i + k) % 2 ? "#c9b98f" : "#2f5a58";
        g.beginPath();
        g.moveTo(600 + i * s0, y0);
        g.lineTo(600 + (i + 1) * s0, y0);
        g.lineTo(600 + (i + 1) * s1, y1);
        g.lineTo(600 + i * s1, y1);
        g.fill();
      }
    }
    const r = dice(3);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = r() < 0.4 ? `rgba(255,240,205,${r() * 0.1})` : `rgba(4,20,28,${r() * 0.16})`;
      g.fillRect(r() * 1200, 506 + r() * 114, 4 + r() * 22, 1 + r());
    }
    const f = g.createLinearGradient(0, 506, 0, 620);
    f.addColorStop(0, "rgba(4,20,28,.72)");
    f.addColorStop(0.25, "rgba(4,20,28,.34)");
    f.addColorStop(1, "rgba(4,20,28,.66)");
    g.fillStyle = f;
    g.fillRect(0, 506, 1200, 114);
    for (const lx of [250, 640, 960]) {
      g.save();
      g.translate(lx, 548);
      g.scale(1, 0.24);
      const l = g.createRadialGradient(0, 0, 6, 0, 0, 190);
      l.addColorStop(0, "rgba(255,206,128,.5)");
      l.addColorStop(1, "rgba(255,206,128,0)");
      g.fillStyle = l;
      g.fillRect(-200, -200, 400, 400);
      g.restore();
    }
    // Counter: panelled front, steel kick plate, thick butcher-block top.
    for (let x = 566; x < 1200; x += 106) {
      paint(g, "enamel", (c) => rr(c, x, 462, 103, 48, 4), x, 462, 103, 48, { tone: "#c4603c", seed: x });
      g.strokeStyle = "rgba(255,226,170,.28)";
      g.lineWidth = 1.4;
      rr(g, x + 9, 470, 85, 32, 5);
      g.stroke();
    }
    const sh = g.createLinearGradient(0, 460, 0, 486);
    sh.addColorStop(0, "rgba(4,20,28,.7)");
    sh.addColorStop(1, "rgba(4,20,28,0)");
    g.fillStyle = sh;
    g.fillRect(562, 460, 640, 26);
    paint(g, "metal", (c) => { c.beginPath(); c.rect(562, 502, 640, 9); }, 562, 502, 640, 9, { tone: "#8a9c9a", round: "y" });
    // The top is seen a little from above: a deep surface and a lit front edge.
    paint(g, "wood", (c) => { c.beginPath(); c.moveTo(570, 432); c.lineTo(1200, 432); c.lineTo(1200, 454); c.lineTo(556, 454); c.closePath(); }, 556, 432, 644, 22, { tone: "#c08a54", plank: 7.4, edge: 1.4 });
    paint(g, "wood", (c) => { c.beginPath(); c.rect(556, 453, 644, 12); }, 556, 453, 644, 12, { tone: "#d9a468" });
    g.fillStyle = "rgba(255,240,205,.65)";
    g.fillRect(556, 453, 644, 1.3);
    pool(g, 950, 446, 270, "rgba(255,190,110,.34)", 0.8, 0.14);
    g.clearRect(0, 424, 500, 8);
  });
}

/* ---------- machines ---------- */
export const TANK = { x: 612, y: 150, w: 112, h: 146 };

/** The batch vessel's body, without food: straps, copper caps, glass, valve. */
export function tankBack() {
  return bake.get("tankBack", 190, 260, (g) => {
    g.translate(-(TANK.x - 39), -80);
    for (const x of [TANK.x + 12, TANK.x + TANK.w - 20]) paint(g, "metal", (c) => rr(c, x, 80, 8, 70, 2), x, 80, 8, 70, { tone: "#7c8f8d", round: "x" });
    g.save();
    g.shadowColor = "rgba(2,13,18,.65)";
    g.shadowBlur = 26;
    g.shadowOffsetX = 12;
    g.shadowOffsetY = 12;
    g.fillStyle = "#0c2f36";
    rr(g, TANK.x, TANK.y - 6, TANK.w, TANK.h + 12, 9);
    g.fill();
    g.restore();
    const c = g.createLinearGradient(TANK.x, 0, TANK.x + TANK.w, 0);
    c.addColorStop(0, "#184a4e");
    c.addColorStop(0.5, "#0d3238");
    c.addColorStop(1, "#082229");
    g.fillStyle = c;
    g.fillRect(TANK.x + 2, TANK.y - 4, TANK.w - 4, TANK.h + 8);
  });
}
export function tankFront() {
  return bake.get("tankFront", 190, 260, (g) => {
    g.translate(-(TANK.x - 39), -80);
    const T = TANK;
    paint(g, "glass", (c) => rr(c, T.x, T.y - 6, T.w, T.h + 12, 9), T.x, T.y - 6, T.w, T.h + 12);
    for (const y of [T.y - 20, T.y + T.h]) {
      paint(g, "copper", (c) => rr(c, T.x - 8, y, T.w + 16, 19, 6), T.x - 8, y, T.w + 16, 19, { round: "x", drop: 3 });
      for (let x = T.x + 4; x < T.x + T.w; x += 26) rivet(g, x, y + 13, 2.2, "#e2a56a");
    }
    paint(g, "copper", (c) => { c.beginPath(); c.moveTo(T.x + 34, T.y + T.h + 18); c.lineTo(T.x + 78, T.y + T.h + 18); c.lineTo(T.x + 66, T.y + T.h + 33); c.lineTo(T.x + 46, T.y + T.h + 33); c.closePath(); }, T.x + 34, T.y + T.h + 18, 44, 15, { round: "x" });
    paint(g, "brass", (c) => { c.beginPath(); c.arc(T.x + 56, T.y + T.h + 38, 8, 0, 7); }, T.x + 48, T.y + T.h + 30, 16, 16);
  });
}

/** One whole pan of pizza, seen from above. */
export function pie() {
  return bake.get("pie", 100, 100, (g) => {
    const r = dice(19);
    g.save();
    g.shadowColor = "rgba(2,13,18,.5)";
    g.shadowBlur = 5;
    g.shadowOffsetY = 3;
    g.fillStyle = "#9a5a26";
    g.beginPath();
    g.arc(50, 50, 46, 0, 7);
    g.fill();
    g.restore();
    const crust = g.createRadialGradient(40, 36, 20, 50, 50, 47);
    crust.addColorStop(0.7, "#e8ab5c");
    crust.addColorStop(0.88, "#d28a3e");
    crust.addColorStop(1, "#a35f26");
    g.fillStyle = crust;
    g.beginPath();
    for (let a = 0; a < 6.3; a += 0.16) g.lineTo(50 + Math.cos(a) * (45.4 + r()), 50 + Math.sin(a) * (45.4 + r()));
    g.fill();
    const top = g.createRadialGradient(40, 36, 4, 50, 50, 39);
    top.addColorStop(0, "#ffe08a");
    top.addColorStop(0.6, "#f4bb4c");
    top.addColorStop(1, "#cf5a30");
    g.fillStyle = top;
    g.beginPath();
    g.arc(50, 50, 38.6, 0, 7);
    g.fill();
    for (let i = 0; i < 60; i++) {
      const a = r() * 6.28;
      const d = r() * 36;
      g.fillStyle = r() < 0.5 ? "rgba(255,244,204,.5)" : "rgba(190,88,34,.35)";
      g.beginPath();
      g.arc(50 + Math.cos(a) * d, 50 + Math.sin(a) * d, 1 + r() * 2.6, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const d = 7 + Math.sqrt(i / 13) * 28;
      const x = 50 + Math.cos(a) * d;
      const y = 50 + Math.sin(a) * d;
      const c = g.createRadialGradient(x - 1.5, y - 2, 0.5, x, y, 5.6);
      c.addColorStop(0, "#e2683c");
      c.addColorStop(1, "#98331c");
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, 5.2, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + 1.1;
      const d = 12 + r() * 22;
      g.fillStyle = "#4f8a48";
      g.beginPath();
      g.ellipse(50 + Math.cos(a) * d, 50 + Math.sin(a) * d, 4.6, 2.2, a, 0, 7);
      g.fill();
    }
  }, 1.2);
}

const BROTH = {
  soup: [[0, "#8f3a1d"], [0.16, "#e0703a"], [0.34, "#f08c4a"], [0.7, "#cf5a2e"], [1, "#7a2f18"]],
  cake: [[0, "#b07a48"], [0.16, "#ecc48c"], [0.34, "#fae0b0"], [0.7, "#dfb074"], [1, "#a06c3e"]],
  lemon: [[0, "#b98a1f"], [0.16, "#f3cf4a"], [0.34, "#fbe684"], [0.7, "#e8b93a"], [1, "#a8781c"]],
  sauce: [[0, "#3f5f2a"], [0.16, "#7fa648"], [0.34, "#a2c266"], [0.7, "#6d9140"], [1, "#37531f"]],
};
/** The food that fills a vessel or a bowl: soup with things in it, or batter. */
export function broth(food) {
  return bake.get(`broth${food}`, TANK.w, TANK.h, (g, w, h) => {
    const r = dice(23);
    const soup = food === "soup";
    const c = g.createLinearGradient(0, 0, w, 0);
    for (const [at, col] of BROTH[food] || BROTH.soup)
      c.addColorStop(at, col);
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 74; i++) {
      const x = 4 + r() * (w - 8);
      const y = 5 + r() * (h - 10);
      const k = r();
      if (soup) {
        g.fillStyle = k < 0.35 ? "#ffc861" : k < 0.6 ? "#7fae5c" : k < 0.8 ? "#ffe9bd" : "#a83c1e";
        g.beginPath();
        if (k < 0.35) g.rect(x, y, 5 + r() * 3, 5 + r() * 2);
        else if (k < 0.6) g.ellipse(x, y, 4.4, 1.8, r() * 3, 0, 7);
        else g.arc(x, y, 1.6 + r() * 2.4, 0, 7);
        g.fill();
        g.fillStyle = "rgba(255,248,224,.35)";
        g.fillRect(x, y, 2, 1);
      } else {
        g.fillStyle = k < 0.3 ? SPECK[food] : "rgba(255,250,232,.5)";
        g.beginPath();
        g.arc(x, y, k < 0.3 ? 1.4 : 1 + r() * 3, 0, 7);
        g.fill();
      }
    }
    const d = g.createLinearGradient(0, 0, 0, h);
    d.addColorStop(0, "rgba(255,240,200,.18)");
    d.addColorStop(1, "rgba(60,18,6,.34)");
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
  });
}

const SPECK = { cake: "#7a4422", lemon: "#fff8d6", sauce: "#2f4a1c" };

/** The glass case the pizzas wait in. */
export function hotCase() {
  return bake.get("case", 190, 260, (g) => {
    g.translate(-(TANK.x - 39), -80);
    const X = TANK.x - 26;
    const Y = TANK.y - 14;
    for (const x of [X + 24, X + 116]) paint(g, "metal", (c) => rr(c, x, 80, 8, 60, 2), x, 80, 8, 60, { tone: "#7c8f8d", round: "x" });
    paint(g, "copper", (c) => rr(c, X, Y, 156, 172, 10), X, Y, 156, 172, { drop: 9 });
    const c = g.createRadialGradient(X + 78, Y + 6, 6, X + 78, Y + 80, 130);
    c.addColorStop(0, "#d98a44");
    c.addColorStop(0.5, "#6d3218");
    c.addColorStop(1, "#23110a");
    g.fillStyle = c;
    rr(g, X + 9, Y + 9, 138, 154, 6);
    g.fill();
    for (const y of [Y + 82, Y + 158]) paint(g, "metal", (q) => rr(q, X + 9, y, 138, 4, 1), X + 9, y, 138, 4, { round: "y" });
  });
}

/** A plain straight-sided glass bowl: the level in it is proportional to the food in it. */
export const BOWL = { w: 44, h: 38 };
export function bowlFront(food) {
  const tin = food === "cake";
  return bake.get(`bowl${food}`, 64, 54, (g) => {
    const x = 10;
    const y = 8;
    if (tin) {
      paint(g, "metal", (c) => rr(c, x - 6, y - 3, 56, 6, 3), x - 6, y - 3, 56, 6, { round: "y" });
      g.globalAlpha = 0.9;
    } else if (food === "sauce") paint(g, "brass", (c) => rr(c, x - 2, y - 4, 48, 6, 2), x - 2, y - 4, 48, 6, { round: "x" });
    else if (food === "soup") {
      g.strokeStyle = "#c9763f";
      g.lineWidth = 3.4;
      for (const [hx, d] of [[x, -1], [x + 44, 1]]) {
        g.beginPath();
        g.arc(hx, y + 14, 6, d > 0 ? -1.5 : 1.6, d > 0 ? 1.5 : 4.7);
        g.stroke();
      }
    }
    paint(g, "glass", (c) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 44, y); c.lineTo(x + 44, y + 32); c.quadraticCurveTo(x + 44, y + 38, x + 37, y + 38); c.lineTo(x + 7, y + 38); c.quadraticCurveTo(x, y + 38, x, y + 32); c.closePath(); }, x, y, 44, 38);
    g.strokeStyle = tin ? "#c4d0cc" : "#f3d9a4";
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(x - 1, y);
    g.lineTo(x + 45, y);
    g.stroke();
  });
}
export function plateDish() {
  return bake.get("dish", 80, 46, (g) => {
    const e = (rx, ry, cy, fill) => {
      g.fillStyle = fill;
      g.beginPath();
      g.ellipse(40, cy, rx, ry, 0, 0, 7);
      g.fill();
    };
    e(33, 18, 25, "#8b7a58");
    const c = g.createLinearGradient(8, 4, 70, 42);
    c.addColorStop(0, "#fffaf0");
    c.addColorStop(0.5, "#ecdfc0");
    c.addColorStop(1, "#b7a67e");
    e(33, 18, 22.6, c);
    g.strokeStyle = "#1fa6a2";
    g.lineWidth = 1.8;
    g.beginPath();
    g.ellipse(40, 22.6, 29.6, 15.6, 0, 0, 7);
    g.stroke();
    e(24, 12, 23, "rgba(150,130,90,.3)");
    e(23, 11.4, 23.6, "#f4ead0");
  });
}

/** Paper order slip, 146 wide, as long as the order needs. */
export function slip(h) {
  return bake.get(`slip${h}`, 166, h + 24, (g) => {
    const trace = (c) => {
      c.beginPath();
      c.moveTo(10, 10);
      c.lineTo(156, 10);
      c.lineTo(156, h + 6);
      for (let i = 0; i < 12; i++) c.lineTo(156 - (i + 0.5) * 12.16, i % 2 ? h + 6 : h + 14);
      c.lineTo(10, h + 6);
      c.closePath();
    };
    paint(g, "plaster", trace, 10, 10, 146, h + 6, { tone: "#f7eed6", drop: 6, rim: 0.4, edge: 1 });
    g.strokeStyle = "rgba(168,79,49,.7)";
    g.lineWidth = 1.6;
    g.setLineDash([5, 4]);
    g.beginPath();
    g.moveTo(22, 42);
    g.lineTo(144, 42);
    g.stroke();
    g.setLineDash([]);
  });
}
export function board() {
  return bake.get("board", 268, 176, (g) => {
    paint(g, "wood", (c) => rr(c, 8, 8, 252, 156, 7), 8, 8, 252, 156, { tone: "#9a6a3e", drop: 7 });
    const c = g.createLinearGradient(20, 20, 200, 160);
    c.addColorStop(0, "#1e4440");
    c.addColorStop(1, "#10302f");
    g.fillStyle = c;
    rr(g, 19, 19, 230, 134, 3);
    g.fill();
    const r = dice(8);
    for (let i = 0; i < 130; i++) {
      g.strokeStyle = `rgba(244,236,216,${r() * 0.055})`;
      g.lineWidth = 3 + r() * 10;
      const x = 24 + r() * 190;
      const y = 26 + r() * 116;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + r() * 34, y + (r() - 0.5) * 14);
      g.stroke();
    }
    paint(g, "wood", (q) => rr(q, 26, 160, 216, 8, 3), 26, 160, 216, 8, { tone: "#b98250" });
    for (const [x, t] of [[60, "#f4ecd8"], [78, "#f2b84b"], [190, "#6fe3d8"]]) {
      g.fillStyle = t;
      rr(g, x, 156, 13, 4.4, 2);
      g.fill();
    }
  });
}
/** What is cooking tonight, chalked up on the board: decoration, never a quantity. */
export function sketch(food) {
  return bake.get(`sketch${food}`, 230, 130, (g) => {
    const r = dice(31);
    const pass = (tone, w, trace) => {
      for (let i = 0; i < 3; i++) {
        g.save();
        g.translate((r() - 0.5) * 1.3, (r() - 0.5) * 1.3);
        g.globalAlpha = 0.42;
        g.strokeStyle = tone;
        g.lineWidth = w;
        g.lineCap = g.lineJoin = "round";
        g.beginPath();
        trace();
        g.stroke();
        g.restore();
      }
    };
    if (food === "soup") {
      pass("#f4ecd8", 2.6, () => {
        g.ellipse(112, 66, 48, 10, 0, 0, 7);
        g.moveTo(64, 68);
        g.bezierCurveTo(66, 98, 84, 110, 112, 110);
        g.bezierCurveTo(140, 110, 158, 98, 160, 68);
      });
      pass("#f2b84b", 2.4, () => {
        for (const x of [92, 112, 132]) {
          g.moveTo(x, 50);
          g.bezierCurveTo(x - 9, 40, x + 9, 32, x, 20);
        }
      });
      pass("#6fe3d8", 2, () => {
        for (const x of [88, 108, 130]) g.roundRect(x, 63, 9, 6, 1);
      });
    } else if (food === "pizza") {
      pass("#f4ecd8", 2.6, () => {
        g.arc(112, 66, 46, 0, 7);
        g.moveTo(149, 66);
        g.arc(112, 66, 37, 0, 7);
      });
      pass("#f0875f", 2.4, () => {
        for (const [x, y] of [[98, 50], [124, 46], [132, 72], [108, 84], [90, 72], [113, 64]]) {
          g.moveTo(x + 6, y);
          g.arc(x, y, 6, 0, 7);
        }
      });
    } else if (food === "lemon") {
      pass("#f4ecd8", 2.6, () => {
        g.moveTo(84, 34);
        g.lineTo(92, 112);
        g.lineTo(134, 112);
        g.lineTo(142, 34);
        g.moveTo(87, 58);
        g.lineTo(139, 58);
      });
      pass("#f2b84b", 2.4, () => {
        g.arc(146, 34, 17, 0, 7);
        for (let a = 0; a < 6; a++) {
          g.moveTo(146, 34);
          g.lineTo(146 + Math.cos(a * 1.05) * 17, 34 + Math.sin(a * 1.05) * 17);
        }
      });
      pass("#6fe3d8", 2, () => {
        g.moveTo(104, 100);
        g.lineTo(96, 14);
        g.lineTo(80, 8);
      });
    } else if (food === "sauce") {
      pass("#f4ecd8", 2.6, () => {
        g.roundRect(82, 42, 62, 72, 9);
        g.roundRect(86, 28, 54, 14, 4);
      });
      pass("#8fd08a", 2.4, () => {
        for (const [x, y, a] of [[104, 74, 0.6], [122, 74, -0.6], [113, 92, 1.57]]) {
          g.moveTo(x + 12, y);
          g.ellipse(x, y, 13, 6, a, 0, 7);
        }
      });
    } else {
      pass("#f4ecd8", 2.6, () => {
        g.moveTo(66, 108);
        g.lineTo(66, 72);
        g.ellipse(112, 72, 46, 11, 0, Math.PI, 0);
        g.lineTo(158, 108);
        g.ellipse(112, 108, 46, 11, 0, 0, Math.PI);
      });
      pass("#f2b84b", 2.4, () => {
        g.moveTo(66, 76);
        for (let i = 0; i < 6; i++) g.quadraticCurveTo(74 + i * 15.4, 96, 81.4 + i * 15.4, 78);
      });
      pass("#f0875f", 2.4, () => {
        g.moveTo(121, 50);
        g.arc(112, 50, 9, 0, 7);
        g.moveTo(112, 40);
        g.quadraticCurveTo(116, 26, 128, 24);
      });
    }
    pass("#6fe3d8", 2, () => {
      for (const [x, y] of [[26, 36], [200, 30], [204, 98], [22, 100]])
        for (let a = 0; a < 5; a++) {
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a * 1.257) * 8, y + Math.sin(a * 1.257) * 8);
        }
    });
  });
}
export function lamp() {
  return bake.get("lamp", 84, 60, (g) => {
    paint(g, "enamel", (c) => { c.beginPath(); c.moveTo(32, 12); c.lineTo(52, 12); c.quadraticCurveTo(74, 24, 78, 44); c.lineTo(6, 44); c.quadraticCurveTo(10, 24, 32, 12); }, 6, 12, 72, 32, { tone: "#1f8f8c", wear: 1 });
    paint(g, "brass", (c) => rr(c, 34, 3, 16, 11, 3), 34, 3, 16, 11, { round: "x" });
    const c = g.createLinearGradient(0, 40, 0, 50);
    c.addColorStop(0, "#fff6d6");
    c.addColorStop(1, "#ffd27a");
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(42, 44, 35, 5.6, 0, 0, 7);
    g.fill();
  });
}

/* ---------- in front, out of focus ---------- */
export function hanging() {
  return bake.get("hanging", 330, 250, (g, w, h) =>
    defocus(g, w, h, 5, (c) => {
      c.strokeStyle = "#0b2a30";
      c.fillStyle = "#0b2a30";
      c.lineCap = "round";
      c.lineWidth = 9;
      for (const [x, len] of [[60, 150], [112, 118], [170, 168]]) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, len);
        c.stroke();
        c.beginPath();
        c.ellipse(x, len + 20, 24, 27, 0, 0, 7);
        c.fill();
      }
      c.strokeStyle = "rgba(242,184,75,.7)";
      c.lineWidth = 3;
      for (const [x, len] of [[60, 150], [112, 118], [170, 168]]) {
        c.beginPath();
        c.arc(x, len + 20, 23, 2.4, 4.4);
        c.stroke();
      }
    }),
  );
}
export function nearCrate() {
  return bake.get("crate", 360, 170, (g, w, h) =>
    defocus(g, w, h, 5, (c) => {
      c.fillStyle = "#1a2f2a";
      c.fillRect(0, 74, 360, 100);
      c.fillStyle = "#33483a";
      c.fillRect(0, 74, 360, 12);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = ["#a8482c", "#c98a2f", "#4f7a48"][i % 3];
        c.beginPath();
        c.arc(30 + i * 44, 66 - (i % 2) * 12, 27, 0, 7);
        c.fill();
        // Leaves and stalks, so they read as produce even out of focus.
        c.fillStyle = "#3f6f3c";
        for (let k = 0; k < 5; k++) {
          c.beginPath();
          c.ellipse(30 + i * 44 + Math.cos(k * 1.26) * 9, 44 - (i % 2) * 12 + Math.sin(k * 1.26) * 4, 9, 4, k * 1.26, 0, 7);
          c.fill();
        }
        c.fillStyle = "rgba(255,226,170,.3)";
        c.beginPath();
        c.arc(18 + i * 44, 58 - (i % 2) * 12, 8, 0, 7);
        c.fill();
      }
      c.fillStyle = "#14271f";
      c.fillRect(0, 96, 360, 12);
    }),
  );
}
