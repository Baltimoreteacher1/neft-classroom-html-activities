// Small as a Giant — a camera that keeps one true scale. Presentation only.
//
// The world is drawn in centimeters: x to the right, y = 0 on the floor, up is
// negative. `z` is canvas px per centimeter, from about 24 (Tuck at 3 cm) to
// under 1 (Tuck at 300 cm). Nothing on the play plane is ever drawn at any
// other scale; only the view moves in and out.

import { Camera } from "../../runtime/camera.js";
import { CEIL, openTo, U } from "./levels.js";
import { num } from "./math.js";
import { centerCm, currentRoom, feetCm, fresh, MORPH, nookDepth, tall } from "./rules.js";

/** Half widths with handles and spouts, as a part of the height. */
const WIDTH = {
  thimble: 0.42, mug: 0.66, bottle: 0.22, jug: 0.42, matchbox: 0.32, teapot: 0.7,
  ladder: 0.2, broom: 0.18, candle: 0.32, boot: 0.46, clock: 0.42,
};

export class HouseCamera extends Camera {
  cx = 40;
  z = 3;
  /** The zoom before an impact leans in. */
  base = 3;
  lift = 0;
  /** Set by the game: the thing whose console is open, or null. */
  subject = null;
  /** What Tuck's last line is about, held in the shot for a few seconds after a miss. */
  point = null;
  stack = false;
  jump = true;
  want = { cx: 40, z: 3, lift: 0 };

  /** Canvas px of the visible part of the stage. */
  get vw() {
    return this.w - this.cover.r;
  }
  get vh() {
    return this.h - this.cover.b;
  }
  get floorY() {
    return this.vh * (this.cover.b ? 0.9 : this.stack ? 0.86 : this.h > 560 ? 0.8 : 0.805);
  }
  X(cm) {
    return (cm - this.cx) * this.z + this.vw / 2;
  }
  Y(up) {
    return this.floorY + this.lift - up * this.z;
  }

  setBounds() {}
  snap() {
    this.jump = true;
    this.pushed.set(0);
  }
  /** A composed shot: (x, up) in cm sits at the fractions (fx, fy) of the view. */
  frame(x, up, zoom, fx, fy) {
    this.z = this.base = zoom;
    this.cx = x + ((0.5 - fx) * this.vw) / zoom;
    this.lift = fy * this.vh - this.floorY + up * zoom;
    this.jump = true;
  }

  aim(w, t = 0) {
    const o = this.want;
    const h = tall(w);
    const cx = centerCm(w);
    const feet = feetCm(w);
    const floor = this.floorY;
    const room = floor - (this.stack || this.cover.b ? 26 : 84);
    const m = w.morph;
    const r = currentRoom(w);
    const s = m ? (m.thing >= 0 ? w.rooms[m.room].things[m.thing] : null) : this.subject;
    const g = r.gate;
    // Nothing chosen in this room yet: every thing on offer belongs in the picture.
    const choosing = !r.solved && (!fresh(w, r) || w.judged !== "");
    if (m?.bar && m.t < MORPH.grow + (m.fit === "bar" ? 60 : 0)) {
      // The door bar first: that is what the student just set.
      const q = w.rooms[m.room].gate;
      o.z = Math.min(room / (Math.max(24, Math.min(CEIL, num(q.hi))) * 1.25), this.vw / (q.thick * 2.4), 9);
      o.cx = q.x + q.thick / 2;
    } else if (this.point) this.recall(o, w, t, room);
    else if (s || m) {
      // A console or a change: the whole thing and the whole of Tuck, before and after.
      const own = s?.cm ? num(s.cm) : s?.kind === "mirror" ? 66 : 30;
      const stalk = s?.grown ? Math.min(CEIL, num(s.grown)) : 0;
      const up = s ? s.up : 0;
      const to = m ? Math.min(m.top, num(m.to)) : 0;
      const need = Math.max(up + Math.max(own, stalk), feet + Math.max(h, to)) * 1.1;
      const x = s ? s.x : cx;
      const reach = Math.abs(x - cx) + Math.max(own * 0.4, h * 0.3, to * 0.3) + h * 0.3;
      o.z = Math.min(room / need, this.vw / (reach * 2.3), 13);
      o.cx = (x + cx) / 2;
    } else {
      const px = (this.stack ? 74 : 82) * (h / 3) ** (this.stack ? 0.2 : 0.23);
      const near = (this.vw / px) * h * 0.72;
      let need = 0;
      const carry = g.type === "plank" && !r.solved && cx > g.x - Math.max(18, g.thick * 0.3);
      // Under a tall opening it is Bo, or the bar and the beam, that has to be in frame.
      const goal = g.type === "plank" ? num(g.hi) * 1.5 : g.type === "bar" ? Math.max(openTo(g), g.beam ? num(g.beam) : 0, g.handle ? num(g.handle) : 0) * 1.3 : num(g.hi) * 1.3;
      if (g.x - cx < near) need = goal;
      for (const t of r.things)
        if (t.cm && !t.spent && Math.abs(t.x - cx) < near * 0.8) need = Math.max(need, t.up + num(t.cm));
      const fit = need ? room / (need * 1.08) : 99;
      o.z = Math.max(Math.min(px / h, fit), (this.stack ? 44 : 40) / h);
      o.z = Math.max(o.z, room / (CEIL * 1.02));
      let x0 = cx;
      let x1 = cx;
      if (choosing)
        for (const q of r.things)
          if (!q.spent && !(q.max && h > q.max * 4)) {
            const side = q.cm ? num(q.cm) * WIDTH[q.kind] : q.kind === "mirror" ? 20 : 12;
            x0 = Math.min(x0, q.x - side);
            x1 = Math.max(x1, q.x + side);
            if (q.cm) o.z = Math.min(o.z, room / ((q.up + num(q.cm)) * 1.1));
          }
      const lead = (w.p.face * 0.13 * this.vw) / o.z + w.p.vx / U * 10;
      o.cx = cx + lead;
      if (carry) {
        // Both ends of the plank, both caps and the lamp.
        o.z = Math.min(this.vw / (g.thick * 1.5 + 10), room / (Math.max(h, num(g.hi)) * 1.75), 22);
        o.cx = g.x + g.thick * 0.5;
      } else if (x1 > x0) {
        const wide = this.vw / (x1 - x0 + h * 0.45 + (this.stack ? 16 : 60));
        const least = (this.stack ? 40 : 46) / h;
        o.z = Math.min(o.z, Math.max(wide, least));
        if (wide >= least) o.cx = (x0 + x1 - h * 0.35) / 2;
      }
      if (w.end && w.wakes) o.z = Math.min(o.z, 1.6);
    }
    // Never show much past the ends of the house.
    const half = this.vw / 2 / o.z;
    const past = 14 + Math.max(h, m ? Math.min(m.top, num(m.to)) : 0) * 0.4;
    const lo = half - past;
    const hi = w.w - half + 14;
    o.cx = lo > hi ? w.w / 2 : Math.max(lo, Math.min(hi, o.cx));
    // Keep Tuck's head in frame above, and feet in frame under the boards.
    const over = (feet + h) * o.z - room;
    const deep = w.dive ? nookDepth(w.rooms[w.dive.room].nook) : Math.max(0, -feet);
    // Clear of the caption, which lies along the bottom of a wide stage.
    const under = deep * o.z + (this.stack ? 34 : 112) - (this.vh - floor);
    o.lift = under > 0 && deep > 0 ? -under : Math.max(0, over);
  }

  /**
   * After a miss: Tuck, the gap and the thing the line is about, in one shot when
   * Tuck would still be readable in it; otherwise one and then the other, starting with
   * whichever the line names: the gap at the arch, or the thing.
   */
  recall(o, w, t, room) {
    const q = this.point;
    const h = tall(w);
    const cx = centerCm(w);
    const g = currentRoom(w).gate;
    const x0 = Math.min(q.x - q.side, cx - h * 0.4);
    const x1 = Math.max(q.x + q.side, g.x + g.thick, cx + h * 0.4);
    const up = Math.max(Math.min(CEIL, q.up), h, Math.min(CEIL, g.type === "plank" ? num(g.hi) : openTo(g))) * 1.2;
    const both = Math.min(room / up, this.vw / ((x1 - x0) * 1.12), 9);
    if (both * h >= 30) {
      o.z = both;
      o.cx = (x0 + x1) / 2;
    } else if (t - q.since < 2.7 !== q.gap) {
      o.z = Math.min(room / (Math.max(q.up, 12) * 1.35), 9);
      o.cx = q.x;
    } else {
      o.z = Math.min(room / (Math.min(up, h * 14)), this.vw / (g.thick * 1.6 + h), 24);
      o.cx = cx;
    }
  }

  follow(_x, _y, _face, dt) {
    const o = this.want;
    if (this.jump) {
      this.jump = false;
      this.cx = o.cx;
      this.base = o.z;
      this.lift = o.lift;
    } else {
      const k = 1 - Math.exp(-dt * 5.5);
      const kz = 1 - Math.exp(-dt * (this.reducedMotion ? 2.4 : 3.6));
      this.cx += (o.cx - this.cx) * k;
      this.base *= (o.z / this.base) ** kz;
      this.lift += (o.lift - this.lift) * k;
    }
    this.pushed.step(0, dt);
    this.z = this.base * (1 + Math.max(-0.04, Math.min(0.1, this.pushed.x)));
    if (this.shake > 0.05 && !this.reducedMotion) {
      this.seed = (this.seed * 16807) % 2147483647;
      this.sx_ = ((this.seed % 200) / 100 - 1) * this.shake;
      this.seed = (this.seed * 16807) % 2147483647;
      this.sy_ = ((this.seed % 200) / 100 - 1) * this.shake;
      this.shake *= Math.exp(-dt * 9);
    } else this.shake = this.sx_ = this.sy_ = 0;
  }
  sx_ = 0;
  sy_ = 0;

  begin(ctx) {
    ctx.save();
    ctx.translate(this.vw / 2 - this.cx * this.z + this.sx_, this.floorY + this.lift + this.sy_);
    ctx.scale(this.z, this.z);
  }
}
