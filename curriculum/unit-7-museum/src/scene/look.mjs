// Shared look: palette, materials, shapes, label chips and disposal.
import * as THREE from "three";
import { neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";

export { neon };

export const C = {
  ink: 0x040a18, hull: 0x16294a, hull2: 0x243f68, steel: 0x9fb8dc,
  teal: 0x1fd1c4, cyan: 0x3fd8ff, gold: 0xffc24d, coral: 0xff6a45, ice: 0xdff7ff, white: 0xf4fbff,
};

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2, ...o });
export const metal = (color = C.steel, o = {}) => std(color, { roughness: 0.26, metalness: 0.88, ...o });
/** A lit solid that also gives off its own color. */
export const lit = (color, power = 0.55, o = {}) => std(color, { emissive: color, emissiveIntensity: power, roughness: 0.22, metalness: 0.3, ...o });
export const glass = (color, opacity = 0.2) => std(color, { transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, roughness: 0.05, metalness: 0.45 });

export function put(o, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z);
  return o;
}
export function group(...kids) {
  const g = new THREE.Group();
  g.add(...kids);
  return g;
}
export const mesh = (geometry, material, x, y, z) => put(new THREE.Mesh(geometry, material), x, y, z);
export const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
export const rbox = (w, h, d, mat, x, y, z, r = 0.1) => mesh(roundedBox(w, h, d, r, 2), mat, x, y, z);
export const cyl = (r1, r2, h, mat, seg = 16, x, y, z) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
export const ball = (r, mat, x, y, z, detail = 1) => mesh(new THREE.IcosahedronGeometry(r, detail), mat, x, y, z);
export const ring = (r, tube, mat, x, y, z, seg = 64) => mesh(new THREE.TorusGeometry(r, tube, 8, seg), mat, x, y, z);
/** A ring lying on the floor. */
export const hoop = (r, tube, mat, x, y, z, seg) => {
  const m = ring(r, tube, mat, x, y, z, seg);
  m.rotation.x = Math.PI / 2;
  return m;
};

function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Text that faces the camera: a dark glass chip with light type, so it stays readable over any glow. */
export function labeller() {
  const cache = new Map();
  function make(txt, { color = "#f4fbff", back = "rgba(5,14,32,.93)", size = 0.62, ring: edge = "#3fd8ff" } = {}) {
    const key = [txt, color, back, edge].join("|");
    let hit = cache.get(key);
    if (!hit) {
      const font = '700 52px "Hanken Grotesk", system-ui, sans-serif';
      const probe = document.createElement("canvas").getContext("2d");
      probe.font = font;
      const w = Math.max(76, Math.ceil(probe.measureText(txt).width) + 44);
      const map = paint(w, 76, (g) => {
        if (back) {
          g.fillStyle = back;
          g.beginPath();
          g.roundRect(3, 3, w - 6, 70, 26);
          g.fill();
          if (edge) {
            g.strokeStyle = edge;
            g.lineWidth = 4;
            g.stroke();
          }
        }
        g.font = font;
        g.textAlign = "center";
        g.textBaseline = "middle";
        if (!back) {
          g.lineWidth = 8;
          g.strokeStyle = "rgba(3,10,24,.9)";
          g.strokeText(txt, w / 2, 41);
        }
        g.fillStyle = color;
        g.fillText(txt, w / 2, 41);
      });
      map.minFilter = THREE.LinearFilter;
      map.generateMipmaps = false;
      hit = { mat: new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false }), ratio: w / 76 };
      cache.set(key, hit);
    }
    const s = new THREE.Sprite(hit.mat);
    s.scale.set(size * hit.ratio, size, 1);
    s.renderOrder = 10;
    return s;
  }
  make.dispose = () => {
    for (const { mat } of cache.values()) {
      mat.map.dispose();
      mat.dispose();
    }
    cache.clear();
  };
  return make;
}

/** Free every geometry and material under a node. Label materials belong to their labeller. */
export function wipe(root) {
  root.traverse((o) => {
    if (o.isSprite) return;
    o.geometry?.dispose();
    for (const m of [o.material].flat()) m?.dispose();
  });
  root.removeFromParent();
}
