// The number line as a physical exhibit. It copies the exact values in the flat widget and never holds its own.
import * as THREE from "three";
import { box, brass, C, cyl, glass, glow, put, wipe } from "./look.mjs";

const LEN = 12;
const num = (v) => v[0] / v[1];
const KIND = { given: C.teal, twin: C.brass, ghost: 0x9fb0b8, target: C.coral, answer: C.brass, star: C.brass };

/** @param place { vertical, label, gem() } */
export function createLine3d(engine, { vertical, label, gem, format }) {
  const root = new THREE.Group();
  const scale = new THREE.Group();
  const marks = new THREE.Group();
  root.add(scale, marks);
  let spec = null;
  let key = "";
  const cursor = gem(C.white);
  cursor.visible = false;
  root.add(cursor);
  const at = (v) => ((v - spec.min) / (spec.max - spec.min) - 0.5) * LEN;
  const spot = (o, v, off = 0, z = 0) => (vertical ? put(o, off, at(v), z) : put(o, at(v), off, z));

  function build() {
    for (const c of [...scale.children]) wipe(c);
    const rail = vertical ? box(0.16, LEN + 0.8, 0.16, brass()) : box(LEN + 0.8, 0.16, 0.16, brass());
    scale.add(rail);
    const step = num(spec.tick);
    const count = Math.round((spec.max - spec.min) / step);
    for (let i = 0; i <= count; i++) {
      const v = spec.min + i * step;
      const whole = Math.abs(v - Math.round(v)) < 1e-9;
      const zero = whole && Math.round(v) === 0;
      const len = zero ? 1.5 : whole ? 0.9 : 0.5;
      const thick = zero ? 0.13 : 0.07;
      const mat = glow(zero ? C.brass : C.white);
      scale.add(spot(vertical ? box(len, thick, 0.2, mat) : box(thick, len, 0.2, mat), v, 0, 0.02));
      if (whole && Math.round(v) % spec.label === 0) {
        const n = Math.round(v);
        scale.add(spot(label(n < 0 ? `−${-n}` : String(n), { size: 0.72, ring: zero ? "#f2c15b" : null }), v, vertical ? -1.35 : -1.1, 0.2));
      }
    }
    if (spec.min < 0 && spec.max > 0) scale.add(spot(vertical ? box(7, 0.03, 3, glass(C.glow, 0.35)) : box(0.03, 3.4, 2.4, glass(C.glow, 0.28)), 0));
  }
  function show(view) {
    const k = [view.min, view.max, view.tick, view.label].join();
    const before = spec;
    spec = view;
    if (k !== key) {
      const was = key ? before : null;
      key = k;
      build();
      cursor.visible = false;
      if (was && !vertical && was.max - was.min !== view.max - view.min) {
        const from = (view.max - view.min) / (was.max - was.min);
        const slide = ((view.min + view.max) / 2 - (was.min + was.max) / 2) / (was.max - was.min) * LEN;
        engine.tween(420, (t) => {
          scale.scale.x = from + (1 - from) * t;
          scale.position.x = slide * (1 - t);
        });
      }
    }
    for (const c of [...marks.children]) wipe(c);
    for (const b of view.beams ?? []) {
      const d = Math.abs(at(num(b)) - at(0));
      if (d < 0.01) continue;
      const ray = cyl(0.07, 0.07, d, glow(C.coral), 10);
      if (!vertical) ray.rotation.z = Math.PI / 2;
      marks.add(spot(ray, num(b) / 2, 0.34, 0.3));
    }
    for (const m of view.marks ?? []) {
      const g = gem(KIND[m.kind] ?? C.teal);
      marks.add(spot(g, num(m.v), 0, 0.35));
      const tag = label(m.kind === "target" ? "?" : format(m), { size: 0.8, ring: "#17324d" });
      marks.add(spot(tag, num(m.v), vertical ? 1.9 : 1.15, 0.4));
    }
    engine.wake();
  }
  return {
    root, show, size: vertical ? [7.5, 13.6] : [13.8, 5.6],
    cursor(v) {
      if (!v || !spec) {
        cursor.visible = false;
      } else {
        const from = cursor.position.clone();
        const to = spot(new THREE.Object3D(), num(v), 0, 0.5).position;
        const seen = cursor.visible;
        cursor.visible = true;
        engine.tween(seen ? 160 : 0, (k) => cursor.position.lerpVectors(from, to, k));
      }
      engine.wake();
    },
    focus: () => (cursor.visible ? cursor.getWorldPosition(new THREE.Vector3()) : root.getWorldPosition(new THREE.Vector3())),
    /** Pointer position to a number on the line. */
    read(e) {
      const z = root.getWorldPosition(new THREE.Vector3());
      const p = engine.meet(e, new THREE.Plane(new THREE.Vector3(0, 0, 1), -z.z - 0.4));
      if (!p || !spec) return null;
      const f = (vertical ? p.y - z.y : p.x - z.x) / LEN + 0.5;
      return f < -0.06 || f > 1.06 ? null : [spec.min + f * (spec.max - spec.min)];
    },
  };
}
