// Borrowed Wind — what the student has set but not yet let go: presentation only. The
// world sees it once, inside the "go" action. No DOM.

import { Spring } from "../../runtime/feel.js";
import { canLean, fieldsOf } from "./acts.js";
import { ft, parseCount, parseFt } from "./math.js";

export class Desk {
  constructor() {
    this.act = null;
    this.fields = [];
    this.set = {};
    this.shown = {};
    this.sel = "";
  }
  load(act) {
    this.act = act;
    this.fields = fieldsOf(act);
    this.sel = this.fields[0].id;
    this.set = { lean: 0, tri: 0 };
    this.moved = {};
    this.bad = {};
    this.out = {};
    this.springs = {};
    this.plumb = false;
    this.cut = 0;
    for (const f of this.fields) {
      this.set[f.id] = f.start;
      if (f.kind === "ft") this.springs[f.id] = new Spring(260, 24, f.start);
    }
    if (canLean(act)) {
      this.set.lean = act.key === "riseH" ? 14 : 0;
      this.springs.lean = new Spring(200, 18, this.set.lean);
    }
    this.shown = { ...this.set };
  }
  field(id) {
    return this.fields.find((f) => f.id === id);
  }
  /** Returns true if the value changed. */
  put(id, v) {
    const f = this.field(id);
    const x = Math.max(f.min, Math.min(f.max, Math.round(v)));
    this.moved[id] = true;
    this.bad[id] = false;
    if (x === this.set[id]) return false;
    this.set[id] = x;
    return true;
  }
  type(id, text) {
    const f = this.field(id);
    const v = f.kind === "ft" ? parseFt(text) : parseCount(text);
    const ok = v !== null && v >= f.min && v <= f.max;
    this.moved[id] = true;
    this.bad[id] = !ok;
    // A good number that this part cannot take is told apart from one that cannot be read.
    this.out[id] = v !== null && !ok;
    if (ok) this.set[id] = v;
    return ok;
  }
  limit(f, v) {
    return f.kind === "ft" ? ft(v) : String(v);
  }
  text(id) {
    return this.field(id).kind === "ft" ? ft(this.set[id]) : String(this.set[id]);
  }
  /** One press of a button or a key: half a foot, one link, one triangle. */
  nudge(id, d, big) {
    const f = this.field(id);
    const k = f.kind === "ft" ? (big ? 1 : 5) : f.kind === "links" && big ? 10 : 1;
    return this.put(id, this.set[id] + d * k);
  }
  leanBy(d) {
    if (!this.springs.lean) return false;
    this.set.lean = Math.max(-60, Math.min(60, this.set.lean + d));
    return true;
  }
  /** The first value still missing: a field id or "". */
  missing() {
    for (const f of this.fields) {
      if (this.bad[f.id] || !this.moved[f.id]) return f.id;
      if (f.kind === "links" && !this.set[f.id]) return f.id;
    }
    if (this.act.key === "twoWheels" && !this.set.k && !this.set.m) return "k";
    if (["panels", "skirt"].includes(this.act.key) && !this.set.k) return "k";
    if (this.act.key === "star" && !this.set.m) return "m";
    return "";
  }
  setting() {
    const out = { lean: this.set.lean, tri: this.set.tri };
    for (const f of this.fields) out[f.id] = this.set[f.id];
    return out;
  }
  step(dt, calm) {
    for (const k in this.set) {
      const s = this.springs[k];
      if (!s) this.shown[k] = this.set[k];
      else if (calm) {
        s.set(this.set[k]);
        this.shown[k] = this.set[k];
      } else {
        s.step(this.set[k], dt);
        this.shown[k] = Math.abs(s.x - this.set[k]) < 0.05 ? this.set[k] : s.x;
      }
    }
  }
}
