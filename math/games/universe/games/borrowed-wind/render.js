// Borrowed Wind — the picture. One scale for everything: a foot is `u` units, a link is a
// third of a foot, a perch at 48 links stands 48 links above the quay. The camera only
// moves and zooms. Nothing here writes the world.

import { bakeScale } from "../../runtime/materials.js";
import { clamp01, ease, inOut } from "../../runtime/feel.js";
import { LabelField } from "../../runtime/labels.js";
import { hasGrid, isBuilt, isClimb, isRocky, needsPlumb } from "./acts.js";
import { bruma, gull, plume } from "./bruma.js";
import { drawSail, hangChain, heap, rail, ring, spar } from "./cloth.js";
import { ft } from "./math.js";
import { FLY, height, MOUTH, RIG, stageOf } from "./rules.js";
import { sails } from "./shapes.js";
import * as S from "./scenery.js";

const TAU = Math.PI * 2;
/** Feet per link. */
const LINK = 1 / 3;
const U0 = 20;
const FLYING = new Set(["fly", "land", "flock"]);
const lerp = (a, b, k) => a + (b - a) * k;

export class Stage {
  constructor() {
    this.labels = new LabelField(30);
    this.v = { u: 20, x0: 400, y0: 420 };
    this.key = "";
    this.grips = [];
    this.signs = [];
  }

  /** Where the sail stands and how big a foot is, for the act as it is set. */
  target(w, set, o) {
    const act = w.acts[w.i];
    const list = sails(act, set);
    const wide = o.mode !== "stack";
    const pad = (wide ? 116 : 58) + o.low;
    const card = isRocky(act);
    const top = wide ? 74 : card ? 176 : 26;
    let [x0, x1, y1] = [0, 0, 0];
    for (const s of list) {
      x0 = Math.min(x0, s.box.x0 + s.at);
      x1 = Math.max(x1, s.reach || 0, s.box.x1 + s.at);
      y1 = Math.max(y1, s.box.y1);
    }
    const run = w.phase !== "set" && w.run;
    const flat = act.key === "poleRoof" && o.mode === "side";
    const cx = flat ? o.W * 0.34 : o.mode === "wide" ? o.W * 0.44 : o.W * 0.5;
    const half = (o.mode === "wide" ? o.W * (act.key === "poleRoof" ? 0.215 : card ? 0.27 : 0.4) : o.W * (flat ? 0.27 : 0.43)) - (wide ? 20 : 8);
    const ux = half / Math.max(3, -x0 + 0.6, x1 + 0.6);
    let u = Math.min(wide ? 23 : 22, (o.H - pad - top) / (RIG + y1 + 0.4), ux);
    let y0 = o.H - pad;
    if (run) {
      // Everything a run needs is in view: the heap, the chain, the perch and the rock above.
      const high = isClimb(act) ? Math.max(act.at, act.at2 || 0, Math.min(400, ...run.res.stages.map((s) => s.at))) : Math.max(...run.res.sails.map((s) => Math.min(s.n, s.lift)));
      const tall = high * LINK + RIG + y1 + (isRocky(act) ? 2.4 : 0.8);
      const z = Math.max(...list.map((_, i) => height(run, run.res.sails ? i : 0, 0)));
      const past = run.res.stages ? Math.max(...run.res.stages.map((s) => s.at)) * LINK + RIG + y1 + 0.8 : 0;
      const floor = o.H - (wide ? 96 : 34);
      const roomy = floor - (wide ? 70 : 20);
      y0 = floor;
      u = Math.min(u, Math.max(8.2, roomy / Math.max(tall, past)));
      const sail = (z * LINK + RIG + y1 + 0.8) * u;
      const name = stageOf(run);
      if (name !== "up" && name !== "cloud" && name !== "fall") y0 = Math.max(y0, sail + (wide ? 70 : 20));
    }
    let x = cx;
    if (o.done) {
      if (wide) x = o.W * 0.27;
      else y0 -= o.H * 0.2;
      u = Math.min(u, wide ? 14 : 12);
    }
    return { u, x0: x, y0, list };
  }

  draw(ctx, w, desk, t, dt, o) {
    const act = w.acts[w.i];
    const run = w.phase === "set" ? null : w.run;
    const name = stageOf(run);
    const c = o.tones;
    this.o = o;
    this.t = t;
    o.busy = !!run;
    const set = run ? { ...run.set, lean: run.lean } : desk.act === act || desk.act ? desk.shown : { lean: 0 };
    const key = `${w.level}|${w.i}|${o.W}|${o.H}`;
    const goal = this.target(w, set, o);
    const v = this.v;
    if (key !== this.key || o.calm) {
      this.key = key;
      Object.assign(v, { u: goal.u, x0: goal.x0, y0: goal.y0 });
    } else if (!o.frozen) {
      const k = ease(run ? 3.4 : 4.6, dt);
      v.u += (goal.u - v.u) * k;
      v.x0 += (goal.x0 - v.x0) * k;
      v.y0 += (goal.y0 - v.y0) * k;
      // Close enough is there: a picture that stands still can be copied whole.
      if (Math.abs(goal.u - v.u) < 0.01 && Math.abs(goal.x0 - v.x0) + Math.abs(goal.y0 - v.y0) < 0.3) Object.assign(v, { u: goal.u, x0: goal.x0, y0: goal.y0 });
    }
    this.grips.length = 0;
    this.signs.length = 0;
    this.labels.begin(6, o.mode === "stack" ? 6 : 66, o.W - 6, o.H - 8);
    if (FLYING.has(name)) return this.flight(ctx, w, act, run, name, c, o);

    const [name1, n] = run ? run.plan[run.k] : ["", 1];
    const k = run ? clamp01((run.s + o.frac) / n) : 0;
    const climb = isClimb(act);
    const dx = name1 === "free" ? k * 40 : 0;
    const at = `${v.u}|${v.x0}|${v.y0}|${act.key}|${act.b}`;
    // Rock with an opening moves behind the quay; everything else there can lie on the stones' picture.
    const whole = !isRocky(act);
    // Two pictures: the far world, which never moves with the view, and the same with the stones on it.
    const far = `${dx}|${c.L}|${o.home}`;
    const stones = (g) => {
      if (climb) this.pillars(g, act, c);
      this.ground(g, act, c, o, climb);
    };
    const back = (g) => this.still(g, "far", far, o, (q) => this.world(q, act, c, o, dx));
    if (whole && !run && this.stands(at + far)) this.still(ctx, "near", at + far, o, (g) => (back(g), stones(g)));
    else {
      back(ctx);
      if (whole) stones(ctx);
    }
    this.birds(ctx, o, o.H * 0.6);
    if (!whole) this.pillars(ctx, act, c);
    if (climb) this.rocks(ctx, w, act, run, name, k, c, o);
    if (!whole) this.ground(ctx, act, c, o, climb);

    // A cord has been pulled: one part is rolled away, or more panels are open.
    const two = run && act.at2 && (name === "fold" || name === "move" || (run.k > run.plan.findIndex((p) => p[0] === "fold") && run.plan.some((p) => p[0] === "fold")));
    const roll = two ? (name === "fold" ? inOut(k) : 1) : 0;
    let shown = set;
    if (act.key === "panels" && (run ? roll > 0.5 : desk.sel === "m")) shown = { ...set, stage: 1 };
    // The short edge goes up into the slot: the sail is turned over, and lifts the same.
    if (act.key === "trapRoutes" && run?.res.way) shown = { ...set, p: set.q, q: set.p };
    const list = sails(act, shown);
    const rolled = two && run.res.stages[1].open !== undefined && act.key !== "panels" ? 1 - run.res.stages[1].open : -1;

    const side = act.at2 ? -1 : 1;
    let hopX = 0;
    let hopY = 0;
    if (name === "hop" || name === "cheer" || (w.phase === "over" && climb)) {
      const q = name === "hop" ? inOut(k) : 1;
      hopX = side * 3.7 * q;
      hopY = Math.sin(q * Math.PI) * 1.1;
    }
    const jolt = name === "bump" && !o.calm ? Math.sin(k * 26) * 0.12 * (1 - k) : 0;
    const rock = name === "rock" && !o.calm ? Math.sin(k * 14) * 0.1 : 0;
    const sway = run && !o.calm ? run.sway * 0.7 + Math.sin(t * 1.3) * 0.12 : 0;


    list.forEach((s, i) => {
      const z = run ? height(run, run.res.sails ? i : 0, o.frac) : 0;
      const res = run?.res.sails?.[i];
      const lost = res?.d < 0;
      const X = v.x0 + (s.at + hopX + (z > 0 ? sway + jolt : 0)) * v.u + (name === "free" ? k * k * 60 : 0);
      const Y = v.y0 - (z * LINK + hopY + rock) * v.u;
      const gone = name === "cloud" || (name === "fall" && k < 0.2);
      const l = v.u * LINK;
      // Chain: what is in the air hangs, what is not lies in a heap.
      const gx = v.x0 + s.at * v.u;
      const all = res ? res.n : Math.max(150, Math.ceil(z) + 40);
      const up = Math.min(all, Math.ceil(z));
      if (run && name !== "") {
        heap(ctx, gx, v.y0 + l * 0.2, Math.max(0, all - up), l);
        if (!gone && up > 0) hangChain(ctx, X, Y, up, l, o.calm ? 0 : sway * 0.35 + (z > 0 ? 0.25 : 0), lost ? 1e9 : v.y0 - l * 0.4);
      } else if (climb) heap(ctx, gx - 3.4 * v.u, v.y0 + l * 0.2, 60, l);
      const pose = !run ? "stand" : name === "sulk" || name === "drip" ? (z > 0.5 ? "hang" : "sulk") : name === "cheer" || (climb && w.phase === "over") ? "cheer" : z > 0.4 ? "hang" : "stand";
      const mood = name === "cheer" ? "glad" : name === "sulk" || name === "drip" || name === "up" ? "worried" : "";
      const wet = name === "drip" ? 1 - k * 0.5 : name === "fall" ? 0.8 : 0;
      if (!gone) {
        this.rig(ctx, s, X, Y, act, run);
        ctx.save();
        ctx.translate(X, Y - RIG * v.u);
        const tense = run && z > 0 && name === "rise" ? 1 : 0;
        drawSail(ctx, s, { u: v.u, t, calm: o.calm, plain: o.plain, grid: hasGrid(act), cut: run ? 0 : desk.cut, rolled, roll, strain: tense, warm: o.warm });
        ctx.restore();
        if (!run) this.measure(ctx, s, X, Y - RIG * v.u, act, desk, o);
        else if (name === "sulk" || name === "drip" || name === "judge") this.lengths(ctx, s, X, Y - RIG * v.u, act, run.set, shown);
        ctx.save();
        ctx.translate(X, Y);
        bruma(ctx, v.u, { pose, t, calm: o.calm, tilt: sway * 0.12, mood, wet, kin: i, plumes: i ? 0 : o.plumes });
        ctx.restore();
        if (s.join) this.friend(ctx, X + 3.5 * v.u, Y, pose);
      }
      if (res && (name === "sulk" || name === "drip") && s.box) this.labels.add(ctx, o.say("linksUp", { n: res.n }), gx + (z > 0.5 ? 3.2 : 5.4) * v.u + (z > 0.5 ? 0 : 30), v.y0 - 24, o.type, "#ffe9b8", "#f2c566");
      if (!run && !climb) this.hauled(ctx, act, s, desk, i, o);
    });
    if (run?.res.sails?.some((s) => s.d < 0)) this.clouds(ctx, name === "rise" ? k : name === "drip" ? 1 - k * 3 : name === "fill" || name === "sulk" ? 0 : 1, o, c);
    this.tib(ctx, act, o, climb);
    if (!run && isRocky(act)) this.card(ctx, act, set, desk, o);
    // Signs on the rock give way to the lengths on the sail.
    for (const [text, x, y, edge] of this.signs) this.labels.add(ctx, text, x, y, o.type, "#fffaf0", edge);
    this.labels.draw(ctx);
    if (name === "free") this.veil(ctx, clamp01((k - 0.55) / 0.45), o, c);
  }

  /* ---------- the place ---------- */
  /** What stands still is painted once and then copied: `key` names everything it depends on. */
  /** Has the view been in this place for two frames? */
  stands(key) {
    const same = key === this.placeKey;
    this.placeKey = key;
    return same;
  }
  still(ctx, id, key, o, paint) {
    const k = bakeScale();
    this.plates ||= {};
    const p = (this.plates[id] ||= { c: document.createElement("canvas"), last: "", key: "", size: "", w: 1, h: 1 });
    const size = `${o.W}|${o.H}`;
    const same = p.last === key;
    p.last = key;
    // The stage was made less sharp in mid-flight: the picture that is there still serves until the view stands.
    const serves = p.key === key && p.size === size && (p.k === k || o.busy);
    if (!serves) {
      // Moving: straight onto the view. Standing for a second frame: onto the plate.
      if (!same && id === "far") return paint(ctx);
      const [w, h] = [Math.ceil(o.W * k), Math.ceil(o.H * k)];
      if (p.c.width !== w || p.c.height !== h) Object.assign(p.c, { width: w, height: h });
      Object.assign(p, { key, k, size, w: w / k, h: h / k });
      const g = p.c.getContext("2d", { alpha: false });
      g.setTransform(k, 0, 0, k, 0, 0);
      paint(g);
    }
    ctx.drawImage(p.c, 0, 0, p.w, p.h);
  }
  world(ctx, act, c, o, dx) {
    const hz = Math.round(o.H * 0.6);
    S.put(ctx, S.sky(o.W, o.H, c), 0, 0);
    this.tiles(ctx, S.stacks(1, c, 0), 0.62, hz + 14, dx * 0.2 + 300, o);
    S.put(ctx, S.sea(o.W, 340, c), 0, hz);
    this.tiles(ctx, S.stacks(0, c, o.home), 0.8, hz + 62, dx * 0.5 + 60, o);
  }
  tiles(ctx, s, k, base, dx, o) {
    const w = S.TILE * k;
    const h = 330 * k;
    let x = -(((dx % w) + w) % w);
    for (; x < o.W; x += w) ctx.drawImage(s.img, x, base - h, w, h);
  }
  birds(ctx, o, hz) {
    if (o.plain && !o.title) return;
    const t = o.calm ? 3 : this.t;
    ctx.strokeStyle = "rgba(20,60,74,.55)";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (let i = 0; i < 5 + o.home; i++) {
      const x = ((t * (7 + (i % 3)) + i * 151) % (o.W + 80)) - 40;
      const y = hz * 0.42 + Math.sin(i * 2.1) * 60 + Math.sin(t * 0.5 + i) * 5;
      const f = Math.sin(t * 4 + i) * 2.4;
      ctx.moveTo(x - 6, y - f);
      ctx.quadraticCurveTo(x - 2, y - 2 - f * 0.4, x, y);
      ctx.quadraticCurveTo(x + 2, y - 2 - f * 0.4, x + 6, y - f);
    }
    ctx.stroke();
  }
  ground(ctx, act, c, o, climb) {
    const v = this.v;
    const k = v.u / U0;
    // The loft stands on the quay, always the same size as its door needs.
    const lw = 236 * k;
    const lx = v.x0 - 20.5 * v.u;
    if (lx + lw > 0) {
      const s = S.loft(c);
      ctx.drawImage(s.img, lx, v.y0 - 296 * k, lw, 300 * k);
    }
    // Laid stone: whole lengths of quay, and one with the drop to the water at its end.
    const L = 780;
    const plain = S.quay(L, 190, L + 60, c);
    const end = S.quay(L, 190, L - 40, c);
    let x = climb ? v.x0 + (L / 2) * k : v.x0 + this.shore(act) * v.u - (L - 40) * k;
    const put = (s, at) => ctx.drawImage(s.img, 0, 0, s.img.width, s.img.height, at, v.y0 - 20 * k, s.w * k, s.h * k);
    const right = climb ? o.W : x + (L - 40) * k;
    if (v.y0 + 180 * k < o.H) {
      ctx.fillStyle = c.slateDark;
      ctx.fillRect(0, v.y0 + 170 * k, right, o.H);
    }
    if (climb) for (let q = x; q < o.W; q += L * k) put(plain, q);
    else put(end, x);
    while (x > 0) {
      x -= L * k;
      put(plain, x);
    }
  }
  /** How far the quay reaches to the right of the bird, in feet. */
  shore(act) {
    return act.key === "star" ? act.s + 4.4 : 9;
  }
  /** The stone under each perch. */
  pillars(ctx, act, c) {
    const v = this.v;
    const q = v.u / U0;
    for (const [side, at] of act.at2 ? [[-1, act.at2], [1, act.at]] : [[1, act.at]]) {
      const s = S.perchRock(150, at * LINK * U0 + 40, c);
      const x = side > 0 ? v.x0 + 2.2 * v.u : v.x0 - 2.2 * v.u - 150 * q;
      ctx.drawImage(s.img, x - 30 * q, v.y0 - at * LINK * v.u - 30 * q, s.w * q, s.h * q);
    }
  }
  /** What lives on the perches, and rock with an opening in it. */
  rocks(ctx, w, act, run, name, k, c, o) {
    const v = this.v;
    const q = v.u / U0;
    const pillar = (side, at) => {
      const x = side > 0 ? v.x0 + 2.2 * v.u : v.x0 - 2.2 * v.u - 150 * q;
      const top = v.y0 - at * LINK * v.u;
      // A pennant and a nest: somebody is waiting up here.
      const px = side > 0 ? x + 118 * q : x + 32 * q;
      spar(ctx, [px, top], [px, top - 2.6 * v.u], Math.max(2, v.u * 0.1));
      ctx.fillStyle = side > 0 ? "#e2744a" : "#1f9a95";
      ctx.beginPath();
      const f = o.calm ? 0 : Math.sin(this.t * 4) * 0.12;
      ctx.moveTo(px, top - 2.6 * v.u);
      ctx.lineTo(px + 1.5 * v.u, top - (2.2 + f) * v.u);
      ctx.lineTo(px, top - 1.8 * v.u);
      ctx.fill();
      ctx.save();
      ctx.translate(px - side * 1.2 * v.u, top);
      gull(ctx, v.u, { t: this.t, calm: o.calm, k: 0.7 });
      ctx.restore();
      if (top > 40 && top < o.H) this.signs.push([o.say("linksUp", { n: at }), x + 75 * q, top + 1.1 * v.u + 12, side > 0 ? "#e2744a" : "#1f9a95"]);
    };
    if (act.at2) pillar(-1, act.at2);
    pillar(1, act.at);
    if (!isRocky(act)) return;
    const base = act.at * LINK;
    const rk = (pts) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](v.x0 + x * v.u, v.y0 - y * v.u));
      ctx.closePath();
      S.fillRock(ctx, c, v.x0, v.y0);
      const deep = ctx.createLinearGradient(0, v.y0 - (base + 16) * v.u, 0, v.y0 - (base + MOUTH) * v.u);
      deep.addColorStop(0, S.alpha(c.slateDark, 0.92));
      deep.addColorStop(1, S.alpha(c.slateDark, 0.1));
      ctx.fillStyle = deep;
      ctx.fill();
      ctx.strokeStyle = S.alpha(c.slateLit, 0.9);
      ctx.lineWidth = 2.4;
      ctx.stroke();
    };
    const top = base + 40;
    if (act.key === "poleRoof") {
      const y = base + RIG + act.tall;
      rk([[90, y], [90, top], [-90, top], [-90, y]]);
      return;
    }
    if (act.cap) {
      const y = base + RIG + act.h - 0.25;
      const h = act.cap / 2;
      rk([[-h - 0.5, y], [-h, y + 0.3], [-h, y + 2], [h, y + 2], [h, y + 0.3], [h + 0.5, y], [90, y], [90, top], [-90, top], [-90, y]]);
      return;
    }
    // Chimney and shelf are one rock; Bruma goes up under the opening that suits the sail.
    const D = act.wide / 2 + 13;
    const way = run ? run.res.way : 0;
    const m = run ? (name === "fill" ? inOut(k) : 1) : 0;
    const X = -way * D * m;
    const h = act.wide / 2;
    const roof = base + RIG + act.tall;
    rk([[X - 90, base + MOUTH], [X - h, base + MOUTH], [X - h, top], [X - 90, top]]);
    rk([[X + h, top], [X + h, base + MOUTH], [X + h + 1.6, base + MOUTH], [X + h + 1.6, roof], [X + 90, roof], [X + 90, top]]);
  }
  /** Low cloud comes over when there is too little chain; `k`: how much of it. */
  clouds(ctx, k, o, c) {
    if (k <= 0) return;
    const Y = (o.mode === "stack" ? 10 : 60) - (1 - Math.min(1, k)) * 180;
    const s = S.bake.get(`cloud${c.L}`, 360, 170, (g) => {
      const r = S.dice(12);
      for (let i = 0; i < 46; i++) {
        const [x, yy, q] = [180 + (r() - 0.5) * 250, 90 + (r() - 0.5) * 60, 26 + r() * 32];
        const f = g.createRadialGradient(x - q * 0.3, yy - q * 0.4, 2, x, yy, q);
        f.addColorStop(0, "rgba(255,252,240,.75)");
        f.addColorStop(0.6, "rgba(222,232,220,.4)");
        f.addColorStop(1, "rgba(170,196,196,0)");
        g.fillStyle = f;
        g.fillRect(x - q, yy - q, q * 2, q * 2);
      }
    });
    for (let i = -1; i < 3; i++) ctx.drawImage(s.img, this.v.x0 - 330 + i * 190, Y - 100 + (i % 2) * 30, 420, 220);
  }
  /** Lines from the sail to the harness, and to the quay while it stands. */
  rig(ctx, s, X, Y, act, run) {
    const { u } = this.v;
    const [a, b] = s.hang;
    ctx.lineCap = "round";
    const draw = (w, tone) => {
      ctx.strokeStyle = tone;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (const [x, h] of [[a, -1.35], [b, 1.35]]) {
        ctx.moveTo(X + x * u, Y - RIG * u);
        ctx.lineTo(X + h * u, Y - 3 * u);
      }
      if (s.yard) {
        ctx.moveTo(X + s.box.x0 * u, Y - RIG * u);
        ctx.lineTo(X + s.box.x1 * u, Y - RIG * u);
      }
      ctx.stroke();
    };
    draw(3.6, "rgba(40,24,12,.75)");
    draw(1.6, "#f0d59c");
    if (!run) {
      ctx.strokeStyle = "rgba(70,44,22,.7)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (const x of [a, b]) {
        ctx.moveTo(X + x * u, Y - RIG * u);
        ctx.lineTo(X + x * u * 1.06, Y);
      }
      ctx.stroke();
      for (const x of [a, b]) ring(ctx, X + x * u * 1.06, Y - 2, 5);
    }
  }
  /** The bird who shares a sail or steers the other boat. */
  friend(ctx, x, y, pose) {
    ctx.save();
    ctx.translate(x, y);
    bruma(ctx, this.v.u * 0.78, { pose, t: this.t + 1.3, calm: this.o.calm, plumes: 0, kin: 1 });
    ctx.restore();
  }
  tib(ctx, act, o, climb) {
    const v = this.v;
    const x = v.x0 + (climb ? -4.9 : this.shore(act) - 1.3) * v.u;
    ctx.save();
    ctx.translate(x, v.y0 - (climb ? 0 : 1 * v.u));
    gull(ctx, v.u, { t: this.t, calm: o.calm, tib: 1, k: 0.95 });
    ctx.restore();
  }
  /** The chain hauled so far: tens on pegs, the rest in one strand. */
  hauled(ctx, act, s, desk, i, o) {
    const v = this.v;
    const n = desk.set.n ?? act.at;
    const l = 8;
    const room = Math.min(o.W * 0.36, 300);
    const x1 = v.x0 + (s.at - 1.9) * v.u;
    const x0 = Math.max(16, x1 - room);
    const y = v.y0 - 62;
    spar(ctx, [x0 - 6, v.y0], [x0 - 6, y - 4], 5);
    spar(ctx, [x1, v.y0], [x1, y - 4], 5);
    spar(ctx, [x0 - 12, y - 4], [x1 + 6, y - 4], 6);
    if (n) rail(ctx, x1 - 12, y, n, l, x1 - x0 - 14);
    if (isBuilt(act)) this.labels.add(ctx, o.say("linksUp", { n }), (x0 + x1) / 2, y - 22, o.type, "#ffe9b8", "#f2c566");
    else this.grips.push({ f: "n", x: (x0 + x1) / 2, y: y + 26, sx: (x0 + x1) / 2, sy: y + 24, w: (x1 - x0) / 2 + 10, h: 40, chain: 1 });
  }

  /* ---------- lengths, plumb line, grips ---------- */
  tagAt(ctx, a, b, side, text, X, Y, at = 0.5, tone = "#fffaf0", edge = "#c9932f") {
    const { u } = this.v;
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const d = Math.hypot(dx, dy) || 1;
    const off = this.o.type * 1.15;
    const wide = Math.abs(dy / d) * (text.length * this.o.type * 0.2);
    const x = X + (a[0] + dx * at) * u + (-dy / d) * side * (off + wide);
    const y = Y - (a[1] + dy * at) * u - (dx / d) * side * off;
    this.labels.add(ctx, text, x, y, this.o.type, tone, edge);
  }
  lengths(ctx, s, X, Y, act, set, shown) {
    const { o } = this;
    const num = (e) => (e.f && set[shown === set ? e.f : e.f] !== undefined ? ft(shown[e.f]) : e.text);
    const unit = (n) => o.say("ftN", { n });
    for (const e of s.edges) this.tagAt(ctx, e.a, e.b, e.side, unit(num(e)), X, Y, !s.wheel && !s.wheels && e.side < 0 && !e.a[1] && !e.b[1] && e.b[0] - e.a[0] > 3 ? 0.24 : 0.5, "#fffaf0", e.k === "slant" ? "#e2744a" : "#c9932f");
    for (const p of s.plumb || []) this.drop(ctx, p.a, p.b, unit(num(p)), X, Y);
    for (const p of s.spokes || (s.spoke ? [s.spoke] : [])) this.drop(ctx, p.a, p.b, o.say("about", { n: o.say("ftN", { n: p.text }) }), X, Y);
    if (s.drop && s.drop.y > 0.01 && (!needsPlumb(act) || o.plumb)) {
      const d = s.drop;
      const x = d.x0 + (d.x1 - d.x0) * 0.3;
      this.drop(ctx, [x, d.y], [x, 0], unit(num({ f: d.f, text: String(Math.round(d.y * 10) / 10) })), X, Y, s.hang, needsPlumb(act));
    }
  }
  /** A plumb line: straight down, with its right angle. */
  drop(ctx, a, b, text, X, Y, foot, bob) {
    const { u } = this.v;
    const [ax, ay, bx, by] = [X + a[0] * u, Y - a[1] * u, X + b[0] * u, Y - b[1] * u];
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    if (foot && (b[0] < foot[0] || b[0] > foot[1])) ctx.lineTo(X + (b[0] < foot[0] ? foot[0] : foot[1]) * u, by);
    if (Math.abs(ax - bx) < 1) {
      ctx.moveTo(bx + 9, by);
      ctx.lineTo(bx + 9, by - 9);
      ctx.lineTo(bx, by - 9);
    }
    ctx.strokeStyle = "rgba(255,250,235,.85)";
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.setLineDash([7, 4]);
    ctx.strokeStyle = "#0b5f60";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.setLineDash([]);
    if (bob) {
      ctx.fillStyle = "#c9932f";
      ctx.beginPath();
      ctx.moveTo(bx - 7, by - 16);
      ctx.lineTo(bx + 7, by - 16);
      ctx.lineTo(bx, by);
      ctx.fill();
    }
    this.labels.add(ctx, text, (ax + bx) / 2 + text.length * 2, (ay + by) / 2, this.o.type, "#d9f3ea", "#1f9a95");
  }
  measure(ctx, s, X, Y, act, desk, o) {
    const { u } = this.v;
    if (s.ghost) {
      ctx.beginPath();
      s.ghost.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](X + x * u, Y - y * u));
      ctx.closePath();
      ctx.fillStyle = "rgba(255,250,235,.16)";
      ctx.fill();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(20,66,80,.65)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (s.frame) this.labels.add(ctx, o.say("frame", { a: act.pw, b: act.ph }), X + s.frame[0] * u - o.type * 3.4, Y - (s.frame[1] + s.frame[3]) * u - o.type * 0.7, o.type, "#d9f3ea", "#1f9a95");
    for (const g of s.grips) {
      const [x, y] = [X + g.x * u, Y - g.y * u];
      this.grips.push({ ...g, sx: x, sy: y, w: 30, h: 30 });
      this.labels.reserve(x, y, 26, 26);
    }
    this.lengths(ctx, s, X, Y, act, desk.set, desk.set);
    for (const g of this.grips) if (!g.chain) this.grip(ctx, g, desk.sel === g.f, o);
  }
  grip(ctx, g, on, o) {
    const r = 14 + (on && !o.calm ? Math.sin(this.t * 4) * 1.2 : 0);
    ring(ctx, g.sx, g.sy, r);
    ctx.strokeStyle = on ? "#fffaf0" : "rgba(70,44,10,.9)";
    ctx.lineWidth = on ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(g.sx, g.sy, r + 1.5, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = "#5a3a10";
    const tri = (dx, dy) => {
      const [x, y] = [g.sx + dx * 8.4, g.sy + dy * 8.4];
      ctx.beginPath();
      ctx.moveTo(x + dx * 4, y + dy * 4);
      ctx.lineTo(x - dy * 4 - dx * 2, y + dx * 4 - dy * 2);
      ctx.lineTo(x + dy * 4 - dx * 2, y - dx * 4 - dy * 2);
      ctx.fill();
    };
    if (g.ax === "y" || g.lean) (tri(0, 1), tri(0, -1));
    if (g.ax === "x" || g.lean) (tri(1, 0), tri(-1, 0));
  }

  /** The two openings with the sail as it stands now, on one scale. */
  card(ctx, act, set, desk, o) {
    const wide = o.mode !== "stack";
    const w = wide ? 312 : Math.min(484, o.W - 12);
    const h = wide ? 176 : 156;
    const x = wide ? o.W - w - 10 : (o.W - w) / 2;
    const y = wide ? 78 : 6;
    ctx.fillStyle = "rgba(8,34,46,.94)";
    S.rr(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = "#c9932f";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    const s = sails(act, desk.shown)[0];
    const tall = Math.max(s.box.y1, act.tall || act.h) + 1.6;
    const cells = act.wide ? 2 : 1;
    const cw = w / cells;
    const k = Math.min(9, (h - 34) / (tall + 1), (cw - 20) / Math.max(s.box.x1 - s.box.x0 + 0.5, act.wide || act.cap || act.beam, 8));
    const rock = (pts) => {
      ctx.beginPath();
      pts.forEach(([px, py], i) => ctx[i ? "lineTo" : "moveTo"](px, py));
      ctx.closePath();
      S.fillRock(ctx, o.tones, x, y);
      ctx.strokeStyle = "#a9bfae";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };
    const sail = (cx, by, flip) => {
      const mid = (s.box.x0 + s.box.x1) / 2;
      ctx.beginPath();
      for (const q of s.parts) q.p.forEach(([a, b], i) => ctx[i ? "lineTo" : "moveTo"](cx + (a - mid) * k, by - (flip ? act.h - b : b) * k));
      ctx.fillStyle = "rgba(246,230,196,.92)";
      ctx.fill();
      ctx.strokeStyle = "#e2744a";
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    const text = (str, tx, ty, tone = "#ffe9b8") => {
      ctx.font = `700 ${o.type}px "Atkinson Hyperlegible", system-ui, sans-serif`;
      ctx.textAlign = "center";
      // A narrow plan leaves out the unit: the goal above it gives the same number with "ft".
      if (ctx.measureText(str).width > cw - 6) str = str.replace(/ \p{L}+$/u, "");
      ctx.textBaseline = "alphabetic";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(4,24,34,.9)";
      ctx.strokeText(str, tx, ty);
      ctx.fillStyle = tone;
      ctx.fillText(str, tx, ty);
    };
    const foot = y + h - 26;
    ctx.save();
    S.rr(ctx, x + 2, y + 2, w - 4, h - 4, 11);
    ctx.clip();
    const unit = (n) => o.say("ftN", { n });
    if (act.key === "poleRoof") {
      const ry = foot - act.tall * k;
      sail(x + cw / 2, foot, 0);
      rock([[x, y], [x + w, y], [x + w, ry], [x, ry]]);
      text(`${o.say("roof")}: ${unit(act.tall)}`, x + cw / 2, y + h - 8);
    } else if (act.cap) {
      const cx = x + cw / 2;
      const g = (act.cap / 2) * k;
      const ry = foot - act.h * k + 0.25 * k;
      const flip = desk.set.q > act.cap * 10 && desk.set.p <= act.cap * 10;
      rock([[x, y], [x + w, y], [x + w, ry], [cx + g, ry], [cx + g, ry - 22], [cx - g, ry - 22], [cx - g, ry], [x, ry]]);
      sail(cx, foot, flip);
      text(`${o.say("slot")}: ${unit(act.cap)}`, cx, ry - 28);
    } else {
      const c1 = x + cw / 2;
      const c2 = x + cw * 1.5;
      const g = (act.wide / 2) * k;
      sail(c1, foot, 0);
      rock([[x, y], [c1 - g, y], [c1 - g, foot], [x, foot]]);
      rock([[c1 + g, y], [x + cw, y], [x + cw, foot], [c1 + g, foot]]);
      text(`${o.say("chimney")}: ${unit(act.wide)}`, c1, y + h - 8);
      const ry = foot - act.tall * k;
      sail(c2, foot, 0);
      rock([[x + cw, y], [x + w, y], [x + w, ry], [x + cw, ry]]);
      text(`${o.say("shelf")}: ${unit(act.tall)}`, c2, y + h - 8);
      ctx.fillStyle = "#c9932f";
      ctx.fillRect(x + cw - 1, y, 2.4, h);
    }
    ctx.restore();
    this.labels.reserve(x + w / 2, y + h / 2, w, h);
  }

  /* ---------- the flight over the gap ---------- */
  flight(ctx, w, act, run, name, c, o) {
    const f = run.fly;
    const H = o.H / 540;
    const [, n] = run.plan[run.k];
    const k = clamp01((run.s + o.frac) / n);
    const landK = name === "land" ? inOut(k) : name === "flock" ? 1 : 0;
    const list = sails(act, run.set);
    const tall = Math.max(...list.map((s) => s.box.y1)) + RIG;
    const wide = Math.max(...list.map((s) => s.box.x1 - s.box.x0));
    const u = Math.min(15, 200 / tall, (o.W * 0.42) / wide);
    this.v.u = u;
    const fx = f.x + (name === "fly" ? f.vx * o.frac : 0);
    const hz = o.H * 0.6 - (f.y - 260) * 0.06;
    this.still(ctx, "far", `air|${fx}|${hz}|${c.L}|${o.home}`, o, (g) => {
      S.put(g, S.sky(o.W, o.H, c), 0, 0);
      this.tiles(g, S.stacks(1, c, 0), 0.62, hz + 14, fx * 0.12 + 300, o);
      S.put(g, S.sea(o.W, 340, c), 0, hz);
      if (o.H - hz > 338) {
        g.fillStyle = c.seaDeep;
        g.fillRect(0, hz + 338, o.W, o.H);
      }
      this.tiles(g, S.stacks(0, c, o.home), 1, hz + 96, fx * 0.42 + 60, o);
    });
    // Light running over the water: the speed is felt here.
    if (!o.calm) {
      ctx.fillStyle = S.alpha(c.glint, 0.45);
      for (let i = 0; i < 16; i++) {
        const y = hz + 110 + (i % 8) * ((o.H - hz - 110) / 8);
        const v = 0.6 + ((y - hz) / (o.H - hz)) * 1.1;
        const x = o.W - ((fx * v + i * 173) % (o.W + 160));
        ctx.fillRect(x, y, 40 + (i % 5) * 16, 1.4 + (i % 8) * 0.25);
      }
    }
    // Beside the last card Bruma keeps the free side of the picture.
    const bx = o.W * (o.mode === "stack" ? 0.36 : 0.33) - (o.done && o.mode !== "stack" ? 196 : 0);
    const len = act.key === "star" ? FLY.last : FLY.len;
    const ground = 402 * H;
    const sx = bx + 150 + (len - fx) * 1;
    if (sx < o.W + 40) {
      const s = S.shore(Math.max(560, Math.round(o.W * 0.86)), 260, c);
      ctx.drawImage(s.img, sx - 40 - landK * 0, ground - 60, s.w, s.h);
    }
    for (const q of f.items) {
      const x = bx + (q.x - fx);
      if (q.hit || x < -40 || x > o.W + 40) continue;
      this.thing(ctx, q, x, q.y * H, o);
    }
    // Birds of the flock ride along on the last water, each on a sail of its own.
    if (act.key === "star") this.flock(ctx, fx / len, name === "flock" ? k : landK * 0.01, bx, sx, ground, o, landK);
    const x = bx + landK * 196;
    const y = lerp((f.y + (name === "fly" ? f.vy * o.frac : 0)) * H, ground, landK) + Math.sin(landK * Math.PI) * -34;
    list.forEach((s, i) => {
      const [X, Y] = [x - i * u * 7.5, y + (i ? 26 * (1 - landK) : 0)];
      const tilt = name === "fly" ? Math.max(-0.2, Math.min(0.2, f.vy * 0.035)) : 0;
      ctx.save();
      ctx.translate(X, Y);
      ctx.rotate(o.calm ? 0 : tilt);
      const l = u * LINK;
      if (landK < 1) hangChain(ctx, 0, 0, Math.min(run.res.sails[i].n, 60), l, -1.2 * (1 - landK), o.H - Y);
      else heap(ctx, -u * 2.4, 0, Math.min(90, run.res.sails[i].n), l);
      this.rig(ctx, s, 0, 0, act, run);
      ctx.save();
      ctx.translate(0, -RIG * u);
      drawSail(ctx, s, { u, t: this.t, calm: o.calm, plain: o.plain, strain: name === "fly" ? 0.7 : 0, warm: o.warm });
      let g = 0;
      for (const q of f.items) {
        if (!q.hit || i) continue;
        if (q.type === "gull") {
          ctx.save();
          ctx.translate((s.box.x0 + 1.2 + g * 2) * u, -s.box.y1 * u + (g % 2) * 6);
          gull(ctx, u, { t: this.t + g, calm: o.calm, k: 0.75 });
          ctx.restore();
          g++;
        } else if (q.type === "wash") this.wash(ctx, s.hang[1] * u, 0, o);
      }
      ctx.restore();
      bruma(ctx, u, { pose: landK < 0.92 ? "fly" : "cheer", t: this.t + i, calm: o.calm, mood: landK > 0.9 ? "glad" : "", kin: i, plumes: i ? 0 : o.plumes });
      ctx.restore();
      if (s.join) this.friend(ctx, X + 3.5 * u, Y, "fly");
    });
    // Feathers caught flutter past the shoulder for a moment.
    for (const q of f.items) {
      const age = (run.s - q.hit) / 40;
      if (name !== "fly" || !q.hit || age > 1 || q.type !== "plume") continue;
      ctx.save();
      ctx.translate(x - 20 - age * 30, y - 70 - age * 60);
      ctx.rotate(age * 5);
      ctx.scale(13 * (1 - age * 0.6), 13 * (1 - age * 0.6));
      plume(ctx, q.x);
      ctx.restore();
    }
    if (name === "fly" && run.s < 26) this.veil(ctx, 1 - (run.s + o.frac) / 26, o, c);
    this.labels.draw(ctx);
  }
  thing(ctx, q, x, y, o) {
    const t = o.calm ? 0 : this.t;
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 2 + q.x) * 6);
    if (q.type === "plume") {
      ctx.fillStyle = "rgba(255,248,220,.35)";
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, TAU);
      ctx.fill();
      ctx.rotate(Math.sin(t * 1.6 + q.x) * 0.6);
      ctx.scale(16, 16);
      plume(ctx, q.x);
    } else if (q.type === "gull") gull(ctx, 17, { t, calm: o.calm, fly: 1, seed: q.x });
    else this.wash(ctx, 0, -20, o);
    ctx.restore();
  }
  wash(ctx, x, y, o) {
    const f = o.calm ? 0 : Math.sin(this.t * 6) * 4;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ["#e2744a", "#fbf1d9", "#1f9a95"][i];
      ctx.beginPath();
      ctx.moveTo(x - 28 + i * 20, y);
      ctx.lineTo(x - 10 + i * 20, y);
      ctx.lineTo(x - 9 + i * 20 - f, y + 26);
      ctx.lineTo(x - 25 + i * 20 - f, y + 24);
      ctx.fill();
    }
  }
  /** Everyone comes in to land around Bruma. `k` runs through the last seven seconds. */
  flock(ctx, far, k, bx, sx, ground, o, landed) {
    const u = o.mode === "stack" ? 8.5 : 10;
    const n = o.mode === "stack" ? 7 : 11;
    const tones = ["#e2744a", "#fbf1d9", "#1f9a95", "#f0c268", "#8fc7b6"];
    const kinds = ["slant", "torn", "trapCross", "house", "wheel"];
    for (let i = 0; i < n; i++) {
      const near = clamp01((far - 0.35 - (i % 5) * 0.06) / 0.4);
      if (!near) continue;
      const come = clamp01(k * 1.7 - 0.1 - i * 0.07);
      const e = inOut(come);
      const hx = o.W * (0.06 + ((i * 0.37) % 0.86));
      const hy = ground * (0.26 + ((i * 0.29) % 0.42));
      const t = o.calm ? 0 : this.t;
      const tx = sx + 50 + ((i * 61) % (o.W - sx - 40));
      const x = lerp(lerp(-80 - i * 20, hx, inOut(near)) + Math.sin(t + i) * 8, Math.max(sx + 24, tx), e);
      const y = lerp(hy + Math.sin(t * 1.4 + i * 2) * 9, ground + (i % 3) * 3, e) - Math.sin(e * Math.PI) * 40;
      const s = sails({ ...FRIENDS[kinds[i % 5]] }, { n: 0, lean: 0 })[0];
      ctx.save();
      ctx.translate(x, y);
      const fold = 1 - clamp01(come * 3 - 2);
      if (fold > 0.02) {
        this.v.u = u;
        ctx.globalAlpha = Math.min(1, near * 2);
        ctx.beginPath();
        for (const q of s.parts) {
          q.p.forEach(([a, b], j) => ctx[j ? "lineTo" : "moveTo"](a * u, -(RIG + b * fold) * u));
          ctx.closePath();
        }
        ctx.fillStyle = tones[i % 5];
        ctx.fill();
        ctx.strokeStyle = "rgba(60,34,16,.8)";
        ctx.lineWidth = 2;
        ctx.stroke();
        this.rig(ctx, s, 0, 0, act0, 1);
      }
      bruma(ctx, u * (0.66 + (i % 3) * 0.12), { pose: come < 0.95 ? "fly" : "cheer", t: t + i * 0.7, calm: o.calm, mood: come > 0.95 ? "glad" : "", kin: 1 + (i % 3), plumes: i % 4 });
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    if (landed && k > 0.3 && !o.calm)
      for (let i = 0; i < 18; i++) {
        const q = (this.t * 0.16 + i * 0.13) % 1;
        ctx.save();
        ctx.translate((i * 97 + Math.sin(this.t + i) * 30) % o.W, q * o.H);
        ctx.rotate(this.t * 1.4 + i);
        ctx.scale(9, 9);
        plume(ctx, i);
        ctx.restore();
      }
  }
  veil(ctx, a, o, c) {
    if (a <= 0) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = c.haze;
    ctx.fillRect(0, 0, o.W, o.H);
    ctx.globalAlpha = 1;
  }

  /** The title: Bruma under a borrowed sail, over the water, with the village behind. */
  title(ctx, t, o, x, y, u) {
    this.o = o;
    this.t = t;
    const c = o.tones;
    const d = o.calm ? 0 : t * 26;
    const hz = o.H * 0.6;
    S.put(ctx, S.sky(o.W, o.H, c), 0, 0);
    this.tiles(ctx, S.stacks(1, c, 0), 0.62, hz + 14, d * 0.2 + 300, o);
    S.put(ctx, S.sea(o.W, 340, c), 0, hz);
    this.tiles(ctx, S.stacks(0, c, 14), 1, hz + 96, d + 60, o);
    this.v.u = u;
    const s = sails(FRIENDS.title, { lean: 0 })[0];
    const b = o.calm ? 0 : Math.sin(t * 0.9);
    ctx.save();
    ctx.translate(x, y + b * 9);
    ctx.rotate(b * 0.035);
    hangChain(ctx, 0, 0, 40, u * LINK, -1.1, o.H - y);
    this.rig(ctx, s, 0, 0, act0, 1);
    ctx.save();
    ctx.translate(0, -RIG * u);
    drawSail(ctx, s, { u, t, calm: o.calm, plain: o.plain, strain: 0.4, warm: o.warm });
    ctx.restore();
    bruma(ctx, u, { pose: "fly", t, calm: o.calm, plumes: 12 });
    ctx.restore();
  }
}
const act0 = { key: "" };
const FRIENDS = {
  slant: { key: "slant", b: 6, h: 4, s: 5 },
  torn: { key: "triPole", b: 7, h: 5, s: 6 },
  trapCross: { key: "trapCross", p: 7, q: 4, h: 4 },
  house: { key: "house", w: 5, r: 3, t: 3 },
  wheel: { key: "wheel", n: 6, s: 3, a: 2.6, open: 6 },
  title: { key: "slant", b: 9, h: 6, s: 6.6 },
};
