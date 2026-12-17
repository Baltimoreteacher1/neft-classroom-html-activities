// The coordinate plane as a floor you look across: x runs right, y runs away from the viewer.
import * as THREE from "three";
import { box, brass, C, cyl, glass, glow, put, std, wipe } from "./look.mjs";

const HALF = 6;
const num = (v) => v[0] / v[1];
const KIND = { given: C.teal, twin: C.brass, ghost: 0x9fb0b8, target: C.coral, answer: C.brass, star: C.brass };
const SEG = { path: C.coral, path2: C.brass, sky: 0xcfe9e6 };

/** @param o { label, gem(color), walls: true to raise polygons into rooms, tint: floor colour } */
export function createPlane3d(engine, { label, gem, walls = false, floor = 0x1d4558, text }) {
  const root = new THREE.Group();
  const grid = new THREE.Group();
  const items = new THREE.Group();
  root.add(grid, items);
  let max = 0;
  let u = 1;
  const cursor = gem(C.white);
  cursor.visible = false;
  root.add(cursor);
  const at = (p, h = 0) => new THREE.Vector3(num(p[0]) * u, h, -num(p[1]) * u);

  function build(m) {
    max = m;
    u = HALF / m;
    for (const c of [...grid.children]) wipe(c);
    grid.add(box(2 * HALF + 1.3, 0.3, 2 * HALF + 1.3, std(0x8a6a35, { roughness: 0.6 }), 0, -0.25, 0), box(2 * HALF + 0.7, 0.12, 2 * HALF + 0.7, std(floor, { roughness: 0.9 }), 0, -0.1, 0));
    const pts = [];
    for (let v = -m; v <= m; v++) pts.push(v * u, 0, -HALF, v * u, 0, HALF, -HALF, 0, v * u, HALF, 0, v * u);
    const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    grid.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9fc9cd, transparent: true, opacity: 0.6 })));
    grid.add(box(2 * HALF + 0.9, 0.07, 0.11, glow(C.glow), 0, 0.02, 0), box(0.11, 0.07, 2 * HALF + 0.9, brass(), 0, 0.02, 0), cyl(0.2, 0.2, 0.12, brass(), 20, 0, 0.05, 0));
    for (let v = -m; v <= m; v++) {
      if (!v) continue;
      const s = v < 0 ? `−${-v}` : String(v);
      grid.add(put(label(s, { size: 0.5, color: "#fffdf8", back: null }), v * u, 0, 0.42), put(label(s, { size: 0.5, color: "#fffdf8", back: null }), -0.4, 0, -v * u));
    }
    grid.add(put(label("x", { size: 0.7 }), HALF + 0.95, 0.1, 0), put(label("y", { size: 0.7 }), 0, 0.1, -HALF - 0.95));
  }
  function rod(a, b, color, h = 0.12, r = 0.07) {
    const A = at(a, h);
    const B = at(b, h);
    const d = A.distanceTo(B);
    if (d < 0.01) return null;
    const m = cyl(r, r, d, glow(color), 8);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return m;
  }
  function polygon(g) {
    const shape = new THREE.Shape(g.pts.map((p) => new THREE.Vector2(num(p[0]) * u, num(p[1]) * u)));
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), glass(g.kind === "answer" ? C.brass : C.teal, 0.5));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.03;
    items.add(mesh);
    g.pts.forEach((p, i) => {
      const q = g.pts[(i + 1) % g.pts.length];
      if (!walls) {
        const r = rod(p, q, C.teal);
        if (r) items.add(r);
        return;
      }
      const A = at(p);
      const B = at(q);
      const d = A.distanceTo(B);
      if (d < 0.01) return;
      const wall = box(d + 0.14, 0.75, 0.14, std(C.stone, { transparent: true, opacity: 0.88 }));
      wall.position.copy(A).add(B).multiplyScalar(0.5).setY(0.38);
      wall.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
      items.add(wall);
    });
  }
  function show(view) {
    if (view.max !== max) {
      build(view.max);
      cursor.visible = false;
    }
    for (const c of [...items.children]) wipe(c);
    for (const axis of view.mirror ?? []) {
      const pane = axis === "x" ? box(2 * HALF + 0.6, 1.5, 0.06, glass(0xbff5ee, 0.3), 0, 0.75, 0) : box(0.06, 1.5, 2 * HALF + 0.6, glass(0xffe9b0, 0.32), 0, 0.75, 0);
      items.add(pane);
    }
    if (view.lit !== undefined) {
      for (const [k, dx, dy] of [[1, 1, 1], [2, -1, 1], [3, -1, -1], [4, 1, -1]]) {
        const lit = k === view.lit;
        if (lit) items.add(box(HALF, 0.02, HALF, glass(C.brass, 0.34), (dx * HALF) / 2, 0, (-dy * HALF) / 2));
        const sign = (d) => (d > 0 ? "+" : "−");
        items.add(put(label(`${["I", "II", "III", "IV"][k - 1]}  (${sign(dx)}, ${sign(dy)})`, { size: 0.72, ring: lit ? "#f2c15b" : null }), dx * HALF * 0.62, 0.5, -dy * HALF * 0.86));
      }
    }
    for (const g of view.polys ?? []) polygon(g);
    for (const s of view.segs ?? []) {
      const r = rod(s.a, s.b, SEG[s.kind] ?? C.coral, 0.16, s.kind === "sky" ? 0.04 : 0.08);
      if (r) items.add(r);
    }
    if (view.path) {
      const zero = [0, 1];
      const turn = [view.path[0], zero];
      for (const r of [rod([zero, zero], turn, C.coral), rod(turn, view.path, C.brass)]) if (r) items.add(r);
    }
    for (const p of view.points ?? []) {
      const g = gem(KIND[p.kind] ?? C.teal);
      g.position.copy(at(p.p, 0.18));
      items.add(g);
      if (p.label) {
        const tag = label(text(p.label), { size: 0.7, ring: "#17324d" });
        tag.position.copy(at(p.p, 1.1));
        items.add(tag);
      }
    }
    engine.wake();
  }
  return {
    root, show, size: [14.6, 12.4],
    cursor(v) {
      const p = Array.isArray(v?.[0]?.[0]) ? v.at(-1) : v; // a list of corners follows the newest one
      if (!p?.length || !max) cursor.visible = false;
      else {
        const from = cursor.position.clone();
        const to = at(p, 0.18);
        const seen = cursor.visible;
        cursor.visible = true;
        engine.tween(seen ? 180 : 0, (k) => cursor.position.lerpVectors(from, to, k));
      }
      engine.wake();
    },
    focus: () => (cursor.visible ? cursor.getWorldPosition(new THREE.Vector3()) : root.getWorldPosition(new THREE.Vector3())),
    read(e) {
      const p = engine.meet(e, new THREE.Plane(new THREE.Vector3(0, 1, 0), -root.position.y));
      if (!p || !max || Math.abs(p.x) > HALF + 0.4 || Math.abs(p.z - root.position.z) > HALF + 0.4) return null;
      return [p.x / u, -(p.z - root.position.z) / u];
    },
  };
}
