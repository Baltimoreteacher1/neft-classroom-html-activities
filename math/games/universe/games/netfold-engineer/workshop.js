// NetFold Engineer — the Kinetic Workshop, painted once. Everything here is
// still: the evening outside, the brick wall and its windows, the slate board
// the work turns in front of, the bench, the floor and the dark tools nearest
// to us. render.js moves the light, the work and the people over it.

import { defocus, haze, pool, shaft, skyline } from "../../runtime/light.js";
import { Baker, darken, dice, lighten, paint, rivet, rr } from "../../runtime/materials.js";
import { PAL } from "../../runtime/palette.js";
import { sheet } from "../../runtime/surface.js";

const bake = new Baker();
/** The board, measured from the bench's x. */
export const BOARD = { dx: 80, y: 76, w: 460, h: 360 };
export const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';

/** What the windows look out on: a harbour town at the end of the day. */
export const evening = () =>
  bake.get("evening", 1500, 440, (g, w, h) => {
    const s = g.createLinearGradient(0, 40, 0, h);
    s.addColorStop(0, "#123a49");
    s.addColorStop(0.4, "#2b7474");
    s.addColorStop(0.64, "#c9b27c");
    s.addColorStop(0.8, "#ee9d5c");
    s.addColorStop(1, "#a4513a");
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    const r = dice(77);
    for (let i = 0; i < 22; i++) {
      const y = 70 + r() * 150;
      const x = r() * w;
      const len = 40 + r() * 90;
      g.fillStyle = `rgba(255,${200 + Math.round(r() * 30)},150,${0.18 + r() * 0.2})`;
      g.beginPath();
      g.ellipse(x, y, len, 2 + r() * 5, 0, 0, 7);
      g.fill();
    }
    const town = (y, hh, o) => {
      const c = sheet(1, 1);
      c.width = w;
      c.height = hh;
      const q = c.getContext("2d");
      skyline(q, w, hh, o);
      if (o.mist) haze(q, w, hh, o.mist, 0.1, 0.7);
      g.drawImage(c, 0, y, w, hh);
    };
    town(150, 190, { tone: "#5f857a", seed: 21, width: 46, min: 0.3, max: 0.7, mist: "#e8ab70" });
    town(190, 200, { tone: "#24535a", seed: 8, width: 70, min: 0.35, max: 0.7, lights: "#ffd98a" });
    g.fillStyle = "#163a42";
    g.fillRect(0, 374, w, h - 374);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,196,120,${0.1 + r() * 0.3})`;
      g.fillRect(r() * w, 380 + r() * 55, 8 + r() * 30, 1.4);
    }
  });

const WINDOWS = [
  [34, 96, 196, 232],
  [868, 96, 70, 232],
];

/** One bay of the wall, its windows left clear to the sky. */
export const wall = () =>
  bake.get("wall", 1000, 520, (g, w, h) => {
    g.fillStyle = "#4c3f34";
    g.fillRect(0, 0, w, h);
    const r = dice(5);
    const tones = ["#8d5540", "#9a6248", "#7d4a3a", "#a06c50", "#86503f", "#6f5146"];
    for (let row = 0; row * 17 < 400; row++)
      for (let x = -(row % 2) * 19; x < w; x += 38) {
        const tone = tones[Math.floor(r() * tones.length)];
        g.fillStyle = tone;
        g.fillRect(x + 1.5, row * 17 + 1.5, 35, 14);
        g.fillStyle = "rgba(255,226,180,.16)";
        g.fillRect(x + 1.5, row * 17 + 1.5, 35, 1.6);
        g.fillStyle = "rgba(20,8,4,.3)";
        g.fillRect(x + 1.5, row * 17 + 13.5, 35, 2);
        if (r() < 0.2) {
          g.fillStyle = "rgba(20,30,30,.2)";
          g.beginPath();
          g.ellipse(x + 6 + r() * 26, row * 17 + 8, 2 + r() * 7, 1 + r() * 4, r() * 3, 0, 7);
          g.fill();
        }
      }
    // A cool shadow up in the rafters, warmth around the work.
    const dusk = g.createLinearGradient(0, 0, 0, 400);
    dusk.addColorStop(0, "rgba(6,30,38,.72)");
    dusk.addColorStop(0.45, "rgba(6,30,38,.3)");
    dusk.addColorStop(1, "rgba(6,30,38,.42)");
    g.fillStyle = dusk;
    g.fillRect(0, 0, w, 400);
    // Wainscot: painted boards.
    for (let x = 0; x < w; x += 42)
      paint(g, "wood", (c) => rr(c, x, 392, 41, 128, 2), x, 392, 41, 128, {
        tone: "#2f6660",
        seed: x + 3,
        rim: 0.45,
      });
    paint(g, "wood", (c) => rr(c, -4, 384, w + 8, 15, 4), -4, 384, w + 8, 15, { tone: "#a8743f", drop: 4 });
    // Timber: a beam across the top and posts at each end of the bay.
    paint(g, "wood", (c) => rr(c, -4, 30, w + 8, 30, 3), -4, 30, w + 8, 30, { tone: "#6b472c", drop: 7 });
    for (const x of [-12, w - 14])
      paint(g, "wood", (c) => rr(c, x, 56, 26, 340, 3), x, 56, 26, 340, { tone: "#6b472c", drop: 5 });
    for (let x = 90; x < w; x += 164) {
      paint(g, "metal", (c) => rr(c, x, 34, 14, 22, 2), x, 34, 14, 22, { tone: "#48636a" });
      rivet(g, x + 7, 40);
      rivet(g, x + 7, 50);
    }
    // A rail of tools between the window and the board.
    paint(g, "wood", (c) => rr(c, 246, 150, 122, 12, 3), 246, 150, 122, 12, { tone: "#a8743f", drop: 3 });
    const hang = (x, fn) => {
      g.save();
      g.translate(x, 160);
      g.shadowColor = "rgba(2,13,18,.55)";
      g.shadowBlur = 5;
      g.shadowOffsetX = 4;
      g.shadowOffsetY = 6;
      fn();
      g.restore();
    };
    hang(266, () => {
      paint(g, "wood", (c) => rr(c, -4, 0, 8, 56, 3), -4, 0, 8, 56, { tone: "#b8834a" });
      paint(g, "metal", (c) => rr(c, -15, 50, 30, 16, 4), -15, 50, 30, 16, {});
    });
    hang(302, () => {
      paint(
        g,
        "metal",
        (c) => {
          c.beginPath();
          c.moveTo(-6, 20);
          c.lineTo(10, 20);
          c.lineTo(18, 96);
          for (let y = 96; y > 30; y -= 7) c.lineTo(-4 - (y % 14 ? 0 : 3), y);
          c.closePath();
        },
        -8,
        20,
        26,
        78,
        { tone: "#b4c4c4" },
      );
      paint(g, "wood", (c) => rr(c, -11, 0, 24, 26, 8), -11, 0, 24, 26, { tone: "#9c5a34" });
    });
    hang(342, () => {
      paint(g, "brass", (c) => rr(c, -5, 0, 10, 78, 3), -5, 0, 10, 78, {});
      paint(g, "brass", (c) => rr(c, -5, 70, 34, 10, 3), -5, 70, 34, 10, {});
      g.fillStyle = "rgba(40,20,4,.7)";
      for (let y = 8; y < 66; y += 7) g.fillRect(-4, y, y % 14 ? 5 : 3, 1);
    });
    // Rolls of paper standing under the window.
    for (const [x, tone, hh] of [
      [40, "#c65c3c", 96],
      [66, "#c99a5f", 112],
      [94, "#1f8f8c", 88],
    ]) {
      paint(g, "cloth", (c) => rr(c, x, 500 - hh, 24, hh, 10), x, 500 - hh, 24, hh, { tone, fold: 24, drop: 4 });
      g.fillStyle = darken(tone, 0.45);
      g.beginPath();
      g.ellipse(x + 12, 500 - hh + 3, 12, 4.5, 0, 0, 7);
      g.fill();
      g.strokeStyle = lighten(tone, 0.3);
      g.beginPath();
      g.ellipse(x + 12, 500 - hh + 3, 5, 2, 0, 0, 7);
      g.stroke();
    }
    paint(g, "wood", (c) => rr(c, 30, 470, 100, 50, 4), 30, 470, 100, 50, { tone: "#8a5a34", plank: 13, drop: 4 });
    // A parcel shelf beside the gate.
    paint(g, "wood", (c) => rr(c, 846, 352, 112, 12, 3), 846, 352, 112, 12, { tone: "#a8743f", drop: 5 });
    paint(g, "metal", (c) => rr(c, 858, 364, 8, 18, 2), 858, 364, 8, 18, { tone: "#48636a" });
    paint(g, "metal", (c) => rr(c, 938, 364, 8, 18, 2), 938, 364, 8, 18, { tone: "#48636a" });
    // Windows: cut the holes, then frame them.
    for (const [x, y, ww, hh] of WINDOWS) {
      g.clearRect(x, y, ww, hh);
      for (const [fx, fy, fw, fh] of [
        [x - 10, y - 10, ww + 20, 12],
        [x - 14, y + hh - 2, ww + 28, 16],
        [x - 10, y - 2, 11, hh + 2],
        [x + ww - 1, y - 2, 11, hh + 2],
        [x + ww / 2 - 3, y, 6, hh],
        [x, y + hh * 0.42, ww, 5],
      ])
        paint(g, "wood", (c) => rr(c, fx, fy, fw, fh, 2), fx, fy, fw, fh, { tone: "#8a5a34", drop: 2 });
    }
    // Light from the windows falls in a slant across the brick.
    g.globalCompositeOperation = "source-atop";
    pool(g, 130, 260, 230, "rgba(255,176,100,.22)", 0.8, 0.8);
    g.globalCompositeOperation = "source-over";
  });

export const floor = () =>
  bake.get("floor", 1000, 110, (g, w) => {
    for (let row = 0, y = 0; y < 110; row++) {
      const hh = 14 + row * 7;
      for (let x = -((row * 137) % 260); x < w; x += 260)
        paint(g, "wood", (c) => rr(c, x, y, 259, hh, 1), x, y, 259, hh, {
          tone: row % 2 ? "#8c6238" : "#7d5531",
          seed: x + row * 31 + 900,
          rim: 0.35,
        });
      y += hh;
    }
    const r = dice(19);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(240,204,140,${0.12 + r() * 0.4})`;
      const x = 380 + (r() - 0.5) * 700 * r() + 160 * r();
      g.fillRect(x, 3 + r() * r() * 60, 1 + r() * 3, 1 + r());
    }
    // Curls of shaving.
    g.strokeStyle = "rgba(238,200,132,.75)";
    g.lineWidth = 2.2;
    for (let i = 0; i < 14; i++) {
      const x = 340 + r() * 560;
      const y = 8 + r() * 50;
      g.beginPath();
      g.arc(x, y, 3 + r() * 4, r() * 6, r() * 6 + 3.6);
      g.stroke();
    }
    const d = g.createLinearGradient(0, 0, 0, 110);
    d.addColorStop(0, "rgba(2,16,22,.55)");
    d.addColorStop(0.12, "rgba(2,16,22,0)");
    d.addColorStop(1, "rgba(2,16,22,.5)");
    g.fillStyle = d;
    g.fillRect(0, 0, w, 110);
  });

/** The slate the work turns in front of, with its lamp light already on it. */
export const board = () =>
  bake.get("board", BOARD.w + 40, BOARD.h + 40, (g) => {
    const { w, h } = BOARD;
    g.translate(20, 20);
    paint(g, "wood", (c) => rr(c, -14, -14, w + 28, h + 28, 14), -14, -14, w + 28, h + 28, {
      tone: "#9a673a",
      plank: 22,
      drop: 9,
    });
    paint(g, "stone", (c) => rr(c, 0, 0, w, h, 6), 0, 0, w, h, { tone: "#17424c", rim: -0.01, seed: 3 });
    g.save();
    rr(g, 0, 0, w, h, 6);
    g.clip();
    g.strokeStyle = "rgba(164,219,214,.09)";
    g.lineWidth = 1;
    for (let x = 20; x < w; x += 24) g.strokeRect(x, -2, 0.1, h + 4);
    for (let y = 18; y < h; y += 24) g.strokeRect(-2, y, w + 4, 0.1);
    pool(g, w / 2, h * 0.5, w * 0.55, "rgba(255,214,150,.2)", 1, 0.8);
    const edge = g.createLinearGradient(0, 0, 0, 40);
    edge.addColorStop(0, "rgba(2,13,18,.55)");
    edge.addColorStop(1, "rgba(2,13,18,0)");
    g.fillStyle = edge;
    g.fillRect(0, 0, w, 40);
    g.restore();
    for (const [x, y, sx, sy] of [
      [-12, -12, 1, 1],
      [w + 12, -12, -1, 1],
      [-12, h + 12, 1, -1],
      [w + 12, h + 12, -1, -1],
    ]) {
      paint(
        g,
        "brass",
        (c) => {
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + 38 * sx, y);
          c.lineTo(x + 38 * sx, y + 10 * sy);
          c.lineTo(x + 10 * sx, y + 10 * sy);
          c.lineTo(x + 10 * sx, y + 38 * sy);
          c.lineTo(x, y + 38 * sy);
          c.closePath();
        },
        Math.min(x, x + 38 * sx),
        Math.min(y, y + 38 * sy),
        38,
        38,
        {},
      );
      rivet(g, x + 6 * sx, y + 6 * sy, 2.6, "#f2c86a");
      rivet(g, x + 30 * sx, y + 5 * sy, 2, "#f2c86a");
    }
  });

/** The heavy bench under the board: top, apron, drawers and a vice. */
export const bench = () =>
  bake.get("bench", 540, 110, (g) => {
    for (const x of [26, 488])
      paint(g, "wood", (c) => rr(c, x, 30, 30, 76, 3), x, 30, 30, 76, { tone: "#6b472c", drop: 4 });
    paint(g, "wood", (c) => rr(c, 16, 30, 508, 30, 3), 16, 30, 508, 30, { tone: "#7d5231", drop: 4 });
    for (const x of [74, 196, 318]) {
      paint(g, "wood", (c) => rr(c, x, 34, 110, 22, 3), x, 34, 110, 22, { tone: "#96663b" });
      paint(g, "brass", (c) => rr(c, x + 40, 42, 30, 6, 3), x + 40, 42, 30, 6, {});
    }
    paint(g, "wood", (c) => rr(c, 2, 10, 536, 24, 5), 2, 10, 536, 24, { tone: "#c08c52", plank: 12, drop: 6 });
    // Vice.
    paint(g, "metal", (c) => rr(c, 446, 0, 16, 30, 4), 446, 0, 16, 30, { tone: "#3f6f74" });
    paint(g, "metal", (c) => rr(c, 472, 0, 16, 30, 4), 472, 0, 16, 30, { tone: "#3f6f74" });
    paint(g, "metal", (c) => rr(c, 484, 14, 40, 7, 3), 484, 14, 40, 7, { round: "y" });
    rivet(g, 522, 17, 5);
    // A turntable of brass set into the top.
    g.fillStyle = "rgba(2,13,18,.45)";
    g.beginPath();
    g.ellipse(232, 18, 132, 10, 0, 0, 7);
    g.fill();
    paint(
      g,
      "brass",
      (c) => {
        c.beginPath();
        c.ellipse(230, 12, 128, 10, 0, 0, 7);
      },
      102,
      2,
      256,
      20,
      {},
    );
  });

/** Wren's station: a lectern with the lever that starts the work. */
export const lectern = () =>
  bake.get("lectern", 70, 80, (g) => {
    paint(g, "metal", (c) => rr(c, 28, 30, 14, 44, 3), 28, 30, 14, 44, { tone: "#41656b", round: "x" });
    paint(g, "metal", (c) => rr(c, 14, 70, 42, 9, 4), 14, 70, 42, 9, { tone: "#41656b", drop: 2 });
    paint(
      g,
      "brass",
      (c) => {
        c.beginPath();
        c.moveTo(8, 26);
        c.lineTo(62, 14);
        c.lineTo(64, 28);
        c.lineTo(10, 40);
        c.closePath();
      },
      8,
      14,
      56,
      26,
      { drop: 3 },
    );
    paint(
      g,
      "enamel",
      (c) => {
        c.beginPath();
        c.moveTo(15, 27);
        c.lineTo(55, 18);
        c.lineTo(56, 26);
        c.lineTo(16, 35);
        c.closePath();
      },
      15,
      18,
      41,
      17,
      { tone: "#123a49", wear: 0 },
    );
  });

export const lamp = () =>
  bake.get("lamp", 90, 70, (g) => {
    paint(g, "metal", (c) => rr(c, 43, 0, 4, 26, 1), 43, 0, 4, 26, { tone: "#33525a" });
    paint(
      g,
      "enamel",
      (c) => {
        c.beginPath();
        c.moveTo(34, 24);
        c.lineTo(56, 24);
        c.quadraticCurveTo(82, 34, 84, 56);
        c.lineTo(6, 56);
        c.quadraticCurveTo(8, 34, 34, 24);
        c.closePath();
      },
      6,
      24,
      78,
      32,
      { tone: "#1f7f7c", drop: 3 },
    );
    paint(g, "brass", (c) => rr(c, 4, 52, 82, 7, 3), 4, 52, 82, 7, {});
    g.fillStyle = "#fff2c4";
    g.beginPath();
    g.ellipse(45, 60, 20, 6, 0, 0, Math.PI);
    g.fill();
  });

export const lampLight = () =>
  bake.get("lampLight", 460, 420, (g) => {
    shaft(g, 230, 0, 230, 420, "#ffd596", 0.55);
  });

/** A finished order, strapped and stamped: it goes on the shelf by the gate. */
export const parcel = (kind) =>
  bake.get(`parcel-${kind}`, 80, 80, (g) => {
    const tent = kind === "tent";
    if (tent) {
      paint(
        g,
        "cloth",
        (c) => {
          c.beginPath();
          c.moveTo(8, 72);
          c.lineTo(40, 12);
          c.lineTo(72, 72);
          c.closePath();
        },
        8,
        12,
        64,
        60,
        { tone: "#c65c3c", drop: 3 },
      );
      paint(g, "cloth", (c) => rr(c, 34, 46, 14, 26, 4), 34, 46, 14, 26, { tone: "#17424c" });
    } else {
      const tone = kind === "wrap" ? "#c65c3c" : kind === "fill" ? "#a8743f" : "#c99a5f";
      paint(g, "wood", (c) => rr(c, 8, 20, 56, 52, 3), 8, 20, 56, 52, { tone, drop: 3, plank: 13 });
      paint(
        g,
        "wood",
        (c) => {
          c.beginPath();
          c.moveTo(8, 20);
          c.lineTo(20, 8);
          c.lineTo(76, 8);
          c.lineTo(64, 20);
          c.closePath();
        },
        8,
        8,
        68,
        12,
        { tone: lighten(tone, 0.2) },
      );
      paint(
        g,
        "wood",
        (c) => {
          c.beginPath();
          c.moveTo(64, 20);
          c.lineTo(76, 8);
          c.lineTo(76, 60);
          c.lineTo(64, 72);
          c.closePath();
        },
        64,
        8,
        12,
        64,
        { tone: darken(tone, 0.3) },
      );
      paint(g, "cloth", (c) => rr(c, 31, 20, 9, 52, 1), 31, 20, 9, 52, { tone: "#1f8f8c" });
    }
    g.fillStyle = "#f6e3b8";
    g.beginPath();
    g.arc(52, 58, 11, 0, 7);
    g.fill();
    g.strokeStyle = "#2f7d5c";
    g.lineWidth = 3.4;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(46, 58);
    g.lineTo(50, 63);
    g.lineTo(58, 52);
    g.stroke();
  });

/** The sliding door between bays. */
export const door = () =>
  bake.get("door", 44, 404, (g) => {
    paint(g, "wood", (c) => rr(c, 8, 2, 28, 398, 3), 8, 2, 28, 398, { tone: "#8a5a34", drop: 6 });
    g.fillStyle = "rgba(20,8,2,.5)";
    g.fillRect(21, 4, 2, 394);
    for (const y of [36, 190, 344]) {
      paint(g, "metal", (c) => rr(c, 5, y, 34, 17, 2), 5, y, 34, 17, { tone: "#48636a" });
      rivet(g, 11, y + 8);
      rivet(g, 33, y + 8);
    }
    paint(g, "brass", (c) => rr(c, 13, 216, 8, 34, 4), 13, 216, 8, 34, { drop: 2 });
  });

/** The loading door at the far end, open to the evening. */
export const loadingDoor = () =>
  bake.get("loadingDoor", 170, 220, (g) => {
    const s = g.createLinearGradient(0, 30, 0, 210);
    s.addColorStop(0, "#2b7474");
    s.addColorStop(0.55, "#f0bd72");
    s.addColorStop(1, "#c96b44");
    g.fillStyle = s;
    g.fillRect(22, 30, 126, 182);
    paint(g, "enamel", (c) => rr(c, 34, 128, 100, 56, 10), 34, 128, 100, 56, { tone: "#1f8f8c", drop: 4 });
    paint(g, "enamel", (c) => rr(c, 106, 108, 38, 74, 10), 106, 108, 38, 74, { tone: "#d9a441" });
    g.fillStyle = "#bfe6e0";
    rr(g, 112, 116, 27, 22, 5);
    g.fill();
    for (const x of [56, 124]) {
      g.fillStyle = "#101c20";
      g.beginPath();
      g.arc(x, 188, 14, 0, 7);
      g.fill();
      rivet(g, x, 188, 5);
    }
    for (const [x, y, w, h] of [
      [8, 16, 154, 18],
      [8, 30, 16, 190],
      [146, 30, 16, 190],
    ])
      paint(g, "wood", (c) => rr(c, x, y, w, h, 3), x, y, w, h, { tone: "#6b472c", drop: 5 });
    for (let x = 26; x < 148; x += 20) {
      g.fillStyle = x % 40 < 20 ? "#f2b84b" : "#17324d";
      g.beginPath();
      g.moveTo(x, 34);
      g.lineTo(x + 16, 34);
      g.lineTo(x + 8, 46);
      g.fill();
    }
  });

/** The things nearest to us, out of focus and dark. */
export const foreground = () =>
  bake.get("foreground", 440, 150, (g, w, h) =>
    defocus(g, w, h, 4, (c) => {
      c.fillStyle = "#0a2229";
      rr(c, 10, 96, 130, 60, 8);
      c.fill();
      c.fillStyle = "#143a41";
      c.fillRect(10, 96, 130, 7);
      c.strokeStyle = "#0a2229";
      c.lineWidth = 16;
      c.beginPath();
      c.arc(196, 140, 34, Math.PI, 0);
      c.stroke();
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(240, 150);
      c.lineTo(262, 66);
      c.stroke();
      c.fillStyle = "#0a2229";
      rr(c, 236, 52, 66, 24, 6);
      c.fill();
      c.beginPath();
      c.ellipse(380, 144, 52, 30, 0, 0, 7);
      c.fill();
    }),
  );

/** The order slip pinned to the board: its words are baked with it. */
export function ticket(key, lines, width) {
  return bake.get(`ticket-${key}`, width + 24, 24 + lines.length * 29, (g) => {
    const h = 12 + lines.length * 29;
    paint(g, "plaster", (c) => rr(c, 10, 6, width, h, 5), 10, 6, width, h, {
      tone: "#efe3c2",
      drop: 4,
      rim: 0.5,
      seed: 8,
    });
    g.fillStyle = PAL.navy;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 0; i < lines.length; i++) {
      g.font = `700 ${i ? 22 : 24}px ${FONT}`;
      g.fillText(lines[i], 10 + width / 2, 6 + 21 + i * 29, width - 40);
    }
    rivet(g, 20, 14, 3.4, "#d9734e");
    rivet(g, width, 14, 3.4, "#d9734e");
  });
}
