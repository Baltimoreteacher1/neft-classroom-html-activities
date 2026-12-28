// The number line as a physical exhibit. It copies the exact values in the flat widget and never holds its own.
import * as THREE from "three";
import { ease, holoMaterial } from "../../../../shared/arena3d/kit.mjs";
import { ball, box, C, cyl, group, metal, neon, put, ring, wipe } from "./look.mjs";

const LEN = 12;
const num = (v) => v[0] / v[1];
const KIND = { given: C.teal, twin: C.gold, ghost: 0x8fa3b8, target: C.coral, answer: C.gold, star: C.gold };
const BEAMS = [C.coral, C.gold];

/** @param place { vertical, label, gem(color), format } */
export function createLine3d(engine, { vertical, label, gem, format }) {
  const root = new THREE.Group();
  const scale = new THREE.Group();
  const marks = new THREE.Group();
  const beams = new THREE.Group();
  root.add(scale, marks, beams);
  let spec = null;
  let key = "";
  let answer = null;
  let last = null;
  let shaken = 0;
  const slots = new Map();
  const holo = holoMaterial(C.cyan, { opacity: 0.22, lines: 14 });
  const cursor = gem(C.white);
  cursor.visible = false;
  root.add(cursor);
  const at = (v) => ((v - spec.min) / (spec.max - spec.min) - 0.5) * LEN;
  const spot = (o, v, off = 0, z = 0) => (vertical ? put(o, off, at(v), z) : put(o, at(v), off, z));
  /** A round bar along the line's direction. */
  const bar = (length, radius, mat) => {
    const m = cyl(radius, radius, length, mat, 12);
    if (!vertical) m.rotation.z = Math.PI / 2;
    return m;
  };

  function build() {
    for (const c of [...scale.children]) c.isSprite ? c.removeFromParent() : wipe(c);
    scale.add(bar(LEN + 0.8, 0.11, metal(C.steel)), spot(bar(LEN + 0.8, 0.028, neon(C.cyan, 1.35)), (spec.min + spec.max) / 2, vertical ? -0.16 : 0.16));
    for (const end of [-1, 1]) scale.add(spot(ball(0.2, neon(C.cyan, 2), 0, 0, 0), (spec.min + spec.max) / 2 + (end * (spec.max - spec.min) * (LEN + 0.8)) / LEN / 2));
    const step = num(spec.tick);
    const count = Math.round((spec.max - spec.min) / step);
    const pop = [];
    for (let i = 0; i <= count; i++) {
      const v = spec.min + i * step;
      const whole = Math.abs(v - Math.round(v)) < 1e-9;
      const zero = whole && Math.round(v) === 0;
      const len = zero ? 1.5 : whole ? 0.9 : 0.48;
      const thick = zero ? 0.13 : 0.07;
      const mat = neon(zero ? C.gold : whole ? C.white : 0xa8d8ff, zero ? 1.8 : whole ? 0.92 : 0.8);
      const tick = spot(vertical ? box(len, thick, 0.14, mat) : box(thick, len, 0.14, mat), v, 0, 0.04);
      pop.push(tick);
      scale.add(tick);
      if (zero) {
        const hoop = ring(0.5, 0.045, neon(C.gold, 2), 0, 0, 0, 40);
        if (vertical) hoop.rotation.x = Math.PI / 2;
        else hoop.rotation.y = Math.PI / 2;
        scale.add(spot(hoop, 0));
      }
      if (whole && Math.round(v) % spec.label === 0) {
        const n = Math.round(v);
        const tag = label(n < 0 ? `−${-n}` : String(n), { size: 0.74, ring: zero ? "#ffc24d" : "#2b7fae" });
        scale.add(spot(tag, v, vertical ? -1.35 : -1.1, 0.2));
      }
    }
    // Zero is sea level: a pane of light across the line.
    if (spec.min < 0 && spec.max > 0) scale.add(spot(vertical ? box(6.4, 0.04, 2.8, holo) : box(0.04, 3.2, 2.2, holo), 0));
    // Ticks light up from the low end. Calm motion jumps straight to the finished line.
    engine.tween(650, (k) => {
      for (const [i, t] of pop.entries()) t.scale.setScalar(Math.max(0.001, ease.outBack(Math.min(1, Math.max(0, k * 2.2 - (i / pop.length) * 1.2)))));
    }, { curve: ease.linear, key: `ticks${vertical}` });
  }

  function placeMarks(list) {
    const seen = new Set();
    for (const [i, m] of list.entries()) {
      const id = `${m.kind}:${i}`;
      seen.add(id);
      const txt = m.kind === "target" ? "?" : format(m);
      const to = spot(new THREE.Object3D(), num(m.v), 0, 0.38).position.clone();
      let slot = slots.get(id);
      const fresh = !slot;
      if (fresh) {
        const node = gem(KIND[m.kind] ?? C.teal);
        const holder = group(node);
        slot = { holder, node, tag: null, txt: null };
        holder.position.copy(to);
        slots.set(id, slot);
        marks.add(holder);
      }
      if (slot.txt !== txt) {
        slot.tag?.removeFromParent();
        slot.tag = label(txt, { size: 0.82, ring: m.kind === "target" ? "#ff6a45" : "#ffc24d" });
        slot.tag.position.set(vertical ? 1.95 : 0, vertical ? 0 : 1.2, 0.05);
        slot.holder.add(slot.tag);
        slot.txt = txt;
      }
      if (fresh) engine.tween(520, (k) => slot.node.scale.setScalar(Math.max(0.001, k)), { curve: ease.outBack, key: `pop${vertical}${id}` });
      else {
        const from = slot.holder.position.clone();
        engine.tween(260, (k) => slot.holder.position.lerpVectors(from, to, k), { curve: ease.outCubic, key: `mark${vertical}${id}` });
      }
      if (m.kind === "answer" || m.kind === "star") answer = slot.holder;
    }
    for (const [id, slot] of slots) {
      if (seen.has(id)) continue;
      wipe(slot.holder);
      slots.delete(id);
    }
  }

  /** Distance beams run from 0 to each value, each on its own lane so two never read as one bar. */
  function drawBeams(values) {
    for (const c of [...beams.children]) wipe(c);
    for (const [i, b] of values.entries()) {
      const end = num(b);
      const d = Math.abs(at(end) - at(0));
      if (d < 0.01) continue;
      const lane = 0.46 + i * 0.4;
      const color = BEAMS[i % BEAMS.length];
      beams.add(spot(bar(d, 0.075, neon(color, 1.9)), end / 2, lane, 0.3));
      for (const v of [0, end]) beams.add(spot(vertical ? box(lane, 0.04, 0.04, neon(color, 1.5)) : box(0.04, lane, 0.04, neon(color, 1.5)), v, lane / 2, 0.3));
    }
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
        const slide = (((view.min + view.max) / 2 - (was.min + was.max) / 2) / (was.max - was.min)) * LEN;
        engine.tween(420, (t) => {
          scale.scale.x = from + (1 - from) * t;
          scale.position.x = slide * (1 - t);
        }, { key: "zoom" });
      }
    }
    answer = null;
    placeMarks(view.marks ?? []);
    drawBeams(view.beams ?? []);
    engine.wake();
  }

  return {
    root,
    show,
    bounds: vertical
      ? new THREE.Box3(new THREE.Vector3(-2.3, -6.7, -0.5), new THREE.Vector3(2.9, 6.7, 0.8))
      : new THREE.Box3(new THREE.Vector3(-6.9, -1.7, -0.5), new THREE.Vector3(6.9, 2.1, 0.8)),
    cursor(v) {
      if (!v || !spec) cursor.visible = false;
      else {
        const from = cursor.position.clone();
        const to = spot(new THREE.Object3D(), num(v), 0, 0.55).position.clone();
        const seen = cursor.visible;
        cursor.visible = true;
        last = to;
        engine.tween(seen ? 170 : 0, (k) => cursor.position.lerpVectors(from, to, k), { curve: ease.outCubic, key: "cursor" });
      }
      engine.wake();
    },
    /** Where a reaction should happen: the answer, else the last place the cursor was. */
    focus() {
      root.updateMatrixWorld(true);
      if (answer) return answer.getWorldPosition(new THREE.Vector3());
      return root.localToWorld(last?.clone() ?? new THREE.Vector3(0, 0, 0.5));
    },
    wobble() {
      shaken = performance.now();
    },
    tick(t) {
      holo.uniforms.uTime.value = t;
      const age = (performance.now() - shaken) / 600;
      const no = t && age < 1 ? Math.sin(age * Math.PI * 8) * (1 - age) * 0.18 : 0;
      marks.position.set(vertical ? no : 0, vertical ? 0 : no, 0);
      for (const { node } of slots.values()) node.rotation.y = t * 1.1;
      cursor.rotation.y = -t * 1.6;
    },
    /** Pointer position to a number on the line. Only a band around the rail counts, so a drag elsewhere turns the view. */
    read(e) {
      const z = root.getWorldPosition(new THREE.Vector3());
      const p = engine.meet(e, new THREE.Plane(new THREE.Vector3(0, 0, 1), -z.z - 0.4));
      if (!p || !spec) return null;
      if (Math.abs(vertical ? p.x - z.x : p.y - z.y) > 2.6) return null;
      const f = (vertical ? p.y - z.y : p.x - z.x) / LEN + 0.5;
      return f < -0.06 || f > 1.06 ? null : [spec.min + f * (spec.max - spec.min)];
    },
  };
}
