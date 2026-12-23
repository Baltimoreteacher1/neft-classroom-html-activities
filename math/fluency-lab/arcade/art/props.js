// Low-poly pieces the arcade worlds share. Everything is drawn in code: no downloads, no licences to track.
import { THREE } from "../engine/stage3.js";

export const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, flatShading: true, ...extra });
export const smooth = (color, extra = {}) => mat(color, { flatShading: false, roughness: 0.5, ...extra });

export function mesh(geometry, material, [x, y, z] = [0, 0, 0], { cast = true, receive = false } = {}) {
  const m = new THREE.Mesh(geometry, typeof material === "string" ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}
export const group = (...parts) => {
  const g = new THREE.Group();
  if (parts.length) g.add(...parts);
  return g;
};
const { BoxGeometry: Box, SphereGeometry: Ball, ConeGeometry: Cone, CylinderGeometry: Tube, OctahedronGeometry: Octa, DodecahedronGeometry: Dodeca, IcosahedronGeometry: Ico, TorusGeometry: Ring } = THREE;

export const tree = (h = 1, leaf = "#3f8f5b") =>
  group(
    mesh(new Tube(0.07 * h, 0.11 * h, 0.5 * h, 6), "#8a5a35", [0, 0.25 * h, 0]),
    mesh(new Cone(0.48 * h, 0.75 * h, 7), leaf, [0, 0.8 * h, 0]),
    mesh(new Cone(0.36 * h, 0.62 * h, 7), leaf, [0, 1.18 * h, 0]),
  );
export function palm(h = 1.6) {
  const g = group();
  for (let i = 0; i < 4; i += 1) g.add(mesh(new Tube(0.06, 0.08, h / 4 + 0.03, 6), "#a87b4f", [i * i * 0.03, (h / 4) * (i + 0.5), 0]));
  for (let i = 0; i < 6; i += 1) {
    const leaf = mesh(new Cone(0.14, 0.95, 4), "#3a9a5f");
    const arm = group(leaf);
    leaf.scale.z = 0.3;
    leaf.rotation.x = Math.PI / 2 + 0.35;
    leaf.position.set(0, -0.08, 0.42);
    arm.position.set(0.27, h, 0);
    arm.rotation.y = (i / 6) * Math.PI * 2;
    g.add(arm);
  }
  return g;
}
export const rock = (r = 0.4, color = "#8d95a1") => {
  const m = mesh(new Dodeca(r, 0), color);
  m.scale.y = 0.7;
  return m;
};
export const cloud = (s = 1) => {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, flatShading: true });
  const g = group(mesh(new Ico(0.7, 1), m, [0, 0, 0], { cast: false }), mesh(new Ico(0.5, 1), m, [0.75, -0.1, 0.1], { cast: false }), mesh(new Ico(0.55, 1), m, [-0.7, -0.12, 0], { cast: false }));
  g.scale.set(s, s * 0.7, s);
  return g;
};
export const crystal = (color = "#35c4c0", s = 0.3) => {
  const m = mesh(new Octa(s, 0), mat(color, { emissive: color, emissiveIntensity: 0.35, roughness: 0.25 }));
  m.scale.y = 1.5;
  return m;
};
export function star(color = "#ffc53d", r = 0.4) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const d = i % 2 ? r * 0.48 : r;
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: r * 0.28, bevelEnabled: true, bevelSize: r * 0.08, bevelThickness: r * 0.08, bevelSegments: 1 });
  geometry.center();
  return mesh(geometry, mat(color, { emissive: color, emissiveIntensity: 0.25 }));
}
export function chest() {
  const lid = group(mesh(new Tube(0.36, 0.36, 0.9, 10, 1, false, 0, Math.PI), "#b4713a"), mesh(new Box(0.12, 0.1, 0.76), "#f0c04a", [0, 0, 0]));
  lid.children[0].rotation.z = Math.PI / 2;
  lid.position.set(0, 0.5, -0.36);
  lid.children.forEach((c) => (c.position.z += 0.36));
  const g = group(mesh(new Box(0.9, 0.5, 0.72), "#9a5c2c", [0, 0.25, 0]), mesh(new Box(0.14, 0.2, 0.06), "#f0c04a", [0, 0.42, 0.38]), lid);
  g.userData.lid = lid;
  return g;
}
export const flag = (color = "#d9483b") => {
  const cloth = mesh(new Box(0.7, 0.4, 0.04), color, [0.38, 1.35, 0]);
  const g = group(mesh(new Tube(0.04, 0.04, 1.6, 6), "#f4efe4", [0, 0.8, 0]), cloth);
  g.userData.cloth = cloth;
  return g;
};

// Pip, the arcade's explorer: a small round robot with an antenna. Faces +z.
export function pip(color = "#ff8a4c") {
  const shell = smooth(color);
  const dark = smooth("#1c2b45");
  const eye = () => mesh(new Ball(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: "#aef6ea" }), [0, 0, 0], { cast: false });
  const face = mesh(new Ball(0.27, 18, 12), dark, [0, 0.72, 0.11]);
  face.scale.set(1, 0.72, 0.8);
  const [a, b] = [eye(), eye()];
  a.position.set(-0.1, 0.74, 0.325);
  b.position.set(0.1, 0.74, 0.325);
  const feet = [-1, 1].map((side) => mesh(new Ball(0.11, 10, 8), dark, [side * 0.14, 0.09, 0.02]));
  const arms = [-1, 1].map((side) => mesh(new Ball(0.09, 10, 8), shell, [side * 0.36, 0.42, 0.04]));
  const body = mesh(new Ball(0.3, 18, 14), shell, [0, 0.38, 0]);
  const g = group(body, mesh(new Ball(0.32, 18, 14), shell, [0, 0.72, 0]), face, a, b, ...feet, ...arms, mesh(new Tube(0.015, 0.015, 0.2, 5), dark, [0, 1.1, 0]), mesh(new Ball(0.055, 10, 8), mat("#ffd34d", { emissive: "#ffd34d", emissiveIntensity: 0.5 }), [0, 1.22, 0]));
  g.userData = { feet, arms };
  return g;
}
export function frog() {
  const skin = smooth("#59b84f");
  const pale = smooth("#d9efb0");
  const body = mesh(new Ball(0.34, 18, 12), skin, [0, 0.28, 0]);
  body.scale.set(1.05, 0.8, 1.1);
  const belly = mesh(new Ball(0.25, 14, 10), pale, [0, 0.23, 0.17]);
  const g = group(body, belly);
  for (const s of [-1, 1]) {
    g.add(mesh(new Ball(0.12, 12, 10), skin, [s * 0.17, 0.52, 0.12]), mesh(new Ball(0.085, 12, 10), smooth("#ffffff"), [s * 0.17, 0.55, 0.18]), mesh(new Ball(0.045, 8, 8), smooth("#14202e"), [s * 0.17, 0.56, 0.25]));
    const leg = mesh(new Ball(0.16, 12, 8), skin, [s * 0.34, 0.15, -0.12]);
    leg.scale.set(0.7, 0.7, 1.3);
    g.add(leg);
  }
  return g;
}

// A floating or sea-level island: grass, soil and an uneven rocky underside.
export function island(r = 2, { grass = "#69b765", soil = "#b98855", under = "#8c6a4a", depth = 1.6, sides = 9 } = {}) {
  const base = mesh(new Cone(r * 0.96, depth, sides, 2), under, [0, -depth / 2 - 0.34, 0]);
  base.rotation.x = Math.PI;
  const p = base.geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const k = Math.sin(i * 12.9) * 0.09 * r;
    if (Math.abs(p.getY(i)) < depth / 2 - 0.01) p.setXYZ(i, p.getX(i) + k, p.getY(i), p.getZ(i) - k);
  }
  base.geometry.computeVertexNormals();
  return group(
    mesh(new Tube(r, r * 0.98, 0.16, sides), grass, [0, -0.08, 0], { receive: true }),
    mesh(new Tube(r * 0.98, r * 0.96, 0.2, sides), soil, [0, -0.25, 0]),
    base,
  );
}

// Text as a crisp card texture. `wide` is width over height.
export function textTexture(text, { color = "#14284b", bg = "#ffffff", wide = 2, line = "rgba(20,40,75,.18)", radius = 0.18, size = 0.62 } = {}) {
  const h = 160;
  const w = Math.round(h * wide);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (bg) {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(4, 4, w - 8, h - 8, h * radius);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = line;
    g.stroke();
  }
  let px = h * size;
  const font = () => { g.font = `700 ${px}px Lexend, Arial, sans-serif`; };
  font();
  while (g.measureText(text).width > w * 0.86 && px > 26) { px *= 0.93; font(); }
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + px * 0.05);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function sign(text, { height = 0.6, wide = 2, both = false, ...look } = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(height * wide, height),
    new THREE.MeshBasicMaterial({ map: textTexture(text, { wide, ...look }), transparent: true, side: both ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false, fog: false }),
  );
  // Layer 1: drawn after every effect, so the words stay crisp.
  m.layers.set(1);
  m.userData.say = (next, style = {}) => {
    m.material.map.dispose();
    m.material.map = textTexture(next, { wide, ...look, ...style });
    m.material.needsUpdate = true;
  };
  return m;
}
// A label that always faces the camera.
export function tag(text, { height = 0.5, wide = 2, ...look } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture(text, { wide, ...look }), depthTest: false, fog: false }));
  s.scale.set(height * wide, height, 1);
  s.renderOrder = 5;
  s.layers.set(1);
  return s;
}

// A burst of small tumbling pieces. Skipped under reduced motion because the tween jumps to its end.
export function burst(stage, at, colors = ["#ffc53d", "#35c4c0", "#ff8a4c", "#ffffff"], count = 26, power = 2.4) {
  const geometry = new THREE.TetrahedronGeometry(0.1);
  const bits = Array.from({ length: count }, (_, i) => {
    const b = mesh(geometry, new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }), at, { cast: false });
    const a = i * 2.4;
    b.userData.v = [Math.cos(a) * power * (0.4 + (i % 5) / 6), power * (0.9 + (i % 7) / 7), Math.sin(a) * power * (0.4 + (i % 3) / 4)];
    stage.scene.add(b);
    return b;
  });
  return stage
    .tween(900, (_, t = 1) => {
      for (const b of bits) {
        const [x, y, z] = b.userData.v;
        b.position.set(at[0] + x * t, at[1] + y * t - 4 * t * t, at[2] + z * t);
        b.rotation.set(t * 9, t * 7, 0);
        b.scale.setScalar(1 - t);
      }
    })
    .then(() => bits.forEach((b) => { b.removeFromParent(); b.material.dispose(); }))
    .then(() => geometry.dispose());
}
export { Ring, Box, Ball, Tube, Cone, Ico };
