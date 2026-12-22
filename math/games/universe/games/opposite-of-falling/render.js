// The Opposite of Falling — the picture. Reads the world, the desk (what the student
// has set) and the show's clock; writes nothing back. Every place on the line is
// drawn at its exact value times one scale, so what is seen is what is true.

import { clamp01, ease, inOut, lerp, span } from "../../runtime/feel.js";
import { pool } from "../../runtime/light.js";
import { alpha, Baker, contact, paint, putAt, rr, slab } from "../../runtime/materials.js";
import { LAP, lampOn, LEAD, litAt, ROLL, TURN, WALK } from "./rules.js";
import { barAt, CAUGHT, geo, HANG, NET, TOP, WIND } from "./geo.js";
import { neg, num, written } from "./math.js";
import { ALOFT, bow, fly, NET_Y, netX, sag, manySwings, stand, still } from "./motion.js";
import * as T from "./tent.js";
import { CATCHERS, crowded, headOf, KIND, Performer, pose, WHO } from "./troupe.js";

const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';
const CHALK = "#f7f0dc";
const GOLD = "#f2b84b";
const bake = new Baker();
const den = new Baker();
const all = [...Object.values(WHO), ...Object.values(CATCHERS)];
const SEED = { brasa: 0, tejo: 2, rana: 4, luz: 7 };

export class Stage {
  constructor() {
    this.fly = {};
    this.cat = {};
    for (const who of Object.keys(WHO)) {
      this.fly[who] = { q: new Performer(WHO[who]), p: pose() };
      this.cat[who] = { q: new Performer(who === "tejo" ? { kind: "badger", suit: "#efe0c0", trim: "#1f8f8c" } : CATCHERS[who]), p: pose() };
      this.fly[who].p.seed = SEED[who];
      this.cat[who].p.seed = SEED[who] + 1.3;
    }
    this.solo = { q: new Performer(WHO.tejo), p: pose() };
    this.solo.p.seed = 1;
    this.dim = 0.3;
    this.beams = 0;
    this.cheer = 0;
    this.seats = 6;
    this.turn = 0;
    this.last = 0;
    this.bars = {};
    this.hit = [];
    this.strip = { c: 0, span: 4 };
    this.burst = -1;
    this.house = this.housed = 0;
  }

  /** The still layers, in stage units. */
  backdrop(ctx, x = 0, y = 0) {
    const b = T.back(geo.W, geo.H, geo.floor);
    this.housed = this.house;
    if (!this.house) return slab(ctx, b, x, y);
    // Once the house lights have settled the dimmed tent is one picture: no full-size veil, frame after frame.
    const key = `${geo.W}x${geo.H}x${geo.floor}|${this.house}`;
    if (key !== this.houseKey) den.clear(); // one full-size picture at a time
    this.houseKey = key;
    slab(ctx, den.get(key, geo.W, geo.H, (g) => {
      g.drawImage(b.img, 0, 0, b.w, b.h);
      g.fillStyle = `rgba(3,20,28,${this.housed})`;
      g.fillRect(0, 0, geo.W, geo.floor - 6);
    }), x, y);
  }
  /**
   * @param {CanvasRenderingContext2D} ctx in world units
   * @param {any} w world @param {any} desk @param {number} t show clock
   * @param {any} o { ft: seconds since "Let go" (or -1), lang, calm, plain, title, sel, seats, contrast, mood }
   */
  draw(ctx, w, desk, t, o) {
    const dt = Math.min(0.05, Math.max(0, t - this.last));
    this.last = t;
    const run = w.run;
    const finale = run?.kind === "finale";
    const act = finale ? w.acts[0] : w.acts[w.i];
    const live = !!run && o.ft >= 0;
    const raw = live ? o.ft - (act.type === "rope" && !finale && !run.res.back ? ROLL : 0) : -1;
    this.o = o;
    // The lamp hands follow three flyers at most; the finale is lit from the house.
    const many = act.flyers?.length > 2;
    this.beams = finale ? 0 : many ? 1 : 3;
    crowded.on = finale || many;
    this.act = act;
    this.t = t;
    // House lights, the dark, the spot alone.
    const night = o.title ? 0.26 : finale ? 0.24 : act.dark ? 0.62 : [0.12, 0.3, 0.44][w.level % 3];
    this.dim += (night - this.dim) * (dt ? ease(3, dt) : 1);
    const won = live && run.judged && run.res.ok;
    this.cheer += ((won ? 1 : 0) - this.cheer) * ease(won ? 7 : 2, dt);
    this.seats += (o.seats - this.seats) * ease(1.5, dt);
    // (While the view slides or zooms, the plain layers are used.)
    T.crowd(ctx, Math.round(this.seats), t, this.cheer, o.calm, this.housed);
    if (!this.housed) {
      ctx.fillStyle = `rgba(3,20,28,${this.dim})`;
      ctx.fillRect(-geo.W / 2, -geo.floor, geo.W * 2, geo.floor - 6);
    }
    this.house = !o.title && Math.abs(this.dim - night) < 0.015 ? night : 0;
    this.line(ctx, act, desk, w, live, o);
    if (act.type === "spot" || act.type === "cue") {
      if (finale) this.flight(ctx, act, w, desk, raw, true, o, dt);
      else this.parade(ctx, act, w, desk, live ? o.ft : -1, o, dt);
    } else this.flight(ctx, act, w, desk, raw, live, o, dt);
    this.numbers(ctx, act, w, o, raw, finale);
    ctx.drawImage(T.valance(geo.W).img, -geo.W / 2, -geo.floor - 12, geo.W, 44);
    if (!o.title) ctx.drawImage(T.valance(geo.W).img, geo.W / 2, -geo.floor - 12, geo.W, 44);
  }

  /** A cone from the lamp in the upper left (or straight above the walking light) onto a place. */
  spot(ctx, x, y, r, a, from = -geo.W * 0.36) {
    if (a <= 0.01) return;
    const top = -geo.floor - 20;
    const b = T.beam();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, a * 0.6);
    // The baked beam is one unit tall and leans as far as the lamp is away.
    ctx.transform(1, 0, (x - from) / (y - top), 1, from, top);
    ctx.drawImage(b.img, -r * 1.25, 0, r * 2.5, y - top);
    ctx.restore();
    pool(ctx, x, -2, r * 1.5, "#ffd99a", 0.42 * a, 0.24);
  }

  /* ---------- the line ---------- */
  line(ctx, act, desk, w, live, o) {
    const { u, range, half } = geo;
    const parts = o.title ? 1 : live && w.run.set.chalk ? w.run.set.chalk : desk.chalk;
    this.parts = parts;
    ctx.strokeStyle = CHALK;
    ctx.lineCap = "round";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-half, 9);
    ctx.lineTo(half, 9);
    ctx.stroke();
    if (parts > 1 && u / parts >= 3.6) {
      ctx.strokeStyle = "rgba(247,240,220,.7)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let k = -range * parts; k <= range * parts; k++)
        if (k % parts) {
          ctx.moveTo((k / parts) * u, 9);
          ctx.lineTo((k / parts) * u, 16);
        }
      ctx.stroke();
    }
    ctx.strokeStyle = CHALK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = -range; k <= range; k++) {
      ctx.moveTo(k * u, 7);
      ctx.lineTo(k * u, range > 8 && k % 5 === 0 ? 22 : 18);
    }
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.fillRect(-1.8, 3, 3.6, 20);
    ctx.fillStyle = CHALK;
    this.text(ctx, "0", 0, 31, 18);
    if (u > 20) this.text(ctx, "1", u, 31, 18);
  }

  text(ctx, s, x, y, size, color = CHALK, align = "center") {
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  }
  /** How wide a written number is at this size; draw it when x is given. Fractions are stacked. */
  number(ctx, f, size, x, y, color = CHALK) {
    const o = written(f);
    const k = f.turns || 0;
    const small = Math.max(18, size * 0.64);
    ctx.font = `700 ${size}px ${FONT}`;
    const main = "−(".repeat(k) + o.sign + o.whole + ")".repeat(k);
    const a = main ? ctx.measureText(main).width : 0;
    let b = 0;
    if (o.top) {
      ctx.font = `700 ${small}px ${FONT}`;
      b = Math.max(ctx.measureText(o.top).width, ctx.measureText(o.bottom).width) + 4;
    }
    const gap = a && b ? 3 : 0;
    const W = a + gap + b;
    if (x === undefined) return W;
    const x0 = x - W / 2;
    if (main) this.text(ctx, main, x0, y, size, color, "left");
    // Each minus outside the brackets lights up as its swing crosses 0.
    for (let i = 0; i < (k && f.used); i++) this.text(ctx, "−", x0 + ctx.measureText("−(".repeat(k - 1 - i)).width, y, size, GOLD, "left");
    if (o.top) {
      const cx = x0 + a + gap + b / 2;
      this.text(ctx, o.top, cx, y - small * 0.55, small, color);
      this.text(ctx, o.bottom, cx, y + small * 0.6, small, color);
      ctx.fillRect(cx - b / 2, y - 1, b, 2);
    }
    return W;
  }

  /** After a landing that worked, both places are written on the line. */
  numbers(ctx, act, w, o, t, finale) {
    const run = w.run;
    if (o.title || !run?.judged || !run.res.ok || finale) return;
    // Zero and one are always written, so other numbers keep clear of them.
    const used = [[geo.u, 8]];
    const mark = (f, k) => {
      const x = num(f) * geo.u;
      pool(ctx, x, 8, 26, "#ffd27a", 0.8 * k, 0.5);
      if (f.n === 0 || (Math.abs(x - geo.u) < 1 && geo.u > 20)) return;
      const half = this.number(ctx, f, 18) / 2 + 3;
      if (used.some((q) => Math.abs(q[0] - x) < q[1] + half) || Math.abs(x) < half + 7) return;
      used.push([x, half]);
      this.number(ctx, f, 18, x, written(f).top ? 37 : 31, "#ffe39a");
    };
    if (act.type === "fly") {
      // The student's own places first, where there is not room for all.
      act.flyers.map((_, i) => i).reverse().forEach((i) => {
        const c = act.flyers[i];
        const r = run.res.flyers[i];
        const as = c.start?.as;
        mark({ ...r.start, as }, 1);
        mark({ ...neg(r.start), as }, 1);
      });
    } else if (act.target) mark(act.target, 1);
  }

  /* ---------- who is where, before and during a flight ---------- */
  flyers(act, w, desk, live) {
    if (live) return w.run.res.flyers;
    if (act.type === "rope") return [{ who: "brasa", start: { n: 0, d: 1 }, cat: act.target ? neg(act.target) : null, roll: 1 }];
    return act.flyers.map((f) => {
      const id = `bar-${f.who}`;
      const own = f.call === "cat" || f.call === "back";
      return { who: f.who, id: desk.at[id] ? id : "", start: f.start, cat: neg(f.start || { n: 0, d: 1 }), catId: desk.at[`cat-${f.who}`] ? `cat-${f.who}` : "", unseen: act.dark && (own || f.call === "given"), away: act.wait || (act.dark && f.call === "given") };
    });
  }

  flight(ctx, act, w, desk, raw, live, o, dt) {
    const g = geo;
    const finale = w.run?.kind === "finale";
    const list = this.flyers(act, w, desk, live);
    const s = g.s * sizeOf(act);
    this.lift(list, live ? raw : -1, s);
    const wide = Math.min(g.half * 0.72, 330);
    let deep = 0;
    let at = 0;
    for (const f of list)
      if (live && !f.caught && !w.run.res.back) {
        const x = netX(clampV(num(f.start)) * (f.back % 2 ? -1 : 1));
        const q = raw - f.back * LAP - NET;
        if (q > 0 && !o.calm) {
          deep = sag(q);
          at = x;
        }
      }
    T.net(ctx, NET_Y, at, deep, act.outside ? num(act.outside) * g.u : wide);
    this.props(ctx, act, w, desk, raw, live, o, dt);

    // Catchers first, flyers over them; arms close over whoever is held.
    const held = [];
    this.order.forEach((i) => {
      const f = list[i];
      const c = this.flyerPose(ctx, act, w, desk, f, raw, live, o);
      const up = this.up[i];
      if (up) {
        ctx.save();
        ctx.translate(0, -up);
        this.catcher(ctx, act, w, desk, f, i, c, list, held, raw, live, o, s, finale);
        ctx.restore();
        T.tub(ctx, c.catX, up);
      } else this.catcher(ctx, act, w, desk, f, i, c, list, held, raw, live, o, s, finale);
    });
    list.forEach((f, i) => {
      const c = this.fly[f.who];
      const up = this.up[i] * (raw > TOP ? inOut(span(raw, TOP, CAUGHT)) : 0);
      if (up) {
        ctx.save();
        ctx.translate(0, -up);
      }
      if (c.seen && !c.done) this.flyer(ctx, c, live, o);
      if (held[i]) held[i][0].draw(ctx, held[i][1], "arm");
      if (up) ctx.restore();
    });
    if (live && raw > 0 && !o.calm && !o.plain) this.dust(ctx, list, raw);
  }

  /** Neighbours on close marks: every second one is lifted on a tub at the back, so all faces show. */
  lift(list, raw, s) {
    this.up = list.map(() => 0);
    this.order = list.map((_, i) => i);
    if (raw < 0 || list.length < 3) return;
    const k = inOut(span(raw, 0, 0.5)) * 40 * s;
    const row = this.order.slice().sort((a, b) => num(list[a].cat) - num(list[b].cat));
    for (let j = 1; j < row.length; j++)
      if (!this.up[row[j - 1]] && (num(list[row[j]].cat) - num(list[row[j - 1]].cat)) * geo.u < 52 * s) this.up[row[j]] = k || 0.01;
    this.order.sort((a, b) => (this.up[b] ? 1 : 0) - (this.up[a] ? 1 : 0));
  }

  /** The finale has eight on stage: whoever is only waiting, or only waving, is one picture that hops. */
  still(ctx, key, x, w, h, hop, draw) {
    const b = bake.get(`fin-${key}`, w * 2, h + 10, (g) => {
      g.translate(w - x, h);
      draw(g);
    });
    ctx.drawImage(b.img, x - w, -h - hop, b.w, b.h);
  }

  catcher(ctx, act, w, desk, f, i, c, list, held, raw, live, o, s, finale) {
      const g = geo;
      const m = list.length > 1 || finale ? this.cat[f.who] : this.solo;
      const p = m.p;
      p.t = this.t;
      p.s = s * 1.1;
      let cv = f.catId ? desk.x(f.catId) : f.cat ? num(f.cat) : null;
      if (live && act.traps?.some((q) => q.n === num(f.cat) * q.d)) c.hole = 1;
      if (cv === null) return;
      const lost = Math.abs(cv) > g.range + 0.4;
      if (lost) cv = Math.sign(cv) * (g.range + 0.75);
      c.catX = cv * g.u;
      if (!live && f.away) return;
      const lap = f.back ? raw - f.back * LAP : raw;
      const tt = live ? (o.calm ? still(lap, f.caught) : f.back && lap < WIND ? Math.min(raw, TOP - 0.6) : lap) : -1;
      CATCH.caught = f.caught;
      CATCH.from = num(f.start || f.cat) * (f.back % 2 ? -1 : 1) < 0 ? -1 : 1;
      stand(p, m.q.k, c.catX, tt, c.p, CATCH);
      if (lost) {
        // Outside the tent wall: a lantern, and someone holding it.
        ctx.save();
        ctx.globalAlpha = 0.5;
        m.q.draw(ctx, p);
        ctx.restore();
        pool(ctx, c.catX - Math.sign(cv) * 16, -56 + Math.sin(this.t * 2) * 3, 34, "#ffcf7a", 0.95);
        return;
      }
      contact(ctx, c.catX, 0, 26 * s, 0.5);
      if (finale && ((raw > i * 0.06 && raw < TOP - 0.5) || raw > ALOFT + 0.6 + i * 0.12)) {
        const aloft = raw > TOP;
        const hop = o.calm ? 0 : aloft ? Math.abs(Math.sin((raw - ALOFT - 0.6 - i * 0.12) * 5)) * 7 : 0;
        this.still(ctx, `${aloft ? "up" : "wait"}-${f.who}-${Math.round(c.catX)}-${s.toFixed(2)}`, c.catX, 90, aloft ? 230 : 130, hop, (q) => {
          if (aloft) c.q.draw(q, c.p);
          m.q.draw(q, p);
        });
        if (aloft) c.done = 1;
        return;
      }
      if (c.hole && live) {
        const h = T_(raw, 0.35, 0.62);
        const up = T_(raw, 1.5, 1.9);
        const dy = (inOut(h) - inOut(up) * 0.72) * 120 * s;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-g.W, -900, g.W * 2, 897);
        ctx.clip();
        for (const k of ["y", "h1y", "h2y", "f1y", "f2y"]) p[k] += dy;
        p.mood = up > 0.5 ? "joy" : "wow";
        m.q.draw(ctx, p);
        ctx.restore();
        return;
      }
      if (f.caught && live && tt > ALOFT) {
        this.flyer(ctx, c, live, o);
        c.done = 1;
      } else if (f.caught && live && tt > CAUGHT - 0.05) held[i] = [m.q, p];
      m.q.draw(ctx, p, held[i] ? "back" : "");
      if (list.length > 1 && !finale && !(live && w.run.judged && w.run.res.ok)) this.badge(ctx, f.who, c.catX, 0);
  }

  flyer(ctx, c, live, o) {
    if ((this.dim > 0.4 && this.beams-- > 0) || o.title) this.spot(ctx, c.p.x, Math.min(-8, c.p.y + 50), 46, live ? 0.9 : 0.55);
    c.q.draw(ctx, c.p);
  }

  /** Works out one flyer's bar and body, and draws the ladder and the ropes. */
  flyerPose(ctx, act, w, desk, f, raw, live, o) {
    const g = geo;
    const c = this.fly[f.who];
    const p = c.p;
    const k = c.q.k;
    p.t = this.t;
    p.s = g.s * sizeOf(act);
    c.hole = c.done = 0;
    c.seen = !(f.unseen && !live);
    let v = f.id ? desk.x(f.id) : num(f.start || { n: 0, d: 1 });
    v = clampV(v);
    let t = raw;
    let sink = 0;
    if (act.type === "rope" && w.run?.kind !== "finale") {
      // The ladder rolls out as the drum pays rope.
      const back = live && w.run.res.back;
      const roll = live && !back ? inOut(clamp01((raw + ROLL) / (ROLL - 0.1))) : 0;
      if (raw < 0) v *= o.calm ? (roll ? 1 : 0) : roll;
      if (back) t = -1;
      if (!live) this.turn += (num(desk.rope || { n: 0, d: 1 }) * 1.1 - this.turn) * 0.2;
      else this.turn = back ? -Math.sin(clamp01(raw / 0.5) * Math.PI) * 0.8 : num(w.run.set.rope) * 1.1 * (1 - roll);
    }
    const shake = live && w.run.res.flyers[0].sink && raw < WIND ? Math.sin(raw * 30) * 2 * span(raw, 0.1, 0.5) : 0;
    if (shake) sink = 12 * span(raw, 0.2, 0.6);
    const tuck = live ? w.run.tuck / 6 : 0;
    const opt = { caught: f.caught, tuck };
    const caughtAt = v === 0 && f.caught;
    if (live && o.calm) t = f.back ? calmLaps(raw, f) : still(raw, f.caught);
    const b = f.back && live ? manySwings(p, k, v, t, opt, f.back, TURN) : fly(p, k, v, t, opt);
    if (caughtAt && t < TOP) p.mood = t < 0 ? "calm" : "joy";
    // Ladder: under the place the flyer stands, a little behind the bar.
    const d = v > 0 ? 1 : -1;
    barAt(HERE, v);
    const lx = HERE.x + d * 24 * p.s;
    const ly = Math.min(-16, HERE.y + (k.torso + 26 + k.leg * 1.94) * p.s + 4);
    if (c.seen) {
      T.ladder(ctx, lx + shake, ly + sink);
      T.rope(ctx, b, live && t > WIND ? 0 : 0.6, false);
      if (!live || t < WIND) this.plumb(ctx, HERE.x, HERE.y);
      if (sink) p.y += sink;
      if (live && f.back === undefined) p.mood = "calm";
    } else T.rope(ctx, barAt(HERE, 0), 0, true);
    this.bars[f.who] = lx;
    return c;
  }

  /** A plumb line from the bar to its exact mark. */
  plumb(ctx, x, y) {
    ctx.strokeStyle = "rgba(242,184,75,.75)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash(DASH);
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x, 3);
    ctx.stroke();
    ctx.setLineDash(NONE);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(x - 6, -5);
    ctx.lineTo(x + 6, -5);
    ctx.lineTo(x, 8);
    ctx.fill();
  }

  /** Sawdust and light lift as somebody passes 0. */
  dust(ctx, list, t) {
    const q = t - (WIND + 0.86);
    if (q < 0 || q > 0.9 || !list.some((f) => f.start.n)) return;
    ctx.fillStyle = "#f6dfae";
    for (let i = 0; i < 14; i++) {
      const a = ((i * 137) % 100) / 100;
      ctx.globalAlpha = (1 - q / 0.9) * 0.6;
      const x = (a - 0.5) * 150 * (0.4 + q);
      const y = -6 - Math.sin(Math.min(1, q * 1.3) * Math.PI) * (16 + ((i * 53) % 40));
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + (i % 3) * 0.8, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- hoops, traps, bells, lamps, the drum ---------- */
  props(ctx, act, w, desk, raw, live, o) {
    const g = geo;
    const t = this.t;
    if (act.key === "hoop") {
      const v = desk.x("hoop");
      const res = live ? w.run.res.flyers[0] : null;
      const x = clampV(res ? num(res.hoop) : v) * g.u;
      barAt(HERE, x / g.u);
      T.hoop(ctx, x, Math.min(-52, HERE.y + 52 * g.s), res?.burst ? T_(raw, TOP - 0.05, TOP + 0.6) : 0, 44 * g.s);
      this.hoopY = HERE.y + 52 * g.s;
    }
    if (act.traps) {
      const f = live ? w.run.res.flyers[0] : null;
      for (const q of act.traps) {
        const here = f && [f.start, f.cat].some((v) => num(v) === num(q));
        T.trapdoor(ctx, num(q) * g.u, here ? inOut(T_(raw, 0.2, 0.4)) * (1 - inOut(T_(raw, 1.9, 2.2)) * 0.6) : 0);
      }
      const h = num(act.reach);
      for (const s of [-1, 1]) {
        barAt(HERE, s * h);
        T.hoop(ctx, s * h * g.u, HERE.y + 48 * g.s, 1, 46 * g.s);
      }
    }
    if (act.type !== "rope") return;
    const rope = live ? num(w.run.set.rope) : 0;
    const when = (v) => (live && rope > 0 ? raw - (WIND + (1.72 * Math.acos(clampOne((w.run.set.side * num(v)) / rope))) / Math.PI) : -1);
    const seen = !act.dark || live;
    if (act.ring && seen) {
      act.ring.forEach((v, i) => {
        const x = num(v) * g.u;
        barAt(HERE, num(v));
        const q = live && w.run.res.touched[i] ? when(v) : -1;
        const y = Math.max(-150 * g.s, Math.min(-64, HERE.y + 60 * g.s));
        T.bell(ctx, x, y, q > 0 ? Math.exp(-q * 1.2) : 0, t);
        if (q > 0) pool(ctx, x, y, 46, "#ffd27a", Math.exp(-q * 1.6));
      });
      const q = live && w.run.res.touched[2] ? when(act.spare) : -1;
      const x = num(act.spare) * g.u;
      if (act.what === "lion") {
        T.lion(ctx, x, q > 0 ? inOut(clamp01(q / 0.5)) : 0, t);
        if (q <= 0) for (let i = 0; i < 3; i++) this.text(ctx, "z", x + (x < 0 ? 1 : -1) * (26 + i * 9), -58 - i * 13 - Math.sin(t * 2 + i) * 2, 18 + i * 2, "#d9ead8");
      } else T.glasses(ctx, x, q > 0 ? clamp01(q / 0.7) : 0);
    }
    if (act.lamps)
      act.lamps.forEach((v, i) => {
        const on = lampOn(w, i);
        if (!live && !on && w.swings === 0) return; // unlit lamps cannot be seen in the dark
        const x = num(v) * g.u;
        T.lamp(ctx, x, on, false);
        if (on) pool(ctx, x, -56, 74, "#ffd27a", 0.8 + Math.sin(t * 5 + i) * 0.05);
      });
    if (act.target && !live) {
      const x = num(act.target) * g.u;
      pool(ctx, x, 6, 30, "#ffd27a", 0.55 + Math.sin(t * 3) * 0.12, 0.6);
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(x - 9, -22);
      ctx.lineTo(x + 9, -22);
      ctx.lineTo(x, -4);
      ctx.fill();
    }
    // The drum stands at 0 and pays the same rope to either side.
    const coil = clamp01(1 - Math.abs(live ? rope * (1 - 0) : num(desk.rope || { n: 0, d: 1 })) / (g.range * 1.4));
    const F = this.fly.brasa;
    if (live && raw < WIND && rope > 0) {
      ctx.strokeStyle = "#d9b66e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -60);
      ctx.lineTo(this.bars.brasa ?? F.p.x, -18);
      ctx.stroke();
    }
    T.drum(ctx, 0, -38, this.turn, coil, 26);
  }

  /* ---------- the light goes from left to right ---------- */
  parade(ctx, act, w, desk, ft, o) {
    const g = geo;
    const live = ft >= 0;
    const res = live ? w.run.res : null;
    let q = live ? ft : -1;
    const { range } = act;
    if (act.outside) T.net(ctx, NET_Y, 0, 0, num(act.outside) * g.u);
    // The pole at 0, and the rope Tejo is tied to.
    ctx.fillStyle = "#6e4326";
    ctx.fillRect(-4, -118, 8, 117);
    ctx.fillStyle = "#e08a4d";
    for (let i = 0; i < 5; i++) ctx.fillRect(-4, -116 + i * 24, 8, 10);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(0, -121, 6, 0, 7);
    ctx.fill();
    const last = LEAD + WALK;
    let lx = lerp(-(range + 1), range + 1, (q - LEAD) / WALK) * g.u;
    if (o.calm && live) {
      // Still pictures: the light stands on one performer at a time.
      const seen = [...act.cast.map((c) => c.at), ...(res.at ? [res.at] : [])].map(num).sort((a, b) => a - b).filter((v) => litAt({ n: v * 60, d: 60 }, range) <= q);
      lx = seen.length ? seen.at(-1) * g.u : -g.half;
    }
    const people = act.cast.map((c) => ({ who: c.who, v: num(c.at), f: c.at }));
    if (act.type === "spot") {
      const v = live ? num(res.at) : desk.x("tejo");
      people.push({ who: "tejo", v: Math.abs(v) > range + 0.4 ? Math.sign(v) * (range + 0.8) : v, f: live ? res.at : null, mine: 1 });
    }
    // The tallest at the back: a frog in front of a badger still shows both faces.
    people.sort((a, b) => FRONT[a.who] - FRONT[b.who]);
    if (live && q > LEAD - 0.4) {
      const k = Math.min(span(q, LEAD - 0.4, LEAD), 1 - span(q, last, last + 0.5));
      this.spot(ctx, lx, -4, 40, 1.5 * k, lx * 0.3);
      for (const p of people) {
        const since = q - litAt(p.f, range);
        if (since > 0) this.spot(ctx, p.v * g.u, -4, 34, 0.75 * Math.min(1, since * 4), p.v * g.u * 0.3);
      }
    }
    for (const c of people) {
      const m = this.fly[c.who];
      const p = m.p;
      const x = c.v * g.u;
      const since = live ? q - litAt(c.f, range) : -1;
      p.t = this.t;
      p.s = g.s * sizeOf(act);
      const order = live ? res.order.indexOf(c.who) : -1;
      const wrong = live && res.wrote && res.wrote[order] !== c.who;
      if (since <= 0 && !c.mine) continue;
      bow(p, m.q.k, x, o.calm && since > 0 ? 0.4 : since, x > 0 ? -1 : 1, wrong || (c.mine && live && !res.ok));
      if (c.mine && act.inside) this.tether(ctx, 0, -92, x, p.y - 8, num(act.inside) * g.u, live);
      contact(ctx, x, 0, 26 * g.s, 0.5);
      if (c.mine && !live) this.spot(ctx, x, -4, 40, 0.8);
      m.q.draw(ctx, p);
      if (res?.wrote && since > 0) this.tune(ctx, x, p.y - 118 * p.s, res.wrote[order], since, !wrong);
    }
  }
  /** The rope from the pole: slack inside its length, taut and snapped short past it. */
  tether(ctx, x0, y0, x1, y1, len, live) {
    const d = Math.abs(x1 - x0);
    const over = live && d >= len;
    const ex = over ? x0 + Math.sign(x1 - x0) * len * 0.96 : x1;
    ctx.strokeStyle = over ? "#f0a068" : "#d9b66e";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + ex) / 2, y0 + 26 + Math.max(0, len - d) * 0.12, ex, y1);
    ctx.stroke();
  }
  /** What the band plays: a note with the face of whoever it is for. */
  tune(ctx, x, y, who, since, right) {
    const k = Math.min(1, since * 4);
    const yy = Math.max(-geo.floor + 150, y) - 8 * k - Math.sin(this.t * 3) * 2;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = right ? "#f4ecd8" : "#f0b48a";
    ctx.beginPath();
    ctx.arc(x, yy, 21, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 6, yy + 18);
    ctx.lineTo(x + 6, yy + 18);
    ctx.lineTo(x, yy + 29);
    ctx.fill();
    this.head(ctx, who, x - 2, yy + 2, 0.62);
    this.text(ctx, "♪", x + 24, yy - 14, 24, right ? "#ffe39a" : "#f0b48a");
    ctx.restore();
  }

  head(ctx, who, x, y, k) {
    if (!WHO[who]) return;
    const h = headOf(WHO[who].kind);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.drawImage(h.img, -34, -44, h.w, h.h);
    HEAD.t = 1;
    this.fly[who].q.face(ctx, HEAD);
    ctx.restore();
  }
  /** Which flyer a catcher is for: a small round picture at the feet. */
  badge(ctx, who, x) {
    ctx.fillStyle = "#0f3a44";
    ctx.beginPath();
    ctx.arc(x, 31, 15, 0, 7);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = CATCHERS[who]?.trim || GOLD;
    ctx.stroke();
    this.head(ctx, who, x - 2, 33, 0.42);
  }

  /* ---------- the sign with tonight's numbers ---------- */
  /** @param {any[]} cards { who | icon, v, sign, want, on } */
  sign(ctx, cards, view) {
    if (!cards.length) return;
    const wide = view !== "stack";
    const big = wide ? 26 : geo.H > 660 ? 29 : 25;
    const cells = cards.map((c) => (c.icon || c.who ? 38 : 0) + this.number(ctx, c.v, big) + (c.sign ? 20 : 0) + 18);
    const max = wide ? 640 : geo.W - 16;
    const rows = [[]];
    let sum = 0;
    cells.forEach((cw, i) => {
      if (sum + cw > max && rows.at(-1).length) {
        rows.push([]);
        sum = 0;
      }
      rows.at(-1).push(i);
      sum += cw;
    });
    const rh = 50;
    const W = Math.max(...rows.map((r) => r.reduce((a, i) => a + cells[i], 0))) + 14;
    const H = rows.length * rh + 6;
    // Sideways, the caption has the top edge to itself.
    const y0 = -geo.floor + (view === "side" ? 88 : wide ? 74 : 18);
    this.signBox = { y: y0, h: H };
    const s = bake.get(`sign${Math.round(W)}x${H}`, W + 12, H + 14, (g) => {
      paint(g, "wood", (q) => rr(q, 6, 4, W, H, 12), 6, 4, W, H, { tone: "#7c3f24", plank: 25, drop: 3 });
      paint(g, "wood", (q) => rr(q, 11, 9, W - 10, H - 10, 8), 11, 9, W - 10, H - 10, { tone: "#143c47", plank: 60, rim: 0.5 });
    });
    ctx.strokeStyle = "#c9a15a";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (const k of [-1, 1]) {
      ctx.moveTo(k * W * 0.36, -geo.floor);
      ctx.lineTo(k * W * 0.36, y0 + 6);
    }
    ctx.stroke();
    ctx.drawImage(s.img, -W / 2 - 6, y0 - 4, s.w, s.h);
    rows.forEach((row, r) => {
      const w = row.reduce((a, i) => a + cells[i], 0);
      let x = -w / 2;
      const y = y0 + 3 + r * rh + rh / 2;
      for (const i of row) {
        const c = cards[i];
        const cx = x + 27;
        if (c.want) {
          ctx.fillStyle = alpha("#f2b84b", 0.2);
          rr(ctx, x + 3, y - 21, cells[i] - 6, 42, 9);
          ctx.fill();
          ctx.strokeStyle = GOLD;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        if (c.who) this.head(ctx, c.who, cx - 3, y + 3, 0.62);
        else this.icon(ctx, c.icon, cx, y, c);
        let nx = x + 38 + (cells[i] - 38) / 2;
        if (c.sign) {
          this.text(ctx, c.sign, x + 52, y, big, "#f0cf86");
          nx += 10;
        }
        this.number(ctx, c.v, big, nx, y + 1, c.want ? "#ffe39a" : CHALK);
        x += cells[i];
      }
    });
  }
  icon(ctx, kind, x, y, c) {
    ctx.save();
    ctx.translate(x, y);
    if (kind === "bell") {
      ctx.scale(0.72, 0.72);
      T.bell(ctx, 0, 6, 0, 0, false);
    } else if (kind === "lamp") {
      ctx.scale(0.62, 0.62);
      T.lamp(ctx, 0, !!c.on, false, 6);
    } else if (kind === "lion") {
      ctx.translate(-2, 12);
      ctx.scale(0.4, 0.4);
      T.lion(ctx, 0, 0, 0);
    } else if (kind === "glass") {
      ctx.scale(0.36, 0.36);
      ctx.translate(0, 42);
      T.glasses(ctx, 0, 0);
    } else if (kind === "hoops") {
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#e08a4d";
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 16, 0, 0, 7);
      ctx.stroke();
    } else if (kind === "rope" || kind === "net") {
      ctx.scale(0.78, 0.9);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#e6c37a";
      ctx.beginPath();
      if (kind === "rope") for (let i = 0; i < 3; i++) ctx.ellipse(0, -8 + i * 8, 13, 5, 0, 0, 7);
      else
        for (let i = -2; i <= 2; i++) {
          ctx.moveTo(i * 7 - 7, -9);
          ctx.lineTo(i * 7 + 7, 9);
          ctx.moveTo(i * 7 + 7, -9);
          ctx.lineTo(i * 7 - 7, 9);
        }
      ctx.stroke();
    } else if (kind === "limit") {
      ctx.fillStyle = "#e08a4d";
      ctx.fillRect(-2, -16, 4, 32);
      ctx.beginPath();
      ctx.moveTo(2, -15);
      ctx.lineTo(16, -8);
      ctx.lineTo(2, -1);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- the magnifier: the same line, close up, under the thumb ---------- */
  magnify(ctx, desk, dt, dragging) {
    const box = geo.strip;
    const id = desk.sel;
    if (!box || !id) return null;
    const n = desk.chalk;
    const most = geo.stack ? (n <= 4 ? 4 : n <= 8 ? 2 : 1.4) : n <= 6 ? 6 : 4;
    const span_ = Math.min(most, desk.act.range * 2 + 1);
    const S = this.strip;
    S.span += (span_ - S.span) * ease(9, dt);
    const v = desk.x(id);
    if (!dragging) S.c += (v - S.c) * (dt ? ease(7, dt) : 1);
    const k = box.w / S.span;
    S.k = k;
    const { x, y, w, h } = box;
    const s = bake.get(`strip${w}x${h}`, w + 8, h + 10, (g) => {
      paint(g, "wood", (q) => rr(q, 4, 3, w, h, 12), 4, 3, w, h, { tone: "#7c3f24", plank: 60, drop: 2 });
      paint(g, "wood", (q) => rr(q, 9, 8, w - 10, h - 10, 8), 9, 8, w - 10, h - 10, { tone: "#1d4650", plank: h, seed: 9, rim: 0.4 });
    });
    ctx.drawImage(s.img, x - 4, y - 3, s.w, s.h);
    ctx.save();
    rr(ctx, x + 5, y + 5, w - 10, h - 10, 8);
    ctx.clip();
    const X = (q) => x + w / 2 + (q - S.c) * k;
    const ly = y + h * (h > 80 ? 0.6 : 0.5);
    ctx.strokeStyle = CHALK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(Math.max(x, X(-desk.act.range)), ly);
    ctx.lineTo(Math.min(x + w, X(desk.act.range)), ly);
    ctx.stroke();
    const a = Math.max(-desk.act.range * n, Math.ceil((S.c - S.span / 2) * n) - 1);
    const b = Math.min(desk.act.range * n, Math.floor((S.c + S.span / 2) * n) + 1);
    const tall = h > 80 ? 13 : 9;
    for (let q = a; q <= b; q++) {
      const whole = q % n === 0;
      ctx.lineWidth = whole ? 3 : 2;
      ctx.strokeStyle = q === 0 ? GOLD : whole ? CHALK : "rgba(247,240,220,.75)";
      ctx.beginPath();
      ctx.moveTo(X(q / n), ly - (whole ? tall : tall * 0.55));
      ctx.lineTo(X(q / n), ly + (whole ? tall : tall * 0.55));
      ctx.stroke();
      if (q === 0 || q === n) this.text(ctx, q ? "1" : "0", X(q / n), ly + tall + 11, 18);
    }
    for (const c of desk.slots) {
      const px = X(desk.x(c.id));
      const on = c.id === id;
      const r = h > 80 ? (on ? 22 : 15) : on ? 11 : 8;
      const py = ly - (h > 80 ? 40 : 14);
      if (px < x - 20 || px > x + w + 20) continue;
      ctx.fillStyle = on ? GOLD : "#6c8f8b";
      ctx.beginPath();
      ctx.moveTo(px - 7, py + r - 3);
      ctx.lineTo(px + 7, py + r - 3);
      ctx.lineTo(px, ly - 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, 7);
      ctx.fill();
      if (h > 80) {
        if (c.role === "hoop") {
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#8f3b20";
          ctx.beginPath();
          ctx.ellipse(px, py, r * 0.35, r * 0.7, 0, 0, 7);
          ctx.stroke();
        } else this.head(ctx, c.role === "cat" ? "tejo" : c.who, px - 2, py + 2, r / 34);
      }
    }
    ctx.restore();
    return S;
  }

  /** Under the piece in hand: a gold chevron. */
  cursor(ctx, x, t) {
    const y = 2 + Math.sin(t * 4) * 1.5;
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = "#0b2a30";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10, y + 13);
    ctx.lineTo(x - 10, y + 13);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }

  warm() {
    for (const l of all) headOf(l.kind);
  }
}

const HEAD = { ...pose(), mood: "calm", t: 1, seed: 1 };
const HERE = { x: 0, y: 0, a: 0 };
const CATCH = { caught: 0, from: 1 };
const DASH = [3, 4];
const NONE = [];
const T_ = span;
const FRONT = { luz: 0, tejo: 1, brasa: 2, rana: 3 };
/** Where neighbours may stand on close marks, everybody is a little smaller. */
const sizeOf = (act) => (act.key === "plan" ? 0.66 : act.key === "middle" ? 0.74 : act.key === "tight" ? 0.8 : act.type === "spot" || act.type === "cue" ? (act.range > 12 ? 0.8 : act.range > 8 ? 0.88 : 1) : 1);
/** Still pictures of several swings: each far end in turn, then the landing. */
const calmLaps = (t, f) => {
  const n = Math.max(0, Math.min(f.back, Math.floor((t - TOP - TURN) / LAP) + 1));
  const q = t - n * LAP;
  return n * LAP + (n < f.back ? (q < WIND ? -0.1 : q < TOP - 0.4 ? WIND + 0.86 : TOP) : n && q < TOP ? WIND + 0.86 : still(q, f.caught));
};
const clampV = (v) => Math.max(-geo.range - 0.6, Math.min(geo.range + 0.6, v));
const clampOne = (x) => Math.max(-1, Math.min(1, x));
export { HANG, KIND };
