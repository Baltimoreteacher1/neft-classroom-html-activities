// Tidepool Twins: the 3D rock pool at low tide. It only SHOWS what tidepool-twins-logic.js decided: it never judges a
// sentence. Uses the repo's one self-hosted Three.js (/assets/vendor/three-0.160.0, MIT). Every model, texture and
// particle is built here from primitives at run time (see tidepool-twins-ASSETS.md): no downloaded art, no network.
//
// Chromebook budget: pixel ratio <= 1.5, one shadow-casting light, a 40x40 water grid, a pooled 240-point particle
// system, and an automatic step-down (no shadows, pixel ratio 1, still water) when frames run slow. Rendering stops
// while the page is hidden or the canvas is off screen, and dispose() frees every geometry, material and texture and
// releases the WebGL context. With reduced motion nothing moves on its own: the trails on the sand still show how far
// each creature went, and every event jumps straight to its end state.

import { loadThree as loadVendorThree } from "../platform/vendor-loader.js";

let threePromise = null;
export const loadThree = () => (threePromise ||= Promise.resolve().then(loadVendorThree).catch(() => null));

export const COLORS = { red: 0xd9483b, orange: 0xe8843a, yellow: 0xf2c15b, blue: 0x2f6db5, green: 0x3c9a5a };
const PAL = {
  navy: 0x17324d, teal: 0x1fa6a2, water: 0x1f8f8a, paper: 0xf7f4ec, amber: 0xf2c15b, sand: 0xe7d3aa, sandDark: 0xc9b083,
  stone: 0x8e9aa3, stoneDark: 0x6c7880, weed: 0x2f6b4c, white: 0xfffdf8, beige: 0xc9b79a, trail: 0x8a6b45, coral: 0xc85a38,
};
const SIZE = [0, 0.55, 0.72, 0.88, 1.05];
const POOLS = [[-5.2, 1.6], [5.2, 1.6], [0, 4.4]]; // home pools [x, z]
const GULL = { x: 0, z: -4.2, y: 1.55 };

const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
const lerp = (a, b, t) => a + (b - a) * t;

export async function mountTidepool(container, { reduced = false, onFallback } = {}) {
  const THREE = await loadThree();
  if (!THREE || !container.isConnected) { onFallback?.("Three.js unavailable"); return null; }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "default" });
  } catch (err) {
    onFallback?.(err?.message || "WebGL unavailable");
    return null;
  }
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = "tt-canvas";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe0e4);
  scene.fog = new THREE.Fog(0xbfe0e4, 18, 42);
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 120);

  // ── light: a bright low-tide morning: warm key from the side, cool sky fill ────────────────────────────────
  scene.add(new THREE.HemisphereLight(0xdff2f4, 0x8a7a5a, 1.0));
  const sun = new THREE.DirectionalLight(0xffe6c0, 2.2);
  sun.position.set(-7, 12, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9fd6e0, 0.5);
  rim.position.set(8, 5, -9);
  scene.add(rim);

  const mat = (color, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.66, metalness: 0.02, flatShading: true, ...extra }));
  const M = {
    sand: mat(PAL.sand), sandDark: mat(PAL.sandDark), stone: mat(PAL.stone), stoneDark: mat(PAL.stoneDark),
    weed: mat(PAL.weed), white: mat(PAL.white), navy: mat(PAL.navy), beige: mat(PAL.beige), eye: mat(0x111a24),
    amber: mat(PAL.amber), trail: mat(PAL.trail), poolGlow: mat(0x7fd6d2, { emissive: 0x1fa6a2, emissiveIntensity: 0.25 }),
  };
  const geo = (g) => keep(g);
  const add = (parent, g, m, setup) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    setup?.(mesh);
    parent.add(mesh);
    return mesh;
  };

  // ── the pool: sand floor, a ring of rocks, two little home pools, seaweed, the pearl ledge ───────────────────
  const set = new THREE.Group();
  scene.add(set);
  add(set, geo(new THREE.CircleGeometry(16, 40)), M.sand, (m) => { m.rotation.x = -Math.PI / 2; m.castShadow = false; });
  const rockGeo = geo(new THREE.DodecahedronGeometry(1, 0));
  for (let i = 0; i < 22; i += 1) {
    const a = (i / 22) * Math.PI * 2;
    const r = 8.2 + ((i * 37) % 7) / 6;
    const s = 0.9 + ((i * 53) % 9) / 9;
    if (Math.sin(a) > 0.55) continue; // leave the front open toward the camera
    add(set, rockGeo, i % 3 ? M.stone : M.stoneDark, (m) => { m.position.set(Math.cos(a) * r, 0.3 * s, Math.sin(a) * r * 0.75); m.scale.set(s * 1.3, s * 0.9, s); m.rotation.set(i, i * 2, 0); });
  }
  const poolRims = POOLS.map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    set.add(g);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      add(g, rockGeo, M.stoneDark, (m) => { m.position.set(Math.cos(a) * 1.25, 0.12, Math.sin(a) * 0.95); m.scale.setScalar(0.32 + (i % 3) * 0.05); m.rotation.set(i, i, 0); });
    }
    add(g, geo(new THREE.CircleGeometry(1.15, 24)), M.poolGlow, (m) => { m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.scale.set(1, 0.8, 1); m.castShadow = false; });
    return g;
  });
  const weeds = [];
  const weedGeo = geo(new THREE.ConeGeometry(0.12, 1.4, 5));
  [[-6.6, -3.2], [-6.1, -3.6], [6.4, -3.0], [6.9, -2.4], [-3.4, -5.6], [3.6, -5.4], [7.2, 0.2], [-7.3, 0.6]].forEach(([x, z], i) => {
    const w = add(set, weedGeo, M.weed, (m) => { m.position.set(x, 0.7, z); m.scale.set(1, 0.8 + (i % 3) * 0.25, 1); });
    weeds.push(w);
  });
  // the pearl ledge behind the gull: one pearl per sorted pair
  add(set, geo(new THREE.BoxGeometry(7.4, 0.7, 1.1)), M.stoneDark, (m) => m.position.set(0, 0.35, -5.9));
  const pearlGeo = geo(new THREE.SphereGeometry(0.17, 14, 10));
  const pearls = Array.from({ length: 12 }, (_, i) => {
    const m = keep(new THREE.MeshStandardMaterial({ color: 0x9aa7b0, emissive: 0xfff1d6, emissiveIntensity: 0, roughness: 0.25, metalness: 0.1 }));
    const mesh = new THREE.Mesh(pearlGeo, m);
    mesh.position.set(-3.3 + i * 0.6, 0.86, -5.75);
    scene.add(mesh);
    return mesh;
  });
  // three shells on a front rock: the "lives"
  add(set, rockGeo, M.stone, (m) => { m.position.set(-6.2, 0.35, 3.8); m.scale.set(1.2, 0.55, 0.9); });
  const shellGeo = geo(new THREE.ConeGeometry(0.28, 0.22, 9, 1, true));
  const shellMat = mat(0xf0d9b5, { side: THREE.DoubleSide });
  const shells = [0, 1, 2].map((i) => add(scene, shellGeo, shellMat, (m) => { m.position.set(-6.8 + i * 0.6, 0.95, 3.75); m.rotation.set(Math.PI, 0, 0.2); m.userData.home = m.position.clone(); }));

  // ── water: a thin, see-through sheet that rises when shells are lost ─────────────────────────────────────────
  const waterGeo = geo(new THREE.PlaneGeometry(30, 22, 40, 40));
  waterGeo.rotateX(-Math.PI / 2);
  const waterBase = Float32Array.from(waterGeo.attributes.position.array);
  const waterMat = keep(new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.32, flatShading: true, depthWrite: false }));
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = 0.16;
  scene.add(water);
  let waterTarget = 0.16;
  let stillWater = reduced;
  const waveAt = (x, z, t) => Math.sin(x * 0.6 + t * 0.8) * 0.035 + Math.cos(z * 0.8 + t * 0.6) * 0.03;
  // the wave that washes in on a false sentence
  const surfGeo = geo(new THREE.CylinderGeometry(0.6, 0.6, 18, 16, 1, true, 0, Math.PI));
  surfGeo.rotateZ(Math.PI / 2);
  const surfMat = keep(new THREE.MeshStandardMaterial({ color: 0xbfeeea, transparent: true, opacity: 0, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false }));
  const surf = new THREE.Mesh(surfGeo, surfMat);
  surf.position.set(0, 0.2, -7);
  scene.add(surf);

  // ── the gull ───────────────────────────────────────────────────────────────────────────────────────────────
  add(set, rockGeo, M.stone, (m) => { m.position.set(GULL.x, 0.5, GULL.z); m.scale.set(1.1, 0.9, 0.9); });
  const gull = new THREE.Group();
  gull.position.set(GULL.x, GULL.y, GULL.z);
  scene.add(gull);
  add(gull, geo(new THREE.SphereGeometry(0.42, 14, 10)), M.white, (m) => m.scale.set(1.2, 0.9, 0.9));
  const head = new THREE.Group();
  head.position.set(0, 0.5, 0.3);
  gull.add(head);
  add(head, geo(new THREE.SphereGeometry(0.24, 12, 9)), M.white);
  add(head, geo(new THREE.ConeGeometry(0.07, 0.3, 6)), M.amber, (m) => { m.rotation.x = Math.PI / 2; m.position.set(0, -0.02, 0.32); });
  add(head, geo(new THREE.SphereGeometry(0.04, 8, 6)), M.eye, (m) => m.position.set(-0.12, 0.07, 0.17));
  add(head, geo(new THREE.SphereGeometry(0.04, 8, 6)), M.eye, (m) => m.position.set(0.12, 0.07, 0.17));
  const wingGeo = geo(new THREE.BoxGeometry(0.7, 0.06, 0.4));
  const wings = [-1, 1].map((side) => { const w = new THREE.Group(); w.position.set(side * 0.38, 0.1, 0); gull.add(w); add(w, wingGeo, mat(0xc9d3db), (m) => m.position.x = side * 0.32); return w; });
  add(gull, geo(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5)), M.amber, (m) => m.position.set(-0.12, -0.45, 0));
  add(gull, geo(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5)), M.amber, (m) => m.position.set(0.12, -0.45, 0));

  // ── particles: one pooled additive point cloud for foam, sparkles and pearl light ────────────────────────────
  const P_MAX = 240;
  const pPos = new Float32Array(P_MAX * 3), pCol = new Float32Array(P_MAX * 3);
  const pVel = new Float32Array(P_MAX * 3), pLife = new Float32Array(P_MAX), pGrav = new Float32Array(P_MAX);
  const pGeo = geo(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const dot = document.createElement("canvas");
  dot.width = dot.height = 32;
  { const g = dot.getContext("2d"); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,0.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  const dotTex = keep(new THREE.CanvasTexture(dot));
  const pMat = keep(new THREE.PointsMaterial({ size: 0.24, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  scene.add(points);
  let pNext = 0;
  const burst = (at, { n = 40, color = 0xfff1d6, speed = 2, up = 1.6, grav = 3, life = 1 } = {}) => {
    if (reduced) return;
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i += 1) {
      const k = pNext; pNext = (pNext + 1) % P_MAX;
      const a = Math.random() * Math.PI * 2;
      pPos.set([at.x, at.y, at.z], k * 3);
      pVel.set([Math.cos(a) * speed * (0.4 + Math.random() * 0.6), up * (0.6 + Math.random()), Math.sin(a) * speed * (0.4 + Math.random() * 0.6)], k * 3);
      pCol.set([c.r, c.g, c.b], k * 3);
      pLife[k] = life * (0.6 + Math.random() * 0.4);
      pGrav[k] = grav;
    }
  };
  const stepParticles = (dt) => {
    for (let k = 0; k < P_MAX; k += 1) {
      if (pLife[k] <= 0) { pPos[k * 3 + 1] = -99; continue; }
      pLife[k] -= dt;
      pVel[k * 3 + 1] -= pGrav[k] * dt;
      pPos[k * 3] += pVel[k * 3] * dt; pPos[k * 3 + 1] += pVel[k * 3 + 1] * dt; pPos[k * 3 + 2] += pVel[k * 3 + 2] * dt;
      const f = Math.max(0, Math.min(1, pLife[k] * 1.4));
      pCol[k * 3] *= 0.985 + 0.015 * f; pCol[k * 3 + 1] *= 0.985 + 0.015 * f; pCol[k * 3 + 2] *= 0.985 + 0.015 * f;
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;
  };

  // ── creatures: one small model per kind, coloured and sized; spots and a band show how many colors ───────────
  const G = {
    ball: geo(new THREE.SphereGeometry(0.5, 14, 10)),
    leg: geo(new THREE.CylinderGeometry(0.035, 0.025, 0.5, 5)),
    stalk: geo(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 5)),
    eye: geo(new THREE.SphereGeometry(0.05, 8, 6)),
    spot: geo(new THREE.SphereGeometry(0.07, 8, 6)),
    band: geo(new THREE.TorusGeometry(0.5, 0.05, 6, 20)),
    cone: geo(new THREE.ConeGeometry(0.25, 0.4, 5)),
    arm: geo(new THREE.CylinderGeometry(0.03, 0.08, 0.9, 6)),
    whorl: geo(new THREE.TorusGeometry(0.28, 0.06, 6, 18)),
    star: (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i += 1) { const r = i % 2 ? 0.2 : 0.56; const a = Math.PI / 2 + (i * Math.PI) / 5; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); return geo(g); })(),
    bead: geo(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 8)),
    ring: geo(new THREE.RingGeometry(0.9, 1.02, 32)),
  };
  const colorMat = {};
  Object.entries(COLORS).forEach(([k, c]) => { colorMat[k] = mat(c); });

  function buildCreature(c) {
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const cm = colorMat[c.color] || M.stone;
    const part = (geometry, material, setup) => add(body, geometry, material, setup);
    let spotAt = [0, 0.35, 0], spotR = 0.42;
    if (c.kind === "crab") {
      part(G.ball, cm, (m) => { m.scale.set(1.0, 0.45, 0.75); m.position.y = 0.3; });
      for (let i = 0; i < 4; i += 1) for (const side of [-1, 1]) part(G.leg, cm, (m) => { m.position.set(side * 0.55, 0.2, -0.24 + i * 0.16); m.rotation.z = side * 1.1; });
      for (const side of [-1, 1]) {
        part(G.leg, cm, (m) => { m.position.set(side * 0.38, 0.32, 0.42); m.rotation.set(1.1, 0, side * 0.5); });
        part(G.ball, cm, (m) => { m.position.set(side * 0.48, 0.36, 0.68); m.scale.set(0.26, 0.2, 0.32); });
        part(G.stalk, cm, (m) => m.position.set(side * 0.13, 0.6, 0.25));
        part(G.eye, M.eye, (m) => m.position.set(side * 0.13, 0.72, 0.25));
      }
      spotAt = [0, 0.5, 0]; spotR = 0.42;
    } else if (c.kind === "snail") {
      part(G.ball, M.beige, (m) => { m.scale.set(0.6, 0.22, 1.1); m.position.set(0, 0.1, 0.1); });
      part(G.ball, cm, (m) => { m.scale.set(0.55, 0.62, 0.55); m.position.set(0, 0.5, -0.1); });
      part(G.whorl, M.navy, (m) => { m.position.set(0.28, 0.5, -0.1); m.rotation.y = Math.PI / 2; m.scale.setScalar(0.8); });
      for (const side of [-1, 1]) { part(G.stalk, M.beige, (m) => { m.position.set(side * 0.1, 0.3, 0.62); m.rotation.x = 0.4; }); part(G.eye, M.eye, (m) => m.position.set(side * 0.1, 0.42, 0.67)); }
      spotAt = [0, 0.55, -0.1]; spotR = 0.34;
    } else if (c.kind === "starfish") {
      part(G.star, cm, (m) => { m.position.y = 0.08; });
      spotAt = [0, 0.26, 0]; spotR = 0.3;
    } else if (c.kind === "fish") {
      part(G.ball, cm, (m) => { m.scale.set(1.2, 0.62, 0.45); m.position.y = 0.42; });
      part(G.cone, cm, (m) => { m.rotation.z = Math.PI / 2; m.position.set(-0.72, 0.42, 0); m.scale.set(1, 1, 0.45); });
      part(G.cone, cm, (m) => { m.position.set(0, 0.78, 0); m.scale.set(0.7, 0.6, 0.3); });
      for (const side of [-1, 1]) part(G.eye, M.eye, (m) => m.position.set(0.4, 0.5, side * 0.2));
      spotAt = [0, 0.45, 0]; spotR = 0.38;
    } else if (c.kind === "shrimp") {
      for (let i = 0; i < 5; i += 1) part(G.ball, cm, (m) => { const a = -0.5 + i * 0.32; m.position.set(Math.cos(a) * 0.6 - 0.2, 0.32 + Math.sin(a) * 0.2, 0); m.scale.setScalar(0.32 - i * 0.03); });
      part(G.cone, cm, (m) => { m.rotation.z = -Math.PI / 2; m.position.set(-0.75, 0.35, 0); m.scale.set(0.8, 0.8, 0.4); });
      for (let i = 0; i < 5; i += 1) for (const side of [-1, 1]) part(G.leg, cm, (m) => { m.position.set(-0.25 + i * 0.13, 0.12, side * 0.1); m.scale.set(0.6, 0.45, 0.6); m.rotation.x = side * 0.5; });
      for (const side of [-1, 1]) { part(G.leg, cm, (m) => { m.position.set(0.55, 0.6, side * 0.08); m.scale.set(0.4, 1.3, 0.4); m.rotation.z = -0.9; }); part(G.eye, M.eye, (m) => m.position.set(0.42, 0.46, side * 0.1)); }
      spotAt = [0, 0.45, 0]; spotR = 0.26;
    } else {
      part(G.ball, cm, (m) => { m.scale.set(0.7, 0.62, 0.7); m.position.y = 0.66; });
      for (let i = 0; i < 8; i += 1) part(G.arm, cm, (m) => { const a = (i / 8) * Math.PI * 2; m.position.set(Math.cos(a) * 0.42, 0.18, Math.sin(a) * 0.42); m.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); });
      for (const side of [-1, 1]) part(G.eye, M.eye, (m) => m.position.set(side * 0.18, 0.72, 0.42));
      spotAt = [0, 0.78, 0]; spotR = 0.34;
    }
    if (c.colorful >= 2) {
      [[-0.5, 0.2], [0.45, -0.25], [0.05, 0.55]].forEach(([a, b]) => part(G.spot, M.white, (m) => m.position.set(spotAt[0] + a * spotR, spotAt[1] + 0.12, spotAt[2] + b * spotR)));
    }
    if (c.colorful >= 3) part(G.band, M.navy, (m) => { m.position.set(spotAt[0], spotAt[1], spotAt[2]); m.rotation.x = Math.PI / 2; m.scale.setScalar(spotR * 2); });
    body.scale.setScalar(SIZE[c.size] || 1);
    body.rotation.y = Math.PI / 2; // face the camera
    return { g, body };
  }

  // ── state the frame loop animates ────────────────────────────────────────────────────────────────────────────
  let crew = new Map(); // kind -> { g, body, base, trailLen, speed }
  let crewGroup = new THREE.Group();
  scene.add(crewGroup);
  let itemKey = "";
  const tweens = [];
  const tween = (dur, fn, e0 = ease.inOut) => new Promise((resolve) => {
    if (reduced) { fn(1); resolve(); return; }
    tweens.push({ t: 0, dur, fn, ease: e0, resolve });
  });
  let busy = false;
  let lastShells = 3;

  function setItem(creatures, key) {
    if (key === itemKey) return;
    itemKey = key;
    scene.remove(crewGroup);
    crewGroup = new THREE.Group();
    scene.add(crewGroup);
    crew = new Map();
    const xs = creatures.length === 3 ? [-2.7, 0, 2.7] : [-1.8, 1.8];
    creatures.forEach((c, i) => {
      const { g, body } = buildCreature(c);
      const base = new THREE.Vector3(xs[i], 0, 0.9);
      g.position.copy(base);
      crewGroup.add(g);
      // the trail: beads on the sand, longer for a creature that moved farther
      const trailLen = c.speed * 0.55;
      const trail = new THREE.Group();
      for (let k = 0; k < c.speed * 3; k += 1) add(trail, G.bead, M.trail, (m) => { m.position.set(xs[i] + Math.sin(k * 0.9) * 0.08, 0.02, 0.4 - k * (trailLen / (c.speed * 3))); m.castShadow = false; });
      crewGroup.add(trail);
      // the twins ring
      const ring = new THREE.Mesh(G.ring, keep(new THREE.MeshBasicMaterial({ color: PAL.amber, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(xs[i], 0.03, 0.9);
      crewGroup.add(ring);
      crew.set(c.kind, { g, body, base, trailLen, speed: c.speed, ring, phase: i * 1.7 });
      if (!reduced) { g.scale.setScalar(0.001); setTimeout(() => tween(0.45, (k) => g.scale.setScalar(Math.max(0.001, k)), ease.back), 90 * i); }
    });
    requestRender();
  }
  function setPearls(n) {
    pearls.forEach((m, i) => { m.material.emissiveIntensity = i < n ? 1.4 : 0; m.material.color.setHex(i < n ? 0xfff6e6 : 0x9aa7b0); });
    requestRender();
  }
  function setShells(n) {
    shells.forEach((m, i) => { m.visible = i < n; if (i < n) m.position.copy(m.userData.home); });
    waterTarget = [0.62, 0.46, 0.3, 0.16][Math.max(0, Math.min(3, n))];
    if (reduced) water.position.y = waterTarget;
    lastShells = n;
    requestRender();
  }

  async function hopTo(entry, to) {
    const from = entry.g.position.clone();
    entry.ride = true;
    await tween(0.12, (k) => entry.g.scale.set(1 + 0.12 * k, 1 - 0.16 * k, 1 + 0.12 * k));
    await tween(0.8, (k) => {
      entry.g.scale.set(1.12 - 0.12 * k, 0.84 + 0.16 * k, 1.12 - 0.12 * k);
      entry.g.position.set(lerp(from.x, to.x, k), Math.sin(k * Math.PI) * 1.6, lerp(from.z, to.z, k));
    });
    entry.g.position.copy(to);
  }

  // Play what the rules decided. Resolves when the motion is over (at once with reduced motion).
  async function play(ev) {
    if (!ev || busy) return;
    busy = true;
    try {
      if (ev.type === "home") {
        const list = ev.subject && crew.size === 3 ? [ev.subject] : ev.kinds || [];
        list.forEach((k) => { const e = crew.get(k); if (e) e.ring.visible = false; });
        await Promise.all(list.map((k, i) => {
          const e = crew.get(k);
          if (!e) return null;
          const [x, z] = POOLS[crew.size === 3 ? 2 : i] || POOLS[i % 3];
          return hopTo(e, new THREE.Vector3(x, 0.05, z));
        }));
        list.forEach((k, i) => { const [x, z] = POOLS[crew.size === 3 ? 2 : i] || POOLS[0]; burst(new THREE.Vector3(x, 0.4, z), { n: 30, color: 0x9fe6e2, speed: 1.4, up: 1.8, grav: 3, life: 0.9 }); });
        const lit = pearls.filter((p) => p.material.emissiveIntensity > 0).pop();
        if (lit) burst(lit.position, { n: 36, color: 0xfff1d6, speed: 1.4, up: 2.2, grav: 1.6, life: 1.2 });
        await tween(0.5, (k) => { gull.position.y = GULL.y + Math.sin(k * Math.PI) * 0.4; wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(k * Math.PI * 4) * 0.6; }); });
      } else if (ev.type === "wave") {
        surf.position.z = -7;
        await tween(1.1, (k) => {
          surf.position.z = lerp(-7, 6, k);
          surf.position.y = 0.2 + Math.sin(k * Math.PI) * 0.35;
          surfMat.opacity = Math.sin(k * Math.PI) * 0.7;
          crew.forEach((e) => { if (!e.ride) e.g.rotation.z = Math.sin(k * Math.PI * 3) * 0.12 * (1 - k); });
          if (k > 0.45 && k < 0.5) crew.forEach((e) => burst(e.g.position.clone().add(new THREE.Vector3(0, 0.4, 0)), { n: 16, color: 0xdff6f4, speed: 1.2, up: 1.6, grav: 4, life: 0.7 }));
        });
        surfMat.opacity = 0;
        // setShells() already hid the lost shell; show it once more rolling away into the water
        const lost = shells[lastShells];
        if (lost) {
          lost.visible = true;
          const from = lost.userData.home.clone();
          await tween(0.6, (k) => { lost.position.set(from.x + k * 1.8, from.y - k * 0.9, from.z + k * 0.6); lost.rotation.z += 0.2; });
          lost.visible = false;
        }
      } else if (ev.type === "same") {
        await tween(0.8, (k) => { head.rotation.z = Math.sin(k * Math.PI * 4) * 0.35 * (1 - k); });
      }
    } finally {
      busy = false;
      requestRender();
    }
  }

  // ── camera framing for wide and narrow screens ───────────────────────────────────────────────────────────────
  let width = 0, height = 0;
  function resize() {
    const w = Math.max(280, container.clientWidth || 360);
    const h = Math.max(200, container.clientHeight || 240);
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = camera.aspect < 1.1;
    camera.fov = narrow ? 60 : 42;
    camera.position.set(0, narrow ? 11.5 : 8.2, narrow ? 12.5 : 10.8);
    camera.lookAt(0, 0.3, -0.6);
    camera.updateProjectionMatrix();
    requestRender();
  }
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => resize()) : null;
  ro?.observe(container);

  // ── frame loop: runs while visible; with reduced motion it draws only when something changed ─────────────────
  let raf = 0, last = performance.now(), visible = true, disposed = false;
  let slowFrames = 0, sampled = 0, stepped = false;
  function requestRender() { if (!raf && visible && !disposed) raf = requestAnimationFrame(frame); }
  resize(); // after raf and requestRender exist: the first resize asks for a frame
  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting) && !document.hidden; if (visible) requestRender(); }) : null;
  io?.observe(canvas);
  const onVis = () => { visible = !document.hidden; if (visible) { last = performance.now(); requestRender(); } };
  document.addEventListener("visibilitychange", onVis);
  const onLost = (e) => { e.preventDefault(); onFallback?.("WebGL context lost"); };
  canvas.addEventListener("webglcontextlost", onLost);

  function frame(now) {
    raf = 0;
    if (disposed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const animating = tweens.length > 0 || pLife.some((x) => x > 0) || !reduced;
    if (!reduced && !stepped && sampled < 90) {
      sampled += 1;
      if (dt > 0.024) slowFrames += 1;
      if (sampled === 90 && slowFrames > 40) {
        stepped = true;
        renderer.shadowMap.enabled = false;
        sun.castShadow = false;
        pixelRatio = 1;
        renderer.setPixelRatio(1);
        width = 0; resize();
        stillWater = true;
      }
    }
    for (let i = tweens.length - 1; i >= 0; i -= 1) {
      const tw = tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(tw.ease(k));
      if (k >= 1) { tweens.splice(i, 1); tw.resolve(); }
    }
    if (!stillWater) {
      const a = waterGeo.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) a[i + 1] = waterBase[i + 1] + waveAt(waterBase[i], waterBase[i + 2], t);
      waterGeo.attributes.position.needsUpdate = true;
      waterGeo.computeVertexNormals();
    }
    if (!reduced) {
      // each creature paces along its own trail: a faster one covers more of it. The trail, not this motion, is the proof.
      crew.forEach((e) => {
        if (e.ride) return;
        const k = 0.5 - 0.5 * Math.cos(t * (0.35 + e.speed * 0.2) + e.phase);
        e.g.position.z = e.base.z - k * e.trailLen * 0.6;
        e.g.position.y = Math.abs(Math.sin(t * (2 + e.speed) + e.phase)) * 0.04;
      });
      crew.forEach((e) => { if (e.ring.visible) e.ring.material.opacity = 0.55 + Math.sin(t * 3 + e.phase) * 0.25; });
      weeds.forEach((w, i) => { w.rotation.z = Math.sin(t * 0.9 + i) * 0.12; });
      if (!busy) { head.rotation.y = Math.sin(t * 0.7) * 0.5; wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(t * 1.2) * 0.05; }); }
      water.position.y += (waterTarget - water.position.y) * Math.min(1, dt * 1.5);
      stepParticles(dt);
    } else {
      water.position.y = waterTarget;
    }
    renderer.render(scene, camera);
    if (visible && animating) raf = requestAnimationFrame(frame);
  }
  requestRender();

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    ro?.disconnect();
    io?.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    canvas.removeEventListener("webglcontextlost", onLost);
    tweens.splice(0).forEach((tw) => tw.resolve());
    scene.traverse((o) => { if (o.geometry && !disposables.includes(o.geometry)) o.geometry.dispose?.(); });
    disposables.forEach((d) => d.dispose?.());
    renderer.dispose();
    renderer.forceContextLoss?.();
    canvas.remove();
  }

  return {
    ok: true,
    setItem, setPearls, setShells, play, resize, dispose,
    get disposed() { return disposed; },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, stepped, pixelRatio }),
  };
}
