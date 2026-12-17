// Shared look: palette, painted textures, label sprites and disposal. Light is painted into textures, so the
// building reads as lit stone without real-time shadows.
import * as THREE from "three";

export const C = { navy: 0x17324d, teal: 0x1fa6a2, glow: 0x6fe3d6, stone: 0xe9dfc8, sand: 0xcdb98f, rock: 0x8d7c5e, brass: 0xf2c15b, brassDeep: 0x9a6d1c, coral: 0xe0684a, white: 0xfffdf8, deep: 0x0b2f3c };

export function paint(w, h, draw, { repeat = false } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export const brass = () => std(C.brass, { roughness: 0.32, metalness: 0.85 });
export const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
export const glass = (color, opacity = 0.25) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

export const box = (w, h, d, mat, x = 0, y = 0, z = 0) => put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z);
export const cyl = (r1, r2, h, mat, seg = 16, x = 0, y = 0, z = 0) => put(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat), x, y, z);
export const ball = (r, mat, x = 0, y = 0, z = 0, d = 1) => put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, d), mat), x, y, z);
export function put(o, x, y, z) {
  o.position.set(x, y, z);
  return o;
}
export function group(...kids) {
  const g = new THREE.Group();
  g.add(...kids);
  return g;
}

/** A stone wall with courses, a pool of light from above and darkened corners. */
export function wallTexture(deep, seed = 1, rows = 6) {
  return paint(1024, 512, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, 0, h);
    for (const [at, col] of deep ? [[0, "#2c7f86"], [0.6, "#14505c"], [1, "#0b3441"]] : [[0, "#f6ead0"], [0.6, "#dfcda6"], [1, "#b39c6f"]]) base.addColorStop(at, col);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    let n = seed * 9301;
    const rand = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let row = 0; row < rows; row++) {
      const y = (row * h) / rows;
      let x = -rand() * 80;
      while (x < w) {
        const bw = (60 + rand() * 60) * (6 / rows);
        g.fillStyle = rand() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(20,30,40,.05)";
        g.fillRect(x + 1, y + 1, bw - 2, h / rows - 2);
        g.strokeStyle = deep ? "rgba(4,24,32,.35)" : "rgba(90,66,30,.25)";
        g.strokeRect(x, y, bw, h / rows);
        x += bw;
      }
    }
    const lamp = g.createRadialGradient(w / 2, h * 0.1, 10, w / 2, h * 0.3, w * 0.62);
    lamp.addColorStop(0, deep ? "rgba(160,255,240,.55)" : "rgba(255,246,214,.75)");
    lamp.addColorStop(0.5, "rgba(255,255,255,0)");
    lamp.addColorStop(1, deep ? "rgba(2,16,24,.6)" : "rgba(70,48,18,.4)");
    g.fillStyle = lamp;
    g.fillRect(0, 0, w, h);
  });
}
export const softDot = () => paint(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,.45)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
});
/** Rippled light for the water: two copies drift past each other. */
export const caustics = () => paint(256, 256, (g) => {
  g.strokeStyle = "rgba(190,255,245,.5)";
  for (let i = 0; i < 7; i++) {
    for (const dy of [-256, 0, 256]) {
      g.lineWidth = 2 + (i % 3);
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) {
        const a = (x / 256) * Math.PI * 2;
        const y = i * 37 + dy + 16 * Math.sin(a + i) + 9 * Math.sin(2 * a + i * 2);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  }
}, { repeat: true });

/** Text that faces the camera. Textures are cached for the life of one scene. */
export function labeller() {
  const cache = new Map();
  function make(txt, { color = "#17324d", back = "rgba(255,253,248,.94)", size = 0.62, ring = null } = {}) {
    const key = [txt, color, back, ring].join("|");
    let hit = cache.get(key);
    if (!hit) {
      const font = '700 52px "Hanken Grotesk", system-ui, sans-serif';
      const probe = document.createElement("canvas").getContext("2d");
      probe.font = font;
      const w = Math.ceil(probe.measureText(txt).width) + 40;
      const map = paint(w, 76, (g) => {
        if (back) {
          g.fillStyle = back;
          g.beginPath();
          g.roundRect(3, 3, w - 6, 70, 30);
          g.fill();
          if (ring) {
            g.strokeStyle = ring;
            g.lineWidth = 5;
            g.stroke();
          }
        }
        g.font = font;
        g.fillStyle = color;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(txt, w / 2, 41);
      });
      map.minFilter = THREE.LinearFilter;
      map.generateMipmaps = false;
      hit = { mat: new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, toneMapped: false }), ratio: w / 76 };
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

/** Free every geometry, material and texture under a node. Label materials belong to their labeller. */
export function wipe(root) {
  root.traverse((o) => {
    if (o.isSprite) return;
    o.geometry?.dispose();
    for (const m of [o.material].flat().filter(Boolean)) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
      m.dispose();
    }
    if (o.isInstancedMesh) o.dispose();
  });
  root.removeFromParent();
}
