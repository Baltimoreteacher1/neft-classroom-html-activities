// Fathom — the picture. Reads the world, never writes it. The sea is drawn to one scale:
// a bell that went twice as far is twice as deep, and nothing on deck says how far is far.

import { Person } from "../../runtime/cast.js";
import { Baker, contact, paint, rr } from "../../runtime/materials.js";
import { drawTeo, face } from "./diver.js";
import { parse, val } from "./math.js";
import { LEDGE } from "./rules.js";
import { paintCaustics, paintClouds, paintCoral, paintJelly, paintReflection, paintSea, paintSky } from "./scenery.js";

const TAU = Math.PI * 2;
const DROP = LEDGE + 10;
const REST = -58;
export const bellY = (go) => REST + (go / LEDGE) * DROP;

const rnd = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function oval(g, x, y, rx, ry, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
}
function line(g, pts, w, tone) {
  g.strokeStyle = tone;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
}
const box = (g, kind, x, y, w, h, tone, r = 4, drop = 0) => paint(g, kind, (c) => rr(c, x, y, w, h, r), x, y, w, h, { tone, drop });
/** A rope or cable with a twist in it. */
function rope(g, pts, w = 4) {
  g.lineCap = "round";
  line(g, pts, w + 2, "#10282f");
  line(g, pts, w, "#c9a46a");
  g.setLineDash([3, 6]);
  line(g, pts, w - 1, "#8a6a3e");
  g.setLineDash([]);
}
/** Tags are kept and drawn last, over every rope: a number is never crossed out. */
const tags = [];
function label(g, text, x, y, size = 15) {
  tags.push({ m: g.getTransform(), text, x, y, size });
}
function drawTag(g, { text, x, y, size }, tone = "#f4ecd8", ink = "#17324d") {
  g.font = `700 ${size}px system-ui, sans-serif`;
  const w = g.measureText(text).width + 14;
  g.fillStyle = ink;
  rr(g, x - w / 2 - 2, y - size * 0.82 - 2, w + 4, size * 1.64 + 4, 7);
  g.fill();
  g.fillStyle = tone;
  rr(g, x - w / 2, y - size * 0.82, w, size * 1.64, 5);
  g.fill();
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y + 1);
  return w + 4;
}

// How far down the far picture goes, in world units; past it the water is simply black.
const SEA = 1800;

export class Stage {
  constructor() {
    this.bake = new Baker();
    // Sprites as wide as the window, thrown away when it changes size.
    this.backs = new Baker();
    this.width = 0;
    this.ama = new Person({ skin: "#6d4128", coat: "#2f7f7c", hair: "bun", hairTone: "#1c0f0a", build: 1, seed: 2, habit: "sway" });
    this.bruno = new Person({ skin: "#c48a5e", coat: "#8a7a3a", hair: "cap", hairTone: "#a84f31", build: 1.12, seed: 5, habit: "tap" });
    this.pose = { x: 0, y: 0, t: 0, scale: 1.05, mood: "wait", look: { x: 0, y: 0 } };
    this.cam = { x: -130, y: -300, s: 1 };
    this.spin = 0;
    this.since = 0;
    this.slack = new Float64Array(120);
    this.tagged = [];
    this.phase = "";
    this.sway = 0;
    this.ready = false;
  }
  reset() {
    this.ready = false;
  }

  // ---------- the shot ----------
  aim(w, view, t, dt, calm) {
    const { vw, vh } = view;
    const down = w.phase !== "deck";
    const go = down ? Math.min(w.go, w.bell) : 0;
    const floating = down && w.result?.fail === "air" && w.result.air > 1;
    let s = Math.max(0.42, Math.min(1.45, Math.min(vw / 520, vh / 400)));
    const by = bellY(go);
    const k = Math.min(1, Math.max(0, go / 220));
    // On deck the game says where the ship stands; going down the shot follows the bell.
    if (!down && view.open && view.deck) {
      const d = view.deck;
      return this.ease({ x: -172 - (d.cx - vw / 2) / d.s, y: 30 - d.wl / d.s, s: d.s }, dt, calm);
    }
    if (!down) s = Math.min(s, vw / 600);
    // A miss is shown close: the frame is the thing that went wrong.
    if (w.phase === "miss") return this.ease(this.failShot(w, vw, vh), dt, calm);
    // On the ledge the shot takes in what the dive came for, to the right of the bell.
    const there = w.phase === "ledge" || w.phase === "done";
    // The raft waits out to the left of the bell, so that shot is wider.
    const rafted = there && w.d.fits.some((f) => f.kind === "raft");
    if (there) s = Math.min(s, vw / (rafted ? 660 : 520));
    const x = there ? (rafted ? 55 : 130) : -180 * (1 - k);
    if (floating) s = Math.min(s, vw / 600);
    const deckY = -(vh * 0.6) / s;
    let y = Math.max(deckY, by - (vh * 0.48) / s);
    // The lamp has its own line: when it parts from the bell, both stay in the frame.
    if (down && w.result?.lamp != null) {
      const ly = bellY(Math.min(w.go, w.lampGo));
      if (Math.abs(ly - by) > 40) {
        const top = Math.min(by, ly) - 120;
        const span = Math.abs(ly - by) + 240;
        s = Math.max(0.2, Math.min(s, vh / span));
        y = Math.max(-(vh * 0.6) / s, top - (vh / s - span) / 2);
      }
    }
    if (floating) y = deckY;
    return this.ease({ x, y, s }, dt, calm);
  }
  /** The part of the sea that shows this failure, as large as it will go. */
  failShot(w, vw, vh) {
    const r = w.result;
    const by = bellY(Math.min(w.go, w.bell));
    let box; // left, top, right, bottom
    if (r.fail === "air" && r.air > 1) box = [-190, -130, 170, 70];
    else if (r.fail === "air" || r.stuck) box = [-95, by - 80, 95, by + 75];
    else if (r.fail === "raft") box = [-265, LEDGE - 175, -45, LEDGE + 40];
    else if (r.fail === "glass") box = [120, LEDGE - 200, 330, LEDGE - 10];
    else if (r.fail === "load" || r.fail === "lift") box = [-125, by - 90 - (r.fail === "lift" ? 70 : 0), 125, by + 80];
    else if (r.ratio > 1.3) box = [-170, by - 140, 240, by + 130];
    else {
      // Short or long by a little or a lot: the bell and the ledge it missed, both.
      const ly = r.lamp != null ? bellY(Math.min(w.go, w.lampGo)) : LEDGE - 40;
      box = [-150, Math.min(by, ly, LEDGE - 60) - 80, 170, Math.max(by, ly, LEDGE - 20) + 70];
    }
    const [l, t, rt, b] = box;
    const s = Math.max(0.2, Math.min(3, vw / (rt - l), (vh - 70) / (b - t)));
    return { x: (l + rt) / 2, y: (t + b) / 2 - (vh / 2 + 30) / s, s };
  }
  ease({ x, y, s }, dt, calm) {
    const c = this.cam;
    if (!this.ready || calm || dt <= 0) {
      Object.assign(c, { x, y, s });
      this.ready = true;
    } else {
      const e = 1 - Math.exp(-dt * 6);
      c.x += (x - c.x) * e;
      c.y += (y - c.y) * e;
      c.s += (s - c.s) * e;
    }
    return c;
  }

  draw(ctx, w, t, dt, o) {
    const { W, H, vw, vh, calm, low } = o;
    if (w.phase !== this.phase) {
      this.phase = w.phase;
      this.since = t;
    }
    const age = calm ? 9 : t - this.since;
    const c = this.aim(w, o, t, dt, calm);
    const s = c.s;
    ctx.fillStyle = "#041520";
    ctx.fillRect(0, 0, W, H);
    if (this.width !== Math.ceil(W)) {
      this.width = Math.ceil(W);
      this.backs.clear();
    }
    this.sky(ctx, W, -c.y * s, t, calm, low);
    this.sea(ctx, W, H, c);
    ctx.save();
    ctx.translate(vw / 2 - c.x * s, -c.y * s);
    ctx.scale(s, s);
    const base = ctx.getTransform().inverse();
    tags.length = 0;
    const view = { x0: c.x - vw / 2 / s, x1: c.x + (W - vw / 2) / s, y0: c.y, y1: c.y + H / s };
    const calmT = calm ? 0 : t;
    if (view.y1 > 40) this.water(ctx, view, calmT, low);
    if (view.y1 > LEDGE - 330) this.ledge(ctx, w, calmT, age);
    this.lines(ctx, w, calmT, age);
    if (view.y0 < 40) this.ship(ctx, w, t, calm, o);
    this.bell(ctx, w, t, age, calm, o);
    this.dark(ctx, w, view, s);
    this.glows(ctx, w, view, calmT, low);
    this.glass(ctx, w, age);
    this.lamp(ctx, w, calmT, s);
    this.lens(ctx, w);
    if (view.y0 < 90) this.surface(ctx, view, calmT, low);
    this.tagged = tags.map((t) => {
      ctx.setTransform(t.m);
      const width = drawTag(ctx, t);
      // Where it sits in the picture's own units, for whatever must keep off it.
      const to = base.multiply(t.m);
      const at = to.transformPoint({ x: t.x, y: t.y });
      const k = Math.hypot(to.a, to.b);
      return { x: at.x, y: at.y, w: width * k, h: t.size * 1.9 * k };
    });
    ctx.restore();
  }

  // ---------- above ----------
  sky(ctx, W, line0, t, calm, low) {
    if (line0 <= 0) return;
    const wide = Math.max(Math.ceil(W), 360);
    const sky = this.backs.get("sky", wide, 420, paintSky);
    ctx.drawImage(sky.img, 0, line0 - 420, wide, 420);
    if (line0 > 420) {
      ctx.fillStyle = "#3f7f9e";
      ctx.fillRect(0, 0, W, line0 - 419);
    }
    if (!low) {
      const clouds = this.bake.get("clouds", 680, 170, paintClouds);
      const run = wide + 680;
      const x = (((calm ? 0 : t * 5) + wide * 0.5) % run) - 680;
      ctx.drawImage(clouds.img, x, line0 - 340, 680, 170);
    }
    ctx.strokeStyle = "#3d5a63";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const x = ((i * 263 + (calm ? 0 : t * (9 + i * 3))) % (W + 80)) - 40;
      const y = line0 - 300 + i * 41 + (calm ? 0 : Math.sin(t + i) * 7);
      const f = calm ? 3 : Math.sin(t * 5 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(x - 11, y - f);
      ctx.quadraticCurveTo(x - 5, y - 5, x, y);
      ctx.quadraticCurveTo(x + 5, y - 5, x + 11, y - f);
      ctx.stroke();
    }
  }
  /**
   * The water and everything far off in it: daylight shafts, drop-off walls, the sunken
   * ruins. Painted once as one opaque picture, so a frame pays for a single copy.
   */
  sea(ctx, W, H, c) {
    const top = -c.y * c.s;
    if (top >= H) return;
    const sea = this.backs.get("sea", this.width, SEA, paintSea, 0.75);
    const long = SEA * c.s;
    if (top + long > 0) ctx.drawImage(sea.img, 0, top, this.width, long);
    if (top + long < H) {
      ctx.fillStyle = "#041520";
      ctx.fillRect(0, Math.max(0, top + long - 1), W, H);
    }
  }
  /** Things that carry their own light, so the dark does not take them. */
  glows(ctx, w, view, t, low) {
    // Never on a close look at a miss, nor where chests and a raft fill the frame.
    if (low || view.y1 < 330 || w.phase === "miss" || w.d.fits.some((f) => f.kind === "raft" || f.side === "lift")) return;
    for (let i = 0; i < 10; i++) {
      // Hugging the edges of the shot, clear of the cable, the bell and the ledge's work.
      const size = 46 + rnd(i + 91) * 34;
      const edge = 14 + rnd(i + 90) * 56 + Math.sin(t * 0.3 + i) * 12;
      const x = i % 2 ? view.x1 - size - edge : view.x0 + edge;
      const y = 360 + i * 92 + Math.sin(t * 0.7 + i * 2) * 16;
      if (x > view.x1 || x + size < view.x0 || y > view.y1 || y + size * 1.2 < view.y0) continue;
      const amber = i % 3 === 0;
      const jelly = this.bake.get(amber ? "jellyA" : "jellyT", 80, 96, (g) => paintJelly(g, amber ? "255,190,120" : "118,236,214"));
      ctx.drawImage(jelly.img, x, y, size, size * 1.2);
    }
  }
  surface(ctx, view, t, low) {
    const wave = (x) => Math.sin(x * 0.035 + t * 1.8) * 4 + Math.sin(x * 0.013 - t * 0.9) * 1.6;
    const x0 = Math.floor(view.x0 / 24) * 24;
    const top = () => {
      ctx.moveTo(x0, wave(x0));
      for (let x = x0 + 24; x <= view.x1 + 24; x += 24) ctx.lineTo(x, wave(x));
    };
    if (!low && this.hull && view.x0 < 10) this.reflect(ctx, t);
    ctx.beginPath();
    top();
    ctx.lineTo(view.x1 + 40, 30);
    ctx.lineTo(x0, 30);
    ctx.fillStyle = "rgba(102,189,174,.38)";
    ctx.fill();
    if (!low) {
      const net = this.bake.get("caustics", 400, 80, paintCaustics);
      // The net slides and breathes, so the light never sits still.
      const drift = t * 11;
      ctx.globalAlpha = 0.6 + Math.sin(t * 1.3) * 0.12;
      for (let x = Math.floor((view.x0 - drift) / 400) * 400 + drift; x < view.x1; x += 400) ctx.drawImage(net.img, x, 7, 400, 78 + Math.sin(t * 0.9) * 5);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = "rgba(186,240,222,.35)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    top();
    ctx.stroke();
    ctx.strokeStyle = "rgba(250,253,240,.92)";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Glints, and foam where the hull meets the sea.
    ctx.fillStyle = "rgba(255,250,224,.75)";
    for (let x = Math.floor(view.x0 / 90) * 90; x < view.x1; x += 90) {
      const gx = x + rnd(x) * 70;
      const shine = 0.5 + Math.sin(t * 1.7 + x) * 0.5;
      ctx.fillRect(gx, wave(gx) + 7 + rnd(x + 1) * 9, 6 + shine * 14, 1.4);
    }
    if (view.x0 < -30) {
      for (let i = 0; i < 10; i++) {
        const fx = i < 5 ? -462 + i * 12 : -92 + (i - 5) * 12;
        oval(ctx, fx + Math.sin(t * 2 + i) * 3, wave(fx) + 2 + (i % 3) * 2, 7 - (i % 4), 2.2, "rgba(248,252,240,.7)");
      }
    }
  }
  reflect(ctx, t) {
    const image = this.bake.get("mirror", 470, 120, (g, w, h) => paintReflection(g, w, h, this.hull, 246));
    ctx.globalAlpha = 0.3;
    const rows = image.img.height / 4;
    for (let i = 0; i < 4; i++) ctx.drawImage(image.img, 0, i * rows, image.img.width, rows, -462 + Math.sin(t * 1.6 + i * 1.3) * (2 + i * 1.6), 33 + i * 21, 470, 21);
    ctx.globalAlpha = 1;
  }

  // ---------- below ----------
  water(ctx, view, t, low) {
    // Snow, drifting.
    if (!low) {
      ctx.fillStyle = "rgba(214,240,226,.4)";
      const first = Math.floor(view.y0 / 60);
      for (let i = first; i < view.y1 / 60; i++)
        for (let j = 0; j < 7; j++) {
          const n = i * 7 + j;
          const x = view.x0 + rnd(n) * (view.x1 - view.x0) + Math.sin(t * 0.6 + n) * 8;
          const y = i * 60 + rnd(n + 1) * 60 + ((t * 6) % 60);
          if (y > 8) ctx.fillRect(x, y, 2.2, 2.2);
        }
    }
    // Kelp where the garden was, rocks to lean past, and whoever lives here.
    for (let i = 0; i < 9; i++) {
      const x = (i % 2 ? 1 : -1) * (210 + rnd(i) * 200);
      const base = 300 + rnd(i + 2) * 620;
      const tall = 120 + rnd(i + 4) * 170;
      if (base < view.y0 - 20 || base - tall > view.y1) continue;
      ctx.strokeStyle = i % 3 ? "#2f6b4c" : "#4c7c46";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, base);
      for (let k = 1; k <= 6; k++) {
        const y = base - (tall * k) / 6;
        const bend = Math.sin(t * 0.9 + i + k * 0.7) * (4 + k * 2.4);
        ctx.quadraticCurveTo(x + bend + (k % 2 ? 16 : -16), y + tall / 12, x + bend, y);
      }
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(170,214,130,.55)";
      ctx.stroke();
      ctx.strokeStyle = i % 3 ? "#2f6b4c" : "#4c7c46";
      for (let k = 1; k <= 6; k++) {
        const bend = Math.sin(t * 0.9 + i + k * 0.7) * (4 + k * 2.4);
        oval(ctx, x + bend + (k % 2 ? 12 : -12), base - (tall * k) / 6 + 3, 15, 5, ctx.strokeStyle);
      }
      this.rock(ctx, x, base + 6, 60 + rnd(i + 8) * 40, i);
    }
    for (let i = 0; i < 12; i++) {
      const y = 140 + i * 130 + rnd(i) * 80;
      if (y < view.y0 - 30 || y > view.y1 + 30) continue;
      const dir = i % 2 ? 1 : -1;
      const span = view.x1 - view.x0 + 200;
      const x = view.x0 - 100 + ((((rnd(i + 3) * span + dir * t * (14 + rnd(i) * 22)) % span) + span) % span);
      const tone = i % 3 ? "#9cc6b0" : "#e0a55c";
      for (let f = 0; f < 1 + (i % 4); f++) {
        const fx = x - dir * f * 34;
        const fy = y + Math.sin(t * 2 + f + i) * 5 + (f % 2) * 16;
        oval(ctx, fx, fy, 13, 6, tone);
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.moveTo(fx - dir * 11, fy);
        ctx.lineTo(fx - dir * 21, fy - 7);
        ctx.lineTo(fx - dir * 21, fy + 7);
        ctx.fill();
        oval(ctx, fx + dir * 7, fy - 1, 1.8, 1.8, "#10282f");
      }
    }
  }
  rock(ctx, x, y, r, i) {
    const s = this.bake.get(`rock${i % 3}`, 160, 90, (g) => {
      paint(g, "stone", (c) => {
        c.beginPath();
        c.moveTo(6, 86);
        c.quadraticCurveTo(10, 30 + (i % 3) * 8, 54, 34);
        c.quadraticCurveTo(80, 2, 112, 30);
        c.quadraticCurveTo(152, 36, 154, 86);
        c.closePath();
      }, 6, 6, 148, 80, { tone: "#2e5a5e" });
    });
    ctx.drawImage(s.img, x - r, y - r * 0.6, r * 2, r * 1.1);
  }

  /** The drowned observatory: one ledge, and on it what this dive came for. */
  ledge(ctx, w, t, age) {
    const scene = w.d.scene;
    const lit = w.phase === "ledge" || w.phase === "done";
    const shelf = this.bake.get("shelf", 760, 190, (g) => {
      paint(g, "stone", (c) => {
        c.beginPath();
        c.moveTo(4, 34);
        c.lineTo(690, 30);
        c.quadraticCurveTo(752, 60, 720, 110);
        c.quadraticCurveTo(640, 188, 500, 164);
        c.quadraticCurveTo(330, 196, 190, 150);
        c.quadraticCurveTo(40, 160, 4, 100);
        c.closePath();
      }, 0, 28, 750, 160, { tone: "#426a68" });
      // The underside turns away from the light.
      g.globalCompositeOperation = "source-atop";
      const under = g.createLinearGradient(0, 40, 0, 184);
      under.addColorStop(0, "rgba(150,230,205,.14)");
      under.addColorStop(0.35, "rgba(3,22,30,0)");
      under.addColorStop(1, "rgba(3,22,30,.72)");
      g.fillStyle = under;
      g.fillRect(0, 0, 760, 190);
      g.globalCompositeOperation = "source-over";
      for (let i = 0; i < 9; i++) box(g, "stone", 20 + i * 75, 24 + (i % 2) * 2, 72, 17, i % 2 ? "#6d8f86" : "#62847d", 3);
      g.fillStyle = "rgba(3,22,30,.4)";
      g.fillRect(12, 43, 672, 7);
    });
    // A pinnacle of rock holds the ledge up from the deep.
    ctx.fillStyle = "rgba(10,44,52,.72)";
    ctx.beginPath();
    ctx.moveTo(-170, LEDGE + 80);
    ctx.bezierCurveTo(-90, LEDGE + 130, -100, LEDGE + 200, -62, LEDGE + 420);
    ctx.lineTo(150, LEDGE + 420);
    ctx.bezierCurveTo(120, LEDGE + 230, 210, LEDGE + 140, 230, LEDGE + 80);
    ctx.fill();
    ctx.drawImage(shelf.img, -330, LEDGE - 30, 760, 190);
    const reef = this.bake.get("coral", 110, 64, paintCoral);
    // on the far lip of the ledge, past everything the dive came for
    ctx.drawImage(reef.img, 372, LEDGE - 78, 100, 58);
    ctx.drawImage(reef.img, -318, LEDGE + 74, 78, 45);
    const stairs = this.bake.get("stairs", 180, 150, (g) => {
      for (let i = 0; i < 5; i++) box(g, "stone", 4 + i * 20, 118 - i * 24, 150 - i * 20, 27, "#587d78", 3);
    });
    ctx.drawImage(stairs.img, -400, LEDGE - 110, 180, 150);
    const set = this.bake.get(`set-${scene}`, 300, 260, (g) => feature(g, scene));
    if (lit) {
      const halo = this.halo("255,209,120");
      ctx.globalAlpha = Math.min(1, age * 1.5);
      ctx.drawImage(halo.img, -10, LEDGE - 330, 420, 380);
      ctx.globalAlpha = 1;
    }
    contact(ctx, 220, LEDGE - 6, 130, 0.6);
    ctx.drawImage(set.img, 70, LEDGE - 252, 300, 260);
    if (lit) {
      // The lit windows spill warm light on the paving.
      const spill = this.halo("255,196,110");
      ctx.drawImage(spill.img, 20, LEDGE - 62, 400, 96);
    }
    if (lit) windows(ctx, scene, 70, LEDGE - 252, Math.min(1, age));
    // Lamps carried down stand where Teo puts them.
    if (w.result) {
      for (let i = 0; i < w.carried; i++) {
        const x = -110 - i * 62;
        const halo = this.halo("255,214,130");
        if (w.phase !== "down") ctx.drawImage(halo.img, x - 70, LEDGE - 105, 140, 140);
        box(ctx, "brass", x - 8, LEDGE - 30, 16, 26, "#c98a1f", 4);
        oval(ctx, x, LEDGE - 20, 5, 7, "#fff0b8");
      }
    }
    this.creatures(ctx, w, t, lit);
    this.payload(ctx, w, age);
  }
  creatures(ctx, w, t, lit) {
    // The octopus, unimpressed. It moves in for good once a ledge is lit.
    const x = lit ? 355 : -215;
    const y = LEDGE - 24;
    contact(ctx, x, y + 21, 42, 0.55);
    ctx.strokeStyle = "#c9704c";
    ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + (i - 2) * 7, y);
      ctx.quadraticCurveTo(x + (i - 2) * 16, y + 20 + Math.sin(t * 2 + i) * 4, x + (i - 2) * 24 + Math.sin(t * 1.4 + i) * 7, y + 19);
      ctx.stroke();
    }
    oval(ctx, x, y - 14, 22, 24, "#d9825a");
    for (const d of [-7, 7]) {
      oval(ctx, x + d, y - 12, 5.5, 5.5, "#fff3dc");
      oval(ctx, x + d, y - 11, 2.6, 2.6, "#1d100b");
    }
    line(ctx, [x - 13, y - 19, x + 13, y - 19], 3, "#a84f31");
  }
  /** Chests and the raft that carries them. */
  payload(ctx, w, age) {
    const raft = w.d.fits.find((f) => f.kind === "raft");
    const lift = w.d.fits.find((f) => f.side === "lift");
    if (!raft && !lift) return;
    const ok = w.phase === "ledge" || w.phase === "done";
    const rise = ok ? Math.min(90, age * 60) : 0;
    // A load lighter than it could be still floats.
    const float = w.result?.key === "missRaftLight" ? Math.min(40, age * 30) : rise;
    if (raft) {
      const x = -175;
      const y = LEDGE - 22 - float;
      for (let i = 0; i < 4; i++) {
        const c = raft.chests[i];
        const picked = w.set.raft.pick.indexOf(i);
        const onRaft = picked >= 0 && w.result;
        // The two left behind wait on the far side of the ledge.
        const rest = w.result ? [0, 1, 2, 3].filter((k) => !w.set.raft.pick.includes(k)).indexOf(i) : i;
        const cx = onRaft ? x - 26 + picked * 56 : w.result ? 160 + rest * 76 : -300 + i * 62;
        const cy = onRaft ? y - 30 : LEDGE - 30;
        chest(ctx, cx, cy, 0.8);
        if (!onRaft) label(ctx, `${val(c.v)} ${c.u}`, cx, cy + 16 + (i % 2) * 22, 14);
        // Under the raft, where a rising load cannot carry its numbers off the screen.
        else label(ctx, `${val(c.v)} ${c.u}`, cx, cy + 50, 14);
      }
      if (w.result) {
        box(ctx, "wood", x - 62, y - 8, 124, 13, "#8a5a34", 5);
        for (const d of [-52, 52]) oval(ctx, x + d, y + 6, 11, 11, "#d9a441");
        rope(ctx, [x - 56, y - 6, x, y - 130, x + 56, y - 6], 2.5);
      }
    }
    if (lift && w.phase !== "deck") {
      const yank = w.result?.fail === "lift" && w.result.tilt > 0 ? Math.min(170, age * 420) : 0;
      const y = LEDGE - 26 - rise - yank;
      rope(ctx, [-78, y - 18, -78, y - 520], 2.5);
      chest(ctx, -78, y, 1);
      label(ctx, `${val(lift.tag.v)} ${lift.tag.u}`, -78, y + 24, 15);
    }
  }

  // ---------- the ship ----------
  ship(ctx, w, t, calm, o) {
    const hull = this.bake.get("ship", 470, 290, (g) => {
      // mast, stay, cabin
      box(g, "wood", 112, 4, 12, 210, "#8a5a34", 4);
      line(g, [118, 8, 16, 200], 1.6, "#3d5a63");
      line(g, [118, 8, 250, 130], 1.6, "#3d5a63");
      g.fillStyle = "#d9734e";
      g.beginPath();
      g.moveTo(124, 10);
      g.lineTo(178, 22);
      g.lineTo(124, 38);
      g.fill();
      box(g, "wood", 34, 122, 116, 80, "#e8dcba", 9, 4);
      box(g, "wood", 26, 110, 132, 18, "#5f8368", 8);
      for (const x of [62, 116]) {
        oval(g, x, 158, 17, 17, "#8a552b");
        oval(g, x, 158, 13, 13, "#17606f");
        oval(g, x - 4, 153, 4, 3, "#bfe8dc");
      }
      paint(g, "enamel", (c) => {
        c.beginPath();
        c.moveTo(8, 204);
        c.lineTo(420, 204);
        c.quadraticCurveTo(416, 262, 352, 280);
        c.lineTo(84, 280);
        c.quadraticCurveTo(24, 262, 8, 204);
        c.closePath();
      }, 8, 204, 412, 76, { tone: "#c2603c" });
      box(g, "wood", 4, 194, 424, 16, "#b9854c", 7);
      g.fillStyle = "#f4ecd8";
      g.font = "700 19px Georgia, serif";
      g.textAlign = "left";
      g.fillText("CONCORD II", 70, 246);
      for (let i = 0; i < 4; i++) {
        oval(g, 238 + i * 42, 238, 10, 10, "#8a552b");
        oval(g, 238 + i * 42, 238, 7, 7, "#0f4a56");
      }
      // the davit, reaching out over the water
      line(g, [388, 198, 392, 76], 15, "#10282f");
      line(g, [392, 78, 462, 60], 13, "#10282f");
      line(g, [388, 198, 392, 76], 10, "#c98a1f");
      line(g, [392, 78, 462, 60], 8, "#c98a1f");
      oval(g, 462, 62, 11, 11, "#10282f");
      oval(g, 462, 62, 8, 8, "#e6b455");
    });
    this.hull = hull;
    const bob = calm ? 0 : Math.sin(t * 1.3) * 2;
    contact(ctx, -228, 36, 190, 0.5);
    ctx.save();
    ctx.translate(0, bob * 0.4);
    ctx.drawImage(hull.img, -462, -246, 470, 290);
    const lamp = this.halo("255,206,110");
    ctx.drawImage(lamp.img, -352, -150, 80, 80);
    // The drum turns as the cable goes out.
    const x = -130;
    const y = -82;
    const turn = w.phase === "deck" ? 0 : w.go / 22;
    box(ctx, "metal", x - 34, y + 22, 68, 16, "#41545c", 4);
    oval(ctx, x, y, 33, 33, "#10282f");
    oval(ctx, x, y, 30, 30, "#8a6a3e");
    for (let r = 26; r > 10; r -= 5) {
      ctx.strokeStyle = "#c9a46a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const a = turn + (i * TAU) / 4;
      line(ctx, [x, y, x + Math.cos(a) * 31, y + Math.sin(a) * 31], 5, "#e6b455");
    }
    oval(ctx, x, y, 9, 9, "#c98a1f");
    contact(ctx, x, y + 38, 40, 0.5);
    contact(ctx, -398, -46, 26, 0.55);
    contact(ctx, -318, -46, 28, 0.55);
    // The captains share the deck and a thermos.
    const mood = w.phase === "miss" ? "sad" : w.phase === "ledge" || w.phase === "done" ? "glad" : "wait";
    const p = this.pose;
    p.t = calm ? 0 : t;
    p.mood = mood;
    p.y = -46;
    p.x = -398;
    p.look.x = 1;
    this.ama.draw(ctx, p);
    p.x = -318;
    this.bruno.draw(ctx, p);
    box(ctx, "metal", -362, -66, 12, 22, "#2f7f7c", 4);
    // a folding rule and a tape, each to their own
    line(ctx, [-414, -70, -400, -92, -388, -74, -374, -94], 3.5, "#e8c34e");
    oval(ctx, -297, -70, 9, 9, "#d9734e");
    line(ctx, [-297, -61, -278, -58], 3, "#f4ecd8");
    ctx.restore();
    if (w.phase === "deck") drawTeo(ctx, -215 + w.p.x, -46 + bob * 0.4, 0.95, { t, calm, face: w.p.face, walk: w.p.vx, look: [w.p.face, 0], mood: o.mood || "calm" });
  }

  // ---------- the lines ----------
  lines(ctx, w, t) {
    const go = w.phase === "deck" ? 0 : Math.min(w.go, w.bell);
    const down = w.phase !== "deck";
    const floating = down && w.result?.fail === "air" && w.result.air > 1;
    const by = floating ? -14 : bellY(go);
    const bx = down ? w.lean : 0;
    rope(ctx, [-130, -113, 0, -186], 3.5);
    const long = w.result?.fail === "cable" || w.result?.fail === "chain" ? w.result.ratio > 1.005 && w.phase === "miss" : false;
    if (floating) rope(ctx, [0, -184, 40, -60, -20, 10, 30, by - 30, 0, by - 44], 3.5);
    else if (long) {
      // Too much cable: it sags in slack loops above the bell.
      const slack = this.slack;
      for (let i = 0, n = slack.length / 2 - 1; i <= n; i++) {
        const k = i / n;
        const loose = Math.max(0, 1 - (1 - k) * (by + 138) / 220);
        slack[i * 2] = bx * k + Math.sin(loose * 14) * 46 * loose * (1 - k ** 6);
        slack[i * 2 + 1] = -184 + (by + 138) * k;
      }
      rope(ctx, slack, 3.5);
    } else rope(ctx, [0, -184, bx * 0.35, (by - 46 - 184) / 2, bx, by - 46], 3.5);
    // A runaway: coils pile over the ledge until the drum runs bare.
    if (w.phase === "miss" && w.result.ratio > 1.3 && w.result.fail !== "air") {
      const n = Math.min(30, Math.round((w.result.ratio - 1) * 11));
      for (let i = 0; i < n; i++) {
        const x = bx + (rnd(i + 40) - 0.5) * (70 + i * 7);
        const y = by + 40 - (i % 7) * 9 - rnd(i) * 10;
        ctx.strokeStyle = "#10282f";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(x, y, 34 + rnd(i + 2) * 16, 11 + rnd(i + 5) * 6, (rnd(i + 7) - 0.5) * 0.7, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = "#c9a46a";
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
      if (w.result.ratio > 2) this.leviathan(ctx, bx + 190, by + 90, t);
    }
  }
  leviathan(ctx, x, y, t) {
    oval(ctx, x + 90, y + 20, 190, 92, "rgba(3,20,28,.85)");
    const open = Math.min(1, 0.25 + Math.abs(Math.sin(t * 0.6)));
    oval(ctx, x, y, 26, 17 * open, "#f2c15b");
    oval(ctx, x - 3, y, 7, 15 * open, "#08202a");
  }
  /** The chain's gold lamp, on its own line, hangs where the ratios say. */
  lamp(ctx, w, t, s) {
    if (w.phase === "deck" || w.result?.lamp == null) return;
    const y = bellY(Math.min(w.go, w.lampGo));
    // Beside the bell when they agree on a depth, out on the other side when they part.
    const apart = Math.abs(y - bellY(Math.min(w.go, w.bell))) > 60;
    const x = (apart ? 104 : -96) + Math.sin(t * 1.4) * (w.set.chain.links.length > 2 ? 9 : 3);
    rope(ctx, [-8, -178, x, y - 20], 1.8);
    // Zoomed far out, the lamp is drawn larger so it can still be found.
    const big = Math.max(1, Math.min(3, (w.phase === "miss" ? 1.7 : 0.8) / s));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(big, big);
    ctx.translate(-x, -y);
    const halo = this.halo("255,214,120");
    const r = 70 + w.set.chain.links.length * 14;
    ctx.drawImage(halo.img, x - r, y - r, r * 2, r * 2);
    box(ctx, "brass", x - 11, y - 20, 22, 8, "#c98a1f", 3);
    oval(ctx, x, y, 11, 14, "#ffe9a8");
    oval(ctx, x - 3, y - 4, 4, 5, "#fffbe6");
    box(ctx, "brass", x - 9, y + 12, 18, 6, "#c98a1f", 2);
    ctx.restore();
  }

  // ---------- the bell ----------
  bell(ctx, w, t, age, calm, o) {
    const down = w.phase !== "deck";
    const r = w.result;
    const floating = down && r?.fail === "air" && r.air > 1;
    const go = down ? Math.min(w.go, w.bell) : 0;
    const y = floating ? -14 + (calm ? 0 : Math.sin(t * 3) * 6) : bellY(go);
    const x = down ? w.lean : 0;
    const felt = down ? r.tilt || 0 : 0;
    const swing = calm ? 0 : Math.sin(t * 1.1) * 0.035 + (w.phase === "down" ? Math.sin(t * 3.3) * 0.03 : 0);
    // Ballast is felt the moment the bell leaves the deck.
    const tilt = felt * Math.min(0.42, calm ? 0.42 : go / 90) + swing + (w.phase === "miss" && r.fail === "cable" && r.ratio > 1 ? 0.3 : 0);
    // The bell's weight on the paving, once it is down there.
    if (down && y > bellY(LEDGE) - 40) contact(ctx, x, LEDGE - 4, 62, 0.65);
    ctx.save();
    ctx.translate(x, y);
    if (w.phase === "miss") {
      const big = Math.max(1, Math.min(2.8, 1.5 / this.cam.s));
      ctx.scale(big, big);
    }
    ctx.rotate(tilt);
    const body = this.bake.get("bell", 104, 108, (g) => {
      paint(g, "copper", (c) => {
        c.beginPath();
        c.moveTo(12, 92);
        c.lineTo(16, 48);
        c.bezierCurveTo(18, 2, 86, 2, 88, 48);
        c.lineTo(92, 92);
        c.closePath();
      }, 12, 8, 80, 84, { tone: "#b4683a", round: "x" });
      box(g, "brass", 6, 88, 92, 14, "#c98a1f", 6);
      box(g, "brass", 40, 2, 24, 16, "#c98a1f", 6);
      for (let i = 0; i < 8; i++) oval(g, 14 + i * 11, 95, 2.2, 2.2, "#f6d29a");
      oval(g, 28, 70, 7, 4, "rgba(80,30,10,.35)");
      oval(g, 52, 50, 25, 25, "#7d4b25");
      oval(g, 52, 50, 22, 22, "#e6b455");
    });
    ctx.drawImage(body.img, -52, -52, 104, 108);
    const out = w.phase === "ledge" || w.phase === "done";
    const mood = w.phase === "miss" ? (felt || r.stuck || r.fail === "air" ? "gasp" : "worry") : out ? "glad" : "calm";
    if (!out) face(ctx, 0, -2, 18, mood, calm ? 1 : t, felt * 0.9, w.phase === "down" ? 0.8 : 0);
    else {
      oval(ctx, 0, -2, 18, 18, "#ffd98a");
      oval(ctx, 0, -2, 12, 12, "#fff0b8");
    }
    if (down && r.fail === "air" && r.air < 1) {
      oval(ctx, 0, -2, 18, 18, `rgba(232,244,240,${Math.min(0.82, 0.3 + age * 0.5)})`);
    }
    this.ballast(ctx, w);
    // Air flasks ride on top.
    const rk = w.d.fits.find((f) => f.kind === "rack");
    if (rk) {
      const { g: gal, q } = w.set.rack;
      let fx = -46;
      for (let i = 0; i < gal + q; i++) {
        const big = i < gal;
        box(ctx, "metal", fx, -58 - (big ? 14 : 4), big ? 10 : 6, big ? 26 : 16, big ? "#5f8368" : "#1fa6a2", 3);
        fx += big ? 11 : 7;
      }
    }
    if (w.d.scene === "keel" && w.phase !== "deck") line(ctx, [-60, 52, 60, 52], 2, "rgba(244,236,216,.5)");
    ctx.restore();
    if (floating) {
      // Far too much air: a swollen ring, and a gull with somewhere new to sit.
      ctx.strokeStyle = "rgba(244,250,236,.85)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(x, y + 26, Math.min(210, 62 + Math.min(1, age) * r.air * 24), 17, 0, 0, TAU);
      ctx.stroke();
      oval(ctx, x + 6, y - 60, 14, 9, "#f4ecd8");
      oval(ctx, x + 17, y - 68, 6, 6, "#f4ecd8");
      line(ctx, [x + 22, y - 68, x + 30, y - 66], 3, "#d9a441");
      oval(ctx, x + 19, y - 69, 1.5, 1.5, "#10282f");
    }
    if (out) {
      const walk = calm ? 1 : Math.min(1, age / 1.2);
      const tx = x + 16 + 48 * walk;
      rope(ctx, [x + 20, y + 34, (x + tx) / 2 + 20, LEDGE + 14, tx, LEDGE - 46], 2);
      drawTeo(ctx, tx, LEDGE - 6, 0.8, { t, calm, face: 1, walk: walk < 1 ? 1 : 0, mood: age < 3 ? "glad" : "calm", look: [1, -0.4] });
    }
    o.anchor.x = x;
    o.anchor.y = y;
  }
  /** Square iron is customary, round brass is metric. The stacks are one size: only the tags say what they weigh. */
  ballast(ctx, w) {
    const hook = w.d.fits.find((f) => f.kind === "hook" && f.side !== "lift") || w.d.fits.find((f) => f.kind === "trim");
    if (!hook) return;
    const set = w.set[hook.id];
    const loadSide = hook.side === "port" ? -1 : 1;
    const tagged = hook.side || hook.kind === "trim";
    const stack = (dir, u, text, n) => {
      const x = dir * 56;
      line(ctx, [dir * 36, -6, x, 2, x, 12], 3, "#c98a1f");
      const metric = u === "kg";
      for (let i = 0; i < n; i++) {
        if (metric) box(ctx, "brass", x - 13, 12 + i * 11, 26, 10, "#c98a1f", 5);
        else box(ctx, "metal", x - 12, 12 + i * 11, 24, 10, "#41545c", 1);
      }
      if (text) label(ctx, text, x + dir * 14, 24 + n * 11, 15);
    };
    const tagText = `${val(hook.tag.v)} ${hook.tag.u}`;
    if (tagged) stack(-loadSide, hook.tag.u, tagText, 3);
    const typed = parse(set.text);
    const loaded = typed?.[0] ? `${set.text} ${hook.unit}` : "";
    if (hook.kind === "trim") {
      if (set.blocks) stack(1, "kg", "", set.blocks);
      if (loaded) {
        ctx.save();
        ctx.translate(set.blocks ? 34 : 0, 0);
        stack(1, "lb", loaded, 3);
        ctx.restore();
      }
    } else if (loaded) stack(loadSide, hook.unit, loaded, 3);
  }

  /** A pane cut to the wrong size, offered to the window it was for. */
  glass(ctx, w, age) {
    const r = w.result;
    if (w.phase !== "miss" || r.fail !== "glass") return;
    const f = w.d.fits.find((x) => x.kind === "glass");
    const cut = parse(w.set.glass.text);
    if (!f || !cut) return;
    const need = val(f.tag.v) * 2.54;
    const k = Math.max(0.15, Math.min(1.9, val(cut) / need));
    const fall = Math.min(1, age);
    ctx.globalAlpha = 0.78;
    oval(ctx, 205, LEDGE - 102 + (k < 1 ? fall * 40 * (1 - k) : 0), 52 * k, 52 * k, "#9fdcd0");
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#f4ecd8";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // ---------- light ----------
  halo(rgb) {
    return this.bake.get(`halo${rgb}`, 128, 128, (g) => {
      const fade = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      fade.addColorStop(0, `rgba(${rgb},.55)`);
      fade.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = fade;
      g.fillRect(0, 0, 128, 128);
    });
  }
  /** Below the daylight only the bell's own lamp shows what is there. */
  dark(ctx, w, view, s) {
    if (view.y1 < 300) return;
    const go = w.phase === "deck" ? 0 : Math.min(w.go, w.bell);
    const by = bellY(go);
    const a = Math.min(0.8, Math.max(0, (Math.max(by, view.y0 + 200) - 260) / 520)) * (w.phase === "miss" ? 0.35 : s < 0.6 ? 0.45 : 1);
    if (a <= 0) return;
    const reach = 380 + (w.carried || 0) * 70 + (w.phase === "ledge" ? 130 : 0);
    const hole = this.bake.get("hole", 256, 256, (g) => {
      const fade = g.createRadialGradient(128, 128, 36, 128, 128, 128);
      fade.addColorStop(0, "rgba(3,18,26,0)");
      fade.addColorStop(1, "rgba(3,18,26,1)");
      g.fillStyle = fade;
      g.fillRect(0, 0, 256, 256);
    });
    const x = w.lean + 40;
    ctx.globalAlpha = a;
    ctx.drawImage(hole.img, x - reach, by - reach, reach * 2, reach * 2);
    ctx.fillStyle = "#03121a";
    const L = view.x0 - 20;
    const R = view.x1 + 20;
    if (by - reach > view.y0) ctx.fillRect(L, view.y0, R - L, by - reach - view.y0);
    if (by + reach < view.y1) ctx.fillRect(L, by + reach, R - L, view.y1 - by - reach);
    if (x - reach > L) ctx.fillRect(L, by - reach, x - reach - L, reach * 2);
    if (x + reach < R) ctx.fillRect(x + reach, by - reach, R - x - reach, reach * 2);
    ctx.globalAlpha = 1;
    const halo = this.halo("255,206,110");
    ctx.drawImage(halo.img, w.lean - 80, by - 82, 160, 160);
  }
  /** A miss by a hair is real: a glass shows it, clearly a magnified one. */
  lens(ctx, w) {
    const r = w.result;
    if (w.phase !== "miss" || r.fail !== "cable" || Math.abs(r.ratio - 1) >= 0.08) return;
    const x = w.lean + 150;
    const y = bellY(w.go) - 40;
    line(ctx, [w.lean + 30, bellY(w.go) + 44, x - 40, y + 40], 2, "#e6b455");
    oval(ctx, x, y, 66, 66, "#e6b455");
    oval(ctx, x, y, 59, 59, "#17606f");
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 59, 0, TAU);
    ctx.clip();
    const long = r.ratio > 1;
    ctx.fillStyle = "#6d8f86";
    ctx.fillRect(x - 60, y + 12, 120, 60);
    const foot = y + 12 + (long ? 16 : -22);
    box(ctx, "brass", x - 34, foot - 16, 68, 16, "#c98a1f", 5);
    box(ctx, "copper", x - 27, foot - 64, 54, 50, "#b4683a", 14);
    line(ctx, [x - 60, y + 12, x + 60, y + 12], 3, "#f4ecd8");
    ctx.restore();
    line(ctx, [x + 44, y + 44, x + 70, y + 74], 11, "#8a552b");
  }
}

function chest(ctx, x, y, s) {
  box(ctx, "wood", x - 24 * s, y - 14 * s, 48 * s, 30 * s, "#8a5a34", 5);
  box(ctx, "brass", x - 26 * s, y - 20 * s, 52 * s, 11 * s, "#c98a1f", 5);
  box(ctx, "brass", x - 4 * s, y - 10 * s, 8 * s, 12 * s, "#e6b455", 2);
}

/** What stands on each ledge, drawn once into a 300 x 260 box whose floor is at y = 252. */
function feature(g, scene) {
  const stone = "#6d8f86";
  const dome = (x, y, r, tone = "#4d7f7a") => {
    paint(g, "stone", (c) => {
      c.beginPath();
      c.arc(x, y, r, Math.PI, 0);
      c.closePath();
    }, x - r, y - r, r * 2, r, { tone });
  };
  const column = (x, h) => {
    box(g, "stone", x, 252 - h, 24, h, stone, 3);
    box(g, "stone", x - 5, 250 - h - 10, 34, 13, "#86a89a", 3);
  };
  const ring = (x, y, rx, ry) => {
    g.strokeStyle = "#c98a1f";
    g.lineWidth = 6;
    g.beginPath();
    g.ellipse(x, y, rx, ry, -0.35, 0, TAU);
    g.stroke();
    g.strokeStyle = "#f6d29a";
    g.lineWidth = 1.5;
    g.stroke();
  };
  if (["steps", "frame", "cellar"].includes(scene)) {
    column(20, 150);
    column(196, 150);
    dome(120, 98, 108);
    box(g, "wood", 70, 130, 100, 122, "#6a4a30", 44);
    ring(120, 190, 17, 17);
    if (scene === "frame") {
      ring(120, 70, 60, 22);
      ring(120, 70, 30, 54);
    }
  } else if (["window", "porthole", "glasshouse"].includes(scene)) {
    box(g, "stone", 20, 70, 230, 182, "#557b74", 14);
    dome(135, 74, 118);
    oval(g, 135, 150, 62, 62, "#c98a1f");
    oval(g, 135, 150, 52, 52, "#06232e");
    if (scene !== "porthole") {
      line(g, [135, 98, 135, 202], 5, "#c98a1f");
      line(g, [83, 150, 187, 150], 5, "#c98a1f");
    }
    if (scene === "glasshouse") for (let i = 0; i < 7; i++) oval(g, 36 + i * 34, 236 - (i % 3) * 14, 9, 30, "#3f7a52");
  } else if (["gate", "dome", "cradle"].includes(scene)) {
    column(14, 120);
    column(232, 120);
    dome(135, 138, 126, "#3f736f");
    g.fillStyle = "#06232e";
    g.fillRect(124, 14, 22, 122);
    ring(135, 84, 86, 30);
    if (scene === "gate") {
      for (let x = 60; x < 220; x += 24) line(g, [x, 138, x, 250], 6, "#c98a1f");
      line(g, [52, 160, 220, 160], 7, "#c98a1f");
    } else {
      line(g, [96, 220, 190, 120], 26, "#8a552b");
      oval(g, 196, 114, 26, 26, "#c98a1f");
      oval(g, 196, 114, 18, 18, "#8fd8d0");
      box(g, "wood", 70, 214, 100, 38, "#6a4a30", 8);
    }
  } else if (scene === "coil" || scene === "well" || scene === "shaft") {
    box(g, "stone", 54, 176, 164, 76, "#62847d", 12);
    oval(g, 136, 178, 82, 20, "#86a89a");
    oval(g, 136, 178, 66, 13, "#06232e");
    column(36, scene === "coil" ? 90 : 170);
    column(212, scene === "coil" ? 90 : 170);
    if (scene === "coil") for (let i = 0; i < 4; i++) ring(136, 226 - i * 9, 44 - i * 3, 10);
    else box(g, "wood", 26, 70, 220, 20, "#6a4a30", 6);
    if (scene === "shaft") for (let i = 0; i < 9; i++) line(g, [44, 96 + i * 16, 56 + (i % 3) * 5, 96 + i * 16], 3, "#f6d29a");
  } else if (scene === "buoy") {
    line(g, [130, 252, 130, 130], 5, "#8a552b");
    paint(g, "enamel", (c) => rr(c, 78, 40, 104, 104, 46), 78, 40, 104, 104, { tone: "#c2603c" });
    box(g, "enamel", 78, 80, 104, 24, "#f4ecd8", 3);
    ring(130, 34, 14, 14);
  } else if (scene === "statue") {
    box(g, "stone", 40, 214, 200, 38, "#62847d", 6);
    for (const [x, d] of [[92, 1], [188, -1]]) {
      box(g, "stone", x - 24, 128, 48, 88, stone, 20);
      oval(g, x, 110, 20, 22, stone);
      line(g, [x, 150, x + d * 40, 140], 10, "#86a89a");
    }
    line(g, [132, 118, 150, 118], 4, "#c98a1f");
    line(g, [141, 118, 141, 136], 4, "#c98a1f");
  } else if (scene === "bench" || scene === "keel") {
    if (scene === "keel") {
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = "#6a4a30";
        g.lineWidth = 13;
        g.beginPath();
        g.arc(30 + i * 44, 150 + i * 4, 90 - i * 8, 0.35, 1.9);
        g.stroke();
      }
      box(g, "wood", 4, 232, 292, 20, "#5a3c28", 8);
    } else {
      box(g, "wood", 24, 176, 240, 18, "#8a5a34", 5);
      for (const x of [40, 236]) box(g, "wood", x, 192, 14, 60, "#6a4a30", 3);
      for (let i = 0; i < 4; i++) box(g, i % 2 ? "brass" : "metal", 50 + i * 52, 150 - (i % 2) * 6, 30, 26 + (i % 2) * 6, i % 2 ? "#c98a1f" : "#41545c", i % 2 ? 12 : 2);
    }
  } else if (scene === "sunken") {
    column(30, 130);
    column(216, 130);
    box(g, "plaster", 62, 90, 150, 116, "#d9c99a", 6);
    for (let i = 0; i < 5; i++) line(g, [76, 110 + i * 20, 100 + i * 12, 100 + i * 24, 198, 118 + i * 18], 2, "#8a6a3e");
  } else {
    // the chest rooms
    column(16, 110);
    column(228, 110);
    dome(135, 130, 104);
    chest(g, 214, 232, 1.3);
    if (scene === "raft") ring(135, 190, 52, 18);
  }
}

/** The lit windows of a solved ledge. */
function windows(ctx, scene, x, y, a) {
  ctx.globalAlpha = a;
  if (scene === "window" || scene === "porthole" || scene === "glasshouse") {
    oval(ctx, x + 135, y + 150, 50, 50, "rgba(255,217,138,.85)");
  } else for (let i = 0; i < 3; i++) oval(ctx, x + 90 + i * 46, y + 64 - (i % 2) * 14, 8, 12, "#ffd98a");
  ctx.globalAlpha = 1;
}
