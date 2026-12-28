// Long Legs, Low Tide — one frame of the flat. Reads the world, never writes it.
//
// Lengths come from the act and from what the student set, in metres, and are drawn at
// the shot's one scale: a leg the card made too short is too short by exactly that much.

import { drawWren, motion } from "../../runtime/cast.js";
import { clamp01, ease, inOut } from "../../runtime/feel.js";
import { alpha, mix } from "../../runtime/palette.js";
import { bauble, body, canes, CANE, drum, DYES, Head, legs, trestle } from "./creature.js";
import { metres, MICRO } from "./math.js";
import { frame, spineOf, stop } from "./judge.js";
import { ground, UP } from "./rules.js";
import { backdrop, bake, nearGrass, shimmer, tones, water } from "./scenery.js";

const TAU = Math.PI * 2;
const HULL = 0.72; // metres from keel to rail
const LAST = 11;

export class Stage {
  title = { x: 0, y: 0 };
  heads = Array.from({ length: 14 }, () => new Head());
  level = 0;
  c = tones(0.1);
  haul = 0;
  turn = 0;
  hop = -9;
  crabX = null;
  was = "";
  now = 0;

  reset(level = this.level) {
    if (level !== this.level) bake.clear();
    this.level = level;
    this.c = tones(0.08 + (level / LAST) * 0.86);
    this.crabX = null;
    this.haul = 0;
    this.was = "";
  }

  // ---------- what the rules just said ----------
  event(e, g) {
    const { shot, fx, audio, camera } = g;
    const w = g.world;
    const a = w.act;
    const u = shot.u * shot.g.u;
    const x = shot.X(w.pos);
    switch (e.type) {
      case "deal":
        audio.sfx("wood", 0.7);
        break;
      case "gather":
        audio.sfx("pickup", 0.5);
        break;
      case "letgo":
        audio.sfx("creak", 0.9);
        fx.burst("dust", x, shot.G, { count: 10, speed: 60, w: shot.g.body * shot.u * 0.4 });
        break;
      case "stretch":
        audio.sfx("creak", 0.4);
        break;
      case "float":
        audio.sfx("glass", 0.9);
        audio.sfx("discover", 0.35);
        fx.burst("spark", shot.X(e.x), this.floatY(w, shot), { count: 14, speed: 130, spread: TAU, color: 0 });
        break;
      case "outcome":
        if (e.ok) {
          audio.sfx("success");
          fx.burst("confetti", x, shot.G - 1.8 * u, { count: 22, speed: 220, spread: 2 });
        } else if (a.k === "strides" || a.k === "mat") {
          audio.sfx("splash", 0.9);
          camera.kick(5);
          fx.burst("drop", x + 0.4 * u, shot.G, { count: 22, speed: 170, w: 30 });
        } else {
          audio.sfx("heavy", 0.8);
          camera.kick(6);
          fx.burst("dust", x, shot.G, { count: 18, speed: 90, w: shot.g.body * shot.u * 0.5 });
        }
        break;
      case "ending":
        audio.sfx("discover");
        break;
    }
  }

  // ---------- one frame ----------
  draw(ctx, w, t, dt, g) {
    const { shot } = g;
    this.now = t;
    this.paused = !dt;
    ctx.drawImage(backdrop(shot, w.act, this.c).img, 0, 0, shot.W, shot.H);
    if (g.mode === "title") return this.titlePage(ctx, shot, t);
    if (w.level === LAST && (w.phase === "end" || w.phase === "gone")) return this.ending(ctx, w, shot, t);
    this.herd(ctx, shot, w.level, t);
    if (!motion.low) shimmer(ctx, shot, this.c, motion.calm ? 0 : t);
    if (w.phase !== this.was) {
      if (w.phase === "ride" || (w.phase === "won" && this.was !== "ride")) this.hop = t;
      this.was = w.phase;
    }
    const rides = (w.phase === "ride" || w.phase === "won") && w.v > 0;
    this.haul += ((rides ? 1 : 0) - this.haul) * ease(9, dt || 0);
    if (motion.calm) this.haul = rides ? 1 : 0;
    this.turn += (dt || 0) * this.haul * 5.5;
    this.bench(ctx, w, shot);
    const o = { t, k: rise(w), deck: null, say: (k) => g.t(k) };
    if (w.act.k === "legs") this.legsAct(ctx, w, shot, o);
    else if (w.act.k === "strides") this.stridesAct(ctx, w, shot, o);
    else if (w.act.k === "spine") this.spineAct(ctx, w, shot, o);
    else this.matAct(ctx, w, shot, o);
    if (o.deck) this.deckY = o.deck.y;
    if (w.phase === "walk" || w.phase === "stand") this.gy = undefined;
    this.gulls(ctx, w, shot, t);
    this.people(ctx, w, shot, o);
    if (w.phase === "over") this.tide(ctx, w, shot);
    if (!motion.low) {
      const s = nearGrass(shot.W, this.c);
      ctx.globalAlpha = 0.9;
      ctx.drawImage(s.img, 0, shot.H - s.h + 34, s.w, s.h);
      ctx.globalAlpha = 1;
    }
    this.marks(ctx, w, shot, g);
  }

  /** Mood of the one at the bench: how it is going, never what the answer is. */
  mood(w) {
    if (w.phase === "walk") return w.misses ? "calm" : "sleepy";
    if (w.phase === "stand") return "calm";
    if (w.phase === "over") return w.t < 70 ? "shock" : "worry";
    return this.haul > 0.5 ? "glad" : "calm";
  }
  look(w, o = {}) {
    return { t: this.now, mood: this.mood(w), dye: (w.level + w.ai) % 4, seed: w.level * 3 + w.ai, floats: w.got, reach: w.neck ? Math.sin((w.neck / 44) * Math.PI) : 0, lookX: w.phase === "walk" ? -0.8 : 0.7, lookY: w.phase === "over" ? 0.7 : 0.1, ...o };
  }

  /** Body on two groups of legs. Heights are hips over the bed, metres. Returns where the deck is. */
  beast(ctx, shot, b) {
    const { u, g: geo } = { u: shot.u, g: b.geo || shot.g };
    const at = (x) => (b.flat !== undefined ? b.flat : shot.Y(ground(geo, x)));
    const half = 0.26 * b.body;
    let fy = at(b.x + half) - b.hf * u;
    let ry = at(b.x - half) - b.hr * u;
    if (b.level) [fy, ry] = fy > ry ? [fy, ry + (fy - ry) * 0.72] : [fy + (ry - fy) * 0.72, ry];
    const lean = Math.max(-0.95, Math.min(0.95, Math.atan2(fy - ry, 2 * half * u)));
    const X = b.px ?? shot.X(b.x);
    const y = (fy + ry) / 2 + (b.bob || 0);
    const [c, s] = [Math.cos(lean), Math.sin(lean)];
    const list = [];
    const add = (lens, from, to, bend) => {
      const n = lens.length;
      lens.forEach((len, i) => {
        const rx = (from + (n < 2 ? 0.5 : i / (n - 1)) * (to - from)) * b.body * u;
        const hx = X + rx * c;
        const hy = y + rx * s - 0.05 * u;
        const st = Math.min(0.62, 0.3 * Math.max(b.hf, b.hr)) * (b.step || 1);
        const g = pace(b.travel || 0, st, (i * 0.38 + (from < 0 ? 0.5 : 0)) % 1);
        const px = hx + g.x * u;
        const floor = at(b.flat !== undefined ? 0 : (px - shot.ox) / shot.u);
        // A leg too short for this height just hangs.
        const reach = Math.min(floor - g.lift * u, hy + Math.sqrt(Math.max(0, (len * u) ** 2 - (g.x * u) ** 2)) * 0.999);
        list.push({ hx, hy, fx: px, fy: reach, len: len * u, bend, far: i % 2 === 1, lift: g.lift, marks: b.joints });
      });
    };
    add(b.back, -0.44, -0.1, 1);
    add(b.front, 0.1, 0.44, -1);
    const thick = Math.max(2.2, Math.min(9, (0.16 * u) / Math.sqrt(Math.max(1, Math.max(b.front.length, b.back.length) / 2.5))));
    legs(ctx, list, thick);
    if (b.drum) {
      const dy = b.drum.y !== undefined ? b.drum.y : y + (0.34 + 0.3 * this.haul) * u;
      canes(ctx, [X - 0.1 * u, y - 0.1 * u, X, dy, X + 0.1 * u, y - 0.1 * u, X, dy], 2.4, true);
      drum(ctx, X, dy, b.drum.r * u, this.turn, b.drum.wet && this.haul > 0.4);
    }
    const h = (b.hull || HULL) * u;
    body(ctx, b.head, X, y, b.body * u, h, lean, b.look);
    return { x: X - 0.1 * b.body * u * c + 0.66 * h * s, y: y - 0.1 * b.body * u * s - 0.66 * h * c, drumX: X, drumY: y };
  }

  legsAct(ctx, w, shot, o) {
    const { act: a, set } = w;
    const g = shot.g;
    const n = set.n;
    const { front, back } = legLengths(a, set);
    const rest = 0.5;
    const up = w.phase === "walk" ? 0 : o.k;
    const hf = lerp(rest, Math.max(0.12, Math.max(0, ...front) * 0.97), up);
    const hr = lerp(rest, back ? Math.max(0.12, back * 0.97) : rest, up);
    const X = shot.X(w.pos);
    if (up < 1 || !back) {
      const base = (x) => shot.Y(ground(g, x));
      if (!a.depth) trestle(ctx, X - 0.3 * g.body * shot.u, base(w.pos), 0.5 * shot.u);
      if (up < 1 && !a.depth) trestle(ctx, X + 0.3 * g.body * shot.u, base(w.pos), 0.5 * shot.u);
    }
    const afloat = a.depth && w.phase === "walk";
    const deck = this.beast(ctx, shot, {
      x: w.pos, body: g.body, head: this.heads[0], look: this.look(w), travel: w.pos - g.from, level: w.phase === "won",
      hf: afloat ? g.D - 0.12 : a.depth ? lerp(g.D - 0.12, Math.max(...front) * 0.97, up) : hf,
      hr: afloat ? g.D - 0.12 : a.depth ? lerp(g.D - 0.12, (back || 0) * 0.97, up) : hr,
      front: w.phase === "walk" ? [] : front, back: w.phase === "walk" ? [] : Array(n).fill(back || 0),
      bob: afloat && !motion.calm ? Math.sin(o.t * 1.4) * 2 : 0,
      drum: w.phase === "walk" ? null : { r: 0.17, wet: true, y: a.depth && !a.branch ? shot.Y(0.3 - 0.36 * this.haul) : a.depth ? shot.Y(-g.D + (back + Math.max(...front)) / 2 - (a.branch - a.depth) / 100 + 0.17) : undefined },
    });
    o.deck = deck;
    // The legs lashed so far lean on the rack beside the bench, at their true length.
    if (w.phase === "walk" && set.deals.length) this.bundle(ctx, shot, g.bench - 0.75, front);
    water(ctx, shot, this.c);
  }
  bundle(ctx, shot, x, lens) {
    const segs = [];
    lens.forEach((l, i) => {
      if (l > 0) segs.push(shot.X(x) + i * 5, shot.G, shot.X(x) + i * 5 - l * shot.u * 0.08, shot.G - l * shot.u * 0.996);
    });
    if (segs.length) canes(ctx, segs, 3.2);
  }

  stridesAct(ctx, w, shot, o) {
    const { act: a, set } = w;
    const g = shot.g;
    const S = a.S / 1000 || 1;
    const k = g.u;
    this.castle(ctx, w, shot, a.pick ? a.hi / 1000 : S);
    if (a.calf) this.parentLegs(ctx, shot, a, o.say);
    const live = w.phase !== "walk";
    if (live) this.boards(ctx, w, shot, S);
    const at = live ? stop(a, set) : null;
    const over = w.phase === "over" ? w.t / 60 : 0;
    let x = w.pos;
    let sink = 0;
    let far = 0;
    if (over && at.why === "long") {
      far = inOut(clamp01(over / 1.1)) * Math.min(1, (g.x1 - g.C - 0.9 * k) / S);
      x += far * S;
    } else if (over && at.why !== "spare") sink = inOut(clamp01((over - 0.2) / 1)) * 0.22 * k;
    const steps = x / S;
    const i = Math.max(0, Math.floor(steps + 1e-6));
    const f = steps - i;
    const hip = Math.min(0.93 * g.leg, Math.sqrt(Math.max(0.01, g.leg ** 2 - S * S)) * 0.985);
    const X = shot.X(x);
    const bob = motion.calm ? 0 : Math.sin(f * Math.PI) * 0.03 * k * shot.u;
    const y = shot.G - (hip - sink) * shot.u - bob;
    // One foot on its board, the other swings over it to the next: from stride i - 1 to i + 1.
    const stand = [i * S, 0];
    const back = Math.max(0, i - 1) * S;
    const e = inOut(f);
    let swing = [back + ((i + 1) * S - back) * e, Math.sin(Math.PI * e) * Math.min(0.42 * k, 0.4 * S)];
    if (over && at.why === "drum") swing = [lerp(swing[0], Math.min((set.P * set.e) / MICRO / 1000, x + 0.75 * k), clamp01(over / 0.4)), lerp(swing[1], -sink * 1.7, clamp01(over / 0.5))];
    else if (over && at.why === "board") swing = [x + Math.min(S, 0.55 * k) * inOut(clamp01(over / 0.5)), -sink * 1.7];
    else if (over && at.why === "cord" && f > 0.02) swing = [swing[0], lerp(swing[1], -sink * 1.7, clamp01(over / 0.5))];
    if (!live || steps < 1e-6) swing = [0.12 * k, 0];
    const flip = i % 2;
    const pos = flip ? [swing, stand] : [stand, swing];
    const list = pos.map((p, j) => ({ hx: X + (j ? 0.06 : -0.02) * k * shot.u, hy: y - 0.06 * k * shot.u, fx: shot.X(p[0]), fy: shot.G - 5 - p[1] * shot.u, len: g.leg * shot.u, bend: -1, far: j === 1, lift: p[1] > 0 ? 0.4 : 0 }));
    legs(ctx, list, Math.max(4, 0.1 * k * shot.u), [0.25, 0.75]);
    if (live) {
      const dy = y + (0.26 + 0.12 * this.haul) * k * shot.u;
      canes(ctx, [X - 0.1 * k * shot.u, y - 4, X, dy, X + 0.1 * k * shot.u, y - 4, X, dy], 2.4, true);
      drum(ctx, X, dy, 0.17 * k * shot.u, this.turn, false);
    }
    const h = HULL * k * shot.u;
    body(ctx, this.heads[0], X, y, g.body * shot.u, h, over && at.why !== "spare" && at.why !== "long" ? 0.1 * clamp01(over) : 0, this.look(w));
    o.deck = { x: X - 0.12 * g.body * shot.u, y: y - 0.68 * h, drumX: X, drumY: y };
    // Mud in front of what has sunk into it.
    if (sink) {
      ctx.fillStyle = mix("#4a4032", this.c.deep, 0.4);
      for (const p of pos) {
        const px = shot.X(p[0]);
        if (px > shot.X(0) && px < shot.X(g.C)) {
          ctx.beginPath();
          ctx.ellipse(px, shot.G + 4, 0.26 * k * shot.u, 0.07 * k * shot.u + 3, 0, 0, TAU);
          ctx.fill();
        }
      }
    }
  }
  boards(ctx, w, shot, S) {
    const q = w.set.Q / MICRO;
    const half = Math.min(0.32 * shot.g.u, S * 0.36) * shot.u;
    ctx.fillStyle = "#e2b56c";
    ctx.strokeStyle = CANE.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 1; i <= Math.min(q + 1 - 1e-6, 400); i++) {
      const part = i <= q ? 1 : q % 1; // a piece of a board is drawn as that piece
      const x = shot.X(i * S);
      if (x - half > shot.W) break;
      ctx.rect(x - half, shot.G - 5, half * 2 * part, 7);
    }
    ctx.fill();
    ctx.stroke();
  }
  castle(ctx, w, shot, S) {
    const g = shot.g;
    const x = shot.X(g.C + Math.min(S, 2.1 * g.u));
    const s = 0.42 * g.u * shot.u;
    const key = w.phase === "over" ? w.res.key : "";
    const hit = (key === "whyCordLong" || key === "whyBoardsMany") && w.t > 24;
    ctx.save();
    ctx.translate(x, shot.G + 9);
    if (hit) ctx.scale(1.25, 0.32);
    ctx.fillStyle = mix(this.c.sand, "#8a6a3a", 0.35);
    ctx.strokeStyle = alpha("#4a2f14", 0.7);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-s, 0);
    for (const [a, b] of [[-0.86, -0.7], [-0.5, -0.7], [-0.44, -0.42], [-0.26, -0.42], [-0.26, -1.15], [0.26, -1.15], [0.26, -0.42], [0.44, -0.42], [0.5, -0.7], [0.86, -0.7], [1, 0]]) ctx.lineTo(a * s, b * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = alpha("#fff0c8", 0.5);
    ctx.fillRect(-0.24 * s, -1.13 * s, 0.12 * s, 0.7 * s);
    ctx.fillStyle = "#c9603c";
    ctx.beginPath();
    ctx.moveTo(0, -1.15 * s);
    ctx.lineTo(0, -1.75 * s);
    ctx.lineTo(0.42 * s, -1.56 * s);
    ctx.lineTo(0, -1.4 * s);
    ctx.fill();
    ctx.restore();
  }
  /** Beside a calf its parent is two shins: ten times the size, lashed and padded like the calf's own. */
  parentLegs(ctx, shot, a, say) {
    const u = shot.u; // here one metre is ten calf metres
    const len = Math.max(1.7, (1.28 * a.pS) / 1000) * u;
    const x = shot.X(shot.g.x0) + 0.1 * (shot.g.x1 - shot.g.x0) * u;
    const y = shot.G - 34;
    const w = Math.max(16, 0.1 * u * 0.55);
    ctx.fillStyle = alpha("#0e2b33", 0.22);
    ctx.beginPath();
    ctx.ellipse(x + 2.2 * w, y + 6, 6 * w, 7, 0, 0, TAU);
    ctx.fill();
    legs(ctx, [
      { hx: x + 3.4 * w, hy: y - 8 - len * 0.97, fx: x + 4.6 * w, fy: y - 8, len, bend: -1, far: true },
      { hx: x + 1.4 * w, hy: y - len * 0.97, fx: x, fy: y, len, bend: -1, far: false },
    ], w, [0.62, 0.72, 0.82, 0.92]);
    label(ctx, say("parent"), x + 2.4 * w, y - 6.2 * w);
  }

  // ---------- 2-11 ----------
  spineAct(ctx, w, shot, o) {
    const { act: a, set } = w;
    const u = shot.u;
    const g = shot.g;
    const base = shot.G;
    // A coat that stretches fills up to its own limits, no further.
    const N = (a.from ? Math.max(a.lo, Math.min(a.hi, a.need)) : a.need) / 100;
    if (w.phase === "walk") {
      // The parts wait on trestles, at true length. The coat is folded: it does not tell.
      const parts = a.way === "join" ? a.from || a.parts : a.way === "saw" ? [a.pole] : [a.spar, a.mast];
      const x0 = shot.X(g.from - 4.9);
      for (const f of [0.12, 0.5, 0.9]) trestle(ctx, x0 + f * 9 * u, base, 0.62 * u);
      parts.forEach((p, i) => pole(ctx, x0, base - (0.66 + i * 0.24) * u, (p / 100) * u, 0, u));
      this.coatFold(ctx, x0 + 10.6 * u, base, u);
      return;
    }
    const R = spineOf(a, set) / MICRO;
    const K = a.way === "join" ? set.K / MICRO : a.way === "choose" ? N : R;
    const k = o.k;
    // Half the angle of the arc whose length is R and whose chord is K: sin(h) / h = K / R.
    const ratio = Math.min(1, K / R);
    let h = 0;
    if (ratio < 0.9999) {
      let [lo, hi] = [0, Math.PI];
      for (let i = 0; i < 40; i++) {
        h = (lo + hi) / 2;
        if (Math.sin(h) / h > ratio) lo = h;
        else hi = h;
      }
    }
    h *= k;
    const leg = 1.55 * lerp(0.3, 1, k);
    const x = w.pos;
    const hoop = h > 1.35;
    const roll = hoop && w.phase === "over" && !motion.calm ? Math.sin(w.t / 40) * 0.25 : 0;
    const pts = [];
    const n = 36;
    const rad = h > 1e-4 ? R / (2 * h) : 0;
    const top = base - leg * 0.96 * u;
    for (let i = 0; i <= n; i++) {
      const s = i / n - 0.5;
      if (!rad) pts.push([shot.X(x) + s * R * u, top]);
      else {
        const th = s * 2 * h;
        let [px, py] = [Math.sin(th) * rad, (Math.cos(th) - Math.cos(h)) * rad];
        if (hoop) {
          // A closed hoop stands on its own rim: its lowest point is on the sand.
          const cy = -Math.cos(h) * rad;
          [px, py] = [px, py - cy];
          [px, py] = [px * Math.cos(roll) - py * Math.sin(roll), px * Math.sin(roll) + py * Math.cos(roll)];
          pts.push([shot.X(x) + px * u, base - (py + rad) * u]);
          continue;
        }
        pts.push([shot.X(x) + px * u, top - py * u]);
      }
    }
    if (hoop) {
      // However it lies, its lowest point rests on the sand.
      const low = base - 3 - Math.max(...pts.map((p) => p[1]));
      for (const p of pts) p[1] += low;
    }
    // Legs: four pairs along the back.
    if (!hoop) {
      const list = [];
      for (let i = 0; i < 8; i++) {
        const p = pts[Math.round((0.08 + (Math.floor(i / 2) / 3) * 0.84) * n)];
        const s = pace(x - g.from, 0.46, (i * 0.37) % 1);
        list.push({ hx: p[0], hy: p[1], fx: p[0] + s.x * u, fy: Math.min(shot.Y(ground(g, (p[0] - shot.ox) / u + s.x)) - s.lift * u, p[1] + leg * u * 0.99), len: leg * u, bend: i < 4 ? 1 : -1, far: i % 2 === 1, lift: s.lift });
      }
      legs(ctx, list, 6);
    }
    this.coat(ctx, pts, R, N, u, hoop);
    const strip = [];
    for (let i = 0; i < n; i++) strip.push(...pts[i], ...pts[i + 1]);
    canes(ctx, strip, 6.5);
    this.bands(ctx, pts, R);
    // The cable, from tail to head: slack hangs under, a short one is a straight string.
    if (a.way !== "saw") {
      const [p, q] = [pts[0], pts[n]];
      const slack = Math.max(0, K - R);
      const sag = Math.min(leg * 1.04, Math.sqrt((3 / 8) * R * Math.min(slack, 3)));
      ctx.strokeStyle = "#1c6f70";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + sag * 2 * u * k, q[0], q[1]);
      ctx.stroke();
    }
    const [tx, ty] = pts[n];
    if (!hoop) {
      const keel = pts[n >> 1];
      const dy = keel[1] + (0.62 + 0.3 * this.haul) * u;
      canes(ctx, [keel[0] - 0.2 * u, keel[1], keel[0], dy, keel[0] + 0.2 * u, keel[1], keel[0], dy], 2.4, true);
      drum(ctx, keel[0], dy, 0.19 * u, this.turn, this.haul > 0.4);
      const m = pts[Math.round(n * 0.56)];
      o.deck = { x: m[0], y: m[1] - 6, drumX: shot.X(x), drumY: top };
    }
    ctx.save();
    ctx.translate(tx, ty);
    if (hoop) ctx.rotate(0.5);
    this.heads[0].draw(ctx, 0, 2, 0.0215 * u, this.look(w));
    ctx.restore();
    for (let i = 0; i < w.got && !hoop; i++) bauble(ctx, pts[4 + i * 4][0], pts[4 + i * 4][1] + 12, 4.4, i);
    water(ctx, shot, this.c);
  }
  /** The woven coat was cut for the true total: an empty end shows a short spine, bare cane a long one. */
  coat(ctx, pts, R, N, u, hoop) {
    const n = pts.length - 1;
    const cover = Math.min(1, N / R);
    ctx.lineCap = "round";
    const drop = 0.46 * u;
    const last = Math.max(1, Math.round(n * cover));
    for (let i = 0; i < last; i += 3) {
      const p = pts[i];
      const q = pts[Math.min(last, i + 3)];
      ctx.fillStyle = DYES[(i / 3) % 2 ? 0 : 1];
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.lineTo(q[0] - (hoop ? (q[0] - pts[n >> 1][0]) * 0.12 : 0), q[1] + drop * 0.86);
      ctx.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + drop * 1.3, p[0], p[1] + drop * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,240,204,.55)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    if (N > R + 1e-9) {
      // Empty coat hanging off the end of a spine that stops too soon.
      const e = pts[n];
      const len = Math.min(3.2, N - R) * u;
      ctx.fillStyle = alpha(DYES[2], 0.95);
      ctx.beginPath();
      ctx.moveTo(e[0], e[1]);
      ctx.quadraticCurveTo(e[0] + len * 0.6, e[1] + 4, e[0] + len * 0.72, e[1] + Math.min(len * 0.7, 1.4 * u));
      ctx.lineTo(e[0] + len * 0.4, e[1] + Math.min(len * 0.9 + drop, 1.45 * u));
      ctx.quadraticCurveTo(e[0] + 4, e[1] + drop, e[0], e[1] + drop * 0.86);
      ctx.fill();
      ctx.stroke();
    }
  }
  bands(ctx, pts, R) {
    const n = pts.length - 1;
    ctx.fillStyle = "#2b6f6b";
    for (let m = 1; m < R; m++) {
      const f = (m / R) * n;
      const i = Math.min(n - 1, Math.floor(f));
      const k = f - i;
      ctx.beginPath();
      ctx.arc(lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), 4.6, 0, TAU);
      ctx.fill();
    }
  }
  coatFold(ctx, x, y, u) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = DYES[i];
      ctx.beginPath();
      ctx.ellipse(x, y - (0.1 + i * 0.13) * u, (0.62 - i * 0.05) * u, 0.09 * u, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(60,30,10,.5)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    this.heads[0].draw(ctx, x - 0.2 * u, y - 0.56 * u, 0.0215 * u, { t: this.now, mood: "sleepy", lookX: -0.7, seed: 2 });
  }

  // ---------- 2-12 ----------
  matAct(ctx, w, shot, o) {
    const { act: a, set } = w;
    const g = shot.g;
    const u = shot.u;
    const m = g.u;
    const live = w.phase !== "walk";
    const over = w.phase === "over" ? clamp01(w.t / 50) : 0;
    if (a.A) this.rocks(ctx, w, shot);
    if (!live) {
      // Waiting on the near bank, feet on the sand.
      o.deck = this.beast(ctx, shot, { x: -1.35 * m, body: g.body, head: this.heads[0], look: this.look(w), hf: g.leg * 0.5, hr: g.leg * 0.5, front: [g.leg, g.leg], back: [g.leg, g.leg], hull: 0.6 * m, step: 0, flat: shot.G });
      water(ctx, shot, this.c);
      return;
    }
    const [L, B] = frame(a, set).map((x) => x / MICRO);
    const real = a.A ? a.A / MICRO : a.frames ? Math.max(a.lo, Math.min(a.hi, L * MICRO * B)) / MICRO : L * B;
    const mine = L * B;
    const thick = 0.17 * m;
    // Load over area: twice the mat, half as deep. The right mat floats with half its side dry.
    const right = thick * 0.5;
    const draft = a.A || a.frames ? Math.min(g.D * 0.8, (right * real) / mine) : right;
    const jam = w.res.key === "whyLong" || w.res.key === "whyWide";
    const hole = w.res.key === "whyReedLess" || w.res.key === "whyFewPatches" || w.res.key === "whyAdded";
    const k = o.k;
    const swayT = motion.calm ? 0 : Math.sin(o.t * 1.6) * 1.4;
    const topY = shot.G - (thick - draft) * u * k + swayT + (hole ? over * 0.5 * g.D * u : 0);
    const X = shot.X(w.pos + (jam ? inOut(clamp01(w.t / UP)) * 0.5 * m : 0));
    this.mat(ctx, X, topY, L * u, B * u, thick * u, a, set);
    const hip = topY - 0.12 * m * u;
    const list = [];
    const w2 = g.body * 0.5;
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1;
      const hx = X + side * (w2 * 0.72 + (i % 2) * 0.08 * m) * u;
      const p = pace(w.pos - g.from, 0.4 * m, i * 0.27);
      const fx = hx + side * 0.18 * m * u + p.x * u;
      const bed = shot.Y(ground(g, (fx - shot.ox) / u));
      list.push({ hx, hy: hip, fx, fy: Math.min(bed - p.lift * u, hip + g.leg * u), len: g.leg * u, bend: side, far: i % 2 === 1, lift: p.lift });
    }
    legs(ctx, list, Math.max(4, 0.075 * m * u));
    const h = 0.6 * m * u;
    body(ctx, this.heads[0], X, hip + 6 + (hole ? over * h * 0.3 : 0), g.body * u, h, hole ? over * 0.16 : 0, this.look(w));
    o.deck = { x: X - 0.1 * g.body * u, y: hip + 6 - 0.66 * h, drumX: X, drumY: hip };
    if (w.res.key === "whyReedMore" || w.res.key === "whyManyPatches") {
      const f = Math.min(1, w.res.key === "whyReedMore" ? 0.35 + set.A / 1e6 / mine / 12 : 0.5);
      ctx.fillStyle = "#b58a43";
      ctx.strokeStyle = "#6f4d20";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 26; i++) {
        const r = ((i * 0.618) % 1) - 0.5;
        ctx.beginPath();
        ctx.ellipse(X + r * L * u * 0.9, topY - ((i * 0.37) % 1) * (1 - Math.abs(r) * 1.5) * f * 1.5 * m * u * k, 0.3 * m * u, 0.05 * m * u, r * 2.4 + (i % 3) * 0.4, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
    drum(ctx, X - (g.body * 0.5 + 0.12 * m) * u, topY + (0.02 + 0.1 * this.haul) * m * u, 0.17 * m * u, this.turn, this.haul > 0.4);
    water(ctx, shot, this.c);
  }
  /** The mat seen from a little above: its length along the screen, its width going back. */
  mat(ctx, X, y, L, B, th, a, set) {
    const bx = B * 0.42;
    const by = B * 0.3;
    const at = (p, q) => [X - L / 2 + p * L + q * bx - bx / 2, y - q * by + by * 0.35];
    const quad = (p0, q0, p1, q1) => {
      ctx.beginPath();
      ctx.moveTo(...at(p0, q0));
      ctx.lineTo(...at(p1, q0));
      ctx.lineTo(...at(p1, q1));
      ctx.lineTo(...at(p0, q1));
      ctx.closePath();
    };
    const [x0, y0] = at(0, 0);
    ctx.fillStyle = "#6f4d20";
    ctx.fillRect(x0, y0 - 1, L, th);
    quad(0, 0, 1, 1);
    ctx.fillStyle = "#2f4f4c";
    ctx.fill();
    // How much of the frame is woven: what the student ordered, over what the frame holds.
    let cover = 1;
    if (!a.A) {
      const real = (a.a * a.b) / 1e6;
      cover = Math.min(1, set.A / MICRO / real);
      const cells = (a.a / cell(a.a)) * (a.b / cell(a.b));
      cover = Math.min(cover, set.p / cells);
    }
    quad(0, 0, cover, 1);
    ctx.fillStyle = "#d8b062";
    ctx.fill();
    ctx.strokeStyle = "rgba(90,58,20,.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 14; i++) {
      if (i / 14 > cover) break;
      ctx.moveTo(...at(i / 14, 0));
      ctx.lineTo(...at(i / 14, 1));
    }
    for (let i = 1; i < 5; i++) {
      ctx.moveTo(...at(0, i / 5));
      ctx.lineTo(...at(cover, i / 5));
    }
    ctx.stroke();
    quad(0, 0, 1, 1);
    ctx.strokeStyle = CANE.ink;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = CANE.tone;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  rocks(ctx, w, shot) {
    const g = shot.g;
    for (const [x, s] of [[g.C * 0.46, 1], [g.C * 0.58, 0.8]]) {
      const X = shot.X(x);
      const y = shot.G - 26;
      const r = 0.44 * shot.u * s;
      ctx.fillStyle = mix("#6e7f74", this.c.deep, 0.3);
      ctx.beginPath();
      ctx.moveTo(X - r, y + 10);
      ctx.quadraticCurveTo(X - r * 0.8, y - r * 1.2, X, y - r * 1.25);
      ctx.quadraticCurveTo(X + r * 0.9, y - r, X + r, y + 10);
      ctx.fill();
      ctx.fillStyle = alpha("#ffe9b8", 0.5);
      ctx.beginPath();
      ctx.moveTo(X - r * 0.8, y - r * 0.3);
      ctx.quadraticCurveTo(X - r * 0.6, y - r * 1.1, X, y - r * 1.2);
      ctx.quadraticCurveTo(X - r * 0.4, y - r * 0.8, X - r * 0.8, y - r * 0.3);
      ctx.fill();
    }
  }

  // ---------- the small things ----------
  /** Where a float hangs: as high as the head reaches when the neck is stretched. */
  floatY(_w, shot) {
    return Math.max(shot.mode === "wide" ? 104 : 42, (this.deckY ?? shot.G - 200) - 1.5 * shot.g.u * shot.u);
  }
  gulls(ctx, w, shot, t) {
    if (w.phase !== "ride" && w.phase !== "won") return;
    const come = motion.calm ? 1 : inOut(clamp01((t - this.hop) / 1.3));
    this.gy ??= this.floatY(w, shot);
    for (let i = 0; i < w.floats.length; i++) {
      const f = w.floats[i];
      if (f.got) continue;
      const x = shot.X(f.x) + (1 - come) * 90;
      const fy = this.gy - 6 - (1 - come) * 130 + (motion.calm ? 0 : Math.sin(t * 2 + i * 2) * 3);
      const flap = motion.calm ? 0.3 : Math.sin(t * 7 + i * 1.7);
      ctx.strokeStyle = "rgba(60,40,20,.7)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, fy - 26);
      ctx.lineTo(x, fy);
      ctx.stroke();
      ctx.fillStyle = "#fbf4e2";
      ctx.beginPath();
      ctx.ellipse(x - 1, fy - 29, 9, 4, 0.1, 0, TAU);
      ctx.moveTo(x - 4, fy - 31);
      ctx.quadraticCurveTo(x - 12, fy - 38 - flap * 8, x - 23, fy - 33 - flap * 11);
      ctx.quadraticCurveTo(x - 10, fy - 30 - flap * 5, x + 3, fy - 28);
      ctx.moveTo(x - 1, fy - 31);
      ctx.quadraticCurveTo(x + 9, fy - 39 - flap * 8, x + 21, fy - 34 - flap * 11);
      ctx.quadraticCurveTo(x + 9, fy - 31 - flap * 5, x - 3, fy - 28);
      ctx.fill();
      ctx.fillStyle = "#e0a53a";
      ctx.fillRect(x + 8, fy - 31, 5, 2);
      bauble(ctx, x, fy + 6, 8, i);
    }
  }

  /** Wren on foot or on the deck; beside a calf, the crab does the work. */
  people(ctx, w, shot, o) {
    const g = shot.g;
    const calf = g.u !== 1;
    const size = calf ? 0.36 * g.u * shot.u : 0.3 * shot.u;
    const riding = (w.phase === "ride" || w.phase === "won" || (w.phase === "over" && w.act.k === "strides")) && o.deck;
    let x = shot.X(w.p.x);
    let y = shot.G + 3;
    if (riding) {
      const k = motion.calm ? 1 : clamp01((this.now - this.hop) / 0.7);
      x = lerp(x, o.deck.x, inOut(k));
      y = lerp(y, o.deck.y, inOut(k)) - Math.sin(k * Math.PI) * 60;
      const hx = x + (calf ? 4 : 12);
      const hy = y - (calf ? size * 0.5 : 0.8 * shot.u) + this.haul * 8;
      ctx.strokeStyle = "#f0dcae";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + 16, (hy + o.deck.drumY) / 2, o.deck.drumX, o.deck.drumY);
      ctx.stroke();
    }
    const mood = w.phase === "won" ? "celebrate" : w.phase === "over" && w.t > 20 ? "worry" : riding && this.haul > 0.4 ? "operate" : "";
    if (calf) crab(ctx, x, y, size, this.now, { walk: Math.abs(w.p.vx) > 1e-5 || this.haul > 0.4, up: mood === "celebrate", face: w.p.face });
    else {
      drawWren(ctx, { x, y, face: riding ? 1 : w.p.face, vx: riding ? 0 : w.p.vx * shot.u * 1.5, vy: 0, ground: true, t: this.now, scale: this.wrenScale(shot), pose: riding && mood === "celebrate" && this.haul > 0.4 ? "operate" : mood });
      if (this.crabX === null) this.crabX = g.bench + 0.8;
      crab(ctx, shot.X(this.crabX), shot.G + 9, size, this.now, { up: w.phase === "won" || (w.res?.key === "whyRest" && w.phase === "over"), face: 1, held: w.res?.key === "whyRest" && w.phase === "over" });
    }
  }
  wrenScale(shot) {
    return Math.round(Math.max(0.34, (1.45 * shot.u) / 100) * 50) / 50;
  }

  bench(ctx, w, shot) {
    const g = shot.g;
    const u = g.u * shot.u;
    const s = bake.get(`bench${Math.round(u)}x${w.act.k}`, 1.7 * u, 1.9 * u, (c) => {
      const y = 1.86 * u;
      const top = y - 0.72 * u;
      // Cane standing in a crate behind the table.
      const segs = [];
      for (let i = 0; i < 7; i++) segs.push((0.2 + i * 0.06) * u, top + 0.2 * u, (0.12 + i * 0.09) * u, (0.1 + ((i * 0.37) % 0.4)) * u);
      canes(c, segs, Math.max(2.4, 0.05 * u));
      canes(c, [0.22 * u, y, 0.32 * u, top, 0.5 * u, y, 0.36 * u, top, 1.2 * u, y, 1.34 * u, top, 1.5 * u, y, 1.38 * u, top], Math.max(2.6, 0.06 * u), true);
      c.fillStyle = "#8d6238";
      c.fillRect(0.12 * u, top - 0.06 * u, 1.46 * u, 0.12 * u);
      c.fillStyle = "#e8bb78";
      c.fillRect(0.12 * u, top - 0.06 * u, 1.46 * u, 0.04 * u);
      const kind = w.act.k;
      if (kind === "strides") {
        c.fillStyle = "#c9932f";
        c.beginPath();
        c.arc(0.95 * u, top - 0.26 * u, 0.2 * u, 0, TAU);
        c.fill();
        c.strokeStyle = CANE.ink;
        c.lineWidth = 2;
        c.setLineDash([4, 4]);
        c.stroke();
        c.setLineDash([]);
      } else if (kind === "mat") {
        c.strokeStyle = CANE.ink;
        c.lineWidth = 3;
        c.fillStyle = "#d8b062";
        c.beginPath();
        c.rect(0.72 * u, top - 0.5 * u, 0.6 * u, 0.42 * u);
        c.fill();
        c.stroke();
      } else
        for (let i = 0; i < 3; i++) {
          c.fillStyle = DYES[i];
          c.fillRect((0.62 + i * 0.3) * u, top - 0.18 * u, 0.25 * u, 0.13 * u);
          canes(c, [(0.65 + i * 0.3) * u, top - 0.2 * u, (0.84 + i * 0.3) * u, top - 0.2 * u], 3);
        }
    });
    ctx.drawImage(s.img, shot.X(g.bench) - 0.85 * u, shot.G - 1.86 * u + 2, s.w, s.h);
    if (w.phase === "walk" && !motion.calm) {
      // A pennant over the bench waves until it is used.
      const x = shot.X(g.bench) + 0.72 * u;
      const y = shot.G - 1.9 * u;
      canes(ctx, [x, shot.G - 0.7 * u, x, y], 2.4);
      ctx.fillStyle = "#c9603c";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 12, y + 2 + Math.sin(this.now * 4) * 3, x + 25, y + 9 + Math.sin(this.now * 4 + 1) * 3);
      ctx.lineTo(x, y + 15);
      ctx.fill();
    }
  }

  /** Lengths printed in the scene: only the ones the task gives. */
  marks(ctx, w, shot, g) {
    const a = w.act;
    const s = shot;
    const y = s.G + (s.g.D ? s.g.D * s.u + 20 : 54);
    const m = (v) => `${v} ${g.t("m")}`;
    if (a.k === "strides") dim(ctx, s.X(0), s.X(s.g.C), y, m(metres(a.C)));
    if (a.k === "strides" && w.phase !== "walk") dim(ctx, s.X(0), s.X(a.S / 1000), s.G + 25, m(metres(a.S)), true);
    if (a.depth) {
      const x = s.X(s.g.C * 0.78);
      upright(ctx, x, s.G, s.Y(-s.g.D), `${a.depth} ${g.t("cm")}`);
    }
    if (a.A) dim(ctx, s.X(s.g.C * 0.46), s.X(s.g.C * 0.46) + (a.ga / 1000) * s.u, s.Y(-s.g.D) + 20, g.t("gap", { ga: metres(a.ga), gb: metres(a.gb) }));
  }

  /** The tide creeps in over a miss, ready to take the cane. */
  tide(ctx, w, shot) {
    const k = clamp01((w.t - 80) / 200);
    if (!k) return;
    const y = shot.G + 6 - k * 9;
    ctx.fillStyle = alpha(this.c.sea, 0.45);
    ctx.beginPath();
    ctx.moveTo(0, shot.G + 13);
    for (let x = 0; x <= shot.W + 20; x += 20) ctx.lineTo(x, y + Math.sin(x / 40 + (motion.calm ? 0 : this.now * 2)) * 2);
    ctx.lineTo(shot.W + 20, shot.G + 13);
    ctx.fill();
  }

  /** Creatures from finished levels graze along the horizon. */
  herd(ctx, shot, n, t) {
    const y = shot.G - Math.min(150, shot.G * 0.37) + 20;
    for (let i = 0; i < n; i++) {
      const s = small(i);
      const k = 0.8 + ((i * 0.37) % 0.5);
      const x = (((i * 0.618 + 0.32) % 1) * 0.9 + 0.05) * shot.W + (motion.calm ? 0 : Math.sin(t * 0.09 + i * 2) * 14);
      ctx.drawImage(s.img, x - (s.w * k) / 2, y - s.h * k + (i % 3) * 5, s.w * k, s.h * k);
    }
  }

  // ---------- title and ending ----------
  titlePage(ctx, shot, t) {
    if (!motion.low) shimmer(ctx, shot, this.c, motion.calm ? 0 : t);
    this.herd(ctx, shot, 5, t);
    const u = shot.H / 7.6;
    const walk = (x, y, k, seed, move, wren) => this.walker(ctx, shot, { x, y, u: u * k, seed, travel: motion.calm ? 0.2 : move, t, wren });
    walk(shot.W * 0.86, shot.G - 44, 0.42, 3, t * 0.35, false);
    const x = shot.W * (shot.mode === "stack" ? 0.47 : 0.24);
    walk(x, shot.G + 12, 1, 1, 0.42, true);
    walk(x + 2.0 * u, shot.G + 20, 0.24, 2, t * 0.3, false);
    const s = nearGrass(shot.W, this.c);
    ctx.drawImage(s.img, 0, shot.H - s.h + 20, s.w, s.h);
  }
  walker(ctx, shot, o) {
    const leg = 2.3;
    const d = this.beast(ctx, { ...shot, u: o.u }, {
      px: o.x, x: 0, flat: o.y, body: 2.5, hull: 0.8, head: this.heads[o.seed], travel: o.travel, hf: leg * 0.95, hr: leg * 0.95,
      front: [leg, leg, leg], back: [leg, leg, leg], joints: [0.25, 0.75], drum: { r: 0.2, wet: false },
      look: { t: o.t, mood: o.mood || "glad", dye: o.seed % 4, seed: o.seed, floats: 3 + (o.seed % 3), lookX: 0.5, lookY: -0.1 },
    });
    if (o.wren) drawWren(ctx, { x: d.x, y: d.y, face: 1, vx: 0, vy: 0, ground: true, t: o.t, scale: Math.round(o.u * 1.45 * 0.5) / 50, pose: o.pose || "" });
    return d;
  }
  ending(ctx, w, shot, t) {
    const s = w.phase === "gone" ? 6.5 : w.t / 60;
    if (!motion.low) shimmer(ctx, shot, this.c, motion.calm ? 0 : t);
    const u0 = shot.H / 8.6;
    const go = motion.calm ? 3 : s;
    // Far to near, slow to quick: one for every level, the calves between the last ones.
    for (let i = 0; i < 12; i++) {
      const z = i / 11;
      const calf = i === 8 || i === 10;
      const k = (0.2 + 0.62 * z * z) * (calf ? 0.34 : 1);
      const y = lerp(shot.G - Math.min(140, shot.G * 0.34), shot.G + 16, z ** 1.3);
      const x = shot.W * (((i * 0.618 + 0.1) % 1) * 1.05 - 0.36) * (i === 11 ? 0 : 1) + go * (0.55 + 0.3 * z) * k * u0 * (calf ? 2.4 : 1) + (i === 11 ? shot.W * 0.2 : 0);
      this.walker(ctx, shot, { x, y, u: u0 * k, seed: i % 14, travel: go * 0.8, t, wren: i === 11, pose: "celebrate" });
    }
    ctx.fillStyle = alpha("#fff3cf", 0.3 * clamp01((s - 4) / 2.5));
    ctx.fillRect(0, 0, shot.W, shot.H);
    const g = nearGrass(shot.W, this.c);
    ctx.drawImage(g.img, 0, shot.H - g.h + 26, g.w, g.h);
  }
}

const lerp = (a, b, k) => a + (b - a) * k;
const cell = (mm) => (mm % 1000 === 0 ? 1000 : mm % 100 === 0 ? 100 : mm % 10 === 0 ? 10 : 1);
const rise = (w) => (w.phase === "walk" ? 0 : w.phase === "stand" ? (motion.calm ? 1 : inOut(clamp01(w.t / (UP * 0.8)))) : 1);

/** Foot of a walking leg around its hip, in metres: planted for two thirds of the time. */
function pace(travel, stride, off) {
  if (!stride) return { x: 0, lift: 0 };
  const cycle = stride / 0.66;
  const p = (((travel / cycle + off) % 1) + 1) % 1;
  if (p < 0.66) return { x: stride * (0.5 - p / 0.66), lift: 0 };
  const k = inOut((p - 0.66) / 0.34);
  return { x: stride * (k - 0.5), lift: Math.sin(k * Math.PI) * stride * 0.34 * Math.min(1, travel * 8) };
}

/** Metres of cane in every front leg after the deals, one leg at a time, and in the mill's back legs. */
export function legLengths(a, set) {
  const last = set.deals.at(-1);
  const lens = Array(set.n || 0).fill(0);
  set.deals.forEach((d, i) => {
    let left = d === last ? Math.min(d.have, d.load ?? d.have) : d.have;
    for (let k = 0; k < lens.length; k++) {
      const got = Math.min(d.each, left);
      left -= got;
      lens[k] += (got * a.sizes[i]) / 100;
    }
  });
  return { front: lens, back: set.card === null ? 0 : Math.min(60, set.card / 100) };
}

function pole(ctx, x, y, len, a, u) {
  canes(ctx, [x, y, x + len * Math.cos(a), y + len * Math.sin(a)], Math.max(5, 0.1 * u));
  ctx.fillStyle = "#2b6f6b";
  for (let m = 1; m * u < len; m++) ctx.fillRect(x + m * u - 1.4, y - 3.6, 2.8, 7.2);
}
function label(ctx, text, x, y) {
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = "rgba(9,32,44,.86)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 11, w, 22, 7);
  ctx.fill();
  ctx.fillStyle = "#fff4d6";
  ctx.fillText(text, x, y + 1);
}
function dim(ctx, a, b, y, text, side) {
  ctx.strokeStyle = "#fff4d6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a, y - 6);
  ctx.lineTo(a, y + 6);
  ctx.moveTo(a, y);
  ctx.lineTo(b, y);
  ctx.moveTo(b, y - 6);
  ctx.lineTo(b, y + 6);
  ctx.stroke();
  const wide = b - a > 74;
  label(ctx, text, side && !wide ? b + 38 : (a + b) / 2, y);
}
function upright(ctx, x, y0, y1, text) {
  ctx.strokeStyle = "#fff4d6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y0);
  ctx.lineTo(x + 6, y0);
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.moveTo(x - 6, y1);
  ctx.lineTo(x + 6, y1);
  ctx.stroke();
  label(ctx, text, x, (y0 + y1) / 2);
}

export function crab(ctx, x, y, s, t, o = {}) {
  const k = s / 30;
  const w = o.walk && !motion.calm ? Math.sin(t * 16) : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * (o.face || 1), k);
  ctx.strokeStyle = "#8a3f22";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 3; i++)
    for (const d of [-1, 1]) {
      ctx.moveTo(d * 10, -9);
      ctx.lineTo(d * (17 + i * 4), -11 + i * 2);
      ctx.lineTo(d * (19 + i * 4) + w * (i % 2 ? 2 : -2), 0);
    }
  ctx.stroke();
  const arm = o.up ? -30 : -15;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(d * 11, -13);
    ctx.lineTo(d * 21, arm + 6);
  }
  ctx.stroke();
  if (o.held) canes(ctx, [-16, arm - 4, 18, arm - 4], 4);
  ctx.fillStyle = "#d9704a";
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(d * 21, arm + 7);
    ctx.arc(d * 21, arm, 6.4, -1.2, 4.4);
  }
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -12, 15, 9.6, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#8a3f22";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "#f2a27a";
  ctx.beginPath();
  ctx.ellipse(-4, -16, 7, 3, -0.2, 0, TAU);
  ctx.fill();
  for (const d of [-5, 5]) {
    ctx.fillStyle = "#fffdf0";
    ctx.beginPath();
    ctx.arc(d, -23, 4.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#17324d";
    ctx.beginPath();
    ctx.arc(d + 1.2, -23, 2.1, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** One far creature as a small picture. */
function small(i) {
  return bake.get(`small${i % 4}`, 74, 58, (g) => {
    g.globalAlpha = 0.82;
    const segs = [];
    for (let k = 0; k < 6; k++) segs.push(16 + k * 6.4, 30, 14 + k * 7 + (k % 2) * 2, 57);
    canes(g, segs, 1.7, true);
    g.fillStyle = "#a87f45";
    g.beginPath();
    g.moveTo(8, 20);
    g.quadraticCurveTo(30, 26, 54, 18);
    g.quadraticCurveTo(52, 34, 38, 34);
    g.quadraticCurveTo(12, 35, 8, 20);
    g.fill();
    g.fillStyle = DYES[i % 4];
    g.fillRect(17, 25, 9, 7);
    g.fillRect(33, 24, 9, 7);
    canes(g, [52, 21, 59, 10], 2, true);
    g.fillStyle = "#c49a58";
    g.beginPath();
    g.ellipse(63, 9, 7, 4, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#d8f2e6";
    g.beginPath();
    g.arc(59, 5, 2.8, 0, TAU);
    g.fill();
    g.fillStyle = DYES[(i + 1) % 4];
    g.beginPath();
    g.moveTo(56, 6);
    g.lineTo(47, 0);
    g.lineTo(55, 1);
    g.fill();
  });
}
