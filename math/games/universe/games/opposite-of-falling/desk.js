// The Opposite of Falling — what the student has set but not yet let go: presentation
// only. The world sees it once, inside the "go" action. No DOM.

import { Spring } from "../../runtime/feel.js";
import { slots, startSet } from "./levels.js";
import { eq, fr, nearest, num, parse, show } from "./math.js";

export class Desk {
  constructor() {
    this.act = null;
    this.springs = {};
    this.slots = [];
    this.sel = "";
    this.at = {};
    this.moved = {};
    this.chalk = 1;
    this.rope = fr(0);
    this.ropeText = "0";
    this.side = -1;
    this.cue = ["", "", "", ""];
    this.window = 0;
  }

  /** Lay out a new act. `again`: the second swing at the lamps keeps the drum as it was. */
  load(act, again) {
    this.act = act;
    if (again) return;
    const s = startSet(act);
    this.at = s.at;
    this.chalk = 1;
    this.rope = fr(0);
    this.ropeText = "0";
    this.side = s.side || -1;
    this.cue = ["", "", "", ""];
    this.slots = slots(act);
    this.sel = this.slots[0]?.id || "";
    this.moved = {};
    this.springs = {};
    for (const x of this.slots) this.springs[x.id] = new Spring(190, 19, num(this.at[x.id]));
    this.window = this.sel ? num(this.at[this.sel]) : 0;
  }

  /** The farthest place a piece can stand: a catcher can walk out of the tent. */
  limit(id) {
    const s = this.slots.find((x) => x.id === id);
    return this.act.range + (s.role === "cat" && this.act.range > 3 ? 1 : 0);
  }

  /** Put a piece on a mark. Returns true if it moved. */
  put(id, v) {
    const lim = this.limit(id);
    let f = v;
    if (Math.abs(num(f)) > this.act.range) f = fr(Math.sign(f.n) * lim);
    this.moved[id] = true;
    if (eq(f, this.at[id])) return false;
    this.at[id] = fr(f.n, f.d);
    return true;
  }
  drag(id, x) {
    return this.put(id, nearest(x, this.chalk));
  }
  nudge(id, d) {
    const f = this.at[id];
    return this.put(id, fr(f.n * this.chalk + d * f.d, f.d * this.chalk));
  }

  setChalk(n) {
    const c = Math.max(1, Math.min(12, Math.round(n) || 1));
    if (c === this.chalk) return false;
    this.chalk = c;
    // Old marks are wiped away: a piece moves to the nearest new one.
    for (const s of this.slots) if (c % this.at[s.id].d) this.at[s.id] = nearest(num(this.at[s.id]), c);
    return true;
  }

  setRope(f, text) {
    this.rope = f;
    this.ropeText = text ?? (f ? show(f).replace("−", "-") : "");
    this.moved.rope = true;
  }
  stepRope(d) {
    const s = this.act.step;
    const r = this.rope || fr(0);
    const k = Math.round(num(r) * s) + d;
    if (k < 0) return false;
    this.setRope(fr(Math.min(k, s * 20), s));
    return true;
  }

  /** What is still missing before anyone can let go: a slot id, "rope", "cue" or "". */
  missing() {
    if (this.act.type === "rope") return this.moved.rope && this.rope ? "" : "rope";
    if (this.act.type === "cue") return this.cue.every((t) => parse(t)) ? "" : "cue";
    return this.slots.find((s) => !this.moved[s.id])?.id || "";
  }
  setting() {
    return { at: structuredClone(this.at), chalk: this.chalk, rope: this.rope, side: this.side, cue: this.cue.map((t) => parse(t)) };
  }

  /** Where a piece is drawn: it lags the hand and settles. */
  x(id) {
    return this.springs[id] ? this.springs[id].x : num(this.at[id]);
  }
  step(dt, calm) {
    for (const s of this.slots) {
      const q = this.springs[s.id];
      if (calm) q.set(num(this.at[s.id]));
      else q.step(num(this.at[s.id]), dt);
    }
  }
}
