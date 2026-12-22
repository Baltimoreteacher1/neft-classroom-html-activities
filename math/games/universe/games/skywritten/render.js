// Skywritten — one frame of the sky. Reads the world, never writes it.
//
// Every point that means something is drawn where shot.X(w) and shot.Y(h) put it:
// the ring on a kite's chest, the middle of a bell, the thread along a silk.

import { motion } from "../../runtime/cast.js";
import { clamp01, ease, outBack } from "../../runtime/feel.js";
import { pool } from "../../runtime/light.js";
import { putAt, slab } from "../../runtime/materials.js";
import { alpha, darken, lighten } from "../../runtime/palette.js";
import { LEVELS } from "./levels.js";
import { at, show, val } from "./math.js";
import { Nela } from "./nela.js";
import { bell, board, DYE, foot, gate, goatBody, goatHead, heron, lantern, pole, stake, swift, tag, vane, wide, word } from "./props.js";
import { stride } from "./rules.js";
import { bake, bankCloud, bridgeLayer, driftCloud, farLayer, midLayer, nearLayer, shelfCloud, tones } from "./scenery.js";

const ROAD = 44; // how far below the parapet's cap she walks
/** Where Nela stands on the title. */
export const PREVIEW = 2.4;
const TAU = Math.PI * 2;
const BODY = { heron: 0.72, swift: 0.74, long: 0.8 };
const KNOWN = ["cloud", "bar", "list", "knot", "under", "log", "four", "pair", "meet"]; // bells that carry a whole pair

export class Stage {
  title = { x: 0, y: 0 };
  nela = new Nela();
  c = tones(0);
  level = 0;
  now = 0;
  rung = {};
  missed = {};
  pulse = [];
  kites = {};
  shapes = {};
  lit = 0;
  wonAt = -99;
  sat = -99;
  pealed = 0;
  /** Every tag on screen: left, middle, width, words. */
  labels = [];
  /** Where the board of rates ends, right and below. */
  board = { r: 0, b: 0 };

  reset(level = this.level) {
    if (level !== this.level) bake.clear();
    this.shapes = {};
    this.level = level;
    this.c = tones(LEVELS[level].light);
    this.clear();
    this.nela.rest();
  }
  clear() {
    this.rung = {};
    this.missed = {};
    this.pulse = [];
    this.kites = {};
    this.wonAt = this.sat = -99;
    this.doneAt = undefined;
    this.pealed = 0;
  }
  pose(shot) {
    this.title.x = shot.X(PREVIEW);
    this.title.y = shot.deck - 40;
  }

  // ---------- what the rules just said ----------
  event(e, g) {
    const { shot, fx, audio, camera } = g;
    const w = g.world;
    const t = this.now;
    switch (e.type) {
      case "launch":
        this.clear();
        audio.sfx("whoosh", 0.8, { size: "medium" });
        fx.burst("dust", shot.X(0), shot.deck + ROAD, { count: 8, speed: 60, w: 30 });
        break;
      case "gust":
        this.clear();
        audio.sfx("whoosh", 1, { size: "large" });
        camera.kick(6);
        break;
      case "sit":
        this.sat = t;
        audio.sfx("heavy", 0.8);
        camera.kick(4);
        fx.burst("dust", shot.X(w.p.w), shot.deck + ROAD, { count: 14, speed: 90, w: 30 });
        break;
      case "ring": {
        const x = shot.X(w.set.masts[e.mast].w);
        const y = shot.Y(e.h);
        this.rung[`${e.mast}.${e.bell}`] = t;
        this.pulse.push({ id: e.who, w: w.set.masts[e.mast].w, t });
        this.note(audio, e.h / w.sc.top);
        fx.burst("ring", x, y, { count: 1 });
        fx.burst("spark", x, y, { count: 16, speed: 150, spread: TAU, color: 0 });
        if (e.first) g.show.hit(0.05);
        break;
      }
      case "pass":
        this.missed[`${e.mast}.${e.bell}`] = t;
        audio.sfx("whoosh", 0.35, { size: "small" });
        break;
      case "float":
        this.rung[`p${e.mast}`] = t;
        audio.sfx(e.ok ? "glass" : "wood", 0.8);
        if (e.ok) this.note(audio, 0.4 + e.mast * 0.25);
        break;
      case "lost":
        audio.sfx("steam", 0.8);
        fx.burst("steam", shot.X(w.p.w), shot.Y(w.sc.shelf), { count: 12, speed: 50, w: 40 });
        break;
      case "shove":
        audio.sfx("wood", 0.6);
        break;
      case "hoist":
        audio.sfx("tick", 0.8);
        break;
      case "stuck":
        audio.sfx("tick", 0.3);
        break;
      case "grab":
        audio.sfx("pickup", 0.6);
        break;
      case "drop":
        audio.sfx("lock", 0.6);
        break;
      case "tied":
        audio.sfx("lock");
        break;
      case "outcome":
        if (e.ok) {
          this.wonAt = t;
          camera.push(0.05);
          fx.burst("confetti", shot.X(w.p.w), shot.deck - 40, { count: 26, speed: 260, spread: 1.7 });
        }
        break;
      case "example":
        this.wonAt = t;
        break;
      case "stretch":
        this.clear();
        this.nela.rest();
        break;
      case "down":
        audio.sfx("paper");
        this.rung = {};
        this.missed = {};
        break;
      case "complete":
        fx.burst("confetti", shot.W * 0.5, shot.deck - 120, { count: 60, speed: 340, spread: 3, w: shot.W * 0.6 });
        break;
    }
  }
  /** The note a bell gives is its height: a scale with no sour steps, so every silk is a tune. */
  note(audio, k) {
    if (!audio.ready()) return;
    const n = Math.round(clamp01(k) * 14);
    const midi = 60 + Math.floor(n / 5) * 12 + [0, 2, 4, 7, 9][n % 5];
    try {
      audio.sound(audio.pools.sfx, audio.bus.sfx, "vibes", midi, audio.ctx.currentTime + 0.01, 1.4, 0.5, { release: 1.2 });
    } catch {
      audio.sfx("glass");
    }
  }

  // ---------- the frame ----------
  draw(ctx, w, t, dt, g) {
    this.now = t;
    const { shot } = g;
    const { sc } = w;
    const c = this.c;
    const { W, H } = shot;
    const D = Math.round(shot.deck);
    const calm = motion.calm;
    const live = g.mode !== "title";
    const drift = calm ? 0 : t;
    const lean = clamp01(w.p.w / sc.W);
    // The painted distance is anchored to the usual deck; an open console only lifts the road.
    const base = shot.stack ? H - 148 : H - 140;
    slab(ctx, farLayer(W, H, base, c), 0, 0);
    if (!g.lowfx)
      for (let i = 0; i < 3; i++) {
        const s = driftCloud(c, i);
        const x = ((drift * (3 + i * 1.6) + i * W * 0.41) % (W + s.w)) - s.w;
        ctx.globalAlpha = 0.7;
        ctx.drawImage(s.img, x, base * (0.1 + i * 0.13), s.w, s.h);
        ctx.globalAlpha = 1;
      }
    const mid = midLayer(W, H, base, c);
    const mx = -6 - lean * (calm ? 0 : 20);
    slab(ctx, mid, mx, 0);
    this.windows(ctx, w, mid, mx, t);
    if (g.mode === "done") this.lanterns(ctx, W, base, t);
    if (sc.shelf) this.soft("shelf", ctx, shot, 0, shot.Y(sc.shelf), W, Math.max(40, shot.Y(sc.shelf) + 10), shelfCloud);
    if (sc.cloud) {
      const x0 = shot.X(sc.cloud[0]) - 30;
      const x1 = Math.min(W + 40, shot.X(sc.cloud[1]) + 34);
      this.soft("bank", ctx, shot, x0, D + 26, x1 - x0, Math.max(80, D + 20), bankCloud);
    }
    const hb = Math.max(0, ...Object.values(sc.kites).map((k) => val(k.b)));
    if (hb) {
      const s = gate(hb * shot.K, c.stone, c.roof);
      ctx.drawImage(s.img, shot.X(0) - 41, D - hb * shot.K - 29, s.w, s.h);
    }
    // After the gatehouse, so its roof never covers a number.
    this.scale(ctx, w, shot, live);
    if (sc.k === "call") this.vane(ctx, w, shot, g);
    this.rails(ctx, w, shot, g);
    this.silks(ctx, w, shot, t);
    const way = bridgeLayer(W, H, base, ROAD, c);
    slab(ctx, way, 0, D - 8);
    if (D < base - 1) {
      ctx.fillStyle = c.stoneDark;
      ctx.fillRect(0, D - 8 + way.h - 1, W, H - (D - 8 + way.h) + 2);
    }
    this.posts(ctx, w, shot, g);
    this.goat(ctx, w, shot, t, calm);
    this.masts(ctx, w, shot, t, g);
    this.gaps(ctx, w, shot, t);
    if (sc.k === "great" && w.phase === "won") this.peal(ctx, w, shot, t, g);
    this.people(ctx, w, shot, t, dt, g);
    this.tags(ctx, w, shot, g);
    if (!g.lowfx && !shot.stack && g.mode !== "panel") {
      const n = nearLayer(W, c, 1);
      ctx.drawImage(n.img, W - 96 - lean * 26, H - 118, n.w, n.h);
      const m = nearLayer(W, c, 0);
      ctx.drawImage(m.img, -40 - lean * 26, H - 118, m.w, m.h);
    }
    this.slate(ctx, w, shot, g);
  }

  /** A big soft shape, painted to size when the shot is still and only stretched while it moves. (x, y) is its lower left. */
  soft(key, ctx, shot, x, y, w, h, make) {
    if (shot.still || !this.shapes[key]) this.shapes[key] = [Math.round(w), Math.round(h)];
    const s = make(...this.shapes[key], this.c);
    if (shot.still) slab(ctx, s, x, y - s.h);
    else ctx.drawImage(s.img, x, y - h, w, h);
  }

  /** The village answers the finished walk: lanterns go up, more of them every lesson. */
  lanterns(ctx, W, base, t) {
    if (this.doneAt === undefined) this.doneAt = t;
    const S = lantern();
    const n = 3 + Math.round(this.c.L * 13);
    for (let i = 0; i < n; i++) {
      const u = motion.calm ? 0.35 + ((i * 37) % 50) / 100 : Math.min(1.2, (t - this.doneAt) * 0.055 + ((i * 29) % 40) / 100);
      const x = W * (((i * 61) % 97) / 97) + (motion.calm ? 0 : Math.sin(t * 0.6 + i) * 9);
      const y = base - 30 - u * base * (0.55 + ((i * 17) % 40) / 100);
      const k = 0.3 + ((i * 13) % 10) / 45;
      if (y < -30) continue;
      pool(ctx, x, y, 60 * k, "#ffcf6b", 0.7);
      putAt(ctx, S, x, y, k, k);
    }
  }

  /** The village wakes: windows light with each stretch that rang. */
  windows(ctx, w, mid, mx, t) {
    const all = LEVELS[w.level].scenes.length;
    const goal = clamp01(0.12 + 0.5 * this.c.L + (0.55 * w.rung.length) / all);
    this.lit += (goal - this.lit) * 0.03;
    const panes = mid.panes || [];
    ctx.fillStyle = "#ffd277";
    panes.forEach((p, i) => {
      if (((i * 37) % 100) / 100 > this.lit) return;
      ctx.globalAlpha = motion.calm ? 0.95 : 0.86 + Math.sin(t * 1.4 + i) * 0.12;
      ctx.fillRect(p.x + mx, p.y, p.w, p.h);
    });
    ctx.globalAlpha = 1;
    if (this.c.L > 0.4)
      panes.forEach((p, i) => {
        if (((i * 37) % 100) / 100 <= this.lit && i % 2) pool(ctx, p.x + mx + p.w / 2, p.y + p.h / 2, 15, "#ffb74d", 0.34);
      });
  }

  /** Height marks: a knotted rope at post 0 and threads across the sky. */
  scale(ctx, w, shot, live) {
    if (!live) return;
    const { sc } = w;
    const dark = this.c.L < 0.8;
    const x = shot.X(0);
    const line = dark ? "#0c3440" : "#f4ead0";
    ctx.strokeStyle = alpha(line, 0.17);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let h = sc.hl; h <= sc.top; h += sc.hl) {
      ctx.moveTo(x, shot.Y(h));
      ctx.lineTo(shot.X(sc.W), shot.Y(h));
    }
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.strokeStyle = "#5b3a1f";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, shot.deck);
    ctx.lineTo(x, shot.Y(sc.top));
    ctx.stroke();
    ctx.strokeStyle = "#e6c88a";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const small = sc.hs || sc.snapH || (sc.hl === 2 ? 1 : 0);
    if (small && small * shot.K > 4)
      for (let h = small; h <= sc.top; h += small) {
        ctx.moveTo(x - 4, shot.Y(h));
        ctx.lineTo(x + 4, shot.Y(h));
      }
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.lineCap = "butt";
    const every = Math.max(1, Math.ceil(19 / (sc.hl * shot.K)));
    for (let h = 0, i = 0; h <= sc.top; h += sc.hl, i++) {
      ctx.moveTo(x - 7, shot.Y(h));
      ctx.lineTo(x + 7, shot.Y(h));
      if (i % every === 0) word(ctx, String(h), x - 11, shot.Y(h) - (h ? 0 : 7), 18, dark ? "#0b2a36" : "#fff4d6", 1, 700, dark ? "#fff1cf" : "#0a2a36");
    }
    ctx.stroke();
  }

  /** Post numbers on the kerb, and a stud on the cap for each. */
  posts(ctx, w, shot, g) {
    if (g.mode === "title") return;
    const { sc, set } = w;
    const y = shot.deck;
    const moving = g.ghost ? g.ghost.w : w.grab >= 0 ? set.masts[w.grab].w : null;
    const wl = sc.wl * shot.P < 26 ? sc.wl * 2 : sc.wl;
    const small = Math.min(sc.snapW || 1, 1);
    ctx.fillStyle = alpha("#0a2a36", 0.55);
    if (small * shot.P > 7) for (let i = 0; i <= sc.W; i += small) ctx.fillRect(shot.X(i) - 1, y - 1, 2, 9);
    for (let i = 0; i <= sc.W; i += wl) {
      const x = shot.X(i);
      ctx.fillStyle = "#0a2a36";
      ctx.fillRect(x - 2, y - 2, 4, 14);
      ctx.fillStyle = "#f2b84b";
      ctx.beginPath();
      ctx.arc(x, y + 3, 3.4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = alpha("#ffe6a8", 0.5);
      ctx.fillRect(x - 1, y + ROAD + 9, 2, 5);
      word(ctx, String(i), x, y + ROAD + 24, 19, moving === i ? "#ffd772" : "#fff4d6");
    }
    // Between two numbers, the place being chosen still has its name.
    if (moving !== null && moving % wl) tag(ctx, show(moving, g.lang), shot.X(moving), y + ROAD + 24, 18, "#f2b84b", 0.5);
  }

  silks(ctx, w, shot, t) {
    const { sc, set, fly } = w;
    const draw = (l, id, to, a) => this.silk(ctx, shot, l, id, to, a, t);
    for (const l of w.silks) draw(l, Object.keys(sc.kites).find((k) => val(sc.kites[k].a) === val(l.a)) || "heron", sc.W, 0.32);
    if (sc.show && (!fly || w.phase === "set"))
      for (const id in sc.show) {
        const l = sc.kites[id];
        draw(l, id, sc.show[id], 1);
      }
    if (!fly?.ls) return;
    for (const id in fly.ls) draw(fly.ls[id], id, Math.max(fly.max, sc.show?.[id] || 0), 1);
    // The scenery answers a bell: light runs out along the silk both ways.
    this.pulse = this.pulse.filter((p) => t - p.t < 1.1);
    for (const p of this.pulse) {
      const l = fly.ls[p.id];
      if (!l) continue;
      const u = (t - p.t) / 1.1;
      for (const d of [-1, 1]) {
        const x = p.w + d * u * sc.W * 0.8;
        if (x > 0 && x < fly.max) pool(ctx, shot.X(x), shot.Y(at(l, x)), 26, "#ffe39c", 0.85 * (1 - u));
      }
    }
  }
  silk(ctx, shot, l, id, to, a, t) {
    if (to <= 0) return;
    const x0 = shot.X(0);
    const y0 = shot.Y(at(l, 0));
    const x1 = shot.X(to);
    const y1 = shot.Y(at(l, to));
    const tone = DYE[id];
    const path = (dy) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + dy);
      ctx.lineTo(x1, y1 + dy);
    };
    ctx.lineCap = "butt";
    ctx.globalAlpha = a;
    if (a < 1) ctx.setLineDash([12, 8]);
    path(0);
    ctx.strokeStyle = alpha("#08222c", 0.55);
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = tone;
    ctx.lineWidth = 8;
    ctx.stroke();
    path(-2.2);
    ctx.strokeStyle = lighten(tone, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
    path(2.8);
    ctx.strokeStyle = darken(tone, 0.32);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);
    if (a === 1 && !motion.calm) {
      // A slow sheen, as on real silk.
      const k = ((t * 0.17) % 1.3) - 0.15;
      if (k > 0 && k < 1) pool(ctx, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 22, lighten(tone, 0.4), 0.5);
    }
    ctx.globalAlpha = 1;
  }

  /** "At least" heights are rails right across the sky, in their kite's dye. */
  rails(ctx, w, shot) {
    w.sc.masts.forEach((m) => {
      if (!m.reach) return;
      const y = shot.Y(m.reach);
      const x1 = shot.X(w.sc.W);
      for (const [lw, tone] of [[7, "#0a2a36"], [4, m.peg === "swift" ? DYE.swift : m.peg === "long" ? "#ffe08a" : DYE.heron]]) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(shot.X(0), y);
        ctx.lineTo(x1, y);
        ctx.stroke();
      }
    });
  }

  vane(ctx, w, shot) {
    const x = shot.X(w.sc.W);
    const y = shot.Y(w.sc.vane);
    ctx.fillStyle = "#25424a";
    ctx.fillRect(x - 2.5, y, 5, shot.deck - y + 4);
    ctx.fillStyle = "#8fb0b2";
    ctx.fillRect(x - 1.5, y, 1.6, shot.deck - y + 4);
    putAt(ctx, vane(), x, y, 0.9, 0.9);
  }
  goat(ctx, w, shot, t, calm) {
    if (!["free", "cloud", "shelf", "log"].includes(w.sc.k)) return;
    const s = 0.66;
    const x = shot.X(w.sc.W) + (shot.stack ? -6 : 18);
    const y = shot.deck - 1;
    const joy = t - this.wonAt < 2.2 && !calm ? Math.abs(Math.sin(t * 8)) * 9 : 0;
    const B = goatBody();
    const h = goatHead();
    ctx.save();
    ctx.translate(x, y - joy);
    ctx.scale(s, s);
    ctx.drawImage(B.img, -40, -61, B.w, B.h);
    ctx.translate(-26, -50);
    ctx.rotate(calm ? 0 : Math.sin(t * 0.8) * 0.12 + Math.sin(t * 9) * 0.025);
    ctx.drawImage(h.img, -36, -32, h.w, h.h);
    ctx.restore();
  }

  // ---------- bells ----------
  masts(ctx, w, shot, t, g) {
    if (g.mode === "title") return;
    const { sc, set } = w;
    const near = g.mode === "play" && w.phase === "set" ? g.interactable(w)?.mast : undefined;
    sc.masts.forEach((m, i) => {
      const p = g.ghost?.mast === i ? g.ghost : set.masts[i];
      const x = shot.X(p.w);
      const D = shot.deck;
      const held = w.grab === i || g.ghost?.mast === i;
      if (held || near === i) pool(ctx, x, D - 4, 46, "#ffd772", held ? 0.75 : 0.5);
      if (m.peg) {
        const s = stake(m.peg === "any" ? DYE[set.pick] || DYE.any : m.peg === "long" ? DYE.long : DYE[m.peg]);
        ctx.drawImage(s.img, x - 21.500, D - 76, s.w, s.h);
        if (held) this.arrows(ctx, x, D - 92, m);
        const up = this.rung[`p${i}`];
        if (sc.k === "lantern" && up !== undefined && w.fly?.ls) {
          const goal = at(w.fly.ls[m.peg], set.masts[i].w);
          const k = motion.calm ? 1 : outBack(clamp01((t - up) / 0.9), 1.1);
          const y = shot.Y(goal * k);
          ctx.strokeStyle = "#5b3a1f";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x, D - 60);
          ctx.lineTo(x, y);
          ctx.stroke();
          pool(ctx, x, y, 54, "#ffcf6b", 0.7);
          putAt(ctx, lantern(), x, y, 0.72, 0.72);
        }
        return;
      }
      const top = p.h + Math.max(0, ...m.bells.map((b) => b.up));
      const y0 = shot.Y(top) - 34;
      const P = pole();
      const len = D - y0;
      const k = P.img.height / P.h;
      const cut = Math.min(len, 416);
      ctx.drawImage(P.img, 0, 0, P.img.width, cut * k, x - 9, y0, P.w, len);
      const F = foot(!!(m.mw || m.mh));
      ctx.drawImage(F.img, x - 23, D - 25, F.w, F.h);
      if (sc.k === "bar") {
        ctx.fillStyle = "#2b3d42";
        ctx.fillRect(x + 11, shot.Y(top), 5, shot.Y(p.h) - shot.Y(top));
        ctx.fillStyle = "#b9ccc8";
        ctx.fillRect(x + 12, shot.Y(top), 1.6, shot.Y(p.h) - shot.Y(top));
      }
      m.bells.forEach((b, j) => {
        const y = shot.Y(p.h + b.up);
        const hit = this.rung[`${i}.${j}`];
        const age = hit === undefined ? 9 : t - hit;
        const swing = motion.calm ? 0 : age < 2.4 ? Math.sin(age * 15) * 0.5 * Math.exp(-age * 1.7) : 0;
        if (hit !== undefined) pool(ctx, x, y, 44, "#ffd772", 0.5 + 0.5 * Math.max(0, 1 - age));
        const s = bell(b.who);
        const k2 = b.need ? 0.8 : 0.62;
        ctx.save();
        ctx.translate(x, y - 20 * k2);
        ctx.rotate(swing);
        ctx.fillStyle = "#3a2410";
        ctx.beginPath();
        ctx.arc(-swing * 14, 36 * k2, 4.4 * k2, 0, TAU);
        ctx.fill();
        ctx.drawImage(s.img, -26 * k2, -8 * k2, s.w * k2, s.h * k2);
        ctx.restore();
      });
      if (held) this.arrows(ctx, x, shot.Y(top), m);
    });
  }
  /** The last silk is hung with a bell at every post, and they ring one after another. */
  peal(ctx, w, shot, t, g) {
    const l = w.fly?.ls?.long;
    if (!l) return;
    const n = w.set.masts[0].w;
    for (let i = 1; i <= n; i++) {
      const age = t - this.wonAt - 0.5 - (i - 1) * 0.24;
      if (age < 0 && !motion.calm) break;
      if (i > this.pealed) {
        this.pealed = i;
        this.note(g.audio, i / n);
      }
      // Every few seconds the whole line rings again.
      const u = motion.calm ? 9 : age % 5;
      const x = shot.X(i);
      const y = shot.Y(at(l, i));
      const k = 0.62 * (motion.calm ? 1 : outBack(clamp01(age / 0.35), 1.6));
      const s = bell("any");
      pool(ctx, x, y, 40, "#ffd772", 0.45 + 0.5 * Math.max(0, 1 - u));
      ctx.save();
      ctx.translate(x, y - 20 * k);
      ctx.rotate(u < 2.4 ? Math.sin(u * 15) * 0.5 * Math.exp(-u * 1.7) : 0);
      ctx.drawImage(s.img, -26 * k, -8 * k, s.w * k, s.h * k);
      ctx.restore();
    }
  }
  /** Which ways a held mast goes. */
  arrows(ctx, x, y, m) {
    const tri = (dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * 42, y + dy * 42);
      ctx.lineTo(x + dx * 30 + dy * 9, y + dy * 30 + dx * 9);
      ctx.lineTo(x + dx * 30 - dy * 9, y + dy * 30 - dx * 9);
      ctx.closePath();
      ctx.fillStyle = "#ffd772";
      ctx.strokeStyle = "#0a2a36";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fill();
    };
    if (m.mw) {
      tri(1, 0);
      tri(-1, 0);
    }
    if (m.mh) {
      tri(0, 1);
      tri(0, -1);
    }
  }
  /** The kite a silent bell was waiting for. */
  waited(w, m, b) {
    const { ls } = w.fly;
    if (ls[b.who]) return b.who;
    const off = (id) => at(ls[id], m.w) - m.h - b.up;
    const ids = Object.keys(ls);
    // One kite lifts the other to the top bell; a two-color bell waits for whichever missed it.
    if (w.sc.k === "top") return ids.sort((p, q) => off(q) - off(p))[0];
    ids.sort((p, q) => Math.abs(off(p)) - Math.abs(off(q)));
    return ids[b.who === "both" ? ids.length - 1 : 0];
  }
  /** A silent bell keeps its true distance from the silk in plain sight. */
  gaps(ctx, w, shot, t) {
    const { sc, set, fly } = w;
    if (!fly?.ls) return;
    for (const key in this.missed) {
      const [i, j] = key.split(".").map(Number);
      const b = sc.masts[i]?.bells[j];
      const id = b && this.waited(w, set.masts[i], b);
      if (!id || !fly.ls[id]) continue;
      const x = shot.X(set.masts[i].w);
      const y0 = shot.Y(set.masts[i].h + b.up);
      const y1 = shot.Y(at(fly.ls[id], set.masts[i].w));
      if (Math.abs(y1 - y0) < 16) continue;
      const k = motion.calm ? 1 : clamp01((t - this.missed[key]) / 0.4);
      for (const [lw, tone] of [[5, "#0a2a36"], [2.6, "#ffb08f"]]) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = lw;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y0 + (y1 - y0) * k);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffb08f";
      ctx.strokeStyle = "#0a2a36";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y1, 5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }

  // ---------- Nela and her kites ----------
  people(ctx, w, shot, t, dt, g) {
    const { sc, fly, p } = w;
    const calm = motion.calm;
    const flying = !!fly?.ls && !fly.landed;
    const drag = w.phase === "drag" || (w.phase === "over" && !!fly && !fly.ls);
    const x = shot.X(p.w);
    const joy = t - this.wonAt < 1.8 && Math.abs(p.vx) < 0.2;
    const sitting = drag && this.sat > 0;
    const pose = g.mode === "done" ? "glad" : sitting ? "sit" : w.phase === "drag" ? "drag" : w.grab >= 0 ? "push" : joy ? "glad" : w.phase === "over" ? "sad" : flying ? "fly" : "idle";
    const up = flying || drag;
    // Strings first, from the last hand position, so they pass behind her.
    const spots = [];
    const ids = Object.keys(sc.kites);
    const S = shot.size;
    ids.forEach((id, i) => {
      const rest = { x: x - p.face * (15 - i * 3) * S, y: shot.deck + ROAD - (52 + i * 15) * S, s: 0.44 };
      let goal = null;
      if (flying && fly.ls[id]) goal = { x, y: shot.Y(at(fly.ls[id], p.w)), s: 1 };
      else if (drag && fly.kite === id) goal = { x, y: shot.Y(fly.h), s: 1 };
      const k = this.kites[id] || (this.kites[id] = { ...(goal || rest), on: goal ? 1 : 0, dir: 0, tail: [] });
      const to = goal || rest;
      k.on = goal ? Math.min(1, k.on + (calm ? 1 : dt * 2.6)) : 0;
      // Once up, the ring is on the line exactly; until then it swoops there.
      const near = !goal && Math.hypot(k.x - rest.x, k.y - rest.y) < 30;
      const e = k.on >= 1 || near ? 1 : goal ? 0.12 + k.on * 0.5 : calm ? 1 : ease(7, dt);
      const px = k.x;
      k.x += (to.x - k.x) * e;
      k.y += (to.y - k.y) * e;
      k.s += (to.s - k.s) * (calm ? 1 : ease(7, dt));
      const vx = dt ? (k.x - px) / dt : 0;
      k.dir += (Math.max(-0.3, Math.min(0.3, vx * 0.0011)) - k.dir) * ease(6, dt || 0.016);
      if (goal || w.phase === "set" || fly?.landed) spots.push({ id, k, goal });
    });
    const gone = sc.shelf && fly?.lost;
    const hand = this.nela.hand;
    const string = (x0, y0, x1, y1, sag) => {
      for (const [lw, tone] of [[2.8, "rgba(6,30,40,.6)"], [1.3, "#fff4d6"]]) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2 + sag, (y0 + y1) / 2, x1, y1);
        ctx.stroke();
      }
    };
    for (const s of spots) {
      // A string runs to whoever leads: from her hand, or from the kite below.
      const lead = w.set.lead[s.id];
      const by = s.goal && lead && lead !== "nela" && spots.find((o) => o.id === lead);
      if (!s.goal) continue;
      if (by) string(by.k.x, by.k.y, s.k.x, s.k.y, 0);
      else string(hand.x, hand.y, s.k.x, s.k.y, 0);
    }
    // The lantern of the long ribbon rides under whatever else is up there.
    for (const s of [...spots].reverse()) {
      if (gone && s.id === w.set.pick) {
        ctx.globalAlpha = 0.25;
      }
      this.kite(ctx, s, S, t, calm, x);
      ctx.globalAlpha = 1;
    }
    this.nela.draw(ctx, { x, y: shot.deck + ROAD - 6, s: S, face: pose === "drag" || sitting ? 1 : p.face, t, pose, calm, up }, dt);
  }
  kite(ctx, { id, k, goal }, S, t, calm, x) {
    const sway = calm ? 0 : Math.sin(t * 2.1 + (id === "swift" ? 1.4 : 0)) * 0.05;
    const s = BODY[id] * S * k.s * 1.05;
    const rot = k.dir + sway;
    if (k.y < -20) {
      // Above the picture: an arrow at the edge says so, and nothing else does.
      ctx.fillStyle = DYE[id];
      ctx.strokeStyle = "#0a2a36";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x + 11, 24);
      ctx.lineTo(x - 11, 24);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      return;
    }
    if (id === "long") {
      pool(ctx, k.x, k.y, 60, "#ffcf6b", 0.6);
      putAt(ctx, lantern(), k.x, k.y + (goal ? 20 : 0), s, s, rot);
      return;
    }
    // Tail: bows on a string that trail behind the way she goes.
    const n = goal ? 5 : 2;
    ctx.strokeStyle = "#5b3a1f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(k.x, k.y + 30 * s);
    const pt = (i) => [k.x - k.dir * i * 62 * s - (goal ? 0 : i * 5) + (calm ? 0 : Math.sin(t * 3.2 - i * 0.9) * (2 + i * 1.5) * s), k.y + (34 + i * 13) * s];
    for (let i = 1; i <= n; i++) ctx.lineTo(...pt(i));
    ctx.stroke();
    for (let i = 1; i <= n; i++) {
      const [bx, by] = pt(i);
      ctx.fillStyle = i % 2 ? DYE[id] : "#f0d9a4";
      ctx.beginPath();
      ctx.moveTo(bx - 6 * s, by - 4 * s);
      ctx.lineTo(bx + 6 * s, by + 4 * s);
      ctx.lineTo(bx + 6 * s, by - 4 * s);
      ctx.lineTo(bx - 6 * s, by + 4 * s);
      ctx.fill();
    }
    putAt(ctx, id === "heron" ? heron() : swift(), k.x, k.y, s, s, rot);
  }
  // ---------- words in the world ----------
  tags(ctx, w, shot, g) {
    this.labels.length = 0;
    if (g.mode === "title" || g.mode === "done") return;
    const { sc, set } = w;
    const n = (x) => show(x, g.lang);
    const taken = [];
    // The numbers of the height scale end just left of the string: no tag goes there.
    const floor = shot.X(0) + 2;
    const mark = (text, x, y, size, edge, align) => {
      const tw = wide(ctx, text, size) + 26;
      this.labels.push([x - tw * align, y, tw, text]);
      tag(ctx, text, x, y, size, edge, align);
    };
    const hung = sc.masts.flatMap((m, i) => (m.peg ? [] : m.bells.map((b) => [shot.X(set.masts[i].w), shot.Y(set.masts[i].h + b.up)])));
    const put = (text, x, bellY, edge, over) => {
      const tw = wide(ctx, text, 18) + 26;
      const edgeR = shot.W - g.camera.cover.r;
      const low = Math.min(bellY + 25, shot.deck - 32);
      const hit = (l, v) => taken.some((o) => l < o[0] + o[2] && o[0] < l + tw && Math.abs(v - o[1]) < 32);
      const covers = (l, v) => hung.some(([bx, by]) => bx !== x && bx > l - 18 && bx < l + tw + 18 && Math.abs(v - by - 4) < 34);
      // A tag stays beside its own bell, right or left, and clear of the others when it can.
      const sides = [x + 15, x - 15 - tw].filter((l) => l >= floor && l + tw < edgeR);
      if (!sides.length) sides.push(Math.max(floor, edgeR - tw));
      const spots = [];
      for (const l of sides) for (const v of over ? [bellY - 22, low] : [low, bellY - 22]) if (v > 16) spots.push([l, v]);
      const far = [bellY - 54, bellY + 57, bellY - 86].filter((v) => v > 16 && v < shot.deck - 20).map((v) => [sides[0], v]);
      const [l, y] = spots.find((p) => !hit(...p) && !covers(...p)) || spots.find((p) => !hit(...p)) || far.find((p) => !hit(...p)) || [sides[0], low];
      taken.push([l, y, tw]);
      mark(text, l, y, 18, edge, 0);
    };
    if (sc.show && w.phase === "set")
      for (const id in sc.show)
        for (let i = sc.wl; i <= sc.show[id]; i += sc.wl) {
          const l = sc.kites[id];
          const x = shot.X(i);
          const y = shot.Y(at(l, i));
          ctx.fillStyle = "#fff4d6";
          ctx.strokeStyle = "#0a2a36";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, TAU);
          ctx.fill();
          ctx.stroke();
          // The upper silk is named on its upper side, the lower one below.
          const text = g.t("tagAt", { w: n(i), h: n(at(l, i)) });
          const tw = wide(ctx, text, 18) + 26;
          const below = [x + 8, y + 22];
          // Too near the scale for the left side: over the silk instead, clear of the line under it.
          const over = [floor, Math.min(y - 20, shot.Y(at(l, shot.w(floor + tw))) - 18)];
          const spots = id === "heron" ? [[x - 4 - tw, y - 20], over, below] : [below];
          const free = ([tx, ty]) => tx >= floor && ty > 16 && !taken.some((o) => tx < o[0] + o[2] && o[0] < tx + tw && Math.abs(ty - o[1]) < 32);
          const [tx, ty] = spots.find(free) || below;
          taken.push([tx, ty, tw]);
          mark(text, tx, ty, 18, DYE[id], 0);
        }
    sc.masts.forEach((m, i) => {
      const p = g.ghost?.mast === i ? g.ghost : set.masts[i];
      const x = shot.X(p.w);
      if (m.peg) {
        if (m.reach) {
          const text = g.t("tagRail", { n: n(m.reach) });
          const low = sc.masts.some((o) => o.reach > m.reach);
          mark(text, Math.min(shot.X(sc.W), shot.W - g.camera.cover.r - 6), shot.Y(m.reach) + (low ? 22 : -20), 18, m.peg === "swift" ? DYE.swift : m.peg === "long" ? "#ffe08a" : DYE.heron, 1);
        }
        return;
      }
      if (w.phase !== "set" && w.phase !== "over" && sc.k !== "free") return;
      for (const b of m.bells) {
        if (!b.need) continue;
        const y = shot.Y(p.h + b.up);
        put(KNOWN.includes(sc.k) || sc.k === "free" ? g.t("tagAt", { w: n(p.w), h: n(p.h + b.up) }) : g.t("tagBell", { h: n(p.h + b.up) }), x, y, DYE[b.who] || "#f2b84b", sc.k === "bar" && b.up > 0);
      }
    });
    if (sc.shelf) {
      // In the white, clear of any bell; under it only when the board of rates is in the way.
      const text = g.t("sShelf", { h: n(sc.shelf) });
      const right = Math.min(shot.X(sc.W), shot.W - g.camera.cover.r - 6);
      const y = shot.Y(sc.shelf);
      const boxed = right - wide(ctx, text, 18) - 26 < this.board.r && y - 36 < this.board.b;
      mark(text, right, y + (boxed ? 24 : -20), 18, "#8fe0d4", 1);
    }
    // Lesson 9-1's two names ride along with the two things they name, and trade places when the kite leads.
    if (LEVELS[w.level].id.startsWith("9-1") && w.fly && !w.fly.landed) {
      const led = !w.fly.ls;
      const x = shot.X(w.p.w);
      const h = led ? w.fly.h : Math.max(...Object.values(w.fly.ls).map((l) => at(l, w.p.w)));
      const y = Math.max(40, shot.Y(h));
      // On a phone the word "variable" is left to Nela's own line; the tags have to fit beside her.
      const name = (key) => (shot.stack ? g.t(key).replace(/ ?variable ?/, "") : g.t(key));
      const edge = shot.W - g.camera.cover.r - 6;
      if (led || shot.deck - y > 60) {
        // Tied on the string itself, and never past the edge of the picture.
        const text = name(led ? "varInH" : "varOut");
        const tw = wide(ctx, text, 18) + 26;
        const lx = Math.max(shot.X(0) + 6, Math.min(edge - tw, x + 8));
        const clear = (v) => !taken.some((o) => lx < o[0] + o[2] && o[0] < lx + tw && Math.abs(v - o[1]) < 32);
        const mid = led ? y - 54 : (shot.deck + y) / 2;
        mark(text, lx, [0, -34, 34, -68, 68].map((d) => mid + d).find(clear) ?? mid, 18, "#f2b84b", 0);
      }
      const text = name(led ? "varOutW" : "varIn");
      const tw = wide(ctx, text, 18) + 26;
      const right = x + 34 + tw < edge;
      mark(text, right ? x + 34 : x - 34, shot.deck + ROAD - 22, 18, "#8fe0d4", right ? 0 : 1);
    }
    if (sc.k === "call") {
      const text = g.t("tagVane");
      mark(text, shot.X(sc.W) + 12, shot.Y(sc.vane) - 38, 18, "#8fb0b2", 1);
    }
  }

  /** The board in the empty corner above the silk: what the kites do, last night's log, the torn list. */
  slate(ctx, w, shot, g) {
    if (g.mode === "title" || g.mode === "done") return;
    const { sc } = w;
    const n = (x) => show(x, g.lang);
    const x = shot.X(0) + (shot.stack ? 12 : 20);
    const y = shot.stack ? 6 : g.view.mode === "side" ? 8 : 62;
    const size = 18;
    if (sc.log) {
      const cell = 50;
      const lab = Math.max(wide(ctx, g.t("sAcross"), size), wide(ctx, g.t("sUp"), size)) + 22;
      const bw = Math.max(lab + sc.log.length * cell + 14, wide(ctx, g.t("sLog"), size) + 36);
      const s = board(bw, 98, true);
      ctx.drawImage(s.img, x, y, s.w, s.h);
      word(ctx, g.t("sLog"), x + bw / 2 + 4, y + 28, size, "#6b3d18");
      ctx.fillStyle = "rgba(80,50,20,.5)";
      ctx.fillRect(x + 18, y + 64, bw - 28, 1.5);
      ctx.fillRect(x + lab + 10, y + 42, 1.5, 52);
      word(ctx, g.t("sAcross"), x + 20, y + 53, size, "#24323f", 0);
      word(ctx, g.t("sUp"), x + 20, y + 79, size, "#24323f", 0);
      sc.log.forEach(([a, b], i) => {
        word(ctx, n(a), x + lab + 14 + cell * (i + 0.5), y + 53, size, "#24323f");
        word(ctx, n(b), x + lab + 14 + cell * (i + 0.5), y + 79, size, "#24323f");
      });
      return;
    }
    const lines = [];
    if (sc.asks) {
      const d = sc.d;
      lines.push(["", g.t("sList")], ["", `(${n(d.w1)}, ?)     (?, ${n(d.h2)})`]);
    }
    if (!sc.show && !(sc.write && sc.k !== "great" && sc.k !== "solve"))
      for (const id in sc.kites) {
        if (id === "long" || (sc.k === "solve")) continue;
        lines.push([id, g.kiteLine(id)]);
      }
    if (!lines.length || sc.k === "free") return;
    const room = shot.W - g.camera.cover.r - x - 18;
    const bw = Math.min(room, Math.max(...lines.map(([id, s]) => wide(ctx, s, size) + (id ? 30 : 0))) + 34);
    const bh = lines.length * 25 + 18;
    const s = board(bw, bh, !!sc.asks);
    // Where a white shelf hangs low in the sky, the board steps down under the road's edge instead.
    this.board.r = x + bw;
    this.board.b = y + bh;
    ctx.drawImage(s.img, x, y, s.w, s.h);
    lines.forEach(([id, text], i) => {
      const ly = y + 28 + i * 25;
      let lx = x + 20;
      if (id) {
        ctx.fillStyle = DYE[id];
        ctx.strokeStyle = "#fff1cf";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lx + 9, ly - 10);
        ctx.lineTo(lx + 18, ly - 2);
        ctx.lineTo(lx + 9, ly + 10);
        ctx.lineTo(lx, ly - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        lx += 28;
      }
      word(ctx, text, lx, ly, size, sc.asks ? "#24323f" : "#fff4d6", 0);
    });
  }
}
