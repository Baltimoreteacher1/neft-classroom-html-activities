// Shared building blocks for the Language Worlds scenes: unit geometries scaled per piece (so a rebuild allocates
// almost nothing), cached palette materials, see-through "ghost" parts with a dashed outline, thin rods and soft glows.
// Everything here is drawn from data a world computed; nothing here decides anything.
import { PALETTE as P } from "./stage3d.js";

export function kit(T) {
  const g = {
    box: new T.BoxGeometry(1, 1, 1),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 28),
    cone: new T.ConeGeometry(0.5, 1, 4),
    sphere: new T.SphereGeometry(0.5, 20, 14),
    edges: new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)),
  };
  const cache = new Map();
  const mat = (color, o = {}) => {
    const key = `${color}|${JSON.stringify(o)}`;
    if (!cache.has(key))
      cache.set(key, new T.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04, ...o }));
    return cache.get(key);
  };
  const ghost = new T.MeshStandardMaterial({
    color: P.tealLight,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    roughness: 1,
  });
  const dash = new T.LineDashedMaterial({ color: P.tealDeep, dashSize: 0.18, gapSize: 0.12 });
  for (const m of [ghost, dash]) m.userData.shared = true;
  for (const x of Object.values(g)) x.userData.shared = true;
  return {
    g,
    mat: (c, o) => {
      const m = mat(c, o);
      m.userData.shared = true;
      return m;
    },
    ghost,
    dash,
    dispose() {
      for (const x of Object.values(g)) x.dispose();
      for (const m of cache.values()) m.dispose();
      ghost.dispose();
      dash.dispose();
    },
  };
}

/** A mesh of a shared unit geometry, scaled and placed. */
export function part(T, geo, material, [sx, sy, sz], [x, y, z], ghost = false, K = null) {
  const m = new T.Mesh(geo, ghost ? K.ghost : material);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = !ghost;
  m.receiveShadow = true;
  if (ghost && geo === K.g.box) {
    const e = new T.LineSegments(K.g.edges, K.dash);
    e.computeLineDistances();
    m.add(e);
  }
  return m;
}

/** A thin cylinder from a to b (cables, rails). */
export function rod(T, K, a, b, r, color) {
  const A = new T.Vector3(...a);
  const B = new T.Vector3(...b);
  const len = A.distanceTo(B);
  const m = new T.Mesh(K.g.cyl, K.mat(color));
  m.scale.set(r * 2, len, r * 2);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = true;
  return m;
}

export function glow(T, color, size) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, `${color}ee`);
  r.addColorStop(1, `${color}00`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  s.scale.set(size, size, 1);
  return s;
}
