// Rate Works — the 3D island. Visual only: it shows what logic.js decided and
// never decides anything itself. Loaded lazily; if WebGL is missing or the
// student picks the flat view, the game runs on the 2D diagram instead.
//
// Art direction: a warm late-afternoon island floating over a sea of cloud.
// Palette from the EduWonderLab tokens: navy #17324D, teal #1FA6A2,
// amber #F2C15B, warm off-white #F7F4EC, body #24323F. No purple.

import * as THREE from "/assets/vendor/three-0.160.0/build/three.module.js";
import { MACHINES } from "./content.js";

const C = {
  navy: 0x17324d,
  navyDeep: 0x0f2236,
  teal: 0x1fa6a2,
  tealDark: 0x14706d,
  amber: 0xf2c15b,
  amberDeep: 0xc98d22,
  cream: 0xf7f4ec,
  ink: 0x24323f,
  grass: 0x5fae7f,
  grassDark: 0x3f8a63,
  rock: 0x8a6a4f,
  rockDark: 0x5e4636,
  wood: 0x9b6a43,
  smoke: 0x9aa7b2,
};

/* Small value-noise for the island surface (deterministic, no dependency). */
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.6 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.1;

/* Easing */
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOutBack = (t) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

export function createWorld(host, { reducedMotion = false, onPick = () => {} } = {}) {
  let reduced = reducedMotion;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.className = "rw-canvas";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf3d9a8, 26, 70);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  camera.position.set(0, 9, 19);

  /* Sky dome: vertex-colour gradient, navy above to amber at the horizon. */
  {
    const g = new THREE.SphereGeometry(90, 32, 16);
    const col = [];
    const top = new THREE.Color(C.navy);
    const mid = new THREE.Color(0x4f7fa0);
    const hor = new THREE.Color(0xf6cf8a);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i) / 90;
      const c = h > 0.25 ? mid.clone().lerp(top, Math.min(1, (h - 0.25) / 0.75)) : hor.clone().lerp(mid, Math.max(0, (h + 0.1) / 0.35));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
    scene.add(new THREE.Mesh(g, m));
  }

  /* Lights: warm sun, cool bounce from the sky. */
  const hemi = new THREE.HemisphereLight(0xffe7c2, 0x2b4a63, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd59a, 2.1);
  sun.position.set(-12, 18, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x8fd3cf, 0.6);
  rim.position.set(10, 6, -12);
  scene.add(rim);

  /* Island: noise-shaped top, tapered rock underside. */
  const island = new THREE.Group();
  scene.add(island);
  {
    const top = new THREE.CircleGeometry(10, 64, 0, Math.PI * 2);
    top.rotateX(-Math.PI / 2);
    // Subdivide by rebuilding as a polar grid for smoother noise.
    const rings = 22;
    const segs = 72;
    const pos = [];
    const col = [];
    const idx = [];
    const grass = new THREE.Color(C.grass);
    const grassD = new THREE.Color(C.grassDark);
    const sand = new THREE.Color(0xe6cf9c);
    for (let r = 0; r <= rings; r++) {
      for (let s = 0; s <= segs; s++) {
        const rr = (r / rings) * 10;
        const a = (s / segs) * Math.PI * 2;
        const x = Math.cos(a) * rr;
        const z = Math.sin(a) * rr;
        const edge = r / rings;
        // Flat plateau where machines stand, gentle hills between, a soft rim.
        const n = fbm(x * 0.25 + 10, z * 0.25 + 4);
        const y = (n - 0.45) * 0.7 * (edge > 0.35 ? 1 : edge / 0.35) - Math.max(0, edge - 0.9) * 3;
        pos.push(x, y, z);
        const c = edge > 0.93 ? sand : grassD.clone().lerp(grass, n);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const a = r * (segs + 1) + s;
        const b = a + segs + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    top.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    mesh.receiveShadow = true;
    island.add(mesh);

    const under = new THREE.ConeGeometry(10, 9, 40, 6, true);
    const up = under.attributes.position;
    const uc = [];
    const rk = new THREE.Color(C.rock);
    const rkd = new THREE.Color(C.rockDark);
    for (let i = 0; i < up.count; i++) {
      const x = up.getX(i);
      const y = up.getY(i);
      const z = up.getZ(i);
      const k = 1 + (fbm(x * 0.6, z * 0.6 + y * 0.3) - 0.5) * 0.35;
      up.setXYZ(i, x * k, y, z * k);
      const c = rkd.clone().lerp(rk, fbm(x, y));
      uc.push(c.r, c.g, c.b);
    }
    under.setAttribute("color", new THREE.Float32BufferAttribute(uc, 3));
    under.rotateX(Math.PI);
    under.translate(0, -4.6, 0);
    under.computeVertexNormals();
    const um = new THREE.Mesh(under, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
    island.add(um);
  }

  /* Cloud sea: soft clusters of spheres below the island. */
  const clouds = new THREE.Group();
  scene.add(clouds);
  {
    const cm = new THREE.MeshStandardMaterial({ color: 0xfff6e6, roughness: 1, transparent: true, opacity: 0.92 });
    const sg = new THREE.SphereGeometry(1, 14, 10);
    for (let i = 0; i < 26; i++) {
      const g = new THREE.Group();
      const a = (i / 26) * Math.PI * 2 + hash2(i, 3);
      const r = 14 + hash2(i, 7) * 14;
      g.position.set(Math.cos(a) * r, -7 - hash2(i, 9) * 4, Math.sin(a) * r);
      for (let j = 0; j < 4; j++) {
        const s = new THREE.Mesh(sg, cm);
        const sc = 1.6 + hash2(i, j) * 1.8;
        s.scale.set(sc * 1.4, sc * 0.7, sc);
        s.position.set((j - 1.5) * 1.6, hash2(j, i) * 0.6, hash2(i + j, 1) * 1.2);
        g.add(s);
      }
      clouds.add(g);
    }
  }

  /* Dock and boat. */
  const boat = new THREE.Group();
  {
    const dock = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 4), new THREE.MeshStandardMaterial({ color: C.wood, roughness: 0.8 }));
    dock.position.set(0, 0.05, 11);
    dock.castShadow = dock.receiveShadow = true;
    island.add(dock);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.8, 1, 6, 1), new THREE.MeshStandardMaterial({ color: C.navy, roughness: 0.5, metalness: 0.2 }));
    hull.scale.set(1, 1, 2.2);
    hull.castShadow = true;
    boat.add(hull);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3, 3), new THREE.MeshStandardMaterial({ color: C.cream, roughness: 0.7 }));
    sail.position.y = 2;
    sail.castShadow = true;
    boat.add(sail);
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 14), new THREE.MeshStandardMaterial({ color: C.amber, roughness: 0.5 }));
    balloon.position.y = 4.4;
    balloon.scale.set(1, 1.2, 1);
    boat.add(balloon);
    boat.position.set(3.2, 0.2, 12.5);
    scene.add(boat);
  }

  /* Machines around the plateau. */
  const machines = {};
  const pickables = [];
  const metal = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.35, ...extra });
  MACHINES.forEach((spec, i) => {
    const g = new THREE.Group();
    const a = Math.PI / 2 + (i - 2) * 0.78;
    const r = 5.6;
    g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 0.6);
    g.lookAt(0, 0, 14);
    island.add(g);
    const part = (mesh, id) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.part = id;
      mesh.userData.machine = spec.id;
      pickables.push(mesh);
      return mesh;
    };
    const base = part(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 1.6), metal(C.navy, { metalness: 0.15, roughness: 0.7 })), "base");
    base.position.y = 0.25;
    g.add(base);
    const body = part(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 1.6, 20), metal(C.cream, { metalness: 0.1, roughness: 0.55 })), "body");
    body.position.y = 1.3;
    g.add(body);
    // Lever (independent): teal arm on the left.
    const leverPivot = new THREE.Group();
    leverPivot.position.set(-1, 1.2, 0);
    g.add(leverPivot);
    const arm = part(new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), metal(C.teal)), "lever");
    arm.position.y = 0.6;
    leverPivot.add(arm);
    const knob = part(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), metal(C.teal, { roughness: 0.3 })), "lever");
    knob.position.y = 1.3;
    leverPivot.add(knob);
    leverPivot.rotation.z = 0.5;
    // Gear (rate): amber toothed wheel on the front.
    const gear = new THREE.Group();
    const gearMat = metal(C.amber, { metalness: 0.55, roughness: 0.35 });
    const disc = part(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 24), gearMat), "gear");
    disc.rotation.x = Math.PI / 2;
    gear.add(disc);
    for (let t = 0; t < 10; t++) {
      const tooth = part(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.14), gearMat), "gear");
      const ta = (t / 10) * Math.PI * 2;
      tooth.position.set(Math.cos(ta) * 0.52, Math.sin(ta) * 0.52, 0);
      tooth.rotation.z = ta;
      gear.add(tooth);
    }
    gear.position.set(0, 1.35, 0.78);
    g.add(gear);
    // Hopper (dependent): open funnel on the right.
    const hopper = part(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.25, 0.8, 18, 1, true), metal(C.amberDeep, { side: THREE.DoubleSide, metalness: 0.3 })), "hopper");
    hopper.position.set(1.15, 1.1, 0);
    g.add(hopper);
    // Logbook (table): a cream board on a post.
    const board = part(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.06), new THREE.MeshStandardMaterial({ color: C.cream, roughness: 0.9 })), "table");
    board.position.set(-0.9, 0.95, 0.85);
    board.rotation.y = 0.25;
    g.add(board);
    for (let l = 0; l < 4; l++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.01), new THREE.MeshBasicMaterial({ color: C.ink }));
      line.position.set(0, 0.28 - l * 0.18, 0.035);
      board.add(line);
    }
    // Plotter (graph): navy screen with teal dots.
    const screen = part(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.08), metal(C.navyDeep, { metalness: 0.2 })), "plotter");
    screen.position.set(0, 2.45, 0.1);
    g.add(screen);
    for (let d = 1; d <= 3; d++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: C.teal }));
      dot.position.set(-0.3 + d * 0.17, -0.22 + d * 0.13, 0.05);
      screen.add(dot);
    }
    // Console (equation): small desk.
    const desk = part(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.45), metal(C.tealDark, { metalness: 0.2 })), "console");
    desk.position.set(0.95, 0.5, 0.95);
    g.add(desk);
    // Lamp: lights when the machine is restored.
    const lampMat = new THREE.MeshStandardMaterial({ color: C.cream, emissive: C.amber, emissiveIntensity: 0, roughness: 0.3 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), lampMat);
    lamp.position.set(0, 2.95, 0.1);
    g.add(lamp);
    const light = new THREE.PointLight(0xffc870, 0, 5, 2);
    light.position.copy(lamp.position);
    g.add(light);
    machines[spec.id] = { group: g, lever: leverPivot, gear, hopper, lamp, lampMat, light, restored: false, base: g.position.clone() };
  });

  /* Crates: one instanced mesh, items fly from a hopper to the boat. */
  const MAX_ITEMS = 60;
  const crateGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const crateMat = new THREE.MeshStandardMaterial({ color: C.amber, roughness: 0.6 });
  const crates = new THREE.InstancedMesh(crateGeo, crateMat, MAX_ITEMS);
  crates.castShadow = true;
  crates.count = 0;
  scene.add(crates);
  const flights = [];

  /* Particles: sparks and smoke as additive / alpha point sprites (own code, no library). */
  const sprite = (() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const x = cv.getContext("2d");
    const grd = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.4, "rgba(255,255,255,0.6)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = grd;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const bursts = [];
  function burst(at, { color = C.amber, count = 40, speed = 3, life = 1.1, size = 0.28, additive = true, rise = 0 }) {
    if (reduced) return;
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    const v = [];
    for (let i = 0; i < count; i++) {
      p.set([at.x, at.y, at.z], i * 3);
      const a = Math.random() * Math.PI * 2;
      const e = Math.random() * Math.PI - Math.PI / 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      v.push([Math.cos(a) * Math.cos(e) * s, Math.abs(Math.sin(e)) * s + rise, Math.sin(a) * Math.cos(e) * s]);
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({
      color,
      size,
      map: sprite,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const pts = new THREE.Points(g, m);
    scene.add(pts);
    bursts.push({ pts, v, t: 0, life, gravity: additive ? 4 : -0.6 });
    wake();
  }

  /* Tweens */
  const tweens = [];
  function tween(dur, fn, ease = easeInOutCubic) {
    return new Promise((resolve) => {
      if (reduced || dur <= 0) {
        fn(1);
        render();
        resolve();
        return;
      }
      tweens.push({ t: 0, dur, fn, ease, resolve });
      wake();
    });
  }

  /* Camera focus */
  const camTarget = new THREE.Vector3(0, 1, 0);
  const lookAt = new THREE.Vector3(0, 1, 0);
  function focusPose(id) {
    if (!id || !machines[id]) return { pos: new THREE.Vector3(0, 9.5, 20), look: new THREE.Vector3(0, 0.5, 2) };
    const m = machines[id];
    const wp = new THREE.Vector3();
    m.group.getWorldPosition(wp);
    const dir = new THREE.Vector3(0, 0, 14).sub(wp).setY(0).normalize();
    return { pos: wp.clone().add(dir.multiplyScalar(6.2)).add(new THREE.Vector3(0, 3.1, 0)), look: wp.clone().add(new THREE.Vector3(0, 1.4, 0)) };
  }
  let focused = null;
  async function focus(id) {
    focused = id;
    const { pos, look } = focusPose(id);
    const p0 = camera.position.clone();
    const l0 = lookAt.clone();
    await tween(
      0.9,
      (k) => {
        camera.position.lerpVectors(p0, pos, k);
        lookAt.lerpVectors(l0, look, k);
        camTarget.copy(lookAt);
      },
      easeInOutCubic,
    );
  }

  /* Highlight a part (Word Bench). */
  let glowParts = [];
  function highlightPart(machineId, partId) {
    for (const mesh of glowParts) mesh.material.emissive?.setHex(mesh.userData.emissive0 ?? 0);
    glowParts = [];
    if (!partId) return render();
    for (const mesh of pickables) {
      if (mesh.userData.machine === machineId && mesh.userData.part === partId && mesh.material.emissive) {
        if (mesh.userData.emissive0 == null) mesh.userData.emissive0 = mesh.material.emissive.getHex();
        mesh.material = mesh.material.clone();
        mesh.material.emissive.setHex(C.teal);
        mesh.material.emissiveIntensity = 0.6;
        glowParts.push(mesh);
      }
    }
    render();
  }

  /* Machine actions */
  async function crank(id, turns) {
    const m = machines[id];
    const n = Math.min(turns, 8);
    for (let i = 0; i < n; i++) {
      await tween(0.16, (k) => {
        m.lever.rotation.z = 0.5 - Math.sin(k * Math.PI) * 1.1;
        m.gear.rotation.z -= 0.08;
      });
    }
  }

  async function emit(id, count) {
    const m = machines[id];
    const from = new THREE.Vector3();
    m.hopper.getWorldPosition(from);
    from.y += 0.4;
    const to = boat.position.clone().add(new THREE.Vector3(0, 0.7, 0));
    const shown = Math.min(count, MAX_ITEMS);
    if (reduced) {
      crates.count = Math.min(MAX_ITEMS, crates.count + shown);
      const mtx = new THREE.Matrix4();
      for (let i = 0; i < crates.count; i++) {
        mtx.makeTranslation(to.x + ((i % 4) - 1.5) * 0.3, to.y + Math.floor(i / 16) * 0.3, to.z + ((Math.floor(i / 4) % 4) - 1.5) * 0.3);
        crates.setMatrixAt(i, mtx);
      }
      crates.instanceMatrix.needsUpdate = true;
      render();
      return;
    }
    const start = crates.count;
    for (let i = 0; i < shown && start + i < MAX_ITEMS; i++) {
      const slot = start + i;
      const end = to.clone().add(new THREE.Vector3(((slot % 4) - 1.5) * 0.3, Math.floor(slot / 16) * 0.3, ((Math.floor(slot / 4) % 4) - 1.5) * 0.3));
      flights.push({ slot, from: from.clone(), to: end, t: -i * 0.06, dur: 0.75 });
    }
    crates.count = Math.min(MAX_ITEMS, start + shown);
    wake();
    await new Promise((r) => setTimeout(r, 750 + shown * 60));
  }

  function clearCrates() {
    crates.count = 0;
    flights.length = 0;
    render();
  }

  async function jam(id) {
    const m = machines[id];
    const wp = new THREE.Vector3();
    m.group.getWorldPosition(wp);
    burst(wp.clone().add(new THREE.Vector3(0, 2, 0)), { color: C.smoke, count: 26, speed: 0.8, life: 1.6, size: 0.9, additive: false, rise: 0.9 });
    burst(wp.clone().add(new THREE.Vector3(0, 1.3, 0.8)), { color: 0xffe2a8, count: 18, speed: 3.2, life: 0.5, size: 0.18 });
    const base = m.group.position.clone();
    await tween(0.5, (k) => {
      const s = (1 - k) * 0.08;
      m.group.position.set(base.x + Math.sin(k * 60) * s, base.y, base.z + Math.cos(k * 47) * s);
    });
    m.group.position.copy(base);
  }

  async function restore(id) {
    const m = machines[id];
    m.restored = true;
    const wp = new THREE.Vector3();
    m.lamp.getWorldPosition(wp);
    burst(wp, { color: C.amber, count: 46, speed: 3.4, life: 1.2, size: 0.3 });
    await tween(
      0.6,
      (k) => {
        m.lampMat.emissiveIntensity = k * 2.2;
        m.light.intensity = k * 6;
        const s = 1 + Math.sin(k * Math.PI) * 0.35;
        m.lamp.scale.setScalar(s);
      },
      easeOutBack,
    );
  }

  function setRestored(ids) {
    for (const [id, m] of Object.entries(machines)) {
      const on = ids.includes(id);
      m.restored = on;
      m.lampMat.emissiveIntensity = on ? 2.2 : 0;
      m.light.intensity = on ? 6 : 0;
    }
    render();
  }

  async function sail() {
    const p0 = boat.position.clone();
    await tween(2.2, (k) => {
      boat.position.set(p0.x + k * 10, p0.y + k * 5, p0.z + k * 10);
    }, easeInOutCubic);
    boat.position.copy(p0);
    clearCrates();
  }

  /* Picking */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function onPointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (hit) onPick(hit.object.userData.machine, hit.object.userData.part);
  }
  renderer.domElement.addEventListener("pointerup", onPointer);

  /* Size */
  function resize() {
    const w = host.clientWidth || 300;
    const h = host.clientHeight || 200;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 520 ? 52 : 42;
    camera.updateProjectionMatrix();
    render();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  /* Loop: renders only while something moves. */
  let raf = 0;
  let last = 0;
  let idleT = 0;
  function wake() {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let busy = false;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(tw.ease(k));
      if (k >= 1) {
        tweens.splice(i, 1);
        tw.resolve();
      } else busy = true;
    }
    const mtx = new THREE.Matrix4();
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.t += dt;
      const k = Math.max(0, Math.min(1, f.t / f.dur));
      const e = easeOutCubic(k);
      const p = f.from.clone().lerp(f.to, e);
      p.y += Math.sin(k * Math.PI) * 2.2;
      mtx.makeRotationY(k * 3);
      mtx.setPosition(p);
      crates.setMatrixAt(f.slot, mtx);
      if (k >= 1) flights.splice(i, 1);
      else busy = true;
    }
    if (flights.length || busy) crates.instanceMatrix.needsUpdate = true;
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.t += dt;
      const pos = b.pts.geometry.attributes.position;
      for (let j = 0; j < b.v.length; j++) {
        b.v[j][1] -= b.gravity * dt;
        pos.setXYZ(j, pos.getX(j) + b.v[j][0] * dt, pos.getY(j) + b.v[j][1] * dt, pos.getZ(j) + b.v[j][2] * dt);
      }
      pos.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, 1 - b.t / b.life);
      if (b.t >= b.life) {
        scene.remove(b.pts);
        b.pts.geometry.dispose();
        b.pts.material.dispose();
        bursts.splice(i, 1);
      } else busy = true;
    }
    if (!reduced) {
      idleT += dt;
      island.position.y = Math.sin(idleT * 0.6) * 0.08;
      clouds.rotation.y += dt * 0.01;
      for (const m of Object.values(machines)) if (m.restored) m.gear.rotation.z -= dt * 0.8;
      busy = true; // gentle idle motion keeps the island alive
    }
    render();
    if (busy && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function render() {
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
  }
  const onVis = () => {
    if (!document.hidden) wake();
  };
  document.addEventListener("visibilitychange", onVis);

  resize();
  camera.lookAt(lookAt);
  wake();

  function setReduced(v) {
    reduced = !!v;
    if (reduced) {
      for (const tw of tweens.splice(0)) {
        tw.fn(1);
        tw.resolve();
      }
      island.position.y = 0;
    }
    wake();
  }

  function dispose() {
    cancelAnimationFrame(raf);
    raf = 0;
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    renderer.domElement.removeEventListener("pointerup", onPointer);
    const seenG = new Set();
    const seenM = new Set();
    scene.traverse((o) => {
      if (o.geometry && !seenG.has(o.geometry)) {
        seenG.add(o.geometry);
        o.geometry.dispose();
      }
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        if (seenM.has(m)) continue;
        seenM.add(m);
        m.map?.dispose();
        m.dispose();
      }
    });
    sprite.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    window.__rwDisposed = true;
  }

  return { focus, highlightPart, crank, emit, jam, restore, setRestored, sail, clearCrates, setReduced, dispose, get focused() { return focused; } };
}
