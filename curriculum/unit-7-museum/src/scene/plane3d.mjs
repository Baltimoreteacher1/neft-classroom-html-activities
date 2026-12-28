// The coordinate plane as a holographic table: x runs right, y runs away from the viewer.
import * as THREE from "three";
import { ease, holoMaterial } from "../../../../shared/arena3d/kit.mjs";
import { box, C, cyl, group, hoop, metal, neon, put, rbox, std, wipe } from "./look.mjs";

const HALF = 6;
const num = (v) => v[0] / v[1];
const KIND = { given: C.teal, twin: C.gold, ghost: 0x8fa3b8, target: C.coral, answer: C.gold, star: C.gold };
const SEG = { path: C.coral, path2: C.gold, sky: 0xdff7ff };

/** @param o { label, gem(color), walls: true to raise polygons into rooms, floor: table color, text } */
export function createPlane3d(engine, { label, gem, walls = false, floor = 0x0b1e3a, text }) {
  const root = new THREE.Group();
  const grid = new THREE.Group();
  const items = new THREE.Group();
  const shapes = new THREE.Group();
  root.add(grid, shapes, items);
  let max = 0;
  let u = 1;
  let shapeKey = "";
  let last = null;
  let answer = null;
  let shaken = 0;
  const gems = [];
  const holo = holoMaterial(C.cyan, { opacity: 0.4, lines: 9 });
  const holoGold = holoMaterial(C.gold, { opacity: 0.4, lines: 9 });
  const at = (p, h = 0) => new THREE.Vector3(num(p[0]) * u, h, -num(p[1]) * u);

  /** A gem on a stalk, with a ring on the exact spot. */
  function pin(color, h) {
    const jewel = gem(color);
    jewel.position.y = h;
    const node = group(jewel, cyl(0.025, 0.025, h, neon(color, 1.5), 6, 0, h / 2, 0), hoop(0.2, 0.035, neon(color, 2.2), 0, 0.05, 0, 28));
    node.userData.jewel = jewel;
    return node;
  }
  const cursor = pin(C.white, 0.5);
  cursor.visible = false;
  root.add(cursor);

  function build(m) {
    max = m;
    u = HALF / m;
    for (const c of [...grid.children]) c.isSprite ? c.removeFromParent() : wipe(c);
    const side = 2 * HALF + 1.2;
    grid.add(rbox(side + 0.5, 0.34, side + 0.5, metal(C.hull2), 0, -0.32, 0, 0.14), box(side, 0.1, side, std(floor, { roughness: 0.35, metalness: 0.5 }), 0, -0.1, 0));
    for (const s of [-1, 1]) grid.add(box(side + 0.5, 0.05, 0.05, neon(C.cyan, 1.8), 0, -0.16, (s * (side + 0.5)) / 2), box(0.05, 0.05, side + 0.5, neon(C.cyan, 1.8), (s * (side + 0.5)) / 2, -0.16, 0));
    const pts = [];
    for (let v = -m; v <= m; v++) pts.push(v * u, 0, -HALF, v * u, 0, HALF, -HALF, 0, v * u, HALF, 0, v * u);
    const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    grid.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x3f7fb0, transparent: true, opacity: 0.75 })));
    grid.add(box(2 * HALF + 0.8, 0.06, 0.09, neon(C.cyan, 1.7), 0, 0.02, 0), box(0.09, 0.06, 2 * HALF + 0.8, neon(C.gold, 1.7), 0, 0.02, 0), cyl(0.19, 0.19, 0.12, neon(C.white, 1.4), 24, 0, 0.05, 0));
    for (let v = -m; v <= m; v++) {
      if (!v) continue;
      const s = v < 0 ? `−${-v}` : String(v);
      grid.add(put(label(s, { size: 0.54, back: null }), v * u, 0, 0.44), put(label(s, { size: 0.54, back: null }), -0.42, 0, -v * u));
    }
    grid.add(put(label("x", { size: 0.8 }), HALF + 1, 0.1, 0), put(label("y", { size: 0.8, ring: "#ffc24d" }), 0, 0.1, -HALF - 1));
  }
  function rod(a, b, color, h = 0.14, r = 0.07) {
    const A = at(a, h);
    const B = at(b, h);
    const d = A.distanceTo(B);
    if (d < 0.01) return null;
    const m = cyl(r, r, d, neon(color, 1.7), 8);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return m;
  }
  function polygon(g) {
    const color = g.kind === "answer" ? C.gold : C.teal;
    const shape = new THREE.Shape(g.pts.map((p) => new THREE.Vector2(num(p[0]) * u, num(p[1]) * u)));
    const fill = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = 0.03;
    shapes.add(fill);
    g.pts.forEach((p, i) => {
      const q = g.pts[(i + 1) % g.pts.length];
      const edge = rod(p, q, color, walls ? 0.92 : 0.12, walls ? 0.055 : 0.07);
      if (edge) shapes.add(edge);
      const A = at(p);
      const B = at(q);
      const d = A.distanceTo(B);
      if (!walls || d < 0.01) return;
      const wall = box(d + 0.06, 0.86, 0.08, std(color, { transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.4, emissive: color, emissiveIntensity: 0.18 }));
      wall.position.copy(A).add(B).multiplyScalar(0.5).setY(0.45);
      wall.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
      shapes.add(wall);
    });
  }
  function show(view) {
    if (view.max !== max) {
      build(view.max);
      cursor.visible = false;
      shapeKey = "";
    }
    // Shapes rise only when they change, not on every step of an explorer.
    const k = JSON.stringify(view.polys ?? []);
    if (k !== shapeKey) {
      shapeKey = k;
      for (const c of [...shapes.children]) wipe(c);
      for (const g of view.polys ?? []) polygon(g);
      engine.tween(700, (v) => shapes.scale.set(1, Math.max(0.001, v), 1), { curve: ease.outBack, key: "rise" });
    }
    for (const c of [...items.children]) c.isSprite ? c.removeFromParent() : wipe(c);
    gems.length = 0;
    answer = null;
    for (const axis of view.mirror ?? []) {
      items.add(axis === "x" ? box(2 * HALF + 0.6, 1.5, 0.05, holo, 0, 0.75, 0) : box(0.05, 1.5, 2 * HALF + 0.6, holoGold, 0, 0.75, 0));
    }
    if (view.lit !== undefined) {
      for (const [n, dx, dy] of [[1, 1, 1], [2, -1, 1], [3, -1, -1], [4, 1, -1]]) {
        const on = n === view.lit;
        if (on) items.add(box(HALF, 0.02, HALF, new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.2, depthWrite: false }), (dx * HALF) / 2, 0, (-dy * HALF) / 2));
        const sign = (d) => (d > 0 ? "+" : "−");
        items.add(put(label(`${["I", "II", "III", "IV"][n - 1]}  (${sign(dx)}, ${sign(dy)})`, { size: 0.74, ring: on ? "#ffc24d" : "#2b7fae" }), dx * HALF * 0.62, 0.5, -dy * HALF * 0.86));
      }
    }
    for (const s of view.segs ?? []) {
      const r = rod(s.a, s.b, SEG[s.kind] ?? C.coral, 0.18, s.kind === "sky" ? 0.04 : 0.085);
      if (r) items.add(r);
    }
    if (view.path) {
      const zero = [0, 1];
      const turn = [view.path[0], zero];
      for (const r of [rod([zero, zero], turn, C.coral), rod(turn, view.path, C.gold)]) if (r) items.add(r);
    }
    for (const p of view.points ?? []) {
      const node = pin(KIND[p.kind] ?? C.teal, 0.4);
      node.position.copy(at(p.p));
      items.add(node);
      gems.push(node.userData.jewel);
      if (p.kind === "answer" || p.kind === "star") answer = node.position;
      if (p.label) {
        const tag = label(text(p.label), { size: 0.72, ring: "#ffc24d" });
        tag.position.copy(at(p.p, 1.15));
        items.add(tag);
      }
    }
    engine.wake();
  }
  return {
    root,
    show,
    bounds: new THREE.Box3(new THREE.Vector3(-7.3, -0.3, -7.6), new THREE.Vector3(7.3, 0.9, 6.9)),
    cursor(v) {
      const p = Array.isArray(v?.[0]?.[0]) ? v.at(-1) : v; // a list of corners follows the newest one
      if (!p?.length || !max) cursor.visible = false;
      else {
        const from = cursor.position.clone();
        const to = at(p);
        const seen = cursor.visible;
        cursor.visible = true;
        last = to;
        engine.tween(seen ? 180 : 0, (k) => cursor.position.lerpVectors(from, to, k), { curve: ease.outCubic, key: "cursor" });
      }
      engine.wake();
    },
    focus() {
      root.updateMatrixWorld(true);
      return root.localToWorld((answer ?? last)?.clone().setY(0.5) ?? new THREE.Vector3(0, 0.5, 0));
    },
    wobble() {
      shaken = performance.now();
    },
    tick(t) {
      holo.uniforms.uTime.value = holoGold.uniforms.uTime.value = t;
      const age = (performance.now() - shaken) / 600;
      items.position.x = t && age < 1 ? Math.sin(age * Math.PI * 8) * (1 - age) * 0.15 : 0;
      for (const [i, g] of gems.entries()) g.rotation.y = t * 1.1 + i;
      cursor.userData.jewel.rotation.y = -t * 1.6;
      cursor.userData.jewel.position.y = 0.5 + Math.sin(t * 3) * 0.06;
    },
    read(e) {
      const p = engine.meet(e, new THREE.Plane(new THREE.Vector3(0, 1, 0), -root.position.y));
      if (!p || !max || Math.abs(p.x) > HALF + 0.4 || Math.abs(p.z - root.position.z) > HALF + 0.4) return null;
      return [p.x / u, -(p.z - root.position.z) / u];
    },
  };
}
